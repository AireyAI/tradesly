# Instant estimate lead funnel — spec

Status: approved · 4 November 2026 (estimate first, ADR 0001 option A)

## Problem

The live tradesly.co.uk (release `baa6567`, branch `codex/tradesly-redesign`) is a Bristol‑only garden introduction service that passes each job to one partner. Every other trade is marked "coming soon". This cuts lead volume to almost nothing. Tradesly's purpose is lead generation: a homeowner asks for a price for any home job, and Tradesly sells that enquiry to local trades.

## Goal

Any UK homeowner can pick any common home job, answer two or three taps, and see a typical UK price range within about 5 seconds. They are then asked for their details to get up to 3 real quotes. Their details, with explicit consent, become a lead that is sold to up to 3 trades.

Success metrics:
- Visitor → estimate shown.
- Estimate → lead submitted. This is the primary conversion.
- Lead → sold, and sold count per lead (maximum 3).

## Decisions from Kyle (4 Nov)

- Any type of job, not just roofing.
- Anywhere in the UK.
- Each lead is shared with up to 3 trades.
- Build on the current live garden‑green design, broadened.

## Homeowner journey

1. **Pick a job.** Search or tap a job, grouped by category. "Something else" opens a free‑text box.
2. **Answer 2–3 tap questions** for that job, such as size or scope, plus the postcode. A full UK postcode is required, from anywhere in the UK.
3. **See the estimate instantly.** "Typical cost in your area: £X–£Y." Every range comes from published UK cost guides, cited and dated, with an optional regional factor (for example London). The site labels it as a guide, not a quote.
4. **Get quotes.** The form asks for:
   - name, phone and email, all required;
   - timeframe: ASAP, within 3 months, or just researching;
   - homeowner (yes/no);
   - an unticked consent box: "Share my details with up to 3 local trades so they can quote."
5. **Confirmation.** Shown only after the API acknowledges the lead. It gives a reference and says trades usually call within 1–2 working days. It does not promise that a trade has been found.

The estimate gate is ADR 0001 and must be chosen before build.

## Lead record

Extends the existing `/api/lead` payload and KV record:
- Job: `job_id`, `category`, and the answers as a map.
- Estimate shown: `estimate_low`, `estimate_high` and `pricing_version`.
- Contact and qualification: `timeframe`, `homeowner`, `name` and `phone`.
- `matching_policy: "shared-3"` and a new `consent_version`.

The Bristol‑only and garden‑only checks are removed from both `worker.mjs` and `launch-config.mjs`. The existing lead tiers, Telegram alert, KV store and admin handling stay as they are; sales are handled manually through the existing admin.

## Pages

- **Home:** the funnel is the hero. Below it are categories, how it works, privacy and control, FAQ, and a short trades link.
- **Category and cost pages:** the 9 existing trade pages plus roofing, repointed as "X cost guide + instant estimate". Each uses the shared funnel, preselected to that category. More cost pages come later, generated from the job catalogue.
- **For tradespeople:** "buy shared local leads". It covers up to 3 trades per lead and states the price per lead. Kyle must supply or confirm the lead prices, because the existing rate table was built for exclusive garden leads. Applications still go through `/api/buyer-apply`.
- **Privacy and terms:** rewritten for sharing with up to 3 trades and lead sale. Kyle must review and approve both before launch.

## Out of scope (this release)

- Payments.
- Automatic delivery of leads to buyers.
- A buyer portal.
- Phone or SMS verification.
- Ad campaigns.
- Deployment.
- DNS.
- Any live lead submission.

## Failure and edge cases

- An invalid or non‑UK postcode gets an inline error.
- A job with no price data gets "Prices vary — get quotes" and the quote form still works.
- If the API fails or times out, the input is kept and a retry is offered.
- Double submits are prevented.
- The funnel must be usable with JavaScript disabled, via a basic form fallback.
- Keyboard and screen‑reader accessible.
- Works at 375, 768 and 1280 px widths.

## Honesty rules

- No made‑up reviews, counts, "live" activity, or guaranteed quotes.
- Every price range has a source URL and access date in the catalogue.
- Generated imagery is labelled as illustrative.
