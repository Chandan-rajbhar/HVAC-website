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
  Pencil,
  Camera,
  X,
  MapPin,
  Search,
  Briefcase,
  Radio,
  Settings,
  MessageSquarePlus,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth, ROLE_CONFIG } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { fetchReservationsForUser } from '../lib/reservationService';
import ServiceAddressDropdowns from '../components/common/ServiceAddressDropdowns';
import AccountSettingsTab from '../components/account/AccountSettingsTab';
import AccountRaiseQueryTab from '../components/account/AccountRaiseQueryTab';
import AccountSupportRequestsTab from '../components/account/AccountSupportRequestsTab';
import {
  DEFAULT_REGIONS,
  fetchActiveRegions,
  subscribeRegions,
  findMatchingRegion,
} from '../lib/regionsService';

const TABS = [
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'reservations', label: 'My Bookings', icon: Calendar, roles: ['customer'] },
  { id: 'contractor-jobs', label: 'My Jobs', icon: Briefcase, roles: ['contractor'] },
  { id: 'system', label: 'My System', icon: Cpu, roles: ['customer'] },
  { id: 'support-requests', label: 'Support Requests', icon: Headphones },
  // { id: 'query', label: 'Raise a Query', icon: MessageSquarePlus },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const isInstalledSystem = (r) => {
  const st = (r?.status || '').toLowerCase();
  const stage = (r?.production_stage || '').toLowerCase();
  return (
    st === 'completed' ||
    st === 'installed' ||
    stage.includes('installed') ||
    stage.includes('completed') ||
    r?.production_progress === 100
  );
};

export default function AccountDashboardPage({ initialTab }) {
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultTab = user?.role === 'contractor' ? 'profile' : 'reservations';
  const activeTab = searchParams.get('tab') || initialTab || defaultTab;

  // Profile form state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileAddress, setProfileAddress] = useState(user?.address || '');
  const [profileStreet, setProfileStreet] = useState('');
  const [isManualAddress, setIsManualAddress] = useState(false);
  const [profileCity, setProfileCity] = useState('');
  const [profileState, setProfileState] = useState('');
  const [profileZip, setProfileZip] = useState('');

  // Contractor profile fields (matching App ContractorProfile)
  const [contractorCompany, setContractorCompany] = useState('');
  const [contractorRegion, setContractorRegion] = useState('');
  const [contractorEpaLicense, setContractorEpaLicense] = useState('');
  const [contractorStateLicense, setContractorStateLicense] = useState('');
  const [contractorExperienceYears, setContractorExperienceYears] = useState('');
  const [contractorInsuranceCarrier, setContractorInsuranceCarrier] = useState('');
  const [contractorSameAsBusiness, setContractorSameAsBusiness] = useState(true);
  const [shippingStreet, setShippingStreet] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingZip, setShippingZip] = useState('');
  const [isManualShippingAddress, setIsManualShippingAddress] = useState(false);

  // Investor profile fields (matching App InvestorProfile)
  const [investorFirm, setInvestorFirm] = useState('');
  const [investorType, setInvestorType] = useState('Angel');
  const [investorLocation, setInvestorLocation] = useState('');
  const [investorNotes, setInvestorNotes] = useState('');
  const [activeRegions, setActiveRegions] = useState(DEFAULT_REGIONS);

  useEffect(() => {
    let active = true;
    const syncRegions = async () => {
      const latest = await fetchActiveRegions();
      if (active) setActiveRegions(latest);
    };
    syncRegions();
    const handleFocus = () => syncRegions();
    window.addEventListener('focus', handleFocus);
    const unsubscribe = subscribeRegions(syncRegions);
    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!profileState && !profileCity && !profileZip) return;
    const matched = findMatchingRegion(activeRegions, {
      state: profileState,
      city: profileCity,
      zip: profileZip,
    });
    if (!matched) {
      setIsManualAddress(true);
    }
  }, [activeRegions, profileState, profileCity, profileZip]);
  const [profileAvatar, setProfileAvatar] = useState(user?.avatar || '');
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [profileErrorMsg, setProfileErrorMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const photoInputRef = React.useRef(null);

  // Live Supabase reservations
  const [reservations, setReservations] = useState([]);
  const [reservationSearch, setReservationSearch] = useState('');
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [reservationLoadError, setReservationLoadError] = useState('');
  const [contractorJobs, setContractorJobs] = useState([]);
  const [loadingContractorJobs, setLoadingContractorJobs] = useState(false);
  const [contractorRecordId, setContractorRecordId] = useState(null);
  const [rfidJobId, setRfidJobId] = useState('');
  const [rfidMode, setRfidMode] = useState('all4'); // 'all4' | 'single'
  const [rfidSingleBay, setRfidSingleBay] = useState('Bay 01: Blower Compartment');
  const [rfidSingleTag, setRfidSingleTag] = useState('');
  const [rfidBayTags, setRfidBayTags] = useState({
    bay1: '',
    bay2: '',
    bay3: '',
    bay4: '',
  });
  const [rfidAirflow, setRfidAirflow] = useState('1200');
  const [rfidReturnTemp, setRfidReturnTemp] = useState('74');
  const [rfidSupplyTemp, setRfidSupplyTemp] = useState('55');
  const [rfidSubmitting, setRfidSubmitting] = useState(false);
  const [rfidMsg, setRfidMsg] = useState('');
  const [assignedContractor, setAssignedContractor] = useState('');

  const parseAddressParts = (raw) => {
    const clean = (raw || '').trim();
    if (!clean) return { street: '', city: '', state: '', zip: '' };
    const parts = clean.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 4) {
      return {
        street: parts.slice(0, parts.length - 3).join(', '),
        city: parts[parts.length - 3],
        state: parts[parts.length - 2],
        zip: parts[parts.length - 1],
      };
    }
    if (parts.length === 3) {
      const stateZip = parts[2].split(/\s+/);
      return {
        street: parts[0],
        city: parts[1],
        state: stateZip[0] || '',
        zip: stateZip.slice(1).join(' ') || '',
      };
    }
    if (parts.length === 2) {
      return { street: parts[0], city: parts[1], state: '', zip: '' };
    }
    return { street: clean, city: '', state: '', zip: '' };
  };

  const formatCombinedAddress = (street, city, state, zip) => {
    return [street.trim(), city.trim(), state.trim(), zip.trim()]
      .filter(Boolean)
      .join(', ');
  };

  useEffect(() => {
    if (!user) return;
    if (user.name) setProfileName(user.name);
    if (user.phone) setProfilePhone(user.phone);
    if (user.avatar) setProfileAvatar(user.avatar);
    if (
      user.street !== undefined ||
      user.city !== undefined ||
      user.state !== undefined ||
      user.zip !== undefined
    ) {
      setProfileStreet(user.street || '');
      setProfileCity(user.city || '');
      setProfileState(user.state || '');
      setProfileZip(user.zip || '');
      setProfileAddress(
        user.address ||
          formatCombinedAddress(
            user.street || '',
            user.city || '',
            user.state || '',
            user.zip || ''
          )
      );
    } else if (user.address) {
      setProfileAddress(user.address);
      const parsed = parseAddressParts(user.address);
      setProfileStreet(parsed.street);
      setProfileCity(parsed.city);
      setProfileState(parsed.state);
      setProfileZip(parsed.zip);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      if (!isSupabaseConfigured || !supabase || !user?.id) return;
      setLoadingReservations(true);
      setReservations([]);
      setReservationLoadError('');
      try {
        const { data: userRow } = await supabase
          .from('users')
          .select('full_name, phone, avatar_url')
          .eq('id', user.id)
          .maybeSingle();

        if (active && userRow) {
          if (userRow.full_name) setProfileName(userRow.full_name);
          if (userRow.phone) setProfilePhone(userRow.phone);
          if (userRow.avatar_url) setProfileAvatar(userRow.avatar_url);
        }

        const { data: custRow } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (active && custRow) {
          if (custRow.phone) setProfilePhone((p) => p || custRow.phone);
          const hasSplitFields = Boolean(custRow.city || custRow.state || custRow.zip);
          if (hasSplitFields) {
            const rawStreet = custRow.address || '';
            const parsedStreet = parseAddressParts(rawStreet).street;
            const cleanStreetOnly =
              rawStreet &&
              (rawStreet.includes(custRow.city || '') || rawStreet.includes(custRow.state || '') || rawStreet.includes(custRow.zip || '')) &&
              parsedStreet
                ? parsedStreet
                : rawStreet;
            setProfileStreet(cleanStreetOnly);
            setProfileCity(custRow.city || '');
            setProfileState(custRow.state || '');
            setProfileZip(custRow.zip || '');
            setProfileAddress(
              formatCombinedAddress(
                cleanStreetOnly,
                custRow.city || '',
                custRow.state || '',
                custRow.zip || ''
              )
            );
          } else if (custRow.address) {
            setProfileAddress((a) => a || custRow.address);
            const parsed = parseAddressParts(custRow.address);
            setProfileStreet((s) => s || parsed.street);
            setProfileCity((c) => c || parsed.city);
            setProfileState((st) => st || parsed.state);
            setProfileZip((z) => z || parsed.zip);
          }
          if (custRow.assigned_contractor_name) setAssignedContractor(custRow.assigned_contractor_name);
        }

        if (active && user?.role === 'contractor') {
          const { data: contRow } = await supabase
            .from('contractors')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();
          if (active && contRow) {
            if (contRow.phone) setProfilePhone((p) => p || contRow.phone);
            if (contRow.company_name) setContractorCompany(contRow.company_name);
            if (contRow.region) setContractorRegion(contRow.region);
            if (contRow.epa_license) setContractorEpaLicense(contRow.epa_license);
            if (contRow.state_license) setContractorStateLicense(contRow.state_license);
            if (contRow.experience_years !== null && contRow.experience_years !== undefined) {
              setContractorExperienceYears(String(contRow.experience_years));
            }
            if (contRow.insurance_carrier) setContractorInsuranceCarrier(contRow.insurance_carrier);
            if (contRow.business_address) {
              setProfileAddress(contRow.business_address);
              const parsed = parseAddressParts(contRow.business_address);
              setProfileStreet(parsed.street);
              setProfileCity(parsed.city);
              setProfileState(parsed.state);
              setProfileZip(parsed.zip);
            }
            const rawShipping = contRow.shipping_address || '';
            if (!rawShipping || rawShipping === contRow.business_address) {
              setContractorSameAsBusiness(true);
            } else {
              setContractorSameAsBusiness(false);
              const shipParsed = parseAddressParts(rawShipping);
              setShippingStreet(shipParsed.street);
              setShippingCity(shipParsed.city);
              setShippingState(shipParsed.state);
              setShippingZip(shipParsed.zip);
            }
          }
        }

        if (active && user?.role === 'investor') {
          const { data: invRow } = await supabase
            .from('investors')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();
          if (active && invRow) {
            if (invRow.firm) setInvestorFirm(invRow.firm);
            if (invRow.investor_type) setInvestorType(invRow.investor_type);
            if (invRow.location) setInvestorLocation(invRow.location);
            if (invRow.notes) setInvestorNotes(invRow.notes);
          }
        }

        const { data, error } = await fetchReservationsForUser(supabase, user, custRow?.id);
        if (error && active) {
          setReservationLoadError(error.message || 'Unable to load your bookings.');
        } else if (active) {
          setReservations(data || []);
        }

        if (user?.role === 'contractor' && user?.id) {
          if (active) setLoadingContractorJobs(true);
          const { data: contractorRow } = await supabase
            .from('contractors')
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();

          if (contractorRow?.id) {
            if (active) setContractorRecordId(contractorRow.id);
            const { data: assignedData, error: assignedErr } = await supabase
              .from('reservations')
              .select('*')
              .eq('assigned_contractor_id', contractorRow.id)
              .neq('status', 'Cancelled')
              .order('scheduled_date', { ascending: true });
            if (!assignedErr && active) {
              const list = assignedData || [];
              setContractorJobs(list);
              if (list.length > 0) setRfidJobId((prev) => prev || list[0].id);
            }
          }
          if (active) setLoadingContractorJobs(false);
        }
      } catch (error) {
        if (active) {
          setReservationLoadError(error?.message || 'Unable to load your bookings.');
        }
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

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileSavedMsg('Please select a valid image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          setProfileAvatar(canvas.toDataURL('image/jpeg', 0.85));
        } else if (typeof reader.result === 'string') {
          setProfileAvatar(reader.result);
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCancelEdit = () => {
    setProfileName(user?.name || '');
    setProfilePhone(user?.phone || '');
    const fallbackAddr = profileAddress || user?.address || '';
    const parsed = parseAddressParts(fallbackAddr);
    setProfileStreet(parsed.street);
    setProfileCity(parsed.city);
    setProfileState(parsed.state);
    setProfileZip(parsed.zip);
    setProfileAvatar(user?.avatar || '');
    setProfileSavedMsg('');
    setProfileErrorMsg('');
    setIsEditingProfile(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!isEditingProfile) return;
    setSavingProfile(true);
    setProfileSavedMsg('');
    setProfileErrorMsg('');
    const combinedAddress = formatCombinedAddress(
      profileStreet,
      profileCity,
      profileState,
      profileZip
    );
    try {
      setProfileAddress(combinedAddress);
      if (updateProfile) {
        await updateProfile({
          name: profileName.trim(),
          phone: profilePhone.trim(),
          address: combinedAddress,
          street: profileStreet.trim(),
          city: profileCity.trim(),
          state: profileState.trim(),
          zip: profileZip.trim(),
          avatar: profileAvatar || null,
        });
      }
      if (isSupabaseConfigured && supabase && user?.id) {
        const cleanName = profileName.trim();
        const cleanPhone = profilePhone.trim() || null;
        const cleanStreet = profileStreet.trim() || null;
        const cleanCity = profileCity.trim() || null;
        const cleanState = profileState.trim() || null;
        const cleanZip = profileZip.trim() || null;

        const { error: userErr } = await supabase
          .from('users')
          .update({
            full_name: cleanName,
            phone: cleanPhone,
            avatar_url: profileAvatar || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);
        if (userErr) throw userErr;

        if (user?.role === 'contractor') {
          const { data: existingCont, error: contLookupErr } = await supabase
            .from('contractors')
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();
          if (contLookupErr) throw contLookupErr;

          const combinedShippingAddress = contractorSameAsBusiness
            ? combinedAddress || cleanStreet || null
            : formatCombinedAddress(
                shippingStreet.trim(),
                shippingCity.trim(),
                shippingState.trim(),
                shippingZip.trim()
              ) ||
              shippingStreet.trim() ||
              null;

          const contPayload = {
            company_name: contractorCompany.trim() || cleanName || 'Certified Partner',
            contact_name: cleanName,
            email: user.email || '',
            phone: cleanPhone,
            region: contractorRegion.trim() || null,
            business_address: combinedAddress || cleanStreet,
            shipping_address: combinedShippingAddress,
            epa_license: contractorEpaLicense.trim() || null,
            state_license: contractorStateLicense.trim() || null,
            experience_years: Number(contractorExperienceYears) || 0,
            insurance_carrier: contractorInsuranceCarrier.trim() || null,
          };

          if (!existingCont?.id) {
            const { error: contInsertErr } = await supabase
              .from('contractors')
              .insert({ user_id: user.id, ...contPayload });
            if (contInsertErr) throw contInsertErr;
          } else {
            const { error: contUpdateErr } = await supabase
              .from('contractors')
              .update(contPayload)
              .eq('user_id', user.id);
            if (contUpdateErr) throw contUpdateErr;
          }
        } else if (user?.role === 'investor') {
          const { data: existingInv, error: invLookupErr } = await supabase
            .from('investors')
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();
          if (invLookupErr) throw invLookupErr;

          const invPayload = {
            name: cleanName,
            firm: investorFirm.trim() || null,
            investor_type: investorType || 'Angel',
            email: user.email || '',
            location: investorLocation.trim() || null,
            notes: investorNotes.trim() || null,
          };

          if (!existingInv?.id) {
            const { error: invInsertErr } = await supabase
              .from('investors')
              .insert({ user_id: user.id, ...invPayload });
            if (invInsertErr) throw invInsertErr;
          } else {
            const { error: invUpdateErr } = await supabase
              .from('investors')
              .update(invPayload)
              .eq('user_id', user.id);
            if (invUpdateErr) throw invUpdateErr;
          }
        } else {
          // Ensure customer row exists, then update exact columns: address (street), city, state, zip
          const { data: existingCust, error: custLookupErr } = await supabase
            .from('customers')
            .select('id')
            .eq('user_id', user.id)
            .maybeSingle();
          if (custLookupErr) throw custLookupErr;

          if (!existingCust?.id) {
            const custCode = `CUST-${user.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
            const { error: custInsertErr } = await supabase.from('customers').insert({
              user_id: user.id,
              customer_code: custCode,
              address: cleanStreet,
              city: cleanCity,
              state: cleanState,
              zip: cleanZip,
            });
            if (custInsertErr) throw custInsertErr;
          } else {
            const { error: custUpdateErr } = await supabase
              .from('customers')
              .update({
                address: cleanStreet,
                city: cleanCity,
                state: cleanState,
                zip: cleanZip,
              })
              .eq('user_id', user.id);
            if (custUpdateErr) throw custUpdateErr;
          }
        }
      }
      setIsEditingProfile(false);
      setProfileSavedMsg('');
      showToast('Profile updated', 'success');
    } catch (err) {
      const msg = err?.message || 'Unable to update profile right now.';
      setProfileErrorMsg(msg);
      showToast(msg, 'error');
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
                  onClick={() =>
                    navigate(
                      tab.to
                        ? tab.to
                        : tab.id === 'support-requests'
                          ? '/account/support-requests'
                          : `/account?tab=${tab.id}`
                    )
                  }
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
            <div className="space-y-6">
              <div className="pb-4 border-b border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                    My Profile
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Manage your account contact details and service address.
                  </p>
                </div>
                {!isEditingProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileSavedMsg('');
                      setIsEditingProfile(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-50 dark:bg-white/5 dark:hover:bg-white/10 text-slate-800 dark:text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-6 text-xs">
                {/* Full-Width Profile Photo & Identity Banner */}
                <div className="rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#7E8056]/40 bg-[#7E8056] text-white flex items-center justify-center font-bold text-lg uppercase flex-shrink-0 shadow-xs">
                      {profileAvatar ? (
                        <img
                          src={profileAvatar}
                          alt={profileName || user.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (profileName || user.name)?.charAt(0) || <User className="w-6 h-6" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {profileName || user.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-0.5">
                        {isEditingProfile
                          ? 'JPG or PNG image. Click Save Profile to apply.'
                          : 'Click Edit Profile to update your photo or details.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={!isEditingProfile}
                      onClick={() => photoInputRef.current?.click()}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        isEditingProfile
                          ? 'border-slate-300 dark:border-white/15 bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white shadow-2xs cursor-pointer'
                          : 'border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{profileAvatar ? 'Change Photo' : 'Add Photo'}</span>
                    </button>
                    {isEditingProfile && profileAvatar && (
                      <button
                        type="button"
                        onClick={() => setProfileAvatar('')}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Balanced Contact Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!isEditingProfile}
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                        isEditingProfile
                          ? 'bg-slate-50 dark:bg-black/40 text-slate-900 dark:text-white'
                          : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                      }`}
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
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 text-slate-600 dark:text-slate-300 font-medium cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      disabled={!isEditingProfile}
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="(555) 000-0000"
                      className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                        isEditingProfile
                          ? 'bg-slate-50 dark:bg-black/40 text-slate-900 dark:text-white'
                          : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                      }`}
                    />
                  </div>
                </div>

                {/* Role-Specific Profile Fields (Synced 1:1 with App) */}
                {user.role === 'contractor' ? (
                  <>
                    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-5 space-y-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          Business &amp; Credentials
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Company Name
                          </label>
                          <input
                            type="text"
                            disabled={!isEditingProfile}
                            value={contractorCompany}
                            onChange={(e) => setContractorCompany(e.target.value)}
                            placeholder="e.g. Apex Precision Mechanical"
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                              isEditingProfile
                                ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                                : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Service Region
                          </label>
                          <select
                            disabled={!isEditingProfile}
                            value={contractorRegion}
                            onChange={(e) => setContractorRegion(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                              isEditingProfile
                                ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                                : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                            }`}
                          >
                            <option value="">Select service region</option>
                            {activeRegions.map((reg) => (
                              <option key={reg.id || reg.name} value={reg.name}>
                                {reg.name}
                              </option>
                            ))}
                            {contractorRegion &&
                              !activeRegions.some((reg) => reg.name === contractorRegion) && (
                                <option value={contractorRegion}>{contractorRegion}</option>
                              )}
                          </select>
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            EPA 608 License
                          </label>
                          <input
                            type="text"
                            disabled={!isEditingProfile}
                            value={contractorEpaLicense}
                            onChange={(e) => setContractorEpaLicense(e.target.value)}
                            placeholder="e.g. EPA-608-UNIV-88412"
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                              isEditingProfile
                                ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                                : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            State License
                          </label>
                          <input
                            type="text"
                            disabled={!isEditingProfile}
                            value={contractorStateLicense}
                            onChange={(e) => setContractorStateLicense(e.target.value)}
                            placeholder="e.g. TX-TACLA-99412C"
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                              isEditingProfile
                                ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                                : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Years Experience
                          </label>
                          <input
                            type="number"
                            min="0"
                            disabled={!isEditingProfile}
                            value={contractorExperienceYears}
                            onChange={(e) => setContractorExperienceYears(e.target.value)}
                            placeholder="e.g. 12"
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                              isEditingProfile
                                ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                                : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Insurance Carrier
                          </label>
                          <input
                            type="text"
                            disabled={!isEditingProfile}
                            value={contractorInsuranceCarrier}
                            onChange={(e) => setContractorInsuranceCarrier(e.target.value)}
                            placeholder="e.g. Travelers Commercial"
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                              isEditingProfile
                                ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                                : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                            <MapPin className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                            Business Address
                          </span>
                        </div>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {formatCombinedAddress(profileStreet, profileCity, profileState, profileZip) ||
                            'No business address saved yet'}
                        </span>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Street Address
                        </label>
                        <input
                          type="text"
                          disabled={!isEditingProfile}
                          value={profileStreet}
                          onChange={(e) => setProfileStreet(e.target.value)}
                          placeholder="e.g. 1200 Depot Way"
                          className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                            isEditingProfile
                              ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                              : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                          }`}
                        />
                      </div>

                      <ServiceAddressDropdowns
                        allowOther
                        regions={activeRegions}
                        isManualMode={isManualAddress}
                        onManualModeChange={setIsManualAddress}
                        stateValue={profileState}
                        cityValue={profileCity}
                        zipValue={profileZip}
                        onStateChange={setProfileState}
                        onCityChange={setProfileCity}
                        onZipChange={setProfileZip}
                        disabled={!isEditingProfile}
                      />
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                            <MapPin className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                            Shipping Address
                          </span>
                        </div>
                        <label
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-xs font-semibold text-slate-700 dark:text-slate-200 ${
                            isEditingProfile ? 'cursor-pointer' : 'opacity-70 cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!isEditingProfile}
                            checked={contractorSameAsBusiness}
                            onChange={(e) => setContractorSameAsBusiness(e.target.checked)}
                            className="rounded border-slate-300 accent-[#7E8056]"
                          />
                          <span>Same as Business</span>
                        </label>
                      </div>

                      {contractorSameAsBusiness ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Shipments will go to your Business Address.
                        </p>
                      ) : (
                        <>
                          <div>
                            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                              Shipping Street Address
                            </label>
                            <input
                              type="text"
                              disabled={!isEditingProfile}
                              value={shippingStreet}
                              onChange={(e) => setShippingStreet(e.target.value)}
                              placeholder="e.g. 1200 Depot Way"
                              className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                                isEditingProfile
                                  ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                                  : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                              }`}
                            />
                          </div>

                          <ServiceAddressDropdowns
                            allowOther
                            regions={activeRegions}
                            isManualMode={isManualShippingAddress}
                            onManualModeChange={setIsManualShippingAddress}
                            stateValue={shippingState}
                            cityValue={shippingCity}
                            zipValue={shippingZip}
                            onStateChange={setShippingState}
                            onCityChange={setShippingCity}
                            onZipChange={setShippingZip}
                            disabled={!isEditingProfile}
                          />
                        </>
                      )}
                    </div>
                  </>
                ) : user.role === 'investor' ? (
                  <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-5 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Investor Profile Details
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Firm / Organization
                        </label>
                        <input
                          type="text"
                          disabled={!isEditingProfile}
                          value={investorFirm}
                          onChange={(e) => setInvestorFirm(e.target.value)}
                          placeholder="e.g. Horizon Climate Ventures"
                          className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                            isEditingProfile
                              ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                              : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Investor Type
                        </label>
                        <select
                          disabled={!isEditingProfile}
                          value={investorType}
                          onChange={(e) => setInvestorType(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                            isEditingProfile
                              ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                              : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                          }`}
                        >
                          {['Angel', 'VC', 'Family Office', 'Strategic', 'Institutional'].map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Location
                        </label>
                        <input
                          type="text"
                          disabled={!isEditingProfile}
                          value={investorLocation}
                          onChange={(e) => setInvestorLocation(e.target.value)}
                          placeholder="e.g. Austin, TX"
                          className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                            isEditingProfile
                              ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                              : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Investment Focus / Notes
                        </label>
                        <input
                          type="text"
                          disabled={!isEditingProfile}
                          value={investorNotes}
                          onChange={(e) => setInvestorNotes(e.target.value)}
                          placeholder="e.g. CleanTech hardware, Series A allocation"
                          className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                            isEditingProfile
                              ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                              : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0">
                          <MapPin className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          Address
                        </span>
                      </div>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {formatCombinedAddress(profileStreet, profileCity, profileState, profileZip) ||
                          'No address saved yet'}
                      </span>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Street Address
                      </label>
                      <input
                        type="text"
                        disabled={!isEditingProfile}
                        value={profileStreet}
                        onChange={(e) => setProfileStreet(e.target.value)}
                        placeholder="e.g. 1200 Depot Way"
                        className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 focus:outline-none focus:border-[#7E8056] ${
                          isEditingProfile
                            ? 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
                            : 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
                        }`}
                      />
                    </div>

                    <ServiceAddressDropdowns
                      allowOther
                      regions={activeRegions}
                      isManualMode={isManualAddress}
                      onManualModeChange={setIsManualAddress}
                      stateValue={profileState}
                      cityValue={profileCity}
                      zipValue={profileZip}
                      onStateChange={setProfileState}
                      onCityChange={setProfileCity}
                      onZipChange={setProfileZip}
                      disabled={!isEditingProfile}
                    />
                  </div>
                )}

                {profileErrorMsg && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                    {profileErrorMsg}
                  </p>
                )}

                {isEditingProfile && (
                  <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={savingProfile}
                      onClick={handleCancelEdit}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-50 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white font-semibold transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                    </button>
                  </div>
                )}
              </form>
            </div>
          )}

          {activeTab === 'reservations' && (() => {
            const activeReservations = reservations.filter((r) => !isInstalledSystem(r));
            const searchTerm = reservationSearch.trim().toLowerCase();
            const filteredReservations = searchTerm
              ? activeReservations.filter((r) =>
                  [
                    r.batch_code,
                    r.tonnage,
                    r.configuration,
                    r.color_name,
                    r.status,
                    r.production_stage,
                    r.address,
                    r.scheduled_date,
                  ]
                    .filter(Boolean)
                    .some((val) => String(val).toLowerCase().includes(searchTerm))
                )
              : activeReservations;

            return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
                <div>
                  <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-[#7E8056] dark:text-[#C2B59B]" />
                    My Bookings ({activeReservations.length})
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Live queue positions, production stages, and installation schedules.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={reservationSearch}
                      onChange={(e) => setReservationSearch(e.target.value)}
                      placeholder="Search queue, batch, status, address..."
                      className="h-9 w-56 sm:w-64 pl-8 pr-7 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-black/40 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#7E8056] focus:bg-white dark:focus:bg-black/60 transition-colors"
                    />
                    {reservationSearch && (
                      <button
                        type="button"
                        onClick={() => setReservationSearch('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {loadingReservations ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8">
                  Loading your reservations...
                </p>
              ) : reservationLoadError ? (
                <p className="text-xs text-rose-600 dark:text-rose-400 py-8">
                  Unable to load your bookings: {reservationLoadError}
                </p>
              ) : activeReservations.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    No active reservations yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Configure your modular HVAC unit and reserve your production queue spot to track it here.
                  </p>
                  <Link
                    to="/buyers"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white text-xs font-semibold transition-colors"
                  >
                    Configure &amp; Reserve <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : filteredReservations.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    No reservations match &ldquo;{reservationSearch}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReservationSearch('')}
                    className="text-xs font-semibold text-[#7E8056] hover:underline cursor-pointer"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReservations.map((res) => (
                    <div
                      key={res.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] font-mono font-bold text-[11px]">
                            Reservation #{String(res.reservation_code || res.id).slice(0, 12).toUpperCase()}
                          </span>
                          {res.scheduled_date && (
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200 font-semibold text-[11px]">
                              {res.scheduled_date}{res.installation_time_slot ? ` (${res.installation_time_slot})` : ''}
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

                      <div className="text-[11.5px] text-slate-700 dark:text-slate-300">
                        <span className="text-slate-500 dark:text-slate-400">System: </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {res.tonnage} · {res.configuration}
                        </span>
                      </div>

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
            );
          })()}

          {activeTab === 'system' && (() => {
            const installedSystems = reservations.filter(isInstalledSystem);

            return (
              <div className="space-y-5">
                <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                  <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                    My System ({installedSystems.length})
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Your successfully installed modular HVAC units.
                  </p>
                </div>

                {loadingReservations ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-8">
                    Loading your installed systems...
                  </p>
                ) : installedSystems.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      No installed systems yet
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                      Once your HVAC unit completes installation, it will appear here.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchParams({ tab: 'reservations' })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 text-slate-800 dark:text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      View My Reservations <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {installedSystems.map((sys, idx) => (
                      <div
                        key={sys.id}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] font-mono font-bold text-[11px]">
                              Unit #{idx + 1}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold text-[10.5px]">
                              Installed
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-900/10 dark:bg-white/10 text-slate-800 dark:text-slate-200 font-semibold text-[10.5px]">
                              Warranty Active
                            </span>
                          </div>
                        </div>

                        <div className="text-[11.5px] text-slate-700 dark:text-slate-300">
                          <span className="text-slate-500 dark:text-slate-400">System: </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {sys.tonnage} · {sys.configuration}
                          </span>
                        </div>

                        <div className="pt-2.5 mt-1 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                          <Link
                            to={`/my-system/${sys.id}`}
                            state={{ system: sys, unitNumber: idx + 1, assignedContractor }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 hover:border-[#7E8056] text-slate-800 dark:text-white text-[11px] font-semibold transition-colors"
                          >
                            <span>View Details</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>

                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/my-system/${sys.id}`}
                              state={{ system: sys, unitNumber: idx + 1, assignedContractor }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-[11px] font-semibold transition-colors"
                            >
                              Receipt &amp; Warranty
                            </Link>
                            <Link
                              to={`/my-system/${sys.id}/maintenance`}
                              state={{ system: sys, unitNumber: idx + 1 }}
                              className="px-3 py-1.5 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] text-white text-[11px] font-semibold transition-colors"
                            >
                              Book Maintenance
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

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

          {activeTab === 'contractor-jobs' && (
            <div className="space-y-5">
              <div className="pb-4 border-b border-slate-100 dark:border-white/10">
                <h1 className="text-xl font-bold font-serif text-slate-900 dark:text-white">
                  My Jobs ({contractorJobs.length})
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Assigned installation orders, scheduled 3-hour windows, and on-site RFID / QC submission.
                </p>
              </div>

              {rfidMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  {rfidMsg}
                </div>
              )}

              {loadingContractorJobs ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8">
                  Loading assigned jobs...
                </p>
              ) : contractorJobs.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    No jobs assigned yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    Once an admin assigns you to a customer&apos;s scheduled installation, it will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {contractorJobs.map((job) => {
                    const isOpenForQc = rfidJobId === job.id;
                    return (
                      <div
                        key={job.id}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 space-y-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 dark:text-white">
                              {job.customer_name || 'Customer'}
                            </span>
                            {job.batch_code && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#7E8056]/15 text-[#6C6F4D] dark:text-[#C2B59B] font-mono font-bold text-[11px]">
                                {job.batch_code}
                              </span>
                            )}
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-200 font-semibold text-[11px]">
                              {job.status || 'Scheduled'}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-[#7E8056] dark:text-[#C2B59B]">
                            Stage: {job.production_stage || 'Ready'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#7E8056] flex-shrink-0 mt-0.5" />
                            <span>{[job.address, job.region].filter(Boolean).join(', ') || 'Address pending'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 font-mono">
                            <Calendar className="w-3.5 h-3.5 text-[#7E8056] flex-shrink-0" />
                            <span>
                              {job.scheduled_date || 'Date TBD'}
                              {job.installation_time_slot ? ` (${job.installation_time_slot})` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-[#7E8056] flex-shrink-0" />
                            <span>
                              {job.tonnage || '3.0 Ton'} • {job.configuration || 'Upflow'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setRfidMsg('');
                              setRfidJobId(isOpenForQc ? '' : job.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] text-white font-semibold text-[11px] cursor-pointer transition-colors"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>{isOpenForQc ? 'Close RFID & QC Form' : 'Submit RFID & QC'}</span>
                          </button>
                          <Link
                            to={`/contractor/rfid?customer=${encodeURIComponent(job.id)}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 font-semibold text-[11px] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Open Camera Scanner</span>
                          </Link>
                        </div>

                        {isOpenForQc && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              setRfidMsg('');
                              if (!isSupabaseConfigured || !supabase) return;
                              setRfidSubmitting(true);
                              try {
                                const nowIso = new Date().toISOString();
                                const bays = [
                                  { key: 'bay1', label: 'Bay 01: Blower Compartment', prefix: 'C1' },
                                  { key: 'bay2', label: 'Bay 02: Heating Compartment', prefix: 'C2' },
                                  { key: 'bay3', label: 'Bay 03: Evaporator Coil', prefix: 'C3' },
                                  { key: 'bay4', label: 'Bay 04: Filtration & Diagnostics', prefix: 'C4' },
                                ];
                                const rfidLogs =
                                  rfidMode === 'single'
                                    ? [
                                        {
                                          bay: rfidSingleBay,
                                          newTag:
                                            rfidSingleTag.trim() ||
                                            `RFID-NT-${Math.floor(1000 + Math.random() * 9000)}`,
                                          scannedAt: nowIso,
                                        },
                                      ]
                                    : bays.map((b) => ({
                                        bay: b.label,
                                        newTag:
                                          (rfidBayTags[b.key] || '').trim() ||
                                          `RFID-NT-${Math.floor(1000 + Math.random() * 9000)}-${b.prefix}`,
                                        scannedAt: nowIso,
                                      }));

                                const cfmVal = Number(rfidAirflow) || 1200;
                                const retVal = Number(rfidReturnTemp) || 74;
                                const supVal = Number(rfidSupplyTemp) || 55;
                                const deltaVal = Number((retVal - supVal).toFixed(2));
                                const { error } = await supabase.from('installations_qc').insert({
                                  job_code: `QC-${Date.now().toString().slice(-6)}`,
                                  reservation_id: job.id,
                                  contractor_id: contractorRecordId,
                                  contractor_name: user?.name || 'Contractor',
                                  customer_name: job.customer_name || 'Customer',
                                  location: [job.address, job.region].filter(Boolean).join(', ') || null,
                                  scheduled_date: job.scheduled_date || null,
                                  time_slot: job.installation_time_slot || null,
                                  airflow_cfm: cfmVal,
                                  return_temp: retVal,
                                  supply_temp: supVal,
                                  delta_t: deltaVal,
                                  rfid_logs: rfidLogs,
                                  completion_photos: ['rfid-bay-verified.jpg'],
                                  qc_status: 'Pending Review',
                                  notes:
                                    rfidMode === 'single'
                                      ? `Single bay verified: ${rfidLogs[0].bay} (${rfidLogs[0].newTag})`
                                      : `All 4 bays verified (${rfidLogs.map((l) => l.newTag).join(', ')})`,
                                });
                                if (error) throw error;
                                setRfidBayTags({ bay1: '', bay2: '', bay3: '', bay4: '' });
                                setRfidSingleTag('');
                                setRfidJobId('');
                                setRfidMsg(
                                  rfidMode === 'single'
                                    ? `Submitted ${rfidLogs[0].bay} (${rfidLogs[0].newTag}) for ${job.customer_name || 'Customer'}. Pending Compliance QC review.`
                                    : `Submitted all 4 bays & QC telemetry for ${job.customer_name || 'Customer'}. Pending Compliance QC review.`
                                );
                              } catch (err) {
                                setRfidMsg(err?.message || 'Unable to submit RFID QC log.');
                              } finally {
                                setRfidSubmitting(false);
                              }
                            }}
                            className="mt-2 pt-3 border-t border-slate-200/80 dark:border-white/10 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 dark:bg-white/10">
                                <button
                                  type="button"
                                  onClick={() => setRfidMode('all4')}
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                                    rfidMode === 'all4'
                                      ? 'bg-[#7E8056] text-white'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  New Unit (All 4 Bays)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRfidMode('single')}
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                                    rfidMode === 'single'
                                      ? 'bg-[#7E8056] text-white'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  Single Bay Swap
                                </button>
                              </div>

                              {rfidMode === 'all4' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRfidBayTags({
                                      bay1: `RFID-NT-${Math.floor(1000 + Math.random() * 9000)}-C1`,
                                      bay2: `RFID-NT-${Math.floor(1000 + Math.random() * 9000)}-C2`,
                                      bay3: `RFID-NT-${Math.floor(1000 + Math.random() * 9000)}-C3`,
                                      bay4: `RFID-NT-${Math.floor(1000 + Math.random() * 9000)}-C4`,
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold text-[10.5px] hover:bg-slate-100 dark:hover:bg-white/15 cursor-pointer"
                                >
                                  Scan All 4 Bays
                                </button>
                              )}
                            </div>

                            {rfidMode === 'single' ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="font-semibold text-slate-700 dark:text-slate-300 block text-[11px]">
                                    Compartment Bay
                                  </label>
                                  <select
                                    value={rfidSingleBay}
                                    onChange={(e) => setRfidSingleBay(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-black/60 text-slate-900 dark:text-white text-xs"
                                  >
                                    <option value="Bay 01: Blower Compartment">Bay 01: Blower Compartment</option>
                                    <option value="Bay 02: Heating Compartment">Bay 02: Heating Compartment</option>
                                    <option value="Bay 03: Evaporator Coil">Bay 03: Evaporator Coil</option>
                                    <option value="Bay 04: Filtration & Diagnostics">Bay 04: Filtration &amp; Diagnostics</option>
                                  </select>
                                </div>
                                <div className="space-y-1">
                                  <label className="font-semibold text-slate-700 dark:text-slate-300 block text-[11px]">
                                    RFID Tag ID
                                  </label>
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      placeholder="Scan or enter RFID Tag ID"
                                      value={rfidSingleTag}
                                      onChange={(e) => setRfidSingleTag(e.target.value)}
                                      className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-black/60 text-slate-900 dark:text-white font-mono text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRfidSingleTag(`RFID-NT-${Math.floor(1000 + Math.random() * 9000)}`)
                                      }
                                      className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold text-[11px] hover:bg-slate-100 dark:hover:bg-white/15 cursor-pointer flex-shrink-0"
                                    >
                                      Scan
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {[
                                  { key: 'bay1', label: 'Bay 01: Blower Compartment', prefix: 'C1' },
                                  { key: 'bay2', label: 'Bay 02: Heating Compartment', prefix: 'C2' },
                                  { key: 'bay3', label: 'Bay 03: Evaporator Coil', prefix: 'C3' },
                                  { key: 'bay4', label: 'Bay 04: Filtration & Diagnostics', prefix: 'C4' },
                                ].map((b) => (
                                  <div key={b.key} className="space-y-1">
                                    <label className="font-semibold text-slate-700 dark:text-slate-300 block text-[11px]">
                                      {b.label}
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        placeholder={`Scan or enter ${b.prefix} tag`}
                                        value={rfidBayTags[b.key]}
                                        onChange={(e) =>
                                          setRfidBayTags((prev) => ({ ...prev, [b.key]: e.target.value }))
                                        }
                                        className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-black/60 text-slate-900 dark:text-white font-mono text-xs"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setRfidBayTags((prev) => ({
                                            ...prev,
                                            [b.key]: `RFID-NT-${Math.floor(1000 + Math.random() * 9000)}-${b.prefix}`,
                                          }))
                                        }
                                        className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 font-semibold text-[11px] hover:bg-slate-100 dark:hover:bg-white/15 cursor-pointer flex-shrink-0"
                                      >
                                        Scan
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 items-end">
                              <div className="space-y-1">
                                <label className="font-semibold text-slate-700 dark:text-slate-300 block text-[11px]">
                                  Airflow (CFM)
                                </label>
                                <input
                                  type="number"
                                  value={rfidAirflow}
                                  onChange={(e) => setRfidAirflow(e.target.value)}
                                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-black/60 text-slate-900 dark:text-white font-mono text-xs"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-semibold text-slate-700 dark:text-slate-300 block text-[11px]">
                                  Return (°F)
                                </label>
                                <input
                                  type="number"
                                  value={rfidReturnTemp}
                                  onChange={(e) => setRfidReturnTemp(e.target.value)}
                                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-black/60 text-slate-900 dark:text-white font-mono text-xs"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="font-semibold text-slate-700 dark:text-slate-300 block text-[11px]">
                                  Supply (°F)
                                </label>
                                <input
                                  type="number"
                                  value={rfidSupplyTemp}
                                  onChange={(e) => setRfidSupplyTemp(e.target.value)}
                                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-black/60 text-slate-900 dark:text-white font-mono text-xs"
                                />
                              </div>
                              <button
                                type="submit"
                                disabled={rfidSubmitting}
                                className="col-span-3 sm:col-span-1 h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 disabled:opacity-50 text-white font-semibold text-xs cursor-pointer transition-colors"
                              >
                                {rfidSubmitting ? 'Submitting...' : 'Confirm & Submit QC'}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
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
          {/* {activeTab === 'query' && (
            <AccountRaiseQueryTab user={user} reservations={reservations} />
          )} */}

          {activeTab === 'support-requests' && (
            <AccountSupportRequestsTab user={user} />
          )}

          {activeTab === 'settings' && (
            <AccountSettingsTab user={user} />
          )}
        </section>
      </div>
      </div>
    </div>
  );
}
