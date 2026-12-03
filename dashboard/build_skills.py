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
 "hw-6-publish": ("publish", "Chromebook · Claude in Chrome · each morning", "chrome"),
 "hw-7-analytics": ("collect", "Chromebook evening (collect) + cloud morning (analyse)", "chrome"),
 "hw-8-chief-of-staff": ("chief", "Cloud · runs the whole day at 05:10 UK", "cloud"),
}
GH = "https://github.com/courta41/hw-videos/blob/main/skills/"
out = []
for d in sorted(glob.glob(os.path.join(ROOT, "skills", "hw-*"))):
    name = os.path.basename(d); txt = open(os.path.join(d, "SKILL.md")).read()
    m = re.match(r"---\n(.*?)\n---\n(.*)", txt, re.S); fm, body = (m.group(1), m.group(2)) if m else ("", txt)
    desc = re.search(r"description:\s*(.*)", fm); desc = desc.group(1).strip() if desc else ""
    stage, where, kind = META.get(name, ("", "", "cloud"))
    url = GH + name + "/SKILL.md"
    if kind == "chrome":
        run = f"Using Claude in Chrome on the H&W TikTok account, open {url}, read it fully and follow it" + (" for today's Drive folder. Start with video 1 only and tell me the exact text the upload code returns." if stage == "publish" else ", doing Part A (collect).")
    else:
        run = f"Open {url}, read it fully and run it now for today's H&W videos (repo courta41/hw-videos). Report what you did and any problems."
    out.append(dict(id=name, n=int(name.split("-")[1]), stage=stage, title=body.strip().splitlines()[0].lstrip("# ").strip(),
                    description=desc, where=where, kind=kind, url=url, run=run, body=body.strip()))
json.dump(out, open(os.path.join(ROOT, "dashboard", "skills.json"), "w"), indent=1, ensure_ascii=False)
print(len(out), "skills")
