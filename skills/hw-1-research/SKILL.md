---
name: hw-1-research
description: H&W research director. Each morning, researches the top trending UK TikTok Shop affiliate products in health/wellness and money-saving, what short-form content is winning for them, and yesterday's H&W analytics, then writes 10 video briefs (5 health, 5 wealth) aimed at reaching 500 followers in 7 days. Use for "research today's H&W content", or as step 1 of the daily H&W run.
---

# Skill 1: Research (products → content → briefs)

**Goal:** choose today's 10 videos (5 health, 5 wealth) so the account reaches **500 followers within 7 days**. Every video should build an audience that will later buy a **specific affiliate product category**. There are no links or brand names until H&W has 500 followers and affiliate approval.

## Inputs
1. `data/playbook.json`: what's working, as kept by skill 8. Obey its `do` and `avoid` lists.
2. `data/analytics/*.json` (latest first): per-post views, watch time, completion, follows and comments, from skill 7.
3. Web research (WebSearch; use `extended` for product trend questions):
   - Top-selling / trending **TikTok Shop UK** products in Health, Beauty & Personal Care, Sports & Outdoor, Home (sleep, comfort), and Kitchen (meal prep). Check this month's data from sources such as Kalodata, FastMoss, EchoTik, TikTok Shop Academy, TikTok Creative Center and Google Trends UK.
   - Affiliate commission range for each category (TikTok Shop UK typical: 5–20%), price band (favour **£25–70**) and UK seasonality (winter: sleep, SAD and light, heating costs, Christmas budgeting, January savings).
   - Which hooks and formats are trending in these niches right now. Use TikTok Creative Center trends and hashtags.
4. `studio/FORMULA.md` and `studio/PLAN.md`: video rules and the compliance word lists.

## Method
1. **Product shortlist (8–12):** score each on UK demand trend (0–5), commission × price (0–5), fit with H&W health or wealth (0–5), claim safety (0–5; supplements and medical devices score low unless NHS/approved wording exists) and visual demo-ability (0–5). Keep the top 6.
2. **Map products to audiences.**
   - Health products → problem-first tips. Examples: sleep problem → sunrise alarm / weighted blanket; desk neck → massage gun / laptop stand.
   - Wealth videos show the **saving maths** that frees money for a smart buy. Examples: "heated throw costs 3p/hr vs heating", "air fryer vs oven cost per meal" (only if that product trends), "cash-stuffing binder".
3. **Follower maths:** 500 follows in 7 days ≈ 70/day. At a typical 0.5–1.5% view→follow rate on new accounts, that needs about 5k–14k views a day across 10 posts. So prioritise **watch-through and shareability** over product mentions:
   - About 60% pure-value tips (save/share bait: "save this", lists, myth-busts).
   - About 25% problem → product-type ("H&W PICK ⭐").
   - About 15% series hooks that make people follow ("Day 3 of saving £1,000 by Christmas", "Part 2 tomorrow"). A series is the strongest follow driver; always run at least 1 health and 1 wealth series.
4. **Learn from analytics:** for each past post compute `follow_rate = follows/views` and `completion`. Topics or hooks in the top quartile get a follow-up or "part 2". Anything in the bottom quartile for 2 posts gets dropped. Record the reasons.
5. **Write 10 briefs** that pass the usefulness test below. Each brief must include: one-line takeaway, value_score, official sources, theme, series (if any), target product category, hook pattern, a 3–6 word stopper, 4–5 beat outline, payoff, caption question, 3–6 hashtags, suggested posting slot and why (evidence).

## Style mix (pick one per brief)
**Until 31 Dec 2026: 4 videos a day, 3 body + 1 money.** The money slot is always a saving challenge or cost-maths video with a big total, because those get found in search (the 52-week video got 8% of its views that way). From 1 January, set the mix from follower numbers. Prefer the glass, gut and airway sets: they hold viewers best.
Rotate the look so the feed never feels samey. Full rules and the topics that suit each 3D set are in `studio/STYLES.md`.
- Health: `body` (3D "Inside your body"; `set` skin | vessel | eye | glass | gut | airway; add a `timeline` for "after 20 min / 8 hrs / 3 days" facts).
- Wealth: `money` (3D coins, jar and count-up number).
- Mascot and stick man are fallback only (a 3D render failed twice). Never the same set twice in a row in the posting order; cycle the health sets (see `studio/STYLES.md`). At least 1 in 3 body videos uses the timeline counter.
- Add `"style"` and, for body, `"set"` and `"shot_idea"` (which organ or object to show) to every brief. Body videos run as the series "Inside your body (Part N)".

## Usefulness test (every brief must pass all 5, or it is replaced)
Followers come from videos people **save and share** because they learned something they can use today. Score each brief 0/1 on:
1. **One concrete takeaway** the viewer can do today (a number, a setting, a swap, a phone call, a form). "Drink more water" fails; "aim for 6–8 drinks a day; tea and coffee count" passes.
2. **A checkable fact from an official UK source**, cited in the brief's `sources`: NHS (nhs.uk), GOV.UK / HMRC, Ofgem, MoneyHelper, Citizens Advice, Energy Saving Trust, Which?, WRAP, BHF, Sleep Charity. Copy the number exactly from the page and note the page date.
3. **Specific to the UK viewer right now** (season, price cap, school holidays, tax year, NHS service).
4. **Save-worthy:** would someone screenshot it or send it to a friend? Lists, checklists, "the number to know", "most people don't know they can…".
5. **Payoff is the most useful item**, not a product. Product picks only where the product genuinely solves the problem in the video.

Put the score in each brief as `"value_score": 5` and a one-line `"takeaway"`. Anything under 5 → rewrite or swap for a topic from the bank below.

## Value-first topic bank (verify each fact on the source page before scripting; figures change)
**Health — "the NHS service most people don't use"**
- Pharmacy First (England): pharmacists can assess and supply medicine for 7 common conditions without a GP appointment (sinusitis, sore throat, earache, infected insect bite, impetigo, shingles, uncomplicated UTI in women 16–64). Source: nhs.uk Pharmacy First.
- Free NHS Health Check every 5 years for 40–74s in England. Source: nhs.uk NHS Health Check.
- Free winter flu vaccine: who qualifies this season. Source: nhs.uk flu vaccine.
- NHS 111 online: what it can do (and when to call 999). Source: nhs.uk 111.
- Self-referral: you can refer yourself to NHS physio / talking therapies in many areas. Source: nhs.uk.
**Health — "do this tonight"**
- Sleep: NHS sleep tips (regular wake time, dark and cool room, wind-down routine). Series: "7 nights to better sleep".
- Movement: NHS 150 minutes a week = about 22 minutes a day; brisk-walk test (can talk, can't sing).
- Food: 30 g fibre a day; 5 A Day portion sizes (80 g; 30 g dried fruit; 150 ml juice counts once). Source: nhs.uk.
- Winter: vitamin D 10 micrograms Oct–Mar; keep rooms you use at 18 °C or above. Source: nhs.uk.
- Hydration: 6–8 drinks a day; tea, coffee, milk count. Source: nhs.uk / NHS Eatwell Guide.
- Alcohol: 14 units a week guideline, spread over 3+ days; what a unit looks like. Source: nhs.uk.
**Wealth — "money you might be missing"** (saving and entitlements only; no investing, credit or loans)
- Council tax single-person discount (25%) if you're the only adult. Source: GOV.UK.
- Marriage Allowance: transfer part of the personal allowance; can be backdated 4 years. Source: GOV.UK (check this tax year's figure).
- Working-from-home tax relief: who still qualifies. Source: GOV.UK.
- Broadband and mobile social tariffs for people on certain benefits. Source: Ofcom.
- Warm Home Discount; Priority Services Register. Source: GOV.UK / Ofgem.
- Energy price cap: what changes on 1 January and how to read your unit rate and standing charge. Source: Ofgem.
- Check your tax code (a wrong code can mean overpaying). Source: GOV.UK.
**Wealth — "the maths"** (always show the sum on screen and check it in python)
- Appliance running costs at the current cap rate (kettle overfilling, washing at 30 °C, tumble dryer, standby). Source: Energy Saving Trust + Ofgem rate.
- Food waste: what the average household throws away a year. Source: WRAP.
- Saving challenges (52-week, reverse advent, £1 a day) with the exact total.
- January bill audit: subscriptions, phone contract out of term, insurance auto-renewal ("ask for the loyalty price"). Source: Citizens Advice / Which?.

**Series that drive follows:** "NHS services you're not using (Part N)", "Money you might be missing (Part N)", "7 nights to better sleep (Night N)", "January bill audit (Day N)". Always end the caption with what's coming next ("Part 3 tomorrow").

## Output: `data/research/<YYYY-MM-DD>.json`
```json
{"date":"2026-12-04","products":[{"name":"sunrise alarm clock","category":"Home/Sleep","price_gbp":"30-45","commission_pct":"10-15","trend":"rising (winter)","score":21,"sources":["…url…"]}],
 "insights":["Series posts got 2.1x follow rate", "…"],
 "briefs":[{"slot":1,"theme":"health","series":"Winter Sleep Fix (Part 2)","product":"sunrise alarm clock","hook":"symptom question","stopper":"Still exhausted at 7am?","beats":["…"],"payoff":"…","caption":"… 👇 #… #…","post_time":"07:00","style":"body","set":"skin","why":"…","takeaway":"…","value_score":5,"sources":["…url…"]}]}
```
Then run `python3 studio/status.py stage research done "10 briefs · top product: <name>"` and add a notification for any product you dropped for compliance reasons.

## Guardrails
- Health: NHS and UK-approved claims only. Never "cures", "treats", "fixes", weight loss, children or pregnancy. Supplements: approved claims only (e.g. "magnesium contributes to a reduction of tiredness and fatigue").
- Wealth: saving and budgeting only. No investments, crypto, trading, loans, credit, "get rich" or passive income.
- No brand names, links or "link in bio" until skill 8 confirms affiliate approval.
- Cite sources for product trend claims. If research is thin, say so in `insights` rather than inventing numbers.
