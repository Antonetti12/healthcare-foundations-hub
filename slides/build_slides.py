#!/usr/bin/env python3
"""Regenerate slides/index.html for the Healthcare Foundations hub from slides/decks.json.
Usage: python3 slides/build_slides.py
Add future decks by editing decks.json (see its _comment) and rerunning this script."""
import json, os, html
HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
D = json.load(open(os.path.join(HERE, 'decks.json'), encoding='utf-8'))
decks = {d['ch']: d for d in D['decks']}
missing = [d['ch'] for d in D['decks'] if not all(os.path.exists(os.path.join(SITE, 'files', 'slides', f"chapter-{d['ch']:02d}.{e}")) for e in ('pptx', 'pdf'))]
if missing: raise SystemExit(f'missing pptx/pdf for chapters {missing}')

def join(nums):
    s = [str(n) for n in nums]
    return s[0] if len(s) == 1 else ', '.join(s[:-1]) + ' and ' + s[-1]

cards = []
placed = set()
for w in D['weeks']:
    chs = [c for c in w['chapters'] if c in decks]
    if not chs: continue
    placed.update(chs)
    items = []
    for c in chs:
        d = decks[c]; slug = f'chapter-{c:02d}'
        items.append(f'''<article class="media-card">
  <span class="ch-badge">Chapter {c}</span>
  <h2>Chapter {c}: {html.escape(d['title'])}</h2>
  <p>{d['slides']} slides · View the lecture as a PDF in your browser, or download the PowerPoint file.</p>
  <div class="card-actions">
    <a class="btn" href="../files/slides/{slug}.pdf" target="_blank" rel="noopener">View PDF</a>
    <a class="btn secondary" href="../files/slides/{slug}.pptx" download>Download PPTX</a>
  </div>
</article>''')
    search = f"week {w['week']} " + ' '.join(f"chapter {c} ch {c} {decks[c]['title'].lower()}" for c in chs) + ' powerpoint slides pptx pdf'
    cards.append(f'''<article class="week-card" data-search="{html.escape(search)}">
  <div class="week-top">
    <div class="week-badge"><small>Week</small><strong>{w['week']}</strong></div>
    <div><h2>Week {w['week']}</h2><p>{'Chapters' if len(chs) > 1 else 'Chapter'} {join(chs)}</p></div>
  </div>
  <div class="card-grid">{''.join(items)}</div>
</article>''')
left = sorted(set(decks) - placed)
if left: raise SystemExit(f'chapters not assigned to a week: {left}')
n = len(decks)
page = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow, noarchive">
  <title>PowerPoints · Healthcare Foundations Study Hub</title>
  <meta name="description" content="Healthcare Foundations study hub: chapter review guides and downloads.">
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../css/styles.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="../index.html">
        <span class="brand-mark">HF</span>
        <span class="brand-text">
          <strong data-site-title>Healthcare Foundations Study Hub</strong>
          <span class="byline" data-owner hidden></span>
        </span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="nav" id="site-nav">
        <a href="../index.html" data-nav="home">Home</a>
        <a href="../review-guides/index.html" data-nav="guides">Review Guides</a>
        <a href="index.html" data-nav="slides" aria-current="page">PowerPoints</a>
        <a href="../practice-tests/index.html" data-nav="practice">Practice Tests</a>
        <a href="../nanda/index.html" data-nav="nanda">NANDA/NOC/NIC</a>
        <a href="../downloads/index.html" data-nav="downloads">Downloads</a>
      </nav>
    </div>
  </header>

  <main id="main" class="wrap">
    <div class="page-head">
      <h1>PowerPoints</h1>
      <p>{n} chapter lecture decks, grouped by week from the NUS210 Day Calendar (Fall Term 2026). Open a PDF in your browser or download the .pptx file.</p>
    </div>
    <div class="week-list">
{chr(10).join(cards)}
    </div>
  </main>

  <footer class="site-footer">
    <div class="footer-inner">
      <div><strong data-site-title>Healthcare Foundations Study Hub</strong> · self-hosted study materials · <span data-year></span></div>
      <div><a href="../image-credits/index.html">Image credits</a> · <span data-owner hidden></span></div>
    </div>
  </footer>
  <script src="../js/config.js"></script>
  <script src="../js/common.js"></script>
</body></html>
'''
open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8').write(page)
print('wrote slides/index.html with', n, 'decks in', len(cards), 'weeks')
