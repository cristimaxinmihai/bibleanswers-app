// Shared Bible text lookup (not a route: files starting with "_" are not deployed as endpoints).
// Five public-domain English Bibles, text fetched from bible-api.com and saved in the
// Supabase table verse_cache, so each verse is downloaded only once per translation.
//
// References always come in the standard (KJV/Protestant) numbering. For the Catholic
// Douay-Rheims the Psalms are numbered differently (Psalm 23 is its Psalm 22, and psalm
// titles count as verses), so they are converted here. If a conversion is not certain,
// the KJV text is used instead and labelled KJV, so a reader never sees the wrong verse.

const SUPABASE_URL = 'https://zacllsdldntmcgttudod.supabase.co';

export const BIBLES = {
  kjv: { label: 'KJV', name: 'King James Version' },
  bsb: { label: 'BSB', name: 'Berean Standard Bible' },
  web: { label: 'WEB', name: 'World English Bible' },
  asv: { label: 'ASV', name: 'American Standard Version' },
  bbe: { label: 'BBE', name: 'Bible in Basic English' },
  dra: { label: 'Douay-Rheims', name: 'Douay-Rheims (Catholic)' }
};

export function pickBible(t) {
  t = String(t || '').toLowerCase();
  return BIBLES[t] ? t : 'kjv';
}

function dbHeaders(extra) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Object.assign({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, extra || {});
}

async function cacheGet(t, key) {
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/verse_cache?translation=eq.' + t + '&ref=eq.' + encodeURIComponent(key) + '&select=text', { headers: dbHeaders() });
    if (!r.ok) return null;
    const rows = await r.json();
    return rows && rows[0] ? rows[0].text : null;
  } catch (e) { return null; }
}
function cachePut(t, key, text) {
  return fetch(SUPABASE_URL + '/rest/v1/verse_cache', {
    method: 'POST',
    headers: dbHeaders({ Prefer: 'resolution=ignore-duplicates,return=minimal' }),
    body: JSON.stringify({ translation: t, ref: key, text })
  }).catch(() => {});
}

function clean(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

// Raw fetch from bible-api.com -> array of verse texts, or null.
async function apiVerses(t, apiRef) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const r = await fetch('https://bible-api.com/' + encodeURIComponent(apiRef) + '?translation=' + t, { signal: ctrl.signal });
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || !Array.isArray(d.verses) || !d.verses.length) return null;
    return d.verses.map((v) => clean(v.text));
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Cached fetch of a passage text.
async function passage(t, apiRef) {
  const key = clean(apiRef);
  const hit = await cacheGet(t, key);
  if (hit) return hit;
  const verses = await apiVerses(t, key);
  if (!verses) return null;
  const text = verses.join(' ');
  await cachePut(t, key, text);
  return text;
}

// Number of verses in a chapter (cached as a tiny row).
async function chapterCount(t, book, ch) {
  const key = '#count ' + book + ' ' + ch;
  const hit = await cacheGet(t, key);
  if (hit) return Number(hit);
  const verses = await apiVerses(t, book + ' ' + ch);
  if (!verses) return null;
  await cachePut(t, key, String(verses.length));
  return verses.length;
}

// "John 3:16", "Psalm 23:1-3", "1 Corinthians 13:4-7" -> parts, or null.
export function parseRef(ref) {
  const m = clean(ref).replace(/[–—]/g, '-').match(/^((?:[1-3]\s)?[A-Za-z][A-Za-z .]*?)\s+(\d{1,3}):(\d{1,3})(?:\s*-\s*(\d{1,3}))?$/);
  if (!m) return null;
  const from = Number(m[3]);
  const to = m[4] ? Number(m[4]) : from;
  if (to < from || to - from > 7) return null;
  return { book: m[1].trim().replace(/\.$/, ''), ch: Number(m[2]), from, to };
}
function refString(p) {
  return p.book + ' ' + p.ch + ':' + p.from + (p.to !== p.from ? '-' + p.to : '');
}

// Hebrew/KJV psalm -> Douay-Rheims (Vulgate) chapter and verse shift.
// Returns { ch, shift } with shift = null when it must be measured from verse counts.
function vulgatePsalm(ch, from, to) {
  const same = (a, b) => (from >= a && to <= b);
  if (ch <= 8 || ch >= 148) return { ch, shift: null };
  if (ch === 9) return { ch: 9, shift: 1 };
  if (ch === 10) return { ch: 9, shift: 21 };
  if (ch === 114) return { ch: 113, shift: 0 };
  if (ch === 115) return { ch: 113, shift: 8 };
  if (ch === 116) {
    if (same(1, 9)) return { ch: 114, shift: 0 };
    if (same(10, 19)) return { ch: 115, shift: -9 };
    return null;
  }
  if (ch === 147) {
    if (same(1, 11)) return { ch: 146, shift: 0 };
    if (same(12, 20)) return { ch: 147, shift: -11 };
    return null;
  }
  return { ch: ch - 1, shift: null };
}

// Main entry: { ref, text, label } in the chosen Bible, or null if nothing could be found.
export async function getVerse(ref, translation) {
  const t = pickBible(translation);
  const p = parseRef(ref);
  if (!p) return null;
  const isPsalm = /^psalms?$/i.test(p.book);
  if (isPsalm) p.book = 'Psalm';

  if (t === 'dra' && isPsalm) {
    const m = vulgatePsalm(p.ch, p.from, p.to);
    if (m) {
      let shift = m.shift;
      if (shift === null) {
        const [kjvCount, draCount] = await Promise.all([chapterCount('kjv', 'Psalm', p.ch), chapterCount('dra', 'Psalm', m.ch)]);
        const d = kjvCount && draCount ? draCount - kjvCount : -1;
        shift = d >= 0 && d <= 2 ? d : null;
      }
      if (shift !== null) {
        const dp = { book: 'Psalm', ch: m.ch, from: p.from + shift, to: p.to + shift };
        if (dp.from >= 1) {
          const text = await passage('dra', refString(dp));
          if (text) return { ref: refString(dp), text, label: BIBLES.dra.label };
        }
      }
    }
    // Not certain: fall back to the KJV wording, honestly labelled.
    const kjv = await passage('kjv', refString(p));
    return kjv ? { ref: refString(p), text: kjv, label: 'KJV' } : null;
  }

  const text = await passage(t, refString(p));
  if (text) return { ref: refString(p), text, label: BIBLES[t].label };
  if (t !== 'kjv') {
    const kjv = await passage('kjv', refString(p));
    if (kjv) return { ref: refString(p), text: kjv, label: 'KJV' };
  }
  return null;
}
