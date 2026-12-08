import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Headphones,
  RefreshCw,
  Search,
  MessageSquare,
  Clock,
  Check,
  CheckCircle2,
  ArrowRight,
  Tag,
  Send,
  X,
  MessageCircle,
  Filter,
} from 'lucide-react';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '../ui/select';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';

const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Resolved'];

const normalizeStatusStep = (status) => {
  const s = (status || 'open').toLowerCase().replace('_', ' ').trim();
  if (s === 'resolved' || s === 'closed' || s === 'completed') return 3;
  if (s === 'in progress' || s === 'assigned' || s === 'working') return 2;
  return 1;
};

const getStatusStyle = (status) => {
  const step = normalizeStatusStep(status);
  if (step === 3) {
    return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30';
  }
  if (step === 2) {
    return 'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-500/30';
  }
  return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-500/30';
};

const extractValidReplies = (replies) => {
  if (!Array.isArray(replies)) return [];
  return replies.filter((rep) => {
    const text =
      typeof rep === 'string'
        ? rep
        : rep?.message ||
          rep?.text ||
          rep?.reply ||
          rep?.body ||
          rep?.content ||
          rep?.comment ||
          '';
    return Boolean(String(text).trim());
  });
};

export default function AccountSupportRequestsTab({ user }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Live Chat Popup Modal State
  const [activeChatId, setActiveChatId] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const chatEndRef = useRef(null);

  const activeChatTicket = requests.find((r) => r.id === activeChatId) || null;

  const fetchSupportRequests = useCallback(async (isManual = false) => {
    if (!user?.email || !isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    if (isManual) setRefreshing(true);
    try {
      const { data, error } = await supabase
        .from('support_requests')
        .select('id, request_code, full_name, email, support_topic, batch_order_id, message, status, replies, created_at, updated_at')
        .eq('email', user.email)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        setRequests(data);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchSupportRequests(false);
  }, [fetchSupportRequests]);

  // Live Supabase Realtime updates when Admin changes status or adds replies
  useEffect(() => {
    if (!user?.email || !isSupabaseConfigured || !supabase) return;

    const channel = supabase
      .channel(`support-requests-${user.email}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'support_requests',
          filter: `email=eq.${user.email}`,
        },
        () => {
          fetchSupportRequests(false);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.email, fetchSupportRequests]);

  // Lock background page scroll while Live Chat modal is open
  useEffect(() => {
    if (!activeChatTicket) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [Boolean(activeChatTicket)]);

  // Scroll to bottom when opening chat or receiving new messages
  useEffect(() => {
    if (activeChatTicket) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeChatTicket?.id, activeChatTicket?.replies?.length]);

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    const draft = chatInput.trim();
    if (!draft || !activeChatTicket || !isSupabaseConfigured || !supabase) return;

    setSendingMessage(true);
    const existingReplies = Array.isArray(activeChatTicket.replies) ? activeChatTicket.replies : [];
    const newReply = {
      sender: user?.name || user?.email || 'Customer',
      role: 'customer',
      message: draft,
      created_at: new Date().toISOString(),
    };
    const updatedReplies = [...existingReplies, newReply];

    try {
      const { error } = await supabase
        .from('support_requests')
        .update({ replies: updatedReplies })
        .eq('id', activeChatTicket.id);

      if (!error) {
        setRequests((prev) =>
          prev.map((item) =>
            item.id === activeChatTicket.id ? { ...item, replies: updatedReplies } : item
          )
        );
        setChatInput('');
      }
    } finally {
      setSendingMessage(false);
    }
  };

  const countByFilter = (filter) => {
    if (filter === 'All') return requests.length;
    return requests.filter((req) => {
      const step = normalizeStatusStep(req.status);
      if (filter === 'Open') return step === 1;
      if (filter === 'In Progress') return step === 2;
      if (filter === 'Resolved') return step === 3;
      return true;
    }).length;
  };

  const filteredRequests = requests.filter((req) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (req.request_code || '').toLowerCase().includes(q) ||
      (req.support_topic || '').toLowerCase().includes(q) ||
      (req.batch_order_id || '').toLowerCase().includes(q) ||
      (req.message || '').toLowerCase().includes(q);

    const step = normalizeStatusStep(req.status);
    const matchesStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Open' && step === 1) ||
      (statusFilter === 'In Progress' && step === 2) ||
      (statusFilter === 'Resolved' && step === 3);

    return matchesSearch && matchesStatus;
  });

  const openCount = countByFilter('Open');
  const inProgressCount = countByFilter('In Progress');
  const resolvedCount = countByFilter('Resolved');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white tracking-tight">
                Support Requests
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Track ticket progress in real time and open Live Chat with support specialists.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchSupportRequests(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.03] hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/help"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold transition-all shadow-[0_6px_18px_-6px_rgba(126,128,86,0.6)] hover:-translate-y-0.5"
          >
            <span>New Request</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Quick Summary Pills */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 p-3.5 sm:px-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Open</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">{openCount}</p>
        </div>
        <div className="rounded-2xl bg-sky-50/60 dark:bg-sky-500/10 border border-sky-200/60 dark:border-sky-500/20 p-3.5 sm:px-4">
          <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">In Progress</p>
          <p className="text-lg font-bold text-sky-900 dark:text-sky-200 mt-0.5">{inProgressCount}</p>
        </div>
        <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20 p-3.5 sm:px-4">
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Resolved</p>
          <p className="text-lg font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">{resolvedCount}</p>
        </div>
      </div>

      {/* Search & Segmented Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ticket code, topic, batch ID..."
            className="w-full h-10 pl-10 pr-4 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50/60 dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/15 transition-all"
          />
        </div>

        <div className="w-full sm:w-52">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full h-10 px-3.5 text-xs rounded-2xl bg-slate-50/60 dark:bg-black/40 border-slate-200 dark:border-white/15">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-[#7E8056]" />
                <SelectValue placeholder="Filter by status" />
              </div>
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((filter) => (
                <SelectItem key={filter} value={filter} className="text-xs">
                  {filter === 'All' ? 'All Statuses' : filter}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Ticket List */}
      {loading ? (
        <div className="py-14 text-center text-xs text-slate-500 dark:text-slate-400">
          Loading your support requests...
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 dark:border-white/15 bg-slate-50/50 dark:bg-white/[0.02] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-[#7E8056] flex items-center justify-center mx-auto shadow-2xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            {requests.length === 0 ? 'No Support Requests Yet' : 'No Matching Support Requests'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {requests.length === 0
              ? 'When you submit a message on the Contact Support page, you can track its live progress and open Live Chat here.'
              : 'Try clearing your search or switching the status filter.'}
          </p>
          {requests.length === 0 && (
            <Link
              to="/help"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold transition-colors mt-1"
            >
              <span>Contact Support</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const validReplies = extractValidReplies(req.replies);
            const step = normalizeStatusStep(req.status);
            const statusText = (req.status || 'Open').replace('_', ' ');
            const isResolved = step === 3;
            const latestReply = validReplies[validReplies.length - 1];
            const latestReplyText = latestReply
              ? typeof latestReply === 'string'
                ? latestReply
                : latestReply.message ||
                  latestReply.text ||
                  latestReply.reply ||
                  latestReply.body ||
                  latestReply.content ||
                  latestReply.comment ||
                  ''
              : '';

            return (
              <div
                key={req.id || req.request_code}
                className="rounded-3xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#17191D] p-5 sm:p-6 shadow-[0_12px_34px_-20px_rgba(15,23,42,0.12)] space-y-4 transition-all hover:shadow-[0_16px_40px_-20px_rgba(15,23,42,0.16)]"
              >
                {/* Top Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-[11px] font-mono font-bold text-slate-800 dark:text-slate-200">
                      {req.request_code}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white">
                      <Tag className="w-3.5 h-3.5 text-[#7E8056]" />
                      {req.support_topic}
                    </span>
                    {req.batch_order_id && (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                        {req.batch_order_id}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {req.created_at && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="w-3 h-3" />
                        {new Date(req.created_at).toLocaleDateString()}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold capitalize ${getStatusStyle(
                        req.status
                      )}`}
                    >
                      {isResolved ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            step === 2 ? 'bg-sky-500 animate-pulse' : 'bg-amber-500'
                          }`}
                        />
                      )}
                      {statusText}
                    </span>
                  </div>
                </div>

                {/* Compact Flipkart-Style 3-Step Connected Circle-Dot Tracker */}
                <div className="rounded-2xl bg-slate-50/75 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/10 px-4 py-3.5 sm:px-6">
                  <div className="relative">
                    <div className="absolute top-3 left-[16.666%] right-[16.666%] h-0.5 flex">
                      <div
                        className={`w-1/2 h-full rounded-l-full transition-colors ${
                          step >= 2 ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-white/10'
                        }`}
                      />
                      <div
                        className={`w-1/2 h-full rounded-r-full transition-colors ${
                          step >= 3 ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-white/10'
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 relative z-10">
                      <div className="flex flex-col items-center text-center">
                        <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-4 ring-emerald-50 dark:ring-emerald-500/15">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                        </div>
                        <p className="text-[11px] font-bold text-slate-900 dark:text-white mt-1.5">
                          Request Sent
                        </p>
                      </div>

                      <div className="flex flex-col items-center text-center">
                        {step >= 3 ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-4 ring-emerald-50 dark:ring-emerald-500/15">
                            <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                          </div>
                        ) : step === 2 ? (
                          <div className="w-6 h-6 rounded-full bg-white dark:bg-[#17191D] border-2 border-emerald-500 ring-4 ring-emerald-50 dark:ring-emerald-500/15 flex items-center justify-center">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-white dark:bg-[#17191D] border-2 border-slate-200 dark:border-white/20 flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-white/25" />
                          </div>
                        )}
                        <p
                          className={`text-[11px] mt-1.5 ${
                            step >= 2
                              ? 'font-bold text-slate-900 dark:text-white'
                              : 'font-medium text-slate-400'
                          }`}
                        >
                          Under Review
                        </p>
                      </div>

                      <div className="flex flex-col items-center text-center">
                        {step >= 3 ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-4 ring-emerald-50 dark:ring-emerald-500/15">
                            <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-white dark:bg-[#17191D] border-2 border-slate-200 dark:border-white/20 flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-white/25" />
                          </div>
                        )}
                        <p
                          className={`text-[11px] mt-1.5 ${
                            step >= 3
                              ? 'font-bold text-emerald-700 dark:text-emerald-300'
                              : 'font-medium text-slate-400'
                          }`}
                        >
                          Resolved
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Clean Summary & Live Chat Action Footer */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="text-xs text-slate-700 dark:text-slate-200 line-clamp-2 leading-relaxed">
                      {req.message}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {validReplies.length > 0
                        ? `Latest reply: "${latestReplyText}"`
                        : 'Awaiting response from support team.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveChatId(req.id);
                      setChatInput('');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold shadow-[0_8px_20px_-8px_rgba(126,128,86,0.65)] hover:-translate-y-0.5 transition-all cursor-pointer flex-shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Live Chat</span>
                    {validReplies.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold leading-none">
                        {validReplies.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ===================== LIVE CHAT POPUP MODAL ===================== */}
      {activeChatTicket &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setActiveChatId(null)}
          >
          <div
            className="w-full max-w-lg h-[min(560px,82vh)] rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 bg-slate-50/90 dark:bg-[#1E2025] border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#7E8056] text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                      {activeChatTicket.request_code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold capitalize ${getStatusStyle(
                        activeChatTicket.status
                      )}`}
                    >
                      {(activeChatTicket.status || 'Open').replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {activeChatTicket.support_topic}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveChatId(null)}
                className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close Live Chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Messages Stream */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-3.5 bg-[#F8FAFC] dark:bg-[#121316]">
              {/* Initial Inquiry Bubble (Customer - Right) */}
              <div className="flex flex-col items-end">
                <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#7E8056] text-white px-4 py-3 text-xs leading-relaxed shadow-xs">
                  <p className="text-[10px] font-semibold text-white/80 mb-1">
                    {activeChatTicket.full_name || 'You'} · Initial Inquiry
                  </p>
                  <p>{activeChatTicket.message}</p>
                </div>
                {activeChatTicket.created_at && (
                  <span className="text-[10px] text-slate-400 mt-1 px-1">
                    {new Date(activeChatTicket.created_at).toLocaleString()}
                  </span>
                )}
              </div>

              {/* Conversation Replies */}
              {extractValidReplies(activeChatTicket.replies).map((rep, idx) => {
                const senderName =
                  rep?.sender ||
                  rep?.sender_name ||
                  rep?.author ||
                  rep?.author_name ||
                  'No-Tech Support Team';
                const isCustomer =
                  rep?.role === 'customer' ||
                  senderName.toLowerCase() === (user?.name || '').toLowerCase() ||
                  senderName.toLowerCase() === (user?.email || '').toLowerCase();
                const replyText =
                  typeof rep === 'string'
                    ? rep
                    : rep?.message ||
                      rep?.text ||
                      rep?.reply ||
                      rep?.body ||
                      rep?.content ||
                      rep?.comment ||
                      '';
                const replyDate = rep?.created_at || rep?.timestamp;

                return (
                  <div
                    key={idx}
                    className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-xs ${
                        isCustomer
                          ? 'rounded-br-sm bg-[#7E8056] text-white'
                          : 'rounded-bl-sm bg-white dark:bg-[#1E2025] text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-white/10'
                      }`}
                    >
                      <p
                        className={`text-[10px] font-bold mb-1 ${
                          isCustomer ? 'text-white/80' : 'text-[#5f623e] dark:text-[#C2B59B]'
                        }`}
                      >
                        {senderName}
                      </p>
                      <p>{replyText}</p>
                    </div>
                    {replyDate && (
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {new Date(replyDate).toLocaleString()}
                      </span>
                    )}
                  </div>
                );
              })}

              {extractValidReplies(activeChatTicket.replies).length === 0 && (
                <div className="text-center py-4">
                  <span className="inline-block px-3 py-1 rounded-full bg-white dark:bg-white/5 border border-slate-200/70 dark:border-white/10 text-[11px] text-slate-400">
                    Connected to Live Support · Waiting for team reply
                  </span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Modal Input Footer */}
            {normalizeStatusStep(activeChatTicket.status) === 3 ? (
              <div className="px-5 py-3.5 bg-emerald-50/70 dark:bg-emerald-500/10 border-t border-emerald-200/70 dark:border-emerald-500/20 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
                This ticket is marked as Resolved. Submit a New Request if you need further assistance.
              </div>
            ) : (
              <form
                onSubmit={handleSendChatMessage}
                className="p-3.5 bg-white dark:bg-[#16181C] border-t border-slate-200/80 dark:border-white/10 flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a live chat message..."
                  className="flex-1 h-10 px-4 rounded-full border border-slate-200 dark:border-white/15 bg-slate-50/70 dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:bg-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/15 transition-all"
                />
                <button
                  type="submit"
                  disabled={sendingMessage || !chatInput.trim()}
                  className="h-10 px-4 rounded-full bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingMessage ? 'Sending...' : 'Send'}</span>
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
