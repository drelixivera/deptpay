import type { Campaign, Submission } from '../types';
import { INITIAL_CAMPAIGNS, INITIAL_SUBMISSIONS } from '../lib/mockData';

export const LOCAL_STORAGE_KEY_CAMPAIGNS = 'deptpay_campaigns_v1';
export const LOCAL_STORAGE_KEY_SUBMISSIONS = 'deptpay_submissions_v1';
export const LOCAL_STORAGE_KEY_REP_APPLICATIONS = 'deptpay_rep_applications_v1';

/**
 * Collapse separators and whitespace so "20-4102", "20 / 4102", "20/4102"
 * all become "20/4102". Used everywhere we touch a matric number.
 */
export function normalizeMatric(matric: string): string {
  return matric
    .trim()
    .toUpperCase()
    .replace(/[\s\-_.]+/g, '/')
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '');
}

export function getLocalCampaigns(): Campaign[] {
  const data = localStorage.getItem(LOCAL_STORAGE_KEY_CAMPAIGNS);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_KEY_CAMPAIGNS, JSON.stringify(INITIAL_CAMPAIGNS));
    return INITIAL_CAMPAIGNS;
  }
  return JSON.parse(data);
}

export function saveLocalCampaigns(camps: Campaign[]): void {
  localStorage.setItem(LOCAL_STORAGE_KEY_CAMPAIGNS, JSON.stringify(camps));
}

export function getLocalSubmissions(): Submission[] {
  const data = localStorage.getItem(LOCAL_STORAGE_KEY_SUBMISSIONS);
  if (!data) {
    localStorage.setItem(LOCAL_STORAGE_KEY_SUBMISSIONS, JSON.stringify(INITIAL_SUBMISSIONS));
    return INITIAL_SUBMISSIONS;
  }
  return JSON.parse(data);
}

export function saveLocalSubmissions(subs: Submission[]): void {
  localStorage.setItem(LOCAL_STORAGE_KEY_SUBMISSIONS, JSON.stringify(subs));
}
