---
name: hw-2-create
description: H&W video creator. Turns the day's 10 research briefs (data/research/<date>.json) into scripts and renders 5 health videos (peach mascot, voice bf_isabella) and 5 wealth videos (stick man in cartoon sets) with the offline H&W studio. Use for "make today's H&W videos", or as step 2 of the daily H&W run.
---

# Skill 2: Create the day's 10 videos

## Set-up (fresh container)
`bash studio/setup.sh`. This fetches the voice model and checks ffmpeg and Playwright. No external video or voice services are used.

## Write `studio/scripts/<date>.json`
One file holding `{"videos":[…10…]}`. Ids are `<date>_h1…h5` and `<date>_w1…w5`. Follow `studio/FORMULA.md` exactly:
- **No intro.** Scene 1 has a `stopper` (3–6 words, wrap one word in `<em>`) plus a `"mood":"surprised"` hook line, 1.5s or less to say.
- 4–6 scenes. Each scene is one idea of **15 words or fewer**, with exactly one `*key word*`.
- `tease` pill (an open loop), numbered `label`s, a re-hook at about 60%, the **payoff last**, and safety lines as an on-screen `note`.
- Total 15–22s. Put the comment question in `caption`, never in the voiceover.
- Use `say` only for pronunciation (numbers → words, "N H S"). The words must otherwise **match `text` exactly**; skill 3 checks this.
- Product-type videos: `"pick": true` on the scene that names the product *type* (never a brand).

**Health video (mascot)**
- `{"id","palette":0-5,"title","titleHighlight":[…],"tease","scenes":[{"text","say?","stopper?","icon","mood","gesture","label?","pick?","note?"}],"caption"}`
- Icons in `stage.html` include: laptop, neck, sun, moon, sunrise, zzz, clock, bed, brain, phone, star, leaf, water, glass, tea, cup, apple, walk, muscle, heart, lungs, bolt, check, cross, massager, blanket, strap, cushion, seat, stand, footrest, roller, pill, eye, fish, ice. Check `ICONS` in stage.html before using a new one.
- moods: surprised | happy | worried | think | excited
- gestures: up | point | explain | think | shrug | wave
- Default end line: "Follow for a daily health tip!"

**Wealth video (stick man)**
- Add `"style":"stick"` and `"cta":"Follow for daily money tips!"`.
- Scenes take `set` (cafe | kitchen | stage | street | sofa), `action` (walk, buy, hold, sip, shock, celebrate, think, point, drop, pour, sad, shrug, count, cosy) and `mood` (happy | shock | sad | think | money).
- Optional extras: `big` ({text, sub} or {count:[a,b], prefix:"£"}), `coins` (out | in | rain), `jar` [from,to], `pick`.
- Show the maths on screen, and check every sum with python before writing it.
- See `studio/scripts/wealth10.json` for 10 worked examples.

## Render
Run from `studio/`. It takes about 4 min per mascot video and about 1 min per stick video, so run them in parallel:
```bash
python3 -c "import json,sys;[print(v['id']) for v in json.load(open('scripts/DATE.json'))['videos']]" \
 | xargs -P 3 -I{} sh -c 'python3 render2.py scripts/DATE.json ../daily/DATE/renders/{} --only {} > ../daily/DATE/renders/{}.log 2>&1'
```
Each log must end with `done 1`. Re-run any that failed once. If it fails twice, mark that video `blocked` with the error in the status file.
After each render: `python3 status.py video <id> rendered`. When all are done: `python3 status.py stage create done "10/10 rendered"`.

## Do not
- Use real humans, celebrity likeness, brand logos or copyrighted music.
- Make medical or financial promises (see skill 1 guardrails).
- Make the hybrid style. Mascot = health only; stick man = wealth only.
