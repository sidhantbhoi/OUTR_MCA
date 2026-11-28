#!/usr/bin/env python3
"""Replace the placeholder domain with your real one in every page, sitemap.xml and robots.txt.
Usage (from the project root):   python tools/set_domain.py https://mca-outr.pages.dev
No Python? In VS Code press Ctrl+Shift+H, search  https://your-domain.com  , replace with your URL,
and click "Replace All" (make sure no trailing slash)."""
import sys, glob
if len(sys.argv) != 2 or not sys.argv[1].startswith("https://"):
    sys.exit("Give your full https address, e.g.  python tools/set_domain.py https://mca-outr.pages.dev")
new = sys.argv[1].rstrip("/"); old = "https://your-domain.com"; n = 0
for f in glob.glob("*.html") + ["sitemap.xml", "robots.txt"]:
    s = open(f, encoding="utf-8").read()
    if old in s:
        open(f, "w", encoding="utf-8").write(s.replace(old, new)); n += 1; print("updated", f)
print(f"\nDone: {n} files now use {new}")
