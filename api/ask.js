import crypto from 'crypto';
import { getVerse, pickBible, BIBLES } from './_bible.js';
import { PREMIUM_DAILY_LIMIT, PLUS_DAILY_LIMIT, PLUS_PRICE_ID } from './_plans.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, clientId, platform } = req.body;
  const bible = pickBible(req.body.translation);

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid messages' });
  }
  const SUPABASE_URL = 'https://zacllsdldntmcgttudod.supabase.co';
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Free accounts: first 24 hours = 2 questions on the website, 5 in the iOS app
  // (older app builds don't send `platform`, so they keep 5), then 1 a day for good.
  const FIRST_DAY_LIMIT = platform === 'web' ? 2 : 5;
  const FREE_DAILY_LIMIT = 1;
  const ANON_DAILY_LIMIT = 3;
  const ANON_IP_DAILY_LIMIT = 40;

  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  const isAnon = !token;

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ipHash = crypto.createHash('sha256').update((process.env.IP_HASH_SALT || 'bibleanswers') + '|' + ip).digest('hex');
  const anonToday = new Date().toISOString().slice(0, 10);

  const safeClientId = typeof clientId === 'string' && /^[a-zA-Z0-9-]{8,64}$/.test(clientId) ? clientId : null;

  if (isAnon && !safeClientId) {
    return res.status(401).json({ error: 'sign_in_required' });
  }

  let userId = null;
  let userEmail = '';
  if (!isAnon) {
    try {
      const userRes = await fetch(SUPABASE_URL + '/auth/v1/user', {
        headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + token }
      });
      if (!userRes.ok) {
        return res.status(401).json({ error: 'sign_in_required' });
      }
      const user = await userRes.json();
      userId = user.id;
      userEmail = (user.email || '').toLowerCase();
    } catch (e) {
      return res.status(401).json({ error: 'sign_in_required' });
    }
  }

  let profile = null;
  let anonUsed = 0;

  if (isAnon) {
    const anonRes = await fetch(
      SUPABASE_URL + '/rest/v1/anon_usage?client_id=eq.' + safeClientId + '&day=eq.' + anonToday + '&select=count',
      { headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY } }
    );
    const anonRows = await anonRes.json();
    const anonRow = Array.isArray(anonRows) ? anonRows[0] : null;
    anonUsed = anonRow ? anonRow.count : 0;
    if (anonUsed >= ANON_DAILY_LIMIT) {
      return res.status(401).json({ error: 'sign_in_required' });
    }

    if (ip) {
      const ipRes = await fetch(
        SUPABASE_URL + '/rest/v1/anon_usage?ip_hash=eq.' + ipHash + '&day=eq.' + anonToday + '&select=count',
        { headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY } }
      );
      const ipRows = await ipRes.json();
      const ipTotal = Array.isArray(ipRows) ? ipRows.reduce((s, r) => s + (r.count || 0), 0) : 0;
      if (ipTotal >= ANON_IP_DAILY_LIMIT) {
        return res.status(401).json({ error: 'sign_in_required' });
      }
    }

    profile = {
      subscription_status: 'none',
      created_at: new Date().toISOString(),
      questions_used_today: 0,
      questions_day: null
    };
  } else {
    const profRes = await fetch(
      SUPABASE_URL + '/rest/v1/profiles?id=eq.' + userId +
      '&select=subscription_status,created_at,questions_used_today,questions_day,plan',
      { headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY } }
    );
    const rows = await profRes.json();
    profile = Array.isArray(rows) ? rows[0] : null;
    if (!profile) {
      return res.status(403).json({ error: 'no_profile' });
    }
  }

  let subscribed = profile.subscription_status === 'active' ||
                     profile.subscription_status === 'trialing';
  // A gift or family plan bought for this email counts as Premium until it expires.
  if (!subscribed && userEmail) {
    try {
      const g = await fetch(
        SUPABASE_URL + '/rest/v1/premium_grants?email=ilike.' + encodeURIComponent(userEmail) +
        '&expires_at=gt.' + encodeURIComponent(new Date().toISOString()) + '&select=id&limit=1',
        { headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY } }
      );
      const rows = g.ok ? await g.json() : [];
      if (Array.isArray(rows) && rows.length) subscribed = true;
    } catch (e) { /* no grants table yet */ }
  }
  const today = new Date().toISOString().slice(0, 10);
  const used = profile.questions_day === today ? profile.questions_used_today : 0;

  // Fair use for Premium: up to PREMIUM_DAILY_LIMIT questions a day, so no one can run up the AI bill.
  const paidLimit = profile.plan === 'plus' ? PLUS_DAILY_LIMIT : PREMIUM_DAILY_LIMIT;
  if (subscribed && !isAnon && used >= paidLimit) {
    // Premium (not Plus) on the website can move up to Premium Plus.
    const canUpgrade = !!PLUS_PRICE_ID && profile.plan !== 'plus' && platform === 'web';
    return res.status(429).json({ error: 'fair_use', limit: paidLimit, canUpgrade, plusLimit: PLUS_DAILY_LIMIT });
  }
  if (!subscribed && !isAnon) {
    const ageDays = (Date.now() - new Date(profile.created_at).getTime()) / 86400000;
    const limit = ageDays < 1 ? FIRST_DAY_LIMIT : FREE_DAILY_LIMIT;
    if (used >= limit) {
      return res.status(429).json({ error: 'daily_limit', limit: limit });
    }
  }
  // Saved answers: a general first question that someone already asked word for word
  // is answered from the database instead of a new AI call. Personal questions
  // (with "my", "I am"...) are never saved or served from the cache.
  const firstQuestion = messages.length === 1 && messages[0] && messages[0].role === 'user' && typeof messages[0].content === 'string'
    ? messages[0].content : '';
  // Answers are saved with [[reference]] markers and filled in per Bible, so one saved answer serves every translation.
  const baseKey = cacheKeyFor(firstQuestion);
  const cacheKey = baseKey ? 'v2|' + (bible === 'dra' ? 'dra|' : '') + baseKey : null;
  const cacheHeaders = { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' };
  let cachedText = null;
  if (cacheKey) {
    try {
      const cr = await fetch(SUPABASE_URL + '/rest/v1/answer_cache?question_key=eq.' + encodeURIComponent(cacheKey) + '&select=answer,hits', { headers: cacheHeaders });
      const rows = cr.ok ? await cr.json() : [];
      if (Array.isArray(rows) && rows[0] && rows[0].answer) {
        cachedText = rows[0].answer;
        fetch(SUPABASE_URL + '/rest/v1/answer_cache?question_key=eq.' + encodeURIComponent(cacheKey), {
          method: 'PATCH', headers: { ...cacheHeaders, Prefer: 'return=minimal' }, body: JSON.stringify({ hits: (rows[0].hits || 0) + 1 })
        }).catch(() => {});
      }
    } catch (e) { /* no cache table yet: ask the AI as before */ }
  }

  try {
    const response = cachedText !== null ? null : await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 400,
        system: systemPrompt(bible),
        messages: messages,
      }),
    });

    let text = cachedText;
    if (text === null) {
      const data = await response.json();

      if (!response.ok) {
        return res.status(response.status).json({ error: data });
      }

      text = data.content?.map((b) => (b.type === 'text' ? b.text : '')).join('\n') || '';

      if (cacheKey && text && !/988/.test(text)) {
        try {
          await fetch(SUPABASE_URL + '/rest/v1/answer_cache', {
            method: 'POST',
            headers: { ...cacheHeaders, Prefer: 'resolution=ignore-duplicates,return=minimal' },
            body: JSON.stringify({ question_key: cacheKey, question: firstQuestion.trim().slice(0, 200), answer: text })
          });
        } catch (e) { /* caching is best effort */ }
      }
    }

    if (isAnon) {
      await fetch(SUPABASE_URL + '/rest/v1/anon_usage', {
        method: 'POST',
        headers: {
          apikey: SERVICE_KEY,
          Authorization: 'Bearer ' + SERVICE_KEY,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify({ client_id: safeClientId, day: anonToday, ip_hash: ipHash, count: anonUsed + 1 })
      });
    } else {
      await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + userId, {
        method: 'PATCH',
        headers: {
          apikey: SERVICE_KEY,
          Authorization: 'Bearer ' + SERVICE_KEY,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal'
        },
        body: JSON.stringify({ questions_used_today: used + 1, questions_day: today })
      });
    }
    text = await fillVerses(text, bible);
    return res.status(200).json({ text, bible: BIBLES[bible].label });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// A question is cached only when it is short, general and in English.
function cacheKeyFor(q) {
  if (!q) return null;
  const t = q.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9: ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (t.length < 8 || t.length > 100) return null;
  if (/\b(i|im|ive|me|my|mine|myself|we|our|us)\b/.test(t)) return null;
  if (!/^(what|who|why|how|is|are|was|does|do|did|can|where|when|which|verse|verses|prayer)\b/.test(t)) return null;
  return t;
}

function systemPrompt(bible) {
  const catholic = bible === 'dra';
  return "You are BibleAnswers. Reply in the same language the user wrote in. " +
    "Reference one specific Bible verse (or a short passage of at most 4 verses) that supports your answer. " +
    "Put it on its own line, written only as its English reference inside double square brackets, for example [[John 3:16]] or [[Psalm 23:1-3]]. " +
    "The verse words are filled in automatically from the reader's own Bible, so never write out the verse text yourself and never translate it. " +
    "Always use the standard English book names and the usual Protestant chapter and verse numbering (for example Psalm 23, not Psalm 22). " +
    (catholic
      ? "The reader uses the Catholic Douay-Rheims Bible: answer in harmony with Catholic teaching, and you may cite Tobit, Judith, Wisdom, Sirach, Baruch and 1-2 Maccabees. "
      : "Cite only books of the 66-book Bible, and do not take sides between denominations. ") +
    "Write plain text only: no Markdown headings and no # characters. Answer briefly (2-4 sentences besides the verse) with compassion. " +
    "Speak warmly and personally, like a kind pastor talking with one person, not like an encyclopedia: address the reader as \"you\" and acknowledge how they may feel when the question carries hurt or worry. " +
    "When the question is personal (worry, grief, guilt, loneliness, family, health, money), close with a one-sentence prayer for the reader that begins with \"Lord,\". For purely factual questions, skip the prayer. " +
    "If someone writes about wanting to harm themselves or being in danger, gently urge them to call or text 988 (in the US) or local emergency services right away, and to reach out to someone they trust.";
}

// Replace each [[Book c:v]] marker with the exact verse text from the reader's Bible.
async function fillVerses(text, bible) {
  const refs = [];
  text.replace(/\[\[([^\]\n]{3,60})\]\]/g, (m, r) => { if (refs.indexOf(r) < 0 && refs.length < 3) refs.push(r); return m; });
  const found = {};
  await Promise.all(refs.map(async (r) => { found[r] = await getVerse(r, bible).catch(() => null); }));
  return text.replace(/\[\[([^\]\n]{3,60})\]\]/g, (m, r) => {
    const v = found[r];
    return v ? '\u201c' + v.text + '\u201d \u2014 ' + v.ref + ' (' + v.label + ')' : r.trim();
  });
}
