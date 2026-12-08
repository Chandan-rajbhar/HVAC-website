import React, { useEffect, useState } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  ThumbsUp,
  ThumbsDown,
  Wrench,
  AlertTriangle,
  Info,
  MessageSquarePlus,
} from 'lucide-react';

const GUIDES = {
  'system-installation': {
    slug: 'system-installation',
    navLabel: 'System Installation',
    title: 'System Installation & 4-Bay Modular Protocols',
    category: 'Installation Engineering',
    readTime: '4 min read',
    icon: Layers,
    accentGradient: 'from-[#7E8056] to-[#5e6140]',
    summary:
      'Site-readiness, structural 2×6 framing, electrical power, refrigerant line-set specs, and 4-bay modular installation protocols.',
    ctaLabel: 'Configure Your System',
    ctaRoute: '/buyers',
    highlights: [
      { label: 'Chassis Framing', value: '2×6 Wood / Steel' },
      { label: 'Service Clearance', value: '24" Front Access' },
      { label: 'Brazing Required', value: 'Zero (Quick-Latch)' },
    ],
    sections: [
      {
        id: 'site-framing',
        num: '01',
        title: 'Platform & Structural Framing',
        body: 'Mount the No-Tech Modular Chassis on a level, load-rated platform made of 2×6 structural wood framing or equivalent steel to eliminate vibration transfer.',
        bullets: [
          'Keep at least 24 inches of clear front service space for tool-free bay removal.',
          'Upflow closet setups require a sealed return plenum beneath the sub-base.',
          'Downflow attic/utility setups require a certified fire-rated floor collar and plenum isolation.',
          'Horizontal crawlspace setups use a rubber-isolated suspension trapeze and 30-inch catwalk.',
        ],
      },
      {
        id: 'electrical-refrigerant',
        num: '02',
        title: 'Electrical Power & Refrigerant Line Sizing',
        body: 'Confirm site voltage and line-set diameter before dispatch so installation completes in a single 3-hour window.',
        table: {
          headers: ['Capacity', 'Power Supply', 'Line-Set Spec', 'Max Run'],
          rows: [
            ['2.0 – 3.0 Ton', '208/230V Single-Phase', '3/4" Suction × 3/8" Liquid', '80 ft (P-trap if vertical)'],
            ['3.5 – 5.0 Ton', '208/230V 1-Ph / 3-Ph', '7/8" Suction × 3/8" Liquid', '80 ft (Oil return trap)'],
          ],
        },
      },
      {
        id: 'bay-architecture',
        num: '03',
        title: '4-Bay Modular Architecture',
        body: 'Each mechanical subsystem lives in its own hot-swappable, RFID-tracked bay:',
        cards: [
          { tag: 'Bay 01', name: 'Blower Compartment', detail: 'Variable EC motor, backward-curved impeller (up to 1400 CFM), sealed conductor bus.' },
          { tag: 'Bay 02', name: 'Heating Compartment', detail: 'Dual-stage gas manifold or 2-stage electric aux heat grid with 0-ppm safety interlock.' },
          { tag: 'Bay 03', name: 'Evaporator Coil', detail: 'Microchannel aluminum coil with quick-latch TXV couplings and zero-loss disconnect.' },
          { tag: 'Bay 04', name: 'Filtration Bay', detail: 'Slide-out MERV-13 / HEPA cartridge with differential static pressure monitoring.' },
        ],
      },
      {
        id: 'callout',
        type: 'callout',
        tone: 'tip',
        title: 'Pre-Installation Verification',
        text: 'Unsure about platform framing, electrical phase, or line-set length? Choose "Not sure" in Step 2 (Compatibility Checker) and your assigned contractor will verify on site.',
      },
    ],
  },

  'reservation-help': {
    slug: 'reservation-help',
    navLabel: 'Reservation Help',
    title: 'Reservation Help, Deposit & Batch Queue',
    category: 'Orders & Billing',
    readTime: '3 min read',
    icon: Calendar,
    accentGradient: 'from-slate-800 to-slate-700',
    summary:
      'How the $200 refundable deposit works, how batch manufacturing queues progress, and how to pay your balance and book installation.',
    ctaLabel: 'Start a Reservation',
    ctaRoute: '/buyers',
    highlights: [
      { label: 'Reservation Deposit', value: '$200 (100% Refundable)' },
      { label: 'Build Tracking', value: '4 Live Milestones' },
      { label: 'Arrival Window', value: '3-Hour Precision Slot' },
    ],
    sections: [
      {
        id: 'deposit-policy',
        num: '01',
        title: 'How the $200 Refundable Deposit Works',
        body: 'Only a $200 deposit is needed to lock in your production slot—applied directly toward your final system balance.',
        bullets: [
          '100% refundable anytime before unit dispatch with zero cancellation penalties.',
          'Assigns your order a live Queue Position and Production Batch Code immediately.',
          'Reserves your chosen tonnage, airflow configuration, and custom RAL finish.',
        ],
      },
      {
        id: 'fulfillment-pipeline',
        num: '02',
        title: '4-Stage Fulfillment Pipeline',
        body: 'Follow your unit from queue entry to installation readiness in My Reservations:',
        table: {
          headers: ['Stage', 'Milestone', 'What Happens'],
          rows: [
            ['Stage 1', 'Reservation', '$200 deposit recorded and placed in your regional hub queue.'],
            ['Stage 2', 'Assembly & Calibration', '4-bay chassis assembled, wired, and bench-calibrated.'],
            ['Stage 3', 'Quality Check (QC)', 'Continuity testing, compliance review, and RFID pairing completed.'],
            ['Stage 4', 'Ready for Dispatch', 'Remaining balance unlocked; select your 3-hour install window.'],
          ],
        },
      },
      {
        id: 'balance-scheduling',
        num: '03',
        title: 'Balance Payment & Window Scheduling',
        body: 'Once Quality Check is complete (Stage 4), open My Reservations → View Details to pay the remaining balance and pick your preferred installation date and 3-hour window.',
      },
      {
        id: 'callout',
        type: 'callout',
        tone: 'info',
        title: 'Flexible Rescheduling & Cancellations',
        text: 'Need to change your appointment or cancel before dispatch? Manage it directly inside My Reservations anytime.',
      },
    ],
  },

  'contractor-onboarding': {
    slug: 'contractor-onboarding',
    navLabel: 'Contractor Onboarding',
    title: 'Contractor Onboarding & Certification Guide',
    category: 'Contractor Network',
    readTime: '4 min read',
    icon: Wrench,
    accentGradient: 'from-emerald-700 to-emerald-800',
    summary:
      'Credentials, 10-question technical quiz, and Local Mechanical authorization workflow for licensed HVAC contractors.',
    ctaLabel: 'Open Contractor Onboarding',
    ctaRoute: '/contractor',
    highlights: [
      { label: 'Technical Quiz', value: '10 Questions (80% Pass)' },
      { label: 'Required License', value: 'EPA Section 608' },
      { label: 'Insurance', value: 'Verified COI Required' },
    ],
    sections: [
      {
        id: 'eligibility',
        num: '01',
        title: 'Mandatory Credentials & Compliance',
        body: 'Contractors must maintain active compliance credentials before receiving regional customer dispatches:',
        bullets: [
          'Active EPA Section 608 Universal or Type II/III Certification.',
          'Valid Certificate of Insurance (COI) meeting Local Mechanical coverage limits.',
          'Active state mechanical license and verified service hub region.',
        ],
      },
      {
        id: 'technical-assessment',
        num: '02',
        title: '10-Question Technical Assessment',
        body: 'Applicants complete a 10-question engineering quiz covering modular bay swaps, terminal bus continuity, refrigerant sizing, and RFID pairing. A score of 8/10 (80%) or higher is required.',
      },
      {
        id: 'approval-dispatch',
        num: '03',
        title: 'Authorization Review & Job Dispatch',
        body: 'After submission, the Contractor Authorization Team reviews your profile. Approved contractors unlock:',
        cards: [
          { tag: 'Portal', name: 'My Jobs Queue', detail: 'View assigned installations and modular bay-swap dispatches.' },
          { tag: 'Compliance', name: 'RFID & QC Logging', detail: 'Scan swapped compartment RFID tags and record Delta-T readings.' },
        ],
      },
    ],
  },

  'troubleshooting-rfid': {
    slug: 'troubleshooting-rfid',
    navLabel: 'Troubleshooting & RFID',
    title: 'Troubleshooting, Continuity & RFID Verification',
    category: 'Field Diagnostics',
    readTime: '5 min read',
    icon: ShieldCheck,
    accentGradient: 'from-indigo-700 to-slate-800',
    summary:
      'Field diagnostic checks for sealed conductor bus continuity, RFID compartment pairing, and Delta-T commissioning.',
    ctaLabel: 'Open RFID & QC Portal',
    ctaRoute: '/contractor/rfid',
    highlights: [
      { label: 'Bus Interlock', value: 'Auto-Lockout Safety' },
      { label: 'QC Metric', value: 'Delta-T (ΔT) Check' },
      { label: 'RFID Tracking', value: 'All 4 Bays Verified' },
    ],
    sections: [
      {
        id: 'continuity-test',
        num: '01',
        title: 'Terminal Conductor Bus Continuity Test',
        body: 'Before energizing any newly installed or swapped compartment, verify bus seating and continuity:',
        bullets: [
          'Lock out main power disconnect prior to unlatching any modular bay.',
          'Inspect gold-plated bus pins for debris; seat bay until both side latches lock flush.',
          'Confirm continuity across control and load pins before restoring 208/230V power.',
        ],
      },
      {
        id: 'rfid-pairing',
        num: '02',
        title: 'RFID Tag Scanning & Registration',
        body: 'Every bay contains an embedded RFID tag (e.g., RFID-NT-9021-BLW). Unregistered tags trigger a compliance hold to protect warranty records.',
        bullets: [
          'Scan all 4 bay tags on initial install (or the replacement bay after a swap).',
          'Submit tag IDs with measured supply/return Delta-T (ΔT) in the RFID & QC portal.',
          'Customer My System warranty logs update automatically upon verification.',
        ],
      },
      {
        id: 'diagnostic-matrix',
        num: '03',
        title: 'Field Diagnostic Quick-Reference',
        body: 'Reference table for common field alerts:',
        table: {
          headers: ['Alert / Symptom', 'Likely Cause', 'Field Action'],
          rows: [
            ['Unregistered RFID Hold', 'New bay tag not yet logged', 'Scan bay RFID tag and submit QC verification.'],
            ['Blower Not Starting', 'Bay 01 latch not fully seated', 'Power off, re-seat Bay 01 until dual latches click.'],
            ['Low Delta-T (< 15°F)', 'Restricted airflow / loaded filter', 'Inspect Bay 04 cartridge and static pressure.'],
          ],
        },
      },
    ],
  },

  'product-information': {
    slug: 'product-information',
    navLabel: 'Product Information',
    title: 'Product Specifications & Airflow Configurations',
    category: 'Hardware Specs',
    readTime: '4 min read',
    icon: BookOpen,
    accentGradient: 'from-slate-800 to-[#5e6140]',
    summary:
      'Compare No-Tech Modular HVAC capacities (2.0–5.0 Ton), Upflow/Downflow/Horizontal orientations, and customizable RAL finishes.',
    ctaLabel: 'Explore Configurator',
    ctaRoute: '/buyers',
    highlights: [
      { label: 'Capacity Range', value: '2.0 – 5.0 Ton' },
      { label: 'Home Coverage', value: '900 – 3,200 sq ft' },
      { label: 'Airflow Modes', value: 'Upflow · Downflow · Horiz.' },
    ],
    sections: [
      {
        id: 'tonnage-matrix',
        num: '01',
        title: 'Tonnage & Coverage Matrix',
        body: 'Choose the capacity matched to your floor area. Final heat-load sizing is confirmed on site by your contractor.',
        table: {
          headers: ['Capacity', 'Coverage', 'Ideal Building Type'],
          rows: [
            ['2.0 Ton', '900 – 1,200 sq ft', 'Condos & Small Single-Family Homes'],
            ['2.5 Ton', '1,200 – 1,500 sq ft', 'Medium Ranch & Multi-Level Townhomes'],
            ['3.0 Ton', '1,500 – 1,900 sq ft', 'Standard 3-Bedroom Residences'],
            ['4.0 Ton', '1,900 – 2,500 sq ft', 'Large Single-Family & High Ceilings'],
            ['5.0 Ton', '2,500 – 3,200 sq ft', 'Spacious Multi-Zone Residential'],
          ],
        },
      },
      {
        id: 'airflow-orientations',
        num: '02',
        title: 'Airflow Configurations',
        body: 'Every tonnage supports three factory-configured discharge orientations:',
        cards: [
          { tag: 'Mode 01', name: 'Upflow', detail: 'Basements & closets discharging conditioned air upward into trunk ducts.' },
          { tag: 'Mode 02', name: 'Downflow', detail: 'Attics & utility closets discharging downward with fire-rated floor collar.' },
          { tag: 'Mode 03', name: 'Horizontal', detail: 'Crawlspaces & low-clearance attics on vibration-isolated trapeze.' },
        ],
      },
      {
        id: 'finishes-cycles',
        num: '03',
        title: 'Architectural Finishes & Swap Cycles',
        body: 'Personalize exterior frames and compartment doors in Tactical or Architectural RAL colors with Matte Powder-Coat, Satin, Semi-Gloss, or Anodized finishes. Planned swap intervals span 6–12 months (Filtration) up to 36–60 months (Blower, Heating, Coil).',
      },
    ],
  },
};

const GUIDE_LIST = Object.values(GUIDES);

export default function HelpGuidePage() {
  const { topicSlug } = useParams();
  const guide = GUIDES[topicSlug];
  const [helpfulVote, setHelpfulVote] = useState(null);

  useEffect(() => {
    setHelpfulVote(null);
  }, [topicSlug]);

  if (!guide) {
    return <Navigate to="/help" replace />;
  }

  const GuideIcon = guide.icon;
  const tocItems = guide.sections.filter((s) => s.type !== 'callout');

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#121315] text-slate-900 dark:text-slate-100 py-7 sm:py-10 px-4 sm:px-6 lg:px-8 transition-colors duration-200 font-sans">
      <div className="max-w-[1360px] mx-auto space-y-6">
        {/* Top Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/help"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white dark:bg-[#1C1E22] border border-slate-200/85 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#7E8056] hover:text-[#7E8056] transition-all shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>

          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#1C1E22] border border-slate-200/80 dark:border-white/10 text-xs font-medium text-slate-500 dark:text-slate-400 shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-[#7E8056] dark:text-[#C2B59B]" />
            <span>{guide.readTime}</span>
          </div>
        </div>

        {/* Main 12-Col Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Sidebar (scrolls naturally with page) */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-5">
            <div className="rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 p-4 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] space-y-2">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 py-1">
                Technical Guides
              </p>
              <nav className="space-y-1">
                {GUIDE_LIST.map((item) => {
                  const ItemIcon = item.icon;
                  const active = item.slug === guide.slug;
                  return (
                    <Link
                      key={item.slug}
                      to={`/help/guide/${item.slug}`}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-medium transition-all ${
                        active
                          ? 'bg-[#7E8056] text-white font-semibold shadow-[0_8px_20px_-8px_rgba(126,128,86,0.65)]'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-900'
                      }`}
                    >
                      <ItemIcon className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{item.navLabel}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* On This Page TOC */}
            <div className="hidden lg:block rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 p-5 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.12)] space-y-3">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                On This Page
              </p>
              <ul className="space-y-2.5 text-[13px]">
                {tocItems.map((sec) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(sec.id)?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                      }}
                      className="flex items-center gap-2.5 py-0.5 text-slate-600 dark:text-slate-300 hover:text-[#7E8056] dark:hover:text-[#C2B59B] transition-colors leading-snug"
                    >
                      <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-white/10 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 flex items-center justify-center flex-shrink-0">
                        {sec.num}
                      </span>
                      <span className="truncate">{sec.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Right Main Article Area */}
          <article className="lg:col-span-8 xl:col-span-9 space-y-6">
            {/* Hero Header Card */}
            <div className="rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-[0_16px_42px_-22px_rgba(15,23,42,0.14)]">
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7E8056]/10 text-[#5f623e] dark:text-[#C2B59B] text-xs font-semibold">
                    <GuideIcon className="w-3.5 h-3.5" />
                    {guide.category}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
                    {guide.title}
                  </h1>
                  <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                    {guide.summary}
                  </p>
                </div>

                {/* Key Spec Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                  {guide.highlights.map((hl) => (
                    <div
                      key={hl.label}
                      className="rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/75 dark:border-white/10 px-4 py-3.5"
                    >
                      <span className="text-[10.5px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500 block">
                        {hl.label}
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white mt-1 block">
                        {hl.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Article Sections Card */}
            <div className="rounded-3xl bg-white dark:bg-[#16181C] border border-slate-200/80 dark:border-white/10 p-6 sm:p-8 shadow-[0_16px_42px_-22px_rgba(15,23,42,0.12)] space-y-8">
              {guide.sections.map((section) => {
                if (section.type === 'callout') {
                  const isTip = section.tone === 'tip';
                  return (
                    <div
                      key={section.id}
                      className={`rounded-2xl p-4 sm:p-5 border flex items-start gap-3.5 ${
                        isTip
                          ? 'bg-emerald-50/75 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/30'
                          : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {isTip ? (
                        <Info className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4.5 h-4.5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1">
                        <p className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white">
                          {section.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {section.text}
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <section key={section.id} id={section.id} className="scroll-mt-24 space-y-3.5">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-xl bg-[#7E8056]/12 text-[#5f623e] dark:text-[#C2B59B] text-xs font-mono font-bold flex items-center justify-center flex-shrink-0">
                        {section.num}
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                        {section.title}
                      </h2>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {section.body}
                    </p>

                    {section.bullets && (
                      <ul className="space-y-2.5 pt-1">
                        {section.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-[13px] text-slate-700 dark:text-slate-300">
                            <CheckCircle2 className="w-4 h-4 text-[#7E8056] dark:text-[#A4A77E] flex-shrink-0 mt-0.5" />
                            <span className="leading-relaxed">{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.cards && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                        {section.cards.map((c) => (
                          <div
                            key={c.name}
                            className="p-4 rounded-2xl bg-slate-50/75 dark:bg-white/[0.03] border border-slate-200/75 dark:border-white/10 space-y-1.5 hover:border-[#7E8056]/40 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-black/40 border border-slate-200/80 dark:border-white/10 text-[10.5px] font-mono font-bold text-[#7E8056] dark:text-[#C2B59B]">
                                {c.tag}
                              </span>
                              <span className="text-[13px] font-bold text-slate-900 dark:text-white">
                                {c.name}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {c.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {section.table && (
                      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/10 mt-2">
                        <table className="w-full text-left border-collapse text-[13px]">
                          <thead>
                            <tr className="bg-slate-50/90 dark:bg-white/[0.04] border-b border-slate-200/80 dark:border-white/10">
                              {section.table.headers.map((h) => (
                                <th
                                  key={h}
                                  className="px-4 py-3 font-bold uppercase tracking-wider text-[10.5px] text-slate-500 dark:text-slate-400"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                            {section.table.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02]">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`px-4 py-3 ${
                                      cIdx === 0
                                        ? 'font-semibold text-slate-900 dark:text-white whitespace-nowrap'
                                        : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                );
              })}

              {/* Bottom Feedback Bar */}
              <div className="pt-6 border-t border-slate-100 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Was this guide helpful?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHelpfulVote('yes')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-colors ${
                        helpfulVote === 'yes'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>Yes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHelpfulVote('no')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-colors ${
                        helpfulVote === 'no'
                          ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-300'
                          : 'border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                      <span>No</span>
                    </button>
                  </div>
                  {helpfulVote && (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Thanks for your feedback!
                    </span>
                  )}
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
