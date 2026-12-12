import { useState, type Dispatch, type SetStateAction } from 'react';
import type { Campaign, Profile, Submission } from '../types';
import type { ToastType } from './useToast';
import type { CampaignFormValues } from '../components/CampaignFormModal';
import {
  createCampaign,
  updateCampaign,
  toggleCampaignStatus,
  deleteCampaign,
} from '../lib/api';

interface Options {
  repProfile: Profile | null;
  lockedCampaignId: string;
  setLockedCampaignId: Dispatch<SetStateAction<string>>;
  setCampaigns: Dispatch<SetStateAction<Campaign[]>>;
  setSubmissions: Dispatch<SetStateAction<Submission[]>>;
  showToast: (message: string, type?: ToastType) => void;
}

export function useCampaignActions({
  repProfile,
  lockedCampaignId,
  setLockedCampaignId,
  setCampaigns,
  setSubmissions,
  showToast,
}: Options) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const handleCreateCampaign = async (values: CampaignFormValues) => {
    if (!repProfile) return;

    setIsCreatingCampaign(true);
    try {
      const created = await createCampaign({
        title: values.title.trim(),
        course_code: values.course_code.trim() || undefined,
        description: values.description.trim() || undefined,
        amount: Number(values.amount),
        bank_name: values.bank_name.trim(),
        account_number: values.account_number.trim(),
        account_name: values.account_name.trim(),
        is_active: true,
        class_id: repProfile.class_id,
      });

      setCampaigns((prev) => [created, ...prev]);
      setLockedCampaignId(created.id);
      setShowCreateModal(false);
      showToast(`Created item: ${created.title}`, 'success');
    } catch {
      showToast('Failed to create payment item.', 'error');
    } finally {
      setIsCreatingCampaign(false);
    }
  };

  const openEdit = (c: Campaign) => setEditingCampaign(c);

  const handleSaveEdit = async (values: CampaignFormValues) => {
    if (!editingCampaign) return;

    const amountNum = Number(values.amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      showToast('Enter a valid amount.', 'error');
      return;
    }

    setIsSavingEdit(true);
    try {
      const updated = await updateCampaign(editingCampaign.id, {
        title: values.title.trim(),
        course_code: values.course_code.trim(),
        description: values.description.trim(),
        amount: amountNum,
        bank_name: values.bank_name.trim(),
        account_number: values.account_number.trim(),
        account_name: values.account_name.trim(),
      });

      setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSubmissions((prev) =>
        prev.map((s) => (s.campaign_id === updated.id ? { ...s, campaign: updated } : s)),
      );
      setEditingCampaign(null);
      showToast('Payment item updated!', 'success');
    } catch {
      showToast('Failed to update payment item.', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Archive / Activate
  const handleToggleCampaign = async (id: string, currentStatus: boolean) => {
    try {
      await toggleCampaignStatus(id, !currentStatus);
      setCampaigns((prev) =>
        prev.map((c) => (c.id === id ? { ...c, is_active: !currentStatus } : c)),
      );
      showToast(`Campaign ${currentStatus ? 'archived' : 'activated'}!`, 'success');
    } catch {
      showToast('Failed to update campaign.', 'error');
    }
  };

  // Delete (with heavy warning)
  const handleDeleteCampaign = async (id: string, title: string) => {
    const confirmed = window.confirm(
      `🚨 ARE YOU ABSOLUTELY SURE? 🚨\n\nYou are about to permanently delete "${title}".\n\nThis will also delete EVERY STUDENT RECEIPT attached to this campaign. This action CANNOT be undone. Have you exported your PDF file?\n\nClick OK to permanently delete, or Cancel to go back.`,
    );

    if (!confirmed) return;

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

  return {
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
  };
}