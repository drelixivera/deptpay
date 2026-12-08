import React from 'react';
import { CheckCircle, Eye, Phone, RotateCcw, Search } from 'lucide-react';
import type { Submission, SubmissionStatus } from '../../types';

interface SubmissionsTableProps {
  loading: boolean;
  submissions: Submission[];
  filteredTotal: number;
  statusFilter: 'all' | SubmissionStatus | 'collected';
  onStatusFilterChange: (status: 'all' | SubmissionStatus | 'collected') => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  pendingCount: number;
  selectedIds: string[];
  isBulkApproving: boolean;
  allPageSelected: boolean;
  selectableCountOnPage: number;
  isApprovable: (sub: Submission) => boolean;
  onToggleSelectOne: (id: string) => void;
  onToggleSelectAllPage: () => void;
  onClearSelection: () => void;
  onBulkApprove: () => void;
  onRefresh: () => void;
  onInspect: (sub: Submission) => void;
  onApprove: (id: string) => void;
  currentPage: number;
  totalPages: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export const SubmissionsTable: React.FC<SubmissionsTableProps> = ({
  loading,
  submissions,
  filteredTotal,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  pendingCount,
  selectedIds,
  isBulkApproving,
  allPageSelected,
  selectableCountOnPage,
  isApprovable,
  onToggleSelectOne,
  onToggleSelectAllPage,
  onClearSelection,
  onBulkApprove,
  onRefresh,
  onInspect,
  onApprove,
  currentPage,
  totalPages,
  itemsPerPage,
  onPageChange,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
      {/* Filter & Search Bar */}
      <div className="p-3 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center justify-between sm:justify-start gap-1 bg-slate-200/70 p-1 rounded-xl overflow-x-auto">
          {(['all', 'pending', 'approved', 'collected', 'rejected'] as const).map((status) => (
            <button
              key={status}
              onClick={() => onStatusFilterChange(status)}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer text-center whitespace-nowrap flex items-center justify-center gap-1.5 ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{status}</span>
              {status === 'pending' && pendingCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search matric or name..."
              className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
          <button
            onClick={onRefresh}
            title="Refresh submissions"
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="px-3 sm:px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 animate-in fade-in duration-150">
          <span className="text-xs font-bold text-emerald-900">
            {selectedIds.length} {selectedIds.length === 1 ? 'receipt' : 'receipts'} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClearSelection}
              disabled={isBulkApproving}
              className="px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer disabled:opacity-50"
            >
              Clear
            </button>
            <button
              onClick={onBulkApprove}
              disabled={isBulkApproving}
              className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>{isBulkApproving ? 'Approving...' : `Approve Selected (${selectedIds.length})`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile cards */}
      <div className="block md:hidden divide-y divide-slate-100">
        {!loading && selectableCountOnPage > 0 && (
          <div className="px-3.5 py-2 bg-slate-50/70 flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 font-bold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={allPageSelected}
                onChange={onToggleSelectAllPage}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span>Select all approvable on page ({selectableCountOnPage})</span>
            </label>
          </div>
        )}
        {loading ? (
          <div className="text-center py-10 text-slate-400 text-xs">Loading submissions...</div>
        ) : filteredTotal === 0 ? (
          <div className="text-center py-10 text-slate-400 text-xs">No submissions match this filter.</div>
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
                    <span className="font-mono font-bold text-xs text-emerald-800">{sub.matric_number}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      sub.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : sub.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {sub.status}
                  </span>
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

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="py-3 pl-4 pr-2 w-10">
                {selectableCountOnPage > 0 && (
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={onToggleSelectAllPage}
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
            ) : filteredTotal === 0 ? (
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
                      <span className="text-[11px] text-slate-400 font-normal">{sub.phone_number}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-800">{sub.matric_number}</td>
                  <td className="py-3.5 px-4 text-slate-500">
                    {new Date(sub.created_at).toLocaleDateString('en-GB')}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          sub.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : sub.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {sub.status}
                      </span>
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

      {/* Pagination Controls */}
      {!loading && filteredTotal > 0 && (
        <div className="p-3 sm:p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
            Showing <span className="font-bold text-slate-800">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
            <span className="font-bold text-slate-800">{Math.min(currentPage * itemsPerPage, filteredTotal)}</span> of{' '}
            <span className="font-bold text-slate-800">{filteredTotal}</span>
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Previous
            </button>
            <span className="text-xs font-bold text-slate-700 px-2">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
