#!/usr/bin/env python3
"""Topic pages: /what-does-the-bible-say-about-<topic>/ for askbibleanswers.com.

Builds ~200 topic pages from topics_data1/2, links each verse to its verse page
(or chapter page), adds topic links onto verse pages, then regenerates verse and
chapter pages. Run: python3 seo/topics.py   (this runs everything)
"""
import os, re, json, random, datetime, urllib.parse
from collections import defaultdict
import chapters as c, verses as v
from topics_data1 import T1
from topics_data2 import T2

e, SITE, ROOT, CSS = c.e, c.SITE, c.ROOT, c.CSS
TOPICS = T1 + T2

def tslug(name):
    return 'what-does-the-bible-say-about-' + re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')

def ask(q, sl, pos):
    p = {'q': q, 'utm_source': 'seo', 'utm_medium': 'organic', 'utm_campaign': 'topic', 'utm_content': f'{sl[31:]}-{pos}'}
    return '/?' + urllib.parse.urlencode(p, quote_via=urllib.parse.quote)

def parse(refs, bible):
    out = []
    for r in refs.split(';'):
        m = re.match(r'^\s*(.+?) (\d+):(\d+)(?:-(\d+))?\s*$', r)
        if not m:
            raise ValueError(r)
        book, ch, a, b = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4) or m.group(3))
        chs = bible[book]['chapters']
        if ch > len(chs) or b > len(chs[ch - 1]) or a > b:
            raise ValueError(f'out of range: {r}')
        out.append((book, ch, a, b, [v.clean(x) for x in chs[ch - 1][a - 1:b]]))
    return out

Q = [["What does the Bible say about {t}?", "What does God say about {t}?", "Is there a Bible verse about {t}?"],
     ["How can I apply what the Bible says about {t} to my life?", "How do I handle {t} as a Christian?", "What would Jesus say about {t}?"],
     ["Can you pray with me about {t}?", "Give me a short prayer about {t}", "Which Bible story speaks to {t}?"]]
LEAD = ["Here are {n} key passages, quoted from the King James Version, with links to read each one in context.",
        "Below are {n} passages that speak to this, each linked to its full chapter.",
        "These {n} passages are a good place to start, and you can ask your own question at any point.",
        "Read these {n} passages slowly; each one opens into its chapter and related verses."]

KEEP = {'God', "God's", 'Jesus', 'Christ', 'Israel', 'Jerusalem', 'Satan', 'Christmas', 'Easter', 'Thanksgiving', 'Communion',
        'Holy', 'Spirit', 'Bible', 'Trinity', 'Ten', 'Commandments', 'Golden', 'Rule', 'Second', 'Coming', 'Resurrection', 'Cross', 'Law', 'Church'}
def lowt(n):
    w = n.split()
    out = [x if x in KEEP else x.lower() for x in w]
    if w[0] == 'The':
        out = ['the'] + w[1:]
    return ' '.join(out)

def page(t, related):
    name, intro, items, sl = t['name'], t['intro'], t['items'], t['slug']
    rnd = random.Random(sl); tl = lowt(name)
    url = f"{SITE}/{sl}/"; n = len(items)
    title = f"What Does the Bible Say About {name}? {n} Key Verses (KJV)"
    desc = (intro[:120].rsplit(' ', 1)[0] + '… ' + f"Read {n} Bible verses about {tl} and ask your own question.")
    qs = [rnd.choice(g).format(t=tl) for g in Q]
    main_q = qs[0]
    blocks = ''
    for book, ch, a, b, txt in items:
        bk = c.cname(book); ref = f"{bk} {ch}:{a}" + (f"-{b}" if b != a else '')
        href = f"/{c.cslug(book)}-{ch}-{a}/" if (book, ch, a) in c.VERSE_SET else f"/{c.cslug(book)}-{ch}/#v{a}"
        blocks += f'<blockquote>{e(" ".join(txt))}<cite><a href="{href}">{e(ref)} (KJV) →</a></cite></blockquote>'
    rel = ''.join(f'<li><a href="/{r["slug"]}/">What does the Bible say about {e(lowt(r["name"]))}?</a></li>' for r in related)
    qhtml = ''.join(f'<li><a href="{e(ask(q, sl, i))}">{e(q)}</a></li>' for i, q in enumerate(qs, 1))
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": f"What does the Bible say about {tl}?", "acceptedAnswer": {"@type": "Answer", "text": intro}},
        {"@type": "Question", "name": f"What are some Bible verses about {tl}?", "acceptedAnswer": {"@type": "Answer", "text": ' '.join(
            f"{c.cname(bk)} {ch}:{a}" + (f"-{b}" if b != a else '') + f": {' '.join(txt)}" for bk, ch, a, b, txt in items[:3])}}]}
    art = {"@context": "https://schema.org", "@type": "Article", "headline": f"What does the Bible say about {tl}?", "url": url,
           "publisher": {"@type": "Organization", "name": "BibleAnswers", "url": SITE + "/"}, "about": name}
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{url}">
<link rel="icon" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="BibleAnswers"><meta property="og:title" content="What does the Bible say about {e(tl)}?">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/og-image.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/lora-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin><style>@font-face{{font-family:"Lora";font-style:normal;font-weight:500;font-display:optional;src:url(/assets/fonts/lora-latin-500-normal.woff2) format("woff2")}}@font-face{{font-family:"Lora";font-style:normal;font-weight:600;font-display:optional;src:url(/assets/fonts/lora-latin-600-normal.woff2) format("woff2")}}</style><style>{CSS}</style>
<script type="application/ld+json">{json.dumps(art)}</script><script type="application/ld+json">{json.dumps(faq)}</script></head><body>
<header class="site"><div class="wrap"><a class="home" href="/">← BibleAnswers</a><a class="btn sm" href="{e(ask(main_q, sl, 'top'))}">Ask a question</a></div></header>
<main class="wrap">
<p class="sub"><a href="/bible-topics/" style="color:inherit">Bible topics</a> › {e(name)}</p>
<h1>What does the Bible say about {e(tl)}?</h1>
<p class="lede">{e(intro)}</p>
<p><a class="btn" href="{e(ask(main_q, sl, 'hero'))}">Ask BibleAnswers about {e(tl)}</a></p>
<h2>Bible verses about {e(tl)}</h2><p>{e(rnd.choice(LEAD).format(n=n))}</p><div class="keys">{blocks}</div>
<h2>Ask your own question</h2><ul class="qs">{qhtml}</ul>
<h2>Related topics</h2><ul class="qs">{rel}</ul>
<div class="cta"><h2 style="margin-top:0">Still have questions about {e(tl)}?</h2><p>Ask in your own words and get an answer grounded in Scripture.</p><a class="btn" href="{e(ask(main_q, sl, 'bottom'))}">Ask BibleAnswers</a></div>
<p class="note">Scripture quoted from the King James Version, which is in the public domain. BibleAnswers does not speak for any single denomination. Read about our <a href="/editorial.html">editorial approach</a>.</p>
{c.PROMO}</main>
<a class="bar" href="{e(ask(main_q, sl, 'bar'))}">Ask about {e(tl)}</a>
<footer class="site"><div class="wrap"><a href="/">Home</a><a href="/bible/">Bible</a><a href="/bible-topics/">Topics</a><a href="/bible-verses/">Key verses</a><a href="/editorial.html">Editorial</a>{c.FOOT}</div></footer>
{c.SCRIPT}</body></html>
"""

def hub(topics):
    items = ''.join(f'<li><a href="/{t["slug"]}/">{e(t["name"])}</a></li>' for t in sorted(topics, key=lambda t: t['name']))
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>What Does the Bible Say About…? {len(topics)} Topics (KJV) | BibleAnswers</title><meta name="description" content="Bible verses on {len(topics)} life topics, from anxiety and forgiveness to money and marriage, each with KJV verses and questions you can ask.">
<link rel="canonical" href="{SITE}/bible-topics/"><link rel="icon" href="/favicon.png"><style>{CSS}</style></head><body>
<header class="site"><div class="wrap"><a class="home" href="/">← BibleAnswers</a></div></header><main class="wrap"><h1>What does the Bible say about…?</h1>
<p class="lede">{len(topics)} topics, each with key verses from the King James Version.</p><ul class="qs">{items}</ul></main></body></html>"""

def main():
    data = json.load(open(os.path.join(c.HERE, 'kjv.json'), encoding='utf-8-sig'))
    bible = {b['name']: b for b in data}
    seen = set(); topics = []
    for name, intro, refs in TOPICS:
        sl = tslug(name)
        assert sl not in seen, name; seen.add(sl)
        topics.append({'name': name, 'intro': intro, 'items': parse(refs, bible), 'slug': sl})
    # topics a verse belongs to -> shown on verse pages
    for t in topics:
        for book, ch, a, b, _ in t['items']:
            for k in range(a, b + 1):
                v.TOPIC_MAP[(book, ch, k)].append((t['slug'], lowt(t['name'])))
    v.main()  # verse pages + chapter pages (fills c.VERSE_SET)
    sets = {t['slug']: {(b, ch, k) for b, ch, a, bb, _ in t['items'] for k in range(a, bb + 1)} for t in topics}
    words = {t['slug']: v.vwords(t['intro'] + ' ' + t['name']) for t in topics}
    urls = [f"{SITE}/bible-topics/"]
    for t in topics:
        sc = sorted(((3 * len(sets[t['slug']] & sets[o['slug']]) + len(words[t['slug']] & words[o['slug']]), o) for o in topics if o is not t),
                    key=lambda x: -x[0])
        d = os.path.join(ROOT, t['slug']); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w').write(page(t, [o for _, o in sc[:5]]))
        urls.append(f"{SITE}/{t['slug']}/")
    os.makedirs(os.path.join(ROOT, 'bible-topics'), exist_ok=True)
    open(os.path.join(ROOT, 'bible-topics', 'index.html'), 'w').write(hub(topics))
    today = datetime.date.today().isoformat()
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
        f"<url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n" for u in urls) + '</urlset>\n'
    open(os.path.join(ROOT, 'topics-sitemap.xml'), 'w').write(sm)
    rb = os.path.join(ROOT, 'robots.txt'); s = open(rb).read(); line = f"Sitemap: {SITE}/topics-sitemap.xml"
    if line not in s:
        open(rb, 'a').write(('' if s.endswith('\n') else '\n') + line + '\n')
    print(len(urls), 'topic urls')

if __name__ == '__main__':
    main()
