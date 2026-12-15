import { useState } from 'react';
import { Check, Copy, Building2 } from 'lucide-react';
import type { Campaign } from '../types';

interface BankDetailsCardProps {
  campaign: Campaign;
  onCopied: () => void; // lets the parent show its toast
}

export const BankDetailsCard = ({ campaign, onCopied }: BankDetailsCardProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(campaign.account_number);
    setCopied(true);
    onCopied();
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden border border-slate-800">
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none"></div>

      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2 text-emerald-400">
          <Building2 className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-widest">Transfer To</span>
        </div>
        <span className="text-lg font-black text-emerald-300">₦{campaign.amount.toLocaleString()}</span>
      </div>

      <div className="space-y-4">
        <div>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Bank</p>
          <p className="font-bold text-sm">{campaign.bank_name}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Account Number</p>
          <div className="flex items-center justify-between bg-white/10 rounded-xl p-3 border border-white/10">
            <span className="font-mono text-xl font-bold tracking-wider">{campaign.account_number}</span>
            <button
              onClick={handleCopy}
              className="bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
        <div>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">Account Name</p>
          <p className="font-bold text-sm">{campaign.account_name}</p>
        </div>
      </div>
    </div>
  );
};
