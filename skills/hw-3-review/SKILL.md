---
name: hw-3-review
description: H&W video reviewer. Watches every rendered H&W video (automated checks plus a visual look at contact sheets) and lists required edits - accuracy of facts and maths, subtitles matching the voiceover, overlays covering the character, glitchy or snapping animation, loudness, length, compliance wording. Use for "review today's videos", or as step 3 of the daily H&W run.
---

# Skill 3: Review (QA)

## 1. Automated checks
```bash
cd studio && python3 qa.py scripts/DATE.json ../daily/DATE/renders ../data/qa/DATE
```
`qa.py` writes `data/qa/DATE/<id>.json` and `<id>_sheet.jpg`. It checks:
- **Compliance words.** Banned health and wealth wording → `block`.
- **Subtitles vs voice.** On-screen text must say the same as the spoken words (numbers may be written as digits).
- **Voice.** ElevenLabs takes can mispronounce £ amounts, NHS or GP, so listen-check by comparing the clip length to the word count; a clip more than 40% longer or shorter than expected → `fix` (regenerate that line in skill 4).
- **Subtitle sync.** Caption words must start while the voice is speaking (target 85% or more).
- **Layout.** Any overlay (stopper, label, note, pick tag, big number, captions) covering more than 25% of the character's face; overlays overlapping each other; text cut off or off-screen.
- **Character glitches.** The head moving more than 45px in one frame (snapping or teleporting), and frozen picture for 1.2s or more.
- **Media.** 1080×1920, 11–17s (target 12–16s), audio present, loudness about -14 LUFS (fix if outside -18 to -9), peaks under -0.3 dBFS, no black frames.
- **Caption.** Must contain a question and 3–6 hashtags. The video must have a stopper.
- **Hook.** Scene 1 spoken line of 6 words or fewer → otherwise `fix`. A stopper that is a question with no number, £, % or "you" → `note` (judge it in step 2).

## 2. Look at it yourself (required)
- Open every `<id>_sheet.jpg` with the Read tool. It shows one frame per scene.
- For any video with a `character glitch` or `covers face` issue, also extract 4 frames around the flagged time and look at them:
  `ffmpeg -ss T -i file.mp4 -frames:v 1`
- Check for anything the robot can't see:
  - wrong icon for the line
  - maths that doesn't add up (re-calculate it)
  - facts that aren't NHS-accurate
  - character pose that doesn't fit the line
  - text that's hard to read
  - a hook that wouldn't stop a scroll: look at the first 2 frames of the sheet. Is there a clear stake for the viewer, and does the picture change within about 1.5s? If not, `fix`.
- Add those to the issue list with `"severity"` (block | fix | note), `"check":"visual"`, `"detail"` and `"fix"`.

## 3. Output
- Update `data/qa/DATE/<id>.json` with your visual issues.
- Write `data/qa/DATE/review.md`: a table with one row per video (verdict, top issue, required edit).
- Run `python3 studio/status.py video <id> reviewed <verdict> "<top issue>"` for each video.
- Every `block` and every repeated problem across 3 or more videos goes in as a **problem**: `python3 studio/status.py problem "<text>" <severity> review`.
