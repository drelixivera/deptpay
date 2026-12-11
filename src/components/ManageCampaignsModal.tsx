import { Archive, ArchiveRestore, Trash2, Pencil, X } from 'lucide-react';
import type { Campaign } from '../types';

interface ManageCampaignsModalProps {
  campaigns: Campaign[];
  onClose: () => void;
  onEdit: (campaign: Campaign) => void;
  onToggle: (id: string, currentStatus: boolean) => void;
  onDelete: (id: string, title: string) => void;
}

export const ManageCampaignsModal = ({
  campaigns,
  onClose,
  onEdit,
  onToggle,
  onDelete,
}: ManageCampaignsModalProps) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
    <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-4 sm:p-6 border border-slate-100 animate-in zoom-in-95 max-h-[92vh] flex flex-col">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Manage Payment Items</h2>
          <p className="text-xs text-slate-500">
            Edit details, archive old items to hide them from students, or permanently delete them.
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="overflow-y-auto space-y-2 flex-1">
        {campaigns.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">No campaigns created yet.</div>
        ) : (
          campaigns.map((c) => (
            <div
              key={c.id}
              className="p-3 border border-slate-200 rounded-xl flex items-center justify-between gap-3 bg-slate-50/50"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-900 text-sm truncate">{c.title}</div>
                <div className="text-[11px] text-slate-500">
                  ₦{c.amount.toLocaleString()} • {c.course_code || 'No Code'}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {c.is_active ? 'Active' : 'Archived'}
                </span>
                <button
                  onClick={() => onEdit(c)}
                  title="Edit details"
                  className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onToggle(c.id, c.is_active)}
                  title={c.is_active ? 'Archive (Hide from students)' : 'Activate (Show to students)'}
                  className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                >
                  {c.is_active ? <Archive className="w-4 h-4" /> : <ArchiveRestore className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => onDelete(c.id, c.title)}
                  title="Delete permanently"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);