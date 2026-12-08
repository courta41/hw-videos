---
name: hw-4-edit
description: H&W video editor. Applies the required edits from the H&W review (skill 3) - rewrites script lines, fixes subtitle/voice mismatches, moves overlays off the character, smooths glitchy animation, fixes loudness - then re-renders and re-checks until each video passes (max 2 loops). Use for "fix the flagged videos", or as step 4 of the daily H&W run.
---

# Skill 4: Edit and re-render

For each video whose verdict is `block` or `fix`:

| Issue (check) | Edit |
|---|---|
| compliance | Rewrite the line with approved wording (skill 1 guardrails). If it can't be made safe, replace the video with a reserve brief from today's research file. |
| subtitle vs voice / subtitle text | Make `say` equal `text` (numbers may be words in `say`). |
| subtitle sync < 85% | Shorten long lines and add a comma at natural pauses. Timing comes from `render2.py align_words` (voice-aligned). |
| line length / length | Split or trim lines. Aim for 15–22s overall. |
| covers face (stopper) | Shorten the stopper to 3–5 words. If it's still covering the face, fix the stage (see below). |
| overlap / text off screen | Shorten the text; reduce `big.size`; move `note` / `pickTag` (stage CSS). |
| character glitch / frozen picture | Give the scene a gesture or action, avoid two set changes in a row, and ease positions in the stage instead of snapping. |
| loudness / clipping | Already handled by `loudnorm` in frames.js. If it's still flagged, check that frames.js has `loudnorm=I=-14`. |
| visual (wrong icon, maths, pose) | Change the icon, action or `big`, and re-check the maths with python. |

**Stage-level fixes** (`stage_body.html` for all 3D videos; `stage.html` / `stage_stick.html` only for fallback videos) apply to every future video. So:
1. Make the change.
2. Re-render **one** affected video and look at its contact sheet.
3. Only then re-render the rest.
4. Log the change in `data/changelog.md` (date, what, why, which QA check it fixes).

**Re-render and re-check:**
```bash
python3 render2.py scripts/DATE.json ../daily/DATE/renders/ID --only ID
python3 qa.py scripts/DATE.json ../daily/DATE/renders ../data/qa/DATE --only ID
```
- At most **2 edit loops** per video.
- After 2 loops, still `block` → drop it and use a reserve brief.
- After 2 loops, still `fix` → ship only if the remaining issues are cosmetic, and note it.
- Record progress: `python3 status.py video ID edited` and `python3 status.py video ID passed`. When all are done: `python3 status.py stage edit done "<n> fixed · <m> dropped"`.

Known open items (from the first QA run on 3 Dec):
1. The mascot stopper covers 40–70% of the face for the first 3s. Fix: push `#char` down or shrink it while `#stop` shows.
2. Stick-man set changes show a white sliding panel and the figure snaps across (about 1000px). Fix: cross-fade sets and walk the figure in.
3. Loudness was -23 LUFS. Now fixed in frames.js; confirm on the next render.
