# Live Manchester homeowner leads — ready to engage

_Last updated: when this file is touched. The intent_scraper now monitors 20 subreddits including all Manchester local subs (manchester, ManchesterUK, Salford, Oldham, Stockport, Bury, Trafford, Tameside, Bolton, Rochdale, Wigan, didsbury, chorlton, altrincham). Re-run `python3 ~/jarvis/agents/ppl_office/intent_scraper.py` to refresh._

---

## Lead 1 — Cleaning, r/manchester (35h ago)

**OP:** `u/kuromi_200`
**URL:** https://reddit.com/r/manchester/comments/1taf1jb/looking_for_a_cleaner/

**OP's post (verbatim):**
> *"looking for a cleaner / cleaning service to clean my flat — just 3 rooms: bedroom, kitchen and living room. Any recommendations would be welcome! thanks so much"*

**Why this is a Tradesly lead:**
- Real Manchester homeowner, public post, no commercial spam yet
- Low-friction job (3-room flat, recurring or one-off)
- Cleaning sells at £15-£80 per lead — easy win for a buyer

**DM script to send from a Tradesly Reddit account:**

```
Hey — saw your r/manchester post asking for a cleaner. If you haven't 
already found one, I run a small Manchester service called Tradesly that 
sends you free quotes from 2-3 vetted local cleaners (usually back within 
24h, no obligation).

Drop me your postcode + whether it's one-off or regular and I'll send a 
couple of names. Or if you'd rather submit the request properly, the form
is at tradesly.co.uk/cleaning.

Cheers,
Kyle
```

**Why this DM works:**
- Opens with "saw your post" — proves you actually read it, not bot-spam
- Acknowledges they may have already found someone (respects them)
- Free, no obligation, low-stakes
- Two paths to convert: DM-reply (you forward) OR form-fill (auto-pipeline)

---

## Generic DM templates for other niches (use when scraper finds them)

### Heat pumps

```
Hey — saw your post about heat pump quotes. The MCS register is the only
way to make sure your installer is eligible for the £7,500 BUS grant
(mcscertified.com).

I run a small Manchester service (Tradesly) that matches your job to 2-3
MCS-certified local installers for free. DM me your postcode + property
type if useful, or submit at tradesly.co.uk/heat-pumps.

Cheers,
Kyle
```

### Loft conversions

```
Hey — saw your post about a loft conversion. Worth checking your roof
pitch at the apex before going much further — under 2.2m and you're
looking at a dormer (+£15-25k vs basic Velux).

I run a small Manchester matching service (Tradesly) — happy to send 2-3 
vetted local loft specialists. Drop me your postcode + roughly what you're
after. Or apply at tradesly.co.uk/loft-conversions.

Cheers,
Kyle
```

### Drains / plumbing

```
Hey — saw your post about the drain issue. Worth checking whether the
blockage is on your side of the property boundary — anything past that is
United Utilities' job (free).

I run a small Manchester service (Tradesly) — happy to send 2-3 vetted
local drainage firms. DM me your postcode + brief description. Or apply
at tradesly.co.uk/drains-plumbing.

Cheers,
Kyle
```

### Roofing / scaffolding

```
Hey — saw your post. Two quick things worth knowing:
1. CISRS registration is the scaffolding certification — anyone without
   it is unqualified.
2. PL insurance £5m minimum.

I run a small Manchester service (Tradesly) that finds 2-3 vetted local 
scaffolders/roofers. Drop me your postcode + what trade is on the scaffold
and I'll send names. Or apply at tradesly.co.uk/scaffolding.

Cheers,
Kyle
```

### Solar

```
Hey — saw your solar post. MCS-certified is non-negotiable (it's the only
way to register for SEG and get paid for surplus).

I run a small Manchester matching service (Tradesly) — DM me your postcode
+ roof orientation and I'll send 2-3 vetted MCS installers. Or
tradesly.co.uk/solar.

Cheers,
Kyle
```

### Garden / landscaping

```
Hey — saw your garden post. Worth asking any landscaper to show you their
last 5 jobs (not their best 5 — their last 5). Tells you the actual
standard.

I run a small Manchester service (Tradesly) — happy to send 2-3 vetted
local landscapers. DM me your postcode + rough budget.

Cheers,
Kyle
```

### Driveways

```
Hey — saw your driveway post. One thing worth knowing: since 2008 you 
legally need permeable paving (or planning permission) if the drive
slopes towards the road.

I run a small Manchester service (Tradesly) — happy to send 2-3 vetted 
local pavers. DM me your postcode + rough drive size and I'll send names.
Or tradesly.co.uk/driveways.

Cheers,
Kyle
```

---

## Engagement rules (don't get banned from Reddit)

1. **One DM per OP, full stop.** Don't follow up if they don't reply.
2. **Don't reply in the comments first then DM** — picks a single channel. DM is more durable (mods can delete comments).
3. **Don't repost the same DM verbatim** across 20 different OPs — vary the opening line.
4. **Wait 30+ days between any cross-subreddit promo.** If u/kuromi_200 posts in r/manchester AND r/CleaningUK, only DM once.
5. **Never** mention Tradesly until the second line of the DM. Lead with helpful info specific to their post.
6. **Use a single Tradesly Reddit account** (e.g. `u/TradeslyUK`) — don't use throwaways. Reddit's spam classifier hammers throwaways.
7. **Build karma first** — before DMing anyone, post 2-3 genuinely helpful comments on completely unrelated threads from the Tradesly account. Reddit's spam filter weighs account age + karma heavily.

---

## How to use this file

1. When the intent_scraper runs (hourly via run_hourly.sh), it captures fresh signals to `~/jarvis/agents/data/ppl/intent_signals/<date>.jsonl`
2. Each morning, I'll regenerate this digest with the top 10-15 hot Manchester leads (or you can run a helper script on demand)
3. You pick 3-5 to engage with that day, DM them from `u/TradeslyUK`, log responses
4. Expected: 1-3 of every 10 DMs convert to a form-fill on `tradesly.co.uk`
