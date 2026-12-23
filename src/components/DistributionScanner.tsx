import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X, CheckCircle2, AlertTriangle, PackageCheck, XCircle } from 'lucide-react';
import type { Submission } from '../types';
import { markAsCollected } from '../lib/api';
import { supabase } from '../lib/supabase';

interface DistributionScannerProps {
  campaignId: string;
  onClose: () => void;
  onCollected?: (submissionId: string, collectedAt: string) => void;
}

export const DistributionScanner: React.FC<DistributionScannerProps> = ({ campaignId, onClose, onCollected }) => {
  const [scannedSubmission, setScannedSubmission] = useState<Submission | null>(null);
  const [error, setError] = useState('');
  const [isMarking, setIsMarking] = useState(false);
  const [cameraKey, setCameraKey] = useState(0);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const scanningRef = useRef(false);

  const stopScanner = async () => {
    const readerEl = document.getElementById('qr-reader');
    if (readerEl) {
      const videos = readerEl.querySelectorAll('video');
      videos.forEach((video) => {
        const stream = video.srcObject as MediaStream | null;
        stream?.getTracks().forEach((track) => track.stop());
        video.srcObject = null;
      });
    }

    if (scannerRef.current) {
      const instance = scannerRef.current;
      scannerRef.current = null;
      await instance.clear().catch((err) => {
        console.error('Failed to clear html5QrcodeScanner.', err);
      });
    }
  };

  const handleClose = async () => {
    await stopScanner();
    onClose();
  };

  useEffect(() => {
    if (scannedSubmission) return;

    let cancelled = false;

    // Small delay so React finishes rendering #qr-reader
    const timer = setTimeout(() => {
      if (cancelled || !document.getElementById('qr-reader')) return;

      const scanner = new Html5QrcodeScanner(
        'qr-reader',
        { fps: 10, qrbox: { width: 250, height: 250 } },
        false
      );

      scannerRef.current = scanner;
      scanner.render(onScanSuccess, onScanFailure);
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      void stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannedSubmission, cameraKey]);

  const onScanSuccess = async (decodedText: string) => {
    if (scannedSubmission || scanningRef.current) return;
    scanningRef.current = true;

    try {
      const { data, error } = await supabase
        .from('submissions')
        .select('*, campaign:campaigns(*)')
        .eq('id', decodedText)
        .single();

      if (error || !data) {
        setError('Invalid QR Code. No matching submission found.');
        scanningRef.current = false;
        return;
      }

      setScannedSubmission(data);
      setError('');
    } catch {
      setError('Failed to verify QR code.');
      scanningRef.current = false;
    }
  };

  const onScanFailure = () => {
    // We don't need to log every frame failure (it happens constantly while looking for a QR code)
  };

  const handleConfirmCollection = async () => {
    if (!scannedSubmission) return;
    setIsMarking(true);

    try {
      await markAsCollected(scannedSubmission.id);
      const collectedAt = new Date().toISOString();
      setScannedSubmission({ ...scannedSubmission, collected_at: collectedAt });
      onCollected?.(scannedSubmission.id, collectedAt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark as collected. Please try again.');
    } finally {
      setIsMarking(false);
    }
  };

  const handleScanNext = () => {
    setScannedSubmission(null);
    setError('');
    scanningRef.current = false;
    setCameraKey((prev) => prev + 1);
  };

  const isCollected = Boolean(scannedSubmission?.collected_at);
  const wrongItem = scannedSubmission ? scannedSubmission.campaign_id !== campaignId : false;
  const isNotApproved = scannedSubmission ? scannedSubmission.status !== 'approved' : false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg relative overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-emerald-600" />
            Distribution Mode
          </h2>
          <button onClick={handleClose} className="p-2 bg-white rounded-full border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          {/* If nothing is scanned yet, show the camera */}
          {!scannedSubmission && (
            <div className="space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> {error}
                </div>
              )}
              <div id="qr-reader" className="w-full rounded-2xl overflow-hidden border-2 border-dashed border-slate-300"></div>
              <p className="text-center text-sm text-slate-500">
                Point the camera at the student's QR code.
              </p>
            </div>
          )}

          {/* If a code is scanned, show the result card */}
          {scannedSubmission && (
            <div className="text-center animate-in zoom-in-95">
              {error && (
                <div className="mb-4 p-3 bg-rose-50 text-rose-700 text-sm rounded-xl flex items-center gap-2 text-left">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
                </div>
              )}

              {isCollected ? (
                <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle className="w-8 h-8" />
                </div>
              ) : wrongItem || isNotApproved ? (
                <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <XCircle className="w-8 h-8" />
                </div>
              ) : (
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
              )}

              <h3 className="text-xl font-bold text-slate-900">
                {isCollected
                  ? 'Already Collected'
                  : wrongItem
                  ? 'Wrong Payment Item'
                  : isNotApproved
                  ? 'Not Approved'
                  : 'Payment Verified'}
              </h3>

              {wrongItem && (
  <p className="mt-2 text-sm text-rose-600 font-medium">
    This QR is for "{scannedSubmission.campaign?.title || 'another item'}", not the item being handed out.
  </p>
)}

{isNotApproved && !wrongItem && !isCollected && (
  <p className="mt-2 text-sm text-rose-600 font-medium">
    Payment is {scannedSubmission.status}. Do not hand over.
  </p>
)}
              
              <div className="mt-6 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold text-slate-400 uppercase">Status</span>
                  <span className={`px-2 py-1 rounded-md text-xs font-bold ${
                    scannedSubmission.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {scannedSubmission.status.toUpperCase()}
                  </span>
                </div>
                <div className="mb-3">
                  <span className="text-xs text-slate-500 block">Student Name</span>
                  <span className="font-bold text-slate-900 text-lg">{scannedSubmission.full_name}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Matric Number</span>
                  <span className="font-mono font-bold text-slate-900">{scannedSubmission.matric_number}</span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-200">
                  <span className="text-xs text-slate-500 block">Item</span>
                  <span className="font-semibold text-slate-800">{scannedSubmission.campaign?.title || 'Manual'}</span>
                </div>
              </div>

              {isCollected ? (
                <div className="mt-6">
                  <p className="text-sm text-slate-500 mb-4">
                    Collected on {new Date(scannedSubmission.collected_at!).toLocaleString('en-GB')}
                  </p>
                  <button
                    onClick={handleScanNext}
                    className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    Scan Next Student
                  </button>
                </div>
              ) : wrongItem || isNotApproved ? (
                <div className="mt-6">
                  <button
                    onClick={handleScanNext}
                    className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    Scan Next Student
                  </button>
                </div>
              ) : (
                <div className="mt-6 flex gap-2">
                  <button
                    onClick={handleClose}
                    className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl cursor-pointer hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmCollection}
                    disabled={isMarking || isNotApproved || isCollected || wrongItem}
                    className="flex-1 py-3 bg-emerald-600 text-white font-bold rounded-xl disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer hover:bg-emerald-700 transition-colors"
                  >
                    {isMarking ? 'Saving...' : 'Confirm Handover'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};