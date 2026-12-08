import React, { useState, useEffect } from 'react';
import { FileSpreadsheet, Plus, LogOut, RotateCcw, Archive, PackageCheck } from 'lucide-react';
import type { Campaign, Submission, SubmissionStatus, Profile, ClassInfo } from '../types';
import { getCurrentRep, getCurrentRepProfile, signOutRep } from '../services/auth';
import { getClasses } from '../services/classes';
import { getCampaigns, toggleCampaignStatus, deleteCampaign } from '../services/campaigns';
import { getSubmissions, updateSubmissionStatus } from '../services/submissions';
import { exportSubmissionsToPDF } from '../lib/exportPdf';
import { ReceiptModal } from './ReceiptModal';
import { DistributionScanner } from '../features/admin/DistributionScanner';
import { AdminAuth } from '../features/admin/AdminAuth';
import { CampaignLockScreen } from '../features/admin/CampaignLockScreen';
import { CreateCampaignModal } from '../features/admin/CreateCampaignModal';
import { ManageCampaignsModal } from '../features/admin/ManageCampaignsModal';
import { AdminStats } from '../features/admin/AdminStats';
import { SubmissionsTable } from '../features/admin/SubmissionsTable';
import { AdminToast, type ToastState } from '../features/admin/AdminToast';

export const AdminPortal: React.FC = () => {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [repProfile, setRepProfile] = useState<Profile | null>(null);

  // Campaign lock & data state
  const [lockedCampaignId, setLockedCampaignId] = useState('');
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & pagination
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus | 'collected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkApproving, setIsBulkApproving] = useState(false);

  // Modals & feedback
  const [activeReceipt, setActiveReceipt] = useState<Submission | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showDistribution, setShowDistribution] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // On mount: check session and get profile
  useEffect(() => {
    getClasses().then(setClasses).catch(console.error);

    getCurrentRep()
      .then(async (user) => {
        if (user) {
          const profile = await getCurrentRepProfile();
          if (profile?.approval_status === 'pending') {
            setAuthError('Your rep account is pending administrator approval.');
          } else if (profile?.approval_status === 'rejected') {
            setAuthError(profile.rejection_reason || 'Your rep application was rejected.');
          } else if (profile?.role === 'rep') {
            setIsAuthenticated(true);
            setRepProfile(profile);
          }
        }
      })
      .finally(() => setAuthLoading(false));
  }, []);

  // Load campaigns once rep profile is known
  useEffect(() => {
    if (repProfile?.class_id) {
      getCampaigns(repProfile.class_id).then(setCampaigns).catch(console.error);
    }
  }, [repProfile]);

  const loadData = async () => {
    if (!repProfile?.class_id) return;
    setLoading(true);
    try {
      const [camps, subs] = await Promise.all([
        getCampaigns(repProfile.class_id),
        getSubmissions(lockedCampaignId, repProfile.class_id),
      ]);
      setCampaigns(camps);
      setSubmissions(subs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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

  const handleRefresh = async () => {
    setLoading(true);
    try {
      if (!repProfile?.class_id) return;
      const [camps, subs] = await Promise.all([
        getCampaigns(repProfile.class_id),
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

  const handleAuthenticated = async () => {
    setIsAuthenticated(true);
    const profile = await getCurrentRepProfile();
    setRepProfile(profile);
  };

  const handleLogout = async () => {
    await signOutRep();
    setIsAuthenticated(false);
    setLockedCampaignId('');
    setRepProfile(null);
    setSubmissions([]);
    setCampaigns([]);
  };

  const handleApprove = async (id: string): Promise<boolean> => {
    try {
      await updateSubmissionStatus(id, 'approved');
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'approved', reviewed_at: new Date().toISOString() } : s))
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
        prev.map((s) => (succeededSet.has(s.id) ? { ...s, status: 'approved', reviewed_at: reviewedAt } : s))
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

  const handleToggleCampaign = async (id: string, currentStatus: boolean) => {
    try {
      await toggleCampaignStatus(id, !currentStatus);
      setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, is_active: !currentStatus } : c)));
      showToast(`Campaign ${currentStatus ? 'archived' : 'activated'}!`, 'success');
    } catch {
      showToast('Failed to update campaign.', 'error');
    }
  };

  const handleDeleteCampaign = async (id: string, title: string) => {
    const confirmed = window.confirm(
      `🚨 ARE YOU ABSOLUTELY SURE? 🚨\n\nYou are about to permanently delete "${title}".\n\nThis will also delete EVERY STUDENT RECEIPT attached to this campaign. This action CANNOT be undone. Have you exported your PDF file?\n\nClick OK to permanently delete, or Cancel to go back.`
    );
    if (!confirmed) return;

    try {
      await deleteCampaign(id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      if (lockedCampaignId === id) setLockedCampaignId('');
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
  const collectedCount = submissions.filter((s) => s.status === 'approved' && s.collected_at !== null).length;
  const activeCampaigns = campaigns.filter((c) => c.is_active && c.class_id === repProfile?.class_id);

  // Filtering & Pagination
  const filteredSubmissions = submissions.filter((s) => {
    let matchesStatus = statusFilter === 'all' || s.status === statusFilter;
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
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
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

  const pendingQueue = filteredSubmissions.filter((s) => s.status === 'pending' && s.id !== activeReceipt?.id);

  const handleNextPending = () => {
    if (!activeReceipt) return;
    const currentIndex = filteredSubmissions.findIndex((s) => s.id === activeReceipt.id);
    const afterCurrent = filteredSubmissions.slice(currentIndex + 1).find((s) => s.status === 'pending');
    setActiveReceipt(afterCurrent || pendingQueue[0] || null);
  };

  // Auth & Lock Gates
  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated && repProfile?.approval_status === 'pending') {
    return <AdminAuth classes={classes} isPendingApproval onAuthenticated={handleAuthenticated} onLogout={handleLogout} />;
  }

  if (!isAuthenticated) {
    return <AdminAuth classes={classes} initialError={authError} onAuthenticated={handleAuthenticated} />;
  }

  if (!lockedCampaignId) {
    return (
      <>
        <CampaignLockScreen
          activeCampaigns={activeCampaigns}
          onSelectCampaign={setLockedCampaignId}
          onCreateClick={() => setShowCreateModal(true)}
          onLogout={handleLogout}
        />
        <CreateCampaignModal
          isOpen={showCreateModal}
          classId={repProfile?.class_id}
          onClose={() => setShowCreateModal(false)}
          onCreated={(created) => {
            setCampaigns((prev) => [created, ...prev]);
            setLockedCampaignId(created.id);
            setShowCreateModal(false);
            showToast(`Created item: ${created.title}`, 'success');
          }}
          onError={(msg) => showToast(msg, 'error')}
        />
        <AdminToast toast={toast} />
      </>
    );
  }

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
            </div>
          </div>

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

      <AdminStats
        totalApprovedAmount={totalApprovedAmount}
        pendingCount={pendingCount}
        approvedCount={approvedCount}
        collectedCount={collectedCount}
        activeCampaignsCount={activeCampaigns.length}
        statusFilter={statusFilter}
        onToggleFilter={(status) => setStatusFilter(statusFilter === status ? 'all' : status)}
        onManageClick={() => setShowManageModal(true)}
      />

      <SubmissionsTable
        loading={loading}
        submissions={currentSubmissions}
        filteredTotal={filteredSubmissions.length}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        pendingCount={pendingCount}
        selectedIds={selectedIds}
        isBulkApproving={isBulkApproving}
        allPageSelected={allPageSelected}
        selectableCountOnPage={selectableOnPage.length}
        isApprovable={isApprovable}
        onToggleSelectOne={toggleSelectOne}
        onToggleSelectAllPage={toggleSelectAllPage}
        onClearSelection={() => setSelectedIds([])}
        onBulkApprove={handleBulkApprove}
        onRefresh={handleRefresh}
        onInspect={setActiveReceipt}
        onApprove={handleApprove}
        currentPage={currentPage}
        totalPages={totalPages}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={setCurrentPage}
      />

      <ManageCampaignsModal
        isOpen={showManageModal}
        campaigns={campaigns}
        onClose={() => setShowManageModal(false)}
        onToggle={handleToggleCampaign}
        onDelete={handleDeleteCampaign}
      />

      <CreateCampaignModal
        isOpen={showCreateModal}
        classId={repProfile?.class_id}
        onClose={() => setShowCreateModal(false)}
        onCreated={(created) => {
          setCampaigns((prev) => [created, ...prev]);
          setLockedCampaignId(created.id);
          setShowCreateModal(false);
          showToast(`Created item: ${created.title}`, 'success');
        }}
        onError={(msg) => showToast(msg, 'error')}
      />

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

      <AdminToast toast={toast} />
    </div>
  );
};
