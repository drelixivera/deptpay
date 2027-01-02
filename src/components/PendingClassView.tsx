import React from 'react';
import { Clock, RotateCcw } from 'lucide-react';

interface PendingClassViewProps {
  classNameOrSlug?: string;
  onCheckStatus: () => void;
  onSignOut: () => void;
}

export const PendingClassView: React.FC<PendingClassViewProps> = ({ classNameOrSlug, onCheckStatus, onSignOut }) => {
  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full space-y-5">
        <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto">
          <Clock className="w-7 h-7 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">Waiting for approval</h2>
          <p className="text-xs text-slate-500">
            Your class <span className="font-bold text-slate-700">{classNameOrSlug}</span> is currently pending approval by super administrators.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCheckStatus}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Check Status
          </button>
          <button
            onClick={onSignOut}
            className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};

