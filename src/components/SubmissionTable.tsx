import { Eye, CheckCircle } from 'lucide-react';
import type { Submission } from '../types';
import { StatusBadge } from './ui/StatusBadge';

interface SubmissionTableProps {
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

export const SubmissionTable = ({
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
}: SubmissionTableProps) => (
  <div className="hidden md:block overflow-x-auto">
    <table className="w-full text-left text-xs">
      <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <tr>
          <th className="py-3 pl-4 pr-2 w-10">
            {selectableCount > 0 && (
              <input
                type="checkbox"
                checked={allPageSelected}
                onChange={onToggleSelectAll}
                title="Select all approvable on this page"
                aria-label="Select all approvable on this page"
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            )}
          </th>
          <th className="py-3 px-4">Student</th>
          <th className="py-3 px-4">Matric No</th>
          <th className="py-3 px-4">Submitted</th>
          <th className="py-3 px-4">Status</th>
          <th className="py-3 px-4 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {loading ? (
          <tr>
            <td colSpan={6} className="text-center py-10 text-slate-400">
              Loading records...
            </td>
          </tr>
        ) : isEmpty ? (
          <tr>
            <td colSpan={6} className="text-center py-12 text-slate-400">
              No submissions found matching this filter.
            </td>
          </tr>
        ) : (
          submissions.map((sub) => (
            <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
              <td className="py-3.5 pl-4 pr-2">
                {isApprovable(sub) && (
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(sub.id)}
                    onChange={() => onToggleSelectOne(sub.id)}
                    aria-label={`Select ${sub.full_name}`}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                )}
              </td>
              <td className="py-3.5 px-4 font-semibold text-slate-900">
                <div>{sub.full_name}</div>
                {sub.phone_number && (
                  <span className="text-[11px] text-slate-400 font-normal">
                    {sub.phone_number}
                  </span>
                )}
              </td>
              <td className="py-3.5 px-4 font-mono font-bold text-emerald-800">
                {sub.matric_number}
              </td>
              <td className="py-3.5 px-4 text-slate-500">
                {new Date(sub.created_at).toLocaleDateString('en-GB')}
              </td>
              <td className="py-3.5 px-4">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <StatusBadge status={sub.status} size="md" />

                  {sub.collected_at && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                      <CheckCircle className="w-3 h-3" />
                      Collected
                    </span>
                  )}
                </div>
              </td>
              <td className="py-3.5 px-4 text-right space-x-1">
                <button
                  onClick={() => onInspect(sub)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                  <span>Inspect</span>
                </button>

                {isApprovable(sub) && (
                  <button
                    onClick={() => onApprove(sub.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors shadow-2xs cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                )}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);