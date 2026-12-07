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

      {/* Modern Premium Login Confirmation Toast */}
      {authToast && (
        <div
          key={authToast.id}
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-[70] max-w-sm w-[calc(100vw-2rem)] rounded-2xl border border-[#7E8056]/30 dark:border-white/15 bg-white/95 dark:bg-[#16181C]/95 backdrop-blur-xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.28)] overflow-hidden animate-in fade-in slide-in-from-top-3 duration-300"
        >
          <div className="p-4 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7E8056] to-[#5f623e] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <CheckCircle2 className="w-4.5 h-4.5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-xs font-bold text-slate-900 dark:text-white tracking-tight">
                  Welcome back, {firstName}
                </p>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#7E8056]/12 text-[#5f623e] dark:bg-[#C2B59B]/15 dark:text-[#C2B59B]">
                  {roleLabel}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Signed in successfully. Your portal is ready.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissAuthToast}
              aria-label="Dismiss welcome message"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-0.5 w-full bg-slate-100 dark:bg-white/10">
            <div className="h-full bg-gradient-to-r from-[#7E8056] via-[#A4A77E] to-[#C2B59B] w-full animate-pulse" />
          </div>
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
