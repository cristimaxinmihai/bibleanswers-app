// POST /api/upgrade-plan  (Authorization: Bearer <Supabase token>)
// Moves the signed-in user's current Stripe subscription to Premium Plus.
// Stripe charges the prorated difference right away; no second subscription is created.
import { PLUS_PRICE_ID } from './_plans.js';

const SUPABASE_URL = 'https://zacllsdldntmcgttudod.supabase.co';

async function stripe(path, method, params) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: method || 'GET',
    headers: { Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params ? params.toString() : undefined
  });
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok, d };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  if (!PLUS_PRICE_ID || !process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'not_available' });

  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  const u = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + token } });
  if (!token || !u.ok) return res.status(401).json({ error: 'sign_in_required' });
  const user = await u.json();

  const pr = await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + user.id + '&select=stripe_customer_id', {
    headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY }
  });
  const rows = pr.ok ? await pr.json() : [];
  const customer = rows[0] && rows[0].stripe_customer_id;
  if (!customer) return res.status(400).json({ error: 'no_subscription' });

  const list = await stripe('subscriptions?status=all&limit=10&customer=' + encodeURIComponent(customer));
  const sub = (list.d.data || []).find((s) => s.status === 'active' || s.status === 'trialing');
  if (!sub) return res.status(400).json({ error: 'no_subscription' });
  const item = sub.items.data[0];
  if (item.price.id === PLUS_PRICE_ID) return res.status(200).json({ ok: true, already: true });

  const p = new URLSearchParams();
  p.append('items[0][id]', item.id);
  p.append('items[0][price]', PLUS_PRICE_ID);
  p.append('proration_behavior', 'always_invoice');
  p.append('payment_behavior', 'error_if_incomplete');
  if (sub.status === 'trialing') p.append('trial_end', 'now');
  const up = await stripe('subscriptions/' + sub.id, 'POST', p);
  if (!up.ok) return res.status(402).json({ error: 'payment_failed', message: up.d.error && up.d.error.message });

  await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + user.id, {
    method: 'PATCH',
    headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ plan: 'plus', subscription_status: up.d.status })
  });
  return res.status(200).json({ ok: true });
}
