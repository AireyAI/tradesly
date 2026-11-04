// Generates the public pages from the job catalogue (pricing/jobs.json) and legal copy.
// Static HTML first: step 1 of the price checker, the cost tables and all copy render without JavaScript.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CATEGORIES, TIMEFRAMES} from './launch-config.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const legal = JSON.parse(fs.readFileSync(path.join(root, 'legal-copy.json'), 'utf8'));
const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'pricing', 'jobs.json'), 'utf8'));
const SITE = 'https://tradesly.co.uk';

/* ---------- Catalogue checks: fail the build rather than publish a broken funnel ---------- */
for (const c of catalogue.categories) if (!CATEGORIES.includes(c.id)) throw new Error(`Category ${c.id} is not in launch-config CATEGORIES`);
for (const j of catalogue.jobs) {
  if (!catalogue.categories.some(c => c.id === j.category)) throw new Error(`Job ${j.id} has unknown category ${j.category}`);
  if (j.questions.filter(q => q.role === 'price').length !== 1) throw new Error(`Job ${j.id} needs exactly one price question`);
  if (j.questions.length > 6) throw new Error(`Job ${j.id} has more than 6 questions`);
}

/* ---------- Helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const money = v => '£' + Math.round(v).toLocaleString('en-GB');
const longDate = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
const lowerFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
const listJoin = items => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
const catById = Object.fromEntries(catalogue.categories.map(c => [c.id, c]));
const jobsIn = id => catalogue.jobs.filter(j => j.category === id);
const priceQuestion = job => job.questions.find(q => q.role === 'price');
const pricedOptions = job => priceQuestion(job).options.filter(o => Number.isFinite(o.low) && Number.isFinite(o.high));
const jobRange = job => { const p = pricedOptions(job); return p.length ? {low: Math.min(...p.map(o => o.low)), high: Math.max(...p.map(o => o.high))} : null; };
const regions = catalogue.regions.filter(r => Number.isFinite(r.factor) && r.factor !== 1);
const publishers = jobs => [...new Set(jobs.flatMap(j => j.sources.map(s => s.publisher)).filter(Boolean))];
const checkedDate = jobs => longDate(jobs.flatMap(j => j.sources.map(s => s.accessed)).filter(Boolean).sort().at(-1) || catalogue.pricing_version);

/* ---------- Icons: line icons for UI and for each trade (no trade photography) ---------- */
const svg = (paths, width = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const UI = {
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>', check: '<path d="m5 12 4 4L19 6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', back: '<path d="m15 6-6 6 6 6"/>', chev: '<path d="m6 9 6 6 6-6"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5m0 3.2v.3"/>'
};
const icon = (name, width) => svg(UI[name], width);
const TRADE_ICONS = {
  'roofing': '<path d="M2.5 12 12 4.5l9.5 7.5"/><path d="M5 10v10h14V10"/><path d="M15.5 6.8V3.5h2.5v5.3"/><path d="M10 20v-5h4v5"/>',
  'guttering': '<path d="M3 6h18"/><path d="M4 6v2.5A2.5 2.5 0 0 0 6.5 11h11A2.5 2.5 0 0 0 20 8.5V6"/><path d="M17 11v6.5a2.5 2.5 0 0 0 2.5 2.5H21"/><path d="M8 14.5v1.2M11 16.5v1.2"/>',
  'windows-doors': '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M4 12h16"/>',
  'garden-landscaping': '<path d="M20 3c1 11-5 17-13 14C4 9 9 3 20 3Z"/><path d="m4 21 11-12"/>',
  'fencing': '<path d="M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14"/><path d="M2.5 10.5h19M2.5 16.5h19"/>',
  'driveways': '<path d="M8.5 3 4 21M15.5 3 20 21"/><path d="M12 5.5v2.2M12 11v2.4M12 17v2.6"/>',
  'painting': '<rect x="3" y="3" width="15" height="6" rx="1.5"/><path d="M18 6h2.5v5H12v3"/><rect x="10.5" y="14" width="3" height="7" rx="1"/>',
  'plastering': '<path d="M3.5 14h13l4 4h-13Z"/><path d="M11 14V8.5"/><rect x="8.5" y="3.5" width="5" height="5" rx="1.2"/>',
  'flooring': '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 9.3h18M3 14.7h18M9.5 4v5.3M15 9.3v5.4M7 14.7V20M17 14.7V20"/>',
  'kitchens': '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M4 9h16"/><path d="M8 6h.01M11.5 6h.01"/><rect x="7.5" y="12" width="9" height="6" rx="1"/>',
  'bathrooms': '<path d="M3 12h18v1.5a5.5 5.5 0 0 1-5.5 5.5h-7A5.5 5.5 0 0 1 3 13.5Z"/><path d="M6 12V6.5a2.5 2.5 0 0 1 5 0"/><path d="m7 19-1 2M17 19l1 2"/>',
  'electrical': '<path d="M13 2.5 5 13.5h6.5l-1 8 8-11H12l1-8Z"/>',
  'drains-plumbing': '<path d="M4 9.5h8.5a3.5 3.5 0 0 1 3.5 3.5v1.5"/><path d="M8 9.5V6h6M11 6V3.5M9 3.5h4"/><path d="M16 18v.4M16 21v.4"/>',
  'boilers': '<path d="M12 21.5c3.3 0 6-2.6 6-6 0-4-3-6.6-4.5-10-.8 2.4-2.1 3.6-3.4 4.3-.6-2-.9-3.8-.3-6.2C6.6 6.2 6 9.8 6 15.5c0 3.4 2.7 6 6 6Z"/>',
  'solar': '<path d="M3 15.5 6 5h12l3 10.5Z"/><path d="M4.5 10.2h15M10 5l-1 10.5M14 5l1 10.5M12 15.5V19M8 21h8"/>',
  'heat-pumps': '<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="10" cy="12" r="4"/><path d="M10 8v8M6 12h8M17.5 9h1.5M17.5 12h1.5M17.5 15h1.5"/>',
  'loft-conversions': '<path d="M3 11.5 12 4l9 7.5V21H3Z"/><path d="M9.5 21v-5h5v5"/><path d="M10 8.5h4V12h-4Z"/>',
  'cleaning': '<path d="M11 3.5 12.8 8l4.7 1.8-4.7 1.8L11 16l-1.8-4.4L4.5 9.8 9.2 8Z"/><path d="m18 14 .9 2.1 2.1.9-2.1.9L18 20l-.9-2.1-2.1-.9 2.1-.9Z"/>',
  'scaffolding': '<path d="M5 3v18M19 3v18M5 7.5h14M5 12.5h14M5 17.5h14M5 12.5l14-5M5 17.5l14-5"/>'
};
const tradeIcon = id => svg(TRADE_ICONS[id] || TRADE_ICONS.roofing);

/* ---------- Per-trade copy. Checks are general consumer guidance for Kyle to review. ---------- */
const TRADE = {
  'roofing': {h1: 'Roofing costs in the UK', noun: 'roofing', trades: 'roofers', check: 'Check whether scaffolding and waste removal are included in the quote.'},
  'guttering': {h1: 'Guttering costs in the UK', noun: 'guttering', trades: 'gutter fitters', check: 'Ask whether fascias, soffits and downpipes are included.'},
  'windows-doors': {h1: 'Window and door costs in the UK', noun: 'window or door', trades: 'window and door fitters', check: 'Ask whether the fitter is FENSA or CERTASS registered, so the work is certified under building regulations.'},
  'garden-landscaping': {h1: 'Garden and landscaping costs in the UK', noun: 'garden', trades: 'gardeners and landscapers', check: 'Agree who removes green waste and whether it’s included in the price.'},
  'fencing': {h1: 'Fencing costs in the UK', noun: 'fencing', trades: 'fencing contractors', check: 'Agree who owns the boundary and whether removing the old fence is included.'},
  'driveways': {h1: 'Driveway costs in the UK', noun: 'driveway', trades: 'driveway installers', check: 'Ask how surface water will drain. A new front driveway can need planning permission if water can’t soak away.'},
  'painting': {h1: 'Painting and decorating costs in the UK', noun: 'painting', trades: 'decorators', check: 'Agree who supplies the paint and how many coats are included.'},
  'plastering': {h1: 'Plastering costs in the UK', noun: 'plastering', trades: 'plasterers', check: 'Ask how long the plaster needs to dry before it can be painted.'},
  'flooring': {h1: 'Flooring costs in the UK', noun: 'flooring', trades: 'flooring fitters', check: 'Ask whether underlay, subfloor preparation and removing the old floor are included.'},
  'kitchens': {h1: 'Kitchen costs in the UK', noun: 'kitchen', trades: 'kitchen fitters', check: 'Check who handles any gas, electrics and plumbing, and that they’re registered for that work.'},
  'bathrooms': {h1: 'Bathroom costs in the UK', noun: 'bathroom', trades: 'bathroom fitters', check: 'Ask whether tiling, plumbing changes and removing the old suite are included.'},
  'electrical': {h1: 'Electrician costs in the UK', noun: 'electrical', trades: 'electricians', check: 'Use a registered electrician (for example NICEIC or NAPIT) who can certify the work under building regulations.'},
  'drains-plumbing': {h1: 'Plumbing and drain costs in the UK', noun: 'plumbing or drain', trades: 'plumbers', check: 'Ask about call-out fees and out-of-hours rates before anyone visits.'},
  'boilers': {h1: 'New boiler costs in the UK', noun: 'boiler', trades: 'heating engineers', check: 'Only use a Gas Safe registered engineer for gas boiler work. You can check the register online.'},
  'solar': {h1: 'Solar panel costs in the UK', noun: 'solar', trades: 'solar installers', check: 'Choose an MCS-certified installer. Export payments usually need an MCS-certified system.'},
  'heat-pumps': {h1: 'Heat pump costs in the UK', noun: 'heat pump', trades: 'heat pump installers', check: 'Choose an MCS-certified installer. The Boiler Upgrade Scheme grant is paid through them.'},
  'loft-conversions': {h1: 'Loft conversion and extension costs in the UK', noun: 'loft or extension', trades: 'builders', check: 'Ask who arranges building regulations approval and whether you need planning permission.'},
  'cleaning': {h1: 'Cleaning costs in the UK', noun: 'cleaning', trades: 'cleaners', check: 'Agree exactly what’s included, such as ovens, carpets and windows.'},
  'scaffolding': {h1: 'Scaffolding costs in the UK', noun: 'scaffolding', trades: 'scaffolders', check: 'Check the hire period and what it costs if you need the scaffold for longer.'}
};
for (const c of catalogue.categories) if (!TRADE[c.id]) throw new Error(`Missing page copy for ${c.id}`);
const GENERAL_CHECKS = ['Get a written quote that lists the work, the materials and anything that isn’t included.', 'Ask for proof of public liability insurance.', 'Ask what guarantee they give on the work.', 'Don’t pay the full amount up front.'];
// Trade chips shown first on small screens; the rest sit behind "All trades". Presentation order only.
const FEATURED = ['roofing', 'boilers', 'kitchens', 'bathrooms', 'garden-landscaping', 'windows-doors', 'electrical', 'driveways'];
const chipOrder = [...FEATURED, ...catalogue.categories.map(c => c.id).filter(id => !FEATURED.includes(id))];
const TIMEFRAME_LABELS = {'asap': 'As soon as possible', '3-months': 'Within 3 months', 'researching': 'Just researching'};

/* ---------- Estimate (mirrors app.js) for the example card ---------- */
const roundPrice = v => { const step = v < 1000 ? 10 : v < 10000 ? 50 : 500; return Math.round(v / step) * step; };
function exampleEstimate(job) {
  const answers = Object.fromEntries(job.questions.map(q => [q.id, (q.role === 'price' ? pricedOptions(job)[Math.min(1, pricedOptions(job).length - 1)] : q.options.find(o => o.factor === 1) || q.options[0]).id]));
  const opt = priceQuestion(job).options.find(o => o.id === answers[priceQuestion(job).id]);
  const f = job.questions.filter(q => q.role === 'factor').reduce((acc, q) => acc * (q.options.find(o => o.id === answers[q.id]).factor || 1), 1);
  const range = jobRange(job);
  const fMax = job.questions.filter(q => q.role === 'factor').reduce((acc, q) => acc * Math.max(...q.options.map(o => o.factor || 1)), 1);
  const fMin = job.questions.filter(q => q.role === 'factor').reduce((acc, q) => acc * Math.min(...q.options.map(o => o.factor || 1)), 1);
  const rMax = Math.max(1, ...regions.map(r => r.factor));
  return {
    labels: job.questions.map(q => q.options.find(o => o.id === answers[q.id]).label),
    low: roundPrice(opt.low * f), high: roundPrice(opt.high * f),
    min: roundPrice(range.low * fMin), max: roundPrice(range.high * fMax * rMax)
  };
}
function exampleCard(job) {
  const e = exampleEstimate(job);
  const span = e.max - e.min || 1;
  const left = ((e.low - e.min) / span * 100).toFixed(1), width = Math.max(4, (e.high - e.low) / span * 100).toFixed(1);
  return `<figure class="fx-example" aria-label="Example of a price result"><div class="fx-example-top"><span>Example result</span><span class="fx-badge">Guide, not a quote</span></div><p class="fx-example-job">${esc([job.label, ...e.labels.map(lowerFirst)].join(', '))}</p><p class="fx-example-fig">${money(e.low)} <span aria-hidden="true">–</span><span class="vh">to</span> ${money(e.high)}</p><div class="est-track" aria-hidden="true"><div class="est-ruler"></div><div class="est-band" style="left:${left}%;width:${width}%"></div></div></figure>`;
}

/* ---------- Shared chrome ---------- */
const mark = '<svg class="brand-mark" viewBox="0 0 40 44" fill="none" aria-hidden="true"><path d="M17 13v19c0 6 4 8 11 7M7 20h24" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/><path d="M31 2c-9 0-14 5-14 13 9 0 14-5 14-13Z" fill="currentColor"/></svg>';
const brand = `<a class="brand" href="/" aria-label="Tradesly home">${mark}<span>tradesly</span></a>`;
const nav = ({partner = false, funnel = false} = {}) => `<a class="skip" href="#main">Skip to content</a><header class="site-header"><div class="container nav">${brand}<button class="menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="navigation">${icon('menu')}</button><nav id="navigation" class="nav-links" aria-label="Main navigation"><a href="/#guides">Cost guides</a><a href="/#how">How it works</a><a ${partner ? 'class="nav-link-active" aria-current="page" ' : ''}href="/for-tradespeople.html">For tradespeople</a>${partner ? '<a class="button small" href="#apply">Apply to buy leads</a>' : `<a class="button small" href="${funnel ? '#funnel' : '/#funnel'}" data-price-a-job>Price a job</a>`}</nav></div></header>`;
const footer = () => `<footer class="footer"><div class="container"><div class="footer-main"><div class="footer-brand">${brand}<p>Typical UK prices for home jobs, and up to 3 quotes from local trades if you want them.</p></div><div class="footer-links"><div><strong>Homeowners</strong><a href="/#guides">Cost guides</a><a href="/#how">How it works</a><a href="/#questions">Your questions</a></div><div><strong>Popular guides</strong>${FEATURED.slice(0, 5).map(id => `<a href="/${id}.html">${esc(catById[id].label)}</a>`).join('')}</div><div><strong>Tradesly</strong><a href="/for-tradespeople.html">For tradespeople</a><a href="mailto:hello@tradesly.co.uk">Get in touch</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a></div></div></div><div class="footer-bottom"><p>© ${new Date().getFullYear()} Tradesly. Prices are guides, not quotes.</p><p>Trades are independent businesses.</p></div></div></footer>`;
const catalogueScript = () => `<script type="application/json" id="catalogue">${JSON.stringify(catalogue).replace(/</g, '\\u003c')}</script>`;
const layout = ({title, description, body, canonical = '/', noindex = false, partner = false, funnel = false}) => `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#fafbf6"><title>${esc(title)} | Tradesly</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${SITE}${canonical}">${noindex ? '<meta name="robots" content="noindex,follow">' : ''}<meta property="og:type" content="website"><meta property="og:site_name" content="Tradesly"><meta property="og:title" content="${esc(title)} | Tradesly"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${SITE}${canonical}"><meta property="og:image" content="${SITE}/assets/og-quotes.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Tradesly: typical UK prices for home jobs, then up to 3 local quotes"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="preload" href="/assets/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/tokens.css"><link rel="stylesheet" href="/app.css"><script src="/app.js" type="module"></script><script type="application/ld+json">${JSON.stringify({'@context': 'https://schema.org', '@type': 'WebSite', name: 'Tradesly', url: `${SITE}/`})}</script></head><body>${nav({partner, funnel})}<main id="main">${body}</main>${footer()}${funnel ? catalogueScript() : ''}</body></html>`;

/* ---------- Price checker panel ---------- */
const optionButton = (attr, id, label) => `<button type="button" class="fn-opt" ${attr}="${esc(id)}" aria-pressed="false">${esc(label)}${icon('arrow')}</button>`;
const chips = () => {
  const list = chipOrder.map((id, i) => `<button type="button" class="fn-chip${i >= FEATURED.length ? ' is-extra' : ''}" data-cat="${id}">${tradeIcon(id)}${esc(catById[id].label)}</button>`);
  list.push(`<button type="button" class="fn-chip fn-chip--more" id="fn-more" aria-expanded="false" data-count="${chipOrder.length}">All ${chipOrder.length} trades ${icon('chev', 1.8)}</button>`);
  return list.join('');
};
// First paint on a cost page: the trade's job list, or its first question when the trade has one job.
function startPanes(cat) {
  if (!cat) return {job: false, cat: '', q: '', head: ''};
  const jobs = jobsIn(cat.id);
  if (jobs.length > 1) {
    return {job: true, head: '', q: '', cat: `<h2 class="fn-h" tabindex="-1" data-focus id="cat-h">Which ${esc(TRADE[cat.id].noun)} job?</h2><div class="fn-options" role="group" aria-labelledby="cat-h">${jobs.map(j => optionButton('data-job', j.id, j.label)).join('')}</div><div class="fn-alt"><button type="button" class="fn-link" data-all-jobs>Not a ${esc(TRADE[cat.id].noun)} job? Search all jobs</button><button type="button" class="fn-link" data-other>Not listed? Describe your job</button></div>`};
  }
  const job = jobs[0], q = job.questions[0], total = 2 + job.questions.length;
  return {
    job: true, cat: '',
    head: `<div class="fn-head" id="fn-head"><button class="fn-back" type="button" id="fn-back" hidden>${icon('back', 1.8)}Back</button><p class="fn-context" id="fn-context">${esc(job.label)}</p><p class="fn-count" id="fn-count">Step 2 of ${total}</p></div><div class="fn-progress" id="fn-progress" aria-hidden="true"><span style="transform:scaleX(${(2 / total).toFixed(3)})"></span></div>`,
    q: `<h2 class="fn-h" tabindex="-1" data-focus id="q-h">${esc(q.label)}</h2><div class="fn-options" role="group" aria-labelledby="q-h">${q.options.map(o => optionButton('data-opt', o.id, o.label)).join('')}</div><div class="fn-alt"><button type="button" class="fn-link" data-all-jobs>Not this job? Search all jobs</button></div>`
  };
}
const radios = (name, options, idPrefix) => options.map(([value, label], i) => `<label><input type="radio" name="${name}" value="${value}"${i === 0 ? ` id="${idPrefix}"` : ''}>${svg(UI.check, 2).replace('<svg ', '<svg class="qf-tick" ')}${esc(label)}</label>`).join('');
function funnelPanel(cat) {
  const start = startPanes(cat);
  const headDefault = `<div class="fn-head" id="fn-head" hidden><button class="fn-back" type="button" id="fn-back">${icon('back', 1.8)}Back</button><p class="fn-context" id="fn-context"></p><p class="fn-count" id="fn-count"></p></div><div class="fn-progress" id="fn-progress" aria-hidden="true" hidden><span></span></div>`;
  const tradeOptions = `<option value="">Choose a trade</option>` + catalogue.categories.map(c => `<option value="${c.id}"${cat && cat.id === c.id ? ' selected' : ''}>${esc(c.label)}</option>`).join('');
  return `<div class="fn" id="funnel"${cat ? ` data-start-category="${cat.id}" data-start-noun="${esc(TRADE[cat.id].noun)}"` : ''}>
${start.head || headDefault}
<div class="fn-pane" data-pane="job"${start.job ? ' hidden' : ''}>
<h2 class="fn-h" tabindex="-1" data-focus><label for="fn-search">What needs doing?</label></h2>
<div class="fn-search">${icon('search', 1.8)}<input id="fn-search" type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Try boiler, fence or loft" aria-describedby="fn-search-hint"><span class="vh" id="fn-search-hint">Matching jobs appear below as you type.</span></div>
<p class="vh" id="fn-status" role="status"></p>
<div id="fn-results" hidden></div>
<div id="fn-browse"><p class="fn-sub" id="fn-trades-label">Or choose a trade</p><div class="fn-chips" id="fn-chips" role="group" aria-labelledby="fn-trades-label">${chips()}</div></div>
<noscript><p class="fn-noscript">The price checker needs JavaScript. You can still ask for quotes: email <a href="mailto:hello@tradesly.co.uk?subject=Quote%20request">hello@tradesly.co.uk</a> with the job and your postcode.</p></noscript>
</div>
<div class="fn-pane" data-pane="cat"${start.cat ? '' : ' hidden'}>${start.cat}</div>
<div class="fn-pane" data-pane="q"${start.q ? '' : ' hidden'}>${start.q}</div>
<div class="fn-pane" data-pane="other" hidden><form id="other-form" novalidate>
<h2 class="fn-h">Describe the job</h2>
<div class="fn-fields">
<div class="fn-field"><label for="other-trade">Which trade is closest?</label><p class="fn-hint" id="other-trade-hint">So we can pass it to the right kind of trade.</p><select class="fn-select" id="other-trade" aria-describedby="other-trade-hint other-trade-err">${tradeOptions}</select><p class="fn-error" id="other-trade-err" role="alert"></p></div>
<div class="fn-field fn-field--wide"><label for="other-text">What needs doing?</label><p class="fn-hint" id="other-hint">A sentence is enough, for example “replace a cracked bathroom tile”.</p><textarea class="fn-textarea" id="other-text" data-focus maxlength="2000" aria-describedby="other-hint other-err"></textarea><p class="fn-error" id="other-err" role="alert"></p></div>
</div>
<div class="fn-actions"><button class="button" type="submit">Continue ${icon('arrow')}</button></div>
</form></div>
<div class="fn-pane" data-pane="postcode" hidden><form id="pc-form" novalidate>
<h2 class="fn-h">Where’s the job?</h2>
<div class="fn-field"><label for="pc">Full postcode</label><p class="fn-hint" id="pc-hint">We use it to find trades who cover your area, and to adjust prices in London and the South East.</p><input class="fn-input" id="pc" data-focus autocomplete="postal-code" autocapitalize="characters" spellcheck="false" maxlength="10" aria-describedby="pc-hint pc-err"><p class="fn-error" id="pc-err" role="alert"></p></div>
<div class="fn-actions"><button class="button" type="submit">Show the price ${icon('arrow')}</button></div>
</form></div>
<div class="fn-pane" data-pane="estimate" hidden>
<section id="est-slot" aria-labelledby="est-h"></section>
<div class="fx-tear" aria-hidden="true"><span></span></div>
<section class="qf" id="qf" aria-labelledby="qf-h">
<h2 class="qf-h" id="qf-h">Get up to 3 quotes from local trades</h2>
<p class="qf-intro">Free, with no obligation. Trades who cover <span data-outward>your area</span> can call or email you to arrange a quote.</p>
<div class="qf-summary" id="qf-summary" tabindex="-1" aria-labelledby="qf-sum-h" hidden><h3 id="qf-sum-h">Check these before sending</h3><ul id="qf-sum-list"></ul></div>
<div class="qf-fail" id="qf-fail" tabindex="-1" hidden>${icon('alert', 1.8)}<p id="qf-fail-text"></p></div>
<form id="qf-form" novalidate><div class="qf-grid">
<div class="form-field full"><label for="qf-name">Your name</label><input id="qf-name" autocomplete="name" maxlength="100" aria-describedby="qf-name-err"><p class="qf-err" id="qf-name-err"></p></div>
<div class="form-field"><label for="qf-phone">Phone</label><input id="qf-phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" aria-describedby="qf-phone-err"><p class="qf-err" id="qf-phone-err"></p></div>
<div class="form-field"><label for="qf-email">Email</label><input id="qf-email" type="email" autocomplete="email" maxlength="254" spellcheck="false" aria-describedby="qf-email-err"><p class="qf-err" id="qf-email-err"></p></div>
<fieldset class="full" aria-describedby="qf-time-err"><legend>When would you like it done?</legend><div class="qf-seg">${radios('timeframe', TIMEFRAMES.map(t => [t, TIMEFRAME_LABELS[t]]), 'qf-time-first')}</div><p class="qf-err" id="qf-time-err"></p></fieldset>
<fieldset class="full" aria-describedby="qf-own-err"><legend>Do you own the property?</legend><div class="qf-seg qf-seg--2">${radios('homeowner', [['yes', 'Yes'], ['no', 'No']], 'qf-own-first')}</div><p class="qf-err" id="qf-own-err"></p></fieldset>
<div class="full"><label class="qf-consent"><input type="checkbox" id="qf-consent" aria-describedby="qf-consent-err"><span>Share my details with up to 3 local trades so they can quote.</span></label><p class="qf-err" id="qf-consent-err"></p></div>
<div class="full"><button class="button qf-submit" type="submit" id="qf-submit">Request my quotes</button><p class="vh" role="status" id="qf-status"></p><p class="qf-small">Tradesly is free for homeowners. Trades pay us for each request we pass to them. <a href="/privacy.html">How we use your details</a>.</p></div>
</div></form>
</section>
<section class="qf-done" id="qf-done" aria-labelledby="done-h" hidden>
<div class="qf-check">${svg(UI.check, 2)}</div>
<h2 class="qf-h" id="done-h" tabindex="-1">Quote request sent</h2>
<p class="qf-preview" id="qf-preview" hidden>Local preview only. Nothing was sent and no trade was contacted.</p>
<p class="qf-refline">Your reference <span class="qf-ref" id="qf-ref"></span></p>
<h3>What happens next</h3>
<ol class="qf-next"><li><span>We pass your request to up to 3 local trades who cover <span data-outward>your area</span>.</span></li><li><span>Matched trades contact you directly to arrange a quote.</span></li><li><span>Compare what they offer. You don’t have to hire anyone.</span></li></ol>
<p class="qf-small">Sending a request doesn’t book any work, and we can’t promise a trade will be free for every job. Keep your reference in case you need to contact us.</p>
<div class="qf-done-actions"><button class="button outline" type="button" id="qf-again">Price another job</button><a class="text-link" href="mailto:hello@tradesly.co.uk">Questions? Email us</a></div>
</section>
</div>
</div>`;
}
const promises = () => `<ul class="fx-promises">${['Free for homeowners', 'No contact details needed to see a price', 'Anywhere in the UK'].map(t => `<li>${icon('check', 1.8)}${t}</li>`).join('')}</ul>`;
function hero({title, lede, cat}) {
  const crumbs = cat ? `<nav class="fx-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/#guides">Cost guides</a></li><li aria-current="page">${esc(cat.label)}</li></ol></nav>` : '';
  const exampleJob = cat ? jobsIn(cat.id)[0] : catalogue.jobs.find(j => j.id === 'boiler-replacement') || catalogue.jobs[0];
  return `<section class="container fx-hero" aria-labelledby="hero-title"><div class="fx-hero-copy">${crumbs}${cat ? `<span class="cg-icon">${tradeIcon(cat.id)}</span>` : ''}<h1 class="fx-title" id="hero-title">${esc(title)}</h1><p class="fx-lede">${esc(lede)}</p>${promises()}${exampleCard(exampleJob)}</div>${funnelPanel(cat)}</section>`;
}

/* ---------- Home sections ---------- */
const guidesIndex = () => `<section class="section container fx-guides" id="guides" aria-labelledby="guides-h"><div class="fx-sec-head"><h2 id="guides-h">Cost guides for common home jobs</h2><p>Each guide shows typical UK prices, what changes them and what to check before you hire.</p></div><div class="idx">${catalogue.categories.map(c => `<div class="idx-cat"><h3><a href="/${c.id}.html">${tradeIcon(c.id)}${esc(c.label)}</a></h3><ul>${jobsIn(c.id).map(j => `<li><a href="/${c.id}.html?job=${j.id}" data-job="${j.id}">${esc(j.label)}</a></li>`).join('')}</ul></div>`).join('')}</div></section>`;
const howItWorks = () => `<section class="section process" id="how" aria-labelledby="how-h"><div class="container process-grid"><div class="process-intro"><h2 id="how-h">Price first. Quotes only if you want them.</h2><p>You see what jobs like yours usually cost before you share anything. Then decide whether you want trades to quote.</p><div class="fx-source"><h3>Where the prices come from</h3><p>Every range comes from published UK cost guides. We record each source and the date we checked it, and adjust prices for London and the South East. A range is a guide, not a quote.</p></div></div><ol class="steps fx-steps"><li class="step"><span class="step-num" aria-hidden="true">1</span><div><h3>Pick the job.</h3><p>Search or choose a trade, then answer one to three quick taps about size and type.</p></div></li><li class="step"><span class="step-num" aria-hidden="true">2</span><div><h3>See the typical price.</h3><p>Enter your postcode and the range appears straight away. No account and no contact details.</p></div></li><li class="step"><span class="step-num" aria-hidden="true">3</span><div><h3>Ask for quotes, if you want them.</h3><p>Tick the box and we pass your request to up to 3 local trades. They contact you to price the job properly.</p></div></li></ol></div></section>`;
const privacyPanel = () => `<section class="section container" id="privacy-control" aria-labelledby="priv-h"><div class="fx-privacy"><div><h2 id="priv-h">You decide who gets your details.</h2><p>Seeing a price doesn’t need your name, phone number or email.</p><a class="text-link" href="/privacy.html">Read the privacy policy</a></div><ul class="fx-rights">${[['Price first, details later.', 'You only share contact details if you ask for quotes.'], ['Shared only when you say so.', 'We pass your request on only when you tick the box, and only for that job.'], ['No more than 3 trades.', 'Each request goes to up to 3 trades who cover your postcode.'], ['Trades pay, not you.', 'Tradesly is free for homeowners. Trades pay us for each request they receive.']].map(([t, d]) => `<li>${icon('check', 1.8)}<div><strong>${t}</strong><p>${d}</p></div></li>`).join('')}</ul></div></section>`;
const faqBlock = (id, heading, items, extraClass = '') => `<section class="section container faq-grid${extraClass}" id="${id}" aria-labelledby="${id}-h"><div class="faq-intro"><h2 id="${id}-h">${heading}</h2><p>Something else? <a class="text-link" href="mailto:hello@tradesly.co.uk">Get in touch</a></p></div><div class="faq-list">${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`;
const homeFaq = () => faqBlock('questions', 'Questions about prices and quotes.', [
  ['How accurate is the price?', 'It’s a typical range for jobs like yours, taken from published UK cost guides. It isn’t a quote. Your actual price depends on things a trade can only see in person, like access and the condition of what’s there.'],
  ['Where do the prices come from?', 'Each range comes from published UK cost guides. We record the source and the date we checked it, and adjust prices for London and the South East, where work usually costs more.'],
  ['Who will contact me?', 'Only trades you agree to hear from. If you ask for quotes and tick the box, we pass your request to up to 3 trades who cover your postcode. They may call or email you.'],
  ['Does it cost anything?', 'No. Tradesly is free for homeowners. Trades pay us for each request we pass to them.'],
  ['Do I have to hire anyone?', 'No. Compare what the trades offer and choose one, or none.'],
  ['What should I check before hiring?', 'Get a written quote and ask about insurance and guarantees. For some jobs, check registration: Gas Safe for gas boilers, a registered electrician for electrics, and MCS for solar panels and heat pumps.']
], ' fx-faq-tight');
const tradesBand = () => `<section class="container fx-trades" aria-labelledby="trades-h"><div class="closing"><div><h2 id="trades-h">Are you a tradesperson?</h2><p>Buy local leads from homeowners who have already seen a typical price and asked for quotes. Each lead goes to no more than 3 trades.</p></div><a class="button" href="/for-tradespeople.html">How leads work ${icon('arrow')}</a></div></section>`;
const homeBody = () => hero({title: 'What should your job cost?', lede: 'See what home jobs typically cost in a few taps. Then get up to 3 local quotes if you want them.'}) + guidesIndex() + howItWorks() + privacyPanel() + homeFaq() + tradesBand();

/* ---------- Cost-guide pages ---------- */
function regionLines() {
  return regions.map(r => `<li>${r.id === 'london' ? 'London postcodes' : `Parts of the ${esc(r.label)}`}: about ${Math.round((r.factor - 1) * 100)}% more</li>`).join('');
}
function factorList(cat) {
  const items = jobsIn(cat.id).flatMap(job => job.questions.filter(q => q.role === 'factor').map(q => {
    const base = q.options.find(o => o.factor === 1) || q.options.reduce((a, b) => (a.factor <= b.factor ? a : b));
    const rows = q.options.map(o => {
      if (o === base) return `<li>${esc(o.label)}: the base price</li>`;
      const pct = Math.round((o.factor / base.factor - 1) * 100);
      return `<li>${esc(o.label)}: ${pct === 0 ? 'about the same' : `about ${Math.abs(pct)}% ${pct > 0 ? 'more' : 'less'}`}</li>`;
    });
    return `<div><dt>${esc(q.label)} <span>(${esc(lowerFirst(job.label))})</span></dt><dd><ul>${rows.join('')}</ul></dd></div>`;
  }));
  const sizeItem = `<div><dt>The size or type of job</dt><dd>The biggest factor. The table above shows the range for each job in our guide.</dd></div>`;
  const regionItem = regions.length ? `<div><dt>Where you live</dt><dd><ul>${regionLines()}</ul></dd></div>` : '';
  return `<dl class="fx-factors">${sizeItem}${items.join('')}${regionItem}</dl>`;
}
function costTable(cat) {
  const jobs = jobsIn(cat.id);
  const rows = jobs.map(j => {
    const r = jobRange(j);
    return `<tr><th scope="row"><a class="ct-job" href="?job=${j.id}" data-job="${j.id}">${esc(j.label)}</a></th><td class="ct-range"><span class="ct-figure">${r ? `${money(r.low)} to ${money(r.high)}` : 'Prices vary'}</span>${j.notes ? `<small class="ct-note">${esc(j.notes)}</small>` : ''}</td><td class="ct-action"><a class="button outline" href="?job=${j.id}" data-job="${j.id}" tabindex="-1" aria-hidden="true">Price it</a></td></tr>`;
  }).join('');
  return `<table class="ct"><caption class="vh">Typical UK price ranges for ${esc(lowerFirst(cat.label))} jobs</caption><thead><tr><th scope="col">Job</th><th scope="col">Typical UK range</th><th scope="col"><span class="vh">Price your job</span></th></tr></thead><tbody>${rows}</tbody></table><p class="ct-source">Ranges cover the sizes in our guide, before choices such as materials. Source: published UK cost guides from ${esc(listJoin(publishers(jobs)))}, checked ${checkedDate(jobs)}. A guide only, not a quote.</p>`;
}
function costFaq(cat) {
  const jobs = jobsIn(cat.id), t = TRADE[cat.id];
  const ranges = jobs.map(j => { const r = jobRange(j); return `${esc(j.label)}: ${r ? `${money(r.low)} to ${money(r.high)}` : 'prices vary'}`; });
  const regionText = regions.length ? ` Prices for ${listJoin(regions.map(r => r.id === 'london' ? 'London' : `parts of the ${esc(r.label)}`))} are adjusted upwards.` : '';
  return faqBlock('questions', `${esc(cat.label)} questions.`, [
    [`What are typical ${esc(lowerFirst(cat.label))} prices?`, `In our guide: ${ranges.join('; ')}. Your price depends on your answers in the price checker above.`],
    ['Is this price a quote?', `No. It’s a typical range from published UK cost guides. Local ${esc(t.trades)} will price your job once they know more about it.`],
    ['Where do these prices come from?', `From published UK cost guides by ${esc(listJoin(publishers(jobs)))}, checked ${checkedDate(jobs)}.${regionText}`],
    ['Who will contact me?', 'Only trades you agree to hear from. If you ask for quotes and tick the box, we pass your request to up to 3 local trades who cover your postcode.'],
    [`What should I check before hiring ${esc(t.trades)}?`, `${esc(t.check)} Also get a written quote, ask for proof of insurance and agree payment terms before work starts.`]
  ]);
}
const gardenPhoto = () => `<figure class="cg-photo"><img src="/assets/garden-hero.webp" srcset="/assets/garden-hero-768.webp 768w, /assets/garden-hero.webp 1536w" sizes="(max-width: 960px) calc(100vw - 36px), 1180px" width="1536" height="1024" alt="Illustrative garden inspiration: a planted terrace garden with a stone patio and wooden bench" loading="lazy" decoding="async"><figcaption>Illustrative garden inspiration</figcaption></figure>`;
function costBody(cat) {
  const t = TRADE[cat.id];
  const others = catalogue.categories.filter(c => c.id !== cat.id);
  return hero({title: t.h1, lede: `Check a typical price for your job in a few taps. Then get up to 3 quotes from local ${t.trades} if you want them.`, cat})
    + `<section class="section container cg-prices" id="prices" aria-labelledby="ct-h"><div class="fx-sec-head"><h2 id="ct-h">Typical ${esc(lowerFirst(cat.label))} prices</h2><p>Ranges for common jobs across the UK. For your own job, use the price checker above.</p></div>${costTable(cat)}</section>`
    + (cat.id === 'garden-landscaping' ? `<div class="container">${gardenPhoto()}</div>` : '')
    + `<section class="section process" aria-labelledby="factors-h"><div class="container fx-guide-grid"><div><h2 id="factors-h">What changes the price</h2>${factorList(cat)}</div><div><h2 id="check-h">Before you hire</h2><ul class="fx-check" aria-labelledby="check-h">${[t.check, ...GENERAL_CHECKS].map(c => `<li>${icon('check', 1.8)}<span>${esc(c)}</span></li>`).join('')}</ul></div></div></section>`
    + costFaq(cat)
    + `<section class="container cg-others" aria-labelledby="others-h"><h2 id="others-h">Other cost guides</h2><ul class="fx-related">${others.map(c => `<li><a href="/${c.id}.html">${tradeIcon(c.id)}${esc(c.label)}</a></li>`).join('')}</ul></section>`
    + tradesBand();
}
const costMeta = cat => {
  const labels = jobsIn(cat.id).map(j => lowerFirst(j.label));
  return `Typical UK prices for ${listJoin(labels.slice(0, 3))}. See a price for your job in a few taps, then get up to 3 quotes from local ${TRADE[cat.id].trades}.`;
};

/* ---------- For tradespeople ---------- */
function exampleLead() {
  const job = catalogue.jobs.find(j => j.id === 'boiler-replacement') || catalogue.jobs[0];
  const e = exampleEstimate(job);
  const rows = [['Job', job.label], ['Answers', e.labels.join(', ')], ['Price shown', `${money(e.low)} to ${money(e.high)}`], ['Postcode area', 'LS6'], ['When', 'As soon as possible'], ['Homeowner', 'Yes'], ['Contact', 'Name, phone and email'], ['Consent', 'Recorded, with time and version'], ['Shared with', 'Up to 3 trades']];
  return `<figure class="tp-lead" aria-label="Example lead"><div class="fx-example-top"><span>Example lead</span><span class="fx-badge">Not a real person</span></div><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></figure>`;
}
const tradeCheckboxes = () => `<fieldset class="form-field full tp-trades-field" aria-describedby="partner-trades-hint"><legend>Trades you cover</legend><p class="tp-hint" id="partner-trades-hint">Choose all that apply.</p><div class="tp-trades">${catalogue.categories.map(c => `<label><input type="checkbox" name="niches" value="${c.id}">${tradeIcon(c.id)}<span>${esc(c.label)}</span></label>`).join('')}</div></fieldset>`;
const partnerBody = () => `<section class="container partner-hero tp-hero"><div><h1>Buy shared local leads.</h1><p>Homeowners who have already seen a typical price for their job and still asked for quotes. Each lead goes to no more than 3 trades.</p><a class="button" href="#apply">Apply to buy leads ${icon('arrow')}</a></div>${exampleLead()}</section>
<section class="section process"><div class="container process-grid"><div><h2>How shared leads work.</h2><p>Applications are reviewed before any leads are sent. Applying doesn’t guarantee a number of leads.</p></div><ol class="steps fx-steps"><li class="step"><span class="step-num" aria-hidden="true">1</span><div><h3>Tell us what you do and where.</h3><p>Your trades, the UK postcode areas you cover, your experience and how many leads you can take.</p></div></li><li class="step"><span class="step-num" aria-hidden="true">2</span><div><h3>Receive matching leads.</h3><p>Each lead includes the job, the homeowner’s answers, the price range they saw, their postcode, timing and contact details, shared with their consent.</p></div></li><li class="step"><span class="step-num" aria-hidden="true">3</span><div><h3>You quote. You run the job.</h3><p>Up to 2 other trades may get the same lead. Agree the work directly with the homeowner. No monthly fee or job commission.</p></div></li></ol></div></section>
<section class="section container" id="pricing" aria-labelledby="pricing-h"><div class="pricing-intro"><h2 id="pricing-h">Know what you’re paying for.</h2><p>Prices confirmed with you before paid leads start. Your first three leads are free.</p></div><table class="ct tp-table"><caption class="vh">Lead prices</caption><thead><tr><th scope="col">Lead</th><th scope="col">What’s included</th><th scope="col">Per lead</th></tr></thead><tbody><tr><th scope="row">Shared lead</th><td class="ct-note-cell">Job, answers, price range shown, full postcode, timeframe, homeowner yes or no, name, phone, email and consent record. Shared with no more than 3 trades.</td><td class="ct-range"><!-- TODO KYLE: price per lead -->To be confirmed</td></tr></tbody></table><p class="price-note">First three leads free. No monthly fee or job commission. Fake or duplicate lead? Raise a dispute within 24 hours for review under the partner terms. A lead doesn’t guarantee that you win the job.</p></section>
<section class="container" id="apply"><div class="application"><div><h2>Apply to buy leads.</h2><p>Tell us about your business. We’ll review your details and contact you before any leads are switched on.</p><p>We’re taking applications from trades across the UK.</p></div><div><form id="partner-form" class="form-grid" novalidate><div class="form-field full"><label for="business-name">Business name</label><input id="business-name" name="business_name" autocomplete="organization" maxlength="150" required></div><div class="form-field"><label for="contact-name">Your name</label><input id="contact-name" name="contact_name" autocomplete="name" maxlength="100" required></div><div class="form-field"><label for="partner-phone">Phone</label><input id="partner-phone" type="tel" name="phone" autocomplete="tel" maxlength="25" required></div><div class="form-field full"><label for="partner-email">Business email</label><input id="partner-email" type="email" name="email" autocomplete="email" maxlength="254" required></div><div class="form-field full"><label for="partner-website">Website (optional)</label><input id="partner-website" type="url" name="website" autocomplete="url" placeholder="https://" maxlength="300"></div>${tradeCheckboxes()}<div class="form-field"><label for="partner-postcodes">Postcode areas you cover</label><input id="partner-postcodes" name="postcodes" placeholder="M20, LS6, SW4" aria-describedby="partner-postcodes-hint" required><small id="partner-postcodes-hint">The first part of the postcode, separated by commas.</small></div><div class="form-field"><label for="daily-cap">Maximum leads per day</label><input id="daily-cap" name="daily_cap" type="number" inputmode="numeric" min="1" max="50" value="1" required></div><div class="form-field full"><label for="credentials">Services, experience and insurance</label><textarea id="credentials" name="credentials" placeholder="The work you take on, your experience, registrations and current insurance." minlength="15" maxlength="3000" required></textarea></div><label class="checkbox-label full"><input type="checkbox" name="terms_consent" required><span>I agree to the <a href="/terms.html">partner terms</a> and <a href="/privacy.html">privacy policy</a>. I understand leads are shared with up to 3 trades, and that this application is subject to review and agreed pricing.</span></label><p class="form-error full" id="partner-error" role="alert" hidden></p><button class="button full" type="submit">Send my application ${icon('arrow')}</button></form><div class="form-success" id="partner-success" hidden>${icon('check')}<h3>Thanks for applying.</h3><p id="partner-success-copy">Your application has been received for review. We’ll contact you about the next step. You aren’t set up for paid leads yet.</p><p class="reference" id="partner-reference"></p><a class="text-link" href="/welcome.html">What happens next ${icon('arrow')}</a></div></div></div></section>
<div class="section container"><h2>Questions about buying leads?</h2><p><a class="text-link" href="mailto:hello@tradesly.co.uk">Talk to us</a></p></div>`;

/* ---------- Pages ---------- */
const pages = [
  ['index.html', {title: 'What should your job cost? Instant UK price guide', description: `See typical UK prices for ${catalogue.jobs.length} common home jobs, from roofing to boilers, in a few taps. Then get up to 3 quotes from local trades. Free for homeowners.`, body: homeBody(), funnel: true}],
  ...catalogue.categories.map(c => [`${c.id}.html`, {title: TRADE[c.id].h1, description: costMeta(c), body: costBody(c), funnel: true, canonical: `/${c.id}.html`}]),
  ['for-tradespeople.html', {title: 'Buy shared local leads for your trade', description: 'Leads from UK homeowners who have seen a typical price and asked for quotes. Each lead goes to no more than 3 trades. First three leads free.', body: partnerBody(), partner: true, canonical: '/for-tradespeople.html'}]
];
for (const name of ['privacy', 'terms']) pages.push([`${name}.html`, {title: name === 'privacy' ? 'Privacy policy' : 'Terms of service', description: 'How Tradesly handles quote requests, shared leads and personal information.', canonical: `/${name}.html`, body: `<section class="container inner-hero"><h1>${name === 'privacy' ? 'Your privacy.' : 'Terms of service.'}</h1><p>How Tradesly works for homeowners and trades.</p></section><div class="container legal-layout"><aside class="legal-aside">${legal.updated ? `Updated ${esc(legal.updated)}<br><br>` : ''}<a class="text-link" href="mailto:hello@tradesly.co.uk">Questions? Contact us</a></aside><article class="legal-body">${legal[name]}</article></div>`}]);
pages.push(['welcome.html', {title: 'After you apply to buy leads', description: 'What to expect after applying to buy shared local leads from Tradesly.', canonical: '/welcome.html', noindex: true, body: `<section class="container status-page"><h1>Thanks for applying.<br>Here’s what happens next.</h1><p>We review your trades, the areas you cover, your experience and your insurance. We’ll contact you to agree prices before any paid leads start, and your first three leads are free.</p><p>If you’ve already applied, there’s no need to apply again. Questions? Email hello@tradesly.co.uk.</p><a class="button" href="/for-tradespeople.html">Back to lead information ${icon('arrow')}</a></section>`}]);
pages.push(['404.html', {title: 'Page not found', description: 'Find your way back to Tradesly.', noindex: true, body: `<section class="container status-page"><h1>We can’t find<br>that page.</h1><p>It may have moved. Price a job from the homepage, or browse the cost guides.</p><a class="button" href="/">Price a job ${icon('arrow')}</a><p style="margin-top:25px"><a class="text-link" href="/#guides">Browse cost guides</a></p></section>`}]);

for (const [name, data] of pages) fs.writeFileSync(path.join(root, name), layout(data));
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter(([n, d]) => !d.noindex && n !== '404.html').map(([, d]) => `<url><loc>${SITE}${d.canonical || '/'}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`Generated ${pages.length} public pages from ${catalogue.jobs.length} jobs in ${catalogue.categories.length} categories.`);
