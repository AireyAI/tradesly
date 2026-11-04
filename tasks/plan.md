# Plan — instant estimate lead funnel

Spec: `docs/specs/2026-11-04--instant-estimate-lead-funnel.md`
ADR: `docs/adr/0001-estimate-before-or-after-contact-details.md`

Status: approved by Kyle with ADR 0001 option A, 4 November 2026.

## Where the work happens

The build runs in a new git worktree on a new branch, `tradesly-instant-quotes`, cut from `origin/codex/tradesly-redesign`. That branch holds the live design and release `baa6567`.

The current `main` checkout and its untracked files are not touched. Nothing is committed, pushed or deployed without Kyle's approval in chat.

## Tasks

Every slice leaves the site buildable and testable.

### 1. Price catalogue (research)

Create `pricing/jobs.json`, holding about 30 common jobs across these categories:
- roofing, guttering
- windows/doors
- gardening/landscaping, fencing, driveways
- painting, plastering, flooring
- kitchens, bathrooms
- electrics, plumbing, boilers
- solar, heat pumps
- loft/extensions
- cleaning, scaffolding, drains

Each job gets:
- its tap questions;
- low/high ranges per option;
- a source URL and access date;
- optional regional factors.

Accept when: every range has a cited source, and there are no invented numbers.

Who: research agent (Sonnet). Parent spot‑checks 5 sources.

### 2. Worker: UK‑wide shared leads (TDD)

Files: `launch-config.mjs`, `worker.mjs`, `intake-handlers.mjs`, `serve.mjs` (demo path), `tests/verify-worker.mjs`.

Changes:
- Remove the BS‑only and garden‑only checks.
- Add a `job_id` allowlist read from the catalogue.
- Add these fields: `answers`, `estimate_low`/`estimate_high`, `pricing_version`, `timeframe`, `homeowner`, `name`, `phone` (required), and `matching_policy: shared-3`.
- Add a new consent version.

Accept when: failing tests are written first, then pass, covering:
- any UK postcode;
- invalid postcode, phone and job;
- consent required;
- the record shape.

Verify: `node tests/verify-worker.mjs`.

**Checkpoint A: Kyle reviews the catalogue sample and the ADR choice.**

### 3. Designer concept (Opus designer, with motion-master)

Covers:
- funnel hero;
- job picker;
- tap questions;
- estimate reveal;
- quote form;
- confirmation;
- category‑page template.

All of it stays in the live garden‑green tokens, broadened from garden to all trades. The output is a concept plus layout and states.

**Checkpoint B: Kyle approves the visual direction.**

### 4. Funnel UI on the homepage

Files: `index.html`, `app.js`, `app.css`, `build-pages.mjs`.

The shared funnel module reads `pricing/jobs.json` and posts to `/api/lead`. It includes a no‑JS fallback form.

Accept when:
- the estimate appears within 5 s of the first tap;
- all edge cases in the spec are handled;
- it is keyboard‑operable.

Verify: Playwright at 375/768/1280, with the local demo server only.

### 5. Category cost pages

Files: the 9 existing trade pages plus a new `roofing.html`, generated through `build-pages.mjs`.

Each page has the funnel preselected to its category, plus that category's cost‑guide content. The "coming soon" states are removed.

Accept when: internal links, sitemap and titles/meta are correct.

### 6. Trades page, privacy, terms

Files: `for-tradespeople.html`, `privacy.html`, `terms.html`, `legal-copy.json`.

These describe:
- shared leads, up to 3 per lead;
- lead pricing, using Kyle's figures;
- data sharing and retention.

Accept when: Kyle has reviewed the copy.

**Checkpoint C: full local preview review.**

### 7. Release check (report only)

Run `release-check`. It reports:
- whether a real buyer is lined up;
- the notification test plan;
- deploy and rollback refs.

No deployment is made.

## Needs from Kyle before or during the build

1. ADR 0001: option A, B or C.
2. Price per lead charged to trades, or confirmation to reuse the existing tiers.
3. Approval of the privacy and consent wording before any launch.
