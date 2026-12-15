#!/usr/bin/env python3
"""H&W renderer v2: script JSON -> TTS (Kokoro, offline) -> timeline -> browser-rendered SVG animation -> MP4.
Usage: python3 render2.py scripts/day.json out_dir [--only ID]"""
import json, math, os, re, subprocess, sys, html
import numpy as np, soundfile as sf
import sfx
HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.environ.get("VITA_VOICES", os.path.join(HERE, "voices"))
FPS = 30
TIMELINE_ONLY = "--timeline-only" in sys.argv
BODY = dict(body="#ffb67a", bodyLight="#ffd4ac", bodyDark="#e08a4c")
PALETTES = [
  dict(bg0="#dcebff", bg1="#9fbfff", acc="#3f63d8", hi="#ffd23f"),
  dict(bg0="#e3fbea", bg1="#9fe0b8", acc="#22965a", hi="#ffd23f"),
  dict(bg0="#f6e6ff", bg1="#cfb2f7", acc="#8a4fd6", hi="#ffe04a"),
  dict(bg0="#fff3d6", bg1="#ffd08a", acc="#e0781f", hi="#2f6bff"),
  dict(bg0="#ffe3ea", bg1="#ffb3c4", acc="#e0456a", hi="#ffe04a"),
  dict(bg0="#dff8f8", bg1="#93dcdc", acc="#11908f", hi="#ffd23f"),
]
GEST = ["wave", "point", "explain", "think", "point", "explain", "up"]
_K = None
def tts(text, voice, speed):
    global _K
    if _K is None:
        from kokoro_onnx import Kokoro
        _K = Kokoro(os.path.join(VOICE_DIR, "k.onnx"), os.path.join(VOICE_DIR, "voices.bin"))
    s, sr = _K.create(text, voice=voice, speed=speed, lang="en-gb" if voice.startswith("b") else "en-us")
    return s.astype(np.float32), sr

VOICE_DIR_ARG = sys.argv[sys.argv.index("--voice-dir") + 1] if "--voice-dir" in sys.argv else None


def load_audio(path, sr=24000):
    """Decode any audio file (mp3/wav from ElevenLabs) to mono float32 at sr, trimming edge silence."""
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    nz = np.where(np.abs(a) > 0.01)[0]
    if len(nz): a = a[max(0, nz[0] - int(0.03 * sr)): nz[-1] + int(0.08 * sr)]
    return a, sr


def voice_clip(script, i, sc, voice, speed):
    """ElevenLabs first: use <voice-dir>/<id>/NN.(mp3|wav|m4a) if present (NN = scene index, the follow line is last).
    Falls back to the offline Kokoro voice for the whole video if any clip is missing."""
    vd = VOICE_DIR_ARG or script.get("voice_dir")
    if vd:  # one voice per video: use the clips only if every line has one
        n = len(script["scenes"]) + (1 if script.get("cta", "x") else 0)
        have = [any(os.path.exists(os.path.join(vd, script["id"], f"{k:02d}.{e}")) for e in ("mp3", "wav", "m4a")) for k in range(n)]
        if not all(have):
            if i == 0: print(f"  [voice] {sum(have)}/{n} ElevenLabs clips for {script['id']} - using Kokoro for the whole video", flush=True)
            vd = None
    if vd:
        for ext in ("mp3", "wav", "m4a"):
            f = os.path.join(vd, script["id"], f"{i:02d}.{ext}")
            if os.path.exists(f):
                return load_audio(f)
    return tts(sc.get("say", sc["text"]).replace("*", ""), voice, speed)


def align_words(words, a, sr):
    """Place caption words on the *voiced* parts of the clip (skips pauses at commas/full stops),
    weighted by letters, so subtitles track the voice instead of drifting through silences."""
    hop = int(sr * 0.01); n = max(1, len(a) // hop)
    rms = np.array([np.sqrt(np.mean(a[k * hop:(k + 1) * hop] ** 2) + 1e-12) for k in range(n)])
    voiced = rms > max(0.012, 0.08 * np.percentile(rms, 95))
    voiced = np.convolve(voiced.astype(float), np.ones(5), "same") > 0  # bridge tiny gaps inside words
    vt = np.cumsum(voiced) * 0.01; total_v = vt[-1] if vt[-1] > 0 else n * 0.01
    wts = np.array([len(re.sub(r"\W", "", w)) + 1.5 + (2.0 if re.search(r"[,.!?;:]$", w) else 0) for w in words], float)
    cum = np.concatenate([[0], np.cumsum(wts)]) / wts.sum() * total_v
    def to_time(v):
        k = int(np.searchsorted(vt, v, side="left")); return min(k, n - 1) * 0.01
    return [(to_time(cum[i]) if i else to_time(1e-6), max(to_time(cum[i + 1]), to_time(cum[i]) + 0.08)) for i in range(len(words))]

def title_html(t, hl):
    t = html.escape(t)
    for w in hl or []:
        t = re.sub(re.escape(html.escape(w)), lambda m: f"<b>{m.group(0)}</b>", t, count=1, flags=re.I)
    return t

def render(script, out_dir):
    vid = script["id"]; voice = script.get("voice", "bf_isabella"); speed = script.get("speed", 1.15)
    gap, sr = 0.22, 24000
    lead = 0.08
    audio = [np.zeros(int(lead * sr), np.float32)]; t = lead; scenes = []
    items = list(script["scenes"])
    cta = script.get("cta", "Follow for a daily health tip!")
    if cta: items.append({"text": cta, "icon": script.get("ctaIcon", "heart"), "mood": "excited", "gesture": "wave", "action": "celebrate", "isCta": True})
    for i, sc in enumerate(items):
        a, sr = voice_clip(script, i, sc, voice, speed); d = len(a) / sr
        sc = {**sc, "start": t, "end": t + d}
        sc.setdefault("mood", "happy"); sc.setdefault("gesture", GEST[i % len(GEST)])
        words = sc["text"].split()
        sc["words"] = [[html.escape(w), t + a0, t + a1] for w, (a0, a1) in zip(words, align_words(words, a, sr))]
        on = False  # *multi word emphasis*
        for wd in sc["words"]:
            st = wd[0].startswith("*"); en = wd[0].rstrip(".,!?;:").endswith("*")
            if st: on = True
            if on: wd[0] = '<i style="font-style:normal;color:var(--hi)">' + wd[0].replace("*", "") + "</i>"
            if en: on = False
        sc["chunks"] = [sc["words"][k:k + 3] for k in range(0, len(words), 3)]
        scenes.append(sc)
        tail = 0.7 if i == len(items) - 1 else gap
        audio += [a, np.zeros(int(tail * sr), np.float32)]; t += d + tail
    if scenes: scenes[-1]["final"] = True
    voice_wav = np.concatenate(audio); total = len(voice_wav) / sr
    # ---- sound design: impact at frame 0, whoosh per scene, ding on labels, pop on each caption chunk, ducked music bed
    fx = np.zeros_like(voice_wav, dtype=np.float64)
    def put(sig, at, g=1.0):
        i = int(at * sr); e = min(len(fx), i + len(sig))
        if i < len(fx): fx[i:e] += g * sig[:e - i]
    put(sfx.impact(), 0.0)
    for k, sc in enumerate(scenes):
        if k: put(sfx.whoosh(), sc["start"] - 0.2)
        if sc.get("label"): put(sfx.ding(), sc["start"] + 0.15)
        for ch in sc["chunks"][1:]: put(sfx.pop(), ch[0][1], 0.35)
    mus = sfx.music(total)[:len(fx)]; mus = np.pad(mus, (0, len(fx) - len(mus)))
    venv = np.convolve(np.abs(voice_wav), np.ones(2400) / 2400, "same"); venv = np.clip(venv / (venv.max() + 1e-9) * 3, 0, 1)
    mus *= (0.22 - 0.12 * venv)
    wav = voice_wav + fx + mus
    wav = (wav / (np.abs(wav).max() + 1e-9) * 0.93).astype(np.float32)
    os.makedirs(out_dir, exist_ok=True)
    wavp = os.path.join(out_dir, f"{vid}.wav"); sf.write(wavp, wav, sr)
    hop = sr // FPS; nf = int(math.ceil(total * FPS))
    pad = np.pad(voice_wav, (0, hop))  # nf can round up one frame past the audio; an empty slice would make every value NaN
    env = np.array([np.sqrt(np.mean(pad[k * hop:(k + 1) * hop] ** 2) + 1e-9) for k in range(nf)])
    env = np.clip(env / (np.percentile(env, 95) + 1e-6), 0, 1)
    env = np.convolve(env, [0.25, 0.5, 0.25], "same")
    pal = {**PALETTES[script.get("palette", 0) % len(PALETTES)], **BODY}
    stick = script.get("style") == "stick"
    if stick: pal = dict(acc="#17924f", hi="#ffd84a")
    body = script.get("style") in ("body", "money")  # both use the 3D stage; "money" = wealth set
    if body: pal = dict(hi="#ffd84a")
    tl = dict(stage="stage_body.html" if body else "stage_stick.html" if stick else "stage.html", series=script.get("series"), set=script.get("set", "money" if script.get("style") == "money" else "skin"), timeline=script.get("timeline"), fps=FPS, total=total, palette=pal, titleHtml=title_html(script["title"], script.get("titleHighlight")),
              tease=script.get("tease"), scenes=scenes, env=[round(float(x), 3) for x in env])
    tlp = os.path.join(out_dir, f"{vid}.timeline.json"); json.dump(tl, open(tlp, "w"))
    mp4 = os.path.join(out_dir, f"{vid}.mp4")
    sf.write(os.path.join(out_dir, f"{vid}.voice.wav"), voice_wav, sr)  # voice-only track for the subtitle-sync check
    if TIMELINE_ONLY: return {"id": vid, "timeline": tlp}
    subprocess.run(["node", os.path.join(HERE, "frames.js"), tlp, wavp, mp4], check=True)
    os.remove(wavp)  # timeline kept for QA (skill 3)
    return {"id": vid, "title": script["title"], "caption": script.get("caption", ""), "duration": round(total, 1), "file": os.path.basename(mp4)}

if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    res = []
    for s in json.load(open(src))["videos"]:
        if only and s["id"] != only: continue
        print("rendering", s["id"], flush=True); res.append(render(s, out))
    json.dump(res, open(os.path.join(out, "manifest.json"), "w"), indent=2); print("done", len(res))
