import React, { useState, useEffect, useRef, useCallback } from 'react';
import {  
  Check, 
  Copy, 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Building2, 
  ShieldAlert,  
  ArrowRight,
  Receipt,
  FileCheck2,
  Image,
  ChevronDown
} from 'lucide-react';
import type { Campaign, Submission } from '../types';
import { getCampaigns, submitReceipt, getSubmissionsByMatric } from '../lib/api';
import { supabase } from '../lib/supabase';
import { getDepartmentName } from '../lib/utils';
import { InstallPWA } from './InstallPWA';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, X } from 'lucide-react'; 

interface StudentPortalProps {
  classSlug: string;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({ classSlug }) => {
  const [activeTab, setActiveTab] = useState<'submit' | 'status'>('submit');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [loading, setLoading] = useState(navigator.onLine);
  const [classId, setClassId] = useState<string>('');

  // Form State
  const [fullName, setFullName] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('deptpay_saved_student');
      if (raw) return (JSON.parse(raw) as { fullName: string }).fullName ?? '';
    } catch { /* ignore */ }
    return '';
  });
  const [matricNumber, setMatricNumber] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('deptpay_saved_student');
      if (raw) return (JSON.parse(raw) as { matricNumber: string }).matricNumber ?? '';
    } catch { /* ignore */ }
    return '';
  });
  const [phoneNumber, setPhoneNumber] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('deptpay_saved_student');
      if (raw) return (JSON.parse(raw) as { phoneNumber: string }).phoneNumber ?? '';
    } catch { /* ignore */ }
    return '';
  });

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedBank, setCopiedBank] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedSuccess, setSubmittedSuccess] = useState<Submission | null>(null);
  const [networkError, setNetworkError] = useState(!navigator.onLine);

  // Status Tracker State
  const [searchMatric, setSearchMatric] = useState('');
  const [searchedSubmissions, setSearchedSubmissions] = useState<Submission[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  // QR modal state
  const [qrSubmission, setQrSubmission] = useState<Submission | null>(null);

  // Remember Me State
  const [savedStudent, setSavedStudent] = useState<{ fullName: string; matricNumber: string; phoneNumber: string } | null>(() => {
    try {
      const raw = localStorage.getItem('deptpay_saved_student');
      if (raw) {
        const p = JSON.parse(raw) as { fullName: string; matricNumber: string; phoneNumber: string };
        if (p.fullName && p.matricNumber) return p;
      }
    } catch { /* ignore */ }
    return null;
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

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

  const clearSavedStudent = () => {
    localStorage.removeItem('deptpay_saved_student');
    setSavedStudent(null);
    setFullName('');
    setMatricNumber('');
    setPhoneNumber('');
  };
  
  const selectedCampaign = campaigns.find(c => c.id === selectedCampaignId);

  const handleCopyAccount = () => {
    if (!selectedCampaign) return;
    navigator.clipboard.writeText(selectedCampaign.account_number);
    setCopiedBank(true);
    showToast('Account number copied!', 'success');
    setTimeout(() => setCopiedBank(false), 2000);
  };

  const handleImageSelection = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload an image file (PNG, JPG, or WEBP)');
      return;
    }
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setReceiptFile(file);
    setErrorMsg('');
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageSelection(e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageSelection(e.dataTransfer.files[0]);
    }
  };

  // Keyboard paste listener
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        const items = e.clipboardData?.items;
        if (!items) return;
        let hasImage = false;
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            hasImage = true;
            break;
          }
        }
        if (!hasImage) return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            const ext = file.type.split('/')[1] || 'png';
            const namedFile = new File([file], `pasted_receipt_${Date.now()}.${ext}`, { type: file.type });
            handleImageSelection(namedFile);
            showToast('Receipt pasted!', 'success');
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleImageSelection]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedCampaignId) return setErrorMsg('Please select a payment item.');
    if (!fullName.trim()) return setErrorMsg('Please enter your full name.');
    if (!matricNumber.trim()) return setErrorMsg('Please enter your matriculation number.');
    if (!receiptFile) return setErrorMsg('Please upload a receipt.');

    setIsSubmitting(true);
    try {
      const existing = await getSubmissionsByMatric(matricNumber, classId);
      const campaignExisting = existing.filter((s) => s.campaign_id === selectedCampaignId);

      const approved = campaignExisting.find((s) => s.status === 'approved');
      if (approved) {
        setErrorMsg('You already have an approved and verified payment for this item! Check the "Track Status" tab to view your confirmation.');
        setIsSubmitting(false);
        return;
      }

      const pending = campaignExisting.find((s) => s.status === 'pending');
      if (pending) {
        setErrorMsg('You already have a receipt pending verification for this item. Please wait for your class rep to review it.');
        setIsSubmitting(false);
        return;
      }

      await executeSubmission(selectedCampaignId, classId, fullName, matricNumber, phoneNumber, receiptFile);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not check existing submissions. Please try again.');
      setIsSubmitting(false);
    }
  };

  const executeSubmission = async (
    cId: string, classId: string, name: string, matric: string, phone: string, file: File
  ) => {
    setIsSubmitting(true);
    try {
      const result = await submitReceipt(cId, classId, name, matric, phone, file);
      setSubmittedSuccess(result);
      import('canvas-confetti').then((m) => m.default({ particleCount: 80, spread: 60, origin: { y: 0.6 } })).catch(() => {});

      try {
        const toSave = { fullName: name, matricNumber: matric, phoneNumber: phone };
        localStorage.setItem('deptpay_saved_student', JSON.stringify(toSave));
        setSavedStudent(toSave);
      } catch { /* ignore */ }
      
      setFullName(''); setMatricNumber(''); setPhoneNumber(''); setReceiptFile(null); setPreviewUrl(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSearchStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchMatric.trim()) return;

    setIsSearching(true);
    setSearchError('');
    try {
      const results = await getSubmissionsByMatric(searchMatric.trim(), classId);
      setSearchedSubmissions(results);
    } catch (err: unknown) {
      if (!navigator.onLine) setSearchError('You are currently offline.');
      else setSearchError('Could not retrieve status. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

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
        <button onClick={() => window.location.reload()} className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs cursor-pointer">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-6 pb-24 animate-in fade-in duration-500 relative">

      {/* INSTALL FAB BUTTON */}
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
          onClick={() => { setActiveTab('submit'); setSubmittedSuccess(null); }}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'submit' ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Receipt className="w-4 h-4" /> Pay
        </button>
        <button
          onClick={() => setActiveTab('status')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'status' ? 'bg-white text-slate-900 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileCheck2 className="w-4 h-4" /> Track Status
        </button>
      </div>

      {/* TAB 1: SUBMIT */}
      {activeTab === 'submit' && (
        <>
          {submittedSuccess ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-8 text-center animate-in zoom-in-95 duration-300">
              <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Receipt Submitted!</h2>
              <p className="text-sm text-slate-500 mb-6">
                Your payment for <span className="font-semibold text-slate-800">{submittedSuccess.full_name}</span> is now pending verification.
              </p>

              <div className="bg-slate-50 rounded-2xl p-4 text-left border border-slate-100 mb-8 space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Matric:</span>
                  <span className="font-mono font-bold text-slate-900">{submittedSuccess.matric_number}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-100 text-xs">
                    🟡 Pending Review
                  </span>
                </div>
              </div>

              <button
                onClick={() => { setSearchMatric(submittedSuccess.matric_number); setActiveTab('status'); }}
                className="w-full py-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors shadow-md cursor-pointer"
              >
                Track Approval Status
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Step 1: Select Item */}
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                  Select Payment Item
                </label>
                {loading ? (
                  <div className="animate-pulse h-12 bg-slate-100 rounded-xl">Loading...</div>
                ) : (
                  <div className="relative">
                    <select
                      value={selectedCampaignId}
                      onChange={(e) => setSelectedCampaignId(e.target.value)}
                      className="w-full appearance-none p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none cursor-pointer"
                    >
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.course_code ? `[${c.course_code}] ` : ''}{c.title} — ₦{c.amount.toLocaleString()}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
                  </div>
                )}
              </div>

              {/* Step 2: Bank Card */}
              {selectedCampaign && (
                <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden border border-slate-800">
                  <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none"></div>
                  
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2 text-emerald-400">
                      <Building2 className="w-5 h-5" />
                      <span className="text-xs font-bold uppercase tracking-widest">Transfer To</span>
                    </div>
                    <span className="text-lg font-black text-emerald-300">₦{selectedCampaign.amount.toLocaleString()}</span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Bank</p>
                      <p className="font-bold text-sm">{selectedCampaign.bank_name}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Account Number</p>
                      <div className="flex items-center justify-between bg-white/10 rounded-xl p-3 border border-white/10">
                        <span className="font-mono text-xl font-bold tracking-wider">{selectedCampaign.account_number}</span>
                        <button
                          onClick={handleCopyAccount}
                          className="bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          {copiedBank ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copiedBank ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Account Name</p>
                      <p className="font-bold text-sm">{selectedCampaign.account_name}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Upload Form */}
              <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-6">
                
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                    Upload Receipt
                  </label>
                  
                  {previewUrl ? (
                    <div className="relative rounded-2xl border-2 border-emerald-400 overflow-hidden group">
                      <img src={previewUrl} alt="Receipt" className="w-full h-48 object-cover bg-slate-50" />
                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                         <button type="button" onClick={() => fileInputRef.current?.click()} className="bg-white text-slate-900 font-bold text-xs px-4 py-2 rounded-lg cursor-pointer">Change</button>
                         <button type="button" onClick={() => { setReceiptFile(null); setPreviewUrl(null); }} className="bg-rose-600 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer">Remove</button>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-emerald-500 text-white text-[10px] font-bold uppercase text-center py-1">
                        Ready to submit
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${
                        isDragging ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 bg-slate-50 hover:border-emerald-400 hover:bg-slate-100'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
                        <Image className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">Tap to upload screenshot</p>
                      <p className="text-xs text-slate-500 mt-1">or press Ctrl+V to paste</p>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Student Details
                    </label>
                    {savedStudent && (
                      <button type="button" onClick={clearSavedStudent} className="text-[10px] text-emerald-600 font-bold hover:underline cursor-pointer">
                        Not {savedStudent.fullName.split(' ')[0]}?
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    <input
                      type="text" required placeholder="Full Name (e.g. Ojo Daniel)"
                      value={fullName} onChange={(e) => setFullName(e.target.value)}
                      className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text" required placeholder="Matric No (2024...)"
                        value={matricNumber} onChange={(e) => setMatricNumber(e.target.value)}
                        className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                      <input
                        type="tel" placeholder="WhatsApp (Optional)"
                        value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" /><span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit" disabled={isSubmitting}
                  className="w-full py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Processing...</>
                  ) : (
                    <>Submit Receipt <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>
              </form>
            </div>
          )}
        </>
      )}

      {/* TAB 2: TRACK STATUS */}
      {activeTab === 'status' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 mb-1">Check Status</h2>
            <p className="text-xs text-slate-500 mb-4">Enter your matric number to verify payments.</p>
            <form onSubmit={handleSearchStatus} className="flex gap-2">
              <input
                type="text" required placeholder="e.g. 2024XXXXXX"
                value={searchMatric} onChange={(e) => setSearchMatric(e.target.value)}
                className="flex-1 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <button type="submit" disabled={isSearching} className="px-5 bg-slate-900 text-white font-bold text-sm rounded-xl hover:bg-slate-800 disabled:opacity-50 cursor-pointer">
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
                  <p className="text-xs text-slate-500">We couldn't find any submissions for <span className="font-mono font-bold text-slate-700">{searchMatric}</span>.</p>
                </div>
              ) : (
                searchedSubmissions.map((sub) => (
                  <div key={sub.id} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-sm text-slate-900">{sub.campaign?.title || 'Fee'}</span>
                        {sub.campaign?.course_code && (
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">{sub.campaign.course_code}</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{sub.full_name} • {new Date(sub.created_at).toLocaleDateString('en-GB')}</p>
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

                          {/* ADD THE COLLECTED BADGE HERE */}
                          {sub.collected_at && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Collected
                            </span>
                          )}

                          {/* Only show the QR code if they haven't collected yet */}
                          {!sub.collected_at && (
                            <button
                              onClick={() => setQrSubmission(sub)}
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
                          onClick={() => { setSelectedCampaignId(sub.campaign_id); setActiveTab('submit'); }}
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
      )}

      {/* QR Code Modal */}
      {qrSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-8 w-full max-w-sm text-center relative animate-in zoom-in-95">
            <button 
              onClick={() => setQrSubmission(null)}
              className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-bold text-slate-900 mb-1">Collection Ticket</h3>
            <p className="text-xs text-slate-500 mb-6">Show this to your Class Rep to collect your manual.</p>
            
            <div className="bg-white p-4 rounded-2xl border-4 border-slate-100 inline-block mb-4 shadow-sm">
              <QRCodeSVG 
                value={qrSubmission.id} 
                size={200}
                bgColor={"#ffffff"}
                fgColor={"#0f172a"}
                level={"H"}
              />
            </div>
            
            <div className="text-left bg-slate-50 p-4 rounded-xl border border-slate-100">
              <p className="text-xs text-slate-500">Student Name</p>
              <p className="font-bold text-slate-900">{qrSubmission.full_name}</p>
              <p className="text-xs text-slate-500 mt-2">Matric Number</p>
              <p className="font-mono font-bold text-emerald-700">{qrSubmission.matric_number}</p>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-4 sm:right-6 z-50 animate-in slide-in-from-bottom-2 fade-in duration-200">
          <div className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs sm:text-sm font-bold flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-slate-900 text-emerald-400 border-emerald-500/40' : 'bg-rose-900 text-rose-100 border-rose-700'
          }`}>
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
