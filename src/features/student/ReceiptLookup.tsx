import React, { useState } from 'react';
import { CheckCircle2, Clock, QrCode, Search, XCircle } from 'lucide-react';
import type { Submission } from '../../types';
import { getSubmissionsByMatric } from '../../services/submissions';

interface ReceiptLookupProps {
  classId: string;
  initialMatric?: string;
  onShowQr: (submission: Submission) => void;
  onReupload: (campaignId: string) => void;
}

export const ReceiptLookup: React.FC<ReceiptLookupProps> = ({
  classId,
  initialMatric = '',
  onShowQr,
  onReupload,
}) => {
  const [searchMatric, setSearchMatric] = useState(initialMatric);
  const [searchedSubmissions, setSearchedSubmissions] = useState<Submission[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const handleSearchStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchMatric.trim()) return;

    setIsSearching(true);
    setSearchError('');
    try {
      const results = await getSubmissionsByMatric(searchMatric.trim(), classId);
      setSearchedSubmissions(results);
    } catch {
      if (!navigator.onLine) setSearchError('You are currently offline.');
      else setSearchError('Could not retrieve status. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 mb-1">Check Status</h2>
        <p className="text-xs text-slate-500 mb-4">Enter your matric number to verify payments.</p>
        <form onSubmit={handleSearchStatus} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="e.g. 2024XXXXXX"
            value={searchMatric}
            onChange={(e) => setSearchMatric(e.target.value)}
            className="flex-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="px-5 bg-slate-900 text-white font-bold text-sm rounded-xl hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {isSearching ? '...' : <Search className="w-5 h-5" />}
          </button>
        </form>
        {searchError && <p className="text-xs text-rose-600 mt-2 font-medium">{searchError}</p>}
      </div>

      {searchedSubmissions && (
        <div className="space-y-3 animate-in fade-in duration-300">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 px-1">
            Results ({searchedSubmissions.length})
          </h3>

          {searchedSubmissions.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center shadow-sm">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-slate-300" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">No payments found</h3>
              <p className="text-xs text-slate-500">
                We couldn't find any submissions for{' '}
                <span className="font-mono font-bold text-slate-700">{searchMatric}</span>.
              </p>
            </div>
          ) : (
            searchedSubmissions.map((sub) => (
              <div key={sub.id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm text-slate-900">{sub.campaign?.title || 'Fee'}</span>
                    {sub.campaign?.course_code && (
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">
                        {sub.campaign.course_code}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {sub.full_name} • {new Date(sub.created_at).toLocaleDateString('en-GB')}
                  </p>
                  {sub.status === 'rejected' && sub.rejection_reason && (
                    <div className="mt-2 text-xs p-2 bg-rose-50 text-rose-800 rounded-lg border border-rose-100">
                      <span className="font-bold">Note:</span> {sub.rejection_reason}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  {sub.status === 'approved' && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                      </span>

                      {sub.collected_at && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Collected
                        </span>
                      )}

                      {!sub.collected_at && (
                        <button
                          onClick={() => onShowQr(sub)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" /> Show QR
                        </button>
                      )}
                    </div>
                  )}
                  {sub.status === 'pending' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100">
                      <Clock className="w-3.5 h-3.5" /> Pending
                    </span>
                  )}
                  {sub.status === 'rejected' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100">
                      <XCircle className="w-3.5 h-3.5" /> Rejected
                    </span>
                  )}

                  {sub.status === 'rejected' && (
                    <button
                      onClick={() => onReupload(sub.campaign_id)}
                      className="text-xs text-emerald-600 font-bold hover:underline cursor-pointer"
                    >
                      Re-upload &rarr;
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
