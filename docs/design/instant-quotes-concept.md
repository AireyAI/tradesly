# Instant quotes: visual concept

Status: concept for Checkpoint B (plan task 3). Nothing here is built into production pages.
Mock: `design-mocks/instant-quotes.html`. Open it from a local server at the repo root, for example `python3 -m http.server --bind 127.0.0.1`, then go to `/design-mocks/instant-quotes.html`. The "Mock states" control jumps to every state, and `?state=estimate` (or any state name) deep-links to one. All prices in the mock are sample placeholders and are labelled "Sample". Nothing is sent.

Inputs: the spec `docs/specs/2026-11-04--instant-estimate-lead-funnel.md`, ADR 0001 (option A), the live design (`tokens.css`, `app.css`, `index.html`, `docs/redesign/REDESIGN_PLAN.md`) and the `pricing/jobs.json` schema. No new competitor research was done.

## 1. Audience, goal, primary action

- **Audience:** UK homeowners, mostly on phones, often arriving from a "how much does X cost" search. They want a ballpark figure before they talk to anyone.
- **Goal:** move them from visitor to estimate shown (in seconds), then from estimate to a consented quote request. The second step is the primary conversion.
- **Primary action:** tap a job. Everything above the fold serves that tap.

## 2. Direction: "the estimate slip"

The direction keeps the live garden-green identity unchanged: the same tokens, DM Sans, the forest ink with leaf accent, the rounded paper surfaces and the rotated card. It widens the subject from gardens to every home trade. The live hero photo is replaced by the working tool. The only approved imagery is two generated garden photos, and putting them on an all-trades homepage would make Tradesly look like a garden service again.

**The one bold element is the estimate slip.** Everything around it stays quiet.
- **Tape-measure range.** The price appears as a measured band on a ruler. The ruler runs from the cheapest to the dearest version of that job in the guide, and the band shows where the homeowner's answers sit. This tells them, without extra words, that the figure is a range and not a quote. It is also the trade-world object (a tape measure) standing in for stock photography.
- **Tear line.** A dashed perforation with two notches separates "your price" (kept, free) from "get up to 3 quotes" (optional, below). This puts ADR option A on the screen: the price never depends on handing over details.
- **Example card (desktop only).** The live site's rotated `.brief` card returns as an "Example result" in the left column. It shows the outcome before the first tap and is labelled "Sample figures". It is computed from the same catalogue, hides once the funnel starts, and is hidden on mobile to protect the first viewport.

What was deliberately avoided: photo-led heroes, card grids of trades, review stars and counters, "live" activity, contractor cards, gradient washes, all-caps eyebrows and decorative scroll animations.

### Improvements over the live design
1. The tool is the hero. It replaces the small inline select-and-postcode form and its modal.
2. Text is legible on mobile. The live site uses 9–11 px text for promises, captions and footers; meaningful text in the new design is at least 13 px, and body text is 15–17 px.
3. Controls have proper edges and size. The live `--color-line` gives about 1.3:1 contrast on white, so inputs and options now use `--fx-edge` (about 3.2:1). Taps are at least 44 px, and options are 58–62 px.
4. The mobile header drops from 78 px to 64 px to give the first viewport back to the tool.
5. Sections are typographic and do not depend on photos, so they work for any trade.

## 3. Tokens

Unchanged: everything in `tokens.css`.

Proposed additions, in a new `funnel.css` layered after `app.css`:

| Token | Value | Use |
|---|---|---|
| `--fx-edge` | `color-mix(muted 70%, paper)`, about #86928a, 3.2:1 on white | Input, option and segment borders |
| `--fx-tick` | `color-mix(muted 42%, paper)` | Minor ruler ticks |
| `--fx-control-radius` | 12px (already used by the live `.start-form`) | Inputs, options, alerts |

Radius hierarchy: 30 px for the panel and the forest panel, 18–22 px for cards, 12 px for controls, 999 px for chips. Chips are pills so they read as choices, not buttons.

## 4. Type

DM Sans only (self-hosted, OFL). The scale follows the live site, with a few new roles:

| Role | Size | Weight / tracking |
|---|---|---|
| Hero h1 | 66 px desktop, 58 px tablet, 36–44 px mobile (`clamp`) | 550 / −0.055em, max 11–14ch |
| Step heading | 24–32 px | 550 / −0.04em |
| Estimate figure | `clamp(34px, 12.5cqi, 76px)`, sized to the panel with container query units | 600 / −0.05em, tabular numerals |
| Options, search | 16–17 px | 550 |
| Body, hints | 15–16 px | 450 |
| Small print, captions | 13–14 px (minimum) | 450 |

Labels use sentence case, with no all-caps or tracked eyebrows. The only typographic accent is the figure itself.

## 5. Layout

### Mobile first (375 px). The first tap is in the first viewport.
```
┌ tradesly                 [≡] ┐  64px header
│ What should                  │  h1, 2 lines, 44px
│ your job cost?               │
│ See what home jobs typically │  lede, 3 lines
│ cost in a few taps…          │
│┌────────────────────────────┐│
││ What needs doing?          ││  h2 is the label for search
││ [🔍 Try boiler, fence…    ]││  search bottom ≈ 388px
││ Or choose a trade          ││
││ (Roofing)(Boilers)(Kitchens)│  first chip row bottom ≈ 484px
││ (Bathrooms)(Gardens)        │
││ (Windows & doors)(Electrics)│
││ (Driveways & patios)        │
││ (All 19 trades ⌄)          ││  expands the other 11 in place
│└────────────────────────────┘│
│ ✓ Free ✓ No details ✓ UK     │  promises move below the tool
```
Measured in the mock at 375×667: the search ends at 388 px and the first chip row at 484 px. Both sit inside the viewport and inside Safari's visible area of about 548 px. There is no horizontal scroll at 375, 768 or 1280.

### Tablet (768 px)
One column. The headline is about 50 px. The panel is up to 680 px wide and left-aligned with the copy. All 19 trade chips show (no "All trades" chip at 641 px and above). Promises sit in a row under the panel.

### Desktop (1280 px)
```
┌ tradesly        Cost guides  How it works  For tradespeople [Price a job] ┐
│ What should            ┌──────────────────────────────────────┐ │
│ your job cost?         │ What needs doing?                    │ │
│ lede                   │ [🔍 search                          ]│ │
│ ✓ ✓ ✓                  │ Or choose a trade                    │ │
│ ╱Example result──────╲ │ (all 19 chips, 5 rows)               │ │
│ │New boiler, swap…   │ │                                      │ │
│ │£2,000 – £3,000 ▭── │ └──────────────────────────────────────┘ │
```
The grid is 5fr / 7fr. The left column is sticky while the panel grows through the estimate and form. Tap options sit in two columns above 960 px. The panel has a minimum height of 420 px to limit jumps between steps.

## 6. Funnel steps and states

The progress line reads "Step n of N", where N = 1 (job) + questions + 1 (postcode). The estimate shows "Your price". Back keeps every answer, and chosen options show `aria-pressed` plus a check icon.

| State | Trigger | What shows | Focus moves to |
|---|---|---|---|
| Pick a job | Load | Search, plus trade chips (8 and "All 19 trades" on mobile, all 19 above 640 px) | Nothing (no focus theft) |
| Search results | Typing | Up to 6 job rows (job and trade). Chips hide. ↓ moves into the results, Enter picks the first. A `role=status` count is announced | Stays in search |
| Search, no match | No hits | Dashed note "No jobs match "…"" with a "Describe your job" link. Chips stay | Stays in search |
| Trade chosen | Chip with 2+ jobs | "Which job is closest?" job rows and "Not listed? Describe your job". A one-job trade skips straight to its first question | Step heading |
| Tap question (×1–3) | Job chosen | Large option buttons. Tapping one advances. They are buttons, not radios, so arrow keys never auto-advance | Step heading |
| Something else | "Describe your job" | Textarea (min 10 characters), then postcode, then the no-price estimate and the form | Textarea |
| Postcode | After the last question | Full postcode field and "Show the price" | Input (the keyboard opens) |
| Postcode errors | Submit | Inline error with `role=alert`, `aria-invalid`, and focus kept on the field (copy below) | Input |
| Estimate | Valid postcode | Slip: label, figure, ruler, answers with "Change answers", "Where this price comes from" disclosure, tear line, quote form | Estimate heading, which holds the figure |
| No price data | Selected price option has no low/high, or Something else | "Prices vary" with a one-line reason. The form is unchanged | Estimate heading |
| Form errors | Submit with gaps | Error summary at the top of the form, linking to each field, plus inline errors | Error summary |
| Sending | Valid submit | Button shows a spinner and "Sending your request…" with `aria-busy` and `aria-disabled`. It stays focusable, and double submits are ignored | Stays on the button |
| Send failed | API error or timeout | Red-edged alert above the form. All input is kept and the same button retries | Alert |
| Sent | API acknowledges only | Form replaced by confirmation with the reference and 3 next steps. The estimate slip stays above | Confirmation heading |
| No JavaScript | Script fails | A plain form posting to `/api/lead` (job select by trade, optional description, postcode, contact, timeframe, homeowner, consent). It explains that prices need JS and links to the cost guides | n/a |

"Price another job" resets the funnel. It keeps name, phone and email for convenience and always clears consent, because consent is per request.

## 7. Copy deck (key strings)

| Where | Copy |
|---|---|
| Hero h1 (home) | What should your job cost? |
| Hero lede | See what home jobs typically cost in a few taps. Then get up to 3 local quotes if you want them. |
| Promises | Free for homeowners / No contact details needed to see a price / Anywhere in the UK |
| Step 1 heading (search label) | What needs doing? |
| Search placeholder | Try boiler, fence or loft |
| Chips label | Or choose a trade |
| No match | No jobs match "{query}". Try another word, choose a trade below, or describe the job yourself. → Describe your job |
| Trade step | Which job is closest? (on its own cost page: Which roofing job?) |
| Postcode | Where's the job? / Full postcode / We use it to find trades who cover your area, and to adjust prices in London. / Show the price |
| Postcode: empty | Enter your postcode, like SW1A 1AA. |
| Postcode: part only | Enter your full postcode, including the last part, like BS6 5AA. |
| Postcode: invalid | Enter a full UK postcode, like SW1A 1AA. |
| Postcode: JE/GY/IM | We can only price jobs in England, Scotland, Wales and Northern Ireland for now. (Kyle to confirm scope) |
| Estimate label | Typical UK price, or Typical {region} price when a regional factor applied |
| Ruler caption | Shaded: your estimate, within the full range for this job (£min to £max). |
| Disclosure | Where this price comes from → job notes, "A guide from published UK cost guides, not a quote.", then each source's publisher and date checked |
| No price | Prices vary. This job depends too much on what a trade finds to give a typical range. Local trades can price it properly once they know more. |
| Form heading | Get up to 3 quotes from local trades |
| Form intro | Free, with no obligation. Trades who cover {outward code} can call or email you to arrange a quote. |
| Fields | Your name / Phone / Email / When would you like it done? (As soon as possible, Within 3 months, Just researching) / Do you own the property? (Yes, No) |
| Consent (unticked, verbatim from spec) | Share my details with up to 3 local trades so they can quote. |
| Submit | Request my quotes, and while sending: Sending your request… |
| Disclosure beside the button | Tradesly is free for homeowners. Trades pay us for each request we pass to them. How we use your details. |
| Error summary heading | Check these before sending |
| Field errors | Enter your name. / Enter a UK phone number, like 07700 900123. / Enter an email address, like name@example.com. / Choose when you'd like the work done. / Tell us whether you own the property. / Tick the box so we can share your request with local trades. |
| Send failed | Your request didn't send. Check your connection and try again. Your details are still filled in. |
| Confirmation | Quote request sent / Your reference {ref} / What happens next: 1 We pass your request to up to 3 trades who cover {outward}. 2 Trades usually call within 1–2 working days. 3 Compare what they offer. You don't have to hire anyone. / This doesn't book any work, and we can't promise a trade will be free for every job. Keep your reference in case you need to contact us. / Price another job |

Phone examples use Ofcom's drama range. Verb consistency: "Show the price" leads to "Typical UK price", and "Request my quotes" leads to "Quote request sent".

## 8. Estimate contract (for the build)

Checked against `pricing/jobs.json` as it now exists: one `role:"price"` question per job, `regions[].postcode_areas` and `factor`, `rest-of-uk` with `factor:null`, `jobs[].notes`, `jobs[].sources[] {url, publisher, accessed}`, and a top-level `disclaimer`.

- `low/high` = selected price option × the product of the selected factor options × the region factor. The region is the first one with a non-null factor whose `postcode_areas` contains the postcode area letters.
- Rounding is to £10 under £1k, £50 under £10k and £500 above. This is a proposal for Kyle and the research agent to confirm.
- Ruler extent: the lowest price-option low × the smallest factor product, up to the highest high × the largest factor product × the largest region factor.
- **No price data:** the catalogue has no encoding for it yet. The proposal is that a price option with `low`/`high` set to `null` (or missing), or a job with no price question, shows "Prices vary". The leak "Not sure" and chimney options in the mock show this.
- Chip order and the 8 trades shown first on mobile are presentation, not catalogue data. The mock uses Roofing, Boilers, Kitchens, Bathrooms, Gardens, Windows & doors, Electrics, Driveways & patios. Kyle can reorder them.
- **Performance:** have `build-pages.mjs` inline the catalogue (about 58 KB raw, small gzipped) and render step 1 (search and chips) as static HTML. Then the first tap needs no fetch, and there is no "catalogue failed" state. Funnel JS is one small module with no libraries.

## 9. Section order below the hero

**Home**
1. Cost guides for common home jobs. A typeset index with every trade as a heading and its jobs as links: 4 columns on desktop, 3 on tablet, 2 on mobile. Links go to cost pages, or preselect the funnel.
2. How it works (live `.process` band). "Price first. Quotes only if you want them." Three numbered steps (it is a real sequence), plus a "Where the prices come from" note.
3. Privacy and control (live forest panel). "You decide who gets your details." Four statements: price first, shared only when you say so, no more than 3 trades, trades pay and you don't.
4. FAQ (live accordion). Accuracy, sources, who will contact me, cost, no obligation to hire, what to check (Gas Safe, registered electrician, MCS), plus withdrawal once its wording is approved.
5. Tradesperson link (live leaf `.closing` band). "Are you a tradesperson?"
6. Footer, with copy updated for all trades.

## 10. Category cost-page template (roofing in the mock)

```
Home / Cost guides / Roofing
Roofing costs in the UK                ┌ Which roofing job? ───────┐
Check a typical price… roofers…        │ [Roof repair] [Full re-roof]│
✓ ✓ ✓                                  │ [Flat roof]   [Chimney]     │
╱Example: Full re-roof…╲               │ Not a roofing job? Search… │
───────────────────────────────────────────────────────────────────
Typical roofing prices        table: Job | Typical UK range [Sample] | [Price it]
What changes the price (dl)   |  Before you hire a roofer (checklist)
Related cost guides (pill links)
Roofing questions (accordion)
Are you a tradesperson? band
```
- The funnel opens on that trade's job list. "Price it" in the table jumps straight to that job's first question.
- The table works without JS, so a page with JS off still shows prices. Each row should later show its source and date checked.
- Editorial blocks ("What changes the price", "Before you hire") are drafts. They need checking against the cited guides and must not contain numbers that aren't in the catalogue.
- The garden cost page is the only place the existing garden photographs may appear, labelled "Illustrative".
- `build-pages.mjs` generates the same template for each category. This release covers the 9 existing trade pages plus roofing; the rest come later from the catalogue. "Coming soon" states are removed.

## 11. For Tradespeople (brief treatment, not mocked)

```
Local homeowner leads. Shared with no more than 3 trades.
Homeowners who have already seen a typical price and still asked for quotes.
[Apply to buy leads]
───
What a lead contains: example lead card, labelled "Example, not a real person".
  Job, answers, estimate shown, postcode, timeframe, homeowner yes/no,
  name, phone, email, consent time and version.
How sharing works: up to 3 trades per lead; first come, first served or
  matched by area (Kyle to decide); no exclusivity claim.
Price per lead: a table in the live .price-table style. Shows "Prices to be
  confirmed" until Kyle supplies figures.
Disputes: fake or duplicate within 24 hours (existing terms).
Apply form: existing /api/buyer-apply. Trades and areas covered become
  UK-wide (outward codes). Pending-review confirmation as today.
```
Same visual system: the forest panel for the proposition, the live table and the surface-band application form. No lead counts, buyer logos or earnings claims.

## 12. Motion

Assessed with motion-master. This is a practical, trust-led funnel on mobile data, so motion stays restrained. It uses CSS only, with no libraries and no CDN. The single signature is the estimate reveal. Everything else is feedback.

| Element | Trigger | Property | Timing |
|---|---|---|---|
| Step change | User picks or goes back | Opacity, translateX ±14 px | 220 ms ease-out (`--ease`) |
| Progress line | Step change | scaleX | 320 ms |
| **Estimate figure** | Reveal | Opacity, translateY 10 px | 380 ms |
| **Ruler band** | Reveal | scaleX from the low end | 720 ms, 140 ms delay |
| Quote form | Reveal | Opacity, translateY | 400 ms, 300 ms delay |
| Chips, options, inputs | Hover or press | Background and border colour; arrow translateX 3 px | 150–180 ms |
| Sending | Submit | Spinner rotation | 800 ms linear loop, only while sending |
| Confirmation tick | Sent | stroke-dashoffset draw | 500 ms |

Rules:
- Resting styles are always the final state, and keyframes only supply "from". The live blanket rule (`animation:none!important` under reduced motion) therefore leaves everything visible.
- Under reduced motion, state changes are instant and the spinner is static.
- There are no scroll-triggered entrances, parallax or smooth-scroll libraries.
- Transitions name their properties (no `transition: all`), and only transform and opacity animate.

## 13. Accessibility checklist

- [x] Keyboard only: skip link, search, ↓ into results, Enter to pick, Tab through options, Back. Postcode Enter submits. The form summary links focus each field. Escape closes the mobile menu and returns focus.
- [x] Focus moves to the new step heading, the postcode input, the estimate heading, the error summary, the failure alert or the confirmation heading. Initial load never steals focus.
- [x] The estimate heading reads "Typical UK price £7,200 to £12,000" because the dash is hidden and a visually hidden "to" is added. The ruler is `aria-hidden`, and its caption carries the same information as text.
- [x] Search result count and sending status go through `role=status`. Postcode errors use `role=alert`.
- [x] Tap questions are buttons with `aria-pressed`, inside `role=group` labelled by the question.
- [x] The form has visible labels, `autocomplete` (name, tel, email, postal-code), `inputmode=tel`, fieldsets and legends for the radio groups, and aria-describedby errors. Selection is shown by border thickness and a tick, not colour alone.
- [x] Targets are at least 44 px (chips 44, options 58–62, segments 56, submit 58).
- [x] Contrast: text #153c2e on #fafbf6 and white is about 12:1; muted #526457 about 6:1; error #9d302b about 7:1; control edges about 3.2:1.
- [x] Reduced motion was verified in Playwright with `emulateMedia({reducedMotion:'reduce'})`: no running animations, and the band, figure and form all at their final state.
- [x] No horizontal scroll at 375, 768 or 1280. Inputs are 16 px or larger, so iOS doesn't zoom.
- [ ] Still to do in the build: test with a real screen reader (VoiceOver iOS, NVDA), check Windows high-contrast mode, and test the real no-JS fallback end to end against the local demo server.

## 14. Honesty checklist

- Every price in the mock is a placeholder marked "Sample" (badge, visually hidden text, table header, example card and reference). In production, "Sample" becomes the dated source line.
- There are no reviews, ratings, counts, "live" activity, contractor cards or guaranteed quotes. The confirmation says a trade may not be available.
- The lead sale is disclosed beside the submit button, not only in the privacy policy.
- Consent is unticked, uses the spec's wording and is cleared for every new request.
- Garden photos are confined to the garden page and keep their "Illustrative" label.

## 15. Decisions and gaps for Kyle

1. **"Typical cost in your area"** (spec wording) overclaims, because ranges are UK-wide with only London and South East factors. The concept says "Typical UK price", or "Typical London price" when the factor applies. Please confirm.
2. **"Trades usually call within 1–2 working days"** (spec) must be true at launch. With no buyers yet, keep it, soften it to "Trades who take your request will contact you", or remove it.
3. **Postcode scope:** should Jersey, Guernsey and the Isle of Man (JE, GY, IM) be accepted? The mock says no.
4. **Regional factors:** the catalogue applies roof-guide London and South East factors to every trade, and London postcode areas exclude outer-London districts (BR, CR, HA and so on). The research agent should confirm both.
5. **No-price encoding** (null low/high) and the **rounding rule** need confirming with the catalogue author.
6. **Imagery plan:** the site is photo-free apart from the garden page. Any trade imagery needs Kyle's approval (licensed or real), and generated images would be labelled "Illustrative".
7. Lead prices for the trades page, consent wording and the privacy and terms rewrite all still need Kyle's approval, as the spec says.
