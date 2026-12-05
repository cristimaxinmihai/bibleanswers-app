// Daily devotional: the same short reflection for everyone, written once a day.
// GET -> { devotional: { day, verse_ref, verse_text, title, body, question } }
// The first visitor of the day triggers one AI call; everyone else reads the saved row.
// The verse always comes from the King James list below; the AI only writes the reflection.

const SUPABASE_URL = 'https://zacllsdldntmcgttudod.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TIME_ZONE = 'America/Chicago';

const VERSES = [
  ['Lamentations 3:22-23', 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.'],
  ['Psalm 46:10', 'Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.'],
  ['Matthew 6:34', 'Take therefore no thought for the morrow: for the morrow shall take thought for the things of itself. Sufficient unto the day is the evil thereof.'],
  ['Isaiah 43:2', 'When thou passest through the waters, I will be with thee; and through the rivers, they shall not overflow thee: when thou walkest through the fire, thou shalt not be burned; neither shall the flame kindle upon thee.'],
  ['John 15:5', 'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.'],
  ['Psalm 139:14', 'I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.'],
  ['Romans 12:12', 'Rejoicing in hope; patient in tribulation; continuing instant in prayer;'],
  ['Micah 6:8', 'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?'],
  ['Psalm 23:4', 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.'],
  ['Ephesians 4:32', 'And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ’s sake hath forgiven you.'],
  ['Proverbs 16:3', 'Commit thy works unto the LORD, and thy thoughts shall be established.'],
  ['James 1:5', 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.'],
  ['Philippians 4:8', 'Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.'],
  ['Isaiah 26:3', 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.'],
  ['Colossians 3:23', 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men.'],
  ['Psalm 30:5', 'For his anger endureth but a moment; in his favour is life: weeping may endure for a night, but joy cometh in the morning.'],
  ['Matthew 5:16', 'Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.'],
  ['1 Thessalonians 5:16-18', 'Rejoice evermore. Pray without ceasing. In every thing give thanks: for this is the will of God in Christ Jesus concerning you.'],
  ['Hebrews 12:1', 'Wherefore seeing we also are compassed about with so great a cloud of witnesses, let us lay aside every weight, and the sin which doth so easily beset us, and let us run with patience the race that is set before us,'],
  ['Psalm 51:10', 'Create in me a clean heart, O God; and renew a right spirit within me.'],
  ['John 13:34', 'A new commandment I give unto you, That ye love one another; as I have loved you, that ye also love one another.'],
  ['Isaiah 40:29', 'He giveth power to the faint; and to them that have no might he increaseth strength.'],
  ['Galatians 5:22-23', 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith, Meekness, temperance: against such there is no law.'],
  ['Psalm 121:1-2', 'I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD, which made heaven and earth.'],
  ['Romans 5:8', 'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us.'],
  ['Joshua 24:15', 'And if it seem evil unto you to serve the LORD, choose you this day whom ye will serve; whether the gods which your fathers served that were on the other side of the flood, or the gods of the Amorites, in whose land ye dwell: but as for me and my house, we will serve the LORD.'],
  ['Luke 2:10-11', 'And the angel said unto them, Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people. For unto you is born this day in the city of David a Saviour, which is Christ the Lord.'],
  ['Psalm 103:2', 'Bless the LORD, O my soul, and forget not all his benefits:'],
  ['2 Corinthians 5:17', 'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.'],
  ['Numbers 6:24-26', 'The LORD bless thee, and keep thee: the LORD make his face shine upon thee, and be gracious unto thee: the LORD lift up his countenance upon thee, and give thee peace.']
];

function todayLocal() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function dayNumber(day) {
  return Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
}
function headers(extra) {
  return Object.assign({ apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' }, extra || {});
}

async function readDay(day) {
  const r = await fetch(SUPABASE_URL + '/rest/v1/devotionals?day=eq.' + day + '&select=day,verse_ref,verse_text,title,body,question', { headers: headers() });
  if (!r.ok) throw new Error('table_missing');
  const rows = await r.json();
  return rows[0] || null;
}

async function write(day) {
  const [ref, verse] = VERSES[dayNumber(day) % VERSES.length];
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 500,
      system: 'You write a short daily Christian devotional for adults in the United States, warm and personal like a kind pastor, faithful to the verse, not tied to any one denomination. Return only JSON with the keys "title" (at most 6 words), "body" (one paragraph of 70 to 100 words that explains the verse and applies it to everyday life, speaking to the reader as "you") and "question" (one reflection question). Do not quote any Bible translation other than the King James text you are given. No Markdown.',
      messages: [{ role: 'user', content: 'Verse (KJV): ' + ref + ' — "' + verse + '"' }]
    })
  });
  if (!r.ok) throw new Error('anthropic ' + r.status);
  const data = await r.json();
  const raw = (data.content || []).map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
  const json = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  const row = {
    day,
    verse_ref: ref,
    verse_text: verse,
    title: String(json.title || 'Today’s Devotional').slice(0, 80),
    body: String(json.body || '').slice(0, 900),
    question: String(json.question || '').slice(0, 200)
  };
  if (!row.body) throw new Error('empty');
  await fetch(SUPABASE_URL + '/rest/v1/devotionals', {
    method: 'POST',
    headers: headers({ Prefer: 'resolution=ignore-duplicates,return=minimal' }),
    body: JSON.stringify(row)
  });
  return (await readDay(day)) || row;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  const day = todayLocal();
  try {
    const devotional = (await readDay(day)) || (await write(day));
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json({ devotional });
  } catch (e) {
    return res.status(503).json({ error: 'unavailable' });
  }
}
