import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Headphones,
  Mail,
  Phone,
  Clock,
  MessageCircle,
  Wrench,
  Calendar,
  Layers,
  ShieldCheck,
  Send,
  ArrowRight,
  BookOpen,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { HERO_BACKGROUNDS } from '../config/assets';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../components/ui/select';

const SUPPORT_TOPICS = [
  'System Selection & Tonnage',
  'Reservation & $200 Deposit',
  'Maintenance & Bay Swap',
  'Contractor Onboarding',
  'Warranty & RFID Verification',
  'General Inquiry',
];

const POPULAR_TOPICS = [
  {
    title: 'System Installation',
    desc: '4-bay modular swap protocols & 2x6 foundation',
    route: '/help/guide/system-installation',
    icon: Layers,
  },
  {
    title: 'Reservation Help',
    desc: '$200 fee, batch queue, and estimated dates',
    route: '/help/guide/reservation-help',
    icon: Calendar,
  },
  {
    title: 'Contractor Onboarding',
    desc: 'EPA license, COI, and 10 technical questions',
    route: '/help/guide/contractor-onboarding',
    icon: Wrench,
  },
  {
    title: 'Troubleshooting & RFID',
    desc: 'Conduct continuity test & scan new tag',
    route: '/help/guide/troubleshooting-rfid',
    icon: ShieldCheck,
  },
  {
    title: 'Product Information',
    desc: 'Upflow, downflow, horizontal tonnage specs',
    route: '/help/guide/product-information',
    icon: BookOpen,
  },
];

export default function HelpChatbotPage() {
  const { user } = useAuth();

  const [fullName, setFullName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState('System Selection & Tonnage');
  const [referenceCode, setReferenceCode] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [recentRequests, setRecentRequests] = useState([]);

  useEffect(() => {
    if (user?.name && !fullName) setFullName(user.name);
    if (user?.email && !email) setEmail(user.email);
  }, [user, fullName, email]);

  const fetchRecentRequests = async (targetEmail) => {
    const cleanEmail = (targetEmail || '').trim();
    if (!cleanEmail || !isSupabaseConfigured || !supabase) return;
    try {
      const { data, error } = await supabase
        .from('support_requests')
        .select('id, request_code, full_name, email, support_topic, batch_order_id, message, status, replies, created_at')
        .eq('email', cleanEmail)
        .order('created_at', { ascending: false })
        .limit(5);
      if (!error && Array.isArray(data)) {
        setRecentRequests(data);
      }
    } catch {
      // ignore read errors (e.g. if RLS restricts anon reads)
    }
  };

  useEffect(() => {
    if (user?.email) {
      fetchRecentRequests(user.email);
    }
  }, [user?.email]);

  useEffect(() => {
    if (!submittedTicket) return;
    const timer = setTimeout(() => {
      setSubmittedTicket(null);
    }, 2000);
    return () => clearTimeout(timer);
  }, [submittedTicket]);

  const handleSubmitSupport = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim() || !email.trim() || !message.trim()) {
      setErrorMsg('Please fill in your name, email address, and message.');
      return;
    }

    setSubmitting(true);
    const ticketId = `SUP-${Math.floor(100000 + Math.random() * 900000)}`;
    const cleanEmail = email.trim();

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('support_requests')
          .insert({
            request_code: ticketId,
            full_name: fullName.trim(),
            email: cleanEmail,
            support_topic: topic,
            batch_order_id: referenceCode.trim() || null,
            message: message.trim(),
          });

        if (error) {
          setErrorMsg(error.message || 'Unable to submit support request. Please try again.');
          return;
        }
      }

      setSubmittedTicket({
        id: ticketId,
        name: fullName.trim(),
        email: cleanEmail,
        topic,
      });
      setMessage('');
      setReferenceCode('');
      await fetchRecentRequests(cleanEmail);
    } catch {
      setErrorMsg('Network error while submitting your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#141619] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* ===================== FULL-WIDTH CENTERED HERO SECTION ===================== */}
      <section className="relative w-full bg-[#0B0C0E] text-white overflow-hidden border-b border-white/10 h-[360px] sm:h-[400px] lg:h-[430px] flex items-center justify-center">
        <div className="absolute inset-0 pointer-events-none">
          <img
            src={HERO_BACKGROUNDS.helpHero}
            alt="No-Tech HVAC Contact Support"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/50" />
        </div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full flex flex-col items-center text-center">
          <div className="max-w-3xl mx-auto space-y-4 flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2"
            >
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold font-serif text-white tracking-tight leading-[1.12] drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
                Contact Support
              </h1>
              <p className="text-lg sm:text-2xl font-bold text-[#E8DEC8] dark:text-[#C2B59B] tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                We&apos;re Here to Help.
              </p>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="text-sm sm:text-base text-white/95 leading-relaxed max-w-2xl mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
            >
              Reach our technical and customer care specialists for modular system inquiries, reservation updates, warranty verification, or contractor support.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="pt-1 flex flex-wrap items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('contact-support-area');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
              >
                <span>Send a Message</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===================== RESTRUCTURED MODERN CONTACT SUPPORT BODY ===================== */}
      <div
        id="contact-support-area"
        className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12 space-y-8"
      >
        {/* Top Support Channel Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/80 dark:border-white/10 p-5 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.12)] flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Email Support
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                support@notechhvac.com
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Typical response within 2–4 business hours.
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/80 dark:border-white/10 p-5 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.12)] flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Phone &amp; Dispatch
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                +1 (800) 555-0194
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#7E8056]" />
                <span>Mon–Sat · 7:00 AM – 7:00 PM CST</span>
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/80 dark:border-white/10 p-5 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.12)] flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                24/7 AI Chatbot
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                Instant Automated Answers
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Click the <span className="font-semibold text-slate-700 dark:text-slate-200">AI Chatbot</span> button in the bottom-right corner anytime.
              </p>
            </div>
          </div>
        </div>

        {/* Main 12-Col Layout: Contact Form (7 Cols) + Popular Topics (5 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left 7 Cols: Modern Contact Support Form */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/80 dark:border-white/10 p-6 sm:p-8 shadow-[0_16px_42px_-22px_rgba(15,23,42,0.14)]"
          >
            {submittedTicket ? (
              <div className="py-8 text-center space-y-5 max-w-md mx-auto">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <span className="inline-block px-3 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
                    Ticket: {submittedTicket.id}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                    Support Request Received
                  </h2>
                  <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Thank you, <span className="font-semibold text-slate-700 dark:text-slate-200">{submittedTicket.name}</span>. Our support team has received your inquiry regarding{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{submittedTicket.topic}</span> and will reply to{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{submittedTicket.email}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmittedTicket(null)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitSupport} className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-[#7E8056] text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                      <Headphones className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                        Send Us a Message
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Submit your inquiry below and a No-Tech HVAC specialist will respond directly.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/account/support-requests"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 dark:border-white/15 bg-slate-50/70 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors flex-shrink-0"
                  >
                    <span>View Requests</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full h-11 px-4 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/50 dark:bg-black/40 text-xs font-medium text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 px-4 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/50 dark:bg-black/40 text-xs font-medium text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Support Topic *
                    </label>
                    <Select value={topic} onValueChange={setTopic}>
                      <SelectTrigger className="w-full h-11 px-4 text-xs rounded-2xl bg-slate-50/50 dark:bg-black/40 border-slate-200 dark:border-white/15">
                        <SelectValue placeholder="Select topic" />
                      </SelectTrigger>
                      <SelectContent>
                        {SUPPORT_TOPICS.map((item) => (
                          <SelectItem key={item} value={item} className="text-xs">
                            {item}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Batch / Order ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      placeholder="e.g. NT-Batch-2026-000483"
                      className="w-full h-11 px-4 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/50 dark:bg-black/40 text-xs font-medium text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    How Can We Help? *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your question, system detail, or support request..."
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/50 dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 transition-all"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-50 text-white text-xs font-semibold shadow-[0_10px_24px_-10px_rgba(126,128,86,0.65)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Sending Message...' : 'Submit Support Request'}</span>
                </button>
              </form>
            )}
          </motion.div>

          {/* Right 5 Cols: Restructured Popular Topics */}
          <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/80 dark:border-white/10 p-6 shadow-[0_16px_42px_-22px_rgba(15,23,42,0.14)] space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  Popular Topics
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Quick links to technical guides &amp; portals
                </p>
              </div>
              <Badge
                variant="outline"
                className="border-[#7E8056]/30 bg-[#7E8056]/10 text-[#5f623e] dark:text-[#C2B59B] text-[10px] font-semibold rounded-full px-2.5 py-0.5"
              >
                5 Guides
              </Badge>
            </div>

            <div className="space-y-3">
              {POPULAR_TOPICS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.route}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Link
                      to={item.route}
                      className="group flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/40 dark:bg-white/[0.02] hover:bg-white dark:hover:bg-white/[0.05] hover:border-[#7E8056]/55 hover:shadow-[0_10px_24px_-16px_rgba(15,23,42,0.14)] hover:-translate-y-0.5 transition-all"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-white dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 text-[#7E8056] dark:text-[#A4A77E] flex items-center justify-center flex-shrink-0 group-hover:bg-[#7E8056] group-hover:text-white group-hover:border-[#7E8056] transition-colors shadow-2xs">
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-[#7E8056] dark:group-hover:text-[#C2B59B] transition-colors">
                          {item.title}
                        </h4>
                        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 group-hover:text-[#7E8056] dark:group-hover:text-[#C2B59B] group-hover:bg-[#7E8056]/10 transition-colors flex-shrink-0">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dynamic Recent Support Requests (when available for current user/email) */}
        {recentRequests.length > 0 && (
          <div className="rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/80 dark:border-white/10 p-6 sm:p-7 shadow-[0_16px_42px_-22px_rgba(15,23,42,0.12)] space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  Your Recent Support Requests
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Live status and responses from our support team
                </p>
              </div>
              <Badge
                variant="outline"
                className="border-[#7E8056]/30 bg-[#7E8056]/10 text-[#5f623e] dark:text-[#C2B59B] text-[10px] font-semibold rounded-full px-2.5 py-0.5"
              >
                {recentRequests.length} {recentRequests.length === 1 ? 'Ticket' : 'Tickets'}
              </Badge>
            </div>

            <div className="space-y-3">
              {recentRequests.map((req) => {
                const statusLower = (req.status || 'open').toLowerCase();
                const isResolved = statusLower === 'resolved' || statusLower === 'closed';
                const repliesList = Array.isArray(req.replies) ? req.replies : [];

                return (
                  <div
                    key={req.id || req.request_code}
                    className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/40 dark:bg-white/[0.02] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-white/10 border border-slate-200/80 dark:border-white/10 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
                          {req.request_code}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {req.support_topic}
                        </span>
                        {req.batch_order_id && (
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            · {req.batch_order_id}
                          </span>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          isResolved
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30'
                            : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30'
                        }`}
                      >
                        {req.status || 'open'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {req.message}
                    </p>

                    {repliesList.length > 0 && (
                      <div className="pt-2 space-y-2 border-t border-slate-200/60 dark:border-white/10">
                        {repliesList.map((rep, rIdx) => (
                          <div
                            key={rIdx}
                            className="p-3 rounded-xl bg-white dark:bg-[#1A1D21] border border-slate-200/70 dark:border-white/10 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mb-1">
                              <span className="font-semibold text-[#5f623e] dark:text-[#C2B59B]">
                                {rep.sender || rep.author || 'Support Team'}
                              </span>
                              {(rep.created_at || rep.timestamp) && (
                                <span>
                                  {new Date(rep.created_at || rep.timestamp).toLocaleString()}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                              {rep.message || rep.text || (typeof rep === 'string' ? rep : '')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
