#!/usr/bin/env python3
"""Short titles and descriptions that Google shows in full (Dec 2026).

Search Console showed AskBibleAnswers pages with an average position around 64 and almost no clicks.
94% of the titles were over 60 characters and 93% of the descriptions over 160, so Google cut them off.
New rules:
  verse pages    "Philippians 4:13 Meaning – “I can do all things…” (KJV)"   (60 chars max)
  chapter pages  "Exodus 3 Summary: The Burning Bush (KJV)"                   (60 chars max)
  topic pages    "What Does the Bible Say About Anxiety? 12 Verses (KJV)"    (60 chars max)
  book pages     "Book of Genesis: Chapter Summaries (KJV) | BibleAnswers"
  descriptions   start with the question people type ("What does Philippians 4:13 mean?"), 155 chars max.

The generators (seo/verses.py, chapters.py, topics.py) call these functions for new pages, and
`python3 seo/meta.py` rewrites <title> and the description of the pages already built. Safe to run again.
"""
import glob, html, json, os, re, zlib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TMAX, DMAX = 60, 155


def _pick(key, opts):
    return opts[zlib.crc32(key.encode()) % len(opts)]


def _cut(text, room):
    """First words of text that fit in `room` characters, with … when cut."""
    words, out = text.split(), ''
    for w in words:
        nxt = (out + ' ' + w).strip()
        if len(nxt) + 1 > room:
            return out.rstrip(',;:.') + '…' if out else ''
        out = nxt
    return out


def _fit(opts, limit):
    return next((o for o in opts if len(o) <= limit), opts[-1])


def verse_title(ref, verse):
    base = f"{ref} Meaning – “”" + " (KJV)"
    q = _cut(verse, TMAX - len(base))
    if q and len(q.split()) >= 3:
        return f"{ref} Meaning – “{q}” (KJV)"
    return _fit([f"{ref} Meaning and Explanation (KJV)", f"{ref} Meaning (KJV)"], TMAX)


def verse_desc(ref, verse):
    shells = [("What does {r} mean? “", "” Plain explanation, context and related verses (KJV)."),
              ("{r} explained: “", "” See what it means, the context and related verses (KJV)."),
              ("What is {r} saying? “", "” A clear explanation with the verses around it (KJV).")]
    a, b = _pick(ref, shells)
    a = a.format(r=ref)
    q = _cut(verse, DMAX - len(a) - len(b))
    return f"{a}{q}{b}" if q else f"What does {ref} mean? Plain explanation, context and related verses (KJV)."


def chapter_title(book, n, theme):
    sep = ' – ' if ':' in theme else ': '
    return _fit([f"{book} {n} Summary{sep}{theme} (KJV)", f"{book} {n} Summary{sep}{theme}", f"{book} {n}: {theme} – Summary", f"{book} {n}: {theme}",
                 f"{book} {n} Summary and Meaning (KJV)"], TMAX)


def chapter_desc(book, n, summary):
    a, b = f"What is {book} {n} about? ", " Summary, key verses and the full KJV text."
    s = _cut(summary, DMAX - len(a) - len(b))
    return f"{a}{s}{b}"


def topic_title(name, n):
    return _fit([f"What Does the Bible Say About {name}? {n} Verses (KJV)", f"What Does the Bible Say About {name}? (KJV)",
                 f"Bible Verses About {name} (KJV)", f"Bible Verses About {name}"], TMAX)


def topic_desc(lname, n, intro):
    a, b = f"What does the Bible say about {lname}? ", f" Read {n} key verses (KJV)."
    s = _cut(intro, DMAX - len(a) - len(b))
    return f"{a}{s}{b}"


def book_title(book):
    return _fit([f"Book of {book}: Chapter Summaries (KJV) | BibleAnswers", f"Book of {book}: Chapter Summaries (KJV)",
                 f"Book of {book}: Chapter Summaries"], TMAX)


# ---------- rewrite the pages already built ----------
def _faq_answer(s, q_start):
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            d = json.loads(block)
        except ValueError:
            continue
        for item in (d if isinstance(d, list) else [d]):
            for q in item.get('mainEntity', []) if isinstance(item.get('mainEntity'), list) else []:
                if q.get('name', '').startswith(q_start):
                    return html.unescape(q.get('acceptedAnswer', {}).get('text', ''))
    return ''


def _set(s, title, desc):
    e = lambda v: html.escape(v, quote=True)
    s = re.sub(r'<title>.*?</title>', lambda m: f'<title>{e(title)}</title>', s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*">', lambda m: f'<meta name="description" content="{e(desc)}">', s, count=1)
    return s


def rewrite():
    n = 0
    for f in sorted(glob.glob(os.path.join(ROOT, '*', 'index.html'))):
        s = open(f, encoding='utf-8').read()
        t = html.unescape((re.search(r'<title>(.*?)</title>', s, re.S) or [None, ''])[1])
        new = None
        m = re.match(r'^(.+? \d+:\d+) Meaning – “', t)
        if m:
            ref = m.group(1)
            v = re.search(r'<p class="hl"><sup>\d+</sup>([^<]*)', s)
            if v:
                verse = html.unescape(v.group(1)).strip()
                new = (verse_title(ref, verse), verse_desc(ref, verse))
        if new is None:
            m = re.match(r'^(.+?) (\d+): (.+?) – Summary, Meaning and KJV Text$', t) or re.match(r'^(.+?) (\d+) Summary(?:: | – )(.+?)(?: \(KJV\))?$', t) or re.match(r'^(.+?) (\d+): (.+?)(?: – Summary)?$', t)
            if m:
                book, num, theme = m.groups()
                summ = _faq_answer(s, f"What is {book} {num} about?")
                if summ:
                    new = (chapter_title(book, num, theme), chapter_desc(book, num, summ))
        if new is None:
            m = re.match(r'^What Does the Bible Say About (.+?)\? (\d+) (?:Key )?Verses \(KJV\)$', t)
            if m:
                name, cnt = m.groups()
                intro = _faq_answer(s, "What does the Bible say about")
                lq = re.search(r'"name": "What does the Bible say about ([^"]*)\?"', s)
                if intro and lq:
                    new = (topic_title(name, cnt), topic_desc(lq.group(1), cnt, intro))
        if new is None:
            m = re.match(r'^The Book of (.+?): Chapter Summaries and KJV Text \| BibleAnswers$', t)
            if m:
                d = html.unescape((re.search(r'<meta name="description" content="([^"]*)"', s) or [None, ''])[1])
                new = (book_title(m.group(1)), d)
        if new:
            out = _set(s, *new)
            if out != s:
                open(f, 'w', encoding='utf-8').write(out)
                n += 1
    print('pages updated:', n)


if __name__ == '__main__':
    rewrite()
