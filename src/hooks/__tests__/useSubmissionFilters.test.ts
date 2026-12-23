// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSubmissionFilters } from '../useSubmissionFilters';
import type { Submission } from '../../types';

const cs = (o?: Partial<Submission>): Submission => ({
  id: Math.random().toString(36).slice(2),
  class_id: 'c1',
  campaign_id: 'cam1',
  full_name: 'John Doe',
  matric_number: 'MAT123',
  phone_number: '08012345678',
  receipt_url: 'http://example.com/r.jpg',
  status: 'pending',
  created_at: new Date().toISOString(),
  ...o,
});

describe('useSubmissionFilters', () => {
  it("status filter 'pending' returns only pending", () => {
    const subs = [cs({ id: '1', status: 'pending' }), cs({ id: '2', status: 'approved' })];
    const { result } = renderHook(() => useSubmissionFilters(subs, 'r'));
    act(() => result.current.setStatusFilter('pending'));
    expect(result.current.filteredSubmissions).toHaveLength(1);
    expect(result.current.filteredSubmissions[0].id).toBe('1');
  });

  it("status filter 'collected' returns only approved ones with collected_at", () => {
    const subs = [
      cs({ id: '1', status: 'approved', collected_at: '2026-01-01' }),
      cs({ id: '2', status: 'approved', collected_at: null }),
      cs({ id: '3', status: 'pending', collected_at: '2026-01-01' }),
    ];
    const { result } = renderHook(() => useSubmissionFilters(subs, 'r'));
    act(() => result.current.setStatusFilter('collected'));
    expect(result.current.filteredSubmissions).toHaveLength(1);
    expect(result.current.filteredSubmissions[0].id).toBe('1');
  });

  it('collected_at null or undefined is NOT collected', () => {
    const subs = [
      cs({ id: '1', status: 'approved', collected_at: null }),
      cs({ id: '2', status: 'approved', collected_at: undefined }),
    ];
    const { result } = renderHook(() => useSubmissionFilters(subs, 'r'));
    act(() => result.current.setStatusFilter('collected'));
    expect(result.current.filteredSubmissions).toHaveLength(0);
  });

  it('search matches name, matric number and phone, case-insensitively', () => {
    const subs = [
      cs({ id: '1', full_name: 'Alice Smith', matric_number: 'CSC/001', phone_number: '08011112222' }),
      cs({ id: '2', full_name: 'Bob Jones', matric_number: 'CSC/002', phone_number: '08033334444' }),
    ];
    const { result } = renderHook(() => useSubmissionFilters(subs, 'r'));

    act(() => result.current.setSearchQuery('alice'));
    expect(result.current.filteredSubmissions).toHaveLength(1);
    expect(result.current.filteredSubmissions[0].id).toBe('1');

    act(() => result.current.setSearchQuery('CSC/002'));
    expect(result.current.filteredSubmissions).toHaveLength(1);
    expect(result.current.filteredSubmissions[0].id).toBe('2');

    act(() => result.current.setSearchQuery('33334444'));
    expect(result.current.filteredSubmissions).toHaveLength(1);
    expect(result.current.filteredSubmissions[0].id).toBe('2');
  });

  it('25 submissions give totalPages 3 and first page has 10 items', () => {
    const subs = Array.from({ length: 25 }, (_, i) => cs({ id: `${i + 1}` }));
    const { result } = renderHook(() => useSubmissionFilters(subs, 'r'));
    expect(result.current.totalPages).toBe(3);
    expect(result.current.currentSubmissions).toHaveLength(10);
    expect(result.current.currentSubmissions[0].id).toBe('1');
  });

  it('if currentPage is 3 and list shrinks to 11 items, currentPage becomes 2 and currentSubmissions is not empty', () => {
    const subs25 = Array.from({ length: 25 }, (_, i) => cs({ id: `${i + 1}` }));
    const { result, rerender } = renderHook(
      ({ submissions }) => useSubmissionFilters(submissions, 'r'),
      { initialProps: { submissions: subs25 } }
    );

    act(() => result.current.setCurrentPage(3));
    expect(result.current.currentPage).toBe(3);

    const subs11 = Array.from({ length: 11 }, (_, i) => cs({ id: `${i + 1}` }));
    rerender({ submissions: subs11 });

    expect(result.current.currentPage).toBe(2);
    expect(result.current.currentSubmissions).not.toHaveLength(0);
    expect(result.current.currentSubmissions).toHaveLength(1);
  });

  it("isApprovable is false for approved and for ones rejected with 'Replaced by a new upload from the student.'", () => {
    const p = cs({ status: 'pending' });
    const a = cs({ status: 'approved' });
    const r = cs({ status: 'rejected', rejection_reason: 'Replaced by a new upload from the student.' });
    const o = cs({ status: 'rejected', rejection_reason: 'Other' });

    const { result } = renderHook(() => useSubmissionFilters([p, a, r, o], 'r'));

    expect(result.current.isApprovable(p)).toBe(true);
    expect(result.current.isApprovable(a)).toBe(false);
    expect(result.current.isApprovable(r)).toBe(false);
    expect(result.current.isApprovable(o)).toBe(true);
  });

  it('toggleSelectAllPage selects only approvable items on the page', () => {
    const s1 = cs({ id: '1', status: 'pending' });
    const s2 = cs({ id: '2', status: 'approved' });
    const s3 = cs({ id: '3', status: 'rejected', rejection_reason: 'Replaced by a new upload from the student.' });
    const s4 = cs({ id: '4', status: 'pending' });

    const { result } = renderHook(() => useSubmissionFilters([s1, s2, s3, s4], 'r'));

    expect(result.current.selectableOnPage.map(s => s.id)).toEqual(['1', '4']);

    act(() => result.current.toggleSelectAllPage());
    expect(result.current.selectedIds).toEqual(['1', '4']);
    expect(result.current.allPageSelected).toBe(true);

    act(() => result.current.toggleSelectAllPage());
    expect(result.current.selectedIds).toEqual([]);
    expect(result.current.allPageSelected).toBe(false);
  });
});
