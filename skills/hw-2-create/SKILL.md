---
name: hw-2-create
description: H&W video creator. Turns the day's research briefs (data/research/<date>.json) into scripts and renders 3D health videos ("Inside your body": skin, bloodstream, eye, glass body, gut, airway) and 3D money videos with the offline H&W studio, rationing ElevenLabs credits so every day gets some. Use for "make today's H&W videos", or as step 2 of the daily H&W run.
---

# Skill 2: Create the day's 10 videos

## Set-up (fresh container)
`bash studio/setup.sh`. This fetches the fallback voice model and checks ffmpeg and Playwright.

## Write `studio/scripts/<date>.json`
One file holding `{"videos":[…10…]}`. Ids are `<date>_h1…h5` and `<date>_w1…w5`. Follow `studio/FORMULA.md` exactly, **section 0 first** (opening shot, statement hook, follow line in scene 3, one voice per video):
- **No intro.** Scene 1 has a `stopper` (3–6 words, wrap one word in `<em>`) plus a `"mood":"surprised"` hook line, 1.5s or less to say.
- 4–6 scenes. Each scene is one idea of **15 words or fewer**, with exactly one `*key word*`.
- `tease` pill (an open loop), numbered `label`s, a re-hook at about 60%, the **payoff last**, and safety lines as an on-screen `note`.
- Total 13–17s. Put the comment question in `caption`, never in the voiceover.
- Use `say` only for pronunciation (numbers → words, "N H S"). The words must otherwise **match `text` exactly**; skill 3 checks this.
- Product-type videos: `"pick": true` on the scene that names the product *type* (never a brand).

**Every video uses the 3D stage** (`studio/stage_body.html`). The mascot and stick man look cheap next to what health and money pages post now, so they are **fallback only**: use them only if a 3D video fails to render twice.

**Health video (3D, "Inside your body")**
- Add `"style":"body"`, `"set"` (skin | vessel | eye | glass | gut | airway), `"series":"Inside your body"` and `"cta":""`. Scene 3 is the follow line: "Follow for one *body fact* a day."
- `glass` is the see-through x-ray body: give scenes an `organ` (brain | heart | lungs | stomach | liver | gut | kidneys) to make it glow with particles streaming in; `particle` sets their colour.
- `gut` and `airway` are wet fly-throughs: give scenes an `object` (pill | water | food | smoke) that travels ahead of the camera.
- Scenes also take `shot`, `label` {text, sub, at, side, up}, `fx`, `molecule`, `note`, and for timeline videos `stage`, `counter`, `counterSub` plus a script-level `timeline.stages`.
- Shot names, anchors and topics per set are in **`studio/STYLES.md`**. Worked examples: `studio/scripts/body_examples.json` and `studio/scripts/new_sets_examples.json`.
- Keep it 13–17 s (5 scenes including the follow line).
- Hook shots: glass `head` or `focus` (the camera rushes in automatically), gut/airway `follow`, eye `rush` with `"blink": true` (add `"fx":"dry"` to redden the white).

**Wealth video (3D money)**
- Add `"style":"money"` and `"cta":""` (no series, no set needed). Scene 3 is the follow line: "Follow for daily *money tips*."
- Hook shots: `hook` with 120+ `coins`, `rain` and `notes`, or `jar` filling from about 0.3 to 1. If two money videos run on one day, open them differently.
- Scenes take `coins` (how many coins stand in the stacks, 0–160; they grow from the previous scene), `rain` (coins drop in), `notes` (banknotes fall), `jar` [from, to] (glass jar fill, 0–1), and `big` for the on-screen number: `{"count":[from,to],"prefix":"£","sub":"per year"}` counts up, or `{"text":"…","sub":"…"}`.
- Shots: hook | hero | low | top | jar | wide | orbit. Label anchors: stack, jar, coin.
- Show the maths on screen, and check every sum with python before writing it. The spoken and on-screen number must be the same figure (no "about £360" over a £364 counter).
- See `ex_money_coffee` in `studio/scripts/new_sets_examples.json`.

**Set mix.** Skill 1 sets a `style` and `set` on every brief; write the script in that style. If a brief has none, follow the rotation rules in `studio/STYLES.md`: never the same set twice in a row.

## Voiceover: ElevenLabs connector (default)
Voiceovers come from the **ElevenLabs connector**. The offline Kokoro voice is only a fallback.
1. **Voices** are kept in `data/playbook.json` → `voices` (health `kJHPBaweVpSJiD8OuOZY`, wealth `hDAJxS2FDzEX6OyHXWol`, model `eleven_v4`). Always use these; never change them without the owner's OK. (They were designed with `creative_design_voice` + `creative_save_designed_voice` because this connector has no voice-list tool.)
2. **One flow per day.** If `creative_create_flow` isn't available, make the first `creative_generate_speech` call without a flow_id and reuse the flow_id it returns for every other line.
3. **Credit budget (ration every day).** The plan has 10,000 credits a month and 4 full videos a day need about 1,200, so it is rationed to about one full video a day:
   - Call `account_get_usage`. `left` = character_limit − character_count; `days` = days until `next_character_count_reset_unix` (at least 1); **today's budget = floor(left ÷ days)**.
   - One credit ≈ one character of the line. Check with one `creative_generate_speech` call with `estimate_only: true` on a typical line; if it costs more per character, scale the budget down to match.
   - **One voice per video.** Spend the budget on **whole videos**: pick the one video with the strongest opening shot, and record **all** its lines (about 200–280 credits). Record a second video only if every line of it also fits today's budget. Every other video uses the backup voice throughout. `render2.py` ignores a part-recorded set of clips, so never record just the hooks.
   - Swap which theme gets ElevenLabs day to day and note it in `data/changelog.md`, so skill 7 can compare the two voices on 3-second retention.
   - **Check the download works before spending:** record one line, download it, and only then record the rest. If `elevenlabsusercontent.com` is blocked, stop and use the backup voice.
   - Follow lines: reuse `data/voice_cache/<voice_id>/<line text>.mp3` if that exact line is there; otherwise record it once and save it to the cache.
4. **For every line in today's budget:**
   - Call `creative_generate_speech` with the voice_id, `prompt` = the line's `say` (or `text` without `*`), the model_id and the flow_id.
   - Leave `generations_count` at its default. **Never re-call to retry**, because each call is charged.
   - The call returns `credit_costs` keyed by generation id; the first key is the **first take**. QA (skill 3) checks it.
   - Get its URL with `creative_get_generations` (up to 4 ids per call; use `preview_url`), then download it: `curl -sL "<full_res_url>" -o daily/DATE/voice/<video id>/NN.mp3`. NN = scene index from 00 (the follow line is scene 3, so `02`).
5. Render with `--voice-dir ../daily/DATE/voice`. If any clip for a video is missing, that whole video uses Kokoro, and the log says so.
6. **If the ElevenLabs tools are missing or refuse** (for example "requires additional permissions"):
   - Render with Kokoro.
   - Run `python3 studio/status.py problem "ElevenLabs connector unavailable - used fallback voice" fix create`.
   - Notify the owner to reconnect ElevenLabs at https://claude.ai/customize/connectors.

## Render
Run from `studio/`. It takes about 4–6 min per 3D video (0.8 s per frame). Run up to 3 in parallel:
```bash
python3 -c "import json,sys;[print(v['id']) for v in json.load(open('scripts/DATE.json'))['videos']]" \
 | xargs -P 3 -I{} sh -c 'python3 render2.py scripts/DATE.json ../daily/DATE/renders/{} --only {} --voice-dir ../daily/DATE/voice > ../daily/DATE/renders/{}.log 2>&1'
```
Each log must end with `done 1`. Re-run any that failed once. If it fails twice, mark that video `blocked` with the error in the status file.
After each render: `python3 status.py video <id> rendered`. When all are done: `python3 status.py stage create done "10/10 rendered"`.

## Do not
- Use real humans, celebrity likeness, brand logos or copyrighted music.
- Make medical or financial promises (see skill 1 guardrails).
- Mix themes: body sets = health only; money = wealth only.
