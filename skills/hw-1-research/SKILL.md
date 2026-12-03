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
5. **Write 10 briefs.** Each brief must include: theme, series (if any), target product category, hook pattern, a 3–6 word stopper, 4–5 beat outline, payoff, caption question, 3–6 hashtags, suggested posting slot and why (evidence).

## Output: `data/research/<YYYY-MM-DD>.json`
```json
{"date":"2026-12-04","products":[{"name":"sunrise alarm clock","category":"Home/Sleep","price_gbp":"30-45","commission_pct":"10-15","trend":"rising (winter)","score":21,"sources":["…url…"]}],
 "insights":["Series posts got 2.1x follow rate", "…"],
 "briefs":[{"slot":1,"theme":"health","series":"Winter Sleep Fix (Part 2)","product":"sunrise alarm clock","hook":"symptom question","stopper":"Still exhausted at 7am?","beats":["…"],"payoff":"…","caption":"… 👇 #… #…","post_time":"07:00","why":"…"}]}
```
Then run `python3 studio/status.py stage research done "10 briefs · top product: <name>"` and add a notification for any product you dropped for compliance reasons.

## Guardrails
- Health: NHS and UK-approved claims only. Never "cures", "treats", "fixes", weight loss, children or pregnancy. Supplements: approved claims only (e.g. "magnesium contributes to a reduction of tiredness and fatigue").
- Wealth: saving and budgeting only. No investments, crypto, trading, loans, credit, "get rich" or passive income.
- No brand names, links or "link in bio" until skill 8 confirms affiliate approval.
- Cite sources for product trend claims. If research is thin, say so in `insights` rather than inventing numbers.
