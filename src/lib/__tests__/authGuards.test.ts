import { describe, it, expect } from 'vitest';
import { evaluateAppRoute, evaluateSuperAdminRoute } from '../authGuards';

describe('evaluateAppRoute', () => {
  it('returns loading when loading is true', () => {
    expect(evaluateAppRoute({ loading: true, error: null, isAuthenticated: false, hasProfile: false })).toBe('loading');
  });

  it('returns error when error is present', () => {
    expect(evaluateAppRoute({ loading: false, error: 'Failed', isAuthenticated: true, hasProfile: false })).toBe('error');
  });

  it('returns login when not authenticated', () => {
    expect(evaluateAppRoute({ loading: false, error: null, isAuthenticated: false, hasProfile: false })).toBe('login');
  });

  it('returns no_class when authenticated but no profile', () => {
    expect(evaluateAppRoute({ loading: false, error: null, isAuthenticated: true, hasProfile: false })).toBe('no_class');
  });

  it('returns dashboard when authenticated and has profile', () => {
    expect(evaluateAppRoute({ loading: false, error: null, isAuthenticated: true, hasProfile: true })).toBe('dashboard');
  });
});

describe('evaluateSuperAdminRoute', () => {
  it('returns loading when loading is true', () => {
    expect(evaluateSuperAdminRoute({ loading: true, isAuthenticated: false, isSuperAdmin: false })).toBe('loading');
  });

  it('returns login when not authenticated', () => {
    expect(evaluateSuperAdminRoute({ loading: false, isAuthenticated: false, isSuperAdmin: false })).toBe('login');
  });

  it('returns denied when authenticated but not super admin', () => {
    expect(evaluateSuperAdminRoute({ loading: false, isAuthenticated: true, isSuperAdmin: false })).toBe('denied');
  });

  it('returns allowed when authenticated and is super admin', () => {
    expect(evaluateSuperAdminRoute({ loading: false, isAuthenticated: true, isSuperAdmin: true })).toBe('allowed');
  });
});
