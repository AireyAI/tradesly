export const LAUNCH = Object.freeze({
  area: 'United Kingdom',
  matchingPolicy: 'shared-3',
  maxBuyers: 3,
  consentVersion: '2026-11-04-shared-3',
});
// Job categories; ids double as niche_slug for the admin and buyer records.
export const CATEGORIES = Object.freeze([
  'roofing', 'guttering', 'windows-doors', 'garden-landscaping', 'fencing', 'driveways',
  'painting', 'plastering', 'flooring', 'kitchens', 'bathrooms', 'electrical',
  'drains-plumbing', 'boilers', 'solar', 'heat-pumps', 'loft-conversions', 'cleaning', 'scaffolding',
]);
export const TIMEFRAMES = Object.freeze(['asap', '3-months', 'researching']);
export function isLaunchPostcode(postcode) {
  return /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/.test(String(postcode).trim().toUpperCase());
}
export function isLaunchOutward(postcode) {
  return /^[A-Z]{1,2}\d[A-Z\d]?$/.test(String(postcode).trim().toUpperCase());
}
export function isUkPhone(phone) {
  const digits = String(phone).replace(/[\s()-]/g, '').replace(/^\+44/, '0');
  return /^0\d{9,10}$/.test(digits);
}
