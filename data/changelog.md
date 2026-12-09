
## 2026-12-03 (batch 2026-12-04)
- qa.py: `SAY_FIX` now maps "L E D" -> LED and number-word list includes "pee", so spoken "sixty six pee" matches on-screen "66p". Why: subtitle-vs-voice false positives on w2/w5 (check: subtitle vs voice).
- Voices: ElevenLabs creative_list_voices unavailable; designed and saved two H&W voices (ids in data/playbook.json).

## 2026-12-04
- qa.py: SAY_FIX maps "UTIs" -> "U T Is"; number words include ml/mil and first/st, so "150ml" = "a hundred and fifty mil" and "1st" = "first". Why: subtitle-vs-voice false positives on h8 and w9.
- h6 rewritten: "treat" (banned word) -> "help with"; 4 condition scenes merged into one list to bring 27.7s under 24s. w8: closing scene cut to a note (27.5s -> under 24s).

## 2026-12-05
- Playbook: posts_per_day 4, slots 12:15/15:15/18:15/20:15. Why: 3 Dec analytics, first 6 posts ~440 views each, the 9 after 17:00 got 0-32; owner cut 4 Dec to 4 posts.
- Today's batch is 4 videos (2 health, 2 wealth), not 10. Why: 4/day posting; ElevenLabs credits ~1,400 until 9 Dec; 8 ready videos held as backlog (4 Dec: 2,3,5,7,9,10; 3 Dec: 07, 10).
- Experiment: 3-scene cuts (15.9-19.1s). Why: viewers leave at 0:01, completion 4-10%.
- qa.py: SAY_FIX maps GOV.UK -> "gov dot UK" (false positive on w12).

## 2026-12-05 (prototype)
- New 3D "inside the body" style: `"style": "body"` -> studio/stage_body.html (three.js r170 in studio/vendor). Scenes take `shot` (surface, cells, follicle, dive, care, section, wide), `label` {text, sub, at, side, up}, `fx` ("moist"). Why: owner asked for videos like a 3D medical explainer that got 1.5K shares; AI video costs 1,450-14,000 credits per clip.

## 2026-12-05 (later): 3D "Inside your body" style added
- New stage `studio/stage_body.html` with three 3D sets (skin cross-section, bloodstream, eye macro), typed labels, and a timeline + counter overlay.
- Style rotation rules in `studio/STYLES.md`; skills 1 and 2 now pick and write a style per video. Playbook gains `styles`.

## 2026-12-06
- First daily batch with the style mix: 12:15 3D body (bloodstream timeline, stop smoking, NHS Better Health), 15:15 stick, 18:15 mascot, 20:15 stick. Why: new rotation rules; 0:01 drop-off on mascot/stick.
- Only 1 new video (288 ElevenLabs credits, ~281 left until 9 Dec); 3 unposted backlog videos fill the other slots. "Night 2 tomorrow" removed from the sleep caption (Night 2 isn't made yet).
- No analytics or publish report since 4 Dec in Drive: follower count unknown beyond 0.

## 2026-12-07
- 3D stage: removed the fade-in from black at t=0. Why: 6 Dec publish report said video 1's TikTok thumbnail was a black frame.
- Batch: 12:15 3D skin (keratosis pilaris, NHS), 15:15 mascot, 18:15 stick, 20:15 mascot. Only one wealth video left in the backlog, so health/wealth isn't balanced today. "Part 1" removed from the council-tax caption (Part 2 already went out 5 Dec).
- ElevenLabs: 253 credits used, ~28 left until 9 Dec.

## 2026-12-08
- Batch: 12:15 3D eye (free NHS eye test, Part 3), 15:15 stick (prescription prepayment certificate, NHSBSA), 18:15 mascot (backlog Winter Body Fix Part 4), 20:15 stick (£5 a week for next Christmas). Health/wealth balanced 2/2.
- ElevenLabs credits exhausted (28 left until ~9 Dec reset): the 3 new videos use the Kokoro backup voice.
- qa.py: SAY_FIX maps "PPC" -> "P P C" and "1 December" -> "the first of December" (subtitle-vs-voice false positives on w13, w14).
- Caption fix: "Part 5 tomorrow" removed from Winter Body Fix Part 4 (no Part 5 exists).
- Backlog now empty except 2026-12-03_h4 (30 plants). From 9 Dec every slot needs a new video.

## 2026-12-08 (owner request: better animation, ElevenLabs where possible, copy the look of top health explainers)
- Research: top TikTok health explainers (100K+ likes) are glossy 3D: fly-throughs inside the throat/gut, molecules in the bloodstream, see-through "glass" bodies with one organ lit up, bold hook text. Owner said mascot/stick look cheap and motion is too static.
- 3D stage (`stage_body.html`): new sets `glass` (x-ray body; `organ` glows with particles streaming in), `gut` and `airway` (wet fly-throughs with a travelling `object`: pill, water, food, smoke) and `money` (wealth: 3D coins, jar, notes, count-up `big` number). Motion on every cut: punch-in zoom and shake, white flash, slow push, bouncing hook title, popping captions.
- Styles: everything is 3D; health = body sets, wealth = `"style":"money"`. Mascot and stick man are fallback only. New rotation in `studio/STYLES.md` and playbook `styles`.
- ElevenLabs: owner chose to ration (not upgrade). Plan is 10,000 credits a month (~35 full videos). Skill 2 now sets a daily budget (credits left / days to reset) and spends it on every video's hook line first, then scene 2, then the 12:15 video; follow lines are cached in `data/voice_cache/` and reused.
- render2.py/qa.py: `"style":"money"` uses the 3D stage and counts as wealth. New `studio/preview.js` renders stills for quick checks. Examples: `studio/scripts/new_sets_examples.json`.

## 2026-12-09
- First all-3D day (PR #3 rules): 12:15 glass body / liver with timeline counter (NHS alcohol units), 15:15 money (1p challenge, £667.95), 18:15 gut fly-through (NHS fibre 30g vs ~20g), 20:15 money (weekly takeaway, £312 saved). Sets: glass and gut (cycle restarts after yesterday's eye); timeline used to keep 1 in 3 body videos.
- ElevenLabs budget: 28 credits left, reset 23:37 UTC tonight -> budget 28 chars; first hook line is 45 chars, so 0 credits used, all lines Kokoro.
- qa.py: number-format check now treats "1p" = "one penny" and "30g" = "thirty grams" (false positives on w15, h17).
- Drive connector: each call takes about 7.5 MB of file; w15 and w16 re-encoded at CRF 27 (6.5 MB, 6.1 MB) after the CRF 25 files (8.5, 7.9 MB) were refused.
- Owner saved the Drive key: the 8 Dec publish ran with method "key". Dashboard set-up panel marked done.

## 2026-12-09 (owner request: run analytics, regenerate today's posts on what works)
- Analytics collected from TikTok Studio (first since 4 Dec): 6.1K views in 7 days, 1 follower, 98.9% For You. Every post drops at 0:01; avg watch 3.4-7.2s; completion 2-10%; 0 follows from any post. Views per post fell ~500 (7 Dec) -> ~175 (8 Dec). See data/analytics/2026-12-09.json.
- What works: money maths with a big total (lights 10.5% full, 52 week 9.4%, batch cook 9.3%). Worst: self-answering hook (coffee, 3.4s). 3D body no better than mascot/stick.
- Today's 4 scripts rewritten: number-first stake hook, tease pill, 4 scenes (~12-16s). Titles: "Your liver needs 10 hours", "1p a day = £667.95", "You're missing 10g of this", "Your takeaway costs £1,040". Strong-pint scene cut.
- playbook do/avoid and FORMULA (12-16s, stake-number line 1) updated so skill 1/2 keep it.
