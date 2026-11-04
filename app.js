import { LAUNCH, CATEGORIES, TIMEFRAMES, isLaunchPostcode, isLaunchOutward, isUkPhone } from './launch-config.mjs';

(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehaviour = () => (reducedMotion() ? 'auto' : 'smooth');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const PATHS = {arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>', check: '<path d="m5 12 4 4L19 6"/>', chev: '<path d="m6 9 6 6 6-6"/>'};
  const icon = (name, width = 1.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

  /* ---------- Navigation ---------- */
  const menuButton = $('.menu-toggle');
  const navigation = $('#navigation');
  function setMenu(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    navigation.classList.toggle('open', open);
  }
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  navigation?.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation?.classList.contains('open')) { setMenu(false); menuButton.focus(); }
  });
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {
    const badge = document.createElement('div');
    badge.className = 'preview-label';
    badge.textContent = 'Local design preview · enquiries are not sent';
    document.body.append(badge);
  }

  /* ---------- Shared network helpers ---------- */
  async function postJSON(url, payload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload), signal: controller.signal});
      let data;
      try { data = await response.json(); } catch { throw new Error('invalid_response'); }
      if (!response.ok || data.ok !== true) throw new Error('request_failed');
      return data;
    } finally { clearTimeout(timeout); }
  }
  function attribution() {
    const params = new URLSearchParams(location.search);
    const out = {};
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid', 'ref']) {
      if (params.has(key)) out[key] = params.get(key).slice(0, 500);
    }
    if (document.referrer) out.referrer = document.referrer.slice(0, 2000);
    return out;
  }

  const funnel = $('#funnel');
  const catalogueNode = $('#catalogue');
  if (funnel && catalogueNode) initFunnel(funnel, JSON.parse(catalogueNode.textContent));
  const partnerForm = $('#partner-form');
  if (partnerForm) initPartnerForm(partnerForm);

  /* =====================================================================
     Price checker: pick a job, answer taps, enter a postcode, see the
     typical UK price, then optionally request up to 3 quotes.
     ===================================================================== */
  function initFunnel(panel, C) {
    const jobById = Object.fromEntries(C.jobs.map(j => [j.id, j]));
    const catById = Object.fromEntries(C.categories.map(c => [c.id, c]));
    const jobsIn = id => C.jobs.filter(j => j.category === id);
    const regions = C.regions.filter(r => Number.isFinite(r.factor) && r.factor > 0);
    const money = v => new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP', maximumFractionDigits: 0}).format(v);
    const roundPrice = v => { const step = v < 1000 ? 10 : v < 10000 ? 50 : 500; return Math.round(v / step) * step; };
    const isPriced = o => Number.isFinite(o.low) && Number.isFinite(o.high);
    const startCategory = catById[panel.dataset.startCategory] ? panel.dataset.startCategory : null;
    const startNoun = panel.dataset.startNoun || '';
    const panes = Object.fromEntries($$('.fn-pane', panel).map(p => [p.dataset.pane, p]));
    const search = $('#fn-search');

    /* ---- Estimate: price option × selected factors × region factor ---- */
    function estimate(job, answers, region) {
      const priceQ = job.questions.find(q => q.role === 'price');
      const opt = priceQ && priceQ.options.find(o => o.id === answers[priceQ.id]);
      if (!opt || !isPriced(opt)) return null;
      let f = 1, fMin = 1, fMax = 1;
      for (const q of job.questions.filter(x => x.role === 'factor')) {
        const chosen = q.options.find(o => o.id === answers[q.id]);
        if (chosen && Number.isFinite(chosen.factor)) f *= chosen.factor;
        const all = q.options.map(o => (Number.isFinite(o.factor) ? o.factor : 1));
        fMin *= Math.min(...all); fMax *= Math.max(...all);
      }
      const r = region ? region.factor : 1;
      const rMax = Math.max(1, ...regions.map(x => x.factor));
      const priced = priceQ.options.filter(isPriced);
      return {
        low: roundPrice(opt.low * f * r), high: roundPrice(opt.high * f * r),
        min: roundPrice(Math.min(...priced.map(o => o.low)) * fMin), max: roundPrice(Math.max(...priced.map(o => o.high)) * fMax * rMax)
      };
    }
    function parsePostcode(raw) {
      const compact = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!compact) return {error: 'Enter your postcode, like SW1A 1AA.'};
      if (isLaunchOutward(compact)) return {error: 'Enter your full postcode, including the last part, like BS6 5AA.'};
      const value = compact.length > 3 ? `${compact.slice(0, -3)} ${compact.slice(-3)}` : compact;
      if (!isLaunchPostcode(value)) return {error: 'Enter a full UK postcode, like SW1A 1AA.'};
      const outward = value.split(' ')[0];
      const area = outward.match(/^[A-Z]+/)[0];
      if (['JE', 'GY', 'IM'].includes(area)) return {error: 'We can’t take requests for Jersey, Guernsey or the Isle of Man yet. Enter a postcode in England, Scotland, Wales or Northern Ireland.'};
      return {value, outward, area};
    }
    const regionFor = pc => regions.find(r => (r.postcode_areas || []).includes(pc.area)) || null;

    /* ---- State and navigation ---- */
    const S = {pane: 'job', mode: 'job', cat: null, job: null, q: 0, answers: {}, pc: null, other: '', otherTrade: '', hist: [], estimate: null};
    const snapshot = () => ({pane: S.pane, q: S.q, cat: S.cat});
    function initialState() {
      Object.assign(S, {pane: 'job', mode: 'job', cat: null, job: null, q: 0, answers: {}, pc: null, other: '', otherTrade: '', hist: [], estimate: null});
      if (!startCategory) return;
      const jobs = jobsIn(startCategory);
      S.cat = startCategory;
      if (jobs.length > 1) S.pane = 'cat';
      else { S.job = jobs[0].id; S.pane = 'q'; }
    }
    function go(pane, mutate) {
      S.hist.push(snapshot());
      if (mutate) mutate();
      S.pane = pane;
      render('fwd', true);
    }
    function back() {
      const previous = S.hist.pop();
      if (!previous) return;
      Object.assign(S, previous);
      render('back', true);
    }
    function render(direction, focus) {
      if (S.pane === 'cat') renderCategory();
      if (S.pane === 'q') renderQuestion();
      if (S.pane === 'estimate') renderEstimate();
      for (const [name, element] of Object.entries(panes)) {
        const active = name === S.pane;
        element.hidden = !active;
        element.classList.remove('is-fwd', 'is-back');
        if (active && direction) { void element.offsetWidth; element.classList.add(direction === 'back' ? 'is-back' : 'is-fwd'); }
      }
      renderHead();
      $('.fx-hero')?.classList.toggle('is-started', S.hist.length > 0);
      if (focus) focusPane();
    }
    function stepInfo() {
      const job = jobById[S.job];
      const total = S.mode === 'other' ? 3 : 2 + (job ? job.questions.length : 0);
      if (S.pane === 'job' || S.pane === 'cat') return {current: 1, total: null};
      if (S.pane === 'other') return {current: 2, total: 3};
      if (S.pane === 'q') return {current: 2 + S.q, total};
      if (S.pane === 'postcode') return {current: total, total};
      return {current: null, total};
    }
    function renderHead() {
      const atStart = S.hist.length === 0 && (S.pane === 'job' || S.pane === 'cat');
      $('#fn-head').hidden = atStart;
      $('#fn-progress').hidden = atStart;
      if (atStart) return;
      $('#fn-back').hidden = S.hist.length === 0;
      const info = stepInfo();
      const context = S.pane === 'job' ? 'All jobs' : S.pane === 'cat' ? catById[S.cat].label : S.mode === 'other' ? 'Something else' : (jobById[S.job] || {}).label;
      $('#fn-context').textContent = context || '';
      $('#fn-count').textContent = info.current == null ? 'Your price' : info.total ? `Step ${info.current} of ${info.total}` : '';
      const ratio = info.current == null ? 1 : info.total ? info.current / info.total : 0.12;
      $('#fn-progress span').style.transform = `scaleX(${ratio})`;
    }
    function focusPane() {
      const target = S.pane === 'estimate' ? $('#est-h') : panes[S.pane].querySelector('[data-focus]');
      target?.focus({preventScroll: true});
      const top = panel.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight - 160) panel.scrollIntoView({block: 'start', behavior: scrollBehaviour()});
    }

    /* ---- Step 1: search and trade chips ---- */
    let hits = [];
    function runSearch(raw) {
      const q = raw.trim().toLowerCase();
      const results = $('#fn-results'), browse = $('#fn-browse'), status = $('#fn-status');
      if (!q) { results.hidden = true; results.innerHTML = ''; browse.hidden = false; status.textContent = ''; hits = []; return; }
      const terms = q.split(/\s+/);
      hits = C.jobs.filter(j => {
        const haystack = [j.label, catById[j.category].label, ...(j.keywords || [])].join(' ').toLowerCase();
        return terms.every(t => haystack.includes(t));
      }).slice(0, 6);
      results.hidden = false;
      if (hits.length) {
        browse.hidden = true;
        results.innerHTML = `<ul class="fn-results">${hits.map(j => `<li><button type="button" class="fn-result" data-job="${j.id}"><span><strong>${esc(j.label)}</strong><small>${esc(catById[j.category].label)}</small></span>${icon('arrow')}</button></li>`).join('')}</ul>`;
        status.textContent = `${hits.length} ${hits.length === 1 ? 'job matches' : 'jobs match'}.`;
      } else {
        browse.hidden = false;
        results.innerHTML = `<div class="fn-empty"><p><strong>No jobs match “${esc(raw.trim())}”.</strong> Try another word, choose a trade below, or describe the job yourself.</p><button type="button" class="fn-link" data-other>Describe your job</button></div>`;
        status.textContent = 'No jobs match. You can describe the job yourself.';
      }
    }
    search.addEventListener('input', () => runSearch(search.value));
    search.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') { const first = $('#fn-results button'); if (first) { event.preventDefault(); first.focus(); } }
      if (event.key === 'Enter') { event.preventDefault(); if (hits[0]) pickJob(hits[0].id); }
    });
    $('#fn-results').addEventListener('keydown', event => {
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      const list = $$('#fn-results .fn-result');
      const index = list.indexOf(document.activeElement);
      if (index < 0) return;
      event.preventDefault();
      if (event.key === 'ArrowUp' && index === 0) search.focus();
      else list[Math.max(0, Math.min(list.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))].focus();
    });

    function pickCategory(id) {
      const list = jobsIn(id);
      if (list.length === 1) return pickJob(list[0].id);
      go('cat', () => { S.cat = id; });
    }
    function pickJob(id) {
      const job = jobById[id];
      go(job.questions.length ? 'q' : 'postcode', () => { S.mode = 'job'; S.job = id; S.cat = job.category; S.q = 0; S.answers = {}; });
    }
    const optionButton = (attr, id, label, pressed) => `<button type="button" class="fn-opt" ${attr}="${esc(id)}" aria-pressed="${pressed}">${esc(label)}${icon(pressed ? 'check' : 'arrow')}</button>`;
    function renderCategory() {
      const ownPage = S.hist.length === 0 && S.cat === startCategory;
      panes.cat.innerHTML = `<h2 class="fn-h" tabindex="-1" data-focus id="cat-h">${ownPage ? `Which ${esc(startNoun)} job?` : 'Which job is closest?'}</h2>`
        + `<div class="fn-options" role="group" aria-labelledby="cat-h">${jobsIn(S.cat).map(j => optionButton('data-job', j.id, j.label, S.job === j.id)).join('')}</div>`
        + `<div class="fn-alt">${ownPage ? `<button type="button" class="fn-link" data-all-jobs>Not a ${esc(startNoun)} job? Search all jobs</button>` : ''}<button type="button" class="fn-link" data-other>Not listed? Describe your job</button></div>`;
    }
    function renderQuestion() {
      const q = jobById[S.job].questions[S.q];
      panes.q.innerHTML = `<h2 class="fn-h" tabindex="-1" data-focus id="q-h">${esc(q.label)}</h2>`
        + `<div class="fn-options" role="group" aria-labelledby="q-h">${q.options.map(o => optionButton('data-opt', o.id, o.label, S.answers[q.id] === o.id)).join('')}</div>`
        + (S.hist.length === 0 ? '<div class="fn-alt"><button type="button" class="fn-link" data-all-jobs>Not this job? Search all jobs</button></div>' : '');
    }
    function answer(optionId) {
      const job = jobById[S.job];
      S.answers[job.questions[S.q].id] = optionId;
      if (S.q < job.questions.length - 1) go('q', () => { S.q += 1; });
      else go('postcode');
    }
    function changeAnswers() {
      if (S.mode === 'other') return go('other');
      if (jobById[S.job].questions.length) go('q', () => { S.q = 0; }); else go('postcode');
    }
    function openOther() {
      go('other', () => { S.mode = 'other'; S.job = null; S.answers = {}; });
      const trade = $('#other-trade');
      if (S.cat && catById[S.cat]) trade.value = S.cat;
    }
    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || !panel.contains(button) || button.type === 'submit') return;
      if (button.id === 'fn-back') return back();
      if (button.id === 'fn-more') {
        const open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        button.firstChild.nodeValue = open ? 'Fewer trades ' : `All ${button.dataset.count} trades `;
        $('#fn-chips').classList.toggle('is-open', open);
        return;
      }
      if (button.dataset.cat) return pickCategory(button.dataset.cat);
      if (button.dataset.job) return pickJob(button.dataset.job);
      if (button.dataset.opt) return answer(button.dataset.opt);
      if ('other' in button.dataset) return openOther();
      if ('allJobs' in button.dataset) return go('job');
      if ('change' in button.dataset) return changeAnswers();
    });

    /* ---- Something else and postcode ---- */
    $('#other-form').addEventListener('submit', event => {
      event.preventDefault();
      const field = $('#other-text'), error = $('#other-err'), text = field.value.trim();
      const trade = $('#other-trade'), tradeError = $('#other-trade-err');
      tradeError.textContent = ''; trade.removeAttribute('aria-invalid');
      if (!CATEGORIES.includes(trade.value)) { tradeError.textContent = 'Choose the trade closest to your job.'; trade.setAttribute('aria-invalid', 'true'); trade.focus(); return; }
      if (text.length < 10) { error.textContent = 'Describe the job in a few words, so trades know what it is.'; field.setAttribute('aria-invalid', 'true'); field.focus(); return; }
      error.textContent = ''; field.removeAttribute('aria-invalid');
      go('postcode', () => { S.other = text.slice(0, 2000); S.otherTrade = $('#other-trade').value; });
    });
    $('#pc-form').addEventListener('submit', event => {
      event.preventDefault();
      const field = $('#pc'), error = $('#pc-err'), result = parsePostcode(field.value);
      if (result.error) { error.textContent = result.error; field.setAttribute('aria-invalid', 'true'); field.focus(); return; }
      error.textContent = ''; field.removeAttribute('aria-invalid'); field.value = result.value;
      go('estimate', () => { S.pc = result; });
    });

    /* ---- Estimate reveal ---- */
    function answerLabels(job) {
      return job.questions.map(q => (q.options.find(o => o.id === S.answers[q.id]) || {}).label).filter(Boolean);
    }
    function renderEstimate() {
      const job = S.mode === 'other' ? null : jobById[S.job];
      const region = regionFor(S.pc);
      const est = job ? estimate(job, S.answers, region) : null;
      S.estimate = est;
      const tags = job ? [job.label, ...answerLabels(job)] : [S.other.length > 48 ? S.other.slice(0, 46).trim() + '…' : S.other];
      tags.push(S.pc.value);
      const answers = `<div class="est-answers"><ul aria-label="Your answers">${tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul><button type="button" class="fn-link" data-change>Change answers</button></div>`;
      let html;
      if (est) {
        const span = Math.max(1, est.max - est.min);
        const left = Math.max(0, Math.min(96, (est.low - est.min) / span * 100));
        const width = Math.max(4, Math.min(100 - left, (est.high - est.low) / span * 100));
        const checked = [...new Set(job.sources.map(s => s.accessed).filter(Boolean))].sort().at(-1);
        const sourceList = [...new Set(job.sources.map(s => s.publisher).filter(Boolean))];
        html = `<div class="est-top"><h2 class="est-h" id="est-h" tabindex="-1"><span class="est-label">Typical UK price</span><span class="est-figure"><span>${money(est.low)}</span><span aria-hidden="true">–</span><span class="vh">to</span><span>${money(est.high)}</span></span></h2><span class="fx-badge" aria-hidden="true">Guide, not a quote</span></div>`
          + (region ? `<p class="est-adj">Includes a ${esc(region.label)} price adjustment.</p>` : '')
          + `<figure class="est-tape"><div class="est-track" aria-hidden="true"><div class="est-ruler"></div><div class="est-band" style="left:${left.toFixed(1)}%;width:${width.toFixed(1)}%"></div></div><div class="est-scale" aria-hidden="true"><span>${money(est.min)}</span><span>${money(est.max)}</span></div><figcaption class="est-caption">Shaded: your estimate, within the full range for this job (${money(est.min)} to ${money(est.max)}).</figcaption></figure>`
          + answers
          + `<details class="est-sources"><summary>Where this price comes from ${icon('chev', 1.8)}</summary>${job.notes ? `<p>${esc(job.notes)}</p>` : ''}<p>${esc(C.disclaimer || 'A guide only, not a quote.')}${sourceList.length ? ` Sources: ${esc(sourceList.join(', '))}${checked ? `, checked ${new Date(checked + 'T12:00:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'})}` : ''}.` : ''}</p></details>`;
      } else {
        html = `<div class="est-top"><h2 class="est-h" id="est-h" tabindex="-1"><span class="est-label">${esc(job ? job.label : 'Your job')}</span><span class="est-figure est-figure--none">Prices vary</span></h2></div>`
          + `<p class="est-none">${job ? 'We don’t have a typical range for this job, because the price depends too much on what a trade finds.' : 'We don’t have a typical price for this job yet.'} Local trades can price it properly once they know more.</p>`
          + answers;
      }
      $('#est-slot').innerHTML = html;
      $$('[data-outward]', panel).forEach(node => { node.textContent = S.pc.outward; });
    }

    /* ---- Quote request ---- */
    const form = $('#qf-form'), submit = $('#qf-submit');
    let sending = false;
    const FIELDS = [
      {id: 'qf-name', err: 'qf-name-err', check: () => $('#qf-name').value.trim().length >= 2, msg: 'Enter your name.'},
      {id: 'qf-phone', err: 'qf-phone-err', check: () => isUkPhone($('#qf-phone').value), msg: 'Enter a UK phone number, like 07700 900123.'},
      {id: 'qf-email', err: 'qf-email-err', check: () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#qf-email').value.trim()), msg: 'Enter an email address, like name@example.com.'},
      {id: 'qf-time-first', err: 'qf-time-err', group: 'timeframe', check: () => TIMEFRAMES.includes(form.querySelector('[name=timeframe]:checked')?.value), msg: 'Choose when you’d like the work done.'},
      {id: 'qf-own-first', err: 'qf-own-err', group: 'homeowner', check: () => !!form.querySelector('[name=homeowner]:checked'), msg: 'Tell us whether you own the property.'},
      {id: 'qf-consent', err: 'qf-consent-err', check: () => $('#qf-consent').checked, msg: 'Tick the box so we can share your request with local trades.'}
    ];
    const fieldNodes = f => (f.group ? $$(`[name=${f.group}]`, form) : [$('#' + f.id)]);
    function clearErrors() {
      FIELDS.forEach(f => { $('#' + f.err).textContent = ''; fieldNodes(f).forEach(n => n.removeAttribute('aria-invalid')); });
      $('#qf-summary').hidden = true;
    }
    function validate() {
      clearErrors();
      const bad = FIELDS.filter(f => !f.check());
      bad.forEach(f => { $('#' + f.err).textContent = f.msg; fieldNodes(f).forEach(n => n.setAttribute('aria-invalid', 'true')); });
      if (!bad.length) return true;
      $('#qf-sum-list').innerHTML = bad.map(f => `<li><a href="#${f.id}" data-field="${f.id}">${esc(f.msg.replace(/\.$/, ''))}</a></li>`).join('');
      const summary = $('#qf-summary');
      summary.hidden = false;
      summary.focus();
      return false;
    }
    $('#qf-summary').addEventListener('click', event => {
      const link = event.target.closest('a[data-field]');
      if (!link) return;
      event.preventDefault();
      $('#' + link.dataset.field).focus();
    });
    function buildPayload() {
      const job = S.mode === 'other' ? null : jobById[S.job];
      const nicheSlug = job ? job.category : S.otherTrade;
      const problem = job ? `${job.label}: ${answerLabels(job).join(', ')}` : S.other;
      return {
        niche_slug: nicheSlug,
        job_id: job ? job.id : 'other',
        answers: job ? {...S.answers} : {},
        estimate_low: S.estimate ? S.estimate.low : null,
        estimate_high: S.estimate ? S.estimate.high : null,
        pricing_version: C.pricing_version,
        postcode: S.pc.value,
        name: $('#qf-name').value.trim(),
        phone: $('#qf-phone').value.trim(),
        email: $('#qf-email').value.trim(),
        timeframe: form.querySelector('[name=timeframe]:checked').value,
        homeowner: form.querySelector('[name=homeowner]:checked').value === 'yes',
        problem: problem.slice(0, 2000),
        gdpr_consent: $('#qf-consent').checked === true,
        gdpr_consent_at: new Date().toISOString(),
        consent_version: LAUNCH.consentVersion,
        page_url: location.href,
        attribution: attribution()
      };
    }
    function setSending(on) {
      sending = on;
      if (on) {
        submit.setAttribute('aria-busy', 'true');
        submit.setAttribute('aria-disabled', 'true');
        submit.innerHTML = '<span class="fx-spin" aria-hidden="true"></span>Sending your request…';
        $('#qf-status').textContent = 'Sending your request.';
      } else {
        submit.removeAttribute('aria-busy');
        submit.removeAttribute('aria-disabled');
        submit.textContent = 'Request my quotes';
        $('#qf-status').textContent = '';
      }
    }
    function showFailure(message) {
      const fail = $('#qf-fail');
      $('#qf-fail-text').textContent = message;
      fail.hidden = false;
      fail.focus();
    }
    function showDone(result) {
      $('#qf-ref').textContent = result.lead_id;
      $('#qf-preview').hidden = !result.preview;
      $('#qf').hidden = true;
      const done = $('#qf-done');
      done.hidden = false;
      $('#done-h').focus({preventScroll: true});
      done.scrollIntoView({block: 'start', behavior: scrollBehaviour()});
    }
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (sending) return;                          // double-submit lock
      $('#qf-fail').hidden = true;
      if (!validate()) return;
      const payload = buildPayload();
      if (!CATEGORIES.includes(payload.niche_slug)) { showFailure('Choose the closest trade for your job, then try again.'); return; }
      setSending(true);
      try {
        const result = await postJSON('/api/lead', payload);
        if (!result.lead_id) throw new Error('missing_reference');
        setSending(false);
        showDone(result);                           // only after the API acknowledges the lead
      } catch (failure) {
        setSending(false);
        showFailure(failure.name === 'AbortError'
          ? 'This is taking too long, so your request hasn’t been confirmed. Your details are still filled in. Try again, or email hello@tradesly.co.uk.'
          : 'Your request didn’t send. Check your connection and try again. Your details are still filled in. If it keeps happening, email hello@tradesly.co.uk.');
      }
    });
    function resetForm(keepContact) {
      setSending(false); clearErrors();
      $('#qf-fail').hidden = true; $('#qf').hidden = false; $('#qf-done').hidden = true;
      if (!keepContact) ['qf-name', 'qf-phone', 'qf-email'].forEach(id => { $('#' + id).value = ''; });
      $$('[name=timeframe],[name=homeowner]', form).forEach(n => { n.checked = false; });
      $('#qf-consent').checked = false;              // consent is per request, never carried over
    }
    function resetFunnel(keepContact = false) {
      initialState();
      search.value = ''; runSearch('');
      $('#pc').value = ''; $('#pc-err').textContent = ''; $('#pc').removeAttribute('aria-invalid');
      $('#other-text').value = ''; $('#other-err').textContent = ''; $('#other-trade-err').textContent = '';
      $('#other-trade').value = startCategory || '';
      resetForm(keepContact);
    }
    $('#qf-again').addEventListener('click', () => {
      resetFunnel(true);
      render(null, false);
      (S.pane === 'job' ? search : panes[S.pane].querySelector('[data-focus]')).focus({preventScroll: true});
      panel.scrollIntoView({block: 'start', behavior: scrollBehaviour()});
    });

    /* ---- Links elsewhere on the page that preselect a job ---- */
    function startWithJob(id) {
      const job = jobById[id];
      if (!job) return false;
      resetFunnel(true);
      S.hist = [snapshot()];
      Object.assign(S, {mode: 'job', job: id, cat: job.category, q: 0, answers: {}, pane: job.questions.length ? 'q' : 'postcode'});
      return true;
    }
    document.addEventListener('click', event => {
      const link = event.target.closest('a[data-job], a[data-price-a-job]');
      if (!link || panel.contains(link)) return;
      event.preventDefault();
      if ('priceAJob' in link.dataset) {
        panel.scrollIntoView({block: 'start', behavior: scrollBehaviour()});
        (S.pane === 'job' ? search : panes[S.pane].querySelector('[data-focus]') || $('#est-h')).focus({preventScroll: true});
        return;
      }
      if (startWithJob(link.dataset.job)) render('fwd', true);
    });

    /* ---- Boot ---- */
    initialState();
    const requested = new URLSearchParams(location.search).get('job');
    if (requested && startWithJob(requested)) render(null, false);
    else render(null, false);
  }

  /* =====================================================================
     Buy-leads application
     ===================================================================== */
  function initPartnerForm(form) {
    const errorNode = $('#partner-error');
    const button = $('button[type=submit]', form);
    const fail = (message, field) => { errorNode.textContent = message; errorNode.hidden = false; field?.focus(); };
    form.addEventListener('submit', async event => {
      event.preventDefault();
      errorNode.hidden = true;
      if (button.getAttribute('aria-busy') === 'true') return;
      const f = form.elements;
      const niches = $$('[name=niches]:checked', form).map(n => n.value).filter(n => CATEGORIES.includes(n));
      const postcodes = [...new Set(f.postcodes.value.toUpperCase().split(/[\s,;]+/).filter(Boolean))];
      if (!f.business_name.value.trim()) return fail('Enter your business name.', f.business_name);
      if (!f.contact_name.value.trim()) return fail('Enter your name.', f.contact_name);
      if (!isUkPhone(f.phone.value)) return fail('Enter a UK phone number, like 07700 900123.', f.phone);
      if (!f.email.value.trim() || !f.email.validity.valid) return fail('Enter your business email address.', f.email);
      if (f.website.value.trim() && !f.website.validity.valid) return fail('Check the website address, or leave it blank.', f.website);
      if (!niches.length) return fail('Choose at least one trade you cover.', $('[name=niches]', form));
      if (!postcodes.length || postcodes.some(p => !isLaunchOutward(p))) return fail('Enter the first part of each postcode you cover, like M20, LS6, SW4.', f.postcodes);
      const cap = Number(f.daily_cap.value);
      if (!Number.isInteger(cap) || cap < 1 || cap > 50) return fail('Enter a maximum of 1 to 50 leads a day.', f.daily_cap);
      if (f.credentials.value.trim().length < 15) return fail('Tell us a little about your work, experience and insurance (at least 15 characters).', f.credentials);
      if (!f.terms_consent.checked) return fail('Tick the box to agree to the partner terms.', f.terms_consent);
      button.setAttribute('aria-busy', 'true');
      button.textContent = 'Sending your application…';
      try {
        const result = await postJSON('/api/buyer-apply', {
          business_name: f.business_name.value.trim(), contact_name: f.contact_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(),
          niches, postcodes, daily_cap: cap, tiers: ['T1', 'T2', 'T3', 'T4'],
          website: f.website.value.trim() || null, credentials: f.credentials.value.trim(),
          terms_consent: true, terms_version: LAUNCH.consentVersion, matching_policy: LAUNCH.matchingPolicy
        });
        if (!result.buyer_id) throw new Error('missing_reference');
        form.hidden = true;
        const success = $('#partner-success');
        success.hidden = false;
        $('#partner-success-copy').textContent = result.preview
          ? 'Local preview only. No application was sent and no paid leads were set up.'
          : 'Your application has been received for review. We’ll contact you about the next step. You aren’t set up for paid leads yet.';
        $('#partner-reference').textContent = `Reference: ${result.buyer_id}`;
        success.setAttribute('tabindex', '-1');
        success.focus();
      } catch {
        fail('Your application hasn’t been confirmed. Your details are still here. Try again, or email hello@tradesly.co.uk.');
      } finally {
        button.removeAttribute('aria-busy');
        button.textContent = 'Send my application';
      }
    });
  }
})();
