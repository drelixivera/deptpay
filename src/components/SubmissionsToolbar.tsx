import { Search, RotateCcw } from 'lucide-react';
import type { StatusFilter } from './MetricsGrid';

const FILTERS: StatusFilter[] = ['all', 'pending', 'approved', 'collected', 'rejected'];

interface SubmissionsToolbarProps {
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  pendingCount: number;
  loading: boolean;
  onRefresh: () => void;
}

export const SubmissionsToolbar = ({
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  pendingCount,
  loading,
  onRefresh,
}: SubmissionsToolbarProps) => (
  <div className="p-3 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
    <div className="flex items-center justify-between sm:justify-start gap-1 bg-slate-200/70 p-1 rounded-xl overflow-x-auto">
      {FILTERS.map((status) => (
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
);