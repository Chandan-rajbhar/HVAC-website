import React, { useState, useEffect } from 'react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Calendar,
  CreditCard,
  Download,
  Fan,
  Flame,
  Headphones,
  Layers,
  Lock,
  MapPin,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  UserCheck,
  Wind,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { TIME_SLOTS } from '../data/mockData';
import { Button } from '../components/ui/button';

function getProgressPercent(res) {
  if (!res) return 0;
  if (typeof res.production_progress === 'number') return res.production_progress;
  const status = (res.status || '').toLowerCase();
  const stage = (res.production_stage || '').toLowerCase();
  if (status === 'completed' || stage.includes('installed')) return 100;
  if (status === 'scheduled' || stage === 'ready') return 90;
  if (stage.includes('quality')) return 70;
  if (stage.includes('assembly') || status === 'in production') return 35;
  return 0;
}

function formatFulfillmentDate(value) {
  if (!value) return 'Awaiting Build Slot';
  const raw = String(value).trim();
  if (!raw || raw.toLowerCase() === 'pending admin assignment') {
    return 'Awaiting Build Slot';
  }
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  const slashMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, m, d, y] = slashMatch;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  return raw;
}

const MODULES = [
  { id: 1, title: 'Blower Compartment', desc: 'Airflow & Distribution', icon: Fan },
  { id: 2, title: 'Heating Compartment', desc: 'Thermal Heating', icon: Flame },
  { id: 3, title: 'Evaporator Coil Compartment', desc: 'Heat Exchange', icon: Snowflake },
  { id: 4, title: 'Filtration Compartment', desc: 'Air Filtration & Diagnostics', icon: Wind },
];

export default function ReservationDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [reservation, setReservation] = useState(location.state?.reservation || null);
  const [assignedContractor, setAssignedContractor] = useState(
    location.state?.assignedContractor || ''
  );
  const [loading, setLoading] = useState(!location.state?.reservation);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Scheduling / Rescheduling form state
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [schedDate, setSchedDate] = useState('2026-12-20');
  const [schedSlot, setSchedSlot] = useState(TIME_SLOTS[0]);

  useEffect(() => {
    let active = true;
    const fetchReservation = async () => {
      if (!isSupabaseConfigured || !supabase || !id) {
        setLoading(false);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('reservations')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (!error && data && active) {
          setReservation(data);
          if (data.scheduled_date) setSchedDate(data.scheduled_date);
          if (data.installation_time_slot) setSchedSlot(data.installation_time_slot);
        }

        if (user?.id) {
          const { data: custRow } = await supabase
            .from('customers')
            .select('assigned_contractor_name')
            .eq('user_id', user.id)
            .maybeSingle();
          if (active && custRow?.assigned_contractor_name) {
            setAssignedContractor(custRow.assigned_contractor_name);
          }
        }
      } catch {
        // non-fatal
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchReservation();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchReservation();
      }
    };

    window.addEventListener('focus', fetchReservation);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    let channel = null;
    if (isSupabaseConfigured && supabase && id) {
      channel = supabase
        .channel(`reservation-detail-${id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'reservations',
            filter: `id=eq.${id}`,
          },
          (payload) => {
            if (active && payload?.new) {
              setReservation((prev) => ({ ...(prev || {}), ...payload.new }));
              if (payload.new.scheduled_date) setSchedDate(payload.new.scheduled_date);
              if (payload.new.installation_time_slot) setSchedSlot(payload.new.installation_time_slot);
            }
          }
        )
        .subscribe();
    }

    return () => {
      active = false;
      window.removeEventListener('focus', fetchReservation);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [id, user?.id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading reservation details...
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
          Reservation Not Found
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          We couldn&apos;t locate this reservation record.
        </p>
        <Button asChild size="sm" className="bg-[#7E8056] hover:bg-[#6e7049] text-white rounded-xl">
          <Link to="/account">Back to My Reservations</Link>
        </Button>
      </div>
    );
  }

  const status = reservation.status || 'Queued';
  const stage = reservation.production_stage || 'Reservation';
  const progress = getProgressPercent(reservation);
  const totalAmount = Number(reservation.total_amount || 6750);
  const depositPaid = Number(reservation.deposit_paid || 200);
  const remainingBalance = Math.max(0, totalAmount - depositPaid);
  const isBalancePaid = reservation.fee_status === 'Fully Paid' || status === 'Completed';
  const paidPercent = isBalancePaid
    ? 100
    : Math.max(3, Math.min(100, Math.round((depositPaid / Math.max(1, totalAmount)) * 100)));

  const isQueued = status === 'Queued';
  const isInProductionEarly = status === 'In Production' && progress < 70;
  const isReadyForBalanceAndSchedule =
    (status === 'In Production' && progress >= 70) ||
    (status !== 'Scheduled' && status !== 'Completed' && status !== 'Cancelled' && status !== 'On Hold' && progress >= 70);
  const isScheduled = status === 'Scheduled';
  const isCompleted = status === 'Completed';
  const isOnHold = status === 'On Hold';
  const isCancelled = status === 'Cancelled';

  const handleCancelReservation = async () => {
    setErrorMsg('');
    setFeedbackMsg('');
    setActionLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('reservations')
          .update({ status: 'Cancelled' })
          .eq('id', reservation.id);
        if (error) throw error;
      }
      setReservation((prev) => ({ ...prev, status: 'Cancelled' }));
      setFeedbackMsg('Reservation cancelled. Your $200 refundable deposit will be returned to your original payment method.');
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to cancel reservation.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePayRemainingBalance = async () => {
    setErrorMsg('');
    setFeedbackMsg('');
    setActionLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('reservations')
          .update({ fee_status: 'Fully Paid' })
          .eq('id', reservation.id);
        if (error) throw error;
      }
      setReservation((prev) => ({ ...prev, fee_status: 'Fully Paid' }));
      setShowScheduleForm(true);
      setFeedbackMsg(`Remaining balance of $${remainingBalance.toLocaleString()} confirmed. Please select your installation date and time slot.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to process remaining balance.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');
    setActionLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase
          .from('reservations')
          .update({
            scheduled_date: schedDate,
            installation_time_slot: schedSlot,
            status: 'Scheduled',
            production_stage: 'Ready',
            production_progress: Math.max(progress, 90),
          })
          .eq('id', reservation.id);
        if (error) throw error;
      }
      setReservation((prev) => ({
        ...prev,
        scheduled_date: schedDate,
        installation_time_slot: schedSlot,
        status: 'Scheduled',
        production_stage: 'Ready',
        production_progress: Math.max(progress, 90),
      }));
      setShowScheduleForm(false);
      setFeedbackMsg(`Installation scheduled for ${schedDate} (${schedSlot}).`);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to save installation schedule.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadReceipt = () => {
    const content = [
      'NO-TECH HVAC SYSTEMS — OFFICIAL RESERVATION RECEIPT',
      '====================================================',
      `Reservation ID : ${reservation.id}`,
      `Queue Position : #${reservation.queue_position || '—'}`,
      `Batch Code     : ${reservation.batch_code || 'Pending'}`,
      `Status         : ${status} (${stage})`,
      `System         : ${reservation.tonnage || '3.0 Ton'} · ${reservation.configuration || 'Upflow'}`,
      `Finish         : ${reservation.color_name || 'Primary Steel Gray'}`,
      `Service Address: ${reservation.address || '—'}`,
      `Deposit Paid   : $${depositPaid}`,
      `Total Amount   : $${totalAmount.toLocaleString()}`,
      `Payment Status : ${reservation.fee_status || 'Paid'}`,
      '====================================================',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NoTech-Receipt-Queue-${reservation.queue_position || reservation.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const timelineStages = [
    {
      num: 1,
      title: 'Reservation',
      sub: 'Deposit Recorded',
      done: progress >= 35 && !isCancelled,
      active: isQueued || (progress < 35 && !isCancelled),
    },
    {
      num: 2,
      title: 'Assembly',
      sub: '4-Bay Build & Calibration',
      done: progress >= 70,
      active: progress >= 35 && progress < 70,
    },
    {
      num: 3,
      title: 'Quality Check',
      sub: 'Compliance & RFID',
      done: progress >= 90,
      active: progress >= 70 && progress < 90,
    },
    {
      num: 4,
      title: isCompleted ? 'Installed' : 'Ready',
      sub: isCompleted ? 'Complete' : 'Dispatch Window',
      done: isCompleted,
      active: progress >= 90 && !isCompleted,
    },
  ];

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F7F7F5] dark:bg-[#191B1F] py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1400px] mx-auto space-y-5">

        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-300/90 dark:border-white/15 text-slate-900 dark:text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>My Reservations</span>
            </button>
            <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-200/75 dark:bg-white/10 text-slate-800 dark:text-slate-200 text-xs font-semibold">
              Queue Position #{reservation.queue_position || '—'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {isBalancePaid ? 'Fully Paid' : 'Deposit Paid'}
            </span>
            <span
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-2xs ${
                isCancelled
                  ? 'bg-red-50 dark:bg-red-500/15 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300'
                  : isOnHold
                    ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300'
                    : isCompleted
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-slate-900 border-slate-900 text-white dark:bg-white dark:border-white dark:text-slate-900'
              }`}
            >
              {status}
            </span>
          </div>
        </div>

        {/* Feedback / Error Alerts */}
        {feedbackMsg && (
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400 font-medium">
            <XCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Single Unified Architectural Sheet */}
        <div className="bg-white dark:bg-[#141619] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-[0_12px_36px_-18px_rgba(15,23,42,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">

          {/* LEFT MAIN PANE (8 cols) */}
          <div className="lg:col-span-8 p-6 sm:p-8 space-y-7">

            {/* Unit Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs"
                  style={{ backgroundColor: reservation.color_code || '#6D6E71' }}
                >
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <div className="space-y-1">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
                    No-Tech Modular HVAC · {reservation.tonnage || '3.0 Ton'} {reservation.configuration || 'Upflow'}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Finish:{' '}
                      <strong className="font-medium text-slate-800 dark:text-slate-200">
                        {reservation.color_name || 'Primary Steel Gray'}
                      </strong>
                    </span>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <span>
                      Batch:{' '}
                      <strong className="font-mono font-medium text-slate-800 dark:text-slate-200">
                        {reservation.batch_code || 'Pending Assignment'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  Estimated Fulfillment
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {formatFulfillmentDate(
                    reservation.estimated_fulfillment_date ||
                      reservation.estimated_fulfillment ||
                      reservation.fulfillment_date ||
                      reservation.scheduled_fulfillment_date
                  )}
                </span>
              </div>
            </div>

            {/* Exception Notices */}
            {isOnHold && (
              <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-300">
                <PauseCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Reservation Paused (On Hold)</p>
                  <p className="text-amber-700/90 dark:text-amber-200/80">
                    Your order is temporarily on hold. Contact support to review and resume production.
                  </p>
                </div>
              </div>
            )}

            {isCancelled && (
              <div className="p-3.5 rounded-xl bg-red-50/80 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 flex items-start gap-3 text-xs text-red-700 dark:text-red-300">
                <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Reservation Cancelled • Refund Initiated</p>
                  <p className="text-red-600/90 dark:text-red-200/80">
                    This record is read-only. Your ${depositPaid} refundable deposit is being returned to your original payment method.
                  </p>
                </div>
              </div>
            )}

            {/* Build Progress */}
            {!isCancelled && (
              <div className="pt-6 border-t border-slate-100 dark:border-white/10 space-y-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400 dark:text-slate-500">
                    Build Progress
                  </span>
                  <span className="font-semibold text-[#6E7049] dark:text-[#C2B59B]">
                    Current Stage: {stage}
                  </span>
                </div>

                <div className="relative pt-1">
                  <div className="hidden sm:block absolute top-[22px] left-[12.5%] right-[12.5%] h-px bg-slate-200 dark:bg-white/10">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, progress)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative z-10">
                    {timelineStages.map((s) => (
                      <div key={s.num} className="flex flex-col items-center text-center gap-2">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold ${
                            s.done
                              ? 'bg-emerald-500 text-white'
                              : s.active
                                ? 'bg-white dark:bg-[#141619] text-emerald-600 dark:text-emerald-400 border-2 border-emerald-500'
                                : 'bg-slate-100 dark:bg-white/10 text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {s.done ? <Check className="w-4 h-4" strokeWidth={2.5} /> : s.num}
                        </div>
                        <div>
                          <p
                            className={`text-xs font-semibold ${
                              s.done || s.active
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {s.title}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500">{s.sub}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {(isQueued || isInProductionEarly) && (
                  <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <Lock className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
                    <span>Installation date and time slot selection unlocks automatically after Quality Check.</span>
                  </p>
                )}
              </div>
            )}

            {/* Inline Schedule / Reschedule Form */}
            {showScheduleForm && (isReadyForBalanceAndSchedule || isScheduled) && (
              <form
                onSubmit={handleSaveSchedule}
                className="pt-6 border-t border-slate-100 dark:border-white/10 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {isScheduled ? 'Reschedule Installation Window' : 'Select Installation Date & Time Slot'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowScheduleForm(false)}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block">
                      Installation Date
                    </label>
                    <input
                      type="date"
                      required
                      value={schedDate}
                      min="2026-11-25"
                      max="2027-06-30"
                      onChange={(e) => setSchedDate(e.target.value)}
                      className="w-full h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-black/40 px-3 text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-300 block">
                      3-Hour Arrival Window
                    </label>
                    <select
                      value={schedSlot}
                      onChange={(e) => setSchedSlot(e.target.value)}
                      className="w-full h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-black/40 px-3 text-xs text-slate-900 dark:text-white"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={actionLoading}
                    className="bg-[#7E8056] hover:bg-[#6e7049] text-white rounded-lg h-9 px-5 text-xs"
                  >
                    {actionLoading ? 'Saving...' : 'Confirm Installation Window'}
                  </Button>
                </div>
              </form>
            )}

            {/* Your Four Modules (clean borderless list, zero nested cards) */}
            <div className="pt-6 border-t border-slate-100 dark:border-white/10 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Your Four Modules
                </h2>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {isCompleted ? 'Active & Warrantied' : 'Included in Unit'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                {MODULES.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <div key={mod.id} className="flex items-center gap-3.5 py-1">
                      <div className="w-9 h-9 rounded-lg bg-slate-100/80 dark:bg-white/5 text-slate-600 dark:text-slate-300 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{mod.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{mod.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT SUMMARY RAIL (4 cols, integrated into same sheet) */}
          <div className="lg:col-span-4 bg-slate-50/75 dark:bg-white/[0.02] border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-white/10 p-6 sm:p-8 flex flex-col justify-between gap-7">

            <div className="space-y-6">
              {/* Payment Summary */}
              <div className="space-y-3.5">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                    Remaining Balance
                  </span>
                  <p className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
                    {isBalancePaid ? '$0' : `$${remainingBalance.toLocaleString()}`}
                  </p>
                </div>

                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${paidPercent}%` }}
                  />
                </div>

                <div className="space-y-1.5 text-xs pt-1">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span>Estimated Total</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      ${totalAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Deposit Paid</span>
                    <span className="font-semibold">${depositPaid}</span>
                  </div>
                </div>
              </div>

              {/* Installation Details */}
              <div className="pt-6 border-t border-slate-200/70 dark:border-white/10 space-y-4 text-xs">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Installation Details
                </h2>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      Service Address
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {reservation.address || '—'}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      Installation Window
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {reservation.scheduled_date
                        ? `${reservation.scheduled_date}${reservation.installation_time_slot ? ` (${reservation.installation_time_slot})` : ''}`
                        : progress >= 70
                          ? 'Unlocked — Ready to Schedule'
                          : 'Unlocks After Quality Check'}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <UserCheck className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      Assigned Contractor
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {assignedContractor || 'Platform-Assigned Certified Technician'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Status-Driven Actions */}
            <div className="pt-6 border-t border-slate-200/70 dark:border-white/10 space-y-2.5">
              {isQueued && (
                <>
                  <Button asChild size="sm" className="w-full h-10 rounded-xl text-xs bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 text-slate-900 dark:text-white border border-slate-200 dark:border-white/15 shadow-2xs">
                    <Link to="/help">
                      <Headphones className="w-3.5 h-3.5 mr-1.5" />
                      Contact Support
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={actionLoading}
                    onClick={handleCancelReservation}
                    className="w-full h-10 rounded-xl text-xs bg-white hover:bg-red-50 dark:bg-transparent dark:hover:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/30 shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1.5" />
                    {actionLoading ? 'Cancelling...' : 'Cancel Reservation'}
                  </Button>
                </>
              )}

              {isInProductionEarly && (
                <>
                  <Button asChild size="sm" className="w-full h-10 rounded-xl text-xs bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 text-slate-900 dark:text-white border border-slate-200 dark:border-white/15 shadow-2xs">
                    <Link to="/help">
                      <Headphones className="w-3.5 h-3.5 mr-1.5" />
                      Contact Support
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={actionLoading}
                    onClick={handleCancelReservation}
                    className="w-full h-10 rounded-xl text-xs bg-white hover:bg-red-50 dark:bg-transparent dark:hover:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/30 shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1.5" />
                    {actionLoading ? 'Cancelling...' : 'Cancel Reservation'}
                  </Button>
                </>
              )}

              {isReadyForBalanceAndSchedule && (
                !isBalancePaid ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={actionLoading}
                    onClick={handlePayRemainingBalance}
                    className="w-full h-10 rounded-xl text-xs bg-[#7E8056] hover:bg-[#6e7049] text-white cursor-pointer disabled:opacity-50"
                  >
                    <CreditCard className="w-3.5 h-3.5 mr-1.5" />
                    {actionLoading
                      ? 'Processing Payment...'
                      : `Pay Balance ($${remainingBalance.toLocaleString()}) & Select Date`}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowScheduleForm(true)}
                    className="w-full h-10 rounded-xl text-xs bg-[#7E8056] hover:bg-[#6e7049] text-white cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5 mr-1.5" />
                    Select Installation Date &amp; Time
                  </Button>
                )
              )}

              {isScheduled && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowScheduleForm(true)}
                    className="w-full h-10 rounded-xl text-xs bg-[#7E8056] hover:bg-[#6e7049] text-white cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Reschedule Date / Time
                  </Button>
                  <Button asChild variant="outline" size="sm" className="w-full h-10 rounded-xl text-xs">
                    <Link to="/help">
                      <Headphones className="w-3.5 h-3.5 mr-1.5" />
                      Contact Support
                    </Link>
                  </Button>
                </>
              )}

              {isCompleted && (
                <>
                  <Button asChild size="sm" className="w-full h-10 rounded-xl text-xs bg-[#7E8056] hover:bg-[#6e7049] text-white">
                    <Link to="/reservations">
                      <Wrench className="w-3.5 h-3.5 mr-1.5" />
                      Book Maintenance / Filter Service
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadReceipt}
                    className="w-full h-10 rounded-xl text-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    Download Receipt
                  </Button>
                </>
              )}

              {isOnHold && (
                <Button asChild size="sm" className="w-full h-10 rounded-xl text-xs bg-[#7E8056] hover:bg-[#6e7049] text-white">
                  <Link to="/help">
                    <Headphones className="w-3.5 h-3.5 mr-1.5" />
                    Contact Support to Resume
                  </Link>
                </Button>
              )}

              {isCancelled && (
                <Button asChild size="sm" className="w-full h-10 rounded-xl text-xs bg-[#7E8056] hover:bg-[#6e7049] text-white">
                  <Link to="/buyers">
                    Start New Reservation
                  </Link>
                </Button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
