#!/usr/bin/env python3
"""Generate key-verse pages (/john-3-16/) for askbibleanswers.com.

Picks the 2 most important key verses from every chapter note, writes one page per
verse with context, related verses and chat buttons, then regenerates the chapter
pages so their key verses link to the new verse pages.
Run: python3 seo/verses.py
"""
import os, re, json, math, random, datetime, urllib.parse
from collections import defaultdict
import chapters as c

e, SITE, ROOT, CSS = c.e, c.SITE, c.ROOT, c.CSS
PER_CHAPTER = 3
TOPIC_MAP = defaultdict(list)
FAMOUS = '''Genesis 1:1 Genesis 1:27 Genesis 2:24 Genesis 12:2 Genesis 50:20 Exodus 14:14 Exodus 20:3 Exodus 33:14 Numbers 6:24 Deuteronomy 6:5 Deuteronomy 31:6 Deuteronomy 31:8
Joshua 1:8 Joshua 1:9 Joshua 24:15 Ruth 1:16 1Samuel 16:7 2Chronicles 7:14 Nehemiah 8:10 Esther 4:14 Job 19:25 Psalms 1:1 Psalms 19:14 Psalms 23:1 Psalms 23:4 Psalms 27:1
Psalms 34:8 Psalms 37:4 Psalms 46:1 Psalms 46:10 Psalms 51:10 Psalms 91:1 Psalms 103:12 Psalms 118:24 Psalms 119:105 Psalms 121:1 Psalms 139:14 Psalms 147:3 Proverbs 3:5 Proverbs 3:6
Proverbs 16:3 Proverbs 18:10 Proverbs 22:6 Proverbs 31:30 Ecclesiastes 3:1 Isaiah 7:14 Isaiah 9:6 Isaiah 26:3 Isaiah 40:31 Isaiah 41:10 Isaiah 43:2 Isaiah 53:5 Isaiah 55:8 Isaiah 55:9
Jeremiah 17:7 Jeremiah 29:11 Jeremiah 33:3 Lamentations 3:22 Lamentations 3:23 Ezekiel 36:26 Micah 6:8 Habakkuk 3:17 Zephaniah 3:17 Malachi 3:10 Matthew 5:14 Matthew 5:16 Matthew 6:33
Matthew 6:34 Matthew 7:7 Matthew 11:28 Matthew 22:37 Matthew 28:19 Matthew 28:20 Mark 10:27 Mark 11:24 Luke 1:37 Luke 6:31 John 1:1 John 1:14 John 3:16 John 3:30 John 8:32 John 10:10
John 11:25 John 13:34 John 14:1 John 14:6 John 14:27 John 15:5 John 15:13 John 16:33 Acts 1:8 Acts 2:38 Romans 3:23 Romans 5:8 Romans 6:23 Romans 8:1 Romans 8:28 Romans 8:38 Romans 10:9
Romans 12:2 Romans 15:13 1Corinthians 10:13 1Corinthians 13:4 1Corinthians 13:13 2Corinthians 5:17 2Corinthians 12:9 Galatians 2:20 Galatians 5:22 Ephesians 2:8 Ephesians 2:10 Ephesians 6:11
Philippians 1:6 Philippians 4:6 Philippians 4:7 Philippians 4:8 Philippians 4:13 Philippians 4:19 Colossians 3:23 1Thessalonians 5:16 1Thessalonians 5:18 2Timothy 1:7 2Timothy 3:16
Hebrews 4:12 Hebrews 11:1 Hebrews 11:6 Hebrews 12:1 Hebrews 13:5 Hebrews 13:8 James 1:2 James 1:5 James 4:7 1Peter 5:7 1John 1:9 1John 4:8 1John 4:19 Revelation 3:20 Revelation 21:4'''
FAMOUS = {(re.sub(r'^(\d)', r'\1 ', b), int(ch), int(v)) for b, ch, v in re.findall(r'(\d?[A-Z][a-z]+) (\d+):(\d+)', FAMOUS)}
STOP = c.STOP | set('shall unto thee thou thy thine hath said also even saith them which shalt doth unto would should there whom more upon came come went made make into ye yea neither nor because therefore '
                    'things thing every many great like know hast have been were said behold'.split())

def vwords(t):
    return set(w for w in re.findall(r"[a-z]+", t.lower()) if len(w) > 3 and w not in STOP)

def clean(v):
    return re.sub(r'\{[^}]*\}', '', v).strip()

def ask(q, slug_, pos):
    p = {'q': q, 'utm_source': 'seo', 'utm_medium': 'organic', 'utm_campaign': 'verse', 'utm_content': f'{slug_}-{pos}'}
    return '/?' + urllib.parse.urlencode(p, quote_via=urllib.parse.quote)

def pick(note, verses, book, ch):
    quoted = ' '.join(re.findall(r"'([^']{12,})'", note['sum'])).lower()
    qw = vwords(quoted); sw = vwords(note['sum'] + ' ' + ' '.join(note['qs']))
    ks = []
    for i, k in enumerate(dict.fromkeys(note['keys'])):
        if not (0 < k <= len(verses)):
            continue
        vw = vwords(verses[k - 1])
        score = 3 * len(vw & qw) + len(vw & sw) - 0.1 * i
        if (book, ch, k) in FAMOUS or f'{book} {ch}:{k}' in note['sum'] + ' '.join(note['qs']):
            score += 1000
        ks.append((score, k))
    ks.sort(key=lambda x: -x[0])
    n = max(PER_CHAPTER, sum(1 for sc, _ in ks if sc >= 900))
    extra = [k for k in range(1, len(verses) + 1) if (book, ch, k) in FAMOUS and k not in [x for _, x in ks]]
    return sorted([k for _, k in ks[:n]] + extra)

INTRO = [
    "{ref} sits in {book} {ch}, where {lead}",
    "To read {ref} well, start with its chapter. In {book} {ch}, {lead}",
    "{ref} belongs to a chapter titled “{title}.” Here is the setting: {lead}",
    "The words of {ref} come in the middle of a larger story. {Lead}",
]
Q1 = ["What does {ref} mean?", "What is the meaning of {ref}?", "Explain {ref} in simple words", "What is {ref} really saying?"]
Q2 = ["How can I apply {ref} to my life today?", "What does {ref} mean for me personally?", "How should {ref} change the way I live?", "How do I live out {ref} this week?"]
Q3 = ["What is the context of {ref}?", "Why was {ref} written?", "Who was {ref} first written to?", "What comes before and after {ref}?"]
WHY = [
    "This verse captures one of the chapter's main threads: {themes}.",
    "Readers often return to this verse because it speaks to {themes}.",
    "It is one of the key lines of {book} {ch}, touching on {themes}.",
    "Within the chapter, this verse stands out for what it says about {themes}.",
]

def lower1(s):
    return s[:1].lower() + s[1:] if s and not s[:2].isupper() else s

def verse_page(item, siblings, similar, prev, nxt):
    book, ch, k, verse, note, verses = item['book'], item['ch'], item['k'], item['text'], item['note'], item['verses']
    bk = c.cname(book); ref = f"{bk} {ch}:{k}"; sl = item['slug']; url = f"{SITE}/{sl}/"
    rnd = random.Random(sl)
    snippet = ' '.join(verse.split()[:9]).rstrip(',;:.') + ('…' if len(verse.split()) > 9 else '')
    title = f"{ref} Meaning – “{snippet}” (KJV)"
    desc = f"“{verse[:105].rsplit(' ', 1)[0]}…” What does {ref} mean? Read it in context, see related verses and ask your own question."
    lead = lower1(note['sum'])
    intro = rnd.choice(INTRO).format(ref=ref, book=bk, ch=ch, title=note['title'], lead=lead, Lead=note['sum'])
    def tl(t):
        w = t.split()[0].strip("'’")
        proper = w in ('God', "God's", 'Jesus', 'Christ', 'LORD', 'Lord', 'Holy', 'Spirit', 'Israel', 'Egypt', 'Babylon', 'Zion', 'Jerusalem') or re.search(r'[a-z,;] ' + re.escape(w) + r'\b', note['sum'] + ' ' + ' '.join(note['qs']))
        return t if proper or t[:2].isupper() else t[:1].lower() + t[1:]
    th = [tl(t) for t in note['themes']]
    themes = ', '.join(th[:-1]) + ' and ' + th[-1]
    why = rnd.choice(WHY).format(themes=themes, book=bk, ch=ch)
    lo, hi = max(1, k - 2), min(len(verses), k + 2)
    ctx = ''.join(f'<p{" class=\"hl\"" if i == k else ""}><sup>{i}</sup>{e(verses[i-1])}</p>' for i in range(lo, hi + 1))
    qs = [rnd.choice(Q1).format(ref=ref), rnd.choice(Q2).format(ref=ref), rnd.choice(Q3).format(ref=ref)]
    qs.insert(2, note['qs'][(k + ch) % len(note['qs'])])
    qhtml = ''.join(f'<li><a href="{e(ask(q, sl, i))}">{e(q)}</a></li>' for i, q in enumerate(qs, 1))
    main_q = qs[0]
    sib = ''.join(f'<li><a href="/{s["slug"]}/">{e(c.cname(s["book"]))} {s["ch"]}:{s["k"]} – {e(" ".join(s["text"].split()[:10]))}…</a></li>' for s in siblings)
    sim = ''.join(f'<blockquote>{e(s["text"])}<cite><a href="/{s["slug"]}/">{e(c.cname(s["book"]))} {s["ch"]}:{s["k"]} →</a></cite></blockquote>' for s in similar)
    pv = f'<a href="/{prev["slug"]}/">← {e(c.cname(prev["book"]))} {prev["ch"]}:{prev["k"]}</a>' if prev else '<span></span>'
    nx = f'<a href="/{nxt["slug"]}/">{e(c.cname(nxt["book"]))} {nxt["ch"]}:{nxt["k"]} →</a>' if nxt else '<span></span>'
    cs = f"/{c.cslug(book)}-{ch}/"
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": f"What does {ref} say?", "acceptedAnswer": {"@type": "Answer", "text": f"{ref} (KJV): {verse}"}},
        {"@type": "Question", "name": f"What is the context of {ref}?", "acceptedAnswer": {"@type": "Answer", "text": note['sum']}}]}
    art = {"@context": "https://schema.org", "@type": "Article", "headline": f"{ref} meaning and context", "url": url,
           "publisher": {"@type": "Organization", "name": "BibleAnswers", "url": SITE + "/"}, "about": ref}
    css = CSS + "\n.big{font-family:Lora,Georgia,serif;font-size:24px;line-height:1.5;margin:6px 0 22px;padding:18px 20px;border-left:5px solid var(--blue);background:var(--wash);border-radius:0 12px 12px 0}.text p.hl{background:#eef3ff;border-radius:8px;padding:4px 8px;font-weight:600}"
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{url}">
<link rel="icon" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="BibleAnswers"><meta property="og:title" content="{e(ref)}: “{e(snippet)}”">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/og-image.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/lora-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin><style>@font-face{{font-family:"Lora";font-style:normal;font-weight:500;font-display:optional;src:url(/assets/fonts/lora-latin-500-normal.woff2) format("woff2")}}@font-face{{font-family:"Lora";font-style:normal;font-weight:600;font-display:optional;src:url(/assets/fonts/lora-latin-600-normal.woff2) format("woff2")}}</style><style>{css}</style>
<script type="application/ld+json">{json.dumps(art)}</script><script type="application/ld+json">{json.dumps(faq)}</script></head><body>
<header class="site"><div class="wrap"><a class="home" href="/">← BibleAnswers</a><a class="btn sm" href="{e(ask(main_q, sl, 'top'))}">Ask a question</a></div></header>
<main class="wrap">
<p class="sub"><a href="/bible/" style="color:inherit">Bible</a> › <a href="/{c.slug(book)}/" style="color:inherit">{e(book)}</a> › <a href="{cs}" style="color:inherit">Chapter {ch}</a> › Verse {k}</p>
<h1>{e(ref)} – Meaning and Context</h1>
<div class="big">{e(verse)}<cite style="display:block;font-family:-apple-system,sans-serif;font-size:15px;color:var(--muted);margin-top:8px">{e(ref)} (KJV)</cite></div>
<p><a class="btn" href="{e(ask(main_q, sl, 'hero'))}">Ask BibleAnswers what {e(ref)} means</a></p>
<h2>Where this verse fits</h2><p class="lede">{e(intro)}</p><p>{e(why)}</p>
<h2>{e(ref)} in context</h2><div class="text">{ctx}</div><p><a href="{cs}#v{k}" style="color:var(--blue);font-weight:600">Read all of {e(bk)} {ch} →</a></p>
<h2>Questions about {e(ref)}</h2><ul class="qs">{qhtml}</ul>
<h2>Themes</h2><ul class="tags">{''.join(f'<li>{e(t)}</li>' for t in note['themes'])}</ul>
{(lambda tp: f'<h2>Topics with this verse</h2><ul class="qs">' + ''.join(f'<li><a href="/{s_}/">What does the Bible say about {e(n_)}?</a></li>' for s_, n_ in tp[:4]) + '</ul>' if tp else '')(TOPIC_MAP.get((book, ch, k), []))}
{f'<h2>Verses that say something similar</h2><div class="keys">{sim}</div>' if sim else ''}
{f'<h2>More from {e(bk)} {ch}</h2><ul class="qs">{sib}</ul>' if sib else ''}
<div class="nav">{pv}{nx}</div>
<div class="cta"><h2 style="margin-top:0">What does {e(ref)} mean for you?</h2><p>Ask in your own words and get an answer grounded in Scripture.</p><a class="btn" href="{e(ask(main_q, sl, 'bottom'))}">Ask BibleAnswers</a></div>
<p class="note">Scripture quoted from the King James Version, which is in the public domain. BibleAnswers does not speak for any single denomination. Read about our <a href="/editorial.html">editorial approach</a>.</p>
{c.PROMO}</main>
<a class="bar" href="{e(ask(main_q, sl, 'bar'))}">Ask what {e(ref)} means</a>
<footer class="site"><div class="wrap"><a href="/">Home</a><a href="/bible/">Bible</a><a href="/bible-verses/">Key verses</a><a href="/editorial.html">Editorial</a><a href="/privacy.html">Privacy</a>{c.FOOT}</div></footer>
{c.SCRIPT}</body></html>
"""

def hub(items):
    by = defaultdict(list)
    for it in items:
        by[it['book']].append(it)
    secs = ''.join(f'<h2 id="{c.slug(b)}">{e(b)}</h2><ul class="qs">' + ''.join(
        f'<li><a href="/{it["slug"]}/">{e(c.cname(b))} {it["ch"]}:{it["k"]}</a></li>' for it in lst) + '</ul>' for b, lst in by.items())
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Key Bible Verses Explained (KJV) | BibleAnswers</title><meta name="description" content="Key verses from every book of the Bible, each with its context, related verses and questions you can ask.">
<link rel="canonical" href="{SITE}/bible-verses/"><link rel="icon" href="/favicon.png"><style>{CSS}</style><style>main ul.qs{content-visibility:auto;contain-intrinsic-size:auto 420px}</style></head><body>
<header class="site"><div class="wrap"><a class="home" href="/">← BibleAnswers</a></div></header><main class="wrap"><h1>Key Bible verses explained</h1>
<p class="lede">{len(items)} key verses from all 66 books, each shown in context with related verses.</p>{secs}</main></body></html>"""

def main():
    data = json.load(open(os.path.join(c.HERE, 'kjv.json'), encoding='utf-8-sig'))
    items = []
    for b in data:
        book = b['name']; notes = c.NOTES.get(book, {})
        for ch, raw in enumerate(b['chapters'], 1):
            if ch not in notes:
                continue
            verses = [clean(v) for v in raw]
            for k in pick(notes[ch], verses, book, ch):
                items.append({'book': book, 'ch': ch, 'k': k, 'text': verses[k - 1], 'note': notes[ch], 'verses': verses,
                              'slug': f"{c.cslug(book)}-{ch}-{k}"})
    # IDF-weighted similarity through an inverted index
    ws = [vwords(it['text']) for it in items]
    df = defaultdict(int)
    for w in ws:
        for t in w:
            df[t] += 1
    N = len(items); idf = {t: math.log(N / d) for t, d in df.items()}
    inv = defaultdict(list)
    for i, w in enumerate(ws):
        for t in w:
            if df[t] < 200:
                inv[t].append(i)
    by_ch = defaultdict(list)
    for i, it in enumerate(items):
        by_ch[(it['book'], it['ch'])].append(i)
    c.VERSE_SET.update((it['book'], it['ch'], it['k']) for it in items)
    today = datetime.date.today().isoformat(); urls = [f"{SITE}/bible-verses/"]
    for i, it in enumerate(items):
        sc = defaultdict(float)
        for t in ws[i]:
            for j in inv.get(t, ()):
                if j != i and (items[j]['book'], items[j]['ch']) != (it['book'], it['ch']):
                    sc[j] += idf[t]
        sim = [items[j] for j, _ in sorted(sc.items(), key=lambda x: -x[1])[:3] if _ > 4]
        sib = [items[j] for j in by_ch[(it['book'], it['ch'])] if j != i]
        prev = items[i - 1] if i > 0 else None; nxt = items[i + 1] if i + 1 < N else None
        d = os.path.join(ROOT, it['slug']); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w').write(verse_page(it, sib, sim, prev, nxt))
        urls.append(f"{SITE}/{it['slug']}/")
    os.makedirs(os.path.join(ROOT, 'bible-verses'), exist_ok=True)
    open(os.path.join(ROOT, 'bible-verses', 'index.html'), 'w').write(hub(items))
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
        f"<url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n" for u in urls) + '</urlset>\n'
    open(os.path.join(ROOT, 'verses-sitemap.xml'), 'w').write(sm)
    rb = os.path.join(ROOT, 'robots.txt'); s = open(rb).read(); line = f"Sitemap: {SITE}/verses-sitemap.xml"
    if line not in s:
        open(rb, 'a').write(('' if s.endswith('\n') else '\n') + line + '\n')
    print(len(urls), 'verse urls')
    c.main()

if __name__ == '__main__':
    main()
