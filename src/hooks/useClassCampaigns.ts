import { useState, useEffect } from 'react';
import type { Campaign } from '../types';
import { getCampaigns } from '../lib/api';
import { supabase } from '../lib/supabase';

// Looks up the class from the URL slug, then loads its active payment items.
export function useClassCampaigns(classSlug: string) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [loading, setLoading] = useState(navigator.onLine);
  const [classId, setClassId] = useState<string>('');
  const [networkError, setNetworkError] = useState(!navigator.onLine);

  useEffect(() => {
    let mounted = true;

    if (!navigator.onLine) {
      setNetworkError(true);
      setLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('id')
          .eq('slug', classSlug)
          .single();

        if (classError || !classData) {
          console.error('Class not found for slug:', classSlug);
          if (mounted) setNetworkError(true);
          return;
        }

        const fetchedClassId = classData.id;
        if (mounted) setClassId(fetchedClassId);

        const data = await getCampaigns(fetchedClassId);
        if (!mounted) return;

        const active = data.filter((c) => c.is_active);
        setCampaigns(active);
        setSelectedCampaignId((prev) => prev || (active.length > 0 ? active[0].id : ''));
        setNetworkError(false);
      } catch (err) {
        console.error(err);
        if (mounted) setNetworkError(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, [classSlug]);

  const selectedCampaign = campaigns.find((c) => c.id === selectedCampaignId);

  return {
    campaigns,
    classId,
    loading,
    networkError,
    selectedCampaignId,
    setSelectedCampaignId,
    selectedCampaign,
  };
}
