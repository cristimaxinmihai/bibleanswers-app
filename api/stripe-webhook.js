// api/stripe-webhook.js
// Primeste evenimente de la Stripe si actualizeaza tabelul profiles din Supabase.

const SUPABASE_URL = 'https://zacllsdldntmcgttudod.supabase.co';
// Premium Plus price. Keep in sync with api/_plans.js and api/create-checkout-session.js.
const PLUS_PRICE_ID = 'price_1UjT25Jc0oLZr7dspJj6eiX1';

const STRIPE_KEY =
  process.env.STRIPE_SECRET_KEY ||
  process.env.STRIPE_API_KEY ||
  process.env.STRIPE_SECRET;

async function stripeGet(path) {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    headers: { Authorization: 'Bearer ' + STRIPE_KEY },
  });
  if (!r.ok) {
    console.error('stripe get failed', path, r.status);
    return null;
  }
  return r.json();
}

async function updateProfile(filter, fields) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(SUPABASE_URL + '/rest/v1/profiles?' + filter, {
    method: 'PATCH',
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(fields),
  });
  const rows = await r.json().catch(() => null);
  console.log('profiles patch', filter, r.status, JSON.stringify(rows));
  return Array.isArray(rows) && rows.length > 0;
}

function periodEnd(sub) {
  const item = sub.items && sub.items.data && sub.items.data[0];
  const secs = sub.current_period_end || (item && item.current_period_end);
  return secs ? new Date(secs * 1000).toISOString() : null;
}

async function saveSubscription(sub, userIdHint) {
  const userId =
    userIdHint || (sub.metadata && sub.metadata.supabase_user_id) || null;
  const customerId = typeof sub.customer === 'string' ? sub.customer : null;

  const item = sub.items && sub.items.data && sub.items.data[0];
  const priceId = item && item.price && item.price.id;
  const fields = {
    subscription_status: sub.status,
    current_period_end: periodEnd(sub),
    // Premium Plus has a bigger daily limit (see api/_plans.js)
    plan: PLUS_PRICE_ID && priceId === PLUS_PRICE_ID ? 'plus' : 'premium',
  };
  if (customerId) fields.stripe_customer_id = customerId;

  if (userId) {
    const ok = await updateProfile('id=eq.' + userId, fields);
    if (ok) return true;
  }
  if (customerId) {
    return updateProfile('stripe_customer_id=eq.' + customerId, fields);
  }
  console.error('no user id and no customer id on', sub.id);
  return false;
}


// Gift and family Premium: a one-time payment whose custom fields hold the recipients' emails.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function saveGrants(session) {
  const emails = [];
  (session.custom_fields || []).forEach((f) => {
    const v = f && f.text && f.text.value ? String(f.text.value).trim().toLowerCase() : '';
    if (EMAIL_RE.test(v)) emails.push(v);
  });
  const items = await stripeGet('checkout/sessions/' + session.id + '/line_items');
  const name = items && items.data && items.data[0] ? String(items.data[0].description || '') : '';
  const isFamily = /family/i.test(name);
  if (!isFamily && !/gift/i.test(name)) return;
  const buyer = session.customer_details && session.customer_details.email ? session.customer_details.email.trim().toLowerCase() : null;
  // The family buyer always counts as one of the 4 people, even if no other emails were filled in.
  if (isFamily && buyer && EMAIL_RE.test(buyer)) emails.unshift(buyer);
  if (!emails.length) return;
  const unique = emails.filter((e, i) => emails.indexOf(e) === i).slice(0, isFamily ? 4 : 1);
  const expires = new Date(Date.now() + 366 * 86400000).toISOString();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(SUPABASE_URL + '/rest/v1/premium_grants', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify(unique.map((email) => ({ email, source: isFamily ? 'family' : 'gift', purchaser_email: buyer, stripe_session: session.id, expires_at: expires }))),
  });
  console.log('premium grants', session.id, r.status, unique.length);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!STRIPE_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('missing env vars');
    res.status(500).json({ error: 'Server not configured' });
    return;
  }

  try {
    const posted = req.body || {};
    const eventId = posted.id;
    if (typeof eventId !== 'string' || eventId.indexOf('evt_') !== 0) {
      res.status(400).json({ error: 'Not a Stripe event' });
      return;
    }

    // Sursa de adevar: reluam evenimentul direct de la Stripe.
    // Un POST falsificat nu trece, pentru ca id-ul lui nu exista in contul nostru.
    const event = await stripeGet('events/' + eventId);
    if (!event || !event.type) {
      res.status(400).json({ error: 'Event not found in Stripe' });
      return;
    }

    const obj = event.data.object;

    if (event.type === 'checkout.session.completed') {
      const userId =
        obj.client_reference_id ||
        (obj.metadata && obj.metadata.supabase_user_id) ||
        null;
      if (obj.subscription) {
        const sub = await stripeGet('subscriptions/' + obj.subscription);
        if (sub) await saveSubscription(sub, userId);
      }
      if (obj.mode === 'payment' && obj.payment_status === 'paid') {
        await saveGrants(obj);
      }
    } else if (
      event.type === 'customer.subscription.updated' ||
      event.type === 'customer.subscription.deleted'
    ) {
      await saveSubscription(obj, null);
    } else {
      console.log('ignored event', event.type);
    }

    res.status(200).json({ received: true });
  } catch (e) {
    console.error('webhook error', e);
    res.status(200).json({ received: true });
  }
};
