import { supabase, isSupabaseConfigured } from './supabaseClient';

export function parseRegionStates(stateStr) {
  if (!stateStr) return [];
  return Array.from(
    new Set(
      String(stateStr)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

function normalizeRegion(row) {
  return {
    ...row,
    states: parseRegionStates(row?.state),
    cities: Array.isArray(row?.cities) ? row.cities.map((c) => String(c).trim()).filter(Boolean) : [],
    zip_codes: Array.isArray(row?.zip_codes) ? row.zip_codes.map((z) => String(z).trim()).filter(Boolean) : [],
  };
}

export const DEFAULT_REGIONS = [
  normalizeRegion({
    id: 'dfwm-01',
    name: 'Dallas-Fort Worth Metro',
    code: 'DFWM-01',
    state: 'Texas',
    is_active: true,
    cities: ['Dallas', 'Arlington', 'Plano', 'Fort Worth'],
    zip_codes: ['75065', '75201', '75202', '75203', '75204', '75205', '75023', '75024', '75025', '76001', '76101'],
  }),
  normalizeRegion({
    id: 'ctc-01',
    name: 'Central Texas Corridor',
    code: 'CTC-01',
    state: 'Texas',
    is_active: true,
    cities: ['Austin', 'Round Rock', 'San Antonio'],
    zip_codes: ['73301', '78701', '78702', '78703', '78664', '78680', '78201', '78202'],
  }),
  normalizeRegion({
    id: 'ntsm-01',
    name: 'Northeast Tri-State Metro',
    code: 'NTSM-01',
    state: 'New York, New Jersey, Connecticut',
    is_active: true,
    cities: ['New York City', 'White Plains', 'Yonkers', 'Newark', 'Jersey City', 'Hoboken', 'Stamford', 'Bridgeport'],
    zip_codes: ['10001', '10002', '10601', '10701', '07101', '07302', '07030', '06901', '06601'],
  }),
  normalizeRegion({
    id: 'pvm-01',
    name: 'Phoenix Valley Metro',
    code: 'PVM-01',
    state: 'Arizona',
    is_active: true,
    cities: ['Phoenix', 'Scottsdale', 'Mesa', 'Tempe'],
    zip_codes: ['85001', '85002', '85003', '85250', '85251', '85201', '85280', '85281'],
  }),
];

export async function fetchActiveRegions() {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_REGIONS;
  }

  try {
    const { data, error } = await supabase
      .from('regions')
      .select('id, name, code, state, cities, zip_codes, is_active, description')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error || !Array.isArray(data) || data.length === 0) {
      if (error) {
        console.warn('[Regions] Failed to fetch active regions, using defaults:', error.message);
      }
      return DEFAULT_REGIONS;
    }

    return data.map(normalizeRegion);
  } catch (err) {
    console.warn('[Regions] Unexpected error fetching regions:', err?.message);
    return DEFAULT_REGIONS;
  }
}

export function subscribeRegions(onChange) {
  if (!isSupabaseConfigured || !supabase || typeof onChange !== 'function') {
    return () => {};
  }

  const channel = supabase
    .channel('regions-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'regions' },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function findMatchingRegion(regions = [], { regionName = '', state = '', city = '', zip = '' } = {}) {
  if (!Array.isArray(regions) || regions.length === 0) return null;

  if (regionName) {
    const byName = regions.find(
      (r) => r.name?.toLowerCase() === regionName.trim().toLowerCase()
    );
    if (byName) return byName;
  }

  const cleanZip = zip?.trim();
  if (cleanZip) {
    const byZip = regions.find((r) => r.zip_codes.includes(cleanZip));
    if (byZip) return byZip;
  }

  const cleanCity = city?.trim().toLowerCase();
  if (cleanCity) {
    const byCity = regions.find((r) =>
      r.cities.some((c) => c.toLowerCase() === cleanCity)
    );
    if (byCity) return byCity;
  }

  const cleanState = state?.trim().toLowerCase();
  if (cleanState) {
    const byState = regions.find((r) =>
      r.states.some((s) => s.toLowerCase() === cleanState)
    );
    if (byState) return byState;
  }

  return null;
}

export function getActiveStates(regions = []) {
  const set = new Set();
  for (const r of regions) {
    for (const s of r.states || []) {
      if (s) set.add(s);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function getCitiesForState(regions = [], stateName = '') {
  if (!stateName) return [];
  const target = stateName.trim().toLowerCase();
  const set = new Set();
  for (const r of regions) {
    const hasState = (r.states || []).some((s) => s.toLowerCase() === target);
    if (hasState) {
      for (const c of r.cities || []) {
        if (c) set.add(c);
      }
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function getZipsForStateAndCity(regions = [], stateName = '', cityName = '') {
  if (!stateName) return [];
  const targetState = stateName.trim().toLowerCase();
  const targetCity = cityName.trim().toLowerCase();
  const matching = regions.filter((r) => {
    const hasState = (r.states || []).some((s) => s.toLowerCase() === targetState);
    if (!hasState) return false;
    if (!targetCity) return true;
    return (r.cities || []).some((c) => c.toLowerCase() === targetCity);
  });
  const sourceRegions = matching.length > 0
    ? matching
    : regions.filter((r) => (r.states || []).some((s) => s.toLowerCase() === targetState));

  const set = new Set();
  for (const r of sourceRegions) {
    for (const z of r.zip_codes || []) {
      if (z) set.add(z);
    }
  }
  return Array.from(set);
}

export function resolveRegionName(regions = [], { state = '', city = '', zip = '' } = {}) {
  const matched = findMatchingRegion(regions, { zip, city, state });
  return matched?.name || '';
}
