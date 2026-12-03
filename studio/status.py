#!/usr/bin/env python3
"""Update data/status.json (feeds the live H&W dashboard). Every skill calls this.

  status.py start DATE                         new day: stages -> waiting
  status.py stage NAME STATE "summary"         NAME: analytics research create review edit package publish collect
                                               STATE: waiting running done error
  status.py video ID STAGE [verdict] ["issue"] STAGE: brief rendered reviewed edited passed packaged scheduled posted dropped
  status.py problem "text" SEVERITY SKILL      SEVERITY: block fix note   (same text = same problem)
  status.py resolve "text"
  status.py notify "text" SEVERITY [link]      SEVERITY: info action warn
  status.py followers N
  status.py finish "summary"
"""
import json, os, re, sys, datetime as dt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, "data", "status.json")
STAGES = ["analytics", "research", "create", "review", "edit", "package", "publish", "collect"]


def now():
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def load():
    if os.path.exists(P):
        return json.load(open(P))
    return dict(target=dict(followers=500, start=dt.date.today().isoformat(), days=7), followers=dict(current=None, history=[]),
                stages={s: dict(state="waiting", summary="", updated=None) for s in STAGES}, videos=[], problems=[], notifications=[], log=[])


def log(s, skill, text):
    s["log"] = ([dict(t=now(), skill=skill, text=text)] + s.get("log", []))[:200]


def main(a):
    s = load(); cmd = a[0]
    if cmd == "start":
        s["day"] = a[1]; s["run"] = dict(started=now(), finished=None, summary="")
        for k in STAGES:
            if k not in ("publish", "collect"): s["stages"][k] = dict(state="waiting", summary="", updated=now())
        s["videos"] = []; log(s, "chief", f"Daily run started for {a[1]}")
    elif cmd == "stage":
        name, state = a[1], a[2]; summ = a[3] if len(a) > 3 else ""
        s["stages"][name] = dict(state=state, summary=summ, updated=now()); log(s, name, f"{state}: {summ}")
    elif cmd == "video":
        vid, stage = a[1], a[2]
        v = next((x for x in s["videos"] if x["id"] == vid), None)
        if not v:
            v = dict(id=vid, theme="wealth" if re.match(r"^(\d{4}-\d\d-\d\d_)?w", vid) else "health"); s["videos"].append(v)
        v["stage"] = stage; v["updated"] = now()
        if len(a) > 3: v["verdict"] = a[3]
        if len(a) > 4: v["issue"] = a[4]
    elif cmd == "problem":
        text, sev, skill = a[1], a[2], a[3]
        p = next((x for x in s["problems"] if x["text"] == text), None)
        if p: p.update(severity=sev, status="open", seen=now(), count=p.get("count", 1) + 1)
        else: s["problems"].insert(0, dict(text=text, severity=sev, skill=skill, opened=now(), seen=now(), status="open", count=1))
        log(s, skill, f"problem ({sev}): {text}")
    elif cmd == "resolve":
        for p in s["problems"]:
            if p["text"] == a[1]: p["status"] = "resolved"; p["resolved"] = now()
        log(s, "chief", f"resolved: {a[1]}")
    elif cmd == "notify":
        s["notifications"] = ([dict(t=now(), text=a[1], severity=a[2], link=a[3] if len(a) > 3 else None)] + s["notifications"])[:50]
    elif cmd == "followers":
        n = int(a[1]); s["followers"]["current"] = n; today = dt.date.today().isoformat()
        h = [x for x in s["followers"]["history"] if x["date"] != today] + [dict(date=today, n=n)]
        s["followers"]["history"] = sorted(h, key=lambda x: x["date"])
    elif cmd == "finish":
        s.setdefault("run", {})["finished"] = now(); s["run"]["summary"] = a[1]; log(s, "chief", "Run finished: " + a[1])
    else:
        sys.exit(__doc__)
    s["updated"] = now()
    os.makedirs(os.path.dirname(P), exist_ok=True)
    json.dump(s, open(P, "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main(sys.argv[1:]) if len(sys.argv) > 1 else sys.exit(__doc__)
