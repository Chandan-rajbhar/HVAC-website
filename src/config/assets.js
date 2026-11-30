/**
 * Centralized Media & Asset Registry
 *
 * All placeholder imagery, product renderings, brand logos, and demonstration
 * videos across the website, portals, and dashboards are mapped here.
 *
 * HOW TO SWAP IN OFFICIAL 3D RENDERINGS:
 * 1. Drop the approved 3D rendering files into `/public/images/renderings/`
 * 2. Update the corresponding paths in `PRODUCT_RENDERINGS` or `HERO_BACKGROUNDS` below.
 * No component or page files need to be touched.
 */

export const BRAND_ASSETS = {
  wordmarkLogo: '/images/no-tech-hvac-logo.png',
  sealLogo: '/images/notech-seal-logo.png',
  parentLogoLight: '/images/local-industries-logo.png',
  parentLogoDark: '/images/local-industries-logo-dark.png',
};

export const PRODUCT_RENDERINGS = {
  // Temporary placeholder renderings — replace with `/images/renderings/<filename>` when available
  heroFallbackUnit: '/images/hero-bg-unit.jpg',
  interactiveDemoUnit: '/images/demo-interactive-aura-unit.jpg',
  customizerUnit: '/images/customize-hvac-unit.jpg',
  buyersPreviewUnit: '/images/buyers-hero-unit.jpg',
  notFoundUnit: '/images/slices/404-landscape-unit.jpg',
  technicianPortalsCard: '/images/slices/technician-portals-card.jpg',
  investorFutureUnit: '/images/investor-smarter-future.jpg',
};

export const HERO_BACKGROUNDS = {
  buyersHero: '/images/buyers-hero-bg.jpg',
  contractorHero: '/images/contractor-hero-tech.jpg',
  authorizationHero: '/images/local-mechanical-hero-bg.jpg',
  investorHero: '/images/investor-hero-building.jpg',
  reservationsHero: '/images/reservations-hero-calendar.jpg',
  manageContractorHero: '/images/manage-contractor-hero.jpg',
  helpHero: '/images/help-robot-hero.jpg',
  authLoginSide: '/images/auth-login-side.jpg',
  authSignupSide: '/images/auth-signup-side.jpg',
};

export const VIDEO_ASSETS = {
  heroPrimary: '/videos/hero-background-video.mp4?v=gemini',
  heroFallback: '/videos/gemini_generated_hero.mp4',
  trainingPrimary: '/videos/hero-background-video.mp4',
  trainingFallback: '/videos/gemini_generated_hero.mp4',
  trainingPoster: '/images/demo-interactive-aura-unit.jpg',
};
