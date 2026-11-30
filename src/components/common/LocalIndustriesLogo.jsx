import React from 'react';
import { BRAND_ASSETS } from '../../config/assets';

export default function LocalIndustriesLogo({ className = 'h-12 sm:h-14', isDark = true }) {
  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <img
        src={isDark ? BRAND_ASSETS.parentLogoDark : BRAND_ASSETS.parentLogoLight}
        alt="Local Industries Logo"
        className="h-full w-auto object-contain drop-shadow-sm transition-transform duration-200 group-hover:scale-105"
      />
    </div>
  );
}
