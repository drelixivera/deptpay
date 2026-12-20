import React, { useState } from 'react';
import type { Submission } from '../types';
import { exportSubmissionsToPDF } from '../lib/exportPdf';
import { getClassName } from '../lib/api';
import { ReceiptModal } from './ReceiptModal';
import { DistributionScanner } from './DistributionScanner';
import { Toast } from './ui/Toast';
import { CampaignFormModal } from './CampaignFormModal';
import { ManageCampaignsModal } from './ManageCampaignsModal';
import { LoginScreen } from './LoginScreen';
import { CampaignPicker } from './CampaignPicker';
import { MetricsGrid } from './MetricsGrid';
import { SubmissionsToolbar } from './SubmissionsToolbar';
import { BulkActionBar } from './BulkActionBar';
import { Pagination } from './Pagination';
import { DashboardHeader } from './DashboardHeader';
import { SubmissionCardList } from './SubmissionCardList';
import { SubmissionTable } from './SubmissionTable';
import { useToast } from '../hooks/useToast';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { useAdminData } from '../hooks/useAdminData';
import { useSubmissionFilters, ITEMS_PER_PAGE } from '../hooks/useSubmissionFilters';
import { useSubmissionActions } from '../hooks/useSubmissionActions';
import { useCampaignActions } from '../hooks/useCampaignActions';

export const AdminPortal: React.FC = () => {
  // Auth
  const { isAuthenticated, authLoading, repProfile, login: handleLogin, logout } = useAdminAuth();

  // Campaign Lock State
  const [lockedCampaignId, setLockedCampaignId] = useState<string>('');

  // Data state
  const { campaigns, setCampaigns, submissions, setSubmissions, loading, refresh } =
    useAdminData(repProfile?.class_id, lockedCampaignId, isAuthenticated);

  // Filters, search, pagination and checkbox selection
  const {
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    selectedIds,
    setSelectedIds,
    filteredSubmissions,
    totalPages,
    currentSubmissions,
    selectableOnPage,
    allPageSelected,
    isApprovable,
    toggleSelectOne,
    toggleSelectAllPage,
  } = useSubmissionFilters(submissions, lockedCampaignId);

  // Modals & feedback
  const [activeReceipt, setActiveReceipt] = useState<Submission | null>(null);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showDistribution, setShowDistribution] = useState(false);
  const { toast, showToast } = useToast();

  // Receipt actions: approve, reject, bulk approve
  const { isBulkApproving, handleApprove, handleReject, handleBulkApprove } =
    useSubmissionActions({ selectedIds, setSubmissions, setSelectedIds, showToast });

  // Campaign actions: create, edit, archive, delete
  const {
    showCreateModal,
    setShowCreateModal,
    isCreatingCampaign,
    editingCampaign,
    setEditingCampaign,
    isSavingEdit,
    openEdit,
    handleCreateCampaign,
    handleSaveEdit,
    handleToggleCampaign,
    handleDeleteCampaign,
  } = useCampaignActions({
    repProfile,
    lockedCampaignId,
    setLockedCampaignId,
    setCampaigns,
    setSubmissions,
    showToast,
  });

  const handleRefresh = async () => {
    try {
      await refresh();
      showToast('Records refreshed!', 'info');
    } catch {
      showToast('Could not refresh records.', 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    setLockedCampaignId('');
    setSubmissions([]);
    setCampaigns([]);
  };

  const handleExport = async () => {
    const campaignTitle =
      lockedCampaignId === 'all'
        ? 'All_Departmental_Collections'
        : campaigns.find((c) => c.id === lockedCampaignId)?.title || 'Departmental_List';

    const approved = submissions.filter((s) => s.status === 'approved');

    if (approved.length === 0) {
      showToast('No approved submissions for this filter. Approve some receipts first.', 'error');
      return;
    }

    const className = repProfile?.class_id
      ? (await getClassName(repProfile.class_id)) || 'Class List'
      : 'Class List';

    const result = await exportSubmissionsToPDF(approved, campaignTitle, className);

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
  // how many approved students have actually collected their manual
  const collectedCount = submissions.filter(
    (s) => s.status === 'approved' && s.collected_at != null
  ).length;
  const activeCampaignsCount = campaigns.filter(
    (c) => c.is_active && c.class_id === repProfile?.class_id
  ).length;

  // "Skip to next pending" inside the receipt popup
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

  // ---------------------------------------------------------------------------
  // Loading / Login screens
  // ---------------------------------------------------------------------------
  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  // ---------------------------------------------------------------------------
  // Campaign picker screen
  // ---------------------------------------------------------------------------
  if (isAuthenticated && !lockedCampaignId) {
    const activeCampaigns = campaigns.filter(
      (c) => c.is_active && c.class_id === repProfile?.class_id
    );

    return (
      <>
        <CampaignPicker
          campaigns={activeCampaigns}
          onSelect={setLockedCampaignId}
          onCreate={() => setShowCreateModal(true)}
          onLogout={handleLogout}
        />

        {showCreateModal && (
          <CampaignFormModal
            mode="create"
            isSaving={isCreatingCampaign}
            onSubmit={handleCreateCampaign}
            onClose={() => setShowCreateModal(false)}
          />
        )}

        <Toast toast={toast} />
      </>
    );
  }

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------
  const lockedCampaign = campaigns.find((c) => c.id === lockedCampaignId);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <DashboardHeader
        campaign={lockedCampaign}
        onSwitch={() => {
          setLockedCampaignId('');
          setSubmissions([]);
        }}
        onEdit={openEdit}
        onNewItem={() => setShowCreateModal(true)}
        onManage={() => setShowManageModal(true)}
        onExport={handleExport}
        onDistribution={() => setShowDistribution(true)}
        onLogout={handleLogout}
      />

      {/* Metrics */}
      <MetricsGrid
        totalApprovedAmount={totalApprovedAmount}
        pendingCount={pendingCount}
        approvedCount={approvedCount}
        collectedCount={collectedCount}
        activeCampaignsCount={activeCampaignsCount}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onOpenManage={() => setShowManageModal(true)}
      />

      {/* Submissions section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <SubmissionsToolbar
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          pendingCount={pendingCount}
          loading={loading}
          onRefresh={handleRefresh}
        />

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <BulkActionBar
            selectedCount={selectedIds.length}
            isApproving={isBulkApproving}
            onClear={() => setSelectedIds([])}
            onApprove={handleBulkApprove}
          />
        )}

        {/* Mobile cards */}
        <SubmissionCardList
          submissions={currentSubmissions}
          isEmpty={filteredSubmissions.length === 0}
          loading={loading}
          selectableCount={selectableOnPage.length}
          allPageSelected={allPageSelected}
          selectedIds={selectedIds}
          isApprovable={isApprovable}
          onToggleSelectAll={toggleSelectAllPage}
          onToggleSelectOne={toggleSelectOne}
          onInspect={setActiveReceipt}
          onApprove={handleApprove}
        />

        {/* Desktop table */}
        <SubmissionTable
          submissions={currentSubmissions}
          isEmpty={filteredSubmissions.length === 0}
          loading={loading}
          selectableCount={selectableOnPage.length}
          allPageSelected={allPageSelected}
          selectedIds={selectedIds}
          isApprovable={isApprovable}
          onToggleSelectAll={toggleSelectAllPage}
          onToggleSelectOne={toggleSelectOne}
          onInspect={setActiveReceipt}
          onApprove={handleApprove}
        />

        {/* Pagination Controls */}
        {!loading && filteredSubmissions.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredSubmissions.length}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {/* Manage Campaigns Modal */}
      {showManageModal && (
        <ManageCampaignsModal
          campaigns={campaigns}
          onClose={() => setShowManageModal(false)}
          onEdit={(c) => {
            setShowManageModal(false);
            openEdit(c);
          }}
          onToggle={handleToggleCampaign}
          onDelete={handleDeleteCampaign}
        />
      )}

      {/* Create campaign modal */}
      {showCreateModal && (
        <CampaignFormModal
          mode="create"
          isSaving={isCreatingCampaign}
          onSubmit={handleCreateCampaign}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* Edit campaign modal */}
      {editingCampaign && (
        <CampaignFormModal
          mode="edit"
          campaign={editingCampaign}
          isSaving={isSavingEdit}
          onSubmit={handleSaveEdit}
          onClose={() => setEditingCampaign(null)}
        />
      )}

      {showDistribution && (
        <DistributionScanner
          campaignId={lockedCampaignId}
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

      <Toast toast={toast} />
    </div>
  );
};
