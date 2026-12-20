import React from 'react';
import { AlertCircle, Terminal, FileCode, ExternalLink } from 'lucide-react';

export const SetupRequired: React.FC = () => {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-8 sm:p-10 text-slate-800">
        <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 mb-6">
          <AlertCircle className="w-6 h-6" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-2">
          Supabase Setup Required
        </h1>
        <p className="text-slate-600 text-sm mb-6 leading-relaxed">
          DeptPay requires Supabase connection credentials to operate. The required environment variables <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono text-emerald-700">VITE_SUPABASE_URL</code> and <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono text-emerald-700">VITE_SUPABASE_ANON_KEY</code> are currently missing or unconfigured.
        </p>

        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mb-6 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Terminal className="w-4 h-4 text-emerald-600" />
            <span>How to configure:</span>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-slate-600 pl-1">
            <li>
              Copy <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">.env.example</code> to <code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">.env</code> in the project root.
            </li>
            <li>
              Fill in your Supabase project URL and Anon Key from your <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline inline-flex items-center gap-0.5">Supabase Dashboard <ExternalLink className="w-3 h-3" /></a>.
            </li>
            <li>
              Restart your Vite development server (<code className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200">npm run dev</code>).
            </li>
          </ol>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <FileCode className="w-4 h-4" />
          <span>Reference template available in <code className="font-mono text-slate-600">.env.example</code></span>
        </div>
      </div>
    </div>
  );
};
