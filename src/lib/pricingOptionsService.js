import { supabase, isSupabaseConfigured } from './supabaseClient';
import { COLOR_SWATCHES } from '../data/mockData';

export const DEFAULT_PRICING_OPTIONS = {
  tonnage_tiers: [
    { id: '2.0', label: '2.0 Ton', coverage: '900 – 1,200 sq ft', idealFor: 'Condos, Small Single Family', basePrice: 5800, monthlyPrice: 242, status: 'Active' },
    { id: '2.5', label: '2.5 Ton', coverage: '1,200 – 1,500 sq ft', idealFor: 'Medium Ranch, Multi-level Townhome', basePrice: 6200, monthlyPrice: 258, status: 'Active' },
    { id: '3.0', label: '3.0 Ton', coverage: '1,500 – 1,900 sq ft', idealFor: 'Standard 3-Bedroom Home', basePrice: 6500, monthlyPrice: 270, isPopular: true, status: 'Active' },
    { id: '4.0', label: '4.0 Ton', coverage: '1,900 – 2,500 sq ft', idealFor: 'Large Single Family, High Ceilings', basePrice: 7200, monthlyPrice: 300, status: 'Active' },
    { id: '5.0', label: '5.0 Ton', coverage: '2,500 – 3,200 sq ft', idealFor: 'Spacious Multi-Zone Residential', basePrice: 7900, monthlyPrice: 329, status: 'Active' },
  ],
  airflow_configurations: [
    {
      id: 'upflow',
      label: 'Upflow Configuration',
      desc: 'Basement or crawlspace installations delivering air upward into trunk ducts.',
      leadTime: '3-5 business days',
      clearance: '24" front service clearance, 2\'x6\' structural wood or steel chassis framing.',
      refrigerantSpec: '3/4" x 3/8" (2-3 Ton) or 7/8" x 3/8" (3-5 Ton)',
      active: true,
      surcharge: 0,
    },
    {
      id: 'downflow',
      label: 'Downflow Configuration',
      desc: 'Utility closet or attic installations discharging conditioned air downward.',
      leadTime: '5-7 business days',
      clearance: 'Sub-base plenum isolation required, certified fire-rated floor collar.',
      refrigerantSpec: '3/4" x 3/8" (2-3 Ton) or 7/8" x 3/8" (3-5 Ton)',
      active: true,
      surcharge: 0,
    },
    {
      id: 'horizontal',
      label: 'Horizontal Configuration',
      desc: 'Attics or narrow crawlspaces with horizontal airflow distribution.',
      leadTime: '4-6 business days',
      clearance: 'Suspension trapeze with rubber vibration isolators, 30" catwalk access.',
      refrigerantSpec: '7/8" x 3/8" with P-trap oil return under 80 ft',
      active: true,
      surcharge: 0,
    },
  ],
  color_spectrum: [
    ...COLOR_SWATCHES.map((s, idx) => ({
      id: s.id,
      hex: s.hex,
      code: s.tag,
      name: s.name,
      text: s.textHex || '#FFFFFF',
      palette: 'Tactical',
      isDefault: idx === 0,
    })),
    { id: 'matte-obsidian', hex: '#181B1E', code: 'RAL-9005', name: 'Matte Obsidian', text: '#FFFFFF', palette: 'Architectural' },
    { id: 'dark-charcoal', hex: '#373A3C', code: 'RAL-7021', name: 'Dark Charcoal', text: '#FFFFFF', palette: 'Architectural' },
    { id: 'dark-sea-grey', hex: '#4D5656', code: 'RAL-7016', name: 'Dark Sea Grey', text: '#FFFFFF', palette: 'Architectural' },
    { id: 'cool-silver', hex: '#90999E', code: 'RAL-7001', name: 'Cool Silver', text: '#121417', palette: 'Architectural' },
    { id: 'alabaster-white', hex: '#E8E9E7', code: 'RAL-9010', name: 'Alabaster White', text: '#121417', palette: 'Architectural' },
    { id: 'terracotta-rust', hex: '#B34B2B', code: 'RAL-8004', name: 'Terracotta Rust', text: '#FFFFFF', palette: 'Architectural' },
    { id: 'deep-navy', hex: '#2C4257', code: 'RAL-5003', name: 'Deep Navy', text: '#FFFFFF', palette: 'Architectural' },
    { id: 'espresso-brown', hex: '#4E3A2B', code: 'RAL-8017', name: 'Espresso Brown', text: '#FFFFFF', palette: 'Architectural' },
  ],
  surface_finishes: [
    { id: 'Matte Powder-Coat', label: 'Matte Powder-Coat', active: true },
    { id: 'Satin', label: 'Satin', active: true },
    { id: 'Semi-Gloss', label: 'Semi-Gloss', active: true },
    { id: 'Anodized', label: 'Anodized', active: true },
  ],
  panel_textures: [
    { id: 'Smooth', label: 'Smooth', active: true },
    { id: 'Brushed Metal', label: 'Brushed Metal', active: true },
    { id: 'Ribbed', label: 'Architectural Ribbed', active: true },
    { id: 'Fine Grain', label: 'Fine Grain', active: true },
  ],
  financing_plans: [
    { id: 'plan-24m', apr: 0, name: '24-Month Plan', active: true, subtitle: '0.00% APR ($6,500 total)', monthlyPrice: 270, durationMonths: 24 },
    { id: 'plan-48m', apr: 4.99, name: '48-Month Plan', active: true, subtitle: '4.99% APR ($7,152 total)', monthlyPrice: 149, durationMonths: 48 },
    { id: 'plan-swap', apr: 0, name: 'Modular Swap Plan', active: true, subtitle: 'Subscription compartment refresh', monthlyPrice: 45, durationMonths: 0 },
  ],
  information_sources: [
    { id: 'src-1', label: 'Homeowner', active: true },
    { id: 'src-2', label: 'Licensed HVAC Contractor', active: true },
    { id: 'src-3', label: 'Builder', active: true },
    { id: 'src-4', label: 'Architect / Engineer', active: true },
    { id: 'src-5', label: 'Property Manager', active: true },
    { id: 'src-6', label: 'Other', active: true },
  ],
  installation_environments: [
    { id: 'env-1', label: 'Closet', active: true },
    { id: 'env-2', label: 'Attic', active: true },
    { id: 'env-3', label: 'Basement', active: true },
    { id: 'env-4', label: 'Roof', active: true },
    { id: 'env-5', label: 'Mechanical Room', active: true },
    { id: 'env-6', label: 'Crawlspace', active: true },
  ],
  swappable_modules: [
    { id: 1, shortName: 'Blower Compartment', name: 'Compartment 1: Blower Compartment', price: 1250, iconName: 'Wind', status: 'Operational', active: true },
    { id: 2, shortName: 'Heating Compartment', name: 'Compartment 2: Heating Compartment', price: 1400, iconName: 'Flame', status: 'Operational', active: true },
    { id: 3, shortName: 'Evaporator Coil Compartment', name: 'Compartment 3: Evaporator Coil Compartment', price: 1650, iconName: 'Snowflake', status: 'Operational', active: true },
    { id: 4, shortName: 'Filtration Compartment', name: 'Compartment 4: Filtration Compartment', price: 650, iconName: 'Box', status: 'Operational', active: true },
  ],
  compatibility_questions: [
    {
      id: 'compat-1',
      active: true,
      options: ['Yes, there is enough room', 'Not sure, I need a site visit'],
      optional: false,
      question: 'Is there enough room around the unit to install it and service it later?',
      stepLabel: 'Space & Clearance',
    },
    {
      id: 'compat-2',
      active: true,
      options: ['Natural Gas', 'Propane', 'Not sure'],
      optional: false,
      question: 'What fuel will the system use?',
      stepLabel: 'Fuel Source',
    },
    {
      id: 'compat-3',
      active: true,
      options: ['208/230V Single-Phase', '208V 3-Phase Commercial', 'Not sure'],
      optional: false,
      question: 'What type of electrical power is available at the installation area?',
      stepLabel: 'Electrical Power',
    },
    {
      id: 'compat-4',
      active: true,
      options: ['Under 80 ft', 'Over 80 ft', 'Not sure'],
      optional: true,
      question: 'Roughly how far will the indoor unit be from the outdoor unit?',
      stepLabel: 'Unit Distance',
    },
    {
      id: 'compat-5',
      active: true,
      options: ['Yes', 'No, I need help with this', 'Not sure'],
      optional: false,
      question: "Will the unit sit on a strong, level platform made of 2'x6' wood or equivalent steel?",
      stepLabel: 'Support Platform',
    },
  ],
};

export function isActiveOption(item) {
  return Boolean(item) && item.active !== false && item.status !== 'Inactive';
}

export function getAirflowValue(item) {
  const raw = item?.label || item?.id || '';
  return raw.replace(/\s*Configuration$/i, '').trim() || raw;
}

export function findColorMeta(hex, colorSpectrum = []) {
  if (!hex) return null;
  const target = hex.toLowerCase();
  const fromSpectrum = colorSpectrum.find((c) => c.hex?.toLowerCase() === target);
  if (fromSpectrum) return fromSpectrum;
  const fromFallback = COLOR_SWATCHES.find((c) => c.hex?.toLowerCase() === target);
  return fromFallback
    ? { ...fromFallback, text: fromFallback.textHex || '#FFFFFF', code: fromFallback.tag }
    : null;
}

export async function fetchPricingOptions() {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_PRICING_OPTIONS;
  }

  try {
    const { data, error } = await supabase
      .from('pricing_options')
      .select('key, data');

    if (error || !Array.isArray(data) || data.length === 0) {
      if (error) {
        console.warn('[PricingOptions] Failed to fetch from Supabase, using defaults:', error.message);
      }
      return DEFAULT_PRICING_OPTIONS;
    }

    const merged = { ...DEFAULT_PRICING_OPTIONS };
    for (const row of data) {
      if (row?.key && Array.isArray(row.data)) {
        merged[row.key] = row.data;
      }
    }
    return merged;
  } catch (err) {
    console.warn('[PricingOptions] Unexpected error fetching options:', err?.message);
    return DEFAULT_PRICING_OPTIONS;
  }
}

export function subscribePricingOptions(onChange) {
  if (!isSupabaseConfigured || !supabase || typeof onChange !== 'function') {
    return () => {};
  }

  const channel = supabase
    .channel('pricing-options-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'pricing_options' },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
