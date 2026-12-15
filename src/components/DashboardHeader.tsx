import {
  Plus,
  Archive,
  FileSpreadsheet,
  LogOut,
  RotateCcw,
  Pencil,
  PackageCheck,
} from 'lucide-react';
import type { Campaign } from '../types';

interface DashboardHeaderProps {
  campaign?: Campaign;
  onSwitch: () => void;
  onEdit: (campaign: Campaign) => void;
  onNewItem: () => void;
  onManage: () => void;
  onExport: () => void;
  onDistribution: () => void;
  onLogout: () => void;
}

export const DashboardHeader = ({
  campaign,
  onSwitch,
  onEdit,
  onNewItem,
  onManage,
  onExport,
  onDistribution,
  onLogout,
}: DashboardHeaderProps) => (
  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
    <div className="flex items-start justify-between gap-3 min-w-0">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md">
            Active Collection
          </span>
          {campaign?.course_code && (
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
              {campaign.course_code}
            </span>
          )}
          {campaign && (
            <span className="text-[11px] font-extrabold text-slate-700">
              ₦{campaign.amount.toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
            {campaign?.title || 'Loading...'}
          </h1>
          <button
            onClick={onSwitch}
            title="Switch to another payment item"
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Switch</span>
          </button>
          {campaign && (
            <button
              onClick={() => onEdit(campaign)}
              title="Edit bank details and item info"
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-indigo-50 border border-slate-200 text-slate-600 hover:text-indigo-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Log Out */}
      <button
        onClick={onLogout}
        title="Log Out"
        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0 lg:hidden"
      >
        <LogOut className="w-5 h-5" />
      </button>
    </div>

    {/* Action Bar */}
    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
      <button
        onClick={onNewItem}
        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer whitespace-nowrap"
      >
        <Plus className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>New Item</span>
      </button>

      <button
        onClick={onManage}
        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer whitespace-nowrap"
      >
        <Archive className="w-4 h-4 text-slate-500 shrink-0" />
        <span>Manage</span>
      </button>

      <button
        onClick={onExport}
        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer whitespace-nowrap"
      >
        <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>Export PDF</span>
      </button>

      <button
        onClick={onDistribution}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer whitespace-nowrap"
      >
        <PackageCheck className="w-4 h-4 shrink-0" />
        <span>Distribution</span>
      </button>

      <button
        onClick={onLogout}
        title="Log Out"
        className="hidden lg:inline-flex p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0 ml-1"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  </div>
);