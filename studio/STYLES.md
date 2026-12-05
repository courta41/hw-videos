# H&W video styles and rotation

Four looks. Mixing them keeps the feed feeling fresh, the way science explainer pages switch between a micro journey, a cross-section, a countdown timeline and an extreme close-up. Use our own topics, facts and wording; never copy another creator's video.

| Style | `style` value | Theme | Render time | Best for |
|---|---|---|---|---|
| Mascot (peach) | *(none)* | health | ~4 min | everyday tips, NHS services |
| Stick man | `"stick"` | wealth | ~1 min | saving maths, bills |
| **Inside your body (3D)** | `"body"` | health | ~4–5 min (0.8 s/frame) | what happens inside you; timelines |
| Body timeline (3D + counter) | `"body"` + `timeline` | health | ~4–5 min | "after 20 min / 8 hrs / 3 days" NHS facts |

## Rotation rules (skill 1 applies these when picking briefs)
1. **Never the same style twice in a row** in the posting order (`schedule.json`).
2. **At least 1 "Inside your body" 3D video a day**, and 2 when 4+ health videos are posted.
3. **Rotate the 3D sets**: don't repeat yesterday's first `set`. Order to cycle: skin → vessel → eye → skin …
4. At least 1 in 3 body videos uses the **timeline + counter** format.
5. A topic only goes 3D if there's a real thing to show inside the body. Money topics stay stick man.
6. Every body video belongs to the series **"Inside your body"** (`"series":"Inside your body"`, Part N in the caption).

## The 3D body stage (`studio/stage_body.html`)
Script-level fields:
```json
{"id":"…","style":"body","set":"skin|vessel|eye","series":"Inside your body",
 "title":"Those tiny bumps on your arms","titleHighlight":["tiny bumps"],
 "timeline":{"stages":["20 MIN","8 HRS","48 HRS","72 HRS"]},
 "cta":"Follow for a daily health tip!","scenes":[…],"caption":"…","product":"…"}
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
- shots: `macro`, `angle`, `pupil`, `wide`, `edge`
- anchors: `pupil`, `iris`, `cornea`, `sclera`

## Timing
- Keep body videos **18–24 s** (QA limit is 13–24 s). 5 scenes of 8–12 words works well.
- Render each body video on its own (`--only`) and start them first, because they're the slowest. Running 2 in parallel is fine; 3 slows everything.
- Worked examples: `studio/scripts/body_examples.json`.
