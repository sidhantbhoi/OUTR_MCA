#!/usr/bin/env python3
"""Site audit: SEO basics, accessibility basics, broken local links, duplicate ids.
Run from the project root:  python tools/audit.py
(Python is only needed for this optional check; the website itself does not need it.)"""
import re, sys, glob, os
from html.parser import HTMLParser

class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.t=""; s.in_title=False; s.meta={}; s.links=[]; s.h={}; s.imgs=[]; s.ids=[]; s.canon=None; s.lang=None; s.ld=0; s.assets=[]
    def handle_starttag(s, tag, a):
        a=dict(a)
        if tag=="html": s.lang=a.get("lang")
        if tag=="title": s.in_title=True
        if tag=="meta":
            k=a.get("name") or a.get("property")
            if k: s.meta[k]=a.get("content","")
        if tag=="link" and a.get("rel")=="canonical": s.canon=a.get("href")
        if tag=="link" and a.get("href") and not a["href"].startswith("http"): s.assets.append(a["href"])
        if tag=="script" and a.get("src") and not a["src"].startswith("http"): s.assets.append(a["src"])
        if tag=="script" and a.get("type")=="application/ld+json": s.ld+=1
        if tag=="a" and a.get("href"): s.links.append(a["href"])
        if re.fullmatch(r"h[1-6]",tag): s.h[tag]=s.h.get(tag,0)+1
        if tag=="img": s.imgs.append(a)
        if "id" in a: s.ids.append(a["id"])
    def handle_endtag(s, tag):
        if tag=="title": s.in_title=False
    def handle_data(s, d):
        if s.in_title: s.t+=d

root=os.getcwd(); problems=0; pages=sorted(glob.glob("*.html"))
for f in pages:
    p=P(); p.feed(open(f,encoding="utf-8").read()); issues=[]
    noindex="noindex" in p.meta.get("robots","")
    if not p.lang: issues.append("missing <html lang>")
    if not (15<=len(p.t.strip())<=70): issues.append(f"title length {len(p.t.strip())} (aim 15-70)")
    d=p.meta.get("description","")
    if not (50<=len(d)<=170): issues.append(f"meta description length {len(d)} (aim 50-170)")
    if p.h.get("h1",0)!=1: issues.append(f"{p.h.get('h1',0)} <h1> tags (need exactly 1)")
    if not noindex:
        if not p.canon: issues.append("no canonical link")
        for k in ("og:title","og:description","og:image","og:url"):
            if k not in p.meta: issues.append("missing "+k)
    for im in p.imgs:
        if "alt" not in im: issues.append("img without alt: "+im.get("src","?"))
    dup={i for i in p.ids if p.ids.count(i)>1}
    if dup: issues.append("duplicate ids: "+", ".join(sorted(dup)))
    for l in p.links+p.assets:
        if re.match(r"(https?:|mailto:|tel:|#|javascript:)",l): continue
        tgt=l.split("#")[0].split("?")[0]
        if tgt and not os.path.exists(tgt): issues.append("broken local link: "+l)
    print(("OK   " if not issues else "FIX  ")+f"{f:24s}"+("" if not issues else ""))
    for i in issues: print("       - "+i); problems+=1
for need in ("sitemap.xml","robots.txt","favicon.svg","404.html"):
    if not os.path.exists(need): print("MISSING FILE:",need); problems+=1
print("\nTotal issues:",problems); sys.exit(1 if problems else 0)
