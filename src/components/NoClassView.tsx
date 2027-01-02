import React from 'react';
import { ShieldCheck, LogOut, PlusCircle, KeyRound } from 'lucide-react';

interface NoClassViewProps {
  onCreateClass: () => void;
  onJoinCode: () => void;
  onSignOut: () => void;
}

export const NoClassView: React.FC<NoClassViewProps> = ({ onCreateClass, onJoinCode, onSignOut }) => {
  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full space-y-5">
        <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">No class yet</h2>
          <p className="text-xs text-slate-500">
            You are signed in, but your account is not associated with any class memberships yet. Create a class or join with an invite code.
          </p>
        </div>
        <div className="space-y-2.5">
          <button
            onClick={onCreateClass}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Create a class
          </button>
          <button
            onClick={onJoinCode}
            className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            Join with code
          </button>
        </div>
        <button
          onClick={onSignOut}
          className="w-full py-2 text-slate-400 hover:text-slate-600 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );
};
