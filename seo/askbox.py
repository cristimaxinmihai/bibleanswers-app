"""The "ask" block near the top of every chapter and verse page: ready questions, a box to type
your own, and themes that open a question. Used by chapters.py and verses.py.
/assets/xpromo.js marks a real tap on any of these, and index.html then sends the question at once."""
import html
e = html.escape

CSS = """
.ask{background:var(--wash);border:1px solid var(--line);border-radius:16px;padding:18px 16px;margin:22px 0 30px}.ask h2{margin:0 0 12px;font-size:21px}.ask .qs a{background:#fff}
.askf{display:flex;gap:8px;margin-top:12px}.askf input[name=q]{flex:1;min-width:0;border:2px solid var(--blue);border-radius:24px;padding:12px 16px;font:inherit;font-size:16px;background:#fff;color:var(--ink)}.askf button{border:0;border-radius:24px;background:var(--blue);color:#fff;font:inherit;font-weight:700;font-size:16px;padding:0 20px;min-height:48px;cursor:pointer}
.tags li.t{padding:0}.tags li.t a{display:block;padding:8px 14px;color:var(--blue);text-decoration:none;font-weight:600}"""

def box(ref, heading, qhtml, campaign, content):
    hid = ''.join(f'<input type="hidden" name="{k}" value="{e(v)}">' for k, v in [
        ('utm_source', 'seo'), ('utm_medium', 'organic'), ('utm_campaign', campaign), ('utm_content', content + '-own')])
    return (f'<section class="ask"><h2>{heading}</h2><ul class="qs">{qhtml}</ul>'
            f'<form class="askf" action="/" method="get" data-ref="{e(ref)}">{hid}'
            f'<input type="text" name="q" maxlength="250" required autocomplete="off" enterkeyhint="send" aria-label="Your question about {e(ref)}" placeholder="Or type your own question">'
            f'<button type="submit">Ask</button></form></section>')

def theme_q(ref, theme):
    return f'What does {ref} teach us about this theme: {theme}?'

def tags(ref, themes, link):
    """link(question, position) -> url"""
    return '<ul class="tags">' + ''.join(
        f'<li class="t"><a rel="nofollow" href="{e(link(theme_q(ref, t), f"theme{i}"))}">{e(t)}</a></li>' for i, t in enumerate(themes, 1)) + '</ul>'
