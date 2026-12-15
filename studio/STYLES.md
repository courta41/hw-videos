# H&W video styles and rotation

Everything is 3D now. In Dec 2026 the top UK/US health explainers on TikTok were glossy 3D: fly-throughs inside the throat and gut, molecules in the bloodstream, and see-through "glass" bodies with one organ lit up (100K+ likes). The flat mascot and stick man looked cheap next to them, so they are **fallback only** (use one only if a 3D video fails to render twice). Use our own topics, facts and wording; never copy another creator's video.

| Style | `style` / `set` | Theme | Render time | Best for |
|---|---|---|---|---|
| Skin cross-section | `body` / `skin` | health | ~4–5 min | skin, hair, cold-weather skin |
| Bloodstream | `body` / `vessel` | health | ~4–5 min | circulation, smoking, alcohol, salt |
| Eye macro | `body` / `eye` | health | ~4–5 min | eye tests, screens, light |
| **Glass body** | `body` / `glass` | health | ~4–5 min | what a habit does to an organ (heart, lungs, brain, stomach, liver, gut, kidneys) |
| **Gut fly-through** | `body` / `gut` | health | ~4–5 min | water, fibre, food, taking tablets |
| **Airway fly-through** | `body` / `airway` | health | ~4–5 min | smoking and vaping, breathing, colds |
| Body timeline | any body set + `timeline` | health | same | "after 20 min / 8 hrs / 3 days" NHS facts |
| **3D money** | `money` | wealth | ~4–5 min | saving maths, bills, challenges |

## Rotation rules (skill 1 applies these when picking briefs)
1. **Never the same set twice in a row** in the posting order (`schedule.json`).
2. Cycle the health sets so the feed keeps changing: glass → vessel → gut → skin → airway → eye → glass … Don't open the day with yesterday's first set.
3. At least 1 in 3 body videos uses the **timeline + counter** format.
4. Pick the set that has a real thing to show: an organ (glass), something travelling (gut, airway), or a close-up (skin, eye, vessel). Money topics are always `money`.
5. Every body video belongs to the series **"Inside your body"** (`"series":"Inside your body"`, Part N in the caption).

## Motion (all 3D sets, automatic)
Every cut gets a punch-in (quick zoom and shake), a white flash instead of a dip to black, and a slow push for the rest of the scene. Captions pop word by word, the hook title bounces in, and `big` numbers count up. Frame 0 is never dark, so the TikTok thumbnail is always the hook title over the scene.

The hook scene also **rushes in** during its first second on the glass, skin, eye and money sets (15 Dec), because half the viewers leave by 0:01.

## The 3D body stage (`studio/stage_body.html`)
Script-level fields (body sets):
```json
{"id":"…","style":"body","set":"skin|vessel|eye","series":"Inside your body",
 "title":"Those tiny bumps on your arms","titleHighlight":["tiny bumps"],
 "timeline":{"stages":["20 MIN","8 HRS","48 HRS","72 HRS"]},
 "cta":"","scenes":[…],"caption":"…","product":"…"}
```
- `title` is plain text (no HTML); `titleHighlight` lists the words to colour yellow. Shown on the hook scene only. It is the stopper for body videos (3–6 words), so no scene `stopper` is needed; QA accepts it.
- `timeline` is optional: 3–5 short stage names. It draws a progress bar from scene 2 on.

Scene fields (all optional except `text`):
| Field | Meaning |
|---|---|
| `text`, `say` | caption and voice, as for every style (one `*key word*`) |
| `shot` | camera move for this scene (see per-set lists below) |
| `label` | `{text, sub, at, side:"left|right", up}` typed label with a leader line to anchor `at`; `up` lifts it (px) |
| `fx` | skin: `"moist"` (droplets and sheen). eye: `"dilate"` or `"constrict"` |
| `molecule` | vessel only: hex colour of floating molecules, e.g. `"#9aa3ad"` smoke grey, `"#7fd0ff"` oxygen blue |
| `stage`, `counter`, `counterSub` | timeline step (0-based), big number and its unit, e.g. `1`, `"8"`, `"hours"` |
| `note` | small safety or source chip |

### Sets
**skin**: cross-section of skin with a follicle, a keratin plug, layered cells and hairs. Topics: dry skin in winter, keratosis pilaris, moisturising after a shower, sunscreen in winter, hand washing, goosebumps, why skin itches in the cold.
- shots: `surface` (raking light over bumps; good hook), `dive`, `section`, `cells`, `follicle`, `care`, `wide`
- anchors: `plug`, `canal`, `corneum`, `epidermis`, `dermis`, `cells`, `surface`, `bump`, `hair`

**vessel**: flying through a blood vessel with red blood cells. Topics: what happens when you stop smoking, walking and circulation, cold hands in winter, hydration, alcohol units, salt and blood pressure (NHS figures only).
- shots: `flow` (travel along the vessel), `cell` (follow one red blood cell), `wall`, `slow`, `wide`
- anchors: `cell`

**eye**: extreme macro of an iris and pupil. Topics: 20-20-20 screen rule, bright light in the morning, blue light and sleep (NHS wording), dry eyes and heating, free NHS eye tests (who qualifies).
- shots: `rush` (starts on the whole eye and dives in; **use for the hook**), `macro`, `angle`, `pupil`, `wide`, `edge`
- `"blink": true` shows eyelids and lashes and blinks; use with `rush`. `fx: "dry"` reddens the white of the eye.
- anchors: `pupil`, `iris`, `cornea`, `sclera`


**glass**: see-through x-ray body (skin and skeleton glow at the edges) with solid organs inside. Scene `organ` lights one organ (others dim), pulses it (the heart beats) and streams particles into it; `particle` sets their colour (e.g. `"#ff5a6a"` blood, `"#7fd0ff"` oxygen, `"#9aa3ad"` smoke).
- organs / anchors: `brain`, `heart`, `lungs`, `stomach`, `liver`, `gut`, `kidneys`
- shots: `full` (whole body, slow orbit; good hook), `torso`, `head`, `focus` (pushes in on the scene's `organ`), `orbit`, `wide`
- Topics: walking and the heart, alcohol and the liver, smoking and the lungs, sleep and the brain, water and the kidneys, fibre and the gut.

**gut** / **airway**: wet, ridged fly-through (gut = folds, airway = cartilage rings). Scene `object` travels ahead of the camera: `pill`, `water`, `food`, `smoke`.
- shots: `follow` (behind the object; good hook), `flow` (faster), `close`, `wall` (looks at the wall), `wide`
- anchors: `object`, `wall`
- Topics: water and hydration, taking tablets with water, fibre, eating slowly, smoking and vaping, coughs and colds (NHS wording only).

**money** (`"style":"money"`, wealth): glossy 3D coins on a dark green studio floor, a glass jar, falling notes and a big count-up number.
- scene fields: `coins` (number standing in 4 stacks, 0–160, grows from the previous scene), `rain`, `notes`, `jar` [from, to] (0–1), `big` `{count:[a,b], prefix:"£", suffix, sub}` or `{text, sub}`
- shots: `hook` (full stacks crash in; **use for the hook** with 120+ `coins`, `rain`, `notes`), `hero`, `low`, `top`, `jar`, `wide`, `orbit`; anchors: `stack`, `jar`, `coin`
- Worked example: `ex_money_coffee` in `studio/scripts/new_sets_examples.json`.

## Timing
- Keep 3D videos **13–17 s** (QA limit is 13–24 s). 5 scenes of 5–12 words, with the follow line as scene 3.
- Render each body video on its own (`--only`) and start them first, because they're the slowest. Running 2 in parallel is fine; 3 slows everything.
- Worked examples: `studio/scripts/body_examples.json`, `studio/scripts/new_sets_examples.json`.
- Quick check without a full render: `python3 render2.py scripts/X.json /tmp/pv --only ID --timeline-only` then `node preview.js /tmp/pv/ID.timeline.json /tmp/pv/still 0 3 6` (stills at those seconds).
