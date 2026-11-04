// Quote-funnel fields shared by worker.mjs and intake-handlers.mjs.
// Returns { error } or { job, contact } with cleaned values.
import { TIMEFRAMES, isUkPhone } from './launch-config.mjs';

const JOB_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const isPrice = v => v === null || v === undefined || (Number.isFinite(v) && v >= 0 && v <= 1_000_000);

export function cleanQuoteFields(payload) {
  const { job_id, answers = {}, estimate_low = null, estimate_high = null, name, phone, timeframe, homeowner } = payload;

  if (typeof job_id !== 'string' || job_id.length > 60 || !JOB_ID.test(job_id)) return { error: 'job_id missing or invalid' };
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return { error: 'answers must be an object' };
  const answerEntries = Object.entries(answers);
  if (answerEntries.length > 6 || answerEntries.some(([k, v]) => !JOB_ID.test(k) || typeof v !== 'string' || v.length > 60)) {
    return { error: 'answers invalid' };
  }
  if (!isPrice(estimate_low) || !isPrice(estimate_high)) return { error: 'estimate invalid' };
  if ((estimate_low ?? null) !== null && (estimate_high ?? null) !== null && estimate_low > estimate_high) return { error: 'estimate invalid' };
  if (typeof name !== 'string' || !name.trim() || name.length > 100) return { error: 'name required' };
  if (typeof phone !== 'string' || !isUkPhone(phone)) return { error: 'UK phone number required' };
  if (!TIMEFRAMES.includes(timeframe)) return { error: 'timeframe invalid' };
  if (typeof homeowner !== 'boolean') return { error: 'homeowner must be true or false' };

  return {
    job: {
      id: job_id,
      answers: Object.fromEntries(answerEntries),
      estimate_low: estimate_low ?? null,
      estimate_high: estimate_high ?? null,
      pricing_version: typeof payload.pricing_version === 'string' ? payload.pricing_version.slice(0, 20) : null,
    },
    contact: { name: name.trim(), phone: phone.trim(), timeframe, homeowner },
  };
}
