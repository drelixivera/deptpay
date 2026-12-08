import React from 'react';
import { Layers, Plus } from 'lucide-react';
import type { Campaign } from '../../types';

interface CampaignLockScreenProps {
  activeCampaigns: Campaign[];
  onSelectCampaign: (id: string) => void;
  onCreateClick: () => void;
  onLogout: () => void;
}

export const CampaignLockScreen: React.FC<CampaignLockScreenProps> = ({
  activeCampaigns,
  onSelectCampaign,
  onCreateClick,
  onLogout,
}) => {
  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-8">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full animate-in zoom-in-95">
        <div className="w-14 h-14 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
          <Layers className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Select Your Payment Item</h2>
        <p className="text-xs text-slate-500 mt-1 mb-6">
          To prevent mistakes, you can only manage one payment item per session. Choose the course or fee you want to verify.
        </p>

        {activeCampaigns.length > 0 ? (
          <select
            onChange={(e) => {
              if (e.target.value) onSelectCampaign(e.target.value);
            }}
            className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
            defaultValue=""
          >
            <option value="" disabled>
              Select a payment item...
            </option>
            {activeCampaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.course_code ? `[${c.course_code}] ` : ''}
                {c.title}
              </option>
            ))}
          </select>
        ) : (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 mb-2">
            <p className="font-bold">No active payment items yet.</p>
            <p className="text-slate-600 mt-1">
              Create your first collection item below to start receiving student receipts.
            </p>
          </div>
        )}

        <div className="mt-4 space-y-2">
          <button
            onClick={onCreateClick}
            className="w-full py-2.5 px-4 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Create New Payment Item</span>
          </button>

          <button
            onClick={onLogout}
            className="w-full py-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold underline cursor-pointer"
          >
            Cancel & Log Out
          </button>
        </div>
      </div>
    </div>
  );
};
