import React from 'react';
import { Outlet } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import AIChatbotModal from './AIChatbotModal';
import { useAuth, ROLE_CONFIG } from '../../context/AuthContext';

export default function Layout() {
  const { authToast, dismissAuthToast } = useAuth();
  const roleLabel = ROLE_CONFIG[authToast?.role]?.label || 'Member';
  const firstName = authToast?.name?.trim()?.split(/\s+/)[0] || authToast?.name || 'Back';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] dark:bg-[#121315] text-slate-900 dark:text-slate-100 selection:bg-[#A4A77E] selection:text-black transition-colors duration-200">
      <Navbar />

      {/* Flipkart-Style Compact Login Confirmation Toast */}
      {authToast && (
        <div
          key={authToast.id}
          role="status"
          aria-live="polite"
          className="fixed top-24 right-5 z-[70] max-w-[360px] w-[calc(100vw-2.5rem)] rounded-xl bg-[#172337] dark:bg-[#1E2025] text-white border border-white/10 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.45)] px-4 py-3 flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.75} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold text-white truncate">
                Welcome back, {firstName}
              </p>
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9.5px] font-semibold uppercase tracking-wider text-emerald-300 flex-shrink-0">
                {roleLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate mt-0.5">
              Signed in successfully. Your portal is ready.
            </p>
          </div>
          <button
            type="button"
            onClick={dismissAuthToast}
            aria-label="Dismiss welcome message"
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {/* Floating AI Chatbot Assistant present across pages per PDF */}
      <AIChatbotModal />
    </div>
  );
}
