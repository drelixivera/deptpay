export type AppRouteState = 'loading' | 'login' | 'error' | 'no_class' | 'dashboard';

export function evaluateAppRoute({
  loading,
  error,
  isAuthenticated,
  hasProfile,
}: {
  loading: boolean;
  error: boolean | string | null;
  isAuthenticated: boolean;
  hasProfile: boolean;
}): AppRouteState {
  if (loading) return 'loading';
  if (error) return 'error';
  if (!isAuthenticated) return 'login';
  if (!hasProfile) return 'no_class';
  return 'dashboard';
}

export type SuperAdminRouteState = 'loading' | 'login' | 'denied' | 'allowed';

export function evaluateSuperAdminRoute({
  loading,
  isAuthenticated,
  isSuperAdmin,
}: {
  loading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
}): SuperAdminRouteState {
  if (loading) return 'loading';
  if (!isAuthenticated) return 'login';
  if (!isSuperAdmin) return 'denied';
  return 'allowed';
}
