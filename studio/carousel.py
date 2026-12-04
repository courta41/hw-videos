#!/usr/bin/env python3
"""Render an H&W photo carousel (TikTok photo post) from a JSON spec.

Usage: python3 studio/carousel.py SPEC.json OUT_DIR

Spec:
{
  "theme": "wealth" | "health",
  "footer": "Sources: ... · not financial advice",
  "slides": [
    {"type": "cover", "kicker": "THEN vs NOW", "title": "2000s prices vs *today*", "tease": "#5 hurts 👀"},
    {"type": "compare", "n": 1, "item": "Freddo", "emoji": "🐸",
     "then": "10p", "then_label": "2005", "now": "30–35p", "now_label": "2026",
     "badge": "3×", "note": "..."},
    {"type": "end", "title": "...", "body": "...", "cta": "Which one shocked you? 👇", "follow": "Follow for daily money tips!"}
  ]
}
Writes 01.png, 02.png ... at 1080x1920.
"""
import html, json, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ACC = {"wealth": "#ffb800", "health": "#ff7a59"}
CSS = """
*{box-sizing:border-box}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
body{font-family:"Inter","Inter Display",sans-serif;color:#1d1d1f;
 background:#fbf8f1;background-image:linear-gradient(#e9e3d6 2px,transparent 2px),linear-gradient(90deg,#e9e3d6 2px,transparent 2px);background-size:60px 60px}
.band{position:absolute;top:0;left:0;right:0;height:330px;background:var(--acc);border-bottom:8px solid #1d1d1f;
 display:flex;align-items:center;justify-content:center;padding:0 60px;text-align:center}
.band h1{margin:0;font-weight:900;font-size:96px;line-height:1.02;letter-spacing:-3px;text-transform:uppercase}
.brand{position:absolute;top:378px;left:60px;font-weight:900;font-size:40px;background:#1d1d1f;color:#fff;padding:10px 24px;border-radius:14px}
.count{position:absolute;top:378px;right:60px;font-weight:900;font-size:40px;background:#fff;border:5px solid #1d1d1f;padding:6px 24px;border-radius:999px;box-shadow:5px 5px 0 #1d1d1f}
em{font-style:normal;color:#e0362c}
.card{position:absolute;left:80px;right:150px;background:#fff;border:8px solid #1d1d1f;border-radius:36px;box-shadow:14px 14px 0 #1d1d1f;text-align:center}
.lbl{font-weight:900;font-size:44px;letter-spacing:4px;text-transform:uppercase;color:#6b6b73}
.price{font-weight:900;letter-spacing:-6px;line-height:1}
.arrow{position:absolute;left:0;right:0;text-align:center;font-size:110px;font-weight:900}
.badge{position:absolute;left:60px;font-weight:900;font-size:64px;background:#e0362c;color:#fff;border:7px solid #1d1d1f;border-radius:999px;padding:8px 34px;box-shadow:8px 8px 0 #1d1d1f;transform:rotate(6deg)}
.note{position:absolute;left:90px;right:160px;text-align:center;font-weight:700;font-size:38px;line-height:1.3;color:#3a3a40}
.foot{position:absolute;bottom:60px;left:60px;right:60px;text-align:center;font-weight:700;font-size:28px;line-height:1.35;color:rgba(30,30,45,.55)}
.swipe{position:absolute;bottom:170px;left:0;right:0;text-align:center;font-weight:900;font-size:52px}
.pill{display:inline-block;font-weight:900;font-size:52px;background:#fff;border:6px solid #1d1d1f;border-radius:999px;padding:14px 40px;box-shadow:7px 7px 0 #1d1d1f}
"""

def rich(s):
    s = html.escape(s)
    return re.sub(r"\*(.+?)\*", r"<em>\1</em>", s)

def page(inner, acc):
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body style="--acc:{acc}">{inner}</body></html>'

def cover(s, i, total, spec):
    return f"""
<div class="band"><h1>{rich(s.get('kicker','THEN vs NOW'))}</h1></div>
<div class="brand">H&amp;W</div>
<div class="card" style="top:560px;padding:70px 50px">
  <div style="font-weight:900;font-size:120px;line-height:1.02;letter-spacing:-4px">{rich(s['title'])}</div>
  <div style="margin-top:50px;font-weight:800;font-size:46px;color:#3a3a40">{rich(s.get('sub',''))}</div>
</div>
<div style="position:absolute;top:1250px;left:0;right:70px;text-align:center"><span class="pill">{rich(s.get('tease',''))}</span></div>
<div class="swipe">Swipe →</div>
<div class="foot">{rich(spec.get('footer',''))}</div>"""

def compare(s, i, total, spec):
    then_size = 190 if len(s['then']) <= 5 else 150
    now_size = 210 if len(s['now']) <= 5 else 160
    return f"""
<div class="band"><h1>{s.get('emoji','')} {rich(s['item'])}</h1></div>
<div class="brand">H&amp;W</div><div class="count">{s.get('n', i)} / {total-2}</div>
<div class="card" style="top:470px;height:340px;padding-top:40px;background:#f1efe9">
  <div class="lbl">{rich(s.get('then_label','THEN'))}</div>
  <div class="price" style="font-size:{then_size}px;color:#6b6b73;margin-top:10px">{rich(s['then'])}</div>
</div>
<div class="arrow" style="top:820px">⬇</div>
<div class="card" style="top:950px;height:380px;padding-left:120px;padding-top:40px">
  <div class="lbl" style="color:#1d1d1f">{rich(s.get('now_label','NOW'))}</div>
  <div class="price" style="font-size:{now_size}px;margin-top:10px"><em>{rich(s['now'])}</em></div>
</div>
{f'<div class="badge" style="top:900px">{rich(s["badge"])}</div>' if s.get('badge') else ''}
<div class="note" style="top:1390px">{rich(s.get('note',''))}</div>
<div class="foot">{rich(spec.get('footer',''))}</div>"""

def end(s, i, total, spec):
    return f"""
<div class="band"><h1>{rich(s['title'])}</h1></div>
<div class="brand">H&amp;W</div>
<div class="card" style="top:520px;padding:60px 56px;text-align:left">
  <div style="font-weight:800;font-size:54px;line-height:1.3">{rich(s.get('body',''))}</div>
</div>
<div style="position:absolute;top:1200px;left:0;right:70px;text-align:center"><span class="pill">{rich(s.get('cta',''))}</span></div>
<div class="swipe" style="bottom:200px">{rich(s.get('follow',''))}</div>
<div class="foot">{rich(spec.get('footer',''))}</div>"""

KINDS = {"cover": cover, "compare": compare, "end": end}

def main(spec_path, out_dir):
    spec = json.loads(Path(spec_path).read_text(encoding="utf-8"))
    acc = ACC.get(spec.get("theme", "wealth"), "#ffb800")
    out = Path(out_dir); out.mkdir(parents=True, exist_ok=True)
    slides = spec["slides"]
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1080, "height": 1920})
        for i, s in enumerate(slides, 1):
            pg.set_content(page(KINDS[s["type"]](s, i, len(slides), spec), acc))
            pg.wait_for_timeout(150)
            pg.screenshot(path=str(out / f"{i:02d}.png"))
        b.close()
    print(f"rendered {len(slides)} slides to {out}")

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
