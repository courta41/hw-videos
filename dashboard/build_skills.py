#!/usr/bin/env python3
"""Bundle skills/*/SKILL.md into dashboard/skills.json for the clickable dashboard."""
import json, os, re, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = {  # how/where each skill runs and the prompt its Run button opens
 "hw-1-research": ("research", "Cloud · daily 05:10 UK (by Chief of staff)", "cloud"),
 "hw-2-create": ("create", "Cloud · daily, after research", "cloud"),
 "hw-3-review": ("review", "Cloud · daily, after create", "cloud"),
 "hw-4-edit": ("edit", "Cloud · daily, after review", "cloud"),
 "hw-5-package": ("package", "Cloud · daily, ready by about 07:00 UK", "cloud"),
 "hw-6-publish": ("publish", "You · Chromebook · Claude in Chrome side panel · about 06:40, one message, runs ~30 min", "chrome"),
 "hw-7-analytics": ("collect", "You · Chromebook · about 21:00, ~5 min (collect) + cloud 05:10 (analyse)", "chrome"),
 "hw-8-chief-of-staff": ("chief", "Cloud · runs the whole day at 05:10 UK", "cloud"),
}
GH = "https://github.com/courta41/hw-videos/blob/main/skills/"
PUBLISH = ("Open " + GH + "hw-6-publish/SKILL.md, read it fully and follow it: post today's H&W videos.")
COLLECT = ("Using Claude in Chrome on the H&W TikTok account, open " + GH + "hw-7-analytics/SKILL.md, read it fully and do Part A (collect) for today.")
CHIEF = ("Open " + GH + "hw-8-chief-of-staff/SKILL.md, read it fully and run today's H&W pipeline now (repo courta41/hw-videos). "
         "Report what you did and any problems.")
DAY = [
 dict(t="05:10", who="auto", title="Videos are made for you", where="Cloud · scheduled task", mins="0 min",
      what="Chief of staff runs analytics → research → create → review → edit → package. 10 videos land in Drive → H&W Daily/<today>.",
      note="Only if the dashboard shows an error after 06:30: start a Claude Code session on claude.ai/code and paste this.", prompt=CHIEF),
 dict(t="06:30", who="you", title="Check the day's videos", where="Phone or Chromebook", mins="2 min",
      what="Open this dashboard: everything should be green. Watch one or two videos in Drive → H&W Daily/<today>. If one looks wrong, say so before 06:40.",
      note="", prompt=""),
 dict(t="06:40", who="you", title="Schedule the posts on TikTok", where="Chromebook · Claude in Chrome side panel, on tiktok.com", mins="1 message",
      what="Paste the prompt and leave the tab open. Claude checks the account is hw4213, skips anything already posted, attaches each video from Drive with your saved key, adds the caption, AI label and time, and schedules it. TikTok posts them on its own from 07:00. About 30 minutes; it reports a time → video table at the end.",
      note="Needs the one-time Drive key (skill 6, section 0). If the key is missing, Claude stops and asks you to put it back.", prompt=PUBLISH),
 dict(t="21:00", who="you", title="Collect today's stats", where="Chromebook · H&W Publisher project · Claude in Chrome", mins="~5 min",
      what="Claude reads TikTok Studio analytics and saves them to Drive → H&W Analytics. Tomorrow's 05:10 run uses them to choose topics.",
      note="", prompt=COLLECT),
]
out = []
for d in sorted(glob.glob(os.path.join(ROOT, "skills", "hw-*"))):
    name = os.path.basename(d); txt = open(os.path.join(d, "SKILL.md")).read()
    m = re.match(r"---\n(.*?)\n---\n(.*)", txt, re.S); fm, body = (m.group(1), m.group(2)) if m else ("", txt)
    desc = re.search(r"description:\s*(.*)", fm); desc = desc.group(1).strip() if desc else ""
    stage, where, kind = META.get(name, ("", "", "cloud"))
    url = GH + name + "/SKILL.md"
    if kind == "chrome":
        run = PUBLISH if stage == "publish" else COLLECT
    else:
        run = f"Open {url}, read it fully and run it now for today's H&W videos (repo courta41/hw-videos). Report what you did and any problems."
    out.append(dict(id=name, n=int(name.split("-")[1]), stage=stage, title=body.strip().splitlines()[0].lstrip("# ").strip(),
                    description=desc, where=where, kind=kind, url=url, run=run, body=body.strip()))
json.dump(out, open(os.path.join(ROOT, "dashboard", "skills.json"), "w"), indent=1, ensure_ascii=False)
json.dump(DAY, open(os.path.join(ROOT, "dashboard", "day.json"), "w"), indent=1, ensure_ascii=False)
print(len(out), "skills")
