#!/usr/bin/env python3
"""Recap-series renderer: script JSON -> Kokoro voice (no music, no sound effects) -> stage_recap.html -> MP4.
Usage: python3 recap.py scripts/doomsday.json out_dir [--only ID] [--timeline-only]"""
import json, math, os, sys, html, subprocess
import numpy as np, soundfile as sf
sys.argv_saved = list(sys.argv)
import render2 as R
HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30


def render(script, out_dir, timeline_only=False):
    vid = script["id"]; voice = script.get("voice", "bm_george"); speed = script.get("speed", 1.08)
    sr = 24000; lead = 0.15
    audio = [np.zeros(int(lead * sr), np.float32)]; t = lead; scenes = []
    for i, sc in enumerate(script["scenes"]):
        a, sr = R.tts(sc.get("say", sc["text"]).replace("*", ""), voice, speed); d = len(a) / sr
        sc = {**sc, "start": t, "end": t + d}
        words = sc["text"].split()
        sc["words"] = [[html.escape(w), t + a0, t + a1] for w, (a0, a1) in zip(words, R.align_words(words, a, sr))]
        on = False
        for wd in sc["words"]:
            st = wd[0].startswith("*"); en = wd[0].rstrip(".,!?;:").endswith("*")
            if st: on = True
            if on: wd[0] = '<i style="font-style:normal;color:var(--acc)">' + wd[0].replace("*", "") + "</i>"
            if en: on = False
        sc["chunks"] = [sc["words"][k:k + 3] for k in range(0, len(words), 3)]
        scenes.append(sc)
        tail = sc.get("hold", 1.0 if i == len(script["scenes"]) - 1 else 0.35)
        audio += [a, np.zeros(int(tail * sr), np.float32)]; t += d + tail
    scenes[-1]["final"] = True
    wav = np.concatenate(audio); total = len(wav) / sr
    wav = (wav / (np.abs(wav).max() + 1e-9) * 0.9).astype(np.float32)
    os.makedirs(out_dir, exist_ok=True)
    wavp = os.path.join(out_dir, f"{vid}.wav"); sf.write(wavp, wav, sr)
    tl = dict(stage="stage_recap.html", series=script["series"], fps=FPS, total=total, scenes=scenes)
    tlp = os.path.join(out_dir, f"{vid}.timeline.json"); json.dump(tl, open(tlp, "w"))
    if timeline_only: return {"id": vid, "timeline": tlp, "duration": round(total, 1)}
    mp4 = os.path.join(out_dir, f"{vid}.mp4")
    subprocess.run(["node", os.path.join(HERE, "frames.js"), tlp, wavp, mp4], check=True)
    return {"id": vid, "title": script["title"], "duration": round(total, 1), "file": os.path.basename(mp4)}


if __name__ == "__main__":
    a = sys.argv_saved; src, out = a[1], a[2]
    only = a[a.index("--only") + 1] if "--only" in a else None
    for s in json.load(open(src))["videos"]:
        if only and s["id"] != only: continue
        print("rendering", s["id"], flush=True); print(render(s, out, "--timeline-only" in a), flush=True)
    print("done")
