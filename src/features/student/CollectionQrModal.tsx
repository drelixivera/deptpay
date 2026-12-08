import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X } from 'lucide-react';
import type { Submission } from '../../types';

interface CollectionQrModalProps {
  submission: Submission | null;
  onClose: () => void;
}

export const CollectionQrModal: React.FC<CollectionQrModalProps> = ({ submission, onClose }) => {
  if (!submission) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl p-8 w-full max-w-sm text-center relative animate-in zoom-in-95">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <h3 className="text-xl font-bold text-slate-900 mb-1">Collection Ticket</h3>
        <p className="text-xs text-slate-500 mb-6">Show this to your Class Rep to collect your manual.</p>

        <div className="bg-white p-4 rounded-2xl border-4 border-slate-100 inline-block mb-4 shadow-sm">
          <QRCodeSVG
            value={submission.id}
            size={200}
            bgColor="#ffffff"
            fgColor="#0f172a"
            level="H"
          />
        </div>

        <div className="text-left bg-slate-50 p-4 rounded-xl border border-slate-100">
          <p className="text-xs text-slate-500">Student Name</p>
          <p className="font-bold text-slate-900">{submission.full_name}</p>
          <p className="text-xs text-slate-500 mt-2">Matric Number</p>
          <p className="font-mono font-bold text-emerald-700">{submission.matric_number}</p>
        </div>
      </div>
    </div>
  );
};
