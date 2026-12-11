import React, { useEffect, useState } from 'react';
import {
  MessageSquarePlus,
  Send,
  CheckCircle2,
  Clock,
  Tag,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';

const QUERY_CATEGORIES = [
  'Reservation',
  'Billing & Deposit',
  'Installation & Scheduling',
  'System & Warranty',
  'Technical Support',
  'General Inquiry',
];

const PRIORITIES = ['Normal', 'High', 'Urgent'];

export default function AccountRaiseQueryTab({ user, reservations = [] }) {
  const { showToast } = useToast();
  const storageKey = `notech_user_queries_${user?.id || user?.email || 'guest'}`;

  const [category, setCategory] = useState('');
  const [relatedBatch, setRelatedBatch] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [queries, setQueries] = useState([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setQueries(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const handleSubmitQuery = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!category) {
      setErrorMsg('Please select a query category.');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setErrorMsg('Please enter both a subject and your query details.');
      return;
    }

    setSubmitting(true);
    const ticketId = `QRY-${Math.floor(100000 + Math.random() * 900000)}`;
    const newQuery = {
      id: ticketId,
      category,
      relatedBatch: relatedBatch || 'None',
      priority,
      subject: subject.trim(),
      message: message.trim(),
      status: 'Submitted',
      createdAt: new Date().toISOString(),
    };

    try {
      if (isSupabaseConfigured && supabase) {
        // Best-effort sync to chatbot_messages if schema matches; never block user if RLS/columns differ
        await supabase.from('chatbot_messages').insert({
          user_id: user?.id || null,
          sender_name: user?.name || user?.email || 'Customer',
          sender_email: user?.email || null,
          message: `[${ticketId}] [${category}] [${priority}] ${subject.trim()}: ${message.trim()}`,
        }).catch(() => {});
      }

      const updated = [newQuery, ...queries];
      setQueries(updated);
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }

      setCategory('');
      setRelatedBatch('');
      setPriority('Normal');
      setSubject('');
      setMessage('');
      setSuccessMsg('');
      showToast('Query submitted', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-100 dark:border-white/10">
        <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
          Raise a Query
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Have a question about your reservation, installation, or modular unit? Submit a support ticket below.
        </p>
      </div>

      {/* Query Submission Form */}
      <form
        onSubmit={handleSubmitQuery}
        className="p-5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
            <MessageSquarePlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              New Support Query
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Our team responds to all customer and partner inquiries within 1 business day.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Category *
            </label>
            <Select value={category || undefined} onValueChange={setCategory}>
              <SelectTrigger className="w-full h-10 text-xs rounded-xl bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                <SelectValue placeholder="Select query category" />
              </SelectTrigger>
              <SelectContent>
                {QUERY_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-xs">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Related Reservation (Optional)
            </label>
            <Select value={relatedBatch || undefined} onValueChange={setRelatedBatch}>
              <SelectTrigger className="w-full h-10 text-xs rounded-xl bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                <SelectValue placeholder="Select reservation (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="General" className="text-xs">
                  General / Not tied to a reservation
                </SelectItem>
                {reservations.map((r) => {
                  const label = `${r.reservation_code || r.id} · ${r.tonnage || ''} (${r.batch_code || 'Pending'})`;
                  return (
                    <SelectItem key={r.id || label} value={label} className="text-xs">
                      {label}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            Priority
          </label>
          <div className="flex flex-wrap gap-2">
            {PRIORITIES.map((p) => {
              const active = priority === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-xs'
                      : 'bg-white dark:bg-black/30 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/15 hover:border-slate-300'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            Subject *
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary of your question or issue"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20"
          />
        </div>

        <div className="space-y-1.5 text-xs">
          <label className="block font-semibold text-slate-700 dark:text-slate-300">
            Description *
          </label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your query in detail so our team can assist you quickly..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 resize-y"
          />
        </div>

        {errorMsg && (
          <p className="text-xs font-semibold text-red-600 dark:text-red-400">
            {errorMsg}
          </p>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Submitting...' : 'Submit Query'}</span>
          </button>
        </div>
      </form>

      {/* Submitted Queries List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            My Submitted Queries ({queries.length})
          </h2>
        </div>

        {queries.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-200 dark:border-white/15 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              You have not submitted any queries yet.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {queries.map((q) => (
              <div
                key={q.id}
                className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-white/[0.02] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
                      {q.id}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] text-[11px] font-semibold">
                      <Tag className="w-3 h-3" />
                      {q.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10.5px] font-semibold">
                      {q.priority}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                    <Clock className="w-3 h-3" />
                    {q.status}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {q.subject}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {q.message}
                </p>
                <p className="text-[10.5px] text-slate-400">
                  Submitted {new Date(q.createdAt).toLocaleString()}
                  {q.relatedBatch && q.relatedBatch !== 'None' && q.relatedBatch !== 'General'
                    ? ` · ${q.relatedBatch}`
                    : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
