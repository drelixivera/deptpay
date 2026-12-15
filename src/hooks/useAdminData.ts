import { useState, useEffect, useCallback } from 'react';
import type { Campaign, Submission } from '../types';
import { getCampaigns, getSubmissions } from '../lib/api';

// classId:         the rep's class (from their profile)
// campaignId:      the payment item they're currently managing ('' = none yet)
// isAuthenticated: only load submissions while signed in
export function useAdminData(
  classId: string | undefined,
  campaignId: string,
  isAuthenticated: boolean,
) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // Load the class's campaigns as soon as we know the rep's class
  useEffect(() => {
    if (classId) {
      getCampaigns(classId).then(setCampaigns).catch(console.error);
    }
  }, [classId]);

  // Reloads campaigns and submissions. Throws on failure so the caller can show a message.
  const refresh = useCallback(async () => {
    if (!classId) return;

    setLoading(true);
    try {
      const [camps, subs] = await Promise.all([
        getCampaigns(classId),
        getSubmissions(campaignId, classId),
      ]);
      setCampaigns(camps);
      setSubmissions(subs);
    } finally {
      setLoading(false);
    }
  }, [classId, campaignId]);

  // Load submissions whenever the rep opens a payment item
  useEffect(() => {
    if (isAuthenticated && campaignId) {
      refresh().catch(console.error);
    }
  }, [isAuthenticated, campaignId, refresh]);

  return { campaigns, setCampaigns, submissions, setSubmissions, loading, refresh };
}