import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  User,
  Calendar,
  Cpu,
  ShoppingCart,
  HardHat,
  Headphones,
  LogOut,
  Layers,
  CheckCircle2,
  ArrowRight,
  Save,
} from 'lucide-react';
import { useAuth, ROLE_CONFIG } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const TABS = [
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'reservations', label: 'My Reservations', icon: Calendar, roles: ['customer', 'contractor'] },
  { id: 'system', label: 'My System', icon: Cpu, roles: ['customer'] },
  { id: 'configure', label: 'Configure & Reserve', icon: ShoppingCart, roles: ['customer'] },
  { id: 'contractor', label: 'Assigned Contractor', icon: HardHat, roles: ['customer'] },
  { id: 'support', label: '24x7 Customer Care', icon: Headphones },
];

export default function AccountDashboardPage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'reservations';

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileAddress, setProfileAddress] = useState(user?.address || '');
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Live Supabase reservations
  const [reservations, setReservations] = useState([]);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [assignedContractor, setAssignedContractor] = useState('');

  useEffect(() => {
    setProfileName(user?.name || '');
    setProfilePhone(user?.phone || '');
    setProfileAddress(user?.address || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      if (!isSupabaseConfigured || !supabase || !user?.id) return;
      setLoadingReservations(true);
      try {
        const { data: custRow } = await supabase
          .from('customers')
          .select('id, phone, address, assigned_contractor_name')
          .eq('user_id', user.id)
          .maybeSingle();

        if (active && custRow) {
          if (custRow.phone) setProfilePhone((p) => p || custRow.phone);
          if (custRow.address) setProfileAddress((a) => a || custRow.address);
          if (custRow.assigned_contractor_name) setAssignedContractor(custRow.assigned_contractor_name);
        }

        let query = supabase
          .from('reservations')
          .select('*')
          .order('created_at', { ascending: false });

        if (custRow?.id) {
          query = query.eq('customer_id', custRow.id);
        } else if (user?.email) {
          query = query.eq('customer_email', user.email);
        }

        const { data, error } = await query;
        if (!error && active) {
          setReservations(data || []);
        }
      } catch {
        // non-fatal
      } finally {
        if (active) setLoadingReservations(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [user?.id, user?.email]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-white">
          Sign in to access your Account Dashboard
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Please sign in to view your profile, reservations, and system details.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
        >
          Go to Login <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const visibleTabs = TABS.filter((t) => !t.roles || t.roles.includes(user.role));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg('');
    try {
      if (updateProfile) {
        await updateProfile({
          name: profileName.trim(),
          phone: profilePhone.trim(),
          address: profileAddress.trim(),
        });
      }
      if (isSupabaseConfigured && supabase && user?.id) {
        await supabase
          .from('users')
          .update({ full_name: profileName.trim(), phone: profilePhone.trim() || null })
          .eq('id', user.id);
        await supabase
          .from('customers')
          .update({ address: profileAddress.trim() || null })
          .eq('user_id', user.id);
      }
      setProfileSavedMsg('Profile updated successfully.');
    } catch {
      setProfileSavedMsg('Unable to update profile right now.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#212428] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar Tabs */}
        <aside className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/15 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex items-center gap-3">
            <div className="w-11 h-11 rounded-full overflow-hidden border border-[#7E8056]/40 bg-[#7E8056] text-white flex items-center justify-center font-bold text-sm uppercase flex-shrink-0">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.name?.charAt(0) || <User className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {user.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </div>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B]">
                {ROLE_CONFIG[user.role]?.label || user.role}
              </span>
            </div>
          </div>

          <nav className="p-2 space-y-1">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSearchParams({ tab: tab.id })}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer text-left ${
                    isActive
                      ? 'bg-[#7E8056] text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            <div className="my-1.5 border-t border-slate-100 dark:border-white/10" />

            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50/70 dark:hover:bg-red-950/30 transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-4 h-4 flex-shrink-0" />
              <span>Sign Out</span>
            </button>
          </nav>
        </aside>

        {/* Right Tab Content */}
        <section className="lg:col-span-9 rounded-2xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/15 shadow-sm p-6 sm:p-8 min-h-[460px]">
          {activeTab === 'profile' && (
            <div className="space-y-6 max-w-xl">
              <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                  My Profile
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage your account contact details and service address.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email || ''}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    placeholder="(555) 000-0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Service Property Address
                  </label>
                  <input
                    type="text"
                    value={profileAddress}
                    onChange={(e) => setProfileAddress(e.target.value)}
                    placeholder="Street, City, State, ZIP"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-black/40 text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056]"
                  />
                </div>

                {profileSavedMsg && (
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {profileSavedMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white font-semibold transition-all cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                </button>
              </form>
            </div>
          )}

          {activeTab === 'reservations' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
                <div>
                  <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#7E8056] dark:text-[#C2B59B]" />
                    My Reservations ({reservations.length})
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Live queue positions, production stages, and installation schedules.
                  </p>
                </div>
                <Link
                  to="/buyers"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
                >
                  + New Reservation
                </Link>
              </div>

              {loadingReservations ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8">
                  Loading your reservations...
                </p>
              ) : reservations.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    You haven&apos;t placed any reservations yet.
                  </p>
                  <Link
                    to="/buyers"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
                  >
                    Configure &amp; Reserve <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {reservations.map((res) => (
                    <div
                      key={res.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] font-mono font-bold text-[11px]">
                            Queue #{res.queue_position || '—'}
                          </span>
                          {res.batch_code ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200 font-mono font-semibold text-[11px]">
                              Batch: {res.batch_code}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 font-mono text-[10.5px]">
                              Pending Batch
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold text-[10.5px]">
                            {res.fee_status === 'Paid' ? `Paid $${res.deposit_paid || 200}` : res.fee_status || 'Pending'}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-900/10 dark:bg-white/10 text-slate-800 dark:text-slate-200 font-semibold text-[10.5px]">
                            {res.status || 'Pending'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11.5px] text-slate-700 dark:text-slate-300">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">System: </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {res.tonnage} · {res.configuration}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Finish: </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {res.color_name || 'Standard'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Stage: </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {res.production_stage || 'Reservation'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">Install Window: </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {res.scheduled_date
                              ? `${res.scheduled_date}${res.installation_time_slot ? ` (${res.installation_time_slot})` : ''}`
                              : 'Scheduled Later (Post-Production)'}
                          </span>
                        </div>
                      </div>

                      {res.address && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Service Address: {res.address}
                        </div>
                      )}

                      {/* Status-Based Action Buttons */}
                      <div className="pt-2.5 mt-1 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to={`/my-reservations/${res.id}`}
                          state={{ reservation: res, assignedContractor }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 hover:border-[#7E8056] text-slate-800 dark:text-white text-[11px] font-semibold transition-colors"
                        >
                          <span>View Details</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>

                        <div className="flex flex-wrap items-center gap-2">
                          {(() => {
                            const st = res.status || 'Queued';
                            const prog = typeof res.production_progress === 'number' ? res.production_progress : 0;

                            if (st === 'Queued') {
                              return (
                                <>
                                  <Link
                                    to={`/my-reservations/${res.id}`}
                                    state={{ reservation: res, assignedContractor }}
                                    className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 text-[11px] font-semibold transition-colors"
                                  >
                                    Cancel Reservation
                                  </Link>
                                  <Link
                                    to="/help"
                                    className="px-3 py-1.5 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] text-white text-[11px] font-semibold transition-colors"
                                  >
                                    Contact Support
                                  </Link>
                                </>
                              );
                            }

                            if (st === 'In Production' && prog < 70) {
                              return (
                                <>
                                  <Link
                                    to={`/my-reservations/${res.id}`}
                                    state={{ reservation: res, assignedContractor }}
                                    className="px-3 py-1.5 rounded-lg bg-[#7E8056]/15 text-[#555845] dark:text-[#C2B59B] hover:bg-[#7E8056]/25 text-[11px] font-semibold transition-colors"
                                  >
                                    Track Live Build ({prog || 35}%)
                                  </Link>
                                  <Link
                                    to="/help"
                                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-[11px] font-semibold transition-colors"
                                  >
                                    Contact Support
                                  </Link>
                                </>
                              );
                            }

                            if (st === 'In Production' && prog >= 70) {
                              return (
                                <Link
                                  to={`/my-reservations/${res.id}`}
                                  state={{ reservation: res, assignedContractor }}
                                  className="px-3 py-1.5 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] text-white text-[11px] font-semibold transition-colors"
                                >
                                  Pay Balance &amp; Schedule →
                                </Link>
                              );
                            }

                            if (st === 'Scheduled') {
                              return (
                                <>
                                  <Link
                                    to={`/my-reservations/${res.id}`}
                                    state={{ reservation: res, assignedContractor }}
                                    className="px-3 py-1.5 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] text-white text-[11px] font-semibold transition-colors"
                                  >
                                    Reschedule / View Appointment
                                  </Link>
                                  <Link
                                    to="/help"
                                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-[11px] font-semibold transition-colors"
                                  >
                                    Contact Support
                                  </Link>
                                </>
                              );
                            }

                            if (st === 'Completed') {
                              return (
                                <>
                                  <Link
                                    to={`/my-reservations/${res.id}`}
                                    state={{ reservation: res, assignedContractor }}
                                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-[11px] font-semibold transition-colors"
                                  >
                                    Receipt &amp; Warranty
                                  </Link>
                                  <Link
                                    to="/reservations"
                                    className="px-3 py-1.5 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] text-white text-[11px] font-semibold transition-colors"
                                  >
                                    Book Maintenance
                                  </Link>
                                </>
                              );
                            }

                            if (st === 'On Hold') {
                              return (
                                <Link
                                  to="/help"
                                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold transition-colors"
                                >
                                  Contact Support to Resume
                                </Link>
                              );
                            }

                            if (st === 'Cancelled') {
                              return (
                                <Link
                                  to="/buyers"
                                  className="px-3 py-1.5 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] text-white text-[11px] font-semibold transition-colors"
                                >
                                  Start New Reservation
                                </Link>
                              );
                            }

                            return null;
                          })()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                  My System
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Monitor your modular HVAC unit, bay status, and companion controls.
                </p>
              </div>
              {reservations[0] ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>
                      Latest Reserved System: {reservations[0].tonnage} · {reservations[0].configuration}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">
                    Stage: {reservations[0].production_stage} · Finish: {reservations[0].color_name || 'Standard'}
                  </p>
                </div>
              ) : null}
              <Link
                to="/my-system"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
              >
                Open Live System Telemetry <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {activeTab === 'configure' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                  Configure &amp; Reserve
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize tonnage, airflow orientation, finish, and place a \$200 reservation.
                </p>
              </div>
              <Link
                to="/buyers"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
              >
                Launch System Selection Tool <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {activeTab === 'contractor' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                  Assigned Contractor
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Your certified NOTECH HVAC installation technician.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 text-xs">
                <span className="text-slate-500 dark:text-slate-400 block mb-1">Assigned Technician</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {assignedContractor || 'Pending Contractor Assignment'}
                </span>
              </div>
              <Link
                to="/manage-contractor"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
              >
                View Contractor Details <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {activeTab === 'support' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                  24x7 Customer Care
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Get instant answers from NOTECH AI Assistant or submit an inquiry.
                </p>
              </div>
              <Link
                to="/help"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold"
              >
                Open Help &amp; AI Support <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>
      </div>
      </div>
    </div>
  );
}
