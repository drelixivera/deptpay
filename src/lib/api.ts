// Barrel re-export for backwards compatibility while services are organized by domain under src/services/.
export { normalizeMatric } from '../services/demoStorage';
export {
  signInRep,
  signOutRep,
  getCurrentRep,
  getCurrentRepProfile,
  signUpRep,
} from '../services/auth';
export { getClasses } from '../services/classes';
export {
  getPendingRepApplications,
  approveRepApplication,
  rejectRepApplication,
} from '../services/superAdmin';
export {
  getCampaigns,
  createCampaign,
  toggleCampaignStatus,
  deleteCampaign,
} from '../services/campaigns';
export {
  getMySubmissions,
  getSubmissionsByMatric,
  getSubmissions,
  submitReceipt,
  updateSubmissionStatus,
  markAsCollected,
} from '../services/submissions';
