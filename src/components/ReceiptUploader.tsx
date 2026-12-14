import { Image } from 'lucide-react';
import type { ReceiptUpload } from '../hooks/useReceiptUpload';

export const ReceiptUploader = ({ upload }: { upload: ReceiptUpload }) => {
  const {
    previewUrl,
    isDragging,
    fileInputRef,
    openPicker,
    clear,
    handleFileChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  } = upload;

  return (
    <div>
      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
        Upload Receipt
      </label>

      {previewUrl ? (
        <div className="relative rounded-2xl border-2 border-emerald-400 overflow-hidden group">
          <img src={previewUrl} alt="Receipt" className="w-full h-48 object-cover bg-slate-50" />
          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={openPicker}
              className="bg-white text-slate-900 font-bold text-xs px-4 py-2 rounded-lg cursor-pointer"
            >
              Change
            </button>
            <button
              type="button"
              onClick={clear}
              className="bg-rose-600 text-white font-bold text-xs px-4 py-2 rounded-lg cursor-pointer"
            >
              Remove
            </button>
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-emerald-500 text-white text-[10px] font-bold uppercase text-center py-1">
            Ready to submit
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={openPicker}
          className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50'
              : 'border-slate-300 bg-slate-50 hover:border-emerald-400 hover:bg-slate-100'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
            <Image className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-800">Tap to upload screenshot</p>
          <p className="text-xs text-slate-500 mt-1">or press Ctrl+V to paste</p>
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
};
