
## 2026-12-03 (batch 2026-12-04)
- qa.py: `SAY_FIX` now maps "L E D" -> LED and number-word list includes "pee", so spoken "sixty six pee" matches on-screen "66p". Why: subtitle-vs-voice false positives on w2/w5 (check: subtitle vs voice).
- Voices: ElevenLabs creative_list_voices unavailable; designed and saved two H&W voices (ids in data/playbook.json).
