import React, { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  CheckCircle,
  FileSpreadsheet,
  Plus,
  Search,
  Eye,
  Wallet,
  LogOut,
  UserCog,
  Layers,
  Phone,
  RotateCcw,
  Archive,
  ArchiveRestore,
  Trash2,
  X,
  Pencil, // <-- NEW
} from 'lucide-react';
import type { Campaign, Submission, SubmissionStatus, Profile } from '../types';
import {
  getCampaigns,
  getSubmissions,
  updateSubmissionStatus,
  createCampaign,
  updateCampaign, // <-- NEW
  signInRep,
  signOutRep,
  getCurrentRep,
  toggleCampaignStatus,
  deleteCampaign,
  getCurrentRepProfile,
} from '../lib/api';
import { exportSubmissionsToPDF } from '../lib/exportPdf';
import { ReceiptModal } from './ReceiptModal';
import { DistributionScanner } from './DistributionScanner';
import { PackageCheck } from 'lucide-react';


export const AdminPortal: React.FC = () => {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  
  // Campaign Lock State
  const [lockedCampaignId, setLockedCampaignId] = useState<string>('');
  const [repProfile, setRepProfile] = useState<Profile | null>(null);

  // Data state
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus | 'collected'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkApproving, setIsBulkApproving] = useState(false);

  // Modals & feedback
  const [activeReceipt, setActiveReceipt] = useState<Submission | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [showDistribution, setShowDistribution] = useState(false);

  // ---------------------------------------------------------------------------
  // NEW: Edit campaign state
  // ---------------------------------------------------------------------------
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    course_code: '',
    amount: '',
    bank_name: '',
    account_number: '',
    account_name: '',
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // On mount: check session and get profile
  useEffect(() => {
    getCurrentRep()
      .then(async (user) => {
        if (user) {
          setIsAuthenticated(true);
          const profile = await getCurrentRepProfile(); // <-- Fetch the Rep's class
          setRepProfile(profile);
        }
      })
      .finally(() => setAuthLoading(false));
  }, []);

  // Load campaigns on mount (only if we know the rep's class)
  useEffect(() => {
    if (repProfile?.class_id) {
      getCampaigns(repProfile.class_id) // <-- Pass the class ID
        .then(setCampaigns)
        .catch(console.error);
    }
  }, [repProfile]);

  // Load data when lockedCampaignId changes
  useEffect(() => {
    if (isAuthenticated && lockedCampaignId) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, lockedCampaignId]);

  // Reset pagination & bulk selection on filter change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [searchQuery, statusFilter, lockedCampaignId]);

  const loadData = async () => {
    if (!repProfile?.class_id) return; // Guard clause
    
    setLoading(true);
    try {
      const [camps, subs] = await Promise.all([
        getCampaigns(repProfile.class_id),
        getSubmissions(lockedCampaignId, repProfile.class_id), // <-- Pass class ID
      ]);
      setCampaigns(camps);
      setSubmissions(subs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    try {
      if (!repProfile?.class_id) return;

      const [camps, subs] = await Promise.all([
        getCampaigns(repProfile.class_id), // <-- Add class ID here!
        getSubmissions(lockedCampaignId, repProfile.class_id),
      ]);
      setCampaigns(camps);
      setSubmissions(subs);
      showToast('Records refreshed!', 'info');
    } catch {
      showToast('Could not refresh records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!navigator.onLine) {
      setLoginError('Network error. You are currently offline. Please check your internet connection.');
      return;
    }

    setLoggingIn(true);
    try {
      await signInRep(email.trim(), password);
      setIsAuthenticated(true);
      const profile = await getCurrentRepProfile();
      setRepProfile(profile);
    } catch (err: any) {
      if (err.message === 'Failed to fetch' || err.message?.includes('fetch')) {
        setLoginError('Network error. Please check your internet connection and try again.');
      } else {
        setLoginError(err?.message || 'Invalid email or password.');
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutRep();
    setIsAuthenticated(false);
    setLockedCampaignId('');
    setRepProfile(null); // <-- Clear profile
    setSubmissions([]);
    setCampaigns([]);
  };

  const handleApprove = async (id: string): Promise<boolean> => {
    try {
      await updateSubmissionStatus(id, 'approved');
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: 'approved', reviewed_at: new Date().toISOString() } : s
        )
      );
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      showToast('Receipt approved & recorded!', 'success');
      return true;
    } catch (err: any) {
      if (err?.code === '23505' || err?.message?.includes('unique') || err?.message?.includes('duplicate')) {
        showToast('Cannot approve: An active or approved submission already exists for this student.', 'error');
      } else {
        showToast(err?.message || 'Failed to approve receipt. Check connection.', 'error');
      }
      return false;
    }
  };

  const handleReject = async (id: string, reason: string): Promise<boolean> => {
    try {
      await updateSubmissionStatus(id, 'rejected', reason);
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, status: 'rejected', rejection_reason: reason, reviewed_at: new Date().toISOString() }
            : s
        )
      );
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      showToast('Receipt marked as rejected.', 'info');
      return true;
    } catch {
      showToast('Failed to update receipt. Check connection.', 'error');
      return false;
    }
  };

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0 || isBulkApproving) return;
    setIsBulkApproving(true);

    const succeededIds: string[] = [];
    let failedCount = 0;
    const reviewedAt = new Date().toISOString();

    for (const id of selectedIds) {
      try {
        await updateSubmissionStatus(id, 'approved');
        succeededIds.push(id);
      } catch {
        failedCount++;
      }
    }

    if (succeededIds.length > 0) {
      const succeededSet = new Set(succeededIds);
      setSubmissions((prev) =>
        prev.map((s) =>
          succeededSet.has(s.id) ? { ...s, status: 'approved', reviewed_at: reviewedAt } : s
        )
      );
    }

    setSelectedIds([]);
    setIsBulkApproving(false);

    if (failedCount === 0) {
      showToast(`Approved ${succeededIds.length} ${succeededIds.length === 1 ? 'receipt' : 'receipts'}!`, 'success');
    } else if (succeededIds.length > 0) {
      showToast(`Approved ${succeededIds.length}, but ${failedCount} failed (possible duplicate).`, 'info');
    } else {
      showToast('Could not approve selected receipts. Check connection or duplicates.', 'error');
    }
  };

  // New campaign form state
  const [newTitle, setNewTitle] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newBankName, setNewBankName] = useState('OPay');
  const [newAccountNum, setNewAccountNum] = useState('');
  const [newAccountName, setNewAccountName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newAmount || !newAccountNum || !newAccountName || !repProfile) return;

    setIsCreatingCampaign(true);
    try {
      const created = await createCampaign({
        title: newTitle,
        course_code: newCourseCode || undefined,
        description: newDescription || undefined,
        amount: Number(newAmount),
        bank_name: newBankName,
        account_number: newAccountNum,
        account_name: newAccountName,
        is_active: true,
        class_id: repProfile.class_id, // <-- Link to the Rep's class!
      });

      setCampaigns([created, ...campaigns]);
      setLockedCampaignId(created.id);
      setShowCreateModal(false);
      showToast(`Created item: ${created.title}`, 'success');
      setNewTitle('');
      setNewCourseCode('');
      setNewAmount('');
      setNewAccountNum('');
      setNewAccountName('');
      setNewDescription('');
    } catch {
      showToast('Failed to create payment item.', 'error');
    } finally {
      setIsCreatingCampaign(false);
    }
  };

  // ---------------------------------------------------------------------------
  // NEW: Edit campaign handlers
  // ---------------------------------------------------------------------------
  const openEdit = (c: Campaign) => {
    setEditingCampaign(c);
    setEditForm({
      title: c.title,
      course_code: c.course_code || '',
      amount: String(c.amount),
      bank_name: c.bank_name,
      account_number: c.account_number,
      account_name: c.account_name,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCampaign) return;

    const amountNum = Number(editForm.amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      showToast('Enter a valid amount.', 'error');
      return;
    }

    setIsSavingEdit(true);
    try {
      const updated = await updateCampaign(editingCampaign.id, {
        title: editForm.title.trim(),
        course_code: editForm.course_code.trim() || undefined,
        amount: amountNum,
        bank_name: editForm.bank_name.trim(),
        account_number: editForm.account_number.trim(),
        account_name: editForm.account_name.trim(),
      });

      setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSubmissions((prev) =>
        prev.map((s) => (s.campaign_id === updated.id ? { ...s, campaign: updated } : s))
      );
      setEditingCampaign(null);
      showToast('Payment item updated!', 'success');
    } catch {
      showToast('Failed to update payment item.', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Toggle Archive / Active
  const handleToggleCampaign = async (id: string, currentStatus: boolean) => {
    try {
      await toggleCampaignStatus(id, !currentStatus);
      setCampaigns(campaigns.map(c => c.id === id ? { ...c, is_active: !currentStatus } : c));
      showToast(`Campaign ${currentStatus ? 'archived' : 'activated'}!`, 'success');
    } catch {
      showToast('Failed to update campaign.', 'error');
    }
  };

  // Delete Campaign (with heavy warning)
  const handleDeleteCampaign = async (id: string, title: string) => {
    const confirm = window.confirm(
      `🚨 ARE YOU ABSOLUTELY SURE? 🚨\n\nYou are about to permanently delete "${title}".\n\nThis will also delete EVERY STUDENT RECEIPT attached to this campaign. This action CANNOT be undone. Have you exported your PDF file?\n\nClick OK to permanently delete, or Cancel to go back.`
    );
    
    if (!confirm) return;

    try {
      await deleteCampaign(id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      if (lockedCampaignId === id) {
        setLockedCampaignId('');
      }
      setSubmissions((prev) => prev.filter((s) => s.campaign_id !== id));
      showToast('Campaign permanently deleted.', 'info');
    } catch {
      showToast('Failed to delete campaign.', 'error');
    }
  };

  const handleExport = async () => {
    const campaignTitle =
      lockedCampaignId === 'all'
        ? 'All_Departmental_Collections'
        : campaigns.find((c) => c.id === lockedCampaignId)?.title || 'Departmental_List';

    const approved = filteredSubmissions.filter((s) => s.status === 'approved');

    if (approved.length === 0) {
      showToast('No approved submissions for this filter. Approve some receipts first.', 'error');
      return;
    }

    const result = await exportSubmissionsToPDF(approved, campaignTitle);

    if (result.ok) {
      showToast(`Exported ${result.count} approved records to PDF!`, 'success');
    } else {
      showToast(result.reason, 'error');
    }
  };

  // Metrics
  const totalApprovedAmount = submissions
    .filter((s) => s.status === 'approved')
    .reduce((sum, s) => sum + (s.campaign?.amount || 0), 0);

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;
  // calculate how many approved students have actually collected their manual
  const collectedCount = submissions.filter((s) => s.status === 'approved' && s.collected_at !== null).length;
  const activeCampaignsCount = campaigns.filter((c) => c.is_active && c.class_id === repProfile?.class_id).length;

  // Filtering & Pagination
  const filteredSubmissions = submissions.filter((s) => {
    let matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    
    // Special case: If filtering by "collected", check the collected_at field
    if (statusFilter === 'collected') {
       matchesStatus = s.status === 'approved' && s.collected_at != null;
    }

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      s.full_name.toLowerCase().includes(query) ||
      s.matric_number.toLowerCase().includes(query) ||
      (s.phone_number && s.phone_number.includes(query));
    return matchesStatus && matchesSearch;
  });

  const totalPages = Math.ceil(filteredSubmissions.length / ITEMS_PER_PAGE);
  const currentSubmissions = filteredSubmissions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const isApprovable = (sub: Submission) =>
    sub.status !== 'approved' && sub.rejection_reason !== 'Replaced by a new upload from the student.';

  const selectableOnPage = currentSubmissions.filter(isApprovable);
  const allPageSelected =
    selectableOnPage.length > 0 && selectableOnPage.every((s) => selectedIds.includes(s.id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      const pageIds = new Set(selectableOnPage.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const next = new Set(selectedIds);
      selectableOnPage.forEach((s) => next.add(s.id));
      setSelectedIds(Array.from(next));
    }
  };

  const pendingQueue = filteredSubmissions.filter(
    (s) => s.status === 'pending' && s.id !== activeReceipt?.id
  );

  const handleNextPending = () => {
    if (!activeReceipt) return;
    const currentIndex = filteredSubmissions.findIndex((s) => s.id === activeReceipt.id);
    const afterCurrent = filteredSubmissions
      .slice(currentIndex + 1)
      .find((s) => s.status === 'pending');
    const nextPending = afterCurrent || pendingQueue[0] || null;
    setActiveReceipt(nextPending);
  };

  const renderCreateCampaignModal = () => {
    if (!showCreateModal) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-4 sm:p-6 border border-slate-100 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-0.5">
            Create Payment Collection
          </h2>
          <p className="text-xs text-slate-500 mb-3 sm:mb-4">
            Set up a new study material, textbook, or dues.
          </p>

          <form onSubmit={handleCreateCampaign} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Item Title *</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. CHE 303 Reaction Engineering Manual"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Course Code</label>
                <input
                  type="text"
                  value={newCourseCode}
                  onChange={(e) => setNewCourseCode(e.target.value)}
                  placeholder="e.g. CHE 303"
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs uppercase font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount (NGN) *</label>
                <input
                  type="number"
                  required
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  placeholder="e.g. 3500"
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Bank Name *</label>
                <input
                  type="text"
                  required
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  placeholder="e.g. OPay / Kuda"
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Number *</label>
                <input
                  type="text"
                  required
                  value={newAccountNum}
                  onChange={(e) => setNewAccountNum(e.target.value)}
                  placeholder="e.g. 8123456789"
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Account Name *</label>
              <input
                type="text"
                required
                value={newAccountName}
                onChange={(e) => setNewAccountName(e.target.value)}
                placeholder="e.g. Adeyemi Daniel (Class Rep)"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Description (Optional)</label>
              <textarea
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Instructions for students..."
                className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreatingCampaign}
                className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isCreatingCampaign ? 'Creating...' : 'Create Item'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // NEW: Edit campaign modal
  // ---------------------------------------------------------------------------
  const renderEditCampaignModal = () => {
    if (!editingCampaign) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-4 sm:p-6 border border-slate-100 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-0.5">Edit Payment Item</h2>
          <p className="text-xs text-slate-500 mb-3 sm:mb-4">
            Changes show to students as soon as they load the page.
          </p>

          <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Item Title *</label>
              <input
                type="text"
                required
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Course Code</label>
                <input
                  type="text"
                  value={editForm.course_code}
                  onChange={(e) => setEditForm({ ...editForm, course_code: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs uppercase font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount (NGN) *</label>
                <input
                  type="number"
                  required
                  value={editForm.amount}
                  onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Bank Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.bank_name}
                  onChange={(e) => setEditForm({ ...editForm, bank_name: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Number *</label>
                <input
                  type="text"
                  required
                  value={editForm.account_number}
                  onChange={(e) => setEditForm({ ...editForm, account_number: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Account Name *</label>
              <input
                type="text"
                required
                value={editForm.account_name}
                onChange={(e) => setEditForm({ ...editForm, account_name: e.target.value })}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
              Students who already paid to the old account keep their receipts. Tell the class about the change.
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // Loading / Login Screens
  // ---------------------------------------------------------------------------
  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full animate-in zoom-in-95">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
            <UserCog className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Class Rep Dashboard</h2>
          <p className="text-xs text-slate-500 mt-1">
            Sign in with the rep account to manage receipt verifications and class records.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-3 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="xxxxxxx@example.com"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-base sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-base sm:text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {loginError && <p className="text-xs text-rose-600 font-semibold">{loginError}</p>}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 bg-emerald-600 active:bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
           Authorized reps only
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Campaign Lock Screen
  // ---------------------------------------------------------------------------
  if (isAuthenticated && !lockedCampaignId) {
    const activeCampaigns = campaigns.filter(c => c.is_active && c.class_id === repProfile?.class_id);

    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-8">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center max-w-md w-full animate-in zoom-in-95">
          <div className="w-14 h-14 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
            <Layers className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Select Your Payment Item</h2>
          <p className="text-xs text-slate-500 mt-1 mb-6">
            To prevent mistakes, you can only manage one payment item per session. Choose the course or fee you want to verify.
          </p>

          {activeCampaigns.length > 0 ? (
            <select
              onChange={(e) => {
                if (e.target.value) setLockedCampaignId(e.target.value);
              }}
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              defaultValue=""
            >
              <option value="" disabled>Select a payment item...</option>
              {activeCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_code ? `[${c.course_code}] ` : ''}{c.title}
                </option>
              ))}
            </select>
          ) : (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 mb-2">
              <p className="font-bold">No active payment items yet.</p>
              <p className="text-slate-600 mt-1">Create your first collection item below to start receiving student receipts.</p>
            </div>
          )}

          <div className="mt-4 space-y-2">
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full py-2.5 px-4 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Create New Payment Item</span>
            </button>

            <button
              onClick={handleLogout}
              className="w-full py-2.5 text-xs text-slate-400 hover:text-slate-600 font-bold underline cursor-pointer"
            >
              Cancel & Log Out
            </button>
          </div>
        </div>

        {renderCreateCampaignModal()}

        {/* Toast Notification for this screen */}
        {toast && (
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
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------
  const lockedCampaign = campaigns.find((c) => c.id === lockedCampaignId);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md">
                Active Collection
              </span>
              {lockedCampaign?.course_code && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                  {lockedCampaign.course_code}
                </span>
              )}
              {lockedCampaign && (
                <span className="text-[11px] font-extrabold text-slate-700">
                  ₦{lockedCampaign.amount.toLocaleString()}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
                {lockedCampaign?.title || 'Loading...'}
              </h1>
              <button
                onClick={() => {
                  setLockedCampaignId('');
                  setSubmissions([]);
                }}
                title="Switch to another payment item"
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Switch</span>
              </button>
              {/* NEW: quick edit button for the active item */}
              {lockedCampaign && (
                <button
                  onClick={() => openEdit(lockedCampaign)}
                  title="Edit bank details and item info"
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 hover:bg-indigo-50 border border-slate-200 text-slate-600 hover:text-indigo-700 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Log Out */}
          <button
            onClick={handleLogout}
            title="Log Out"
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0 lg:hidden"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>New Item</span>
          </button>

          <button
            onClick={() => setShowManageModal(true)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer whitespace-nowrap"
          >
            <Archive className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Manage</span>
          </button>

          <button
            onClick={handleExport}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={() => setShowDistribution(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer whitespace-nowrap"
          >
            <PackageCheck className="w-4 h-4 shrink-0" />
            <span>Distribution</span>
          </button>

          <button
            onClick={handleLogout}
            title="Log Out"
            className="hidden lg:inline-flex p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0 ml-1"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
              Verified Total
            </span>
            <div className="text-base sm:text-xl font-black text-slate-900 truncate mt-0.5">
              ₦{totalApprovedAmount.toLocaleString()}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
          className={`text-left bg-white p-4 sm:p-5 rounded-2xl border shadow-2xs flex items-center gap-3.5 transition-all cursor-pointer hover:border-amber-300 ${
            statusFilter === 'pending'
              ? 'border-amber-400 ring-2 ring-amber-500/20'
              : 'border-slate-200/80'
          }`}
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 relative">
            <Clock className="w-5 h-5" />
            {pendingCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-amber-500 rounded-full animate-ping" />
            )}
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
              Pending
            </span>
            <div className="text-base sm:text-xl font-black text-slate-900 truncate mt-0.5">
              {pendingCount} <span className="text-xs font-semibold text-slate-500">{pendingCount === 1 ? 'receipt' : 'receipts'}</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'approved' ? 'all' : 'approved')}
          className={`text-left bg-white p-4 sm:p-5 rounded-2xl border shadow-2xs flex items-center gap-3.5 transition-all cursor-pointer hover:border-emerald-300 ${
            statusFilter === 'approved'
              ? 'border-emerald-400 ring-2 ring-emerald-500/20'
              : 'border-slate-200/80'
          }`}
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
              Approved
            </span>
            <div className="text-base sm:text-xl font-black text-slate-900 truncate flex items-baseline gap-1 mt-0.5">
              {approvedCount} <span className="text-xs font-semibold text-slate-500">total</span>
            </div>
            <div className="text-[11px] font-bold text-emerald-600 mt-0.5 truncate">
              {collectedCount} collected
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setShowManageModal(true)}
          className="text-left bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 hover:border-indigo-300 shadow-2xs flex items-center gap-3.5 transition-all cursor-pointer"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider block truncate">
              Active Items
            </span>
            <div className="text-base sm:text-xl font-black text-slate-900 truncate mt-0.5">
              {activeCampaignsCount} <span className="text-xs font-semibold text-slate-500">{activeCampaignsCount === 1 ? 'item' : 'items'}</span>
            </div>
          </div>
        </button>
      </div>

      {/* Submissions section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center justify-between sm:justify-start gap-1 bg-slate-200/70 p-1 rounded-xl overflow-x-auto">
            {(['all', 'pending', 'approved', 'collected', 'rejected'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer text-center whitespace-nowrap flex items-center justify-center gap-1.5 ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{status}</span>
                {status === 'pending' && pendingCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search matric or name..."
                className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <button
              onClick={handleRefresh}
              title="Refresh submissions"
              className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors cursor-pointer shrink-0 shadow-2xs"
            >
              <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
            </button>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="px-3 sm:px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between gap-2 animate-in fade-in duration-150">
            <span className="text-xs font-bold text-emerald-900">
              {selectedIds.length} {selectedIds.length === 1 ? 'receipt' : 'receipts'} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedIds([])}
                disabled={isBulkApproving}
                className="px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer disabled:opacity-50"
              >
                Clear
              </button>
              <button
                onClick={handleBulkApprove}
                disabled={isBulkApproving}
                className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{isBulkApproving ? 'Approving...' : `Approve Selected (${selectedIds.length})`}</span>
              </button>
            </div>
          </div>
        )}

        {/* Mobile cards */}
        <div className="block md:hidden divide-y divide-slate-100">
          {!loading && selectableOnPage.length > 0 && (
            <div className="px-3.5 py-2 bg-slate-50/70 flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 font-bold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  onChange={toggleSelectAllPage}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span>Select all approvable on page ({selectableOnPage.length})</span>
              </label>
            </div>
          )}
          {loading ? (
            <div className="text-center py-10 text-slate-400 text-xs">Loading submissions...</div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              No submissions match this filter.
            </div>
          ) : (
            currentSubmissions.map((sub) => (
              <div key={sub.id} className="p-3.5 hover:bg-slate-50/60 transition-colors space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isApprovable(sub) && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(sub.id)}
                        onChange={() => toggleSelectOne(sub.id)}
                        aria-label={`Select ${sub.full_name}`}
                        className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <h2 className="font-extrabold text-slate-900 text-sm truncate">{sub.full_name}</h2>
                      <span className="font-mono font-bold text-xs text-emerald-800">
                        {sub.matric_number}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        sub.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : sub.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {sub.status}
                    </span>
                    
                    {sub.collected_at && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Collected
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  {sub.phone_number ? (
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>{sub.phone_number}</span>
                    </div>
                  ) : (
                    <span />
                  )}
                  <span>{new Date(sub.created_at).toLocaleDateString('en-GB')}</span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => setActiveReceipt(sub)}
                    className="flex-1 py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    <span>Inspect Receipt</span>
                  </button>

                  {sub.status !== 'approved' && sub.rejection_reason !== 'Replaced by a new upload from the student.' && (
                    <button
                      onClick={() => handleApprove(sub.id)}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 active:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="py-3 pl-4 pr-2 w-10">
                  {selectableOnPage.length > 0 && (
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectAllPage}
                      title="Select all approvable on this page"
                      aria-label="Select all approvable on this page"
                      className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                    />
                  )}
                </th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Matric No</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : filteredSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    No submissions found matching this filter.
                  </td>
                </tr>
              ) : (
                currentSubmissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-4 pr-2">
                      {isApprovable(sub) && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(sub.id)}
                          onChange={() => toggleSelectOne(sub.id)}
                          aria-label={`Select ${sub.full_name}`}
                          className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div>{sub.full_name}</div>
                      {sub.phone_number && (
                        <span className="text-[11px] text-slate-400 font-normal">
                          {sub.phone_number}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-800">
                      {sub.matric_number}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(sub.created_at).toLocaleDateString('en-GB')}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                            sub.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : sub.status === 'rejected'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {sub.status}
                        </span>
                        
                        {sub.collected_at && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <CheckCircle className="w-3 h-3" />
                            Collected
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1">
                      <button
                        onClick={() => setActiveReceipt(sub)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>Inspect</span>
                      </button>

                      {sub.status !== 'approved' && sub.rejection_reason !== 'Replaced by a new upload from the student.' && (
                        <button
                          onClick={() => handleApprove(sub.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition-colors shadow-2xs cursor-pointer"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {!loading && filteredSubmissions.length > 0 && (
          <div className="p-3 sm:p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
            <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-800">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> to{' '}
              <span className="font-bold text-slate-800">
                {Math.min(currentPage * ITEMS_PER_PAGE, filteredSubmissions.length)}
              </span>{' '}
              of <span className="font-bold text-slate-800">{filteredSubmissions.length}</span>
            </span>
            
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="text-xs font-bold text-slate-700 px-2">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manage Campaigns Modal */}
      {showManageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-4 sm:p-6 border border-slate-100 animate-in zoom-in-95 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Manage Payment Items</h2>
                <p className="text-xs text-slate-500">Edit details, archive old items to hide them from students, or permanently delete them.</p>
              </div>
              <button onClick={() => setShowManageModal(false)} className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2 flex-1">
              {campaigns.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm">No campaigns created yet.</div>
              ) : (
                campaigns.map((c) => (
                  <div key={c.id} className="p-3 border border-slate-200 rounded-xl flex items-center justify-between gap-3 bg-slate-50/50">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-sm truncate">{c.title}</div>
                      <div className="text-[11px] text-slate-500">
                        ₦{c.amount.toLocaleString()} • {c.course_code || 'No Code'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                        c.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {c.is_active ? 'Active' : 'Archived'}
                      </span>
                      {/* NEW: Edit button */}
                      <button
                        onClick={() => { setShowManageModal(false); openEdit(c); }}
                        title="Edit details"
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleCampaign(c.id, c.is_active)}
                        title={c.is_active ? 'Archive (Hide from students)' : 'Activate (Show to students)'}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                      >
                        {c.is_active ? <Archive className="w-4 h-4" /> : <ArchiveRestore className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDeleteCampaign(c.id, c.title)}
                        title="Delete permanently"
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create campaign modal */}
      {renderCreateCampaignModal()}

      {/* NEW: Edit campaign modal */}
      {renderEditCampaignModal()}

      {showDistribution && (
        <DistributionScanner
          onClose={() => setShowDistribution(false)}
          onCollected={(submissionId, collectedAt) => {
            setSubmissions((prev) =>
              prev.map((s) => (s.id === submissionId ? { ...s, collected_at: collectedAt } : s))
            );
          }}
        />
      )}

      {/* Receipt modal */}
      {activeReceipt && (
        <ReceiptModal
          key={activeReceipt.id}
          submission={activeReceipt}
          onClose={() => setActiveReceipt(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          remainingPendingCount={pendingQueue.length}
          onNextPending={handleNextPending}
        />
      )}

      {/* Toast */}
      {toast && (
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
      )}
    </div>
  );
};
