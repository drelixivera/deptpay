import React, { useState, useEffect } from 'react';
import { Download, X, Share } from 'lucide-react';

export const InstallPWA = () => {
  const [supportsPWA, setSupportsPWA] = useState(false);
  const [promptInstall, setPromptInstall] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if app is already installed (standalone mode)
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsStandalone(true);
    }

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    // Listen for Android install prompt
    const handler = (e: any) => {
      e.preventDefault();
      setSupportsPWA(true);
      setPromptInstall(e);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = () => {
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    if (promptInstall) {
      promptInstall.prompt();
      promptInstall.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the install prompt');
        } else {
          console.log('User dismissed the install prompt');
        }
        setPromptInstall(null);
      });
    }
  };

  // Don't show the button if the app is already installed or if it's unsupported
  if (isStandalone || (!supportsPWA && !isIOS)) return null;

  return (
    <>
      {/* The Floating Action Button (FAB) */}
      <button
        onClick={handleInstallClick}
        className="fixed bottom-24 right-4 sm:bottom-8 sm:right-8 z-40 flex items-center justify-center w-14 h-14 bg-slate-900 text-white rounded-full shadow-lg shadow-emerald-900/20 hover:scale-105 transition-transform animate-bounce cursor-pointer"
        title="Install App"
      >
        <Download className="w-6 h-6 text-emerald-400" />
      </button>

      {/* iOS Instructions Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm text-center relative animate-in zoom-in-95">
            <button 
              onClick={() => setShowIOSModal(false)}
              className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Download className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Install on iPhone</h3>
            <p className="text-sm text-slate-500 mb-6">
              Apple requires you to add this app manually. Tap the <strong>Share</strong> button below, then scroll down and tap <strong>"Add to Home Screen"</strong>.
            </p>
            
            <div className="flex justify-center items-center gap-2 text-emerald-600 font-bold mb-4">
              <span>Tap</span>
              <Share className="w-5 h-5" />
              <span>below</span>
            </div>
            
            <div className="w-full h-1 bg-slate-200 rounded-full mt-8 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 border-2 border-emerald-500 rounded-full bg-white animate-bounce"></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};