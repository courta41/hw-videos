
## 2026-12-03 (batch 2026-12-04)
- qa.py: `SAY_FIX` now maps "L E D" -> LED and number-word list includes "pee", so spoken "sixty six pee" matches on-screen "66p". Why: subtitle-vs-voice false positives on w2/w5 (check: subtitle vs voice).
- Voices: ElevenLabs creative_list_voices unavailable; designed and saved two H&W voices (ids in data/playbook.json).

## 2026-12-04
- qa.py: SAY_FIX maps "UTIs" -> "U T Is"; number words include ml/mil and first/st, so "150ml" = "a hundred and fifty mil" and "1st" = "first". Why: subtitle-vs-voice false positives on h8 and w9.
- h6 rewritten: "treat" (banned word) -> "help with"; 4 condition scenes merged into one list to bring 27.7s under 24s. w8: closing scene cut to a note (27.5s -> under 24s).
