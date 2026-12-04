import React, { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShoppingCart,
  Check,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Mail,
  Calendar,
  Layers,
  Sparkles,
  Info,
  RotateCw,
  Sliders,
  DollarSign,
  ChevronRight,
  Download,
  Loader2,
  Lock,
  LogIn,
  UserPlus,
  ArrowLeft,
  User,
  Wrench,
  TrendingUp,
  Eye,
  Fan,
  Flame,
  Snowflake,
  Wind,
  EyeOff,
  MapPin,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Pencil,
  X,
  Box
} from 'lucide-react';
import HvacModularVisualizer from '../components/hvac/HvacModularVisualizer';
import NoTechLogo from '../components/common/NoTechLogo';
import FloatingVideoPlayer from '../components/common/FloatingVideoPlayer';
import { COLOR_SWATCHES, COMPARTMENTS, TIME_SLOTS } from '../data/mockData';
import {
  DEFAULT_PRICING_OPTIONS,
  fetchPricingOptions,
  subscribePricingOptions,
  isActiveOption,
  getAirflowValue,
  findColorMeta,
} from '../lib/pricingOptionsService';
import { playSelectSound } from '../lib/soundEffects';
import {
  getFuelOptions,
  getSupportedVoltages,
  evaluatePreliminaryCompatibility,
} from '../config/compatibilityConfig';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { BRAND_ASSETS, HERO_BACKGROUNDS, PRODUCT_RENDERINGS } from '../config/assets';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

export default function BuyersPortalPage() {
  const { isDark } = useTheme();
  const { user, login, signup } = useAuth();
  const isCustomer = user?.role === 'customer';
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login'); // 'login' | 'signup'
  const [authModalSignupStep, setAuthModalSignupStep] = useState(1);
  const [authModalRole, setAuthModalRole] = useState('customer');
  const [authModalName, setAuthModalName] = useState('');
  const [authModalEmail, setAuthModalEmail] = useState('');
  const [authModalPassword, setAuthModalPassword] = useState('');
  const [authModalShowPassword, setAuthModalShowPassword] = useState(false);
  const [authModalError, setAuthModalError] = useState('');
  const [authModalLoading, setAuthModalLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Parse color from query string if present
  const queryParams = new URLSearchParams(location.search);
  const initialColor = queryParams.get('color') || COLOR_SWATCHES[0].hex;

  // Step state: 1: Selection, 2: Compatibility, 3: $200 Deposit & Confirmation
  const [currentStep, setCurrentStep] = useState(1);
  const [reservationConfirmed, setReservationConfirmed] = useState(false);
  const [maxStepReached, setMaxStepReached] = useState(1);
  const [stepNotice, setStepNotice] = useState(null);
  const [toastNotice, setToastNotice] = useState(null);

  useEffect(() => {
    setMaxStepReached((prev) => Math.max(prev, currentStep));
    setStepNotice(null);
    setToastNotice(null);
  }, [currentStep]);

  useEffect(() => {
    if (!toastNotice) return undefined;
    const timer = setTimeout(() => setToastNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [toastNotice]);

  // Configuration State (empty by default so user chooses their own options)
  const [informationSource, setInformationSource] = useState('');
  const [customInformationSource, setCustomInformationSource] = useState('');
  const resolvedInformationSource =
    informationSource === 'Other'
      ? customInformationSource.trim() || 'Other'
      : informationSource;
  const [installationEnvironment, setInstallationEnvironment] = useState('');
  const [tonnage, setTonnage] = useState('');
  const [configuration, setConfiguration] = useState(''); // Upflow, Downflow, Horizontal
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [selectedCompartment, setSelectedCompartment] = useState(1);
  const [colorTarget, setColorTarget] = useState('exterior'); // 'exterior' | 'compartment'
  const [compartmentColors, setCompartmentColors] = useState({
    1: initialColor,
    2: initialColor,
    3: initialColor,
    4: initialColor,
  });
  const [finishType, setFinishType] = useState('');
  const [textureType, setTextureType] = useState('');
  const [pricingOptions, setPricingOptions] = useState(DEFAULT_PRICING_OPTIONS);

  useEffect(() => {
    let active = true;
    const syncOptions = async () => {
      const latest = await fetchPricingOptions();
      if (active) setPricingOptions(latest);
    };
    syncOptions();

    const handleFocus = () => {
      syncOptions();
    };
    window.addEventListener('focus', handleFocus);
    const unsubscribe = subscribePricingOptions(syncOptions);

    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
      unsubscribe();
    };
  }, []);

  const activeTonnageTiers = (pricingOptions.tonnage_tiers || []).filter(isActiveOption);
  const activeAirflowConfigs = (pricingOptions.airflow_configurations || []).filter(isActiveOption);
  const activeColorSpectrum = (pricingOptions.color_spectrum || []).filter(isActiveOption);
  const tacticalColors = activeColorSpectrum.filter((c) => c.palette === 'Tactical');
  const architecturalColors = activeColorSpectrum.filter((c) => c.palette !== 'Tactical');
  const activeSurfaceFinishes = (pricingOptions.surface_finishes || []).filter(isActiveOption);
  const activePanelTextures = (pricingOptions.panel_textures || []).filter(isActiveOption);
  const activeInfoSources = (pricingOptions.information_sources || []).filter(isActiveOption);
  const activeEnvironments = (pricingOptions.installation_environments || []).filter(isActiveOption);
  const activeSwappableModules = (pricingOptions.swappable_modules || []).filter(isActiveOption);
  const activeFinancingPlans = (pricingOptions.financing_plans || []).filter(isActiveOption);

  const activeTargetColor =
    colorTarget === 'exterior'
      ? selectedColor
      : compartmentColors[selectedCompartment] || selectedColor;

  const handleApplyColor = (hex) => {
    if (colorTarget === 'exterior') {
      setSelectedColor(hex);
    } else {
      setCompartmentColors((prev) => ({
        ...prev,
        [selectedCompartment]: hex,
      }));
    }
  };
  const [customBays, setCustomBays] = useState({
    1: 'ECM Variable-Speed Blower (Standard)',
    2: 'Modular PTC Heating Core (Standard)',
    3: 'Microchannel R-454B Evaporator Coil (Standard)',
    4: '4-Season Continuous Roll MERV 13/16 Filter (Standard)'
  });

  // Compatibility State (preliminary, customer-reported, unselected by default)
  const [spaceAnswer, setSpaceAnswer] = useState('');
  const [fuelSource, setFuelSource] = useState('');
  const [voltage, setVoltage] = useState('');
  const [lineLength, setLineLength] = useState('');
  const [platformAnswer, setPlatformAnswer] = useState('');
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [step2Muted, setStep2Muted] = useState(() => {
    try {
      return localStorage.getItem('notech_step2_sound_muted') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleStep2Mute = () => {
    setStep2Muted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('notech_step2_sound_muted', String(next));
      } catch {}
      return next;
    });
  };

  const handleStep2Select = (setter, value) => {
    setter(value);
    if (!step2Muted) {
      playSelectSound();
    }
  };

  // Customer Contact for Reservation (Full Name & Email prefilled from logged-in account)
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrZip, setAddrZip] = useState('');
  const customerAddress = [addrStreet, addrLandmark, addrCity, addrState, addrZip]
    .map((v) => v.trim())
    .filter(Boolean)
    .join(', ');

  useEffect(() => {
    if (!user) return;
    if (user.name) setCustomerName((prev) => prev || user.name);
    if (user.email) setCustomerEmail((prev) => prev || user.email);
  }, [user]);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [queuePosition, setQueuePosition] = useState(null);
  const [createdReservationId, setCreatedReservationId] = useState(null);
  const [checkoutError, setCheckoutError] = useState('');

  // Confirmation Demo State
  const [batchNumber, setBatchNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('idle'); // 'idle' | 'processing' | 'success'
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);

  useEffect(() => {
    if (!authPromptOpen && !scheduleModalOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (authPromptOpen) document.body.classList.add('auth-modal-open');
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('auth-modal-open');
    };
  }, [authPromptOpen, scheduleModalOpen]);
  const [schedRegion, setSchedRegion] = useState('Dallas-Fort Worth Metro');
  const [schedDate, setSchedDate] = useState('2026-12-15');
  const [schedSlot, setSchedSlot] = useState(TIME_SLOTS[0]);
  const [schedSmsAlerts, setSchedSmsAlerts] = useState(true);
  const [schedEmailAlerts, setSchedEmailAlerts] = useState(true);

  const handleConfirmSchedule = async (e) => {
    e.preventDefault();
    const appointmentId = createdReservationId || `res-${Date.now()}`;
    if (supabase && createdReservationId) {
      try {
        await supabase
          .from('reservations')
          .update({
            scheduled_date: schedDate,
            installation_time_slot: schedSlot,
            region: schedRegion,
            status: 'Scheduled',
          })
          .eq('id', createdReservationId);
      } catch {
        // non-fatal: local confirmation still proceeds
      }
    }
    try {
      const formattedDate = new Date(`${schedDate}T12:00:00`).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });
      const storageKey = `notech_customer_reservations_${user?.email || 'guest'}`;
      const existing = JSON.parse(localStorage.getItem(storageKey) || '[]');
      const newAppt = {
        id: appointmentId,
        customer: customerName || user?.name || 'Customer',
        date: formattedDate,
        time: schedSlot,
        bay: `${tonnage} ${configuration} (${batchNumber || 'NT-2026'})`,
        status: 'Scheduled',
      };
      localStorage.setItem(storageKey, JSON.stringify([newAppt, ...existing]));
    } catch {
      // ignore storage errors
    }
    setScheduleModalOpen(false);
    navigate('/reservations/confirmed', {
      state: {
        appointmentId,
        selectedDate: schedDate,
        selectedSlot: schedSlot,
        selectedRegion: schedRegion,
        smsAlerts: schedSmsAlerts,
        emailAlerts: schedEmailAlerts,
      },
    });
  };

  // Calculate Pricing from Admin Dashboard options (with safe fallback)
  const selectedTonnageTier = activeTonnageTiers.find((t) => t.label === tonnage);
  const selectedAirflowObj = activeAirflowConfigs.find(
    (a) => getAirflowValue(a).toLowerCase() === (configuration || '').toLowerCase()
  );
  const currentBasePrice = Number(selectedTonnageTier?.basePrice) || 6500;
  const airflowSurchargePct = Number(selectedAirflowObj?.surcharge) || 0;
  const airflowSurchargeAmount = airflowSurchargePct > 0
    ? Math.round(currentBasePrice * (airflowSurchargePct / 100))
    : 0;
  const totalDemoPrice = currentBasePrice + airflowSurchargeAmount;
  const primaryFinancingPlan = activeFinancingPlans[0];
  const monthlyDemo = Number(selectedTonnageTier?.monthlyPrice) || Math.round(totalDemoPrice / (Number(primaryFinancingPlan?.durationMonths) || 24));

  const fuelOptions = getFuelOptions();
  const voltageOptions = [...getSupportedVoltages(tonnage), 'Not sure'];
  const compatibilityResult = evaluatePreliminaryCompatibility({
    tonnage,
    spaceAnswer,
    fuelSource,
    voltage,
    lineLength,
    platformAnswer,
  });

  const handleProcessDeposit = async (e) => {
    e.preventDefault();
    if (paymentStatus !== 'idle') return;
    setCheckoutError('');
    setPaymentStatus('processing');

    try {
      // Authorize payment before creating the reservation record
      await new Promise((resolve) => setTimeout(resolve, 900));
      let nextQueue = 148;
      let insertedId = null;

      if (isSupabaseConfigured && supabase && user?.id) {
        let { data: custRow } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!custRow?.id) {
          const { data: createdCust, error: custErr } = await supabase
            .from('customers')
            .upsert(
              {
                user_id: user.id,
                customer_code: `CUST-${user.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`,
                address: customerAddress.trim() || null,
                information_source: resolvedInformationSource || 'Homeowner',
                installation_environment: installationEnvironment || 'Closet',
              },
              { onConflict: 'user_id' }
            )
            .select('id')
            .single();
          if (custErr) throw custErr;
          custRow = createdCust;
        }

        const colorName =
          findColorMeta(selectedColor, activeColorSpectrum)?.name ||
          'Custom Color';

        const preliminaryCompatibility = {
          verification_status: 'customer-reported, unverified',
          submitted_at: new Date().toISOString(),
          step1_summary: {
            tonnage,
            configuration,
            installation_environment: installationEnvironment || 'Closet',
            color_code: selectedColor,
            color_name: colorName,
          },
          answers: {
            space_clearance: spaceAnswer,
            fuel_source: fuelSource,
            electrical_power: voltage,
            unit_distance: lineLength || 'Not provided (Optional)',
            support_platform: platformAnswer,
          },
          site_visit_items: compatibilityResult.siteVisitItems,
        };

        const baseReservationRow = {
          customer_id: custRow.id,
          customer_name: customerName.trim(),
          customer_email: customerEmail.trim(),
          customer_phone: customerPhone.trim() || null,
          address: customerAddress.trim() || null,
          region: schedRegion || 'Northern California Regional Hub',
          tonnage,
          configuration: configuration.includes('Configuration')
            ? configuration
            : `${configuration} Configuration`,
          color_code: selectedColor,
          color_name: colorName,
          information_source: resolvedInformationSource || 'Homeowner',
          installation_environment: installationEnvironment || 'Closet',
          production_stage: 'Reservation',
          production_progress: 0,
          fee_status: 'Paid',
          deposit_paid: 200,
          total_amount: totalDemoPrice,
          status: 'Queued',
        };

        let { data: insertedRes, error: resErr } = await supabase
          .from('reservations')
          .insert({
            ...baseReservationRow,
            preliminary_compatibility: preliminaryCompatibility,
          })
          .select('id, queue_position')
          .single();

        if (resErr && /preliminary_compatibility/i.test(resErr.message || '')) {
          ({ data: insertedRes, error: resErr } = await supabase
            .from('reservations')
            .insert(baseReservationRow)
            .select('id, queue_position')
            .single());
        }

        if (resErr) throw resErr;
        insertedId = insertedRes?.id || null;
        nextQueue = insertedRes?.queue_position || nextQueue;

        try {
          const existingReports = JSON.parse(
            localStorage.getItem('notech_preliminary_compatibility_reports') || '[]'
          );
          existingReports.unshift({
            reservation_id: insertedId,
            queue_position: nextQueue,
            customer_name: customerName.trim(),
            customer_email: customerEmail.trim(),
            address: customerAddress.trim() || null,
            ...preliminaryCompatibility,
          });
          localStorage.setItem(
            'notech_preliminary_compatibility_reports',
            JSON.stringify(existingReports.slice(0, 50))
          );
        } catch {}
      }

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 28);
      const options = { year: 'numeric', month: 'long', day: 'numeric' };

      setQueuePosition(nextQueue);
      setCreatedReservationId(insertedId);
      setBatchNumber('');
      setEstimatedDelivery(futureDate.toLocaleDateString('en-US', options));
      try {
        localStorage.setItem('notech_reservation_completed', 'true');
      } catch {}
      setPaymentStatus('success');

      setTimeout(() => {
        setPaymentStatus('idle');
        setReservationConfirmed(true);
        setCurrentStep(3);
      }, 900);
    } catch (err) {
      setPaymentStatus('idle');
      setCheckoutError(err?.message || 'Unable to save reservation. Please try again.');
    }
  };

  const isStep1Filled = Boolean(tonnage && configuration && selectedColor);
  const isStep2Filled = compatibilityResult.canContinue;
  const isStep3Filled = Boolean(
    customerName.trim() &&
    customerEmail.trim() &&
    customerPhone.trim() &&
    addrStreet.trim() &&
    addrCity.trim() &&
    addrState.trim() &&
    addrZip.trim()
  );

  const canNavigateToStep = (targetStep) => {
    if (reservationConfirmed && targetStep < 3) return false;
    if (targetStep <= currentStep) return true;
    if (targetStep === 2) return isStep1Filled;
    if (targetStep === 3) return maxStepReached >= 2 && isStep1Filled && isStep2Filled;
    return false;
  };

  const handleStepClick = (targetStep) => {
    if (!canNavigateToStep(targetStep)) {
      if (reservationConfirmed && targetStep < 3) {
        setStepNotice({
          title: 'Reservation Already Confirmed',
          message: `Your $200 deposit for Queue #${queuePosition || '—'} is locked in. To start a new unit configuration, click "Configure Another Unit" below.`,
        });
      } else if (targetStep === 3) {
        setStepNotice({
          title: 'Compatibility Check Required',
          message:
            'Please complete Step 2 (Check Compatibility) to verify your home electrical, fuel, and line-set specifications before proceeding to Reservation Checkout.',
        });
      } else if (targetStep === 2 && !isStep1Filled) {
        setStepNotice({
          title: 'System Configuration Incomplete',
          message:
            'Please select your unit tonnage, configuration, and finish in Step 1 before checking compatibility.',
        });
      }
      return;
    }

    if (targetStep >= 3 && !isCustomer) {
      setAuthPromptOpen(true);
      return;
    }

    setStepNotice(null);
    setCurrentStep(targetStep);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#212428] text-slate-900 dark:text-slate-100 transition-colors duration-200">

      {/* ===================== FULL-WIDTH CENTERED HERO SECTION WITH BACKGROUND IMAGE ===================== */}
      <section className="relative w-full bg-[#0B0C0E] text-white overflow-hidden border-b border-white/10 h-[400px] sm:h-[440px] lg:h-[480px] flex items-center justify-center">
        {/* Full-Width Background Image */}
        <div className="absolute inset-0 pointer-events-none">
          <img
            src={HERO_BACKGROUNDS.buyersHero}
            alt="No-Tech Systems Modular HVAC Unit"
            className="w-full h-full object-cover object-center"
          />
          {/* Clean uniform dark overlay matching reference banner for crisp centered text readability */}
          <div className="absolute inset-0 bg-black/55" />
        </div>

        {/* Centered Hero Content Container */}
        <div className="relative z-10 max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20 w-full flex flex-col items-center text-center">
          <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5 flex flex-col items-center">

            <motion.div
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-1.5"
            >
              <h1 className="text-3xl sm:text-5xl lg:text-5xl font-extrabold font-serif text-white tracking-tight leading-[1.12] drop-shadow-md">
                Buyers Portal
              </h1>
              <p className="text-lg sm:text-2xl font-bold text-[#E8DEC8] dark:text-[#C2B59B] tracking-tight drop-shadow-sm">
                Select. Customize. Reserve.
              </p>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl mx-auto drop-shadow-sm"
            >
              Configure your No-Tech HVAC system with real-time compatibility and pricing.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="pt-1 flex flex-wrap items-center justify-center gap-2.5"
            >
              <button
                onClick={() => {
                  setCurrentStep(1);
                  const el = document.getElementById('buyers-selection-area');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-xs transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                <span>Start Selection</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Main Page Content Body */}
      <motion.div
        id="buyers-selection-area"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12"
      >

        {/* Professional Validation Toaster */}
        {toastNotice && (
          <div
            role="alert"
            aria-live="assertive"
            className="fixed top-20 right-4 z-[60] max-w-sm w-[calc(100vw-2rem)] rounded-2xl border border-amber-300/80 dark:border-amber-500/35 bg-white/95 dark:bg-[#181A1E]/95 backdrop-blur-md shadow-[0_18px_40px_-12px_rgba(15,23,42,0.28)] p-3.5 flex items-start gap-3 animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-100/90 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/30 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {toastNotice.title}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                {toastNotice.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToastNotice(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Stepper Progress Badges (Moved out of Hero Section) */}
        <div className="mb-6 w-full">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs w-full">
            {[
              { num: 1, title: 'Customize System' },
              { num: 2, title: 'Check Compatibility' },
              { num: 3, title: 'Reservation Checkout' },
            ].map((s, idx) => {
              const isClickable = canNavigateToStep(s.num);
              const isCompleted = currentStep > s.num || (s.num === 3 && reservationConfirmed);
              return (
                <React.Fragment key={s.num}>
                  <div
                    onClick={() => handleStepClick(s.num)}
                    className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border transition-all ${currentStep === s.num && !isCompleted
                      ? 'bg-gradient-to-b from-[#8A8C61] to-[#74764E] text-white font-bold border-[#7E8056] shadow-[0_4px_12px_-4px_rgba(126,128,86,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] cursor-pointer'
                      : isCompleted
                        ? 'bg-[#7E8056]/15 backdrop-blur-md text-[#555845] dark:text-[#C2B59B] border-[#7E8056]/30 font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] hover:bg-[#7E8056]/25 cursor-pointer'
                        : isClickable
                          ? 'bg-white/80 dark:bg-white/[0.04] backdrop-blur-md text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:border-[#7E8056]/60 hover:bg-white dark:hover:bg-white/[0.08] cursor-pointer'
                          : 'bg-white/70 dark:bg-white/[0.03] backdrop-blur-md text-slate-400 dark:text-slate-500 border-slate-200/80 dark:border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] cursor-not-allowed opacity-70'
                      }`}
                  >
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${currentStep === s.num && !isCompleted ? 'bg-white text-slate-900' : isCompleted ? 'bg-[#7E8056] text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                      }`}>
                      {isCompleted ? '✓' : s.num}
                    </span>
                    <span className="whitespace-nowrap">{s.title}</span>
                  </div>
                  {idx < 2 && (
                    <div className="hidden sm:flex flex-1 items-center px-2" aria-hidden="true">
                      <div
                        className={`h-[2px] flex-1 rounded-full transition-colors ${currentStep > s.num
                          ? 'bg-[#7E8056]'
                          : 'bg-slate-300 dark:bg-white/20'
                          }`}
                      />
                      <ChevronRight
                        className={`w-4 h-4 -ml-2 flex-shrink-0 transition-colors ${currentStep > s.num
                          ? 'text-[#7E8056]'
                          : 'text-slate-400 dark:text-white/30'
                          }`}
                        strokeWidth={2.5}
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {stepNotice && (
            <div
              role="alert"
              className="mt-3 px-1 py-1.5 flex items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1 duration-200"
            >
              <div className="flex items-start sm:items-center gap-2 text-xs">
                <Lock className="w-3.5 h-3.5 text-[#7E8056] dark:text-[#C2B59B] flex-shrink-0 mt-0.5 sm:mt-0" />
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {stepNotice.title}:
                  </span>{' '}
                  {stepNotice.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStepNotice(null)}
                aria-label="Dismiss notice"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer flex-shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* ===================== STEP 1: SYSTEM SELECTION & CUSTOMIZATION ===================== */}
        {currentStep === 1 && (
          <div className="space-y-6">

            {/* Top Wide Card: System Selection Tool */}
            <div className="relative p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white/90 dark:bg-[#121315]/90 backdrop-blur-xl border border-slate-200/80 dark:border-white/20 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.9)] antialiased">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-200/80 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-xl bg-[#7E8056]/15 text-[#7E8056] dark:text-[#A4A77E] border border-[#7E8056]/20 shadow-2xs">
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">System Selection Tool</h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300">Configure your unit, finish, and modular bays</p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2.5 py-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Live Queue
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#7E8056] text-white font-mono text-xs font-bold tracking-tight">
                    #148
                  </span>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Dallas Metro
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">

                {/* Left Sticky Column: Live Interactive 3D Modular Visualizer */}
                <div className="lg:col-span-6 lg:sticky lg:top-24 w-full flex flex-col gap-3.5 z-10">
                  <HvacModularVisualizer
                    activeColor={selectedColor}
                    compartmentColors={compartmentColors}
                    finishType={finishType}
                    textureType={textureType}
                    selectedCompartment={selectedCompartment}
                    onSelectCompartment={(id) => {
                      setSelectedCompartment(id);
                      setColorTarget('compartment');
                    }}
                    isInteractive={true}
                    showLabels={true}
                  />

                  <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.04] backdrop-blur-md border border-slate-200/80 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300 dark:border-white/40 flex-shrink-0 shadow-2xs"
                        style={{ backgroundColor: selectedColor }}
                      />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {tonnage || 'Select Capacity'} • {configuration || 'Select Airflow'}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {finishType || 'Select Finish'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#6C6F4D] dark:text-[#A4A77E]">
                      Bay #{selectedCompartment} Selected
                    </span>
                  </div>
                </div>

                {/* Right Column: Clean Modern Configuration & Personalization Form */}
                <div className="lg:col-span-6 flex flex-col justify-start gap-2.5">

                  {/* 2x2 Configuration Selects */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                          Information source
                        </label>
                        <Select value={informationSource || undefined} onValueChange={setInformationSource}>
                          <SelectTrigger className="w-full h-8 text-xs rounded-lg bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                            <SelectValue placeholder="Select information source" />
                          </SelectTrigger>
                          <SelectContent>
                            {activeInfoSources.map((src) => (
                              <SelectItem key={src.id || src.label} value={src.label} className="text-xs">
                                {src.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                          Installation environment
                        </label>
                        <Select value={installationEnvironment || undefined} onValueChange={setInstallationEnvironment}>
                          <SelectTrigger className="w-full h-8 text-xs rounded-lg bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                            <SelectValue placeholder="Select installation environment" />
                          </SelectTrigger>
                          <SelectContent>
                            {activeEnvironments.map((env) => (
                              <SelectItem key={env.id || env.label} value={env.label} className="text-xs">
                                {env.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {informationSource === 'Other' && (
                        <div className="sm:col-span-2 space-y-1 rounded-xl border border-[#7E8056]/30 bg-[#7E8056]/[0.04] dark:bg-white/[0.03] p-2.5">
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                            Specify your role or source
                          </label>
                          <input
                            type="text"
                            value={customInformationSource}
                            onChange={(e) => setCustomInformationSource(e.target.value)}
                            placeholder="e.g., Facility Director, General Contractor, Developer"
                            className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-black/40 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 transition-all"
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                          Capacity
                        </label>
                        <Select value={tonnage || undefined} onValueChange={setTonnage}>
                          <SelectTrigger className="w-full h-8 text-xs rounded-lg bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                            <SelectValue placeholder="Select capacity" />
                          </SelectTrigger>
                          <SelectContent>
                            {activeTonnageTiers.map((tier) => (
                              <SelectItem key={tier.id || tier.label} value={tier.label} className="text-xs">
                                {tier.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                          Airflow configuration
                        </label>
                        <Select value={configuration || undefined} onValueChange={setConfiguration}>
                          <SelectTrigger className="w-full h-8 text-xs rounded-lg bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                            <SelectValue placeholder="Select airflow configuration" />
                          </SelectTrigger>
                          <SelectContent>
                            {activeAirflowConfigs.map((cfg) => {
                              const val = getAirflowValue(cfg);
                              const surchargeText = Number(cfg.surcharge) > 0 ? ` (+${cfg.surcharge}%)` : '';
                              return (
                                <SelectItem key={cfg.id || val} value={val} className="text-xs">
                                  {cfg.label}{surchargeText}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {informationSource === 'Homeowner' && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Info className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        <span>Not sure about sizing? Your assigned contractor checks ductwork and heat load on site.</span>
                      </p>
                    )}
                  </div>

                  {/* Color Card */}
                  <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        Color
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/10 text-[11px] font-medium text-slate-700 dark:text-slate-200 shadow-2xs">
                        <span
                          className="w-2 h-2 rounded-full border border-black/20 dark:border-white/20 flex-shrink-0"
                          style={{ backgroundColor: activeTargetColor }}
                        />
                        <span className="truncate max-w-[140px]">
                          {findColorMeta(activeTargetColor, activeColorSpectrum)?.name || activeTargetColor.toUpperCase()}
                        </span>
                      </span>
                    </div>

                    {/* Segmented Pill Toggle */}
                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-200/60 dark:bg-black/40">
                      <button
                        type="button"
                        onClick={() => setColorTarget('exterior')}
                        className={`py-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          colorTarget === 'exterior'
                            ? 'bg-white dark:bg-[#1E2024] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Exterior frame
                      </button>
                      <button
                        type="button"
                        onClick={() => setColorTarget('compartment')}
                        className={`py-1.5 px-2.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          colorTarget === 'compartment'
                            ? 'bg-white dark:bg-[#1E2024] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Compartment doors
                      </button>
                    </div>

                    {/* Bay Selector Pills when editing compartment doors */}
                    {colorTarget === 'compartment' && (
                      <div className="grid grid-cols-4 gap-1.5">
                        {COMPARTMENTS.map((comp) => (
                          <button
                            key={comp.id}
                            type="button"
                            onClick={() => setSelectedCompartment(comp.id)}
                            className={`py-1 px-2 rounded-lg text-[11px] font-semibold border transition-all flex items-center justify-center gap-1 cursor-pointer ${
                              selectedCompartment === comp.id
                                ? 'bg-white dark:bg-[#1E2024] border-[#7E8056] dark:border-[#A4A77E] text-slate-900 dark:text-white shadow-2xs'
                                : 'bg-white/60 dark:bg-black/20 border-slate-200/80 dark:border-white/10 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full border border-black/20 flex-shrink-0"
                              style={{ backgroundColor: compartmentColors[comp.id] }}
                            />
                            <span>Bay {comp.id}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Tactical Palette */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                        Tactical palette
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {tacticalColors.map((swatch) => {
                          const isSelected = activeTargetColor.toLowerCase() === swatch.hex.toLowerCase();
                          return (
                            <button
                              key={swatch.id || swatch.hex}
                              type="button"
                              onClick={() => handleApplyColor(swatch.hex)}
                              className={`w-6 h-6 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center ${
                                isSelected
                                  ? 'ring-2 ring-[#7E8056] dark:ring-[#C2B59B] ring-offset-2 ring-offset-slate-50 dark:ring-offset-[#121315] scale-105 shadow-sm'
                                  : 'hover:scale-105 border border-black/10 dark:border-white/10'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                              title={`${swatch.name}${swatch.code ? ` (${swatch.code})` : ''}`}
                              aria-label={`Select ${swatch.name}`}
                            >
                              {isSelected && (
                                <Check
                                  className="w-3 h-3"
                                  style={{ color: swatch.text || '#ffffff' }}
                                  strokeWidth={2.75}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Architectural Palette */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                        Architectural palette
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {architecturalColors.map((swatch) => {
                          const isSelected = activeTargetColor.toLowerCase() === swatch.hex.toLowerCase();
                          const isLight = swatch.text?.toLowerCase() === '#121417' || swatch.hex?.toLowerCase() === '#e8e9e7';
                          return (
                            <button
                              key={swatch.id || swatch.hex}
                              type="button"
                              onClick={() => handleApplyColor(swatch.hex)}
                              className={`w-6 h-6 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center ${
                                isSelected
                                  ? 'ring-2 ring-[#7E8056] dark:ring-[#C2B59B] ring-offset-2 ring-offset-slate-50 dark:ring-offset-[#121315] scale-105 shadow-sm'
                                  : 'hover:scale-105 border border-black/10 dark:border-white/10'
                              }`}
                              style={{ backgroundColor: swatch.hex }}
                              title={`${swatch.name}${swatch.code ? ` (${swatch.code})` : ''}`}
                              aria-label={`Select ${swatch.name || swatch.hex}`}
                            >
                              {isSelected && (
                                <Check
                                  className="w-3 h-3"
                                  style={{ color: swatch.text || (isLight ? '#1a1c1e' : '#ffffff') }}
                                  strokeWidth={2.75}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Full-width Custom Color Row */}
                    <label className="flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 cursor-pointer hover:border-[#7E8056] dark:hover:border-[#A4A77E] transition-colors">
                      <input
                        type="color"
                        value={activeTargetColor}
                        onChange={(e) => handleApplyColor(e.target.value)}
                        className="sr-only"
                        aria-label="Custom color"
                      />
                      <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-100">
                        Custom color
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase">
                          {activeTargetColor}
                        </span>
                        <span
                          className="w-4 h-4 rounded border border-black/15 dark:border-white/20 flex-shrink-0"
                          style={{ backgroundColor: activeTargetColor }}
                        />
                      </div>
                    </label>
                  </div>

                  {/* Surface finish & Panel texture */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                        Surface finish
                      </label>
                      <Select value={finishType || undefined} onValueChange={setFinishType}>
                        <SelectTrigger className="w-full h-8 text-xs rounded-lg bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                          <SelectValue placeholder="Select surface finish" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeSurfaceFinishes.map((f) => (
                            <SelectItem key={f.id || f.label} value={f.label} className="text-xs">
                              {f.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                        Panel texture
                      </label>
                      <Select value={textureType || undefined} onValueChange={setTextureType}>
                        <SelectTrigger className="w-full h-8 text-xs rounded-lg bg-white dark:bg-black/40 border-slate-200 dark:border-white/15">
                          <SelectValue placeholder="Select panel texture" />
                        </SelectTrigger>
                        <SelectContent>
                          {activePanelTextures.map((tex) => (
                            <SelectItem key={tex.id || tex.label} value={tex.label} className="text-xs">
                              {tex.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Swappable modules */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-900 dark:text-white block">
                      Swappable modules
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {activeSwappableModules.map((mod) => {
                        const iconMap = { Fan, Flame, Snowflake, Wind, Box };
                        const ModIcon = iconMap[mod.iconName] || Box;
                        const label = (mod.shortName || mod.name || '').replace(/\s*Compartment$/i, '');
                        const isSelected = selectedCompartment === mod.id;
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => setSelectedCompartment(mod.id)}
                            className={`px-3 py-1.5 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 ${
                              isSelected
                                ? 'bg-[#7E8056]/10 dark:bg-[#A4A77E]/15 border-[#7E8056] dark:border-[#A4A77E] text-slate-900 dark:text-white font-semibold shadow-2xs'
                                : 'bg-white dark:bg-black/30 border-slate-200/90 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/25'
                            }`}
                          >
                            <ModIcon
                              className={`w-3.5 h-3.5 flex-shrink-0 ${
                                isSelected
                                  ? 'text-[#7E8056] dark:text-[#A4A77E]'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            />
                            <span className="text-[11px] truncate">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

              </div>

              {/* Card Bottom Footer: Note & Right-Aligned Next CTA */}
              <div className="pt-3.5 mt-4 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Deposit &amp; pricing breakdown shown at Step 3 checkout.
                </p>
                <button
                  onClick={() => {
                    const missing = [];
                    if (!informationSource) missing.push('Information source');
                    if (informationSource === 'Other' && !customInformationSource.trim()) {
                      missing.push('Role / source specification');
                    }
                    if (!installationEnvironment) missing.push('Installation environment');
                    if (!tonnage) missing.push('Capacity');
                    if (!configuration) missing.push('Airflow configuration');
                    if (!finishType) missing.push('Surface finish');
                    if (!textureType) missing.push('Panel texture');

                    if (missing.length > 0) {
                      setToastNotice({
                        id: Date.now(),
                        title: 'Complete Required Selections',
                        message: `Please select ${missing.join(', ')} before continuing.`,
                      });
                      return;
                    }
                    setStepNotice(null);
                    setToastNotice(null);
                    setCurrentStep(2);
                  }}
                  className="w-full sm:w-auto h-9 px-6 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-xs shadow-[0_6px_18px_-6px_rgba(126,128,86,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer sm:ml-auto"
                >
                  <span>Next →</span>
                </button>
              </div>
            </div>

          </div>
        )}

        {/* ===================== STEP 2: PRELIMINARY COMPATIBILITY CHECKER ===================== */}
        {currentStep === 2 && (() => {
          const step2Checklist = [
            { num: 1, label: 'Space & Clearance', done: Boolean(spaceAnswer) },
            { num: 2, label: 'Fuel Source', done: Boolean(fuelSource) },
            { num: 3, label: 'Electrical Power', done: Boolean(voltage) },
            { num: 4, label: 'Unit Distance (Optional)', done: Boolean(lineLength), optional: true },
            { num: 5, label: 'Support Platform', done: Boolean(platformAnswer) },
          ];
          const firstPendingIdx = step2Checklist.findIndex((s) => !s.done && !s.optional);

          return (
          <div className="w-full antialiased font-['Inter','Roboto',system-ui,-apple-system,sans-serif]">
            <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/20 shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-12">

              {/* LEFT VERTICAL STEPPER RAIL (matching form reference) */}
              <div className="lg:col-span-3 bg-slate-50/85 dark:bg-white/[0.025] border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  {/* Upper-left Back Button */}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white hover:bg-slate-100 dark:bg-white/10 dark:hover:bg-white/15 border border-slate-200/80 dark:border-white/15 active:scale-95 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                    >
                      ← Back
                    </button>
                  </div>

                  {/* Title */}
                  <div className="space-y-1">
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                      Check Compatibility
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      Preliminary check — final verification is done on site by your contractor.
                    </p>
                  </div>

                  {/* Vertical Progress List (Desktop) */}
                  <div className="hidden lg:block space-y-0">
                    {step2Checklist.map((item, idx) => {
                      const isActive = idx === firstPendingIdx;
                      const isLast = idx === step2Checklist.length - 1;
                      return (
                        <div key={item.num} className="flex items-start gap-3">
                          <div className="flex flex-col items-center">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                                item.done
                                  ? 'bg-[#7E8056] text-white'
                                  : isActive
                                    ? 'bg-white dark:bg-[#121315] border-2 border-[#7E8056] text-[#7E8056] dark:text-[#A4A77E]'
                                    : 'bg-slate-200/80 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {item.done ? <Check className="w-3.5 h-3.5" strokeWidth={2.75} /> : item.num}
                            </div>
                            {!isLast && (
                              <div
                                className={`w-px h-4 my-0.5 ${
                                  item.done ? 'bg-[#7E8056]/60' : 'bg-slate-200 dark:bg-white/10'
                                }`}
                              />
                            )}
                          </div>
                          <span
                            className={`pt-1 text-xs font-semibold ${
                              item.done || isActive
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Read-Only Step 1 Summary + Edit + Live Queue */}
                <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-[10.5px] text-slate-400 dark:text-slate-500">
                      Your System
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#6C6F4D] dark:text-[#C2B59B] hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-slate-700 dark:text-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Capacity</span>
                      <span className="font-semibold">{tonnage || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Airflow</span>
                      <span className="font-semibold">{configuration || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Environment</span>
                      <span className="font-semibold">{installationEnvironment || '—'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Color</span>
                      <span className="font-semibold inline-flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/30 flex-shrink-0"
                          style={{ backgroundColor: selectedColor }}
                        />
                        <span className="truncate">
                          {findColorMeta(selectedColor, activeColorSpectrum)?.name || 'Custom'}
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
                    <span>Live Queue</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#7E8056] text-white font-mono font-bold text-[10.5px]">
                      #148
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Dallas Metro</span>
                  </div>
                </div>
              </div>

              {/* RIGHT CLEAN FORM AREA */}
              <div className="lg:col-span-9 p-5 sm:p-7 flex flex-col justify-between gap-4">
                <div className="flex-1 flex flex-col justify-between divide-y divide-slate-200/70 dark:divide-white/10">
                  {/* 1. Space */}
                  <div className="pb-3.5 space-y-2.5">
                    <h3 className="text-base sm:text-[15.5px] font-semibold text-[#212121] dark:text-white leading-snug tracking-[-0.01em]">
                      <span className="font-mono text-xs text-[#7E8056] dark:text-[#A4A77E] mr-2">01</span>
                      Is there enough room around the unit to install it and service it later?
                    </h3>
                    <div
                      role="radiogroup"
                      aria-label="Space around unit"
                      className="flex flex-wrap gap-2"
                    >
                      {['Yes, there is enough room', 'Not sure, I need a site visit'].map((opt) => {
                        const selected = spaceAnswer === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => handleStep2Select(setSpaceAnswer, opt)}
                            className={`h-8 px-3 py-1 rounded-lg border text-sm sm:text-[13px] font-medium transition-all cursor-pointer inline-flex items-center gap-2 ${
                              selected
                                ? 'bg-gradient-to-b from-[#8A8C61] to-[#74764E] border-[#7E8056] text-white shadow-[0_4px_12px_-4px_rgba(126,128,86,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]'
                                : 'bg-white/80 dark:bg-white/[0.04] backdrop-blur-md border-slate-200/90 dark:border-white/15 text-slate-800 dark:text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:border-[#7E8056]/60 hover:bg-white dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            <span
                              className={`w-3 h-3 rounded-full border-[1.5px] flex items-center justify-center flex-shrink-0 ${
                                selected ? 'border-white' : 'border-slate-400 dark:border-slate-500'
                              }`}
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Fuel */}
                  <div className="py-3.5 space-y-2.5">
                    <h3 className="text-base sm:text-[15.5px] font-semibold text-[#212121] dark:text-white leading-snug tracking-[-0.01em]">
                      <span className="font-mono text-xs text-[#7E8056] dark:text-[#A4A77E] mr-2">02</span>
                      What fuel will the system use?
                    </h3>
                    <div
                      role="radiogroup"
                      aria-label="Fuel source"
                      className="flex flex-wrap gap-2"
                    >
                      {fuelOptions.map((opt) => {
                        const selected = fuelSource === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => handleStep2Select(setFuelSource, opt)}
                            className={`h-8 px-3 py-1 rounded-lg border text-sm sm:text-[13px] font-medium transition-all cursor-pointer inline-flex items-center gap-2 ${
                              selected
                                ? 'bg-gradient-to-b from-[#8A8C61] to-[#74764E] border-[#7E8056] text-white shadow-[0_4px_12px_-4px_rgba(126,128,86,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]'
                                : 'bg-white/80 dark:bg-white/[0.04] backdrop-blur-md border-slate-200/90 dark:border-white/15 text-slate-800 dark:text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:border-[#7E8056]/60 hover:bg-white dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            <span
                              className={`w-3 h-3 rounded-full border-[1.5px] flex items-center justify-center flex-shrink-0 ${
                                selected ? 'border-white' : 'border-slate-400 dark:border-slate-500'
                              }`}
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Electrical power */}
                  <div className="py-3.5 space-y-2.5">
                    <h3 className="text-base sm:text-[15.5px] font-semibold text-[#212121] dark:text-white leading-snug tracking-[-0.01em]">
                      <span className="font-mono text-xs text-[#7E8056] dark:text-[#A4A77E] mr-2">03</span>
                      What type of electrical power is available at the installation area?
                    </h3>
                    <div
                      role="radiogroup"
                      aria-label="Electrical power"
                      className="flex flex-wrap gap-2"
                    >
                      {voltageOptions.map((opt) => {
                        const selected = voltage === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => handleStep2Select(setVoltage, opt)}
                            className={`h-8 px-3 py-1 rounded-lg border text-sm sm:text-[13px] font-medium transition-all cursor-pointer inline-flex items-center gap-2 ${
                              selected
                                ? 'bg-gradient-to-b from-[#8A8C61] to-[#74764E] border-[#7E8056] text-white shadow-[0_4px_12px_-4px_rgba(126,128,86,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]'
                                : 'bg-white/80 dark:bg-white/[0.04] backdrop-blur-md border-slate-200/90 dark:border-white/15 text-slate-800 dark:text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:border-[#7E8056]/60 hover:bg-white dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            <span
                              className={`w-3 h-3 rounded-full border-[1.5px] flex items-center justify-center flex-shrink-0 ${
                                selected ? 'border-white' : 'border-slate-400 dark:border-slate-500'
                              }`}
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Distance between indoor and outdoor units (optional) */}
                  <div className="py-3.5 space-y-2.5">
                    <h3 className="text-base sm:text-[15.5px] font-semibold text-[#212121] dark:text-white leading-snug tracking-[-0.01em]">
                      <span className="font-mono text-xs text-[#7E8056] dark:text-[#A4A77E] mr-2">04</span>
                      Roughly how far will the indoor unit be from the outdoor unit?{' '}
                      <span className="text-xs font-medium text-slate-400 dark:text-slate-500">(Optional)</span>
                    </h3>
                    <div
                      role="radiogroup"
                      aria-label="Distance between indoor and outdoor units"
                      className="flex flex-wrap gap-2"
                    >
                      {['Under 80 ft', 'Over 80 ft', 'Not sure'].map((opt) => {
                        const selected = lineLength === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => handleStep2Select(setLineLength, opt)}
                            className={`h-8 px-3 py-1 rounded-lg border text-sm sm:text-[13px] font-medium transition-all cursor-pointer inline-flex items-center gap-2 ${
                              selected
                                ? 'bg-gradient-to-b from-[#8A8C61] to-[#74764E] border-[#7E8056] text-white shadow-[0_4px_12px_-4px_rgba(126,128,86,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]'
                                : 'bg-white/80 dark:bg-white/[0.04] backdrop-blur-md border-slate-200/90 dark:border-white/15 text-slate-800 dark:text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:border-[#7E8056]/60 hover:bg-white dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            <span
                              className={`w-3 h-3 rounded-full border-[1.5px] flex items-center justify-center flex-shrink-0 ${
                                selected ? 'border-white' : 'border-slate-400 dark:border-slate-500'
                              }`}
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5. Support platform */}
                  <div className="pt-3.5 space-y-2.5">
                    <h3 className="text-base sm:text-[15.5px] font-semibold text-[#212121] dark:text-white leading-snug tracking-[-0.01em]">
                      <span className="font-mono text-xs text-[#7E8056] dark:text-[#A4A77E] mr-2">05</span>
                      Will the unit sit on a strong, level platform made of 2&apos;x6&apos; wood or equivalent steel?
                    </h3>
                    <div
                      role="radiogroup"
                      aria-label="Support platform"
                      className="flex flex-wrap gap-2"
                    >
                      {['Yes', 'No, I need help with this', 'Not sure'].map((opt) => {
                        const selected = platformAnswer === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => handleStep2Select(setPlatformAnswer, opt)}
                            className={`h-8 px-3 py-1 rounded-lg border text-sm sm:text-[13px] font-medium transition-all cursor-pointer inline-flex items-center gap-2 ${
                              selected
                                ? 'bg-gradient-to-b from-[#8A8C61] to-[#74764E] border-[#7E8056] text-white shadow-[0_4px_12px_-4px_rgba(126,128,86,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]'
                                : 'bg-white/80 dark:bg-white/[0.04] backdrop-blur-md border-slate-200/90 dark:border-white/15 text-slate-800 dark:text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:border-[#7E8056]/60 hover:bg-white dark:hover:bg-white/[0.08]'
                            }`}
                          >
                            <span
                              className={`w-3 h-3 rounded-full border-[1.5px] flex items-center justify-center flex-shrink-0 ${
                                selected ? 'border-white' : 'border-slate-400 dark:border-slate-500'
                              }`}
                            >
                              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Form Result & Continue Footer */}
                <div className="pt-3 border-t border-slate-200/80 dark:border-white/10">
                  {compatibilityResult.status === 'compatible' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                        <p className="text-base sm:text-xs font-medium text-slate-900 dark:text-white">
                          Looks good! Your selection appears compatible. Our installer will confirm everything on site.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isCustomer) {
                            setAuthPromptOpen(true);
                            return;
                          }
                          setStepNotice(null);
                          setCurrentStep(3);
                        }}
                        className="w-full sm:w-auto h-9 px-6 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-base sm:text-xs shadow-sm transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {compatibilityResult.status === 'site_visit' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Info className="w-4 h-4 text-[#6C6F4D] dark:text-[#C2B59B] flex-shrink-0" />
                        <p className="text-base sm:text-xs font-medium text-slate-700 dark:text-slate-200">
                          Feel free to continue — we&apos;ll verify any unsure details on site.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isCustomer) {
                            setAuthPromptOpen(true);
                            return;
                          }
                          setStepNotice(null);
                          setCurrentStep(3);
                        }}
                        className="w-full sm:w-auto h-9 px-6 rounded-lg bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-base sm:text-xs shadow-sm transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {compatibilityResult.status === 'unsupported' && (
                    <div className="p-3.5 rounded-xl bg-red-50/90 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <p className="text-base sm:text-xs font-semibold text-red-800 dark:text-red-200">
                            One of your choices is not supported by this model
                          </p>
                          <ul className="list-disc pl-4 space-y-0.5 text-sm sm:text-xs text-red-700 dark:text-red-300">
                            {compatibilityResult.unsupportedReasons.map((reason) => (
                              <li key={reason}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="w-full sm:w-auto h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 font-semibold text-base sm:text-xs transition-all inline-flex items-center justify-center cursor-pointer flex-shrink-0"
                      >
                        Change my selection
                      </button>
                    </div>
                  )}

                  {compatibilityResult.status === 'incomplete' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-sm sm:text-xs text-slate-500 dark:text-slate-400">
                        Please answer questions 01, 02, 03, and 05 above to continue.
                      </p>
                      <button
                        type="button"
                        disabled
                        className="w-full sm:w-auto h-9 px-6 rounded-lg bg-[#7E8056]/40 text-white font-semibold text-base sm:text-xs cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
          );
        })()}

        {/* ===================== STEP 3: DEPOSIT PROCESSING ($200 FEE) ===================== */}
        {currentStep === 3 && !reservationConfirmed && (
          <div className="w-full">
            <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/25 space-y-5 shadow-md">
              {/* Top-left Back Button */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 active:scale-95 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                >
                  ← Back
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#7E8056]/15 text-[#7E8056] dark:text-[#A4A77E]">
                    <CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold font-serif text-slate-900 dark:text-white">Deposit Processing</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Secure your real-time production queue position</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#7E8056]/10 border border-[#7E8056]/25">
                  <span className="text-xs uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">Reservation Fee</span>
                  <span className="text-base font-bold text-[#7E8056] dark:text-[#C2B59B] font-mono">$200.00</span>
                </div>
              </div>

              <form onSubmit={handleProcessDeposit} className="space-y-5">
                {checkoutError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/50 text-xs text-red-700 dark:text-red-300 font-medium">
                    {checkoutError}
                  </div>
                )}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                  {/* Left: Customer & Payment Form */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">Full Name:</label>
                        <input
                          type="text"
                          required
                          placeholder="Enter your full name"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">Email Address:</label>
                        <input
                          type="email"
                          required
                          placeholder="you@example.com"
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          className="w-full bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">Phone Number:</label>
                        <input
                          type="tel"
                          required
                          placeholder="(555) 000-0000"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                        />
                      </div>
                      <div className="sm:col-span-2 rounded-2xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#7E8056] dark:text-[#C2B59B]" />
                            <span>Installation Property Address</span>
                          </label>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Site Dispatch &amp; Delivery
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                              House No. / Building / Street *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g., 420 Oakwood Ave, Apt 4B"
                              value={addrStreet}
                              onChange={(e) => setAddrStreet(e.target.value)}
                              className="w-full bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                              Area / Landmark (Optional)
                            </label>
                            <input
                              type="text"
                              placeholder="e.g., Near Central Park"
                              value={addrLandmark}
                              onChange={(e) => setAddrLandmark(e.target.value)}
                              className="w-full bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                              City *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="City"
                              value={addrCity}
                              onChange={(e) => setAddrCity(e.target.value)}
                              className="w-full bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                              State *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="State"
                              value={addrState}
                              onChange={(e) => setAddrState(e.target.value)}
                              className="w-full bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                              ZIP / Pincode *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="ZIP / Pincode"
                              value={addrZip}
                              onChange={(e) => setAddrZip(e.target.value)}
                              className="w-full bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Payment Method Card UI */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-white/10">
                        <span className="font-bold text-slate-900 dark:text-white flex items-center gap-2 text-xs uppercase tracking-wider">
                          <span className="w-6 h-6 rounded-lg bg-[#7E8056]/15 text-[#7E8056] dark:text-[#C2B59B] flex items-center justify-center">
                            <CreditCard className="w-3.5 h-3.5" />
                          </span>
                          <span>Payment Method</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10.5px] px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <Lock className="w-2.5 h-2.5" />
                          256-Bit SSL Encrypted
                        </span>
                      </div>

                      <div className="grid grid-cols-12 gap-3 text-xs">
                        <div className="col-span-12 sm:col-span-6 space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                              Card Number
                            </label>
                            <span className="text-[9.5px] font-bold tracking-wider text-slate-400">
                              VISA · MC · AMEX
                            </span>
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={19}
                              placeholder="1234 5678 9012 3456"
                              value={cardNumber}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                                setCardNumber(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
                              }}
                              className="w-full bg-white dark:bg-black/40 border border-slate-200 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl pl-3.5 pr-10 py-2 font-mono text-slate-900 dark:text-white outline-none transition-all"
                            />
                            <CreditCard className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        <div className="col-span-6 sm:col-span-3 space-y-1">
                          <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                            Expiration
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={5}
                            placeholder="MM/YY"
                            value={cardExpiry}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                              setCardExpiry(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
                            }}
                            className="w-full bg-white dark:bg-black/40 border border-slate-200 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white text-center outline-none transition-all"
                          />
                        </div>

                        <div className="col-span-6 sm:col-span-3 space-y-1">
                          <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                            CVC
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            autoComplete="off"
                            placeholder="123"
                            value={cardCvc}
                            onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            className="w-full bg-white dark:bg-black/40 border border-slate-200 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white text-center outline-none transition-all"
                          />
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        <span>Only the $200 refundable reservation deposit is authorized today.</span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Selected System Summary Card */}
                  <div className="lg:col-span-5">
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider pb-2.5 border-b border-slate-200/80 dark:border-white/10">
                        Order Configuration Summary
                      </h3>
                      <div className="space-y-2.5 text-xs">
                        <div className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                          <span>Selected Model:</span>
                          <span className="font-bold text-slate-900 dark:text-white text-right">No-Tech Modular {tonnage} ({configuration})</span>
                        </div>
                        <div className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                          <span>Architectural Finish:</span>
                          <span className="font-semibold text-[#7E8056] dark:text-[#C2B59B] flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-white/30 inline-block" style={{ backgroundColor: selectedColor }} />
                            {findColorMeta(selectedColor, activeColorSpectrum)?.name || selectedColor.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                          <span>Fuel & Voltage:</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">{fuelSource} • {voltage}</span>
                        </div>
                        <div className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                          <span>Estimated Total:</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">${totalDemoPrice.toLocaleString()}</span>
                        </div>
                        {activeFinancingPlans.length > 0 && (
                          <div className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                            <span>Financing Available:</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 text-right">
                              From ${monthlyDemo}/mo ({primaryFinancingPlan?.name || `${primaryFinancingPlan?.durationMonths || 24}-Mo`})
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between gap-2 text-slate-600 dark:text-slate-300 pt-2.5 border-t border-slate-200/80 dark:border-white/10">
                          <span>Deposit Status:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 text-right">100% Refundable prior to dispatch</span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Bottom Navigation Actions */}
                <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                  <button
                    type="submit"
                    disabled={paymentStatus !== 'idle'}
                    className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] disabled:opacity-70 disabled:cursor-wait active:scale-95 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
                  >
                    {paymentStatus !== 'idle' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{paymentStatus === 'success' ? 'Payment Confirmed!' : 'Processing $200.00...'}</span>
                      </>
                    ) : (
                      <span>Pay $200 Reservation Fee & Confirm →</span>
                    )}
                  </button>
                </div>
              </form>

            </div>
          </div>
        )}

        {/* ===================== STEP 3 POST-PAYMENT CONFIRMATION ===================== */}
        {currentStep === 3 && reservationConfirmed && (
          <div className="w-full animate-in fade-in zoom-in-95">
            <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/25 space-y-6 shadow-md">

              {/* Clean Flipkart-Style Open Confirmation Header (No Card) */}
              <div className="pb-4 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Check className="w-5 h-5" strokeWidth={2.75} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold font-serif text-slate-900 dark:text-white leading-tight">
                      Reservation Confirmed!
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      $200 deposit recorded • Queued in production pipeline
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-slate-500 dark:text-slate-400">Queue</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#7E8056] text-white font-mono font-bold">
                      #{queuePosition || '—'}
                    </span>
                  </div>
                  {batchNumber && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <span className="text-slate-500 dark:text-slate-400">Batch</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-[#C2B59B]">{batchNumber}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Clean Flipkart-Style Open Circular Order Tracker (No Card) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#7E8056] dark:text-[#A4A77E]" />
                    Production Status
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Stage 1: Reservation
                  </span>
                </div>

                {/* 4-Stage Circular Stepper */}
                <div className="relative pt-1">
                  {/* Connecting Track (Desktop) */}
                  <div className="hidden sm:block absolute top-[22px] left-[12.5%] right-[12.5%] h-0.5 bg-slate-200 dark:bg-white/10" aria-hidden="true">
                    <div className="h-full w-1/3 bg-gradient-to-r from-emerald-500 to-[#7E8056] rounded-full" />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative z-10">
                    {[
                      { num: 1, title: 'Reservation', sub: '$200 Paid', status: 'done' },
                      { num: 2, title: 'Assembly & Pre-Calibration', sub: '4-Bay Build', status: 'active' },
                      { num: 3, title: 'Quality Check', sub: 'Compliance & RFID', status: 'upcoming' },
                      { num: 4, title: 'Ready', sub: 'Install Window', status: 'upcoming' },
                    ].map((stage) => (
                      <div key={stage.num} className="flex flex-col items-center text-center gap-2">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                            stage.status === 'done'
                              ? 'bg-emerald-500 text-white shadow-sm ring-4 ring-emerald-500/15'
                              : stage.status === 'active'
                                ? 'bg-white dark:bg-[#181A1D] text-[#7E8056] dark:text-[#A4A77E] border-2 border-[#7E8056] dark:border-[#A4A77E] ring-4 ring-[#7E8056]/15 shadow-xs'
                                : 'bg-white dark:bg-[#181A1D] text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-white/15'
                          }`}
                        >
                          {stage.status === 'done' ? (
                            <Check className="w-4 h-4" strokeWidth={2.75} />
                          ) : stage.status === 'active' ? (
                            <span className="w-2.5 h-2.5 rounded-full bg-[#7E8056] dark:bg-[#A4A77E] animate-pulse" />
                          ) : (
                            <span>{stage.num}</span>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <p
                            className={`text-xs font-semibold leading-snug ${
                              stage.status === 'upcoming'
                                ? 'text-slate-500 dark:text-slate-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {stage.title}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {stage.sub}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Email Preview Section (PDF Requirement) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#7E8056] dark:text-[#C2B59B]" />
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Confirmation Email Preview
                    </h3>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300 font-mono">
                    Sent to: {customerEmail}
                  </span>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 pb-2.5">
                    <img
                      src={BRAND_ASSETS.wordmarkLogo}
                      alt="No-Tech HVAC"
                      className={`h-7 w-auto object-contain ${isDark ? 'invert hue-rotate-180 brightness-110' : ''}`}
                    />
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-white dark:bg-black/40 border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-300">
                      Queue Ref: #{queuePosition || '—'}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-900 dark:text-white">Dear {customerName},</p>
                  <p>
                    Thank you for securing your No-Tech Modular HVAC System ({tonnage}, {configuration}).
                    Your $200 refundable reservation fee has been processed and logged at queue position <strong className="font-mono text-slate-900 dark:text-white">#{queuePosition || '—'}</strong>.
                  </p>
                  <div className="p-3.5 bg-white dark:bg-black/35 border border-slate-200/80 dark:border-white/10 rounded-xl grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs font-mono">
                    <div>• Unit Configuration: {tonnage} - {configuration}</div>
                    <div>• Front-Panel Finish: {findColorMeta(selectedColor, activeColorSpectrum)?.name || selectedColor.toUpperCase()}</div>
                    <div>• Information Source: {resolvedInformationSource}</div>
                    <div>• Installation Environment: {installationEnvironment}</div>
                    <div>• Service Address: {customerAddress}</div>
                    <div>• Installation Scheduling: Scheduled Later (Post-Production)</div>
                    <div className="sm:col-span-2">• Quality Enforcement Authority: No-Tech HVAC Compliance Team</div>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">
                    We will notify you via email and SMS once your unit completes bay assembly and compliance QC so you can select your installation window.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                <button
                  onClick={() => {
                    setReservationConfirmed(false);
                    setQueuePosition(null);
                    setBatchNumber('');
                    setMaxStepReached(1);
                    setStepNotice(null);
                    setCurrentStep(1);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 active:scale-95 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                >
                  Configure Another Unit
                </button>
                <Link
                  to="/account?tab=reservations"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white text-xs font-semibold shadow-sm transition-all"
                >
                  <span>View Reservation</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

            </div>
          </div>
        )}

      </motion.div>

      {/* ===================== REALISTIC PAYMENT PROCESSING & SUCCESS MODAL ===================== */}
      {paymentStatus !== 'idle' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/25 p-6 sm:p-7 shadow-2xl text-center space-y-4">
            {paymentStatus === 'processing' ? (
              <>
                <div className="w-14 h-14 rounded-full bg-[#7E8056]/15 border border-[#7E8056]/30 flex items-center justify-center mx-auto">
                  <Loader2 className="w-7 h-7 text-[#7E8056] dark:text-[#A4A77E] animate-spin" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold font-serif text-slate-900 dark:text-white">
                    Processing $200.00 Deposit
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Authorizing card ending in <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">4242</span> and reserving your production queue position...
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center mx-auto animate-in zoom-in-95">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold font-serif text-emerald-700 dark:text-emerald-400">
                    Payment Successful!
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your <strong className="text-slate-900 dark:text-white">$200.00</strong> reservation deposit is confirmed. Batch{' '}
                    <span className="font-mono font-bold text-[#7E8056] dark:text-[#A4A77E]">{batchNumber}</span> assigned.
                  </p>
                </div>
              </>
            )}
            <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
              <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>256-Bit Encrypted Payment Gateway</span>
            </div>
          </div>
        </div>
      )}
      {/* Inline Login / Sign Up Modal matching LoginPage / SignupPage Card UI */}
      {authPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in overflow-y-auto">
          {!user ? (
            <div className="relative z-10 w-full max-w-md lg:max-w-5xl rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#141619] border border-slate-200/90 dark:border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.45)] my-auto">
              <button
                type="button"
                onClick={() => {
                  setAuthPromptOpen(false);
                  setAuthModalError('');
                }}
                className="absolute top-3.5 right-3.5 z-20 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Left Side: Architectural Visual (desktop only) */}
              <div className="hidden lg:block lg:col-span-6 relative lg:min-h-[520px] bg-[#141619] overflow-hidden">
                <img
                  src={HERO_BACKGROUNDS.authSignupSide}
                  alt="Modular HVAC Mechanical System"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />

                <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end">
                  <div className="space-y-2">
                    <h2 className="text-2xl sm:text-3xl font-bold font-sans text-white leading-tight">
                      {authModalTab === 'login' ? (
                        <>
                          Precision Climate Control, Verified at{' '}
                          <span className="text-[#A4A77E]">Every Step.</span>
                        </>
                      ) : (
                        <>
                          Built for Buyers, Contractors &amp;{' '}
                          <span className="text-[#A4A77E]">Partners.</span>
                        </>
                      )}
                    </h2>
                    <p className="text-xs text-slate-200 leading-relaxed max-w-xs">
                      Your system configuration is saved — sign in or create an account to complete your $200 reservation.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Side: Clean Form matching LoginPage / SignupPage */}
              <div className="lg:col-span-6 p-7 sm:p-10 lg:px-10 lg:py-10 min-h-[520px] flex flex-col justify-start text-slate-900 dark:text-white">
                <div
                  key={`${authModalTab}-${authModalSignupStep}`}
                  className="w-full max-w-[380px] mx-auto space-y-5 animate-in fade-in duration-200"
                >
                  <div className="space-y-1 text-center">
                    <h2 className="text-2xl sm:text-3xl font-bold font-sans text-slate-900 dark:text-white tracking-tight">
                      {authModalTab === 'login' ? 'Sign In' : 'Sign Up'}
                    </h2>
                    <p className="text-[13px] text-slate-500 dark:text-slate-300 leading-relaxed">
                      {authModalTab === 'login'
                        ? 'Enter your email and password to access your portal.'
                        : 'Choose your account role to unlock tailored portal access.'}
                    </p>
                  </div>

                  <form
                    autoComplete="off"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (authModalLoading) return;
                      if (authModalTab === 'signup' && authModalSignupStep === 1) {
                        setAuthModalError('');
                        setAuthModalSignupStep(2);
                        return;
                      }
                      setAuthModalError('');
                      setAuthModalLoading(true);
                      try {
                        const res =
                          authModalTab === 'login'
                            ? await login({ email: authModalEmail, password: authModalPassword })
                            : await signup({
                                name: authModalName,
                                email: authModalEmail,
                                password: authModalPassword,
                                role: authModalRole,
                              });

                        if (!res?.ok) {
                          setAuthModalError(res?.error || 'Authentication failed. Please try again.');
                          return;
                        }

                        if (res.user?.role && res.user.role !== 'customer') {
                          setAuthModalError('Only Customer accounts can complete a unit reservation.');
                          return;
                        }

                        setAuthPromptOpen(false);
                        setAuthModalPassword('');
                        setAuthModalSignupStep(1);
                        setCurrentStep(3);
                      } finally {
                        setAuthModalLoading(false);
                      }
                    }}
                    className="space-y-3.5"
                  >
                    {authModalTab === 'login' || authModalSignupStep === 1 ? (
                      <>
                        <div className="space-y-3.5">
                          {authModalTab === 'signup' && (
                            <div className="space-y-1">
                              <label className="text-slate-700 dark:text-slate-200 text-xs font-medium block">
                                Full Name
                              </label>
                              <input
                                type="text"
                                required
                                autoComplete="name"
                                placeholder="David Vance"
                                value={authModalName}
                                onChange={(e) => setAuthModalName(e.target.value)}
                                className="w-full h-9 rounded-full px-4 bg-slate-50 dark:bg-black/35 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs outline-none focus:ring-2 focus:ring-[#7E8056]/40"
                              />
                            </div>
                          )}

                          <div className="space-y-1">
                            <label className="text-slate-700 dark:text-slate-200 text-xs font-medium block">
                              Email Address
                            </label>
                            <input
                              type="email"
                              required
                              autoComplete="off"
                              placeholder="name@company.com"
                              value={authModalEmail}
                              onChange={(e) => setAuthModalEmail(e.target.value)}
                              className="w-full h-9 rounded-full px-4 bg-slate-50 dark:bg-black/35 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs outline-none focus:ring-2 focus:ring-[#7E8056]/40"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-slate-700 dark:text-slate-200 text-xs font-medium block">
                              Password
                            </label>
                            <div className="relative">
                              <input
                                type={authModalShowPassword ? 'text' : 'password'}
                                required
                                minLength={6}
                                autoComplete="new-password"
                                placeholder={authModalTab === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                                value={authModalPassword}
                                onChange={(e) => setAuthModalPassword(e.target.value)}
                                className="w-full h-9 rounded-full px-4 pr-10 bg-slate-50 dark:bg-black/35 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs outline-none focus:ring-2 focus:ring-[#7E8056]/40"
                              />
                              <button
                                type="button"
                                onClick={() => setAuthModalShowPassword(!authModalShowPassword)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                                aria-label="Toggle password visibility"
                              >
                                {authModalShowPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                            {authModalTab === 'login' && (
                              <div className="flex justify-end pt-0.5">
                                <Link
                                  to="/help"
                                  onClick={() => setAuthPromptOpen(false)}
                                  className="text-[11px] font-medium text-[#7E8056] dark:text-[#C2B59B] hover:underline"
                                >
                                  Need help?
                                </Link>
                              </div>
                            )}
                          </div>

                          {authModalError && (
                            <div
                              role="alert"
                              className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-200"
                            >
                              {authModalError}
                            </div>
                          )}
                        </div>

                        <div className="pt-1 space-y-3">
                          <button
                            type="submit"
                            disabled={authModalLoading}
                            className="w-full h-9 rounded-full bg-[#7E8056] hover:bg-[#8E9167] text-white font-semibold text-xs shadow-md cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            {authModalTab === 'login' ? (
                              <>
                                <LogIn className="w-3.5 h-3.5" />
                                <span>{authModalLoading ? 'Signing In...' : 'Sign In'}</span>
                              </>
                            ) : (
                              <>
                                <span>Next</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>

                          <div className="flex items-center justify-center gap-1.5 text-xs whitespace-nowrap">
                            <span className="text-slate-500 dark:text-slate-300">
                              {authModalTab === 'login' ? 'New to Local Industries?' : 'Already have an account?'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setAuthModalTab(authModalTab === 'login' ? 'signup' : 'login');
                                setAuthModalSignupStep(1);
                                setAuthModalError('');
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-[#7E8056] dark:text-[#C2B59B] underline hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              <span>{authModalTab === 'login' ? 'Create an account' : 'Sign in'}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>

                          {authModalTab === 'login' && (
                            <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 space-y-2">
                              <p className="text-[11px] font-medium text-center text-slate-500 dark:text-slate-400">
                                Quick Fill Demo Credentials
                              </p>
                              <div className="flex items-center justify-center gap-2 flex-wrap">
                                {[
                                  { label: 'Customer', email: 'testcustomer@gmail.com', pass: 'Test@123' },
                                ].map((demo) => (
                                  <button
                                    key={demo.label}
                                    type="button"
                                    onClick={() => {
                                      setAuthModalEmail(demo.email);
                                      setAuthModalPassword(demo.pass);
                                      setAuthModalError('');
                                    }}
                                    className="py-1 px-3 rounded-full border border-[#7E8056]/45 bg-[#7E8056]/10 hover:bg-[#7E8056] hover:text-white hover:border-[#7E8056] dark:bg-[#7E8056]/15 dark:border-[#A4A77E]/40 dark:hover:bg-[#7E8056] text-[11px] font-semibold text-[#4E5034] dark:text-[#D5D8BA] transition-all cursor-pointer"
                                  >
                                    {demo.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Step 2 of Sign Up: Select Account Role */}
                        <div className="space-y-2">
                          <label className="text-slate-700 dark:text-slate-200 text-xs font-medium block text-center">
                            How would you like to get started?
                          </label>
                          <div className="space-y-2">
                            {[
                              { id: 'customer', label: 'Customer', icon: User },
                              { id: 'contractor', label: 'Contractor', icon: Wrench },
                              { id: 'investor', label: 'Investor', icon: TrendingUp },
                            ].map((role) => {
                              const Icon = role.icon;
                              const isActive = authModalRole === role.id;
                              return (
                                <button
                                  key={role.id}
                                  type="button"
                                  onClick={() => setAuthModalRole(role.id)}
                                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
                                    isActive
                                      ? 'bg-[#7E8056]/10 border-[#7E8056] text-slate-900 dark:text-white shadow-xs'
                                      : 'bg-slate-50 dark:bg-black/35 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#7E8056]/50'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5">
                                    <span
                                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                                        isActive
                                          ? 'bg-[#7E8056] text-white'
                                          : 'bg-slate-200/70 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                                      }`}
                                    >
                                      <Icon className="w-3.5 h-3.5" />
                                    </span>
                                    <span>{role.label}</span>
                                  </span>
                                  <span
                                    className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                      isActive
                                        ? 'border-[#7E8056] bg-[#7E8056]'
                                        : 'border-slate-300 dark:border-white/25'
                                    }`}
                                  >
                                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {authModalError && (
                            <div
                              role="alert"
                              className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-200"
                            >
                              {authModalError}
                            </div>
                          )}
                        </div>

                        <div className="pt-1 space-y-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={authModalLoading}
                              onClick={() => setAuthModalSignupStep(1)}
                              className="h-9 rounded-full px-4 border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                              <span>Back</span>
                            </button>

                            <button
                              type="submit"
                              disabled={authModalLoading}
                              className="flex-1 h-9 rounded-full bg-[#7E8056] hover:bg-[#8E9167] text-white font-semibold text-xs shadow-md cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{authModalLoading ? 'Creating Account...' : 'Create Account'}</span>
                            </button>
                          </div>

                          <div className="flex items-center justify-center gap-1.5 text-xs whitespace-nowrap">
                            <span className="text-slate-500 dark:text-slate-300">Already have an account?</span>
                            <button
                              type="button"
                              onClick={() => {
                                setAuthModalTab('login');
                                setAuthModalSignupStep(1);
                                setAuthModalError('');
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-[#7E8056] dark:text-[#C2B59B] underline hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              <span>Sign in</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </form>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#181A1D] border border-slate-200 dark:border-white/15 rounded-2xl max-w-md w-full p-6 text-slate-900 dark:text-slate-100 shadow-2xl relative text-center space-y-4">
              <button
                type="button"
                onClick={() => setAuthPromptOpen(false)}
                className="absolute top-3.5 right-3.5 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="w-11 h-11 rounded-2xl bg-[#7E8056]/15 text-[#7E8056] dark:text-[#A4A77E] flex items-center justify-center mx-auto border border-[#7E8056]/25">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold font-serif text-slate-900 dark:text-white">
                  Customer Account Required
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Only Customer accounts can complete a $200 unit reservation payment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthPromptOpen(false)}
                className="px-5 py-2 rounded-full border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===================== INSTALLATION SCHEDULING MODAL FORM ===================== */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white dark:bg-[#16181B] border border-slate-200 dark:border-white/15 rounded-2xl max-w-2xl w-full p-5 sm:p-6 text-slate-900 dark:text-slate-100 shadow-2xl relative max-h-[90vh] overflow-y-auto space-y-5">
            <button
              type="button"
              onClick={() => setScheduleModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Close scheduling modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3 pr-8">
              <div className="w-10 h-10 rounded-xl bg-[#7E8056] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold font-serif text-slate-900 dark:text-white">
                  Schedule Your Installation
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Batch <strong className="font-mono text-[#7E8056] dark:text-[#A4A77E]">{batchNumber}</strong> • Choose your territory, preferred date, and 3-hour arrival window.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmSchedule} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                    Service Territory
                  </label>
                  <Select value={schedRegion} onValueChange={setSchedRegion}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select territory" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Dallas-Fort Worth Metro">Dallas-Fort Worth Metro</SelectItem>
                      <SelectItem value="Austin / Round Rock Metro">Austin / Round Rock Metro</SelectItem>
                      <SelectItem value="Houston Greater Metro">Houston Greater Metro</SelectItem>
                      <SelectItem value="San Antonio Metro">San Antonio Metro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                    Installation Date
                  </label>
                  <input
                    type="date"
                    required
                    value={schedDate}
                    min="2026-11-25"
                    max="2027-04-30"
                    onChange={(e) => setSchedDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-black/60 border border-slate-300 dark:border-white/15 focus:border-[#7E8056] rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white font-mono outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Available 3-Hour Arrival Windows
                  </label>
                  <span className="text-xs text-[#7E8056] dark:text-[#A4A77E] font-medium">8 Official Slots</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSchedSlot(slot)}
                      className={`p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${schedSlot === slot
                          ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-sm'
                          : 'bg-slate-50 dark:bg-black/40 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#7E8056]/60'
                        }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 space-y-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={schedSmsAlerts}
                    onChange={(e) => setSchedSmsAlerts(e.target.checked)}
                    className="rounded accent-[#7E8056] w-4 h-4"
                  />
                  <span>Receive real-time technician GPS arrival &amp; dispatch SMS updates</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={schedEmailAlerts}
                    onChange={(e) => setSchedEmailAlerts(e.target.checked)}
                    className="rounded accent-[#7E8056] w-4 h-4"
                  />
                  <span>Receive production milestone alerts &amp; No-Tech Compliance Team logs</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] text-white text-xs font-semibold shadow-md cursor-pointer"
                >
                  Confirm Schedule →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Persistent Floating Demo Video Player during customization */}
      <FloatingVideoPlayer initialMode="floating" />
    </div>
  );
}
