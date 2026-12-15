import {
  useState,
  useRef,
  useCallback,
  useEffect,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import type { ToastType } from './useToast';

interface Options {
  setErrorMsg: (message: string) => void;
  showToast: (message: string, type?: ToastType) => void;
}

export function useReceiptUpload({ setErrorMsg, showToast }: Options) {
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectImage = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setErrorMsg('Please upload an image file (PNG, JPG, or WEBP)');
        return;
      }
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
      setReceiptFile(file);
      setErrorMsg('');
    },
    [setErrorMsg],
  );

  // Remove the chosen receipt (also used after a successful submit)
  const clear = useCallback(() => {
    setReceiptFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const openPicker = () => fileInputRef.current?.click();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      selectImage(e.target.files[0]);
      e.target.value = '';
    }
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      selectImage(e.dataTransfer.files[0]);
    }
  };

  // Keyboard paste listener (Ctrl+V a screenshot anywhere on the page)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        const items = e.clipboardData?.items;
        if (!items) return;
        let hasImage = false;
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            hasImage = true;
            break;
          }
        }
        if (!hasImage) return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            const ext = file.type.split('/')[1] || 'png';
            const namedFile = new File([file], `pasted_receipt_${Date.now()}.${ext}`, {
              type: file.type,
            });
            selectImage(namedFile);
            showToast('Receipt pasted!', 'success');
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [selectImage, showToast]);

  return {
    receiptFile,
    previewUrl,
    isDragging,
    fileInputRef,
    openPicker,
    clear,
    handleFileChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}

export type ReceiptUpload = ReturnType<typeof useReceiptUpload>;
