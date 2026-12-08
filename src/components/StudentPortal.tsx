import React, { useState, useEffect, useCallback } from 'react';
import { FileCheck2, Receipt, ShieldAlert } from 'lucide-react';
import type { Campaign, Submission } from '../types';
import { getCampaigns } from '../services/campaigns';
import { supabase } from '../lib/supabase';
import { getDepartmentName } from '../lib/utils';
import { InstallPWA } from './InstallPWA';
import { PaymentForm } from '../features/student/PaymentForm';
import { ReceiptLookup } from '../features/student/ReceiptLookup';
import { CollectionQrModal } from '../features/student/CollectionQrModal';

interface StudentPortalProps {
  classSlug: string;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({ classSlug }) => {
  const [activeTab, setActiveTab] = useState<'submit' | 'status'>('submit');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [loading, setLoading] = useState(navigator.onLine);
  const [classId, setClassId] = useState('');
  const [networkError, setNetworkError] = useState(!navigator.onLine);

  const [submittedSuccess, setSubmittedSuccess] = useState<Submission | null>(null);
  const [initialSearchMatric, setInitialSearchMatric] = useState('');
  const [qrSubmission, setQrSubmission] = useState<Submission | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Fetch class_id from slug, then load campaigns
  useEffect(() => {
    let mounted = true;

    if (!navigator.onLine) {
      setNetworkError(true);
      setLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        const { data: classData, error: classError } = await supabase
          .from('classes')
          .select('id')
          .eq('slug', classSlug)
          .single();

        if (classError || !classData) {
          console.error('Class not found for slug:', classSlug);
          if (mounted) setNetworkError(true);
          return;
        }

        const fetchedClassId = classData.id;
        if (mounted) setClassId(fetchedClassId);

        const data = await getCampaigns(fetchedClassId);
        if (!mounted) return;

        const active = data.filter((c) => c.is_active);
        setCampaigns(active);
        setSelectedCampaignId((prev) => prev || (active.length > 0 ? active[0].id : ''));
        setNetworkError(false);
      } catch (err) {
        console.error(err);
        if (mounted) setNetworkError(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, [classSlug]);

  if (networkError) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center animate-in fade-in duration-200">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-6">
          <ShieldAlert className="w-10 h-10 text-rose-600" />
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">Connection Lost</h2>
        <p className="text-sm text-slate-500 max-w-sm mb-8">
          We couldn't connect to the database to load the payment items. Please check your internet connection.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-6 pb-24 animate-in fade-in duration-500 relative">
      <InstallPWA />

      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
          {getDepartmentName(classSlug)} Dues
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Save yourself the stress of uploading a fake receipt, it will be rejected.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex p-1 bg-slate-100/80 rounded-2xl mb-8 shadow-inner border border-slate-200/50">
        <button
          onClick={() => {
            setActiveTab('submit');
            setSubmittedSuccess(null);
          }}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'submit'
              ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Receipt className="w-4 h-4" /> Pay
        </button>
        <button
          onClick={() => setActiveTab('status')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'status'
              ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileCheck2 className="w-4 h-4" /> Track Status
        </button>
      </div>

      {activeTab === 'submit' ? (
        <PaymentForm
          classId={classId}
          campaigns={campaigns}
          loading={loading}
          selectedCampaignId={selectedCampaignId}
          onSelectCampaign={setSelectedCampaignId}
          submittedSuccess={submittedSuccess}
          onSubmitted={setSubmittedSuccess}
          onTrackStatus={(matric) => {
            setInitialSearchMatric(matric);
            setActiveTab('status');
          }}
          onToast={showToast}
        />
      ) : (
        <ReceiptLookup
          classId={classId}
          initialMatric={initialSearchMatric}
          onShowQr={setQrSubmission}
          onReupload={(campaignId) => {
            setSelectedCampaignId(campaignId);
            setActiveTab('submit');
          }}
        />
      )}

      <CollectionQrModal submission={qrSubmission} onClose={() => setQrSubmission(null)} />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-4 sm:right-6 z-50 animate-in slide-in-from-bottom-2 fade-in duration-200">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs sm:text-sm font-bold flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-slate-900 text-emerald-400 border-emerald-500/40'
                : 'bg-rose-900 text-rose-100 border-rose-700'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
