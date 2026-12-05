// Prayer wall: people share a short prayer request, others tap "I prayed".
//   GET                                   -> { requests: [...] }  newest visible requests
//   POST { action: 'post', body, anonymous }   (signed in only)   -> { request } or { error }
//   POST { action: 'prayed' | 'report', id, clientId }            -> { ok, prayed_count }
// Safety: posts are checked by a word filter and by AI before they appear, limited to
// 3 a day per account, and hidden automatically after 2 reports. Posts that sound like
// someone is in danger are not published; the person is shown the 988 line instead.

import crypto from 'crypto';

const SUPABASE_URL = 'https://zacllsdldntmcgttudod.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const MAX_PER_DAY = 3;
const HIDE_AFTER_REPORTS = 2;

function headers(extra) {
  return Object.assign({ apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' }, extra || {});
}
async function rest(path, options) {
  const r = await fetch(SUPABASE_URL + '/rest/v1/' + path, Object.assign({ headers: headers() }, options || {}));
  if (!r.ok) throw new Error('db ' + r.status);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
async function userFromToken(token) {
  if (!token) return null;
  const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + token } });
  return r.ok ? r.json() : null;
}

const CRISIS = /\b(suicid\w*|kill (my ?self|myself)|end (my|it all)|want to die|wanna die|self[- ]?harm|cut(ting)? myself|no reason to live|overdose)\b/i;
const BLOCKED = /(https?:\/\/|www\.|\.com\b|\.net\b|\.org\b|@[a-z0-9_]{2,}|\b\d{3}[\s.-]?\d{3}[\s.-]?\d{4}\b|\b(fuck\w*|shit\w*|bitch\w*|cunt|nigg\w*|fag\w*|porn\w*|sex\w*|nude\w*|casino|crypto|bitcoin|forex|onlyfans|telegram|whatsapp)\b)/i;

function clean(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 280);
}
// An opaque, stable key per author so a viewer can block someone without ever seeing their account id.
function authorKey(userId) {
  if (!userId) return null;
  return crypto.createHash('sha256').update((process.env.IP_HASH_SALT || 'bibleanswers') + '|author|' + userId).digest('hex').slice(0, 16);
}
function publicRow(r) {
  return { id: r.id, display_name: r.display_name, body: r.body, prayed_count: r.prayed_count, created_at: r.created_at, author: authorKey(r.user_id) };
}

// AI moderation: 'ok', 'reject' or 'crisis'. If the AI cannot be reached, the word filter above still applies.
async function aiReview(text) {
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 5,
        system: 'You moderate a public Christian prayer wall. Reply with exactly one word. ' +
          'CRISIS if the writer seems at risk of suicide or self-harm, or in immediate danger. ' +
          'REJECT if it is spam or advertising, sexual, hateful, harassing, mocking faith, violent, contains contact details or full names of private people with private details, or is not a prayer request or praise report. ' +
          'OK for any sincere prayer request, thanksgiving or praise, even about hard topics like illness, grief, addiction or money.',
        messages: [{ role: 'user', content: text }]
      })
    });
    if (!r.ok) return 'ok';
    const data = await r.json();
    const word = ((data.content || [])[0] || {}).text || '';
    if (/CRISIS/i.test(word)) return 'crisis';
    if (/REJECT/i.test(word)) return 'reject';
    return 'ok';
  } catch (e) {
    return 'ok';
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const rows = await rest('prayer_requests?hidden=eq.false&order=created_at.desc&limit=30&select=id,user_id,display_name,body,prayed_count,created_at');
      res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
      return res.status(200).json({ requests: (rows || []).map(publicRow) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

    const body = req.body || {};
    const token = (req.headers.authorization || '').replace('Bearer ', '').trim();

    if (body.action === 'post') {
      const user = await userFromToken(token);
      if (!user) return res.status(401).json({ error: 'sign_in_required' });
      const text = clean(body.body);
      if (text.length < 5) return res.status(400).json({ error: 'too_short' });
      if (CRISIS.test(text)) return res.status(200).json({ crisis: true });
      if (BLOCKED.test(text)) return res.status(400).json({ error: 'not_allowed' });
      const verdict = await aiReview(text);
      if (verdict === 'crisis') return res.status(200).json({ crisis: true });
      if (verdict === 'reject') return res.status(400).json({ error: 'not_allowed' });
      const since = new Date(Date.now() - 86400000).toISOString();
      const recent = await rest('prayer_requests?user_id=eq.' + user.id + '&created_at=gte.' + since + '&select=id');
      if ((recent || []).length >= MAX_PER_DAY) return res.status(429).json({ error: 'limit' });
      const first = user.user_metadata && user.user_metadata.first_name ? String(user.user_metadata.first_name).trim().split(/\s+/)[0].slice(0, 30) : '';
      const name = body.anonymous || !first || BLOCKED.test(first) ? 'Anonymous' : first;
      const created = await rest('prayer_requests', {
        method: 'POST',
        headers: headers({ Prefer: 'return=representation' }),
        body: JSON.stringify({ user_id: user.id, display_name: name, body: text })
      });
      return res.status(200).json({ request: publicRow(created[0]) });
    }

    if (body.action === 'prayed' || body.action === 'report') {
      const id = String(body.id || '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'bad_id' });
      const user = await userFromToken(token);
      const clientId = typeof body.clientId === 'string' && /^[a-zA-Z0-9-]{8,64}$/.test(body.clientId) ? body.clientId : null;
      const actor = user ? 'u:' + user.id : clientId ? 'c:' + clientId : null;
      if (!actor) return res.status(400).json({ error: 'no_actor' });
      const inserted = await rest('prayer_actions', {
        method: 'POST',
        headers: headers({ Prefer: 'resolution=ignore-duplicates,return=representation' }),
        body: JSON.stringify({ request_id: id, actor, action: body.action })
      });
      const rows = await rest('prayer_requests?id=eq.' + id + '&select=prayed_count,report_count,body');
      if (!rows || !rows[0]) return res.status(404).json({ error: 'not_found' });
      let { prayed_count, report_count } = rows[0];
      if (inserted && inserted.length) {
        let patch;
        if (body.action === 'prayed') {
          patch = { prayed_count: prayed_count + 1 };
        } else {
          // A report gets a second look from the AI right away, so a bad post does not wait for a person.
          const verdict = await aiReview(rows[0].body);
          patch = { report_count: report_count + 1, hidden: verdict !== 'ok' || report_count + 1 >= HIDE_AFTER_REPORTS };
        }
        await rest('prayer_requests?id=eq.' + id, { method: 'PATCH', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(patch) });
        if (body.action === 'prayed') prayed_count += 1;
      }
      return res.status(200).json({ ok: true, prayed_count });
    }

    return res.status(400).json({ error: 'bad_action' });
  } catch (e) {
    return res.status(503).json({ error: 'unavailable' });
  }
}
