import type { Campaign, Submission } from '../types';
import { INITIAL_CAMPAIGNS, INITIAL_SUBMISSIONS } from './mockData';

export const LOCAL_STORAGE_KEY_CAMPAIGNS = 'deptpay_campaigns_v1';
export const LOCAL_STORAGE_KEY_SUBMISSIONS = 'deptpay_submissions_v1';

export function getLocalCampaigns(): Campaign[] {
  const data = localStorage.getItem(LOCAL_STORAGE_KEY_CAMPAIGNS);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_KEY_CAMPAIGNS, JSON.stringify(INITIAL_CAMPAIGNS));
    return INITIAL_CAMPAIGNS;
  }
  return JSON.parse(data);
}

export function getLocalSubmissions(): Submission[] {
  const data = localStorage.getItem(LOCAL_STORAGE_KEY_SUBMISSIONS);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_KEY_SUBMISSIONS, JSON.stringify(INITIAL_SUBMISSIONS));
    return INITIAL_SUBMISSIONS;
  }
  return JSON.parse(data);
}

export function saveLocalSubmissions(subs: Submission[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY_SUBMISSIONS, JSON.stringify(subs));
}

export function saveLocalCampaigns(camps: Campaign[]) {
  localStorage.setItem(LOCAL_STORAGE_KEY_CAMPAIGNS, JSON.stringify(camps));
}
