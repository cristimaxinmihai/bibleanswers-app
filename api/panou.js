// AskBibleAnswers: private dashboard at /panou and the visitor counter behind it. Used only by this site.
//   POST { a: 'hit', p? }                      from /assets/count.js: someone is on the site (p = the page just opened)
//   POST { a: 'code', email } | { a: 'login', email, code } | { a: 'logout' }   sign-in with a code sent by e-mail
//   GET  ?live=1 | ?last24=1 | ?from=&to=      the numbers, only for addresses in panou.owners (see supabase/panou.sql)
// Kept about a visitor: a random code (cookie "pnv"), the day, the last minute seen, and which pages were opened.
// No name, IP address, country or device is stored. The owner's own visits are not counted while signed in here.
const crypto = require('crypto');
const NAME = 'AskBibleAnswers', HOST = /^(www\.)?askbibleanswers\.com$/, SITE = 'https://askbibleanswers.com';
const SB = process.env.PANOU_TEST_DB || 'https://zacllsdldntmcgttudod.supabase.co', KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const FROM = 'AskBibleAnswers <hello@askbibleanswers.com>';
const COLOR = '#0051ff', DAYS = 180;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|mediapartners|adsense|monitor|curl|wget|python|axios|node-fetch/i;
let win = Date.now(), seen = new Map(); // at most 300 calls a minute from one address, in memory only

const db = (path, o = {}) => fetch(SB + '/rest/v1/' + path, { ...o, headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', ...o.headers } });
const rpc = (fn, body) => db('rpc/panou_' + fn, { method: 'POST', body: JSON.stringify(body) }).then(r => r.ok ? r.json() : null);
const cookie = (req, name) => { for (const p of String(req.headers.cookie || '').split(';')) { const i = p.indexOf('='); if (i > 0 && p.slice(0, i).trim() === name) return p.slice(i + 1).trim(); } return ''; };
async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let s = ''; if (req.body !== undefined) s = String(req.body); else for await (const c of req) { s += c; if (s.length > 2000) break; }
  return JSON.parse(s.slice(0, 2000)) || {};
}

// Session: "<e-mail>.<expires>.<signature>", signed with a key made from the service key
const sign = v => crypto.createHmac('sha256', crypto.createHmac('sha256', KEY).update('panou-session-v1').digest()).update(v).digest('base64url');
function session(req) {
  const [mail, exp, sig] = cookie(req, 'pns').split('.');
  if (!KEY || !mail || !sig || !(+exp > Date.now())) return null;
  const good = Buffer.from(sign(mail + '.' + exp)), got = Buffer.from(sig);
  return good.length === got.length && crypto.timingSafeEqual(good, got) ? { email: Buffer.from(mail, 'base64url').toString(), exp: +exp } : null;
}
const setCookie = (res, v, age) => res.setHeader('Set-Cookie', `pns=${v}; Path=/api/panou; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`);
const signIn = (res, email) => { const v = Buffer.from(email).toString('base64url') + '.' + (Date.now() + DAYS * 864e5); setCookie(res, v + '.' + sign(v), DAYS * 86400); };

async function sendCode(to, code) {
  // the part after # never reaches a server or its logs; the page still waits for a tap, so mail scanners can't use the code up
  const link = `${SITE}/panou/#${Buffer.from(to).toString('base64url')}.${code}`;
  const text = `Codul tău pentru panoul ${NAME}: ${code}\n\nSau intră direct: ${link}\n\nDacă folosești iconița de pe ecran, scrie codul acolo.\nCodul e valabil 15 minute. Dacă nu l-ai cerut tu, poți ignora mesajul.`;
  const html = `<div lang="ro" style="font:16px/1.5 system-ui,sans-serif;color:#1c1f2b;max-width:440px"><p>Codul tău pentru panoul ${NAME}:</p><p style="font-size:32px;font-weight:800;letter-spacing:4px;margin:8px 0">${code}</p><p><a href="${link}" style="display:inline-block;background:${COLOR};color:#fff;text-decoration:none;font-weight:700;border-radius:999px;padding:12px 24px">Intră în panou</a></p><p>Dacă folosești iconița de pe ecran, scrie codul acolo.</p><p style="color:#5c6270;font-size:14px">Codul e valabil 15 minute. Dacă nu l-ai cerut tu, poți ignora mesajul.</p></div>`;
  const r = await fetch(process.env.PANOU_TEST_MAIL || 'https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [to], subject: `Codul tău pentru panoul ${NAME}: ${code}`, text, html })
  });
  if (!r.ok) console.error('panou code mail refused', r.status, (await r.text().catch(() => '')).slice(0, 200)); // seen in the Vercel logs
  return r.ok;
}

// ---------- the site's own numbers, read from the tables it already has. One that can't be read is left out. ----------
const count = async path => {
  const r = await db(path + (path.includes('?') ? '&' : '?') + 'limit=1', { headers: { Prefer: 'count=exact' } });
  const n = Number(String(r.headers.get('content-range') || '').split('/')[1]);
  if (!r.ok || !Number.isFinite(n)) throw new Error('count ' + r.status + ' ' + path.split('?')[0]);
  return n;
};
const rows = async path => {
  const all = []; // the database gives at most 1000 rows at a time
  for (let i = 0; i < 20; i++) { const r = await db(`${path}&limit=1000&offset=${i * 1000}`); if (!r.ok) throw new Error('rows ' + r.status + ' ' + path.split('?')[0]); const a = await r.json(); all.push(...a); if (a.length < 1000) break; }
  return all;
};
const within = (col, d) => (d.start ? `&${col}=gte.${encodeURIComponent(d.start)}` : '') + `&${col}=lt.${encodeURIComponent(d.end)}`;
// Cristian's own test accounts (address with "cristi" or "maxin" in it) are left out.
const REAL = '&or=(email.is.null,and(email.not.ilike.*cristi*,email.not.ilike.*maxin*))';
const own = async () => (await rows('profiles?select=id&or=(email.ilike.*cristi*,email.ilike.*maxin*)')).map(p => p.id);
const CARDS = [
  ['întrebări fără cont', async d => (await rows(`anon_usage?select=count&day=lte.${d.end.slice(0, 10)}${d.start ? '&day=gte.' + d.start.slice(0, 10) : ''}&order=day`)).reduce((s, r) => s + (r.count || 0), 0), 'numărate pe zile întregi'],
  ['întrebări cu cont', async d => { const o = await own(); return count(`chat_messages?select=id&role=eq.user${within('created_at', d)}${o.length ? `&user_id=not.in.(${o.join(',')})` : ''}`); }],
  ['conturi noi', d => count(`profiles?select=id${within('created_at', d)}${REAL}`)],
  ['abonați acum', () => count(`profiles?select=id&subscription_status=in.(active,trialing)&stripe_customer_id=not.is.null${REAL}`), 'cu plată sau în perioada de probă'],
  ['cereri de rugăciune', d => count(`prayer_requests?select=id${within('created_at', d)}`)],
  ['rugăciuni ascunse acum', () => count('prayer_requests?select=id&hidden=eq.true'), 'scoase automat după raportări']
];
const LIST = null;
async function extras(d) {
  const done = async list => (await Promise.all(list.map(([t, f, s]) => f(d).then(v => ({ t, v, s: s || '' }), e => { console.error('panou', t, e.message); return null; })))).filter(Boolean);
  const [cards, list] = await Promise.all([done(CARDS), LIST ? LIST.rows(d).then(r => ({ title: LIST.title, empty: LIST.empty, rows: r }), e => { console.error('panou list', e.message); return null; }) : null]);
  return { cards, list };
}

async function hit(req, res, b) {
  const h = req.headers, end = () => { res.statusCode = 204; res.end(); };
  if (!(HOST.test(String(h.host || '').split(':')[0]) || process.env.PANOU_TEST_DB) || !h['user-agent'] || BOT.test(h['user-agent'])) return end(); // copies on *.vercel.app don't count
  if ((h['sec-fetch-site'] && h['sec-fetch-site'] !== 'same-origin') || session(req)) return end();
  if (Date.now() - win > 60e3) { win = Date.now(); seen = new Map(); }
  const ip = String(h['x-forwarded-for'] || '').split(',')[0].trim(), n = (seen.get(ip) || 0) + 1;
  seen.set(ip, n); if (n > 300) return end();
  let path = b.p ? String(b.p).toLowerCase().replace(/\/index\.html$/, '/').replace(/(.)\/+$/, '$1').slice(0, 141) : null, id = cookie(req, 'pnv');
  if (path && !/^\/[a-z0-9/_.-]*$/.test(path)) path = '/';
  if (!UUID.test(id)) {
    if (!path) return end(); // the browser refuses cookies: count the opening of the page, not every minute
    id = crypto.randomUUID();
  }
  if (path) res.setHeader('Set-Cookie', `pnv=${id}; Path=/api/panou; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax`);
  await rpc('hit', { p_visitor: id, p_path: path }).catch(() => {}); // never disturb the visitor
  end();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const send = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
  try {
    if (req.method === 'GET') {
      const who = session(req);
      if (!who) return send(401, { ok: false, reason: 'login' });
      const own = await rpc('owner', { p_email: who.email });
      if (own === false) { setCookie(res, '', 0); return send(401, { ok: false, reason: 'login' }); }
      if (own !== true) return send(502, { ok: false, reason: 'server' });
      const q = new URL(req.url, 'http://x').searchParams, day = k => DAY.test(q.get(k) || '') ? q.get(k) : null, live = !!q.get('live');
      const d = await rpc('stats', { p_from: day('from'), p_to: day('to'), p_live: live, p_last24: !!q.get('last24') });
      if (!d || !d.ok) return send(502, { ok: false, reason: 'server' });
      if (!live) Object.assign(d, await extras(d));
      if (who.exp - Date.now() < (DAYS - 7) * 864e5) signIn(res, who.email); // used at least twice a year: never asks for a code again
      return send(200, d);
    }
    if (req.method !== 'POST') return send(405, { ok: false });
    const b = await readBody(req);
    if (b.a === 'hit') return await hit(req, res, b);
    if (b.a === 'logout') { setCookie(res, '', 0); return send(200, { ok: true }); }
    const email = String(b.email || '').trim().toLowerCase();
    if (!/^[^\s@,;<>]{1,64}@[^\s@,;<>]{3,120}$/.test(email)) return send(400, { ok: false, reason: 'email' });
    if (!KEY || !process.env.RESEND_API_KEY) return send(503, { ok: false, reason: 'server' });
    if (b.a === 'code') {
      const r = await rpc('login', { p_email: email });
      if (!r) return send(502, { ok: false, reason: 'server' });
      if (!r.ok) return send(r.reason === 'rate' ? 429 : 403, { ok: false, reason: r.reason });
      return (await sendCode(email, r.code)) ? send(200, { ok: true }) : send(502, { ok: false, reason: 'mail' });
    }
    if (b.a === 'login') {
      const r = await rpc('login', { p_email: email, p_code: String(b.code || '').replace(/\D/g, '').slice(0, 6) });
      if (!r || !r.ok) return send(r ? 401 : 502, { ok: false, reason: r ? r.reason : 'server' });
      signIn(res, email);
      return send(200, { ok: true });
    }
    return send(400, { ok: false });
  } catch (e) { return send(400, { ok: false }); }
};
