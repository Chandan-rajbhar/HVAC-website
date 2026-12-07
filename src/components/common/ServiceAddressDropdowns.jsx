import React, { useState, useMemo } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

/**
 * Cascading Service Region -> State -> City -> ZIP dropdowns
 * synced with active service regions from the Admin Dashboard.
 */
export default function ServiceAddressDropdowns({
  regions = [],
  regionValue = '',
  stateValue = '',
  cityValue = '',
  zipValue = '',
  onRegionChange,
  onStateChange,
  onCityChange,
  onZipChange,
  disabled = false,
  required = false,
  compact = false,
}) {
  const [zipOpen, setZipOpen] = useState(false);
  const [zipSearch, setZipSearch] = useState('');

  const selectedRegion = useMemo(
    () => regions.find((r) => r.name === regionValue) || null,
    [regions, regionValue]
  );

  const stateOptions = useMemo(() => {
    const list = selectedRegion?.states ? [...selectedRegion.states] : [];
    if (stateValue && !list.includes(stateValue)) list.unshift(stateValue);
    return list;
  }, [selectedRegion, stateValue]);

  const cityOptions = useMemo(() => {
    const list = selectedRegion?.cities ? [...selectedRegion.cities] : [];
    if (cityValue && !list.includes(cityValue)) list.unshift(cityValue);
    return list;
  }, [selectedRegion, cityValue]);

  const zipOptions = useMemo(() => {
    const list = selectedRegion?.zip_codes ? [...selectedRegion.zip_codes] : [];
    if (zipValue && !list.includes(zipValue)) list.unshift(zipValue);
    return list;
  }, [selectedRegion, zipValue]);

  const filteredZips = useMemo(() => {
    const q = zipSearch.trim().toLowerCase();
    if (!q) return zipOptions;
    return zipOptions.filter((z) => z.toLowerCase().includes(q));
  }, [zipOptions, zipSearch]);

  const handleRegionSelect = (newRegionName) => {
    onRegionChange?.(newRegionName);
    const nextRegion = regions.find((r) => r.name === newRegionName);
    if (!nextRegion) return;

    // Auto-select single state or reset if invalid for new region
    if (nextRegion.states.length === 1) {
      onStateChange?.(nextRegion.states[0]);
    } else if (!nextRegion.states.includes(stateValue)) {
      onStateChange?.('');
    }

    if (!nextRegion.cities.includes(cityValue)) {
      onCityChange?.('');
    }

    if (!nextRegion.zip_codes.includes(zipValue)) {
      onZipChange?.('');
    }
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

  return (
    <div className="space-y-3">
      {/* Service Region Dropdown */}
      <div className={compact ? 'space-y-1' : ''}>
        <label className={labelClass}>
          Service Region{required ? ' *' : ''}
        </label>
        <Select
          value={regionValue || undefined}
          onValueChange={handleRegionSelect}
          disabled={disabled}
        >
          <SelectTrigger className={triggerClass}>
            <SelectValue placeholder="Select service region" />
          </SelectTrigger>
          <SelectContent>
            {regions.map((r) => (
              <SelectItem key={r.id || r.name} value={r.name} className="text-xs">
                {r.name}{r.state ? ` (${r.state})` : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* State -> City -> ZIP */}
      <div className={`grid grid-cols-1 sm:grid-cols-3 ${compact ? 'gap-3' : 'gap-4'}`}>
        {/* State */}
        <div className={compact ? 'space-y-1' : ''}>
          <label className={labelClass}>
            State{required ? ' *' : ''}
          </label>
          <Select
            value={stateValue || undefined}
            onValueChange={(val) => onStateChange?.(val)}
            disabled={disabled || (!selectedRegion && !stateValue)}
          >
            <SelectTrigger className={triggerClass}>
              <SelectValue
                placeholder={selectedRegion ? 'Select state' : 'Select region first'}
              />
            </SelectTrigger>
            <SelectContent>
              {stateOptions.map((st) => (
                <SelectItem key={st} value={st} className="text-xs">
                  {st}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* City */}
        <div className={compact ? 'space-y-1' : ''}>
          <label className={labelClass}>
            City{required ? ' *' : ''}
          </label>
          <Select
            value={cityValue || undefined}
            onValueChange={(val) => onCityChange?.(val)}
            disabled={disabled || (!selectedRegion && !cityValue)}
          >
            <SelectTrigger className={triggerClass}>
              <SelectValue
                placeholder={selectedRegion ? 'Select city' : 'Select region first'}
              />
            </SelectTrigger>
            <SelectContent>
              {cityOptions.map((ct) => (
                <SelectItem key={ct} value={ct} className="text-xs">
                  {ct}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* ZIP / Postal Code (Searchable Dropdown) */}
        <div className={compact ? 'space-y-1' : ''}>
          <label className={labelClass}>
            {compact ? 'ZIP / Pincode' : 'ZIP'}{required ? ' *' : ''}
          </label>
          <Popover
            open={!disabled && zipOpen}
            onOpenChange={(next) => {
              if (disabled) return;
              setZipOpen(next);
              if (!next) setZipSearch('');
            }}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                disabled={disabled || (!selectedRegion && !zipValue)}
                className={`flex items-center justify-between px-3 py-1.5 border shadow-sm transition-all focus:outline-none focus:border-[#7E8056] focus:ring-2 focus:ring-[#7E8056]/25 ${triggerClass} ${
                  disabled || (!selectedRegion && !zipValue)
                    ? 'disabled:cursor-not-allowed'
                    : 'cursor-pointer'
                }`}
              >
                <span
                  className={`truncate ${
                    zipValue
                      ? 'text-slate-900 dark:text-white font-medium'
                      : 'text-slate-400 dark:text-slate-500 font-normal'
                  }`}
                >
                  {zipValue || (selectedRegion ? 'Select ZIP' : 'Select region first')}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 flex-shrink-0 ml-2" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-[var(--radix-popover-trigger-width)] min-w-[180px] p-0 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#1C1E22] shadow-lg overflow-hidden z-50"
            >
              <div className="p-2 border-b border-slate-100 dark:border-white/10 flex items-center gap-1.5 bg-slate-50/70 dark:bg-black/20">
                <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <input
                  type="text"
                  value={zipSearch}
                  onChange={(e) => setZipSearch(e.target.value)}
                  placeholder="Search ZIP..."
                  autoFocus
                  className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <div className="max-h-52 overflow-y-auto p-1">
                {filteredZips.length === 0 ? (
                  <div className="py-3 px-2 text-center text-[11px] text-slate-400">
                    No matching ZIP code
                  </div>
                ) : (
                  filteredZips.map((z) => {
                    const isSelected = z === zipValue;
                    return (
                      <button
                        key={z}
                        type="button"
                        onClick={() => {
                          onZipChange?.(z);
                          setZipOpen(false);
                          setZipSearch('');
                        }}
                        className={`relative flex w-full items-center rounded-lg py-1.5 pl-7 pr-2.5 text-xs text-left cursor-pointer transition-colors ${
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
                        <span className="font-mono">{z}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
}
