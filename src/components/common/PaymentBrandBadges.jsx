import React from 'react';

/**
 * Industry-grade accepted payment brand badges (Visa, Mastercard, Amex, Discover, Apple Pay, Google Pay).
 */
export const PaymentBrandBadges = ({ className = '' }) => (
  <div
    className={`flex flex-wrap items-center gap-1.5 ${className}`}
    aria-label="Accepted payment methods: Visa, Mastercard, American Express, Discover, Apple Pay, Google Pay"
  >
    {/* Visa */}
    <span className="inline-flex items-center justify-center w-[38px] h-[24px] rounded-[5px] bg-white border border-slate-200/90 shadow-2xs">
      <svg viewBox="0 0 38 24" className="w-[30px] h-[16px]" aria-hidden="true">
        <text
          x="19"
          y="16"
          textAnchor="middle"
          fill="#1434CB"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="11.5"
          letterSpacing="-0.5"
        >
          VISA
        </text>
      </svg>
    </span>

    {/* Mastercard */}
    <span className="inline-flex items-center justify-center w-[38px] h-[24px] rounded-[5px] bg-[#1E2227] border border-slate-800/40 shadow-2xs">
      <svg viewBox="0 0 38 24" className="w-[26px] h-[16px]" aria-hidden="true">
        <circle cx="14" cy="12" r="7" fill="#EB001B" />
        <circle cx="24" cy="12" r="7" fill="#F79E1B" />
        <path
          d="M19 6.6a7 7 0 0 1 0 10.8 7 7 0 0 1 0-10.8z"
          fill="#FF5F00"
        />
      </svg>
    </span>

    {/* American Express */}
    <span className="inline-flex items-center justify-center w-[38px] h-[24px] rounded-[5px] bg-[#006FCF] border border-[#005EB2] shadow-2xs">
      <svg viewBox="0 0 38 24" className="w-[32px] h-[16px]" aria-hidden="true">
        <text
          x="19"
          y="15.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="800"
          fontSize="9"
          letterSpacing="0.3"
        >
          AMEX
        </text>
      </svg>
    </span>

    {/* Discover */}
    <span className="inline-flex items-center justify-center w-[38px] h-[24px] rounded-[5px] bg-white border border-slate-200/90 shadow-2xs overflow-hidden">
      <svg viewBox="0 0 38 24" className="w-[34px] h-[18px]" aria-hidden="true">
        <text
          x="19"
          y="13.5"
          textAnchor="middle"
          fill="#1E2227"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="800"
          fontSize="6.4"
          letterSpacing="0.15"
        >
          DISCOVER
        </text>
        <path d="M21 19 Q30 19 36 14 L36 22 L21 22 Z" fill="#FF6000" />
      </svg>
    </span>

    {/* Apple Pay */}
    <span className="inline-flex items-center justify-center w-[42px] h-[24px] rounded-[5px] bg-white border border-slate-200/90 shadow-2xs">
      <svg viewBox="0 0 42 24" className="w-[34px] h-[16px]" aria-hidden="true">
        <path
          d="M11.6 7.4c.5-.6.8-1.4.7-2.2-.7 0-1.6.5-2.1 1.1-.4.5-.8 1.3-.7 2.1.8.1 1.6-.4 2.1-1zm.7 1.2c-1.2-.1-2.2.7-2.8.7-.6 0-1.5-.6-2.4-.6-1.2 0-2.4.7-3 1.8-1.3 2.2-.3 5.5.9 7.3.6.9 1.3 1.9 2.3 1.8.9 0 1.3-.6 2.4-.6 1.1 0 1.4.6 2.4.6 1 0 1.6-.9 2.2-1.8.7-1 .9-2 1-2.1-.1 0-1.9-.7-1.9-2.8 0-1.7 1.4-2.6 1.5-2.6-.8-1.2-2.1-1.3-2.6-1.3z"
          fill="#1E2227"
        />
        <text
          x="27.5"
          y="15.5"
          textAnchor="middle"
          fill="#1E2227"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="700"
          fontSize="9.5"
          letterSpacing="-0.2"
        >
          Pay
        </text>
      </svg>
    </span>

    {/* Google Pay */}
    <span className="inline-flex items-center justify-center w-[42px] h-[24px] rounded-[5px] bg-white border border-slate-200/90 shadow-2xs">
      <svg viewBox="0 0 42 24" className="w-[34px] h-[16px]" aria-hidden="true">
        <path
          d="M14.3 12.2c0-.4 0-.8-.1-1.2H9.5v2.2h2.7c-.1.6-.5 1.2-1 1.5v1.3h1.7c1-.9 1.4-2.3 1.4-3.8z"
          fill="#4285F4"
        />
        <path
          d="M9.5 17c1.3 0 2.5-.4 3.3-1.2l-1.7-1.3c-.4.3-1 .5-1.6.5-1.3 0-2.3-.8-2.7-2H5.1v1.3C5.9 15.9 7.6 17 9.5 17z"
          fill="#34A853"
        />
        <path
          d="M6.8 13c-.1-.3-.2-.6-.2-1s.1-.7.2-1V9.7H5.1C4.7 10.4 4.5 11.2 4.5 12s.2 1.6.6 2.3L6.8 13z"
          fill="#FBBC05"
        />
        <path
          d="M9.5 9c.7 0 1.4.2 1.9.7l1.4-1.4C12 7.5 10.8 7 9.5 7 7.6 7 5.9 8.1 5.1 9.7L6.8 11c.4-1.2 1.4-2 2.7-2z"
          fill="#EA4335"
        />
        <text
          x="28"
          y="15.5"
          textAnchor="middle"
          fill="#3C4043"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="600"
          fontSize="9.5"
          letterSpacing="-0.2"
        >
          Pay
        </text>
      </svg>
    </span>
  </div>
);

export default PaymentBrandBadges;
