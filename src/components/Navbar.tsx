import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, GraduationCap, Sparkles } from 'lucide-react';
import { formatClassSlug } from '../lib/utils';
import { Logo } from '../components/Logo';

interface NavbarProps {
  classSlug: string;
  portalMode: 'student' | 'admin' | 'super-admin';
  isSuperAdmin?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ classSlug, portalMode, isSuperAdmin }) => {
  const location = useLocation();
  const isAdminArea = portalMode !== 'student';

  const microBarLabel =
    portalMode === 'super-admin'
      ? 'Super Admin Portal'
      : portalMode === 'admin'
        ? 'Class Rep Portal'
        : formatClassSlug(classSlug);

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top micro-bar: Glassmorphism version */}
      <div className="bg-emerald-800/90 backdrop-blur-md text-emerald-50 text-[11px] sm:text-xs py-1.5 px-3 sm:px-4 text-center font-medium flex items-center justify-center gap-1.5 sm:gap-2 border-b border-emerald-700/50">
        <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300 shrink-0" />
        <span className="truncate">
          <span className="hidden sm:inline">DeptPay • Ladoke Akintola University of Technology (LAUTECH) </span>
          <span>{microBarLabel}</span>
        </span>
      </div>

      {/* Main Navbar: Glassmorphism effect */}
      <div className="bg-white/80 backdrop-blur-xl border-b border-slate-200/50 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Logo size={22} className="shrink-0" />
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900">
                  Dept<span className="text-emerald-600">Pay</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden md:block">Receipt Verification & Recordkeeping</p>
            </div>
          </Link>

          {/* Right side: Only show admin navigation when already inside an admin route */}
          {isAdminArea ? (
            <div className="flex items-center bg-slate-100/50 p-1 rounded-xl border border-slate-200/50 shrink-0 gap-1">
              <Link
                to="/"
                className="px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center gap-1 sm:gap-1.5 text-slate-600 hover:text-slate-900"
              >
                <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                <span>Student<span className="hidden sm:inline"> Portal</span></span>
              </Link>
              <Link
                to="/admin"
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center gap-1 sm:gap-1.5 ${
                  location.pathname === '/admin'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Class Rep</span>
              </Link>
              {isSuperAdmin && (
                <Link
                  to="/admin-panel"
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center gap-1 sm:gap-1.5 ${
                    location.pathname === '/admin-panel'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>Super Admin</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-xs font-semibold shrink-0">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Student Portal</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};