import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  Fan,
  Flame,
  MapPin,
  ShieldCheck,
  Snowflake,
  UserCheck,
  Wind,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { COMPARTMENTS } from '../data/mockData';

const BAY_META = [
  {
    id: 1,
    code: 'Bay 01',
    title: 'Blower Compartment',
    subtitle: 'Variable EC Motor · Airflow & Distribution',
    cycle: '36 Months / 25,000 hrs',
    rfidDefault: 'RFID-NT-9021-BLW',
    icon: Fan,
  },
  {
    id: 2,
    code: 'Bay 02',
    title: 'Heating Compartment',
    subtitle: 'Dual-Stage Thermal Heating & Safety Interlock',
    cycle: '48 Months / Annual Check',
    rfidDefault: 'RFID-NT-7431-HTG',
    icon: Flame,
  },
  {
    id: 3,
    code: 'Bay 03',
    title: 'Evaporator Coil Compartment',
    subtitle: 'Microchannel Heat Exchange & Quick-Latch TXV',
    cycle: '60 Months / Anti-Corrosion',
    rfidDefault: 'RFID-NT-8812-EVAP',
    icon: Snowflake,
  },
  {
    id: 4,
    code: 'Bay 04',
    title: 'Filtration Compartment',
    subtitle: 'Slide-Out MERV-13 / HEPA Diagnostics',
    cycle: '6–12 Months / MERV-13',
    rfidDefault: 'RFID-NT-6110-FLT',
    icon: Wind,
  },
];

const LIFECYCLE_STEPS = [
  { label: '1. Reserved', sub: 'Deposit Verified' },
  { label: '2. Assembled', sub: '4-Bay Calibration' },
  { label: '3. Quality Check', sub: 'RFID & Continuity' },
  { label: '4. Installed', sub: 'Warranty Active' },
];

export default function MySystemDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();

  const initialSystem = location.state?.system || null;
  const initialUnitNumber = location.state?.unitNumber || null;
  const initialContractor = location.state?.assignedContractor || '';

  const [system, setSystem] = useState(initialSystem);
  const [qcRecord, setQcRecord] = useState(null);
  const [assignedContractor, setAssignedContractor] = useState(
    initialSystem?.assigned_contractor_name || initialContractor || 'Certified Technician'
  );
  const [loading, setLoading] = useState(!initialSystem);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    const loadSystem = async () => {
      if (!isSupabaseConfigured || !supabase || !id) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data: resRow, error: resErr } = await supabase
          .from('reservations')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (resErr) throw resErr;

        if (active && resRow) {
          setSystem(resRow);
          if (resRow.assigned_contractor_name) {
            setAssignedContractor(resRow.assigned_contractor_name);
          }
        }

        const { data: qcRow } = await supabase
          .from('installations_qc')
          .select('*')
          .eq('reservation_id', id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (active && qcRow) {
          setQcRecord(qcRow);
          if (qcRow.contractor_name) {
            setAssignedContractor(qcRow.contractor_name);
          }
        }

        if (user?.id && !resRow?.assigned_contractor_name && !qcRow?.contractor_name) {
          const { data: custRow } = await supabase
            .from('customers')
            .select('assigned_contractor_name')
            .eq('user_id', user.id)
            .maybeSingle();
          if (active && custRow?.assigned_contractor_name) {
            setAssignedContractor(custRow.assigned_contractor_name);
          }
        }
      } catch (err) {
        if (active && !initialSystem) {
          setErrorMsg(err?.message || 'Unable to load system details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSystem();
    return () => {
      active = false;
    };
  }, [id, user?.id, initialSystem]);

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-white dark:bg-[#121315] py-12">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading installed system details...
          </div>
        </div>
      </div>
    );
  }

  if (!system) {
    return (
      <div className="min-h-[70vh] bg-white dark:bg-[#121315] py-12">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200 dark:border-white/10 p-10 text-center space-y-4">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              Installed System Not Found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {errorMsg || 'We could not find this installed system record.'}
            </p>
            <Link
              to="/account?tab=system"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My System</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const installedDate =
    system.scheduled_date || (system.updated_at ? system.updated_at.slice(0, 10) : 'Completed');
  const totalAmount = Number(system.total_amount || 6500);
  const depositPaid = Number(system.deposit_paid || 200);
  const compat = system.preliminary_compatibility || {};
  const compatAnswers = compat.answers || {};
  const envText = (system.installation_environment || 'standard').toLowerCase();
  const configText = (system.configuration || 'modular').toLowerCase();

  const handleDownloadWarranty = () => {
    const content = [
      '====================================================',
      '       NO-TECH HVAC — SYSTEM & WARRANTY CERTIFICATE  ',
      '====================================================',
      `Unit Reference   : ${initialUnitNumber ? `Unit #${initialUnitNumber}` : system.batch_code || system.id}`,
      `Batch Code       : ${system.batch_code || 'Assigned'}`,
      `System Model     : No-Tech Modular HVAC · ${system.tonnage || ''} (${system.configuration || ''})`,
      `Finish           : ${system.color_name || system.color_code || 'Primary Steel Gray'}`,
      `Installed On     : ${installedDate}`,
      `Install Window   : ${system.scheduled_slot || 'Completed'}`,
      `Installed By     : ${assignedContractor}`,
      `Service Address  : ${system.address || 'On file'}`,
      `Service Region   : ${system.region || 'Regional Hub'}`,
      `Warranty Status  : Active (10-Year Chassis & Modular Bay Coverage)`,
      `Total System     : $${totalAmount.toLocaleString()}`,
      `Deposit Paid     : $${depositPaid.toLocaleString()}`,
      `Payment Status   : Fully Paid`,
      '====================================================',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NoTech-Warranty-${system.batch_code || system.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#121315] text-slate-900 dark:text-slate-100 py-7 sm:py-10 transition-colors duration-200">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 p-5 sm:p-7 shadow-[0_14px_40px_-18px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] space-y-6">
        {/* Top Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/account?tab=system"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C1E22] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400 transition-colors shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My System</span>
            </Link>
            <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">
              · No-Tech Modular
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Installed
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Warranty Active
            </span>
          </div>
        </div>

        {/* Hero System Header */}
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span className="font-bold text-[#7E8056] dark:text-[#C2B59B]">
                Installed Modular Unit
              </span>
              {initialUnitNumber && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Unit #{initialUnitNumber}
                  </span>
                </>
              )}
              {system.batch_code && (
                <>
                  <span>·</span>
                  <span>Batch: {system.batch_code}</span>
                </>
              )}
              {system.queue_position && (
                <>
                  <span>·</span>
                  <span>Queue #{system.queue_position}</span>
                </>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              No-Tech Modular HVAC · {system.tonnage} {system.configuration}
            </h1>

            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              Commissioned on {installedDate}
              {system.region ? ` in the ${system.region} service area` : ''}. Four individually
              RFID-registered modular bays calibrated for {envText} {configText} operation and
              backed by a 10-year active warranty.
            </p>
          </div>

          {/* 4-Column Key Specs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-3.5 border-y border-slate-200/80 dark:border-white/10">
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Finish
              </span>
              <span className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5 inline-flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15 dark:border-white/20 flex-shrink-0"
                  style={{ backgroundColor: system.color_code || '#616E71' }}
                />
                {system.color_name || 'Primary Steel Gray'}
              </span>
            </div>
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Environment
              </span>
              <span className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5 block">
                {system.installation_environment || 'Standard'}
              </span>
            </div>
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Sized By
              </span>
              <span className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5 block">
                {system.information_source || 'Homeowner'}
              </span>
            </div>
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Total Value
              </span>
              <span className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5 block">
                ${totalAmount.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Commissioning & Installation Progress */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              Commissioning &amp; Installation Progress
            </h2>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Installed on <strong className="text-slate-900 dark:text-white">{installedDate}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {LIFECYCLE_STEPS.map((step) => (
              <div
                key={step.label}
                className="p-3.5 rounded-xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 shadow-2xs flex items-center gap-3"
              >
                <div className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {step.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {step.sub}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Installed Modular Compartments (4 Bays) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                Installed Modular Compartments (4 Bays)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Each bay is individually RFID-registered and covered under your active 10-year warranty.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/80 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              All 4 Bays Operational
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#16181C] shadow-2xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-white/[0.04] border-b border-slate-200/80 dark:border-white/10 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Compartment</th>
                  <th className="py-3.5 px-5">RFID Tag</th>
                  <th className="py-3.5 px-5">Swap Cycle</th>
                  <th className="py-3.5 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {BAY_META.map((bay) => {
                  const Icon = bay.icon;
                  const mockComp = COMPARTMENTS.find((c) => c.id === bay.id);
                  return (
                    <tr
                      key={bay.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono font-bold text-[#7E8056] dark:text-[#C2B59B]">
                                {bay.code}
                              </span>
                              <p className="text-[13px] font-bold text-slate-900 dark:text-white">
                                {bay.title}
                              </p>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {bay.subtitle}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {mockComp?.rfidTag || bay.rfidDefault}
                      </td>
                      <td className="py-3.5 px-5 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {bay.cycle}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
                          Active
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Site Specifications & Commissioning QC */}
        <section className="space-y-4 pt-2 border-t border-slate-200/80 dark:border-white/10">
          <div>
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              Site Specifications &amp; Commissioning QC
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              On-site mechanical, electrical, and quality-control verifications recorded at installation handoff.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 py-3.5 border-y border-slate-200/80 dark:border-white/10">
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Fuel Source
              </span>
              <span className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5 block">
                {compatAnswers.fuel_source || 'Verified on site'}
              </span>
            </div>
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Electrical Power
              </span>
              <span className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5 block">
                {compatAnswers.electrical_power || '208/230V Verified'}
              </span>
            </div>
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Install Window
              </span>
              <span className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5 block">
                {system.scheduled_slot || 'Completed'}
              </span>
            </div>
            <div>
              <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                Commissioning QC
              </span>
              <span className="text-[13px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                {qcRecord?.delta_t ? `Passed (ΔT ${qcRecord.delta_t}°F)` : 'Passed & Verified'}
              </span>
            </div>
          </div>
        </section>

        {/* Bottom 2-Col Split: Installation Details & Payment/Warranty Summary */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
          {/* Left: Installation Details */}
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              Installation Details
            </h2>

            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#7E8056] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                    Installation Address
                  </span>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5">
                    {system.address || 'Address on file'}
                  </p>
                  {system.region && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {system.region}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <UserCheck className="w-4 h-4 text-[#7E8056] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                    Installation Technician
                  </span>
                  <p className="text-[13px] font-bold text-slate-900 dark:text-white mt-0.5">
                    {assignedContractor}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Local Mechanical Certified · Installed on {installedDate}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Payment & Warranty Summary Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 p-5 shadow-[0_10px_35px_-16px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] space-y-4">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                  Payment &amp; Warranty Summary
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Full hardware &amp; bay coverage active.
                </p>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-white/10 text-[13px]">
                <div className="py-2.5 flex justify-between text-slate-600 dark:text-slate-300">
                  <span>System Total</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ${totalAmount.toLocaleString()}
                  </span>
                </div>
                <div className="py-2.5 flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Deposit Applied</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    ${depositPaid.toLocaleString()} Paid
                  </span>
                </div>
                <div className="py-2.5 flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Payment Status</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    Fully Paid
                  </span>
                </div>
                <div className="py-2.5 flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Warranty Coverage</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    10 Years Active
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <Link
                  to={`/my-system/${system.id}/maintenance`}
                  state={{ system, unitNumber: initialUnitNumber }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Book Maintenance / Bay Swap</span>
                </Link>
                <button
                  type="button"
                  onClick={handleDownloadWarranty}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-800 dark:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Receipt &amp; Warranty</span>
                </button>
              </div>
            </div>
          </div>
        </section>
        </div>
      </div>
    </div>
  );
}
