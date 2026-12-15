import { useState, type ChangeEvent } from 'react';
import type { Campaign } from '../types';

export interface CampaignFormValues {
  title: string;
  course_code: string;
  amount: string;
  bank_name: string;
  account_number: string;
  account_name: string;
  description: string;
}

interface CampaignFormModalProps {
  mode: 'create' | 'edit';
  campaign?: Campaign; // only needed in edit mode
  isSaving: boolean;
  onSubmit: (values: CampaignFormValues) => void | Promise<void>;
  onClose: () => void;
}

const EMPTY_VALUES: CampaignFormValues = {
  title: '',
  course_code: '',
  amount: '',
  bank_name: 'OPay',
  account_number: '',
  account_name: '',
  description: '',
};

const valuesFromCampaign = (c: Campaign): CampaignFormValues => ({
  title: c.title,
  course_code: c.course_code || '',
  amount: String(c.amount),
  bank_name: c.bank_name,
  account_number: c.account_number,
  account_name: c.account_name,
  description: c.description || '',
});

export const CampaignFormModal = ({
  mode,
  campaign,
  isSaving,
  onSubmit,
  onClose,
}: CampaignFormModalProps) => {
  const isEdit = mode === 'edit';
  const [values, setValues] = useState<CampaignFormValues>(() =>
    campaign ? valuesFromCampaign(campaign) : EMPTY_VALUES,
  );

  const setField =
    (key: keyof CampaignFormValues) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((prev) => ({ ...prev, [key]: e.target.value }));
    };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(values);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-4 sm:p-6 border border-slate-100 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-0.5">
          {isEdit ? 'Edit Payment Item' : 'Create Payment Collection'}
        </h2>
        <p className="text-xs text-slate-500 mb-3 sm:mb-4">
          {isEdit
            ? 'Changes show to students as soon as they load the page.'
            : 'Set up a new study material, textbook, or dues.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Item Title *</label>
            <input
              type="text"
              required
              value={values.title}
              onChange={setField('title')}
              placeholder="e.g. CHE 303 Reaction Engineering Manual"
              className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Course Code</label>
              <input
                type="text"
                value={values.course_code}
                onChange={setField('course_code')}
                placeholder="e.g. CHE 303"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs uppercase font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Amount (NGN) *</label>
              <input
                type="number"
                required
                value={values.amount}
                onChange={setField('amount')}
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
                value={values.bank_name}
                onChange={setField('bank_name')}
                placeholder="e.g. OPay / Kuda"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Account Number *</label>
              <input
                type="text"
                required
                value={values.account_number}
                onChange={setField('account_number')}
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
              value={values.account_name}
              onChange={setField('account_name')}
              placeholder="e.g. Adeyemi Daniel (Class Rep)"
              className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              value={values.description}
              onChange={setField('description')}
              placeholder="Instructions for students..."
              className="w-full p-2.5 border border-slate-300 rounded-xl text-base sm:text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {isEdit && (
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
              Students who already paid to the old account keep their receipts. Tell the class about the change.
            </div>
          )}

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
              disabled={isSaving}
              className="w-1/2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {isSaving
                ? isEdit ? 'Saving...' : 'Creating...'
                : isEdit ? 'Save Changes' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};