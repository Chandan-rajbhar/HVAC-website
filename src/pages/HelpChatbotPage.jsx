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
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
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

const DEFAULT_POPULAR_TOPICS = [
  {
    title: 'System Installation',
    route: '/help/guide/system-installation',
    icon: Layers,
    summary: '4-bay modular chassis with zero brazing and quick-latch serviceability.',
    points: [
      '2×6 wood or steel level platform with 24" clear front access.',
      '208/230V Single-Phase (2.0–3.0T) or 1-Ph/3-Ph (3.5–5.0T), max 80 ft line-set.',
      '4 hot-swappable bays: Blower, Heating, Evaporator Coil, and MERV-13 Filtration.',
    ],
  },
  {
    title: 'Reservation Help',
    route: '/help/guide/reservation-help',
    icon: Calendar,
    summary: 'Lock your production batch slot with a refundable $200 deposit.',
    points: [
      '$200 refundable reservation fee secures your queue position & batch code.',
      'Track production progress & estimated delivery dates in My Reservations.',
      'Pay remaining balance & schedule a 3-hour installation window once ready.',
    ],
  },
  {
    title: 'Contractor Onboarding',
    route: '/help/guide/contractor-onboarding',
    icon: Wrench,
    summary: 'Become a certified No-Tech HVAC installation & maintenance partner.',
    points: [
      'Submit EPA Section 608 license & Certificate of Insurance (COI).',
      'Pass the 10-question modular protocol & RFID certification quiz.',
      'Get matched automatically to regional installations & bay swaps.',
    ],
  },
  {
    title: 'Troubleshooting & RFID',
    route: '/help/guide/troubleshooting-rfid',
    icon: ShieldCheck,
    summary: 'Rapid diagnostics and compartment verification via onboard RFID.',
    points: [
      'Run a 4-bay continuity & Delta-T airflow test to isolate any fault.',
      'Each compartment carries a unique RFID tag for warranty & swap tracking.',
      'Technicians scan replacement bays on-site to reset the swap cycle.',
    ],
  },
  {
    title: 'Product Information',
    route: '/help/guide/product-information',
    icon: BookOpen,
    summary: 'Modular tonnage tiers and flexible airflow configurations.',
    points: [
      'Available in 2.0 to 5.0 Ton capacities for residential & light commercial.',
      'Supports Upflow, Downflow, and Horizontal crawlspace configurations.',
      'Tool-free bay swaps keep downtime under 30 minutes.',
    ],
  },
];

export default function HelpChatbotPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState('System Selection & Tonnage');
  const [referenceCode, setReferenceCode] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [openTopicIdx, setOpenTopicIdx] = useState(0);
  const [popularTopics, setPopularTopics] = useState(DEFAULT_POPULAR_TOPICS);

  const normalizePoints = (pts) => {
    if (Array.isArray(pts)) return pts.filter((p) => Boolean(String(p || '').trim()));
    if (typeof pts === 'string') {
      try {
        const parsed = JSON.parse(pts);
        if (Array.isArray(parsed)) return parsed.filter((p) => Boolean(String(p || '').trim()));
      } catch {
        return pts
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    }
    return [];
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const loadPopularTopics = async () => {
      try {
        const { data, error } = await supabase
          .from('popular_topics')
          .select('id, title, summary, points, status, sort_order')
          .eq('status', 'Published')
          .order('sort_order', { ascending: true });

        if (!error && Array.isArray(data)) {
          setPopularTopics(
            data.map((row) => ({
              id: row.id,
              title: row.title || '',
              summary: row.summary || '',
              points: normalizePoints(row.points),
            }))
          );
        }
      } catch {
        // fallback to DEFAULT_POPULAR_TOPICS on error
      }
    };

    loadPopularTopics();

    const channel = supabase
      .channel('popular-topics-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'popular_topics' },
        () => {
          loadPopularTopics();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (user?.name && !fullName) setFullName(user.name);
    if (user?.email && !email) setEmail(user.email);
  }, [user, fullName, email]);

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
      showToast('Support request sent', 'success');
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
                <div className="flex items-start gap-3.5 pb-4 border-b border-slate-100 dark:border-white/10">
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

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-50 text-white text-xs font-semibold shadow-[0_10px_24px_-10px_rgba(126,128,86,0.65)] hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Sending Message...' : 'Submit Support Request'}</span>
                  </button>
                  <Link
                    to="/account/support-requests"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold shadow-[0_10px_24px_-10px_rgba(126,128,86,0.65)] hover:-translate-y-0.5 transition-all"
                  >
                    <span>View Requests</span>
                  </Link>
                </div>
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
                {popularTopics.length} {popularTopics.length === 1 ? 'Guide' : 'Guides'}
              </Badge>
            </div>

            <div className="space-y-3">
              {popularTopics.map((item, idx) => {
                const isExpanded = openTopicIdx === idx;
                const pointsList = Array.isArray(item.points) ? item.points : [];
                return (
                  <div
                    key={item.id || item.title || idx}
                    className={`rounded-2xl border overflow-hidden transition-all duration-200 ${
                      isExpanded
                        ? 'border-[#7E8056] shadow-[0_8px_24px_-16px_rgba(126,128,86,0.35)] bg-white dark:bg-[#16181C]'
                        : 'border-slate-200/85 dark:border-white/10 bg-white dark:bg-white/[0.02] hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenTopicIdx(isExpanded ? -1 : idx)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer ${
                        isExpanded
                          ? 'bg-[#7E8056]/[0.08] dark:bg-[#A4A77E]/10'
                          : 'bg-white dark:bg-transparent hover:bg-slate-50/70 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`text-xs sm:text-[13px] font-bold tracking-tight ${
                          isExpanded
                            ? 'text-[#5f623e] dark:text-[#C2B59B]'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                          isExpanded
                            ? 'bg-[#7E8056]/15 text-[#5f623e] dark:text-[#C2B59B]'
                            : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="px-4 py-3.5 border-t border-slate-100 dark:border-white/10 bg-white dark:bg-[#16181C] space-y-2.5">
                        {item.summary && (
                          <p className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
                            {item.summary}
                          </p>
                        )}
                        {pointsList.length > 0 && (
                          <ul className="space-y-1.5">
                            {pointsList.map((pt, pIdx) => (
                              <li
                                key={pIdx}
                                className="flex items-start gap-2 text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#7E8056] flex-shrink-0 mt-0.5" />
                                <span>{pt}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
