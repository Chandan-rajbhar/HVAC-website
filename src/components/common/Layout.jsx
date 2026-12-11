import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import AIChatbotModal from './AIChatbotModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Layout() {
  const { authToast, dismissAuthToast } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (!authToast) return;
    const firstName = authToast?.name?.trim()?.split(/\s+/)[0] || authToast?.name || '';
    showToast(firstName ? `Welcome back, ${firstName}.` : 'Signed in successfully.', 'success');
    dismissAuthToast();
  }, [authToast, dismissAuthToast, showToast]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] dark:bg-[#121315] text-slate-900 dark:text-slate-100 selection:bg-[#A4A77E] selection:text-black transition-colors duration-200">
      <Navbar />

      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      {/* Floating AI Chatbot Assistant present across pages per PDF */}
      <AIChatbotModal />
    </div>
  );
}
