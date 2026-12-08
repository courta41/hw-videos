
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
