// Preliminary compatibility rules & supported model specs for Step 2.
// Final verification is always performed on site by a certified contractor.

export const COMPATIBILITY_CONFIG = {
  // Toggle to true only when an All-Electric model is officially supported
  supportsAllElectric: false,

  // Fuels supported by the standard No-Tech Modular HVAC lineup
  supportedFuels: ['Natural Gas', 'Propane'],

  // Electrical power specs supported by the selected model
  supportedVoltagesByModel: {
    default: ['208/230V Single-Phase', '208V 3-Phase Commercial'],
  },
};

export function getSupportedVoltages(tonnage) {
  return (
    COMPATIBILITY_CONFIG.supportedVoltagesByModel[tonnage] ||
    COMPATIBILITY_CONFIG.supportedVoltagesByModel.default
  );
}

export function getFuelOptions() {
  const base = ['Natural Gas', 'Propane'];
  if (COMPATIBILITY_CONFIG.supportsAllElectric) {
    base.push('All-Electric');
  }
  base.push('Not sure');
  return base;
}

export function evaluatePreliminaryCompatibility({
  tonnage,
  spaceAnswer,
  fuelSource,
  voltage,
  lineLength,
  platformAnswer,
}) {
  const supportedVoltages = getSupportedVoltages(tonnage);
  const supportedFuels = COMPATIBILITY_CONFIG.supportsAllElectric
    ? [...COMPATIBILITY_CONFIG.supportedFuels, 'All-Electric']
    : COMPATIBILITY_CONFIG.supportedFuels;

  const unsupportedReasons = [];
  if (fuelSource && fuelSource !== 'Not sure' && !supportedFuels.includes(fuelSource)) {
    unsupportedReasons.push(
      `${fuelSource} is not supported by the ${tonnage || 'selected'} configuration.`
    );
  }
  if (voltage && voltage !== 'Not sure' && !supportedVoltages.includes(voltage)) {
    unsupportedReasons.push(
      `${voltage} is not supported by the ${tonnage || 'selected'} configuration.`
    );
  }

  const siteVisitItems = [];
  if (spaceAnswer === 'Not sure, I need a site visit') {
    siteVisitItems.push('Space and service clearance around the unit');
  }
  if (fuelSource === 'Not sure') {
    siteVisitItems.push('Available fuel source at the property');
  }
  if (voltage === 'Not sure') {
    siteVisitItems.push('Electrical power supply at the installation area');
  }
  if (lineLength === 'Not sure' || lineLength === 'Over 80 ft') {
    siteVisitItems.push('Distance and routing between indoor and outdoor units');
  }
  if (platformAnswer === 'No, I need help with this' || platformAnswer === 'Not sure') {
    siteVisitItems.push("2'x6' wood or equivalent steel support platform");
  }

  const requiredAnswered = Boolean(
    spaceAnswer && fuelSource && voltage && platformAnswer
  );

  if (!requiredAnswered) {
    return {
      status: 'incomplete',
      canContinue: false,
      unsupportedReasons,
      siteVisitItems,
    };
  }

  if (unsupportedReasons.length > 0) {
    return {
      status: 'unsupported',
      canContinue: false,
      unsupportedReasons,
      siteVisitItems,
    };
  }

  if (siteVisitItems.length > 0) {
    return {
      status: 'site_visit',
      canContinue: true,
      unsupportedReasons: [],
      siteVisitItems,
    };
  }

  return {
    status: 'compatible',
    canContinue: true,
    unsupportedReasons: [],
    siteVisitItems: [],
  };
}
