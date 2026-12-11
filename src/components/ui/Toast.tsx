import type { ToastState } from '../../hooks/useToast';

const STYLES: Record<ToastState['type'], string> = {
  success: 'bg-slate-900 text-emerald-400 border-emerald-500/40 shadow-emerald-500/10',
  error: 'bg-rose-900 text-rose-100 border-rose-700',
  info: 'bg-slate-900 text-slate-100 border-slate-700',
};

export const Toast = ({ toast }: { toast: ToastState | null }) => {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-4 sm:right-6 z-50 animate-in slide-in-from-bottom-2 fade-in duration-200"
    >
      <div
        className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs sm:text-sm font-bold flex items-center gap-2 ${STYLES[toast.type]}`}
      >
        <span>{toast.message}</span>
      </div>
    </div>
  );
};