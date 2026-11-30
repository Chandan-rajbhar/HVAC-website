import React, { useState } from 'react';
import { Eye, RotateCw, CheckCircle2, ShieldCheck, Cpu, ArrowUpRight, Wrench, X } from 'lucide-react';
import { COMPARTMENTS } from '../../data/mockData';

export default function HvacModularVisualizer({
  activeColor = '#6D6E71',
  compartmentColors = null,
  finishType = 'Matte Powder-Coat',
  textureType = 'Smooth',
  selectedCompartment = null,
  onSelectCompartment = null,
  isInteractive = true,
  showLabels = true,
  mode = 'normal', // 'normal' | 'scanning' | 'swapping'
  swappedCompartmentId = null
}) {
  const [internalSelected, setInternalSelected] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [isSwapping, setIsSwapping] = useState(false);

  const activeId = selectedCompartment !== null ? selectedCompartment : internalSelected;
  const currentComp = COMPARTMENTS.find(c => c.id === activeId) || COMPARTMENTS[0];
  const getBayColor = (bayId) => compartmentColors?.[bayId] || activeColor;
  const isGloss = finishType === 'Weather-Shield Gloss';
  const isSatin = finishType === 'Satin';
  const isTextured = finishType === 'Textured Industrial' || textureType !== 'Smooth';

  const handleSelect = (id) => {
    if (onSelectCompartment) {
      onSelectCompartment(id);
    } else {
      setInternalSelected(id);
    }
  };

  const handleSwapSimulation = (e) => {
    e.stopPropagation();
    setIsSwapping(true);
    setTimeout(() => {
      setIsSwapping(false);
    }, 1200);
  };

  return (
    <div className="relative w-full rounded-2xl overflow-hidden bg-gradient-to-b from-[#1E2125] to-[#141618] border border-white/10 p-4 md:p-6 shadow-2xl">
      {/* Top visualizer status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#A4A77E] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#A4A77E]"></span>
          </span>
          <span className="text-xs uppercase font-bold tracking-widest text-[#C2B59B]">
            Modular Unit 3D Architecture
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="px-2 py-0.5 rounded bg-black/40 border border-white/10">
            Finish: <span className="font-semibold text-[#A4A77E]">{finishType}</span>
          </span>
          {textureType !== 'Smooth' && (
            <span className="px-2 py-0.5 rounded bg-black/40 border border-white/10">
              Texture: <span className="font-semibold text-[#C2B59B]">{textureType}</span>
            </span>
          )}
          <span className="px-2 py-0.5 rounded bg-[#A4A77E]/20 text-[#A4A77E] border border-[#A4A77E]/30 font-medium">
            Hot-Swappable 4-Bay
          </span>
        </div>
      </div>

      {/* Main SVG Unit Graphic Rendering */}
      <div className="relative w-full aspect-[16/10] max-h-[320px] flex items-center justify-center p-1">
        <svg
          viewBox="0 0 800 480"
          className="w-full h-full object-contain filter drop-shadow-[0_20px_25px_rgba(0,0,0,0.8)]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Gradients */}
            <linearGradient id="metalChassis" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2A2D32" />
              <stop offset="50%" stopColor="#1E2024" />
              <stop offset="100%" stopColor="#121316" />
            </linearGradient>

            <linearGradient id="louverGrate" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0B0C0E" />
              <stop offset="50%" stopColor="#22252A" />
              <stop offset="100%" stopColor="#0D0E10" />
            </linearGradient>

            <linearGradient id="activeCustomColor" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={activeColor} stopOpacity="1" />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0.75" />
            </linearGradient>

            {[1, 2, 3, 4].map((bayId) => (
              <linearGradient key={bayId} id={`bayColor${bayId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={getBayColor(bayId)} stopOpacity={isGloss ? '0.96' : '0.88'} />
                <stop offset="100%" stopColor={getBayColor(bayId)} stopOpacity={isGloss ? '0.78' : '0.62'} />
              </linearGradient>
            ))}

            <linearGradient id="glossSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isGloss ? '0.28' : isSatin ? '0.14' : '0'} />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity={isGloss ? '0.12' : '0'} />
            </linearGradient>

            <pattern id="industrialTexture" width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.9" fill="#000000" opacity="0.28" />
              <circle cx="6" cy="6" r="0.9" fill="#FFFFFF" opacity="0.08" />
            </pattern>

            <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Unit Concrete Foundation / Anti-vibration Pad */}
          <rect x="70" y="420" width="660" height="34" rx="6" fill="#202226" stroke="#3A3D42" strokeWidth="2" />
          <path d="M70 426 H730" stroke="#121315" strokeWidth="2" />
          <text x="400" y="442" fill="#6D6E71" fontSize="10" fontFamily="sans-serif" textAnchor="middle" letterSpacing="4">
            REINFORCED 2'x6' FOUNDATION SUB-BASE • ISO-MOUNTED
          </text>

          {/* Exterior Heavy-Duty Powder-Coated Cabinet Frame */}
          <rect x="90" y="60" width="620" height="360" rx="14" fill="url(#metalChassis)" stroke={activeColor} strokeWidth="4" />
          <rect x="93" y="63" width="614" height="354" rx="12" fill={activeColor} opacity="0.16" />
          {isTextured && (
            <rect x="93" y="63" width="614" height="354" rx="12" fill="url(#industrialTexture)" pointerEvents="none" />
          )}
          {(isGloss || isSatin) && (
            <rect x="93" y="63" width="614" height="354" rx="12" fill="url(#glossSheen)" pointerEvents="none" />
          )}
          
          {/* Top Service Access Lip & Heavy Corner Bumpers */}
          <rect x="85" y="55" width="630" height="20" rx="4" fill="#32363D" stroke="#565B63" strokeWidth="1" />
          <circle cx="102" cy="65" r="4" fill="#1C1E22" stroke="#6D6E71" />
          <circle cx="700" cy="65" r="4" fill="#1C1E22" stroke="#6D6E71" />

          {/* 4 MODULAR COMPARTMENTS */}
          {/* COMPARTMENT 1: Left Top (Blower Compartment) */}
          <g
            className={`cursor-pointer transition-all duration-500 ${
              isSwapping && activeId === 1 ? '-translate-y-8 opacity-75' : ''
            }`}
            onClick={() => isInteractive && handleSelect(1)}
          >
            <rect
              x="110"
              y="90"
              width="275"
              height="150"
              rx="8"
              fill={compartmentColors ? 'url(#bayColor1)' : activeId === 1 ? 'url(#activeCustomColor)' : '#26292E'}
              stroke={activeId === 1 ? '#C2B59B' : '#3F434A'}
              strokeWidth={activeId === 1 ? '3.5' : '1.5'}
              filter={activeId === 1 ? 'url(#neonGlow)' : 'none'}
            />
            {/* Centrifugal Blower Grill & ECM Wheel */}
            <circle cx="247" cy="172" r="46" fill="#15171A" stroke="#3A3E45" strokeWidth="2" />
            <circle cx="247" cy="172" r="30" fill="none" stroke="#6D6E71" strokeWidth="1.5" strokeDasharray="5 3" />
            <circle cx="247" cy="172" r="14" fill="#2E3238" stroke="#A4A77E" strokeWidth="2" />
            {/* Fan Blades */}
            <line x1="247" y1="132" x2="247" y2="212" stroke="#4A4F57" strokeWidth="2" />
            <line x1="207" y1="172" x2="287" y2="172" stroke="#4A4F57" strokeWidth="2" />
            <line x1="219" y1="144" x2="275" y2="200" stroke="#4A4F57" strokeWidth="1.5" />
            <line x1="275" y1="144" x2="219" y2="200" stroke="#4A4F57" strokeWidth="1.5" />
            {/* RFID Tag Badge Indicator */}
            <rect x="315" y="98" width="60" height="18" rx="4" fill="#121315" stroke="#A4A77E" strokeWidth="1" />
            <text x="345" y="110" fill="#A4A77E" fontSize="8" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">
              RFID #01
            </text>
            {/* Compartment Title */}
            <rect x="125" y="98" width="130" height="18" rx="4" fill="#15171A" opacity="0.9" />
            <text x="132" y="111" fill="#FFFFFF" fontSize="9" fontFamily="sans-serif" fontWeight="bold">
              BAY 1: BLOWER
            </text>
          </g>

          {/* COMPARTMENT 2: Right Top (Heating Compartment) */}
          <g
            className={`cursor-pointer transition-all duration-500 ${
              isSwapping && activeId === 2 ? '-translate-y-8 opacity-75' : ''
            }`}
            onClick={() => isInteractive && handleSelect(2)}
          >
            <rect
              x="415"
              y="90"
              width="275"
              height="150"
              rx="8"
              fill={compartmentColors ? 'url(#bayColor2)' : activeId === 2 ? 'url(#activeCustomColor)' : '#26292E'}
              stroke={activeId === 2 ? '#C2B59B' : '#3F434A'}
              strokeWidth={activeId === 2 ? '3.5' : '1.5'}
              filter={activeId === 2 ? 'url(#neonGlow)' : 'none'}
            />
            {/* Heating Core Housing & Thermal Bus Bars */}
            <rect x="435" y="128" width="235" height="92" rx="6" fill="#15171A" stroke="#3A3E45" strokeWidth="1.5" />
            {/* Serpentine PTC Heating Elements / Coils */}
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <path
                  d={`M ${455 + i * 52} 142 Q ${468 + i * 52} 156 ${455 + i * 52} 170 T ${455 + i * 52} 198`}
                  fill="none"
                  stroke="#E06D3B"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${473 + i * 52} 142 Q ${460 + i * 52} 156 ${473 + i * 52} 170 T ${473 + i * 52} 198`}
                  fill="none"
                  stroke="#C2B59B"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              </g>
            ))}
            {/* High-Temp Bus Bar */}
            <rect x="445" y="206" width="215" height="6" rx="2" fill="#32363D" stroke="#6D6E71" strokeWidth="1" />
            {/* RFID Tag Badge */}
            <rect x="620" y="98" width="60" height="18" rx="4" fill="#121315" stroke="#A4A77E" strokeWidth="1" />
            <text x="650" y="110" fill="#A4A77E" fontSize="8" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">
              RFID #02
            </text>
            <rect x="428" y="98" width="125" height="18" rx="4" fill="#15171A" opacity="0.9" />
            <text x="435" y="111" fill="#FFFFFF" fontSize="9" fontFamily="sans-serif" fontWeight="bold">
              BAY 2: HEATING
            </text>
          </g>

          {/* COMPARTMENT 3: Left Bottom (Evaporator Coil Compartment) */}
          <g
            className={`cursor-pointer transition-all duration-500 ${
              isSwapping && activeId === 3 ? 'translate-y-8 opacity-75' : ''
            }`}
            onClick={() => isInteractive && handleSelect(3)}
          >
            <rect
              x="110"
              y="255"
              width="275"
              height="150"
              rx="8"
              fill={compartmentColors ? 'url(#bayColor3)' : activeId === 3 ? 'url(#activeCustomColor)' : '#26292E'}
              stroke={activeId === 3 ? '#C2B59B' : '#3F434A'}
              strokeWidth={activeId === 3 ? '3.5' : '1.5'}
              filter={activeId === 3 ? 'url(#neonGlow)' : 'none'}
            />
            {/* Microchannel Evaporator Fine Fin Lines */}
            <g opacity="0.65">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <line
                  key={i}
                  x1="125"
                  y1={288 + i * 13}
                  x2="370"
                  y2={288 + i * 13}
                  stroke="#8B919A"
                  strokeWidth="1.4"
                />
              ))}
            </g>
            {/* Zero-loss Brass Quick Connect Valves */}
            <circle cx="140" cy="386" r="7" fill="#C2B59B" stroke="#827660" strokeWidth="2" />
            <circle cx="165" cy="386" r="7" fill="#C2B59B" stroke="#827660" strokeWidth="2" />
            <text x="180" y="389" fill="#D3D2CD" fontSize="8" fontFamily="sans-serif">
              ZERO-LOSS EVAPORATOR VALVES
            </text>
            {/* RFID Tag Badge */}
            <rect x="315" y="263" width="60" height="18" rx="4" fill="#121315" stroke="#A4A77E" strokeWidth="1" />
            <text x="345" y="275" fill="#A4A77E" fontSize="8" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">
              RFID #03
            </text>
            <rect x="125" y="263" width="155" height="18" rx="4" fill="#15171A" opacity="0.9" />
            <text x="132" y="276" fill="#FFFFFF" fontSize="9" fontFamily="sans-serif" fontWeight="bold">
              BAY 3: EVAPORATOR COIL
            </text>
          </g>

          {/* COMPARTMENT 4: Right Bottom (Filtration Compartment) */}
          <g
            className={`cursor-pointer transition-all duration-500 ${
              isSwapping && activeId === 4 ? 'translate-y-8 opacity-75' : ''
            }`}
            onClick={() => isInteractive && handleSelect(4)}
          >
            <rect
              x="415"
              y="255"
              width="275"
              height="150"
              rx="8"
              fill={compartmentColors ? 'url(#bayColor4)' : activeId === 4 ? 'url(#activeCustomColor)' : '#26292E'}
              stroke={activeId === 4 ? '#C2B59B' : '#3F434A'}
              strokeWidth={activeId === 4 ? '3.5' : '1.5'}
              filter={activeId === 4 ? 'url(#neonGlow)' : 'none'}
            />
            {/* Filter Media Cassette Frame & Continuous Roll Slot */}
            <rect x="430" y="290" width="152" height="98" rx="6" fill="#16181C" stroke="#4A4E55" strokeWidth="1.5" />
            {/* Slide-Out Cassette Handle */}
            <rect x="426" y="328" width="6" height="24" rx="2" fill="#C2B59B" />
            {/* Pleated MERV 13/16 Filter Media Cartridge */}
            <polyline
              points="440,304 452,374 464,304 476,374 488,304 500,374 512,304 524,374 536,304 548,374 560,304 572,374"
              fill="none"
              stroke="#E6E6E8"
              strokeWidth="2.2"
              strokeLinejoin="round"
              opacity="0.85"
            />
            {/* Continuous Roll Media Spool Indicators */}
            <circle cx="445" cy="300" r="5" fill="#A4A77E" stroke="#121315" strokeWidth="1.5" />
            <circle cx="567" cy="300" r="5" fill="#A4A77E" stroke="#121315" strokeWidth="1.5" />
            <text x="506" y="384" fill="#A4A77E" fontSize="7" fontFamily="monospace" textAnchor="middle">
              MERV 13/16 ROLL CASSETTE
            </text>
            {/* Differential Pressure & Telemetry Sensor Module */}
            <rect x="590" y="290" width="88" height="98" rx="6" fill="#121417" stroke="#3A3E45" strokeWidth="1.5" />
            <circle cx="606" cy="306" r="3.5" fill="#A4A77E" className="animate-pulse" />
            <circle cx="620" cy="306" r="3.5" fill="#C2B59B" />
            <circle cx="634" cy="306" r="3.5" fill="#6D6E71" />
            <text x="634" y="328" fill="#A4A77E" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
              NO-TECH QC
            </text>
            <text x="634" y="344" fill="#D3D2CD" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
              ΔP: 0.14" WC
            </text>
            <text x="634" y="362" fill="#A4A77E" fontSize="7.5" fontFamily="monospace" textAnchor="middle">
              FILTER: 78%
            </text>
            <text x="634" y="378" fill="#D3D2CD" fontSize="7" fontFamily="monospace" textAnchor="middle">
              SYNCED [OK]
            </text>
            {/* RFID Tag Badge */}
            <rect x="620" y="263" width="60" height="18" rx="4" fill="#121315" stroke="#A4A77E" strokeWidth="1" />
            <text x="650" y="275" fill="#A4A77E" fontSize="8" fontFamily="sans-serif" textAnchor="middle" fontWeight="bold">
              RFID #04
            </text>
            <rect x="428" y="263" width="135" height="18" rx="4" fill="#15171A" opacity="0.9" />
            <text x="435" y="276" fill="#FFFFFF" fontSize="9" fontFamily="sans-serif" fontWeight="bold">
              BAY 4: FILTRATION
            </text>
          </g>

          {/* Central Structural Spine with Conductor Alignment Rail */}
          <rect x="393" y="80" width="14" height="330" rx="3" fill="#1E2024" stroke="#484C54" strokeWidth="1.5" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <circle key={i} cx="400" cy={105 + i * 38} r="3" fill="#C2B59B" stroke="#6D6E71" />
          ))}

          {/* Central Brand Seal Stamp */}
          <circle cx="400" cy="245" r="28" fill="#181A1D" stroke="#A4A77E" strokeWidth="2.5" />
          <circle cx="400" cy="245" r="24" fill="#1F2227" stroke="#C2B59B" strokeWidth="1" strokeDasharray="3 2" />
          <text x="400" y="243" fill="#FFFFFF" fontSize="6.5" fontFamily="serif" fontWeight="bold" textAnchor="middle">
            NO-TECH
          </text>
          <text x="400" y="252" fill="#A4A77E" fontSize="5" fontFamily="sans-serif" textAnchor="middle" letterSpacing="1">
            MODULAR
          </text>
        </svg>

        {/* Hand pointer overlay when not hovered */}
        {activeId === 1 && (
          <div className="absolute top-[28%] left-[22%] pointer-events-none transform -translate-x-1/2 -translate-y-1/2 hidden sm:flex items-center gap-2 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-[#C2B59B]/60 text-[11px] text-[#C2B59B] animate-bounce">
            <span>Click any bay to test swap</span>
          </div>
        )}
      </div>

      {/* Selected Bay Live Info Card */}
      {showLabels && (
        <div className="mt-3 p-3.5 sm:p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-[11px] px-2 py-0.5 rounded bg-[#A4A77E] text-black font-bold uppercase tracking-wider">
                {currentComp.shortName}
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {currentComp.rfidTag}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSwapSimulation}
                disabled={isSwapping}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#A4A77E] hover:bg-[#8e9167] text-black transition-all shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isSwapping ? 'animate-spin' : ''}`} />
                <span>{isSwapping ? 'Simulating...' : 'Simulate Swap'}</span>
              </button>

              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-white transition-all border border-white/10 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Specs</span>
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {currentComp.desc}
          </p>
        </div>
      )}

      {/* 4 Quick Bay Selector Pills */}
      {isInteractive && (
        <div className="grid grid-cols-2 gap-2 mt-3">
          {COMPARTMENTS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleSelect(c.id)}
              className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer min-w-0 ${
                activeId === c.id
                  ? 'bg-[#A4A77E]/20 border-[#A4A77E] text-white shadow-md ring-1 ring-[#A4A77E]'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                <span>Bay 0{c.id}</span>
                <span className="text-[10px] text-[#A4A77E] truncate">{c.swapTime}</span>
              </div>
              <p className="text-xs truncate font-medium text-slate-300 mt-0.5">{c.shortName}</p>
            </button>
          ))}
        </div>
      )}

      {/* Detailed Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-[#1C1E22] border border-[#A4A77E]/40 rounded-2xl max-w-lg w-full p-6 text-slate-100 shadow-2xl relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="p-2 rounded-lg bg-[#A4A77E]/20 text-[#A4A77E]">
                <Cpu className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold font-serif">{currentComp.title}</h3>
                <span className="text-xs text-[#C2B59B] font-mono">{currentComp.rfidTag}</span>
              </div>
            </div>

            <p className="text-sm text-slate-300 my-4 leading-relaxed">
              {currentComp.desc}
            </p>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-black/40 border border-white/10 text-xs mb-5">
              <div>
                <span className="text-slate-500 block">Swap Duration</span>
                <span className="font-semibold text-[#A4A77E]">{currentComp.swapTime}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Modular Weight</span>
                <span className="font-semibold text-slate-200">{currentComp.weight}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Efficiency Rating</span>
                <span className="font-semibold text-[#C2B59B]">{currentComp.efficiency}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Est. Swap Cycle</span>
                <span className="font-semibold text-slate-200">{currentComp.estimatedSwapCycle}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#A4A77E]/10 border border-[#A4A77E]/30 flex items-start gap-2.5 text-xs text-slate-300">
              <ShieldCheck className="w-5 h-5 text-[#A4A77E] flex-shrink-0 mt-0.5" />
              <span>
                <strong>No-Tech HVAC Compliance Protocol:</strong> Requires male & female conductor inspection prior to bay insertion and RFID telemetry confirmation.
              </span>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setModalOpen(false)}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#A4A77E] hover:bg-[#8e9167] text-black transition-all"
              >
                Close Specification
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
