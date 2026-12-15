import { Eye, CheckCircle, Phone } from 'lucide-react';
import type { Submission } from '../types';
import { StatusBadge } from './ui/StatusBadge';

interface SubmissionCardListProps {
  submissions: Submission[]; // the current page only
  isEmpty: boolean; // true when nothing matches the filters at all
  loading: boolean;
  selectableCount: number;
  allPageSelected: boolean;
  selectedIds: string[];
  isApprovable: (sub: Submission) => boolean;
  onToggleSelectAll: () => void;
  onToggleSelectOne: (id: string) => void;
  onInspect: (sub: Submission) => void;
  onApprove: (id: string) => void;
}

export const SubmissionCardList = ({
  submissions,
  isEmpty,
  loading,
  selectableCount,
  allPageSelected,
  selectedIds,
  isApprovable,
  onToggleSelectAll,
  onToggleSelectOne,
  onInspect,
  onApprove,
}: SubmissionCardListProps) => (
  <div className="block md:hidden divide-y divide-slate-100">
    {!loading && selectableCount > 0 && (
      <div className="px-3.5 py-2 bg-slate-50/70 flex items-center justify-between text-xs">
        <label className="flex items-center gap-2 font-bold text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={allPageSelected}
            onChange={onToggleSelectAll}
            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
          />
          <span>Select all approvable on page ({selectableCount})</span>
        </label>
      </div>
    )}

    {loading ? (
      <div className="text-center py-10 text-slate-400 text-xs">Loading submissions...</div>
    ) : isEmpty ? (
      <div className="text-center py-10 text-slate-400 text-xs">
        No submissions match this filter.
      </div>
    ) : (
      submissions.map((sub) => (
        <div key={sub.id} className="p-3.5 hover:bg-slate-50/60 transition-colors space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              {isApprovable(sub) && (
                <input
                  type="checkbox"
                  checked={selectedIds.includes(sub.id)}
                  onChange={() => onToggleSelectOne(sub.id)}
                  aria-label={`Select ${sub.full_name}`}
                  className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                />
              )}
              <div className="min-w-0">
                <h2 className="font-extrabold text-slate-900 text-sm truncate">{sub.full_name}</h2>
                <span className="font-mono font-bold text-xs text-emerald-800">
                  {sub.matric_number}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <StatusBadge status={sub.status} size="sm" />

              {sub.collected_at && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Collected
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            {sub.phone_number ? (
              <div className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>{sub.phone_number}</span>
              </div>
            ) : (
              <span />
            )}
            <span>{new Date(sub.created_at).toLocaleDateString('en-GB')}</span>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => onInspect(sub)}
              className="flex-1 py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              <span>Inspect Receipt</span>
            </button>

            {isApprovable(sub) && (
              <button
                onClick={() => onApprove(sub.id)}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 active:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Approve</span>
              </button>
            )}
          </div>
        </div>
      ))
    )}
  </div>
);