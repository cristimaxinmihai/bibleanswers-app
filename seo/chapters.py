#!/usr/bin/env python3
"""BibleAnswers chapter pages: /<book>-<chapter>/ with full KJV text, a hand-written summary,
themes, key verses and questions that open the BibleAnswers chat pre-filled.
Only books that have hand-written notes in seo/content_*.py are generated.
Run: python3 seo/chapters.py"""
import html, json, os, re, datetime, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
SITE = 'https://askbibleanswers.com'
e = html.escape

# Cross-promotion (same block on every chapter, verse and topic page). Bible Solitaire stays hidden
# until it appears in games.json with its App Store id; /assets/xpromo.js shows it then.
PROMO = '<aside class="xp" style="border-top:1px solid var(--line);margin-top:28px;padding-top:4px"><h2>Play with Scripture</h2><ul class="qs"><li><a href="https://apps.apple.com/us/app/bible-word-search-daily-verse/id6841104865?utm_source=askbibleanswers">🧩 Bible Word Search: Daily Verse<br><span style="font-weight:400;font-size:15px;color:var(--muted)">A new verse puzzle every day · free on iPhone</span></a></li><li data-xp="solitaire" hidden><a href="https://apps.apple.com/">🃏 Bible Solitaire: Verse Cards<br><span style="font-weight:400;font-size:15px;color:var(--muted)">A verse with every win · free on iPhone</span></a></li></ul></aside>\n'
FOOT = '<a href="https://amenbell.com/?utm_source=askbibleanswers&amp;utm_medium=seo_footer">AmenBell for churches</a>'
SCRIPT = '<script src="/assets/xpromo.js" defer></script>\n'

import sys
sys.path.insert(0, HERE)
from content_john import JOHN
from content_romans import ROMANS
from content_epistles1 import EPHESIANS, PHILIPPIANS, JAMES
from content_epistles2 import GALATIANS, COLOSSIANS, FIRST_JOHN, FIRST_PETER
from content_1cor import FIRST_COR
from content_mark import MARK
from content_matthew import MATTHEW
from content_luke import LUKE
from content_psalms1 import PSALMS
from content_genesis1 import GENESIS
from content_exodus import EXODUS
from content_joshjudg import JOSHUA, JUDGES
from content_1sam import FIRST_SAM
from content_2sam import SECOND_SAM
from content_job import JOB
from content_1kings import FIRST_KINGS
from content_2kings import SECOND_KINGS
from content_jeremiah2 import JEREMIAH
from content_minor1 import HOSEA, AMOS, OBADIAH, MICAH, NAHUM, ZEPHANIAH, HAGGAI
from content_minor2 import ZECHARIAH, SONG, EZRA, NEHEMIAH
from content_ezekiel import EZEKIEL
from content_leviticus import LEVITICUS
from content_deut import DEUTERONOMY
from content_numbers import NUMBERS
from content_chron import FIRST_CHRON, SECOND_CHRON
from content_isaiah1 import ISAIAH
from content_isaiah2 import ISAIAH2
ISAIAH.update(ISAIAH2)
from content_ot1 import DANIEL, ESTHER, LAMENTATIONS, JOEL, HABAKKUK, MALACHI
from content_genesis2 import GENESIS2
GENESIS.update(GENESIS2)
from content_psalms2 import PSALMS2
PSALMS.update(PSALMS2)
from content_psalms3 import PSALMS3
PSALMS.update(PSALMS3)
from content_psalms4 import PSALMS4
PSALMS.update(PSALMS4)
from content_psalms5 import PSALMS5
PSALMS.update(PSALMS5)
from content_wisdom import PROVERBS, ECCLESIASTES
from content_nt_rest import ACTS, SECOND_COR, REVELATION
from content_hebrews import HEBREWS, FIRST_TIM, SECOND_PETER
from content_short1 import FIRST_THESS, SECOND_THESS, SECOND_TIM, TITUS, PHILEMON, SECOND_JOHN, THIRD_JOHN, JUDE, RUTH, JONAH
NOTES = {'John': JOHN, 'Romans': ROMANS, 'Ephesians': EPHESIANS, 'Philippians': PHILIPPIANS, 'James': JAMES, 'Galatians': GALATIANS, 'Colossians': COLOSSIANS, '1 John': FIRST_JOHN, '1 Peter': FIRST_PETER, '1 Corinthians': FIRST_COR, '1 Thessalonians': FIRST_THESS, '2 Thessalonians': SECOND_THESS, '2 Timothy': SECOND_TIM, 'Titus': TITUS, 'Philemon': PHILEMON, '2 John': SECOND_JOHN, '3 John': THIRD_JOHN, 'Jude': JUDE, 'Ruth': RUTH, 'Jonah': JONAH, 'Mark': MARK, 'Hebrews': HEBREWS, '1 Timothy': FIRST_TIM, '2 Peter': SECOND_PETER, 'Matthew': MATTHEW, 'Luke': LUKE, 'Acts': ACTS, '2 Corinthians': SECOND_COR, 'Revelation': REVELATION, 'Proverbs': PROVERBS, 'Ecclesiastes': ECCLESIASTES, 'Psalms': PSALMS, 'Genesis': GENESIS, 'Daniel': DANIEL, 'Esther': ESTHER, 'Lamentations': LAMENTATIONS, 'Joel': JOEL, 'Habakkuk': HABAKKUK, 'Malachi': MALACHI, 'Exodus': EXODUS, 'Joshua': JOSHUA, 'Judges': JUDGES, '1 Samuel': FIRST_SAM, '2 Samuel': SECOND_SAM, 'Job': JOB, 'Isaiah': ISAIAH, '1 Kings': FIRST_KINGS, '2 Kings': SECOND_KINGS, 'Jeremiah': JEREMIAH, 'Hosea': HOSEA, 'Amos': AMOS, 'Obadiah': OBADIAH, 'Micah': MICAH, 'Nahum': NAHUM, 'Zephaniah': ZEPHANIAH, 'Haggai': HAGGAI, 'Zechariah': ZECHARIAH, 'Song of Solomon': SONG, 'Ezra': EZRA, 'Nehemiah': NEHEMIAH, 'Ezekiel': EZEKIEL, 'Leviticus': LEVITICUS, 'Deuteronomy': DEUTERONOMY, 'Numbers': NUMBERS, '1 Chronicles': FIRST_CHRON, '2 Chronicles': SECOND_CHRON}

VERSE_SET = set()

def slug(book):
    return re.sub(r'[^a-z0-9]+', '-', book.lower()).strip('-')

def cslug(book):
    return 'psalm' if book == 'Psalms' else slug(book)

def cname(book):
    return 'Psalm' if book == 'Psalms' else book

def ask(q, book, ch, pos):
    p = {'q': q, 'utm_source': 'seo', 'utm_medium': 'organic', 'utm_campaign': 'chapter', 'utm_content': f'{slug(book)}-{ch}-{pos}'}
    return '/?' + urllib.parse.urlencode(p, quote_via=urllib.parse.quote)

CSS = """:root{--blue:#0051ff;--ink:#1a1c22;--muted:#5c6270;--line:#e4e7ee;--wash:#f6f8fc}
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--ink);line-height:1.7;font-size:18px;background:#fff;padding-bottom:84px}
.wrap{max-width:720px;margin:0 auto;padding:0 20px}
header.site{border-bottom:1px solid var(--line);padding:16px 0;margin-bottom:32px}header.site .wrap{display:flex;justify-content:space-between;align-items:center;gap:10px}
header.site a.home{color:var(--blue);text-decoration:none;font-weight:600;font-size:16px}
h1{font-family:Lora,Georgia,serif;font-size:34px;line-height:1.25;margin:0 0 10px}h2{font-family:Lora,Georgia,serif;font-size:24px;margin:38px 0 12px}
.sub{color:var(--muted);margin:0 0 18px}.lede{font-size:19px}
.btn{display:inline-block;background:var(--blue);color:#fff;text-decoration:none;font-weight:700;padding:13px 20px;border-radius:12px}
.btn.sm{padding:8px 14px;font-size:15px}
.qs{list-style:none;padding:0;margin:0}.qs li{margin:0 0 10px}.qs a{display:block;background:var(--wash);border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:var(--ink);text-decoration:none;font-weight:600}
.qs a:after{content:" →";color:var(--blue)}
.keys blockquote{margin:0 0 14px;padding:12px 16px;border-left:4px solid var(--blue);background:var(--wash);border-radius:0 10px 10px 0}.keys cite{display:block;font-style:normal;color:var(--muted);font-size:15px;margin-top:4px}
.tags{display:flex;flex-wrap:wrap;gap:8px;padding:0;list-style:none}.tags li{border:1px solid var(--line);border-radius:20px;padding:4px 12px;font-size:15px}
.text p{margin:0 0 8px}.text sup{color:var(--blue);font-weight:700;font-size:12px;margin-right:4px}
.nav{display:flex;justify-content:space-between;gap:10px;margin:30px 0}.nav a{color:var(--blue);text-decoration:none;font-weight:600}
.cta{background:var(--wash);border:1px solid var(--line);border-radius:16px;padding:22px;margin:36px 0;text-align:center}
.note{color:var(--muted);font-size:15px}footer.site{border-top:1px solid var(--line);margin-top:40px;padding:20px 0;font-size:15px}footer.site a{color:var(--muted);margin-right:14px;display:inline-block;min-height:24px;line-height:24px}
.bar{position:fixed;left:0;right:0;bottom:0;background:var(--blue);color:#fff;text-align:center;font-weight:800;padding:15px;text-decoration:none;font-size:17px;box-shadow:0 -2px 12px rgba(0,0,0,.15)}
@media(min-width:900px){.bar{display:none}body{padding-bottom:0}}"""

STOP = set('the a an and of to in for is his he him that with as by on be are was it they their them who from this not but all have at what when will you your we our us or so which were has had into out than then there these those its can no one every after before about over upon'.split())
def words(note):
    t = ' '.join(note['themes']) * 2 + ' ' + note['sum'] + ' ' + note['title']
    return set(w for w in re.findall(r"[a-z]+", t.lower()) if len(w) > 3 and w not in STOP)

def related(book, n, k=4):
    me = words(NOTES[book][n]); out = []
    for b, notes in NOTES.items():
        for c, nt in notes.items():
            if (b, c) == (book, n) or (b == book and abs(c - n) <= 1):
                continue
            sc = len(me & words(nt)) + (0.5 if b != book else 0)
            out.append((sc, b, c, nt['title']))
    out.sort(key=lambda x: -x[0])
    same = [o for o in out if o[1] == book][:2]
    other = [o for o in out if o[1] != book][:k - len(same)]
    return same + other

def page(book, n, total, verses, note):
    s = cslug(book); bslug = slug(book); book_label = book; book = cname(book)
    url = f"{SITE}/{s}-{n}/"
    title = f"{book} {n}: {note['title']} – Summary, Meaning and KJV Text"
    desc = f"{book} chapter {n} explained: {note['sum'][:120].rsplit(' ',1)[0]}… Read the full KJV text, key verses and ask your own question."
    main_q = f"What does {book} {n} mean for my life?"
    keys = ''.join(f'<blockquote>{e(verses[k-1])}<cite>' + (f'<a href="/{s}-{n}-{k}/">{book} {n}:{k} (KJV) – meaning →</a>' if (book_label, n, k) in VERSE_SET else f'{book} {n}:{k} (KJV)') + '</cite></blockquote>' for k in note['keys'] if 0 < k <= len(verses))
    text = ''.join(f'<p id="v{i}"><sup>{i}</sup>{e(v)}</p>' for i, v in enumerate(verses, 1))
    qs = ''.join(f'<li><a href="{e(ask(q, book, n, i))}">{e(q)}</a></li>' for i, q in enumerate(note['qs'], 1))
    prev = f'<a href="/{s}-{n-1}/">← {book} {n-1}</a>' if (n - 1) in NOTES[book_label] else '<span></span>'
    nxt = f'<a href="/{s}-{n+1}/">{book} {n+1} →</a>' if (n + 1) in NOTES[book_label] else '<span></span>'
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": f"What is {book} {n} about?", "acceptedAnswer": {"@type": "Answer", "text": note['sum']}},
        {"@type": "Question", "name": f"What are the key verses in {book} {n}?", "acceptedAnswer": {"@type": "Answer", "text": ' '.join(f"{book} {n}:{k}: {verses[k-1]}" for k in [k for k in note['keys'] if 0 < k <= len(verses)][:3])}}]}
    art = {"@context": "https://schema.org", "@type": "Article", "headline": f"{book} {n}: {note['title']}", "url": url,
           "publisher": {"@type": "Organization", "name": "BibleAnswers", "url": SITE + "/"}, "about": f"{book} chapter {n}"}
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{url}">
<link rel="icon" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="BibleAnswers"><meta property="og:title" content="{e(book)} {n}: {e(note['title'])}">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/og-image.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/lora-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin><style>@font-face{{font-family:"Lora";font-style:normal;font-weight:500;font-display:optional;src:url(/assets/fonts/lora-latin-500-normal.woff2) format("woff2")}}@font-face{{font-family:"Lora";font-style:normal;font-weight:600;font-display:optional;src:url(/assets/fonts/lora-latin-600-normal.woff2) format("woff2")}}</style><style>{CSS}</style>
<script type="application/ld+json">{json.dumps(art)}</script><script type="application/ld+json">{json.dumps(faq)}</script></head><body>
<header class="site"><div class="wrap"><a class="home" href="/">← BibleAnswers</a><a class="btn sm" href="{e(ask(main_q, book, n, 'top'))}">Ask a question</a></div></header>
<main class="wrap">
<p class="sub"><a href="/bible/" style="color:inherit">Bible</a> › <a href="/{bslug}/" style="color:inherit">{e(book_label)}</a> › Chapter {n}</p>
<h1>{e(book)} {n}: {e(note['title'])}</h1>
<p class="lede">{e(note['sum'])}</p>
<p><a class="btn" href="{e(ask(main_q, book, n, 'hero'))}">Ask BibleAnswers about {e(book)} {n}</a></p>
<h2>Main themes</h2><ul class="tags">{''.join(f'<li>{e(t)}</li>' for t in note['themes'])}</ul>
<h2>Key verses in {e(book)} {n}</h2><div class="keys">{keys}</div>
<h2>Questions people ask about {e(book)} {n}</h2><ul class="qs">{qs}</ul>
<h2>{e(book)} chapter {n} (KJV)</h2><div class="text">{text}</div>
<div class="nav">{prev}{nxt}</div>
<h2>Related chapters</h2><ul class="qs">{''.join(f'<li><a href="/{cslug(b)}-{c}/">{e(cname(b))} {c}: {e(t)}</a></li>' for _, b, c, t in related(book_label, n))}</ul>
<div class="cta"><h2 style="margin-top:0">Have a question about {e(book)} {n}?</h2><p>Ask in your own words and get an answer grounded in Scripture.</p><a class="btn" href="{e(ask(main_q, book, n, 'bottom'))}">Ask BibleAnswers</a></div>
<p class="note">Scripture quoted from the King James Version, which is in the public domain. BibleAnswers does not speak for any single denomination. Read about our <a href="/editorial.html">editorial approach</a>.</p>
{PROMO}</main>
<a class="bar" href="{e(ask(main_q, book, n, 'bar'))}">Ask BibleAnswers about {e(book)} {n}</a>
<footer class="site"><div class="wrap"><a href="/">Home</a><a href="/bible/">Bible</a><a href="/editorial.html">Editorial</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a>{FOOT}</div></footer>
{SCRIPT}</body></html>
"""

def book_index(book, chapters, note_map):
    s = slug(book)
    items = ''.join(f'<li><a href="/{cslug(book)}-{n}/"><b>{e(cname(book))} {n}</b> – {e(note_map[n]["title"])}</a></li>' for n in sorted(note_map))
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>The Book of {e(book)}: Chapter Summaries and KJV Text | BibleAnswers</title><meta name="description" content="Every chapter of {e(book)} summarized in plain language, with key verses and the full King James Version text.">
<link rel="canonical" href="{SITE}/{s}/"><link rel="icon" href="/favicon.png"><style>{CSS}</style></head><body>
<header class="site"><div class="wrap"><a class="home" href="/">← BibleAnswers</a></div></header><main class="wrap"><h1>The Book of {e(book)}</h1>
<p class="lede">Chapter-by-chapter summaries, key verses and the full KJV text.</p><ul class="qs">{items}</ul></main></body></html>"""

def bible_index(books):
    items = ''.join(f'<li><a href="/{slug(b)}/">{e(b)}</a></li>' for b in books)
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Bible Chapter Summaries (KJV) | BibleAnswers</title><meta name="description" content="Plain-language summaries of Bible chapters with key verses and the full King James Version text.">
<link rel="canonical" href="{SITE}/bible/"><link rel="icon" href="/favicon.png"><style>{CSS}</style></head><body>
<header class="site"><div class="wrap"><a class="home" href="/">← BibleAnswers</a></div></header><main class="wrap"><h1>Bible chapter summaries</h1><ul class="qs">{items}</ul></main></body></html>"""

def main():
    data = json.load(open(os.path.join(HERE, 'kjv.json'), encoding='utf-8-sig'))
    names = [b.get('name') for b in data]
    today = datetime.date.today().isoformat()
    urls, done = [f"{SITE}/bible/"], []
    for b in data:
        book = b['name']
        if book not in NOTES:
            continue
        notes = NOTES[book]
        chs = b['chapters']
        for n, verses in enumerate(chs, 1):
            if n not in notes:
                continue
            verses = [re.sub(r'\{[^}]*\}', '', v).strip() for v in verses]
            d = os.path.join(ROOT, f"{cslug(book)}-{n}")
            os.makedirs(d, exist_ok=True)
            open(os.path.join(d, 'index.html'), 'w').write(page(book, n, len(chs), verses, notes[n]))
            urls.append(f"{SITE}/{cslug(book)}-{n}/")
        d = os.path.join(ROOT, slug(book)); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w').write(book_index(book, chs, notes))
        urls.append(f"{SITE}/{slug(book)}/")
        done.append(book)
    os.makedirs(os.path.join(ROOT, 'bible'), exist_ok=True)
    open(os.path.join(ROOT, 'bible', 'index.html'), 'w').write(bible_index(done))
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
        f"<url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n" for u in urls) + '</urlset>\n'
    open(os.path.join(ROOT, 'bible-sitemap.xml'), 'w').write(sm)
    rb = os.path.join(ROOT, 'robots.txt'); s = open(rb).read(); line = f"Sitemap: {SITE}/bible-sitemap.xml"
    if line not in s:
        open(rb, 'a').write(('' if s.endswith('\n') else '\n') + line + '\n')
    print(len(urls), 'urls', done)

if __name__ == '__main__':
    main()
