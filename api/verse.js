// GET /api/verse?ref=John%203:16&t=bsb -> { ref, text, label }
// Used by the verse cards on the home page when someone picks a Bible other than the KJV.
import { getVerse, pickBible } from './_bible.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  const ref = String((req.query && req.query.ref) || '').slice(0, 60);
  const t = pickBible(req.query && req.query.t);
  const verse = await getVerse(ref, t);
  if (!verse) return res.status(404).json({ error: 'not_found' });
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).json(verse);
}
