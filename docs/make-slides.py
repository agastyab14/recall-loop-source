"""Builds the Lecture 7 PDF from the same text the prototype cites.
Needs: pip install playwright, then playwright install chromium. Run from the project folder: python3 docs/make-slides.py"""
import json, subprocess, pathlib, html
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
src = json.loads(subprocess.check_output(["node", "-e", "const c=require('./public/content.js');console.log(JSON.stringify(c.sources.find(s=>s.id===c.lecture7Id)))"], cwd=root))
def fig(kind):
    r, p = 7, []
    def rnd():
        nonlocal r
        r = (r * 16807) % 2147483647
        return r / 2147483647 * 2 - 1
    for k in range(64):
        t = k / 63; x = 8 + t * 284; sp = 3 + 44 * t * t
        y = (64 if kind == "resid" else 102 - t * 62) + rnd() * sp * (1 if kind == "resid" else .62)
        p.append(f'<circle cx="{x:.1f}" cy="{max(3, min(125, y)):.1f}" r="2.4" fill="#16204a"/>')
    line = "M0 64H300" if kind == "resid" else "M8 102L292 40"
    return f'<svg viewBox="0 0 300 128"><path d="{line}" stroke="#1d3fbb" stroke-width="2"/>{"".join(p)}</svg>'
pages = "".join(f'<section class="{"t" if n == "1" else ""}"><h1>{html.escape(s["title"])}</h1><p>{html.escape(s["text"])}</p>{fig(s["figure"]) if s.get("figure") else ""}<footer><span>ECO103 Econometrics, Lecture 7. Written for the Recall Loop demo.</span><span>{n}</span></footer></section>' for n, s in src["slides"].items())
font = (root / "public/fonts/anek-latin.woff2").as_uri()
doc = f'''<meta charset="utf-8"><title>Lecture 7 Heteroskedasticity</title><style>@font-face{{font-family:A;src:url("{font}");font-weight:100 800;font-stretch:75% 125%}}@page{{size:13.333in 7.5in;margin:0}}*{{box-sizing:border-box;margin:0}}
body{{font:450 37px/1.42 A,"DejaVu Sans",sans-serif;color:#16204a}}section{{width:13.333in;height:7.5in;padding:.8in .9in .55in 1.25in;display:flex;flex-direction:column;page-break-after:always;border-left:0;position:relative;background:linear-gradient(90deg,transparent .85in,#e88f8c .85in,#e88f8c calc(.85in + 2px),transparent calc(.85in + 2px))}}
h1{{font-size:62px;line-height:1.08;font-weight:680;font-stretch:90%;margin-bottom:.32in}}p{{max-width:10.3in}}svg{{height:3in;margin-top:.25in;align-self:flex-start}}footer{{margin-top:auto;display:flex;justify-content:space-between;font-size:17px;color:#525c82}}.t{{background:#1d3fbb;color:#fff;justify-content:center}}.t h1{{font-size:92px}}.t footer{{position:absolute;left:1.25in;right:.9in;bottom:.55in;color:#ccd8ff}}</style>{pages}'''
tmp = root / "docs/_slides.html"; tmp.write_text(doc, encoding="utf-8")
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.goto(tmp.as_uri()); g.wait_for_timeout(500)
    g.pdf(path=str(root / "docs/Lecture 7 Heteroskedasticity.pdf"), prefer_css_page_size=True, print_background=True); b.close()
tmp.unlink()
