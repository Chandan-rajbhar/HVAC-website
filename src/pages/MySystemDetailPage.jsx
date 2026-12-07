import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Cpu,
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
    subtitle: 'Airflow & Distribution',
    cycle: '36 Months / 25,000 hrs',
    rfidDefault: 'RFID-NT-9021-BLW',
    icon: Fan,
  },
  {
    id: 2,
    code: 'Bay 02',
    title: 'Heating Compartment',
    subtitle: 'Thermal Heating',
    cycle: '48 Months / Annual Check',
    rfidDefault: 'RFID-NT-7431-HTG',
    icon: Flame,
  },
  {
    id: 3,
    code: 'Bay 03',
    title: 'Evaporator Coil Compartment',
    subtitle: 'Heat Exchange',
    cycle: '60 Months / Anti-Corrosion',
    rfidDefault: 'RFID-NT-8812-EVAP',
    icon: Snowflake,
  },
  {
    id: 4,
    code: 'Bay 04',
    title: 'Filtration Compartment',
    subtitle: 'Air Filtration & Diagnostics',
    cycle: '6–12 Months / MERV-13',
    rfidDefault: 'RFID-NT-6110-FLT',
    icon: Wind,
  },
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
      <div className="min-h-[70vh] bg-slate-50/70 dark:bg-[#121315] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200 dark:border-white/10 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Loading installed system details...
        </div>
      </div>
    );
  }

  if (!system) {
    return (
      <div className="min-h-[70vh] bg-slate-50/70 dark:bg-[#121315] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200 dark:border-white/10 p-8 text-center space-y-4">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Installed System Not Found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {errorMsg || 'We could not find this installed system record.'}
          </p>
          <Link
            to="/account?tab=system"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to My System</span>
          </Link>
        </div>
      </div>
    );
  }

  const installedDate = system.scheduled_date || (system.updated_at ? system.updated_at.slice(0, 10) : 'Completed');
  const totalAmount = Number(system.total_amount || 6500);
  const depositPaid = Number(system.deposit_paid || 200);
  const compat = system.preliminary_compatibility || {};
  const compatAnswers = compat.answers || {};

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
    <div className="min-h-screen bg-slate-50/70 dark:bg-[#121315] text-slate-900 dark:text-slate-100 py-8 sm:py-10 px-4 sm:px-6 lg:px-8 transition-colors duration-200">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top Action & Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/account?tab=system"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1C1E22] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#7E8056] transition-colors shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to My System</span>
            </Link>
            {initialUnitNumber && (
              <span className="px-3 py-1 rounded-full bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] text-xs font-mono font-bold">
                Unit #{initialUnitNumber}
              </span>
            )}
            {system.batch_code && (
              <span className="px-3 py-1 rounded-full bg-white dark:bg-white/10 border border-slate-200/80 dark:border-white/10 text-xs font-mono text-slate-600 dark:text-slate-300">
                Batch: {system.batch_code}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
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

        {/* Main 12-Col Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Cols: System Specs, 4 Bays & Technical Profile */}
          <div className="lg:col-span-8 space-y-5">
            {/* System Header Card */}
            <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-[#7E8056]/12 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                      No-Tech Modular HVAC · {system.tonnage} {system.configuration}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/15 dark:border-white/20"
                          style={{ backgroundColor: system.color_code || '#616E71' }}
                        />
                        Finish: <strong className="text-slate-700 dark:text-slate-200">{system.color_name || 'Primary Steel Gray'}</strong>
                      </span>
                      {system.queue_position && (
                        <span>· Queue #{system.queue_position}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Key Installation Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-white/10">
                <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 px-3.5 py-2.5">
                  <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                    Installed On
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 block">
                    {installedDate}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 px-3.5 py-2.5">
                  <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                    Installed By
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 block">
                    {assignedContractor}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 px-3.5 py-2.5">
                  <span className="text-[10.5px] uppercase tracking-wider font-semibold text-slate-400 block">
                    Environment
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 block">
                    {system.installation_environment || 'Standard'}
                  </span>
                </div>
              </div>
            </div>

            {/* Installed 4 Modular Compartments */}
            <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Installed 4 Modular Compartments
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Hot-swappable, RFID-registered subsystems covered under active warranty.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                  All 4 Bays Operational
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {BAY_META.map((bay) => {
                  const Icon = bay.icon;
                  const mockComp = COMPARTMENTS.find((c) => c.id === bay.id);
                  return (
                    <div
                      key={bay.id}
                      className="p-4 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-white dark:bg-black/40 border border-slate-200/80 dark:border-white/10 text-[#7E8056] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {bay.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {bay.code} · {bay.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          Active
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-200/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{mockComp?.rfidTag || bay.rfidDefault}</span>
                        <span>Cycle: {bay.cycle}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Site Technical & QC Information */}
            <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 p-6 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Site Specifications &amp; Commissioning
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/70 dark:border-white/10">
                  <span className="text-[11px] text-slate-400 block">Fuel Source</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {compatAnswers.fuel_source || 'Verified on site'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/70 dark:border-white/10">
                  <span className="text-[11px] text-slate-400 block">Electrical Power</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {compatAnswers.electrical_power || '208/230V Verified'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/70 dark:border-white/10">
                  <span className="text-[11px] text-slate-400 block">Sized / Ordered By</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {system.information_source || 'Homeowner'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/70 dark:border-white/10">
                  <span className="text-[11px] text-slate-400 block">Commissioning QC</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {qcRecord?.delta_t ? `Passed (ΔT ${qcRecord.delta_t}°F)` : 'Passed & Verified'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Warranty, Address & Actions */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl bg-white dark:bg-[#16181C] border border-slate-200/90 dark:border-white/10 p-6 shadow-xs space-y-4">
              <div className="pb-3 border-b border-slate-100 dark:border-white/10">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
                  Warranty &amp; Billing
                </span>
                <p className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Fully Paid · Active
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Total System Value</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    ${totalAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Reservation Deposit</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    ${depositPaid.toLocaleString()} Paid
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Warranty Coverage</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    10 Years Active
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 space-y-3 text-xs">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  Installation Record
                </p>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#7E8056] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {system.address || 'On file'}
                    </p>
                    {system.region && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {system.region}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#7E8056] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {installedDate}
                    </p>
                    {system.scheduled_slot && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Window: {system.scheduled_slot}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 text-[#7E8056] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {assignedContractor}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Local Mechanical Certified
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 space-y-2.5">
                <Link
                  to="/reservations"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold transition-colors"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Book Maintenance / Bay Swap</span>
                </Link>
                <button
                  type="button"
                  onClick={handleDownloadWarranty}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-slate-800 dark:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Receipt &amp; Warranty</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
