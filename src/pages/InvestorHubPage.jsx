import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Cpu,
  Globe2,
  Handshake,
  ArrowRight,
  Layers,
  CheckCircle2,
  Mail,
  TrendingUp,
  RefreshCw,
  ShieldCheck,
  X,
  Send,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../components/ui/select';
import { HERO_BACKGROUNDS, PRODUCT_RENDERINGS } from '../config/assets';

const PLATFORM_HIGHLIGHTS = [
  {
    badge: 'ARCHITECTURE',
    label: '4-Bay Modular Unit',
    sub: 'Blower, Heating, Coil & Filtration bays',
    icon: Layers,
  },
  {
    badge: 'SERVICEABILITY',
    label: 'Zero-Brazing Swaps',
    sub: 'Quick-latch, hot-swappable compartments',
    icon: RefreshCw,
  },
  {
    badge: 'TRACEABILITY',
    label: 'RFID Cycle Tracking',
    sub: 'Every bay logged & verified on-site',
    icon: ShieldCheck,
  },
  {
    badge: 'DISPATCH',
    label: 'Automated Matching',
    sub: 'Certified technicians paired by region',
    icon: Cpu,
  },
];

const ALLOCATION_TIERS = [
  'Strategic Partner / Seed',
  'Growth Equity / Series A',
  'Commercial Fleet / Real Estate',
  'General Briefing Deck',
];

export default function InvestorHubPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invOrg, setInvOrg] = useState('');
  const [invTier, setInvTier] = useState(ALLOCATION_TIERS[0]);
  const [invNotes, setInvNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState(null);

  useEffect(() => {
    if (!deckModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [deckModalOpen]);

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (!invName.trim() || !invEmail.trim()) return;
    setSubmitting(true);
    const refCode = `INV-${Math.floor(100000 + Math.random() * 900000)}`;

    try {
      if (isSupabaseConfigured && supabase) {
        await supabase
          .from('chatbot_messages')
          .insert({
            user_id: user?.id || null,
            sender_name: invName.trim(),
            sender_email: invEmail.trim(),
            message: `[${refCode}] [Investor Inquiry - ${invTier}]${invOrg.trim() ? ` [${invOrg.trim()}]` : ''} ${invNotes.trim() || 'Requested investor briefing deck.'}`,
          })
          .catch(() => {});
      }

      setSubmittedRef({
        code: refCode,
        name: invName.trim(),
        email: invEmail.trim(),
        tier: invTier,
      });
      setInvNotes('');
      setInvOrg('');
      showToast('Inquiry submitted', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#121315] text-slate-800 dark:text-slate-100 transition-colors duration-200">
      {/* ===================== FULL-WIDTH CENTERED HERO SECTION ===================== */}
      <section className="relative w-full bg-[#0B0C0E] text-white overflow-hidden border-b border-white/10 h-[400px] sm:h-[440px] lg:h-[470px] flex items-center justify-center">
        <div className="absolute inset-0 pointer-events-none">
          <img
            src={HERO_BACKGROUNDS.investorHero}
            alt="Corporate Innovation Center at Sunset"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/35" />
        </div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full flex flex-col items-center text-center">
          <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5 flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-1.5"
            >
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold font-serif text-white tracking-tight leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
                Investor Hub
              </h1>
              <p className="text-lg sm:text-2xl font-bold text-[#E8DEC8] dark:text-[#C2B59B] tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                Invest in Innovation.
              </p>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="text-sm sm:text-base text-white leading-relaxed max-w-xl mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
            >
              Discover the opportunity behind No-Tech HVAC&apos;s modular solution. We are redefining the global heating, ventilation, and air-conditioning industry through hot-swappable compartmental engineering.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="pt-1 flex flex-wrap items-center justify-center gap-2.5"
            >
              <a
                href="#why-invest"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('why-invest')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
              >
                <span>Learn More</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
              <Link
                to="/buyers"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white text-xs font-semibold border border-white/30 backdrop-blur-xs transition-all shadow-sm"
              >
                <span>View Consumer Demand</span>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Main Page Content Body */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12 space-y-10">
        {/* ===================== 4-CARD PLATFORM HIGHLIGHTS STRIP ===================== */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLATFORM_HIGHLIGHTS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.5, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 p-5 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)] flex items-start gap-3.5"
              >
                <div className="w-11 h-11 rounded-2xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7E8056] dark:text-[#C2B59B] block">
                    {item.badge}
                  </span>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {item.sub}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* ===================== WHY INVEST? CARDS ===================== */}
        <section id="why-invest" className="scroll-mt-24 space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-1"
          >
            <h2 className="text-xl sm:text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight">
              Why Invest?
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
              Three pillars driving our modular disruption of commercial and residential HVAC.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pillar 1 */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.65, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="p-6 rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 space-y-3.5 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] hover:border-[#7E8056]/50 transition-all"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] flex items-center justify-center">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Innovative Technology
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                4-bay hot-swappable architecture eliminates full condenser replacements. Field repairs drop from 6+ hours of brazing to a 4-minute zero-loss module swap.
              </p>
              <div className="pt-1 text-[11px] text-[#7E8056] dark:text-[#A4A77E] font-semibold flex items-center gap-1">
                <span>Patent-Pending Architecture</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </motion.div>

            {/* Pillar 2 */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.65, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="p-6 rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 space-y-3.5 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] hover:border-[#7E8056]/50 transition-all"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] flex items-center justify-center">
                <Globe2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Growing Market
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Addressing the $280B+ global climate infrastructure sector. Increasing heat waves, EPA refrigerant phase-downs, and labor shortages accelerate modular adoption.
              </p>
              <div className="pt-1 text-[11px] text-[#7E8056] dark:text-[#C2B59B] font-semibold flex items-center gap-1">
                <span>High-Margin Recurring Swaps</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </motion.div>

            {/* Pillar 3 */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.65, delay: 0.23, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="p-6 rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 space-y-3.5 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] hover:border-[#7E8056]/50 transition-all"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] flex items-center justify-center">
                <Handshake className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Strong Partnerships
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Rigorous quality control oversight and certification led by the No-Tech HVAC Compliance Team. Over 128 vetted mechanical contractors already active across southern metro corridors.
              </p>
              <div className="pt-1 text-[11px] text-[#7E8056] dark:text-[#A4A77E] font-semibold flex items-center gap-1">
                <span>No-Tech Compliance Authorized</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </motion.div>
          </div>
        </section>

        {/* ===================== RECURRING REVENUE ADVANTAGE ===================== */}
        <section className="rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 p-6 sm:p-8 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-white/10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7E8056] dark:text-[#C2B59B]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Business Model</span>
              </span>
              <h2 className="text-xl font-bold font-serif text-slate-900 dark:text-white tracking-tight mt-0.5">
                The Recurring Revenue Advantage
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Unlike legacy HVAC hardware sold once every 15 years, No-Tech generates continuous lifecycle revenue from every installed unit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/75 dark:border-white/10 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-white dark:bg-white/10 border border-slate-200/80 dark:border-white/10 text-[11px] font-mono font-bold text-[#5f623e] dark:text-[#C2B59B]">
                  01 · UPFRONT SALE
                </span>
                <span className="text-xs font-semibold text-slate-500">2.0 – 5.0 Ton</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Modular Core Chassis
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Standardized Upflow, Downflow, and Horizontal chassis sold through a $200 refundable reservation queue with verified site compatibility before manufacturing.
              </p>
            </div>

            <div className="rounded-2xl bg-[#7E8056]/[0.05] dark:bg-[#A4A77E]/10 border border-[#7E8056]/25 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#7E8056] text-white text-[11px] font-mono font-bold">
                  02 · RECURRING SWAPS
                </span>
                <span className="text-xs font-semibold text-[#5f623e] dark:text-[#C2B59B]">
                  6 – 60 Month Cycles
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                RFID-Verified Bay Replacements
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Every Blower, Heating, Evaporator Coil, and MERV-13 Filtration bay carries a unique RFID tag that tracks service cycles and triggers scheduled technician swaps.
              </p>
            </div>
          </div>
        </section>

        {/* ===================== NO-TECH HVAC - A SMARTER FUTURE ===================== */}
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <Card className="rounded-3xl overflow-hidden shadow-[0_16px_42px_-22px_rgba(15,23,42,0.14)] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#16181C]">
            <CardContent className="p-6 sm:p-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
                <div className="lg:col-span-7 space-y-3.5">
                  <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold font-serif text-slate-900 dark:text-white tracking-tight">
                    No-Tech HVAC – A Smarter Future
                  </h3>
                  <p className="text-sm sm:text-base font-semibold text-[#7E8056] dark:text-[#C2B59B]">
                    Modular. Scalable. Sustainable.
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                    Connect with our corporate development and investor relations team to request formal introductory materials, allocation details, and strategic briefing decks.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setSubmittedRef(null);
                        setDeckModalOpen(true);
                      }}
                      className="rounded-full bg-[#7E8056] hover:bg-[#6e7049] text-white font-semibold text-xs px-5 py-2.5 h-auto shadow-[0_8px_20px_-8px_rgba(126,128,86,0.65)] transition-all cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 mr-1.5" />
                      <span>Request Briefing Deck</span>
                    </Button>
                    <a
                      href="mailto:investors@no-techhvac.com"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200 dark:border-white/15 bg-slate-50/70 dark:bg-white/5 hover:bg-slate-100 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <span>investors@no-techhvac.com</span>
                    </a>
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-md bg-slate-950 aspect-[16/10] group">
                    <img
                      src={PRODUCT_RENDERINGS.investorFutureUnit}
                      alt="No-Tech Systems Commercial Modular HVAC Unit"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ===================== REQUEST BRIEFING DECK / ALLOCATION MODAL ===================== */}
      {deckModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setDeckModalOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/15 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 bg-slate-50/90 dark:bg-[#1E2025] border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-[#7E8056] text-white flex items-center justify-center">
                    <Building2 className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Request Briefing Deck
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Investor Relations &amp; Allocation Inquiry
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeckModalOpen(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-300/70 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {submittedRef ? (
                <div className="p-6 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
                      Ref: {submittedRef.code}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 dark:text-white">
                      Briefing Request Sent
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Thank you, <span className="font-semibold text-slate-700 dark:text-slate-200">{submittedRef.name}</span>. Our Investor Relations team will send the {submittedRef.tier} materials to{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{submittedRef.email}</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeckModalOpen(false)}
                    className="w-full py-2.5 rounded-2xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={invName}
                        onChange={(e) => setInvName(e.target.value)}
                        placeholder="Enter full name"
                        className="w-full h-10 px-3.5 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/60 dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/15 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={invEmail}
                        onChange={(e) => setInvEmail(e.target.value)}
                        placeholder="you@firm.com"
                        className="w-full h-10 px-3.5 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/60 dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/15 transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Firm / Organization
                      </label>
                      <input
                        type="text"
                        value={invOrg}
                        onChange={(e) => setInvOrg(e.target.value)}
                        placeholder="Optional"
                        className="w-full h-10 px-3.5 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/60 dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/15 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Interest Area
                      </label>
                      <Select value={invTier} onValueChange={setInvTier}>
                        <SelectTrigger className="w-full h-10 px-3 text-xs rounded-2xl bg-slate-50/60 dark:bg-black/40 border-slate-200 dark:border-white/15">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="end" className="z-[150] min-w-[220px]">
                          {ALLOCATION_TIERS.map((tier) => (
                            <SelectItem key={tier} value={tier} className="text-xs">
                              {tier}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Notes (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={invNotes}
                      onChange={(e) => setInvNotes(e.target.value)}
                      placeholder="Share your investment focus or questions..."
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/60 dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/15 transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-2xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Submitting...' : 'Submit Inquiry'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
