import React from 'react';
import { BRAND_ASSETS } from '../../config/assets';

export default function LocalMechanicalLogo({ className = 'h-10', showText = true, light = false }) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src={BRAND_ASSETS.sealLogo}
        alt="No-Tech HVAC Systems Seal"
        className="h-full w-auto max-h-12 aspect-square rounded-full object-contain drop-shadow-md flex-shrink-0 bg-white p-0.5"
      />

      {showText && (
        <div className="flex flex-col justify-center">
          <span className="text-xs md:text-sm font-bold tracking-wider font-serif uppercase text-slate-900 dark:text-slate-100">
            NO-TECH HVAC SYSTEMS
          </span>
          <span className="text-[9px] text-[#6C6F4D] dark:text-[#A4A77E] tracking-widest uppercase font-semibold">
            Contractor Authorization & Compliance
          </span>
        </div>
      )}
    </div>
  );
}
