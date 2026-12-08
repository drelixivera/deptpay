import React, { useState } from 'react';
import type { Campaign } from '../../types';
import { createCampaign } from '../../services/campaigns';

interface CreateCampaignModalProps {
  isOpen: boolean;
  classId?: string;
  onClose: () => void;
  onCreated: (campaign: Campaign) => void;
  onError: (message: string) => void;
}

export const CreateCampaignModal: React.FC<CreateCampaignModalProps> = ({
  isOpen,
  classId,
  onClose,
  onCreated,
  onError,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newBankName, setNewBankName] = useState('OPay');
  const [newAccountNum, setNewAccountNum] = useState('');
  const [newAccountName, setNewAccountName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newAmount || !newAccountNum || !newAccountName || !classId) return;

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
        class_id: classId,
      });

      onCreated(created);
      setNewTitle('');
      setNewCourseCode('');
      setNewAmount('');
      setNewAccountNum('');
      setNewAccountName('');
      setNewDescription('');
    } catch {
      onError('Failed to create payment item.');
    } finally {
      setIsCreatingCampaign(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-4 sm:p-6 border border-slate-100 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-0.5">
          Create Payment Collection
        </h2>
        <p className="text-xs text-slate-500 mb-3 sm:mb-4">
          Set up a new study material, textbook, or dues.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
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
              onClick={onClose}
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
