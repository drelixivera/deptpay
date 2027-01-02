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

export type AppScreenState = 'loading' | 'error' | 'login' | 'no_class' | 'pending' | 'dashboard' | 'other_status';

export function evaluateAppScreenState({
  loading,
  error,
  isAuthenticated,
  profile,
}: {
  loading: boolean;
  error: boolean | string | null;
  isAuthenticated: boolean;
  profile: { class_id?: string; class_status?: string } | null;
}): AppScreenState {
  if (loading) return 'loading';
  if (error) return 'error';
  if (!isAuthenticated) return 'login';
  if (!profile || !profile.class_id) return 'no_class';

  const status = profile.class_status;
  if (status === 'pending') return 'pending';
  if (status === 'active') return 'dashboard';
  return 'other_status';
}

