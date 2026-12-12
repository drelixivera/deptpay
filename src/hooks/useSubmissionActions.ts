import { useState, type Dispatch, type SetStateAction } from 'react';
import type { Submission } from '../types';
import type { ToastType } from './useToast';
import { updateSubmissionStatus } from '../lib/api';

interface Options {
  selectedIds: string[];
  setSubmissions: Dispatch<SetStateAction<Submission[]>>;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  showToast: (message: string, type?: ToastType) => void;
}

export function useSubmissionActions({
  selectedIds,
  setSubmissions,
  setSelectedIds,
  showToast,
}: Options) {
  const [isBulkApproving, setIsBulkApproving] = useState(false);

  // Returns true on success, false on failure (the receipt popup uses this)
  const handleApprove = async (id: string): Promise<boolean> => {
    try {
      await updateSubmissionStatus(id, 'approved');
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: 'approved', reviewed_at: new Date().toISOString() } : s,
        ),
      );
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      showToast('Receipt approved & recorded!', 'success');
      return true;
    } catch (err) {
      const e = err as { code?: string; message?: string };
      if (e?.code === '23505' || e?.message?.includes('unique') || e?.message?.includes('duplicate')) {
        showToast('Cannot approve: An active or approved submission already exists for this student.', 'error');
      } else {
        showToast(e?.message || 'Failed to approve receipt. Check connection.', 'error');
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
            : s,
        ),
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
          succeededSet.has(s.id) ? { ...s, status: 'approved', reviewed_at: reviewedAt } : s,
        ),
      );
    }

    setSelectedIds([]);
    setIsBulkApproving(false);

    if (failedCount === 0) {
      showToast(
        `Approved ${succeededIds.length} ${succeededIds.length === 1 ? 'receipt' : 'receipts'}!`,
        'success',
      );
    } else if (succeededIds.length > 0) {
      showToast(`Approved ${succeededIds.length}, but ${failedCount} failed (possible duplicate).`, 'info');
    } else {
      showToast('Could not approve selected receipts. Check connection or duplicates.', 'error');
    }
  };

  return { isBulkApproving, handleApprove, handleReject, handleBulkApprove };
}