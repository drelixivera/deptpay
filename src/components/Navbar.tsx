import React from 'react';
import { Sparkles, User } from 'lucide-react';
import { formatClassSlug } from '../lib/utils';
import { Logo } from '../components/Logo';
import { Link, useNavigate, useLocation } from 'react-router-dom';

interface NavbarProps {
  classSlug?: string;
  currentView?: 'student' | 'admin';
  onViewChange?: (view: 'student' | 'admin') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ classSlug = 'che-300l' }) => {
  const classDisplay = formatClassSlug(classSlug);
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthRoute = location.pathname.startsWith('/login') || location.pathname.startsWith('/signup') || location.pathname.startsWith('/app') || location.pathname.startsWith('/forgot-password') || location.pathname.startsWith('/reset-password') || location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top micro-bar: Glassmorphism version */}
      <div className="bg-emerald-800/90 backdrop-blur-md text-emerald-50 text-[11px] sm:text-xs py-1.5 px-3 sm:px-4 text-center font-medium flex items-center justify-center gap-1.5 sm:gap-2 border-b border-emerald-700/50">
        <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300 shrink-0" />
        <span className="truncate">
          <span className="hidden sm:inline">DeptPay • Ladoke Akintola University of Technology (LAUTECH) </span>
          <span>{classDisplay}</span>
        </span>
      </div>

      {/* Main Navbar: Glassmorphism effect */}
      <div className="bg-white/80 backdrop-blur-xl border-b border-slate-200/50 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
          
          {/* Brand */}
          <div 
            className="flex items-center gap-2 sm:gap-3 cursor-pointer shrink-0" 
            onClick={() => navigate(`/${classSlug}`)}
          >
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Logo size={22} className="shrink-0" /> 
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900">
                  Dept<span className="text-emerald-600">Pay</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden md:block">Receipt Verification & Recordkeeping</p>
            </div>
          </div>

          {/* Rep Login Link */}
          <div className="flex items-center gap-3">
            {!isAuthRoute ? (
              <Link
                to="/login"
                className="text-xs font-semibold text-slate-600 hover:text-emerald-700 transition-colors flex items-center gap-1 bg-slate-100 hover:bg-emerald-50 px-3 py-1.5 rounded-lg border border-slate-200/60"
              >
                <User className="w-3.5 h-3.5 text-emerald-600" />
                <span>Rep login</span>
              </Link>
            ) : (
              <Link
                to={`/${classSlug}`}
                className="text-xs font-semibold text-slate-600 hover:text-emerald-700 transition-colors bg-slate-100 hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60"
              >
                Student Portal
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};