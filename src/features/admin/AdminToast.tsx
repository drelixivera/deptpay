import React from 'react';

export interface ToastState {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AdminToastProps {
  toast: ToastState | null;
}

export const AdminToast: React.FC<AdminToastProps> = ({ toast }) => {
  if (!toast) return null;

  return (
    <div className="fixed bottom-5 right-4 sm:right-6 z-50 animate-in slide-in-from-bottom-2 fade-in duration-200">
      <div
        className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs sm:text-sm font-bold flex items-center gap-2 ${
          toast.type === 'success'
            ? 'bg-slate-900 text-emerald-400 border-emerald-500/40 shadow-emerald-500/10'
            : toast.type === 'error'
            ? 'bg-rose-900 text-rose-100 border-rose-700'
            : 'bg-slate-900 text-slate-100 border-slate-700'
        }`}
      >
        <span>{toast.message}</span>
      </div>
    </div>
  );
};
