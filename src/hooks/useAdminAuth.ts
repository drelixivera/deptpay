import { useState, useEffect, useCallback } from 'react';
import type { Profile } from '../types';
import {
  signInRep,
  signOutRep,
  getCurrentRep,
  getCurrentRepProfile,
} from '../lib/api';

export function useAdminAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [repProfile, setRepProfile] = useState<Profile | null>(null);

  // On mount: check for an existing session and load the rep's profile
  useEffect(() => {
    getCurrentRep()
      .then(async (user) => {
        if (user) {
          setIsAuthenticated(true);
          try {
            const profile = await getCurrentRepProfile();
            setRepProfile(profile);
          } catch (err) {
            console.error('Error fetching profile in useAdminAuth:', err);
            setRepProfile(null);
          }
        }
      })
      .finally(() => setAuthLoading(false));
  }, []);

  // Throws if the login fails, so the login screen can show the error
  const login = useCallback(async (email: string, password: string) => {
    await signInRep(email, password);
    setIsAuthenticated(true);
    try {
      const profile = await getCurrentRepProfile();
      setRepProfile(profile);
    } catch (err) {
      console.error('Error fetching profile on login:', err);
      setRepProfile(null);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutRep();
    setIsAuthenticated(false);
    setRepProfile(null);
  }, []);

  return { isAuthenticated, authLoading, repProfile, login, logout };
}