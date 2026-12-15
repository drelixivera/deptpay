import { CheckCircle } from 'lucide-react';

interface BulkActionBarProps {
  selectedCount: number;
  isApproving: boolean;
  onClear: () => void;
  onApprove: () => void;
}

export const BulkActionBar = ({
  selectedCount,
  isApproving,
  onClear,
  onApprove,
}: BulkActionBarProps) => (
  <div className="px-3 sm:px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 animate-in fade-in duration-150">
    <span className="text-xs font-bold text-emerald-900">
      {selectedCount} {selectedCount === 1 ? 'receipt' : 'receipts'} selected
    </span>
    <div className="flex items-center gap-2">
      <button
        onClick={onClear}
        disabled={isApproving}
        className="px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer disabled:opacity-50"
      >
        Clear
      </button>
      <button
        onClick={onApprove}
        disabled={isApproving}
        className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
      >
        <CheckCircle className="w-3.5 h-3.5" />
        <span>{isApproving ? 'Approving...' : `Approve Selected (${selectedCount})`}</span>
      </button>
    </div>
  </div>
);