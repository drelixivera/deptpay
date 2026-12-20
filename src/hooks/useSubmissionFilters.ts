import { useState, useEffect } from 'react';
import type { Submission } from '../types';
import type { StatusFilter } from '../components/MetricsGrid';

export const ITEMS_PER_PAGE = 10;

// A receipt can be approved unless it's already approved
// or was automatically replaced by a newer upload.
const isApprovable = (sub: Submission) =>
  sub.status !== 'approved' &&
  sub.rejection_reason !== 'Replaced by a new upload from the student.';

// resetKey: when this changes (e.g. the rep switches payment item),
// the page goes back to 1 and the selection is cleared.
export function useSubmissionFilters(submissions: Submission[], resetKey: string) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Reset pagination & bulk selection on filter change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [searchQuery, statusFilter, resetKey]);

  const filteredSubmissions = submissions.filter((s) => {
    let matchesStatus = statusFilter === 'all' || s.status === statusFilter;

    // Special case: "collected" is not a status, it's the collected_at field
    if (statusFilter === 'collected') {
      matchesStatus = s.status === 'approved' && s.collected_at != null;
    }

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      s.full_name.toLowerCase().includes(query) ||
      s.matric_number.toLowerCase().includes(query) ||
      (s.phone_number && s.phone_number.includes(query));

    return matchesStatus && matchesSearch;
  });

  const totalPages = Math.ceil(filteredSubmissions.length / ITEMS_PER_PAGE);
// If the current page no longer exists (e.g. its last item was approved
// out of the filter), fall back to the last valid page.
const safePage = Math.min(currentPage, Math.max(1, totalPages));
const currentSubmissions = filteredSubmissions.slice(
  (safePage - 1) * ITEMS_PER_PAGE,
  safePage * ITEMS_PER_PAGE,
);

  const selectableOnPage = currentSubmissions.filter(isApprovable);
  const allPageSelected =
    selectableOnPage.length > 0 && selectableOnPage.every((s) => selectedIds.includes(s.id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      const pageIds = new Set(selectableOnPage.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const next = new Set(selectedIds);
      selectableOnPage.forEach((s) => next.add(s.id));
      setSelectedIds(Array.from(next));
    }
  };

  return {
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    currentPage: safePage,
    setCurrentPage,
    selectedIds,
    setSelectedIds,
    filteredSubmissions,
    totalPages,
    currentSubmissions,
    selectableOnPage,
    allPageSelected,
    isApprovable,
    toggleSelectOne,
    toggleSelectAllPage,
  };
}