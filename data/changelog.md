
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

## 2026-12-14
- No daily runs 10-13 Dec: the scheduled 05:10 run did not reach this session on those days (no commits, no Drive folders). Logged as a block problem.
- 9 Dec publish report: the owner's Publisher chat regenerated that batch with "stake-number hooks" (old_ files not posted). Applied today: every title leads with the number (Day 10, £910, 20-second, £311.64).
- ElevenLabs reset (10,000 credits, ~30 days to next reset): budget 333 chars. Spent 296 credits (1 take each, 1 credit/char): scene 00 of all 4 videos and scene 01 of h18, w17, h19; w18 scene 01 (47 chars) would have gone over. Rest of the lines use the backup voice.
- Voice cache seeded: the follow lines "Follow for a daily health tip!" and "Follow for daily money tips!" copied from the 5 Dec ElevenLabs clips into data/voice_cache/<voice_id>/ (free from now on).
- Sets: airway (timeline) and skin, after 9 Dec's glass and gut.

## 2026-12-15
- No publish report for 14 Dec in H&W Analytics and the 14 Dec Drive files are untouched: that batch looks unposted (problem logged, owner told).
- Batch: 12:15 eye (dry eyes and central heating, NHS), 15:15 money (52-week challenge, £1,378), 18:15 glass/brain (phones down 1 hour before bed, NHS Every Mind Matters), 20:15 money (50/30/20 rule on £2,000, £4,800 a year). Sets eye then glass follow the cycle after 14 Dec's airway/skin.
- ElevenLabs: budget 334 chars (9,704 left, ~29 days); spent 291 on 7 lines (all hooks; scene 01 of h20, w19, h21). Follow lines from the cache.
- qa.py: SAY_FIX maps "1 January" -> "the first of January".

## 2026-12-15 (owner request: analytics first, then remake today's four)
- Analytics (data/analytics/2026-12-15.json): 3.7K views, 27 profile views, 1 follower in 7 days. Left at 3 s: glass body 47%, gut 44%, coin stacks 38%, one coin on black 30%, mascot 19%.
- The 9 Dec rules (PR #4) were never merged, so the 14 and 15 Dec runs went back to soft openings. They are replaced by FORMULA.md section 0 and the playbook do/avoid lists.
- Today's four remade: statement hooks, rush-in openings, follow line in scene 3, 13-17 s. All four use the backup voice throughout.
- stage_body.html: hook scenes rush in; new money shot `hook`; eye `rush`, `blink` and `dry`; brain has folds. The "plain pink brain and liver" problem was update() resetting scale every frame; shapes are now baked into the geometry.
- render2.py: one voice per video (a part-recorded clip set is ignored). Fixed a rounding bug that could fill `env` with NaN and stop a render.
- ElevenLabs: 209 credits spent on all 5 lines of h21 (flow DkKI3jJVPeE27oBRYJvj) but not used: that session could not download from elevenlabsusercontent.com. The line "Follow for one body fact a day." (generation m80p7lzNNUo9S2csgdWU) can be downloaded into the health voice cache for free by a session that can reach it.

## 2026-12-16
- 15 Dec publish report: the remade four were all scheduled (12:15, 15:15, 18:15, 20:15). The unposted 14 Dec batch was replaced by them; problem closed.
- Batch (3 body + 1 money, per the playbook mix): 12:15 glass/liver (14 units a week = about 6 pints, spread over 3+ days, drink-free days; NHS), 15:15 airway cough timeline (3 to 4 weeks; GP after 3 weeks; NHS), 18:15 money (100-envelope challenge £5,050; 50 envelopes £1,275), 20:15 gut fluids (6 to 8 glasses; tea and coffee count; NHS). Series Parts 10-12.
- ElevenLabs: one whole video, the 12:15 health video (glass hook). Budget 331 (9,204 left, 27.7 days); spent 183 credits on 4 lines (flow NOxrtvu8CAjXQjHIDrKb); the follow line "Follow for one body fact a day." was downloaded from the 15 Dec generation into the health voice cache for free. The other three videos use the backup voice throughout. Tomorrow: give ElevenLabs to the money video.
- Pre-QA fixes: the cough video was 12.5 s (one line lengthened with NHS wording, now 13.3 s); the liver hook used the head shot and opened on the brain, now focus on the liver. QA 4/4 pass. The liver is still a smooth pink blob (note logged).

## 2026-12-16 (owner)
- Owner stopped the daily run: the content is not bringing followers (1 follower after 3.7K views). Both 05:10 scheduled tasks are paused (not deleted). Today's 16 Dec batch is still in Drive if wanted.

## 2026-12-16 — Doomsday Prep series scheduled
- 6 videos + schedule_final.json in Drive H&W Daily/2026-12-16-doomsday (1OUvMKoyfS0LUwwcgqbNqqnXbZ9mwxu5M). Slots: 16 Dec 14:00/18:00/21:00, 17 Dec 13:00/17:00/20:00. Owner runs the H&W Publisher pointing at that folder.
