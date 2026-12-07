import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Fan,
  Flame,
  MapPin,
  ShieldCheck,
  Snowflake,
  Sparkles,
  UserCheck,
  Wind,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { COMPARTMENTS, TIME_SLOTS } from '../data/mockData';
import {
  DEFAULT_PRICING_OPTIONS,
  fetchPricingOptions,
} from '../lib/pricingOptionsService';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

const BAY_META = [
  {
    id: 1,
    code: 'Bay 01',
    title: 'Blower Compartment',
    subtitle: 'Variable EC Motor · Airflow & Distribution',
    cycle: '36 Months / 25,000 hrs',
    rfidDefault: 'RFID-NT-9021-BLW',
    defaultPrice: 1250,
    icon: Fan,
  },
  {
    id: 2,
    code: 'Bay 02',
    title: 'Heating Compartment',
    subtitle: 'Dual-Stage Thermal Heating & Safety Interlock',
    cycle: '48 Months / Annual Check',
    rfidDefault: 'RFID-NT-7431-HTG',
    defaultPrice: 1400,
    icon: Flame,
  },
  {
    id: 3,
    code: 'Bay 03',
    title: 'Evaporator Coil Compartment',
    subtitle: 'Microchannel Heat Exchange & Quick-Latch TXV',
    cycle: '60 Months / Anti-Corrosion',
    rfidDefault: 'RFID-NT-8812-EVAP',
    defaultPrice: 1650,
    icon: Snowflake,
  },
  {
    id: 4,
    code: 'Bay 04',
    title: 'Filtration Compartment',
    subtitle: 'Slide-Out MERV-13 / HEPA Diagnostics',
    cycle: '6–12 Months / MERV-13',
    rfidDefault: 'RFID-NT-6110-FLT',
    defaultPrice: 650,
    icon: Wind,
  },
];

const formatIsoDate = (dateObj) => {
  if (!dateObj) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function BookMaintenancePage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const initialSystem = location.state?.system || null;
  const initialUnitNumber = location.state?.unitNumber || null;

  const [system, setSystem] = useState(initialSystem);
  const [loading, setLoading] = useState(!initialSystem);
  const [swappableModules, setSwappableModules] = useState(
    DEFAULT_PRICING_OPTIONS.swappable_modules
  );

  // Booking Form State
  const [serviceType, setServiceType] = useState('inspection'); // 'inspection' | 'swap'
  const [selectedBays, setSelectedBays] = useState([4]); // default Filtration in swap mode
  const todayStr = useMemo(() => formatIsoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return formatIsoDate(d);
  });
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const opts = await fetchPricingOptions();
        if (active && Array.isArray(opts?.swappable_modules)) {
          setSwappableModules(opts.swappable_modules);
        }
      } catch {
        // use defaults
      }

      if (!initialSystem && isSupabaseConfigured && supabase && id) {
        try {
          const { data } = await supabase
            .from('reservations')
            .select('*')
            .eq('id', id)
            .maybeSingle();
          if (active && data) setSystem(data);
        } catch {
          // ignore
        }
      }
      if (active) setLoading(false);
    };
    loadData();
    return () => {
      active = false;
    };
  }, [id, initialSystem]);

  const bayPriceMap = useMemo(() => {
    const map = {};
    for (const bay of BAY_META) {
      const mod = swappableModules.find((m) => Number(m.id) === bay.id);
      map[bay.id] = Number(mod?.price) || bay.defaultPrice;
    }
    return map;
  }, [swappableModules]);

  const toggleBay = (bayId) => {
    setSelectedBays((prev) =>
      prev.includes(bayId) ? prev.filter((b) => b !== bayId) : [...prev, bayId]
    );
  };

  const estimatedFee = useMemo(() => {
    if (serviceType === 'inspection') return 149;
    return selectedBays.reduce((sum, bId) => sum + (bayPriceMap[bId] || 0), 0);
  }, [serviceType, selectedBays, bayPriceMap]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (serviceType === 'swap' && selectedBays.length === 0) {
      setErrorMsg('Please select at least one modular compartment to swap.');
      return;
    }
    if (!selectedDate || !selectedSlot) {
      setErrorMsg('Please select a preferred date and 3-hour arrival window.');
      return;
    }

    setSubmitting(true);
    try {
      await new Promise((r) => setTimeout(r, 450));
      const bookingRef = `MNT-${Math.floor(100000 + Math.random() * 900000)}`;
      const dateStr = selectedDate;
      const bayNames =
        serviceType === 'inspection'
          ? ['All 4 Bays (Full Inspection)']
          : BAY_META.filter((b) => selectedBays.includes(b.id)).map((b) => `${b.code}: ${b.title}`);

      const record = {
        id: bookingRef,
        systemId: system?.id || id,
        unitNumber: initialUnitNumber || null,
        batchCode: system?.batch_code || 'Assigned',
        serviceType:
          serviceType === 'inspection'
            ? 'Preventive Maintenance & Inspection'
            : 'Modular Compartment Swap',
        bays: bayNames,
        date: dateStr,
        slot: selectedSlot,
        notes: notes.trim(),
        estimatedFee,
        smsAlerts,
        emailAlerts,
        status: 'Scheduled · Technician Pending Assignment',
        createdAt: new Date().toISOString(),
      };

      const storageKey = `notech_maintenance_bookings_${user?.id || user?.email || 'guest'}`;
      try {
        const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
        const next = [record, ...(Array.isArray(existing) ? existing : [])];
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }

      setConfirmedBooking(record);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-white dark:bg-[#121315] py-12">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500">
            Loading system maintenance options...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#121315] text-slate-900 dark:text-slate-100 py-7 sm:py-10 transition-colors duration-200">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 p-5 sm:p-7 shadow-[0_14px_40px_-18px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] space-y-6">
          {/* Top Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/account?tab=system"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-[#1C1E22] border border-slate-200 dark:border-white/10 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400 transition-colors shadow-2xs"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Back to My System</span>
              </Link>
              {system && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {initialUnitNumber && (
                    <span className="px-2 py-0.5 rounded-md bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] font-mono font-bold text-[11px]">
                      Unit #{initialUnitNumber}
                    </span>
                  )}
                  {system.batch_code && (
                    <span className="font-mono text-[11px]">
                      Batch: {system.batch_code}
                    </span>
                  )}
                </div>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Warranty Active
            </span>
          </div>

          {confirmedBooking ? (
            /* Executive Full-Width Confirmation View */
            <div className="space-y-6">
              {/* Top Confirmation Banner */}
              <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        Maintenance Appointment Scheduled
                      </h1>
                      <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-black/40 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {confirmedBooking.id}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 mt-1">
                      Your service request is confirmed. A No-Tech Certified Technician in your service region will be automatically assigned for your arrival window.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-black/30 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 self-start sm:self-center flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Confirmed
                </span>
              </div>

              {/* 3-Step Service Pipeline */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-xl bg-white dark:bg-white/[0.02] border border-emerald-200/80 dark:border-emerald-500/30 flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">1. Request Logged</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Window &amp; bays recorded</p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-white/[0.02] border border-[#7E8056]/40 flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#7E8056]/15 text-[#7E8056] dark:text-[#C2B59B] text-xs font-bold flex items-center justify-center flex-shrink-0">
                    2
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">2. Technician Dispatch</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Auto-assigning certified tech</p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/10 flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    3
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">3. Service &amp; RFID Scan</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">On-site QC &amp; cycle reset</p>
                  </div>
                </div>
              </div>

              {/* 2-Col Detailed Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.02] p-5 space-y-4">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-white/10">
                    Service &amp; Unit Details
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Installed System</span>
                      <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">
                        {system ? `${system.tonnage} · ${system.configuration}` : 'No-Tech Modular HVAC'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Service Type</span>
                      <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">
                        {confirmedBooking.serviceType}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[11px] text-slate-400 block">Selected Compartment(s)</span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {confirmedBooking.bays.join(' · ')}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[11px] text-slate-400 block">Service Address</span>
                      <span className="font-semibold text-slate-900 dark:text-white mt-0.5 block">
                        {system?.address || 'Service address on file'}
                        {system?.region ? ` (${system.region})` : ''}
                      </span>
                    </div>
                    {confirmedBooking.notes && (
                      <div className="sm:col-span-2">
                        <span className="text-[11px] text-slate-400 block">Notes Provided</span>
                        <span className="text-slate-700 dark:text-slate-300 mt-0.5 block">
                          {confirmedBooking.notes}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-5 space-y-4">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white pb-2.5 border-b border-slate-200/70 dark:border-white/10">
                    Appointment Summary
                  </h2>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Scheduled Date</span>
                      <span className="font-bold text-slate-900 dark:text-white">{confirmedBooking.date}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Arrival Window</span>
                      <span className="font-bold text-slate-900 dark:text-white">{confirmedBooking.slot}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">RFID Verification</span>
                      <span className="font-semibold text-[#7E8056] dark:text-[#C2B59B]">Pending Technician Scan</span>
                    </div>
                    <div className="flex justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10 text-sm">
                      <span className="font-bold text-slate-900 dark:text-white">Estimated Service Total</span>
                      <span className="font-bold text-slate-900 dark:text-white">${confirmedBooking.estimatedFee.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2">
                    <Link
                      to={`/my-system/${id}`}
                      state={{ system, unitNumber: initialUnitNumber }}
                      className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold transition-colors"
                    >
                      View System Details
                    </Link>
                    <Link
                      to="/account?tab=system"
                      className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 hover:bg-slate-50 text-slate-800 dark:text-white text-xs font-semibold transition-colors"
                    >
                      Back to My System
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Main 2-Col Booking Flow */
            <form onSubmit={handleConfirmBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Left 8 Cols: Steps 1-3 */}
              <div className="lg:col-span-8 space-y-6">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    Book Maintenance &amp; Bay Swap
                  </h1>
                  <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1">
                    Schedule a preventive inspection or hot-swappable compartment replacement for your installed system.
                  </p>
                </div>

                {/* Step 1: Service Type */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] text-[11px] font-mono font-bold flex items-center justify-center">
                      01
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Choose Service Type
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <button
                      type="button"
                      onClick={() => setServiceType('inspection')}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        serviceType === 'inspection'
                          ? 'border-[#7E8056] bg-[#7E8056]/[0.05] dark:bg-[#A4A77E]/10 shadow-xs'
                          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                          <Sparkles className="w-4 h-4 text-[#7E8056]" />
                          Preventive Maintenance &amp; Inspection
                        </span>
                        <span className="text-xs font-bold text-[#7E8056]">$149</span>
                      </div>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Full 4-bay continuity check, Delta-T airflow calibration, and MERV-13 filter check.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setServiceType('swap')}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        serviceType === 'swap'
                          ? 'border-[#7E8056] bg-[#7E8056]/[0.05] dark:bg-[#A4A77E]/10 shadow-xs'
                          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                          <Wrench className="w-4 h-4 text-[#7E8056]" />
                          Modular Compartment Swap
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">Per Bay</span>
                      </div>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Replace 1 or more compartments with RFID verification and reset the swap cycle.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Step 2: Select Compartments */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] text-[11px] font-mono font-bold flex items-center justify-center">
                        02
                      </span>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        {serviceType === 'inspection'
                          ? 'Included Compartments (All 4 Bays Inspected)'
                          : 'Select Compartment(s) to Swap'}
                      </h2>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {BAY_META.map((bay) => {
                      const Icon = bay.icon;
                      const mockComp = COMPARTMENTS.find((c) => c.id === bay.id);
                      const isSelected =
                        serviceType === 'inspection' || selectedBays.includes(bay.id);

                      return (
                        <button
                          key={bay.id}
                          type="button"
                          disabled={serviceType === 'inspection'}
                          onClick={() => toggleBay(bay.id)}
                          className={`p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-3 ${
                            serviceType === 'inspection' ? 'cursor-default' : 'cursor-pointer'
                          } ${
                            isSelected
                              ? 'border-[#7E8056] bg-[#7E8056]/[0.04] dark:bg-[#A4A77E]/10'
                              : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.02] hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/10 text-[#7E8056] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0 mt-0.5">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10.5px] font-mono font-bold text-[#7E8056]">
                                  {bay.code}
                                </span>
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {bay.title}
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {mockComp?.rfidTag || bay.rfidDefault} · {bay.cycle}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 flex-shrink-0">
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                                isSelected
                                  ? 'bg-[#7E8056] border-[#7E8056] text-white'
                                  : 'border-slate-300 dark:border-white/20 bg-white dark:bg-black/20'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" strokeWidth={3} />}
                            </span>
                            {serviceType === 'swap' && (
                              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                ${(bayPriceMap[bay.id] || bay.defaultPrice).toLocaleString()}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 3: Date, 3-Hour Window & Notes */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] text-[11px] font-mono font-bold flex items-center justify-center">
                      03
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Preferred Date &amp; 3-Hour Arrival Window
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        Preferred Date *
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          required
                          min={todayStr}
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-black/40 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                        3-Hour Arrival Window *
                      </label>
                      <Select value={selectedSlot} onValueChange={setSelectedSlot}>
                        <SelectTrigger className="w-full h-10 text-xs rounded-xl bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                          <SelectValue placeholder="Select arrival window" />
                        </SelectTrigger>
                        <SelectContent>
                          {TIME_SLOTS.map((slot) => (
                            <SelectItem key={slot} value={slot} className="text-xs">
                              {slot}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                      Service Notes / Symptoms (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Describe any airflow noise, filter alerts, or access instructions..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056]"
                    />
                  </div>

                  {/* Platform Contractor Assignment Notice (Per Revised PDF) */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 flex items-start gap-3">
                    <UserCheck className="w-4 h-4 text-[#7E8056] flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        Platform-Assigned Certified Technician
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                        A No-Tech HVAC certified technician in your region will be automatically assigned based on qualifications, availability, and location.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 4 Cols: Live Summary Card */}
              <div className="lg:col-span-4">
                <div className="rounded-2xl bg-slate-50/80 dark:bg-white/[0.02] border border-slate-200/90 dark:border-white/10 p-5 space-y-4">
                  <div className="pb-3 border-b border-slate-200/80 dark:border-white/10">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
                      Service Summary
                    </span>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
                      <Cpu className="w-4 h-4 text-[#7E8056]" />
                      {system ? `${system.tonnage} · ${system.configuration}` : 'Installed Modular Unit'}
                    </p>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-[#7E8056] flex-shrink-0 mt-0.5" />
                      <span>{system?.address || 'Service address on file'}</span>
                    </div>
                    <div className="flex justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
                      <span className="text-slate-500">Service Type</span>
                      <span className="font-semibold text-slate-900 dark:text-white text-right">
                        {serviceType === 'inspection' ? 'Inspection' : 'Compartment Swap'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Selected Bays</span>
                      <span className="font-semibold text-slate-900 dark:text-white text-right">
                        {serviceType === 'inspection'
                          ? 'All 4 Bays'
                          : selectedBays.length > 0
                            ? selectedBays.map((b) => `Bay 0${b}`).join(', ')
                            : 'None'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Date &amp; Window</span>
                      <span className="font-semibold text-slate-900 dark:text-white text-right">
                        {selectedDate} · {selectedSlot}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10 text-sm">
                      <span className="font-bold text-slate-900 dark:text-white">Estimated Total</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        ${estimatedFee.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={smsAlerts}
                        onChange={(e) => setSmsAlerts(e.target.checked)}
                        className="accent-[#7E8056] rounded"
                      />
                      <span>Send SMS technician arrival alerts</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={emailAlerts}
                        onChange={(e) => setEmailAlerts(e.target.checked)}
                        className="accent-[#7E8056] rounded"
                      />
                      <span>Send email confirmation &amp; receipt</span>
                    </label>
                  </div>

                  {errorMsg && (
                    <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                  >
                    {submitting ? 'Scheduling...' : 'Confirm Maintenance Booking'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
