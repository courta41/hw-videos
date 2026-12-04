#!/usr/bin/env python3
"""H&W video QA (skill 3). Checks a rendered video against its script and timeline.

Usage: python3 qa.py scripts/day.json renders_dir qa_dir [--only ID]
  renders_dir/<id>/<id>.mp4 must exist. Timelines are rebuilt (no re-render) if missing.
Writes qa_dir/<id>.json, qa_dir/<id>_sheet.jpg (one frame per scene, for a visual look) and qa_dir/summary.json.
Severity: block = must fix before posting; fix = should fix; note = nice to have.
"""
import html, json, os, re, subprocess, sys
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
BANNED_HEALTH = r"\b(cure[sd]?|treat(s|ment)?|guarantee[sd]?|heals?|detox|prevents?|fat[- ]burn\w*|lose weight|weight loss)\b"
BANNED_WEALTH = r"\b(invest\w*|crypto\w*|bitcoin|trading|shares|stocks?|loan|credit card|get rich|passive income|guaranteed)\b"
SAY_FIX = {"NHS": "N H S", "GP": "G P", "LED": "L E D", "UTIs": "U T Is"}


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True); return r.stderr + r.stdout


def norm(t):
    t = html.unescape(re.sub(r"<[^>]+>", "", t)).replace("*", "").replace("’", "'")
    for k, v in SAY_FIX.items():
        t = t.replace(v, k)
    return re.sub(r"[^a-z0-9£%]+", " ", t.lower()).strip()


NUMW = r"\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|and|pounds?|pence|pee|p|a|point|percent|ml|mil|first|st)\b"


def strip_nums(t):
    """Compare subtitle vs speech ignoring how numbers are written (£1,300 vs 'thirteen hundred pounds')."""
    t = norm(t); t = re.sub(r"£?[\d][\d,.]*p?%?", " ", t); t = re.sub(NUMW, " ", t)
    return re.sub(r"\s+", " ", t).strip()


def issue(lst, sev, check, detail, fix, t=None, scene=None):
    lst.append({k: v for k, v in dict(severity=sev, check=check, detail=detail, fix=fix, t=t, scene=scene).items() if v is not None})


def qa_video(script, mp4, tlp, voice_wav, qa_dir):
    iss = []
    vid = script["id"]; stick = script.get("style") == "stick"
    tl = json.load(open(tlp))
    scenes = tl["scenes"]

    # ---------- script / wording ----------
    banned = BANNED_WEALTH if stick else BANNED_HEALTH
    for i, sc in enumerate(script["scenes"]):
        txt = sc["text"].replace("*", "")
        n = len(txt.split())
        if n > 15:
            issue(iss, "fix", "line length", f"Scene {i+1} has {n} words (max 15): \"{txt}\"", "Split the line or cut words.", scene=i + 1)
        m = re.search(banned, txt, re.I)
        if m and not re.search(r"not (financial|medical) advice", txt, re.I):
            issue(iss, "block", "compliance", f"Banned word \"{m.group(0)}\" in scene {i+1}: \"{txt}\"",
                  "Reword using 'may help' / 'can be linked to' (health) or remove the investment/credit topic (wealth).", scene=i + 1)
        if "say" in sc and strip_nums(sc["say"]) != strip_nums(sc["text"]):
            issue(iss, "fix", "subtitle vs voice", f"Scene {i+1}: subtitle \"{txt}\" ≠ spoken \"{sc['say']}\"",
                  "Make the on-screen text and the spoken 'say' text the same words.", scene=i + 1)
        if not sc.get("text", "").count("*"):
            issue(iss, "note", "emphasis", f"Scene {i+1} has no *highlighted* word.", "Mark one key word with *word*.", scene=i + 1)
    cap = script.get("caption", "")
    if "?" not in cap:
        issue(iss, "fix", "caption", "Caption has no question to drive comments.", "Add a short question + 👇.")
    tags = re.findall(r"#\w+", cap)
    if not 3 <= len(tags) <= 6:
        issue(iss, "fix", "caption", f"{len(tags)} hashtags (aim for 3–6).", "Use 3–6 niche hashtags.")
    if not script["scenes"][0].get("stopper"):
        issue(iss, "fix", "hook", "No on-screen stopper in the first second.", "Add a 3–6 word 'stopper'.")
    else:
        s0 = script["scenes"][0]
        spoken0 = [w for w in re.sub(r"<[^>]+>|\*", " ", s0.get("say") or s0.get("text", "")).split() if re.search(r"\w", w)]
        if len(spoken0) > 6:
            issue(iss, "fix", "hook", f"Scene 1 says {len(spoken0)} words; the cut to scene 2 must land by about 1.2s.", "Cut scene 1 to 6 words or fewer and move the rest to scene 2.")
        stop_txt = re.sub(r"<[^>]+>", "", s0["stopper"])
        if "?" in stop_txt and not re.search(r"\d|£|%|\byou", stop_txt, re.I):
            issue(iss, "note", "hook", f"Stopper '{stop_txt}' is a soft question with no stake.", "Use a number, a loss or a 'you' claim.")

    # ---------- media basics ----------
    pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=width,height,r_frame_rate,codec_type",
                                    "-of", "json", mp4], capture_output=True, text=True).stdout)
    dur = float(pr["format"]["duration"])
    v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    if (v["width"], v["height"]) != (1080, 1920):
        issue(iss, "block", "format", f"Resolution {v['width']}x{v['height']}", "Render at 1080x1920.")
    if not 11 <= dur <= 17:
        issue(iss, "fix", "length", f"Video is {dur:.1f}s (target 12–16s; 3 Dec videos at ~24s lost viewers at 0:01).", "Cut scenes/words: max 4 scenes, about 40 spoken words.")
    if not [s for s in pr["streams"] if s["codec_type"] == "audio"]:
        issue(iss, "block", "audio", "No audio track.", "Re-render.")

    vd = sh(["ffmpeg", "-hide_banner", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-"])
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", vd); lufs = float(m[-1]) if m else None
    pk = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", vd); peak = float(pk[-1]) if pk else None
    if lufs is not None and not -18 <= lufs <= -9:
        issue(iss, "fix", "loudness", f"Loudness {lufs} LUFS (TikTok sweet spot about -14).", "Normalise audio to -14 LUFS.")
    if peak is not None and peak > -0.3:
        issue(iss, "fix", "clipping", f"Audio peaks at {peak} dBFS (may distort).", "Lower master gain / add limiter.")

    bd = sh(["ffmpeg", "-hide_banner", "-i", mp4, "-vf", "blackdetect=d=0.2:pix_th=0.08", "-an", "-f", "null", "-"])
    for s, e in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bd):
        issue(iss, "block", "black frames", f"Black frames {s}s–{e}s", "Re-render; check the stage loaded.", t=float(s))
    fz = sh(["ffmpeg", "-hide_banner", "-i", mp4, "-vf", "freezedetect=n=0.0008:d=1.2", "-an", "-f", "null", "-"])
    for s in re.findall(r"freeze_start: ([\d.]+)", fz):
        issue(iss, "fix", "frozen picture", f"Picture frozen for 1.2s+ from {float(s):.1f}s", "Add movement (gesture/ambient) in that scene.", t=float(s))

    # ---------- subtitle sync against the voice-only track ----------
    a, sr = sf.read(voice_wav)
    hop = sr // 100
    rms = np.array([np.sqrt(np.mean(a[k * hop:(k + 1) * hop] ** 2) + 1e-12) for k in range(len(a) // hop)])
    voiced = rms > max(0.012, 0.08 * np.percentile(rms, 95))
    def is_voiced(t, win=0.08):
        i0, i1 = max(0, int((t - win) * 100)), min(len(voiced), int((t + win) * 100) + 1)
        return voiced[i0:i1].any()
    starts = [w[1] for sc in scenes for w in sc["words"]]
    on = np.mean([is_voiced(t) for t in starts]) if starts else 1
    # caption lag: chunk still showing well after the voice for that scene has ended
    sync = round(float(on) * 100)
    if sync < 85:
        issue(iss, "fix", "subtitle sync", f"Only {sync}% of subtitle words start while the voice is speaking.",
              "Re-render with the voice-aligned timing (render2.py align_words).")
    for i, sc in enumerate(scenes):
        ws = norm(re.sub(r"<[^>]+>", "", " ".join(w[0] for w in sc["words"])))
        if ws != norm(script["scenes"][i]["text"] if i < len(script["scenes"]) else sc["text"]):
            issue(iss, "fix", "subtitle text", f"Scene {i+1} subtitles don't match the script text.", "Rebuild the timeline.", scene=i + 1)

    # ---------- layout & character glitches ----------
    lay = json.loads(subprocess.run(["node", os.path.join(HERE, "qa_layout.js"), tlp], capture_output=True, text=True).stdout or "{}")
    def scene_at(t):
        for i, sc in enumerate(scenes):
            if sc["start"] - 0.25 <= t < sc["end"] + 0.25: return i + 1
    grouped = {}
    for c in lay.get("collisions", []):
        grouped.setdefault((c["a"], c["b"]), []).append(c)
    for (a_, b_), cs in grouped.items():
        worst = max(cs, key=lambda c: c["pct"])
        if b_ == "face":
            sev = "fix" if a_ in ("stop", "big", "caps", "label", "note", "pickTag") else "note"
            issue(iss, sev, "covers face", f"#{a_} covers {worst['pct']}% of the character's face around {worst['t']}s ({len(cs)}s total).",
                  f"Move #{a_} up/down or shrink it, or move the character, while it shows.", t=worst["t"], scene=scene_at(worst["t"]))
        else:
            issue(iss, "fix", "overlap", f"#{a_} and #{b_} overlap {worst['pct']}% around {worst['t']}s.",
                  f"Reposition #{b_} or hide it while #{a_} is on screen.", t=worst["t"], scene=scene_at(worst["t"]))
    for o in lay.get("overflow", [])[:5]:
        issue(iss, "fix", "text off screen", f"#{o['el']} runs off-screen / is cut off at {o['t']}s.", "Shorten the text or reduce font size.", t=o["t"], scene=scene_at(o["t"]))
    jumps = lay.get("jumps", [])
    if jumps:
        j = max(jumps, key=lambda x: x["px"])
        issue(iss, "fix" if len(jumps) > 3 else "note", "character glitch", f"Character jumps {j['px']}px in one frame at {j['t']}s ({len(jumps)} jumps).",
              "Ease the transition (spring/ease) instead of snapping position.", t=j["t"], scene=scene_at(j["t"]))

    # ---------- contact sheet for a human/Claude look ----------
    sheet = os.path.join(qa_dir, f"{vid}_sheet.jpg")
    times = [0.15] + [(sc["start"] + sc["end"]) / 2 for sc in scenes]
    tmp = []
    for k, t in enumerate(times[:10]):
        f = os.path.join(qa_dir, f".{vid}_{k}.jpg"); tmp.append(f)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t:.2f}", "-i", mp4, "-frames:v", "1", "-vf", "scale=270:480", f])
    tmp = [f for f in tmp if os.path.exists(f)]
    if tmp:
        args = sum([["-i", f] for f in tmp], [])
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args, "-filter_complex", "".join(f"[{i}]" for i in range(len(tmp))) + f"hstack=inputs={len(tmp)}", sheet])
        for f in tmp: os.remove(f)

    order = {"block": 0, "fix": 1, "note": 2}
    iss.sort(key=lambda x: order[x["severity"]])
    verdict = "block" if any(i["severity"] == "block" for i in iss) else "fix" if any(i["severity"] == "fix" for i in iss) else "pass"
    rep = dict(id=vid, theme="wealth" if stick else "health", verdict=verdict, duration=round(dur, 1), lufs=lufs, peak=peak,
               sync_pct=sync, issues=iss, sheet=os.path.basename(sheet))
    json.dump(rep, open(os.path.join(qa_dir, f"{vid}.json"), "w"), indent=2, ensure_ascii=False)
    return rep


if __name__ == "__main__":
    src, renders, qa_dir = sys.argv[1:4]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    os.makedirs(qa_dir, exist_ok=True)
    scripts = [s for s in json.load(open(src))["videos"] if not only or s["id"] == only]
    out = []
    for s in scripts:
        d = os.path.join(renders, s["id"]); mp4 = os.path.join(d, s["id"] + ".mp4")
        tlp = os.path.join(d, s["id"] + ".timeline.json"); vw = os.path.join(d, s["id"] + ".voice.wav")
        if not os.path.exists(mp4):
            out.append(dict(id=s["id"], verdict="block", issues=[dict(severity="block", check="missing", detail="No video file", fix="Render it")])); continue
        if not (os.path.exists(tlp) and os.path.exists(vw)):
            subprocess.run([sys.executable, os.path.join(HERE, "render2.py"), src, d, "--only", s["id"], "--timeline-only"], check=True, capture_output=True)
            if os.path.exists(os.path.join(d, "manifest.json")): os.remove(os.path.join(d, "manifest.json"))
        r = qa_video(s, mp4, tlp, vw, qa_dir); out.append(r)
        print(f"{r['id']:<22} {r['verdict']:<5} issues={len(r['issues'])} sync={r['sync_pct']}% lufs={r['lufs']}", flush=True)
    summ = os.path.join(qa_dir, "summary.json")
    prev = json.load(open(summ)) if os.path.exists(summ) else []
    keep = {r["id"]: r for r in prev}; keep.update({r["id"]: r for r in out})
    json.dump(list(keep.values()), open(summ, "w"), indent=2, ensure_ascii=False)
