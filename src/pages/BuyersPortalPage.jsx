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
  EyeOff,
  X
} from 'lucide-react';
import HvacModularVisualizer from '../components/hvac/HvacModularVisualizer';
import LocalMechanicalLogo from '../components/common/LocalMechanicalLogo';
import NoTechLogo from '../components/common/NoTechLogo';
import FloatingVideoPlayer from '../components/common/FloatingVideoPlayer';
import { COLOR_SWATCHES, COMPARTMENTS, TIME_SLOTS } from '../data/mockData';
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

  // Step state: 1: Selection, 2: Compatibility, 3: $200 Deposit, 4: Confirmation
  const [currentStep, setCurrentStep] = useState(1);
  const [maxStepReached, setMaxStepReached] = useState(1);
  const [stepNotice, setStepNotice] = useState(null);

  useEffect(() => {
    setMaxStepReached((prev) => Math.max(prev, currentStep));
    setStepNotice(null);
  }, [currentStep]);

  // Configuration State
  const [informationSource, setInformationSource] = useState('Homeowner');
  const [installationEnvironment, setInstallationEnvironment] = useState('Closet');
  const [tonnage, setTonnage] = useState('3.0 Ton');
  const [configuration, setConfiguration] = useState('Upflow'); // Upflow, Downflow, Horizontal
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [selectedCompartment, setSelectedCompartment] = useState(1);
  const [colorTarget, setColorTarget] = useState('exterior'); // 'exterior' | 'compartment'
  const [compartmentColors, setCompartmentColors] = useState({
    1: initialColor,
    2: initialColor,
    3: initialColor,
    4: initialColor,
  });
  const [finishType, setFinishType] = useState('Matte Powder-Coat');
  const [textureType, setTextureType] = useState('Smooth');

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

  // Compatibility State
  const [fuelSource, setFuelSource] = useState('Natural Gas');
  const [voltage, setVoltage] = useState('208/230V Single-Phase');
  const [lineLength, setLineLength] = useState('Under 80 ft');
  const [clearanceConfirmed, setClearanceConfirmed] = useState(true);
  const [structuralCheck, setStructuralCheck] = useState(true);

  // Customer Contact for Reservation (entered fresh at checkout)
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');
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

  // Calculate Demo Pricing
  const basePrices = {
    '2.0 Ton': 3800,
    '2.5 Ton': 4100,
    '3.0 Ton': 4500,
    '3.5 Ton': 4900,
    '4.0 Ton': 5300,
    '5.0 Ton': 5900,
  };
  const currentBasePrice = basePrices[tonnage] || 4500;
  const modularCompPrice = 1400; // demo
  const installationDemoEstimate = 850; // demo
  const totalDemoPrice = currentBasePrice + modularCompPrice + installationDemoEstimate;
  const monthlyDemo = Math.round(totalDemoPrice / 48);

  // Line size recommendation per PDF rules
  const getLineSetNotice = () => {
    if (tonnage === '2.0 Ton' || tonnage === '2.5 Ton' || tonnage === '3.0 Ton') {
      if (lineLength === 'Over 80 ft') {
        return 'Travel exceeds 80 ft: Increased to 7/8" x 3/8" copper per PDF specs.';
      }
      return 'Standard run (<80 ft): 3/4" x 3/8" copper per PDF specs.';
    } else {
      if (lineLength === 'Over 80 ft') {
        return 'Travel exceeds 80 ft: Increased to 1" x 3/8" copper per PDF specs.';
      }
      return 'Standard run (<80 ft): 7/8" x 3/8" copper per PDF specs.';
    }
  };

  const handleProcessDeposit = async (e) => {
    e.preventDefault();
    if (paymentStatus !== 'idle') return;
    setCheckoutError('');
    setPaymentStatus('processing');

    try {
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
                information_source: informationSource || 'Homeowner',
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
          COLOR_SWATCHES.find((c) => c.hex.toLowerCase() === selectedColor.toLowerCase())?.name ||
          'Custom Color';

        const { data: insertedRes, error: resErr } = await supabase
          .from('reservations')
          .insert({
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
            information_source: informationSource || 'Homeowner',
            installation_environment: installationEnvironment || 'Closet',
            production_stage: 'Reservation',
            production_progress: 0,
            fee_status: 'Paid',
            deposit_paid: 200,
            total_amount: totalDemoPrice,
            status: 'Pending Deposit',
          })
          .select('id, queue_position')
          .single();

        if (resErr) throw resErr;
        insertedId = insertedRes?.id || null;
        nextQueue = insertedRes?.queue_position || nextQueue;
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
        setCurrentStep(4);
      }, 900);
    } catch (err) {
      setPaymentStatus('idle');
      setCheckoutError(err?.message || 'Unable to save reservation. Please try again.');
    }
  };

  const isStep1Filled = Boolean(tonnage && configuration && selectedColor);
  const isStep2Filled = Boolean(fuelSource && voltage && lineLength);
  const isStep3Filled = Boolean(
    customerName.trim() &&
    customerEmail.trim() &&
    customerPhone.trim() &&
    customerAddress.trim()
  );

  const canNavigateToStep = (targetStep) => {
    if (targetStep <= currentStep) return true;
    if (targetStep === 2) return isStep1Filled;
    if (targetStep === 3) return maxStepReached >= 2 && isStep1Filled && isStep2Filled;
    if (targetStep === 4) return Boolean(queuePosition || batchNumber);
    return false;
  };

  const handleStepClick = (targetStep) => {
    if (!canNavigateToStep(targetStep)) {
      if (targetStep === 3) {
        setStepNotice({
          title: 'Compatibility Check Required',
          message:
            'Please complete Step 2 (Check Compatibility) to verify your home electrical, fuel, and line-set specifications before proceeding to Reservation Checkout.',
        });
      } else if (targetStep === 4) {
        setStepNotice({
          title: 'Reservation Deposit Required',
          message:
            maxStepReached < 3
              ? 'Please complete Steps 1–3 and submit your $200 refundable reservation deposit before viewing your Confirmation & Production Queue.'
              : 'Please complete your $200 refundable reservation payment in Step 3 to unlock your Confirmation, Production Batch Number, and Queue Number.',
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

        {/* Stepper Progress Badges (Moved out of Hero Section) */}
        <div className="mb-6 w-full">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs w-full">
            {[
              { num: 1, title: '1. Customize System' },
              { num: 2, title: '2. Check Compatibility' },
              { num: 3, title: '3. Reservation Checkout' },
              { num: 4, title: '4. Get Confirmation' }
            ].map((s, idx) => {
              const isClickable = canNavigateToStep(s.num);
              return (
                <React.Fragment key={s.num}>
                  <div
                    onClick={() => handleStepClick(s.num)}
                    className={`flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border transition-all ${currentStep === s.num
                      ? 'bg-[#7E8056] text-white font-bold border-[#7E8056] shadow-sm cursor-pointer'
                      : currentStep > s.num
                        ? 'bg-[#7E8056]/15 text-[#7E8056] dark:text-[#C2B59B] border-[#7E8056]/30 font-semibold hover:bg-[#7E8056]/25 cursor-pointer'
                        : isClickable
                          ? 'bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-white/15 hover:border-[#7E8056]/60 hover:bg-[#7E8056]/10 cursor-pointer'
                          : 'bg-slate-50 dark:bg-white/5 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-white/10 cursor-not-allowed opacity-60'
                      }`}
                  >
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${currentStep === s.num ? 'bg-white text-slate-900' : currentStep > s.num ? 'bg-[#7E8056] text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                      }`}>
                      {currentStep > s.num ? '✓' : s.num}
                    </span>
                    <span className="whitespace-nowrap">{s.title}</span>
                  </div>
                  {idx < 3 && (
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
              className="mt-4 p-3.5 sm:px-4 sm:py-3 rounded-xl border border-[#7E8056]/40 bg-[#FAF7F2] dark:bg-[#181A1D] flex items-start justify-between gap-3 shadow-sm animate-in fade-in slide-in-from-top-1 duration-200"
            >
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#7E8056]/15 text-[#7E8056] dark:text-[#C2B59B] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Lock className="w-3.5 h-3.5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {stepNotice.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {stepNotice.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStepNotice(null)}
                aria-label="Dismiss notice"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* ===================== STEP 1: SYSTEM SELECTION & CUSTOMIZATION ===================== */}
        {currentStep === 1 && (
          <div className="space-y-6">

            {/* Top Wide Card: System Selection Tool & Pricing Breakdown */}
            <div className="p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/25 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#7E8056]/15 text-[#7E8056] dark:text-[#A4A77E]">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold font-serif text-slate-900 dark:text-white">System Selection Tool</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Select capacity, airflow orientation, and exterior finish</p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#7E8056]/10 dark:bg-[#A4A77E]/15 border border-[#7E8056]/30 dark:border-[#A4A77E]/30 text-xs font-semibold text-[#6C6F4D] dark:text-[#C2B59B]">
                  <span className="w-2 h-2 rounded-full bg-[#7E8056] dark:bg-[#A4A77E] animate-pulse" />
                  <span>Current Allocation Queue: <strong className="font-mono text-slate-900 dark:text-white">#142</strong> in your region</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

                {/* Left Sticky Column: Live Interactive 3D Modular Visualizer */}
                <div className="lg:col-span-6 lg:sticky lg:top-24 w-full flex flex-col gap-4 z-10">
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

                  <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span
                        className="w-3 h-3 rounded-full border border-slate-300 dark:border-white/40 flex-shrink-0"
                        style={{ backgroundColor: selectedColor }}
                      />
                      <span className="font-semibold text-slate-900 dark:text-white">{tonnage} • {configuration}</span>
                      <span className="text-slate-400">•</span>
                      <span>{finishType}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#7E8056] dark:text-[#A4A77E]">
                      Bay #{selectedCompartment} Selected
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7E8056] dark:bg-[#A4A77E] animate-pulse" />
                      <span>Real-time Queue Position: <strong className="text-slate-700 dark:text-slate-200">#148 Dallas Metro</strong></span>
                    </p>
                    <button
                      onClick={() => setCurrentStep(2)}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-xs shadow-md transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Next: Check Compatibility →</span>
                    </button>
                  </div>
                </div>

                {/* Right Scrolling Column: System Configuration & Personalization Controls */}
                <div className="lg:col-span-6 flex flex-col justify-start gap-4">

                  {/* Configuration Controls */}
                  <div className="space-y-4">
                    {/* Information Source & Installation Environment */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Information Source */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                          Information Source
                        </label>
                        <Select value={informationSource} onValueChange={setInformationSource}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Who sized this system?" />
                          </SelectTrigger>
                          <SelectContent>
                            {[
                              'Homeowner',
                              'Licensed HVAC Contractor',
                              'Builder',
                              'Architect / Engineer',
                              'Property Manager',
                              'Other',
                            ].map((src) => (
                              <SelectItem key={src} value={src}>
                                {src}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Installation Environment */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                          Installation Environment
                        </label>
                        <Select value={installationEnvironment} onValueChange={setInstallationEnvironment}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select environment" />
                          </SelectTrigger>
                          <SelectContent>
                            {[
                              'Closet',
                              'Attic',
                              'Basement',
                              'Roof',
                              'Mechanical Room',
                              'Crawlspace',
                            ].map((env) => (
                              <SelectItem key={env} value={env}>
                                {env}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Helpful Sizing Note for Homeowners */}
                    {informationSource === 'Homeowner' && (
                      <div className="p-3.5 rounded-xl bg-[#7E8056]/10 dark:bg-[#A4A77E]/10 border border-[#7E8056]/25 dark:border-[#A4A77E]/25 text-sm text-slate-700 dark:text-slate-200 flex items-start gap-2.5 leading-relaxed">
                        <Info className="w-4 h-4 text-[#7E8056] dark:text-[#A4A77E] flex-shrink-0 mt-1" />
                        <span>
                          No worries if you are unsure of exact sizing — your Authorized No-Tech HVAC Contractor will verify ductwork and heat-load calculations during the site survey.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* HVAC Tonnage */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                          HVAC Tonnage
                        </label>
                        <Select value={tonnage} onValueChange={setTonnage}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select capacity" />
                          </SelectTrigger>
                          <SelectContent>
                            {['2.0 Ton', '2.5 Ton', '3.0 Ton', '3.5 Ton', '4.0 Ton', '5.0 Ton'].map((t) => (
                              <SelectItem key={t} value={t}>
                                {t} Capacity
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Configuration */}
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                          Configuration
                        </label>
                        <Select value={configuration} onValueChange={setConfiguration}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select configuration" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Upflow">Upflow (Basement / Closet)</SelectItem>
                            <SelectItem value="Downflow">Downflow (Attic / Rooftop)</SelectItem>
                            <SelectItem value="Horizontal">Horizontal (Crawlspace / Ceiling)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                          Color Personalization
                        </label>
                        <span className="text-sm font-mono text-[#7E8056] dark:text-[#C2B59B] font-semibold">
                          {COLOR_SWATCHES.find(c => c.hex === activeTargetColor)?.name || activeTargetColor.toUpperCase()}
                        </span>
                      </div>

                      {/* Target Selector: Exterior Frame vs Compartment Doors */}
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-black/40 border border-slate-200/80 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => setColorTarget('exterior')}
                          className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${colorTarget === 'exterior'
                              ? 'bg-[#7E8056] text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                          Exterior Frame
                        </button>
                        <button
                          type="button"
                          onClick={() => setColorTarget('compartment')}
                          className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${colorTarget === 'compartment'
                              ? 'bg-[#7E8056] text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                          Compartment Door
                        </button>
                      </div>

                      {/* Bay Selector Pills when editing a compartment door */}
                      {colorTarget === 'compartment' && (
                        <div className="grid grid-cols-4 gap-1.5">
                          {COMPARTMENTS.map((comp) => (
                            <button
                              key={comp.id}
                              type="button"
                              onClick={() => setSelectedCompartment(comp.id)}
                              className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${selectedCompartment === comp.id
                                  ? 'bg-[#7E8056]/15 border-[#7E8056] text-[#555845] dark:text-[#C2B59B]'
                                  : 'bg-white dark:bg-black/30 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                                }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-black/20 flex-shrink-0"
                                style={{ backgroundColor: compartmentColors[comp.id] }}
                              />
                              <span>Bay {comp.id}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Official Military Swatches */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                            Military &amp; Tactical Palette
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/10 text-[11px] font-semibold text-slate-700 dark:text-slate-200 shadow-2xs">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/20 flex-shrink-0"
                              style={{ backgroundColor: activeTargetColor }}
                            />
                            <span className="truncate max-w-[140px]">
                              {COLOR_SWATCHES.find((s) => s.hex.toLowerCase() === activeTargetColor.toLowerCase())?.name || activeTargetColor.toUpperCase()}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap">
                          {COLOR_SWATCHES.map((swatch) => {
                            const isSelected = activeTargetColor.toLowerCase() === swatch.hex.toLowerCase();
                            return (
                              <button
                                key={swatch.id}
                                type="button"
                                onClick={() => handleApplyColor(swatch.hex)}
                                className={`group relative w-9 h-9 rounded-full transition-all duration-200 cursor-pointer flex items-center justify-center ${isSelected
                                    ? 'ring-2 ring-[#7E8056] dark:ring-[#C2B59B] ring-offset-2 ring-offset-[#FAF7F2] dark:ring-offset-[#121315] scale-105 shadow-md'
                                    : 'hover:scale-105 hover:ring-2 hover:ring-slate-300 dark:hover:ring-white/30 shadow-xs'
                                  }`}
                                style={{
                                  backgroundColor: swatch.hex,
                                  boxShadow: isSelected
                                    ? 'inset 0 2px 4px rgba(255,255,255,0.22), 0 4px 10px rgba(0,0,0,0.18)'
                                    : 'inset 0 1px 2px rgba(255,255,255,0.2)',
                                }}
                                title={`${swatch.name} (${swatch.tag})`}
                                aria-label={`Select ${swatch.name}`}
                              >
                                {isSelected && (
                                  <Check
                                    className="w-4 h-4 drop-shadow-xs"
                                    style={{ color: swatch.textHex || '#ffffff' }}
                                    strokeWidth={2.75}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Architectural Grid + Custom Color Wheel */}
                      <div className="p-3 rounded-xl bg-white/80 dark:bg-black/35 border border-slate-200/80 dark:border-white/10 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 block">
                            Architectural Grid
                          </span>
                          <div className="flex items-center gap-2 flex-wrap">
                            {['#1A2226', '#2E3A40', '#4A555C', '#8C969E', '#E2E4E6', '#CA481D', '#2F4858', '#5E503F'].map((hex) => {
                              const isSelected = activeTargetColor.toLowerCase() === hex.toLowerCase();
                              return (
                                <button
                                  key={hex}
                                  type="button"
                                  onClick={() => handleApplyColor(hex)}
                                  className={`w-7 h-7 rounded-lg border border-black/15 dark:border-white/15 transition-all duration-150 cursor-pointer flex items-center justify-center ${isSelected
                                      ? 'ring-2 ring-[#7E8056] dark:ring-[#C2B59B] ring-offset-1 ring-offset-white dark:ring-offset-[#121315] scale-105 shadow-sm'
                                      : 'hover:scale-105 hover:border-slate-400 dark:hover:border-white/40'
                                    }`}
                                  style={{
                                    backgroundColor: hex,
                                    boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.18)',
                                  }}
                                  title={`Architectural ${hex}`}
                                  aria-label={`Select color ${hex}`}
                                >
                                  {isSelected && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <label className="group flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#1C1F24] border border-slate-200/90 dark:border-white/15 cursor-pointer hover:border-[#7E8056] dark:hover:border-[#A4A77E] hover:shadow-sm transition-all self-start sm:self-auto">
                          <input
                            type="color"
                            value={activeTargetColor}
                            onChange={(e) => handleApplyColor(e.target.value)}
                            className="sr-only"
                            aria-label="Custom Color Wheel"
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-black/15 dark:border-white/20 shadow-xs flex-shrink-0 group-hover:rotate-45 transition-transform duration-300"
                            style={{
                              background:
                                'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                            }}
                          />
                          <div className="flex flex-col leading-tight">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              Color Wheel
                            </span>
                            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase">
                              {activeTargetColor}
                            </span>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Finish & Texture Toggles */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-2">
                        <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                          Surface Finish
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {['Matte Powder-Coat', 'Textured Industrial', 'Satin', 'Weather-Shield Gloss'].map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => setFinishType(f)}
                              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border text-left transition-all cursor-pointer truncate ${finishType === f
                                  ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-xs'
                                  : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#7E8056]/50'
                                }`}
                              title={f}
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                          Panel Texture
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {['Smooth', 'Brushed Metal', 'Micro-Grain', 'Knurled'].map((tex) => (
                            <button
                              key={tex}
                              type="button"
                              onClick={() => setTextureType(tex)}
                              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border text-left transition-all cursor-pointer truncate ${textureType === tex
                                  ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-xs'
                                  : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#7E8056]/50'
                                }`}
                              title={tex}
                            >
                              {tex}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Included 4 Modular Compartments */}
                    <div className="space-y-2.5 pt-1">
                      <label className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 block">
                        4 Hot-Swappable Modular Compartments
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {COMPARTMENTS.map((comp) => (
                          <div
                            key={comp.id}
                            className="p-3 rounded-xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                Bay {comp.id}: {comp.shortName}
                              </span>
                              <span className="text-xs font-mono text-[#7E8056] dark:text-[#A4A77E] flex-shrink-0">
                                {comp.swapTime}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                              {customBays[comp.id]}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Real-Time Queue Position Card (Replaces early Pricing Breakdown) */}
                  <div className="p-5 rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-3">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/80 dark:border-white/10">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                        Real-Time Queue Position
                      </h3>
                      <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-[#7E8056]/15 dark:bg-[#A4A77E]/20 border border-[#7E8056]/30 text-[#6C6F4D] dark:text-[#C2B59B] font-semibold">
                        <span className="w-2 h-2 rounded-full bg-[#7E8056] dark:bg-[#A4A77E] animate-pulse" />
                        Live Allocation
                      </span>
                    </div>

                    <p className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      You are <span className="font-mono text-[#7E8056] dark:text-[#A4A77E]">#148</span> in line for the Dallas Metro production allocation.
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Full pricing breakdown and refundable reservation deposit are presented at Step 3 checkout.
                    </p>
                  </div>

                </div>

              </div>
            </div>

          </div>
        )}

        {/* ===================== STEP 2: COMPATIBILITY CHECKER ===================== */}
        {currentStep === 2 && (
          <div className="w-full">
            <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/25 space-y-4 shadow-md">
              {/* Top-left Back Button */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 active:scale-95 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                >
                  ← Back to Customizer
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-[#7E8056]/15 text-[#7E8056] dark:text-[#A4A77E]">
                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold font-serif text-slate-900 dark:text-white">System Compatibility Checker</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Verifying code clearance, electrical feed, and refrigerant piping rules</p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-[#7E8056]/10 dark:bg-[#A4A77E]/15 border border-[#7E8056]/30 dark:border-[#A4A77E]/30 text-xs font-semibold text-[#6C6F4D] dark:text-[#C2B59B]">
                  <span className="w-2 h-2 rounded-full bg-[#7E8056] dark:bg-[#A4A77E] animate-pulse" />
                  <span>Current Allocation Queue: <strong className="font-mono text-slate-900 dark:text-white">#142</strong> in your region</span>
                </div>
              </div>

              {/* Compact Single-Panel Checklist (5 uniform horizontal rows) */}
              <div className="rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 divide-y divide-slate-200/80 dark:divide-white/10">

                {/* 1. Confined Space Code Clearance */}
                <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        1. Confined Space & Code Clearance:
                      </span>
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Code Compliant
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Does the mechanical closet or attic have code clearance (minimum 30" service front clearance)?
                    </p>
                  </div>
                  <div className="w-full lg:w-[410px] grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 flex-shrink-0">
                    <button
                      onClick={() => setClearanceConfirmed(true)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${clearanceConfirmed
                        ? 'bg-[#7E8056] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Yes, Cleared for Code
                    </button>
                    <button
                      onClick={() => setClearanceConfirmed(false)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${!clearanceConfirmed
                        ? 'bg-[#7E8056] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Requires Site Survey
                    </button>
                  </div>
                </div>

                {/* 2. Fuel & Auxiliary Heating */}
                <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    2. Fuel Source Specification:
                  </span>
                  <div className="w-full lg:w-[410px] grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 flex-shrink-0">
                    {['Natural Gas', 'Propane', 'All-Electric Inverter'].map((fuel) => (
                      <button
                        key={fuel}
                        onClick={() => setFuelSource(fuel)}
                        className={`px-2 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center truncate ${fuelSource === fuel
                          ? 'bg-[#7E8056] text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        title={fuel}
                      >
                        {fuel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Voltage Specifications */}
                <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    3. Voltage Feed Specification:
                  </span>
                  <div className="w-full lg:w-[410px] grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 flex-shrink-0">
                    {['208/230V Single-Phase', '208V 3-Phase Commercial'].map((v) => (
                      <button
                        key={v}
                        onClick={() => setVoltage(v)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${voltage === v
                          ? 'bg-[#7E8056] text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Refrigerant Line Travel Length (PDF Page 4 Rules) */}
                <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">
                      4. Line Set Travel Distance (Condenser to Evaporator):
                    </span>
                    <div className="inline-flex items-center gap-1.5 text-xs text-[#555845] dark:text-[#C2B59B]">
                      <Info className="w-3.5 h-3.5 flex-shrink-0 text-[#7E8056] dark:text-[#A4A77E]" />
                      <span><strong>Line Sizing Rule (PDF):</strong> {getLineSetNotice()}</span>
                    </div>
                  </div>
                  <div className="w-full lg:w-[410px] grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 flex-shrink-0">
                    {['Under 80 ft', 'Over 80 ft'].map((len) => (
                      <button
                        key={len}
                        onClick={() => setLineLength(len)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${lineLength === len
                          ? 'bg-[#7E8056] text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                      >
                        {len}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Structural Foundation Requirement (PDF Page 3) */}
                <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        5. Sub-Base Structural Support:
                      </span>
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Will the platform utilize <strong>2'x6' wood or equivalent to steel</strong> as required before installing a No-Tech HVAC system?
                    </p>
                  </div>
                  <div className="w-full lg:w-[410px] grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-black/40 border border-slate-200/80 dark:border-white/10 flex-shrink-0">
                    <button
                      onClick={() => setStructuralCheck(true)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${structuralCheck
                        ? 'bg-[#7E8056] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Yes (2'x6' wood or steel)
                    </button>
                    <button
                      onClick={() => setStructuralCheck(false)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${!structuralCheck
                        ? 'bg-[#7E8056] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      Sub-Base Needs Reinforcement
                    </button>
                  </div>
                </div>

              </div>

              {/* Status Outcome Banner */}
              <div className="px-4 py-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    System Match Confirmed
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span>Your</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-bold border border-emerald-500/25">
                      {tonnage}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-bold border border-emerald-500/25">
                      {configuration}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-bold border border-emerald-500/25">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/20 dark:border-white/40 flex-shrink-0"
                        style={{ backgroundColor: selectedColor }}
                      />
                      {COLOR_SWATCHES.find(c => c.hex === selectedColor)?.name}
                    </span>
                    <span>system</span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-600/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-mono font-bold border border-emerald-500/25">
                      ${totalDemoPrice.toLocaleString()} Est. Total
                    </span>
                    <span>is verified and ready for reservation.</span>
                  </p>
                </div>
              </div>

              {/* Navigation Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-white/10">
                <button
                  onClick={() => {
                    if (!isCustomer) {
                      setAuthPromptOpen(true);
                      return;
                    }
                    setCurrentStep(3);
                  }}
                  className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
                >
                  <span>Continue →</span>
                </button>
              </div>

            </div>
          </div>
        )}

        {/* ===================== STEP 3: DEPOSIT PROCESSING ($200 FEE) ===================== */}
        {currentStep === 3 && (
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
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">Installation Property Address:</label>
                        <input
                          type="text"
                          required
                          placeholder="Street, City, State, ZIP"
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          className="w-full bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none transition-all"
                        />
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

                      {/* Payment Option Tabs */}
                      <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('card')}
                          className={`py-2 px-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            paymentMethod === 'card'
                              ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-xs'
                              : 'bg-white dark:bg-black/30 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-[#7E8056]/50'
                          }`}
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Card</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('wallet')}
                          className={`py-2 px-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            paymentMethod === 'wallet'
                              ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-xs'
                              : 'bg-white dark:bg-black/30 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-[#7E8056]/50'
                          }`}
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>Apple / GPay</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('ach')}
                          className={`py-2 px-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            paymentMethod === 'ach'
                              ? 'bg-[#7E8056] text-white border-[#7E8056] shadow-xs'
                              : 'bg-white dark:bg-black/30 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-[#7E8056]/50'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>ACH Bank</span>
                        </button>
                      </div>

                      {paymentMethod === 'card' && (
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
                              placeholder="123"
                              value={cardCvc}
                              onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                              className="w-full bg-white dark:bg-black/40 border border-slate-200 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3 py-2 font-mono text-slate-900 dark:text-white text-center outline-none transition-all"
                            />
                          </div>
                        </div>
                      )}

                      {paymentMethod === 'wallet' && (
                        <div className="p-3.5 rounded-xl bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              Express Digital Wallet (Apple Pay / Google Pay)
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Click &ldquo;Pay $200 Reservation Fee &amp; Confirm&rdquo; below to authorize via your wallet.
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-[10.5px]">
                            One-Tap Ready
                          </span>
                        </div>
                      )}

                      {paymentMethod === 'ach' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="space-y-1">
                            <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                              Routing Number
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={9}
                              placeholder="021000021"
                              className="w-full bg-white dark:bg-black/40 border border-slate-200 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 font-mono text-slate-900 dark:text-white outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block">
                              Account Number
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={17}
                              placeholder="000123456789"
                              className="w-full bg-white dark:bg-black/40 border border-slate-200 dark:border-white/15 focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/20 rounded-xl px-3.5 py-2 font-mono text-slate-900 dark:text-white outline-none transition-all"
                            />
                          </div>
                        </div>
                      )}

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
                            {COLOR_SWATCHES.find(c => c.hex === selectedColor)?.name}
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

        {/* ===================== STEP 4: FINALIZATION & CONFIRMATION ===================== */}
        {currentStep === 4 && (
          <div className="w-full animate-in fade-in zoom-in-95">
            <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-[#121315] border border-slate-200/90 dark:border-white/25 space-y-5 shadow-md">

              {/* Top Success Banner (Anchored inside Step 4 Card) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-50/90 via-emerald-50/40 to-emerald-50/90 dark:from-emerald-500/10 dark:via-emerald-500/[0.04] dark:to-emerald-500/10 border border-emerald-200/90 dark:border-emerald-500/30">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <h2 className="text-base sm:text-lg font-bold font-serif text-slate-900 dark:text-white">
                        Reservation Confirmed!
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-300 max-w-xl">
                        Your $200 reservation deposit has been recorded. Your custom No-Tech modular system is queued in our production pipeline.
                      </p>
                    </div>
                  </div>

                  {/* Queue Position Badge (Production Batch hidden until assigned by Admin) */}
                  <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
                    <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 shadow-sm">
                      <span className="text-slate-500 dark:text-slate-400 block text-xs uppercase tracking-wider font-semibold">Queue Position</span>
                      <span className="font-mono text-sm font-bold text-[#7E8056] dark:text-[#A4A77E]">#{queuePosition || '—'}</span>
                    </div>
                    {batchNumber && (
                      <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-slate-200/90 dark:border-white/15 shadow-sm">
                        <span className="text-slate-500 dark:text-slate-400 block text-xs uppercase tracking-wider font-semibold">Production Batch</span>
                        <span className="font-mono text-sm font-bold text-slate-900 dark:text-[#C2B59B]">{batchNumber}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Production Progress Dashboard */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-white/10">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#7E8056] dark:text-[#A4A77E]" /> Automated Production Tracking Dashboard
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Status: Active Queue
                  </span>
                </div>

                {/* Progress Milestones */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                  {[
                    { step: '1. Deposit Secured', desc: 'Paid $200', active: true, done: true },
                    { step: '2. Batch Assigned', desc: batchNumber || 'Pending Batch', active: Boolean(batchNumber), done: Boolean(batchNumber) },
                    { step: '3. Bay Assembly', desc: '4 Modules', active: true, done: false },
                    { step: '4. Compliance QC', desc: 'RFID Commissioning', active: false, done: false },
                    { step: '5. Dispatch & Install', desc: 'Certified Tech', active: false, done: false }
                  ].map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex flex-col justify-between gap-1 ${m.done
                        ? 'bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                        : m.active
                          ? 'bg-[#7E8056]/10 border-[#7E8056]/40 text-[#6C6F4D] dark:text-[#C2B59B]'
                          : 'bg-slate-50/90 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10 text-slate-500 dark:text-slate-400'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bold text-xs">{m.step}</span>
                        {m.done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                        ) : m.active ? (
                          <span className="w-2 h-2 rounded-full bg-[#7E8056] dark:bg-[#C2B59B] animate-pulse flex-shrink-0" />
                        ) : null}
                      </div>
                      <div className="text-xs opacity-85 font-mono">{m.desc}</div>
                    </div>
                  ))}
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
                    <div>• Front-Panel Finish: {COLOR_SWATCHES.find(c => c.hex === selectedColor)?.name}</div>
                    <div>• Information Source: {informationSource}</div>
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

              {/* Action Buttons to Schedule */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 active:scale-95 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                >
                  Configure Another Unit
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleModalOpen(true)}
                  className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#7E8056] hover:bg-[#6e7049] active:scale-95 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-white" />
                  <span>Select Installation Date &amp; Time Slots →</span>
                </button>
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
                                  { label: 'Contractor', email: 'testcontractor@gmail.com', pass: 'Test@123' },
                                  { label: 'Investor', email: 'testinvestor@gmail.com', pass: 'Test@123' },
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
