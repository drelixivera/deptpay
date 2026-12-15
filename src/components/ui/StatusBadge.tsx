import type { SubmissionStatus } from '../../types';

const COLORS: Record<SubmissionStatus, string> = {
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
};

const SIZES = {
  sm: 'text-[10px] font-black',
  md: 'text-[11px] font-bold',
} as const;

interface StatusBadgeProps {
  status: SubmissionStatus;
  size?: keyof typeof SIZES;
  className?: string;
}

export const StatusBadge = ({ status, size = 'sm', className = '' }: StatusBadgeProps) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded-full uppercase tracking-wider ${SIZES[size]} ${COLORS[status]} ${className}`}
  >
    {status}
  </span>
);