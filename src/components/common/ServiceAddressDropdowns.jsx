import React, { useState, useMemo, useEffect } from 'react';
import { State, City } from 'country-state-city';
import { Check, ChevronDown, Loader2, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { getZipsForStateAndCity } from '../../lib/regionsService';

export const OTHER_STATE_VALUE = '__OTHER__';
const COUNTRY_ISO = 'US';
const US_STATES = State.getStatesOfCountry(COUNTRY_ISO) || [];
const CITY_ZIP_CACHE = new Map();

async function fetchUsCityZipCodes(cityName, stateIso) {
  if (!cityName || !stateIso) return [];
  const cacheKey = `${COUNTRY_ISO}:${stateIso}:${cityName.toLowerCase()}`;
  if (CITY_ZIP_CACHE.has(cacheKey)) {
    return CITY_ZIP_CACHE.get(cacheKey);
  }

  let zips = [];
  try {
    const res = await fetch(
      `https://api.zippopotam.us/us/${stateIso.toLowerCase()}/${encodeURIComponent(cityName.toLowerCase())}`
    );
    if (res.ok) {
      const data = await res.json();
      zips = [
        ...new Set(
          (data?.places || [])
            .map((p) => p?.['post code']?.trim())
            .filter(Boolean)
        ),
      ];
    }
  } catch {
    // Ignore network errors and fall back to cached/manual entry
  }

  CITY_ZIP_CACHE.set(cacheKey, zips);
  return zips;
}

function SearchableDropdown({
  value,
  options = [],
  placeholder,
  searchPlaceholder,
  emptyText = 'No results found',
  disabled = false,
  loading = false,
  onSelect,
  triggerClass,
  mono = false,
  allowCustomTypedValue = false,
  extraOption = null,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, search]);

  const trimmedSearch = search.trim();
  const showCustomUseOption =
    allowCustomTypedValue &&
    trimmedSearch.length >= 3 &&
    !options.some((opt) => opt.toLowerCase() === trimmedSearch.toLowerCase());

  return (
    <Popover
      open={!disabled && open}
      onOpenChange={(next) => {
        if (disabled) return;
        setOpen(next);
        if (!next) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={`flex items-center justify-between px-3.5 py-2 border shadow-sm transition-all focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/25 ${triggerClass} ${
            disabled ? 'disabled:cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          <span
            className={`truncate ${
              value
                ? `text-slate-900 dark:text-white font-medium ${mono ? 'font-mono' : ''}`
                : 'text-slate-400 dark:text-slate-500 font-normal'
            }`}
          >
            {value || placeholder}
          </span>
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 text-slate-400 animate-spin flex-shrink-0 ml-2" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500 dark:text-slate-400 flex-shrink-0 ml-2" />
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="p-0 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#1C1E22] shadow-xl overflow-hidden z-50"
      >
        <div className="p-2 border-b border-slate-100 dark:border-white/10 flex items-center gap-2 bg-slate-50/70 dark:bg-black/20">
          <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            autoFocus
            className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <div className="max-h-56 overflow-y-auto p-1">
          {loading ? (
            <div className="py-3 px-2 text-center text-[11px] text-slate-400">
              Loading options...
            </div>
          ) : filtered.length === 0 && !showCustomUseOption && !extraOption ? (
            <div className="py-3 px-2 text-center text-[11px] text-slate-400">
              {emptyText}
            </div>
          ) : (
            <>
              {filtered.map((opt) => {
                const isSelected = opt === value;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      onSelect?.(opt);
                      setOpen(false);
                      setSearch('');
                    }}
                    className={`relative flex w-full items-center rounded-lg py-2 pl-7 pr-2.5 text-xs text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#7E8056]/15 text-[#555845] dark:bg-[#7E8056]/25 dark:text-white font-semibold'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-[#7E8056]/10 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="absolute left-2 flex h-3 w-3 items-center justify-center">
                      {isSelected && (
                        <Check className="h-3 w-3 text-[#7E8056] dark:text-[#A4A77E]" />
                      )}
                    </span>
                    <span className={mono ? 'font-mono' : ''}>{opt}</span>
                  </button>
                );
              })}
              {showCustomUseOption && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect?.(trimmedSearch);
                    setOpen(false);
                    setSearch('');
                  }}
                  className="relative flex w-full items-center rounded-lg py-2 pl-7 pr-2.5 text-xs text-left cursor-pointer transition-colors border-t border-slate-100 dark:border-white/10 mt-1 text-[#6C6F4D] dark:text-[#C2B59B] font-semibold hover:bg-[#7E8056]/10"
                >
                  <span>Use ZIP: <span className="font-mono">{trimmedSearch}</span></span>
                </button>
              )}
              {extraOption && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect?.(extraOption.value);
                    setOpen(false);
                    setSearch('');
                  }}
                  className="relative flex w-full items-center rounded-lg py-2 pl-7 pr-2.5 text-xs text-left cursor-pointer transition-colors border-t border-slate-100 dark:border-white/10 mt-1 text-[#6C6F4D] dark:text-[#C2B59B] font-semibold hover:bg-[#7E8056]/10"
                >
                  <span>{extraOption.label}</span>
                </button>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Searchable USA State -> City -> ZIP Code dropdowns
 * matching the Admin Dashboard Regions module (country-state-city + Zippopotam).
 */
export default function ServiceAddressDropdowns({
  regions = [],
  stateValue = '',
  cityValue = '',
  zipValue = '',
  isManualMode = false,
  onManualModeChange,
  onStateChange,
  onCityChange,
  onZipChange,
  disabled = false,
  required = false,
  compact = false,
  allowOther = false,
}) {
  const [fetchedZips, setFetchedZips] = useState([]);
  const [loadingZips, setLoadingZips] = useState(false);

  const selectedStateObj = useMemo(
    () => US_STATES.find((s) => s.name.toLowerCase() === stateValue.trim().toLowerCase()) || null,
    [stateValue]
  );

  const stateOptions = useMemo(() => {
    const list = US_STATES.map((s) => s.name);
    if (!isManualMode && stateValue && !list.includes(stateValue)) {
      list.unshift(stateValue);
    }
    return list;
  }, [stateValue, isManualMode]);

  const cityOptions = useMemo(() => {
    if (!selectedStateObj?.isoCode) return [];
    const list = (City.getCitiesOfState(COUNTRY_ISO, selectedStateObj.isoCode) || []).map(
      (c) => c.name
    );
    const unique = Array.from(new Set(list));
    if (!isManualMode && cityValue && !unique.includes(cityValue)) {
      unique.unshift(cityValue);
    }
    return unique;
  }, [selectedStateObj, cityValue, isManualMode]);

  useEffect(() => {
    if (isManualMode || !cityValue || !selectedStateObj?.isoCode) {
      setFetchedZips([]);
      setLoadingZips(false);
      return undefined;
    }

    let active = true;
    setLoadingZips(true);
    fetchUsCityZipCodes(cityValue, selectedStateObj.isoCode)
      .then((zips) => {
        if (active) setFetchedZips(zips);
      })
      .finally(() => {
        if (active) setLoadingZips(false);
      });

    return () => {
      active = false;
    };
  }, [cityValue, selectedStateObj, isManualMode]);

  const zipOptions = useMemo(() => {
    const regionZips = getZipsForStateAndCity(regions, stateValue, cityValue);
    const combined = Array.from(new Set([...fetchedZips, ...regionZips]));
    if (!isManualMode && zipValue && !combined.includes(zipValue)) {
      combined.unshift(zipValue);
    }
    return combined;
  }, [fetchedZips, regions, stateValue, cityValue, zipValue, isManualMode]);

  const handleStateSelect = (val) => {
    if (val === OTHER_STATE_VALUE) {
      onManualModeChange?.(true);
      return;
    }
    onManualModeChange?.(false);
    onStateChange?.(val);
    onCityChange?.('');
    onZipChange?.('');
  };

  const handleCitySelect = (val) => {
    onCityChange?.(val);
    onZipChange?.('');
  };

  const labelClass = compact
    ? 'text-[11px] font-semibold text-slate-600 dark:text-slate-300 block'
    : 'block font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  const triggerClass = compact
    ? 'w-full h-9 text-xs rounded-xl bg-white dark:bg-black/40 border-slate-200/90 dark:border-white/15'
    : `w-full h-10 text-xs rounded-xl border-slate-200 dark:border-white/15 ${
        disabled
          ? 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed opacity-100'
          : 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
      }`;

  const textInputClass = compact
    ? 'w-full h-9 px-3.5 rounded-xl border border-slate-200/90 dark:border-white/15 bg-white dark:bg-black/40 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#7E8056]'
    : `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs focus:outline-none focus:border-[#7E8056] ${
        disabled
          ? 'bg-slate-100/80 dark:bg-white/5 text-slate-900 dark:text-white font-medium cursor-not-allowed'
          : 'bg-white dark:bg-black/40 text-slate-900 dark:text-white'
      }`;

  return (
    <div className="space-y-3">
      {/* Row 1: State & City */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? 'gap-3' : 'gap-4'}`}>
        <div className={compact ? 'space-y-1' : ''}>
          <div className="flex items-center justify-between">
            <label className={labelClass}>
              State{required ? ' *' : ''}
            </label>
            {allowOther && isManualMode && !disabled && (
              <button
                type="button"
                onClick={() => onManualModeChange?.(false)}
                className="text-[11px] font-semibold text-[#7E8056] hover:underline cursor-pointer mb-1"
              >
                Use State list
              </button>
            )}
          </div>
          {allowOther && isManualMode ? (
            <input
              type="text"
              disabled={disabled}
              value={stateValue}
              onChange={(e) => onStateChange?.(e.target.value)}
              placeholder="Enter State"
              className={textInputClass}
            />
          ) : (
            <SearchableDropdown
              value={stateValue}
              options={stateOptions}
              placeholder="Select State"
              searchPlaceholder="Search state..."
              emptyText="No matching state"
              disabled={disabled}
              onSelect={handleStateSelect}
              triggerClass={triggerClass}
              extraOption={
                allowOther
                  ? { value: OTHER_STATE_VALUE, label: 'Other / Enter Manually' }
                  : null
              }
            />
          )}
        </div>

        <div className={compact ? 'space-y-1' : ''}>
          <label className={labelClass}>
            City{required ? ' *' : ''}
          </label>
          {allowOther && isManualMode ? (
            <input
              type="text"
              disabled={disabled}
              value={cityValue}
              onChange={(e) => onCityChange?.(e.target.value)}
              placeholder="Enter City"
              className={textInputClass}
            />
          ) : (
            <SearchableDropdown
              value={cityValue}
              options={cityOptions}
              placeholder={stateValue ? 'Select City' : 'Select State first'}
              searchPlaceholder="Search city..."
              emptyText="No matching city"
              disabled={disabled || (!stateValue && !cityValue)}
              onSelect={handleCitySelect}
              triggerClass={triggerClass}
            />
          )}
        </div>
      </div>

      {/* Row 2: ZIP Code */}
      <div className={compact ? 'space-y-1' : ''}>
        <label className={labelClass}>
          ZIP Code{required ? ' *' : ''}
        </label>
        {allowOther && isManualMode ? (
          <input
            type="text"
            disabled={disabled}
            value={zipValue}
            onChange={(e) => onZipChange?.(e.target.value)}
            placeholder="e.g. 95814"
            className={textInputClass}
          />
        ) : (
          <SearchableDropdown
            value={zipValue}
            options={zipOptions}
            placeholder={
              !stateValue
                ? 'Select State first'
                : !cityValue
                  ? 'Select City first'
                  : 'Select or search ZIP Code'
            }
            searchPlaceholder="Search or enter ZIP code..."
            emptyText="Type a 5-digit ZIP code above"
            disabled={disabled || (!cityValue && !zipValue)}
            loading={loadingZips}
            allowCustomTypedValue
            onSelect={(val) => onZipChange?.(val)}
            triggerClass={triggerClass}
            mono
          />
        )}
      </div>
    </div>
  );
}
