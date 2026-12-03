# H&W skills — the daily content machine

Goal: **500 TikTok followers in the first 7 days**, building an audience for UK TikTok Shop affiliate products (no links until 500 followers).

| # | Skill | Runs where | In → Out |
|---|-------|-----------|----------|
| 1 | hw-1-research | Cloud (daily 05:10 UK) | analytics + web trends → `data/research/<date>.json` (10 briefs) |
| 2 | hw-2-create | Cloud | briefs → `studio/scripts/<date>.json` → 10 MP4s |
| 3 | hw-3-review | Cloud | MP4s → `data/qa/<date>/` issues + contact sheets |
| 4 | hw-4-edit | Cloud | QA issues → fixed scripts/stage → re-render → re-QA (max 2 loops) |
| 5 | hw-5-package | Cloud | passed MP4s → Google Drive `H&W Daily/<date>/` (+ zip, captions, schedule) |
| 6 | hw-6-publish | **Chromebook – Claude in Chrome** | Drive day folder → scheduled posts on TikTok (+ YouTube Shorts later) |
| 7 | hw-7-analytics | **Chromebook** (collect) + Cloud (analyse) | TikTok Studio stats → Drive `H&W Analytics/` → `data/analytics/` → feeds skill 1 |
| 8 | hw-8-chief-of-staff | Cloud (wraps the daily run) | checks every stage, fixes/escalates, tunes the playbook, writes `data/status.json` (dashboard) |

Daily order (cloud): 8 starts → 7 (analyse) → 1 → 2 → 3 → 4 → 5 → 8 finishes. Then on the Chromebook: 6, and 7 (collect) in the evening.

Owner's set-up: claude.ai in a Chromebook browser plus Claude in Chrome (see `CLAUDE.md`). Skills 6 and 7 run from a claude.ai Project called **H&W Publisher**, which opens the SKILL.md from GitHub. There are no skill uploads, no desktop app and no file picker.

Shared files
- `data/status.json` — live state for the dashboard (write it with `python3 studio/status.py`).
- `data/playbook.json` — what's working (hooks, topics, products, times). Skill 8 updates it; skills 1–2 obey it.
- Drive: H&W Studio `1dMpf7BJAtk2vIzQlz8vcx_JhOMSS6-PF` · H&W Daily `1LFvnN9wd4zK0n5BuyuSDpDOY3KlwqEm8` · H&W Analytics `1odfGFTn9Aic08K2TkA7VG1ofj29M4v2g`

Hard rules for every skill: never post to any account but **H&W**; never Gaffer Price; never Metricool or Canva for posting; UK health claims = NHS/approved wording only; wealth = saving/budgeting only (no investing, crypto, credit, loans — FCA); AI-generated label ON; no brand names or links before affiliate approval.
