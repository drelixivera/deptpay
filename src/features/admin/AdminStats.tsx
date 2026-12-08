import React from 'react';
import { Wallet, Clock, Users, Layers } from 'lucide-react';
import type { SubmissionStatus } from '../../types';

interface AdminStatsProps {
  totalApprovedAmount: number;
  pendingCount: number;
  approvedCount: number;
  collectedCount: number;
  activeCampaignsCount: number;
  statusFilter: 'all' | SubmissionStatus | 'collected';
  onToggleFilter: (status: 'pending' | 'approved') => void;
  onManageClick: () => void;
}

export const AdminStats: React.FC<AdminStatsProps> = ({
  totalApprovedAmount,
  pendingCount,
  approvedCount,
  collectedCount,
  activeCampaignsCount,
  statusFilter,
  onToggleFilter,
  onManageClick,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
          <Wallet className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
            Verified Total
          </span>
          <div className="text-base sm:text-xl font-black text-slate-900 truncate mt-0.5">
            ₦{totalApprovedAmount.toLocaleString()}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onToggleFilter('pending')}
        className={`text-left bg-white p-4 sm:p-5 rounded-2xl border shadow-2xs flex items-center gap-3.5 transition-all cursor-pointer hover:border-amber-300 ${
          statusFilter === 'pending'
            ? 'border-amber-400 ring-2 ring-amber-500/20'
            : 'border-slate-200/80'
        }`}
      >
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 relative">
          <Clock className="w-5 h-5" />
          {pendingCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-amber-500 rounded-full animate-ping" />
          )}
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
            Pending
          </span>
          <div className="text-base sm:text-xl font-black text-slate-900 truncate mt-0.5">
            {pendingCount}{' '}
            <span className="text-xs font-semibold text-slate-500">
              {pendingCount === 1 ? 'receipt' : 'receipts'}
            </span>
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onToggleFilter('approved')}
        className={`text-left bg-white p-4 sm:p-5 rounded-2xl border shadow-2xs flex items-center gap-3.5 transition-all cursor-pointer hover:border-emerald-300 ${
          statusFilter === 'approved'
            ? 'border-emerald-400 ring-2 ring-emerald-500/20'
            : 'border-slate-200/80'
        }`}
      >
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
          <Users className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
            Approved
          </span>
          <div className="text-base sm:text-xl font-black text-slate-900 truncate flex items-baseline gap-1 mt-0.5">
            {approvedCount} <span className="text-xs font-semibold text-slate-500">total</span>
          </div>
          <div className="text-[11px] font-bold text-emerald-600 mt-0.5 truncate">
            {collectedCount} collected
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={onManageClick}
        className="text-left bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 hover:border-indigo-300 shadow-2xs flex items-center gap-3.5 transition-all cursor-pointer"
      >
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
          <Layers className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
            Active Items
          </span>
          <div className="text-base sm:text-xl font-black text-slate-900 truncate mt-0.5">
            {activeCampaignsCount}{' '}
            <span className="text-xs font-semibold text-slate-500">
              {activeCampaignsCount === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>
      </button>
    </div>
  );
};
