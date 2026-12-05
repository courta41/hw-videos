---
name: hw-2-create
description: H&W video creator. Turns the day's 10 research briefs (data/research/<date>.json) into scripts and renders 5 health videos (peach mascot or 3D "Inside your body", rotating styles) and 5 wealth videos (stick man in cartoon sets) with the offline H&W studio. Use for "make today's H&W videos", or as step 2 of the daily H&W run.
---

# Skill 2: Create the day's 10 videos

## Set-up (fresh container)
`bash studio/setup.sh`. This fetches the fallback voice model and checks ffmpeg and Playwright.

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

**Inside your body video (3D, health)**
- Add `"style":"body"`, `"set"` (skin | vessel | eye), `"series":"Inside your body"` and `"cta":"Follow for a daily health tip!"`.
- Scenes take `shot`, `label` {text, sub, at, side, up}, `fx`, `molecule`, and for timeline videos `stage`, `counter`, `counterSub` plus a script-level `timeline.stages`.
- Shot names, label anchors and topics per set are in **`studio/STYLES.md`**. Worked examples: `studio/scripts/body_examples.json`.
- Keep it 18–24 s (5 scenes). The same voice and ElevenLabs steps apply.

**Style mix.** Skill 1 sets a `style` (and `set`) on every brief; write the script in that style. If a brief has none, follow the rotation rules in `studio/STYLES.md`: never the same style twice in a row, and at least one body video a day.

## Voiceover: ElevenLabs connector (default)
Voiceovers come from the **ElevenLabs connector**. The offline Kokoro voice is only a fallback.
1. **Voices** are kept in `data/playbook.json` → `voices` (health `kJHPBaweVpSJiD8OuOZY`, wealth `hDAJxS2FDzEX6OyHXWol`, model `eleven_v4`). Always use these; never change them without the owner's OK. (They were designed with `creative_design_voice` + `creative_save_designed_voice` because this connector has no voice-list tool.)
2. **One flow per day.** If `creative_create_flow` isn't available, make the first `creative_generate_speech` call without a flow_id and reuse the flow_id it returns for every other line.
3. **Price check.** Call `creative_generate_speech` once with `estimate_only: true` for a typical line. If the estimate × number of lines today would use more than the credits left, use ElevenLabs for the **first 2 scenes** of each video (the hook) and Kokoro for the rest. Add a `notify` warning about credits.
4. **For every scene line** (generate each character's follow line once per day and copy it to every video of that character):
   - Call `creative_generate_speech` with the voice_id, `prompt` = the line's `say` (or `text` without `*`), the model_id and the flow_id.
   - Leave `generations_count` at its default. **Never re-call to retry**, because each call is charged.
   - The call returns `credit_costs` keyed by generation id; the first key is the **first take**. QA (skill 3) checks it.
   - Get its URL with `creative_get_generations` (up to 4 ids per call; use `preview_url`), then download it: `curl -sL "<full_res_url>" -o daily/DATE/voice/<video id>/NN.mp3`. NN = scene index from 00; the follow line is last.
5. Render with `--voice-dir ../daily/DATE/voice`. Any missing clip falls back to Kokoro automatically, and the log says so.
6. **If the ElevenLabs tools are missing or refuse** (for example "requires additional permissions"):
   - Render with Kokoro.
   - Run `python3 studio/status.py problem "ElevenLabs connector unavailable - used fallback voice" fix create`.
   - Notify the owner to reconnect ElevenLabs at https://claude.ai/customize/connectors.

## Render
Run from `studio/`. It takes about 4 min per mascot video, 4–5 min per body video (0.8 s per frame) and about 1 min per stick video. Start body videos first and run them in parallel:
```bash
python3 -c "import json,sys;[print(v['id']) for v in json.load(open('scripts/DATE.json'))['videos']]" \
 | xargs -P 3 -I{} sh -c 'python3 render2.py scripts/DATE.json ../daily/DATE/renders/{} --only {} --voice-dir ../daily/DATE/voice > ../daily/DATE/renders/{}.log 2>&1'
```
Each log must end with `done 1`. Re-run any that failed once. If it fails twice, mark that video `blocked` with the error in the status file.
After each render: `python3 status.py video <id> rendered`. When all are done: `python3 status.py stage create done "10/10 rendered"`.

## Do not
- Use real humans, celebrity likeness, brand logos or copyrighted music.
- Make medical or financial promises (see skill 1 guardrails).
- Make the hybrid style. Mascot and body = health only; stick man = wealth only.
