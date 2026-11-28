#!/usr/bin/env python3
"""Régénère demos/calendar.html à partir de la source calendar/canvas-gpu-calendar.html.

demos/calendar.html = squelette HTML (doctype, viewport, marge de 34 px) + corps du calendrier + barre « ← Menu ».
La source du calendrier est un fragment (sans doctype) qui commence par <title>Calendrier continu</title>.
Usage : python3 tools/rewrap_calendar.py   (depuis la racine du dépôt)
"""
from pathlib import Path

root = Path(__file__).resolve().parent.parent
demo = root / "demos" / "calendar.html"
src = root / "calendar" / "canvas-gpu-calendar.html"

s = demo.read_text(encoding="utf-8")
body = src.read_text(encoding="utf-8")
i, j = s.find("<title>Calendrier continu</title>"), s.find('<nav id="hubBar"')
assert i > 0 and j > i, "repères introuvables dans demos/calendar.html"
assert body.startswith("<title>Calendrier continu</title>"), "la source doit commencer par <title>Calendrier continu</title>"
demo.write_text(s[:i] + body + s[j:], encoding="utf-8")
print(f"demos/calendar.html régénéré ({len(body.encode()) // 1024} Ko de calendrier)")
