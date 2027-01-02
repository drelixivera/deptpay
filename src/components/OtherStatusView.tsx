import React from 'react';
import { AlertCircle, LogOut } from 'lucide-react';

interface OtherStatusViewProps {
  status?: string;
  onSignOut: () => void;
}

export const OtherStatusView: React.FC<OtherStatusViewProps> = ({ status, onSignOut }) => {
  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full space-y-4">
        <div className="w-14 h-14 bg-rose-100 text-rose-700 rounded-2xl flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Class Access Restricted</h2>
        <p className="text-xs text-slate-500">
          Your class status is <span className="font-bold uppercase text-slate-700">{status || 'unknown'}</span>. Please contact support.
        </p>
        <button
          onClick={onSignOut}
          className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
};
