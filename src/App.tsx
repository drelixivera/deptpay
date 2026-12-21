// Triggering deployment
import { Analytics } from "@vercel/analytics/react"
import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { StudentPortal } from './components/StudentPortal';
import { SplashScreen } from './components/SplashScreen';
import { SetupRequired } from './components/SetupRequired';
import { isSupabaseConfigured } from './lib/supabase';
import { formatClassSlug, getClassInfoForMeta } from './lib/utils';

const AdminPortal = lazy(() => import('./components/AdminPortal').then(m => ({ default: m.AdminPortal })));

// A wrapper to read the URL parameter for the Student Portal
const StudentPortalWrapper = () => {
  const { classSlug } = useParams();
  // If no slug is provided, default to 'che-300l'
  return <StudentPortal key={classSlug} classSlug={classSlug || 'che-300l'} />;
};

const SPLASH_KEY = 'deptpay_splash_seen';

const hasSeenSplash = () => {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === '1';
  } catch {
    return false;
  }
};

// We need a wrapper inside the Router to use useLocation
const AppContent = () => {
  const [currentView, setCurrentView] = useState<'student' | 'admin'>('student');
  const [showSplash, setShowSplash] = useState(() => !hasSeenSplash());
  const [splashFade, setSplashFade] = useState(false);
  const location = useLocation();

  // Extract the slug from the URL (e.g. "/che-300l" -> "che-300l")
  const pathParts = location.pathname.split('/');
  const currentSlug = pathParts[1] || 'che-300l';

useEffect(() => {
  if (!showSplash) return;

  try {
    sessionStorage.setItem(SPLASH_KEY, '1');
  } catch {
    /* storage unavailable, splash will just show again next time */
  }

  const fadeTimer = setTimeout(() => setSplashFade(true), 1200);
  const hideTimer = setTimeout(() => setShowSplash(false), 2000);

  return () => {
    clearTimeout(fadeTimer);
    clearTimeout(hideTimer);
  };
}, [showSplash]);

    // Update document title and standard meta description dynamically
  useEffect(() => {
    const titleString = formatClassSlug(currentSlug);
    const { deptName, level } = getClassInfoForMeta(currentSlug);
    
    // 1. Update the document title
    document.title = `DeptPay | ${titleString}`;

    // 2. Update the standard meta description
    const description = `The official payment portal for ${deptName} ${level} Level at LAUTECH. Upload your receipts, track your payment status, and get verified instantly.`;
    
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);
  }, [currentSlug]);

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 selection:bg-emerald-500 selection:text-white">
        <Navbar 
          currentView={currentView} 
          onViewChange={setCurrentView} 
          classSlug={currentSlug} 
        />
        <main className="flex-1 flex items-center justify-center pb-16">
          <SetupRequired />
        </main>
        <footer className="border-t border-slate-200 bg-white py-6 sm:py-8 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div>
              <p className="font-bold text-slate-800">
                DeptPay • Class Receipt Verification Portal
              </p>
              <p className="text-slate-400 mt-1">
                © 2026 DeptPay. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 selection:bg-emerald-500 selection:text-white">
      {showSplash && <SplashScreen fadeOut={splashFade} classSlug={currentSlug} />}

      {/* Pass the slug to the Navbar */}
      <Navbar 
        currentView={currentView} 
        onViewChange={setCurrentView} 
        classSlug={currentSlug} 
      />

      <main className="flex-1 pb-16">
        {currentView === 'student' ? (
          <Routes>
            {/* Default route goes to CHE 300L */}
            <Route path="/" element={<Navigate to="/che-300l" replace />} />
            {/* Any class slug loads the Student Portal */}
            <Route path="/:classSlug" element={<StudentPortalWrapper />} />
          </Routes>
        ) : (
          <Suspense fallback={
            <div className="min-h-[60vh] flex items-center justify-center text-xs text-slate-400">
              <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          }>
            <AdminPortal />
          </Suspense>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 sm:py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            <p className="font-bold text-slate-800">
              DeptPay • Class Receipt Verification Portal
            </p>
            <p className="text-slate-400 mt-1">
  © 2026 DeptPay. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
      <Analytics/>
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;

