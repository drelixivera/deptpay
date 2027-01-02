import { Analytics } from "@vercel/analytics/react"
import { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { StudentPortal } from './components/StudentPortal';
import { SplashScreen } from './components/SplashScreen';
import { SetupRequired } from './components/SetupRequired';
import { LoginScreen } from './components/LoginScreen';
import { SignupScreen } from './components/SignupScreen';
import { ForgotPasswordScreen } from './components/ForgotPasswordScreen';
import { ResetPasswordScreen } from './components/ResetPasswordScreen';
import { AppScreen } from './components/AppScreen';
const AdminClassesScreen = lazy(() => import('./components/AdminClassesScreen').then(m => ({ default: m.AdminClassesScreen })));
import { isSupabaseConfigured } from './lib/supabase';
import { formatClassSlug, getClassInfoForMeta } from './lib/utils';
import { signInRep } from './lib/api';

const SPLASH_KEY = 'deptpay_splash_seen';

const hasSeenSplash = () => {
  try { return sessionStorage.getItem(SPLASH_KEY) === '1'; } catch { return false; }
};

const StudentPortalWrapper = () => {
  const { classSlug } = useParams();
  return <StudentPortal key={classSlug} classSlug={classSlug || 'che-300l'} />;
};

const LoginScreenWrapper = () => {
  const navigate = useNavigate();
  const handleLogin = async (email: string, password: string) => {
    await signInRep(email, password);
    navigate('/app', { replace: true });
  };
  return <LoginScreen onLogin={handleLogin} />;
};

const AppContent = () => {
  const [showSplash, setShowSplash] = useState(() => !hasSeenSplash());
  const [splashFade, setSplashFade] = useState(false);
  const location = useLocation();

  const pathParts = location.pathname.split('/');
  const rawSlug = pathParts[1];
  const isSpecialRoute = !rawSlug || ['login', 'signup', 'forgot-password', 'reset-password', 'app', 'admin', 'rep', 'class-rep', 'admin-classes'].includes(rawSlug) || location.pathname.startsWith('/admin');
  const currentSlug = isSpecialRoute ? 'che-300l' : rawSlug;

  useEffect(() => {
    if (!showSplash) return;
    try { sessionStorage.setItem(SPLASH_KEY, '1'); } catch {}
    const fadeTimer = setTimeout(() => setSplashFade(true), 1200);
    const hideTimer = setTimeout(() => setShowSplash(false), 2000);
    return () => { clearTimeout(fadeTimer); clearTimeout(hideTimer); };
  }, [showSplash]);

  useEffect(() => {
    const titleString = formatClassSlug(currentSlug);
    const { deptName, level } = getClassInfoForMeta(currentSlug);
    document.title = `DeptPay | ${titleString}`;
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
        <Navbar classSlug={currentSlug} />
        <main className="flex-1 flex items-center justify-center pb-16"><SetupRequired /></main>
        <footer className="border-t border-slate-200 bg-white py-6 sm:py-8 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="font-bold text-slate-800">DeptPay • Class Receipt Verification Portal</p>
            <p className="text-slate-400 mt-1">© 2026 DeptPay. All rights reserved.</p>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 selection:bg-emerald-500 selection:text-white">
      {showSplash && <SplashScreen fadeOut={splashFade} classSlug={currentSlug} />}
      <Navbar classSlug={currentSlug} />
      <main className="flex-1 pb-16">
        <Suspense fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-xs text-slate-400">
            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        }>
          <Routes>
            <Route path="/" element={<Navigate to="/che-300l" replace />} />
            <Route path="/login" element={<LoginScreenWrapper />} />
            <Route path="/signup" element={<SignupScreen />} />
            <Route path="/forgot-password" element={<ForgotPasswordScreen />} />
            <Route path="/reset-password" element={<ResetPasswordScreen />} />
            <Route path="/app" element={<AppScreen />} />
            <Route path="/admin/classes" element={<AdminClassesScreen />} />
            <Route path="/admin" element={<Navigate to="/login" replace />} />
            <Route path="/rep" element={<Navigate to="/login" replace />} />
            <Route path="/class-rep" element={<Navigate to="/login" replace />} />
            <Route path="/:classSlug" element={<StudentPortalWrapper />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="border-t border-slate-200 bg-white py-6 sm:py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="font-bold text-slate-800">DeptPay • Class Receipt Verification Portal</p>
          <p className="text-slate-400 mt-1">© 2026 DeptPay. All rights reserved.</p>
        </div>
      </footer>
      <Analytics />
    </div>
  );
};

export function App() {
  return (<BrowserRouter><AppContent /></BrowserRouter>);
}

export default App;

