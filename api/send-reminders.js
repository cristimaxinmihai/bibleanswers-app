const SUPABASE_URL = 'https://zacllsdldntmcgttudod.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const RESEND_KEY = process.env.RESEND_API_KEY;

const SITE = 'https://askbibleanswers.com/';
const FROM = 'Cristian from AskBibleAnswers <hello@askbibleanswers.com>';
const REPLY_TO = 'cristimaxinmihai@yahoo.com';

// Stripe statuses that mean "already paying" -> no more sequence emails.
const PAYING = ['active', 'trialing', 'past_due'];

// --- Verse picker -----------------------------------------------------------
// All verses are King James Version (public domain), matching the app.
// First matching entry wins, so put narrower keywords higher up.
const VERSES = [
  { keys: ['worry', 'worried', 'worrying', 'anxious', 'anxiety', 'stress', 'overwhelm'],
    ref: 'Philippians 4:6',
    text: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.' },

  { keys: ['fear', 'afraid', 'scared', 'courage'],
    ref: 'Isaiah 41:10',
    text: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee.' },

  { keys: ['forgive', 'forgiveness', 'forgiving'],
    ref: 'Ephesians 4:32',
    text: 'And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ\u2019s sake hath forgiven you.' },

  { keys: ['guilt', 'guilty', 'shame', 'ashamed', 'condemn'],
    ref: 'Romans 8:1',
    text: 'There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.' },

  { keys: ['marriage', 'married', 'husband', 'wife', 'divorce', 'spouse'],
    ref: 'Mark 10:9',
    text: 'What therefore God hath joined together, let not man put asunder.' },

  { keys: ['child', 'children', 'son', 'daughter', 'parent', 'father', 'mother', 'family'],
    ref: 'Proverbs 22:6',
    text: 'Train up a child in the way he should go: and when he is old, he will not depart from it.' },

  { keys: ['money', 'rich', 'wealth', 'debt', 'poor', 'tithe', 'giving', 'finance'],
    ref: '1 Timothy 6:10',
    text: 'For the love of money is the root of all evil: which while some coveted after, they have erred from the faith.' },

  { keys: ['work', 'job', 'career', 'business', 'employer'],
    ref: 'Colossians 3:23',
    text: 'And whatsoever ye do, do it heartily, as to the Lord, and not unto men.' },

  { keys: ['death', 'died', 'dying', 'grief', 'grieving', 'mourn', 'funeral', 'loss'],
    ref: 'Revelation 21:4',
    text: 'And God shall wipe away all tears from their eyes; and there shall be no more death, neither sorrow, nor crying.' },

  { keys: ['heaven', 'eternal life', 'afterlife', 'paradise'],
    ref: 'John 14:2',
    text: 'In my Father\u2019s house are many mansions: if it were not so, I would have told you. I go to prepare a place for you.' },

  { keys: ['hell', 'judgment', 'judgement'],
    ref: 'Hebrews 9:27',
    text: 'And as it is appointed unto men once to die, but after this the judgment.' },

  { keys: ['pray', 'prayer', 'praying'],
    ref: 'Matthew 7:7',
    text: 'Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you.' },

  { keys: ['faith', 'believe', 'belief'],
    ref: 'Hebrews 11:1',
    text: 'Now faith is the substance of things hoped for, the evidence of things not seen.' },

  { keys: ['doubt', 'doubting', 'unbelief'],
    ref: 'Mark 9:24',
    text: 'Lord, I believe; help thou mine unbelief.' },

  { keys: ['salvation', 'saved', 'born again', 'gospel', 'grace'],
    ref: 'Ephesians 2:8',
    text: 'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God.' },

  { keys: ['sin', 'sinful', 'repent', 'repentance'],
    ref: '1 John 1:9',
    text: 'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.' },

  { keys: ['temptation', 'tempted', 'addiction', 'addicted', 'habit'],
    ref: '1 Corinthians 10:13',
    text: 'God is faithful, who will not suffer you to be tempted above that ye are able; but will with the temptation also make a way to escape.' },

  { keys: ['heal', 'healing', 'sick', 'sickness', 'illness', 'disease', 'pain'],
    ref: 'Psalm 147:3',
    text: 'He healeth the broken in heart, and bindeth up their wounds.' },

  { keys: ['sad', 'sadness', 'depress', 'despair', 'hopeless', 'broken heart'],
    ref: 'Psalm 34:18',
    text: 'The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.' },

  { keys: ['lonely', 'loneliness', 'alone', 'abandoned'],
    ref: 'Deuteronomy 31:6',
    text: 'Be strong and of a good courage; he it is that doth go with thee; he will not fail thee, nor forsake thee.' },

  { keys: ['suffer', 'suffering', 'trial', 'trials', 'hardship', 'why do bad things'],
    ref: 'Romans 8:28',
    text: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },

  { keys: ['patience', 'patient', 'wait', 'waiting'],
    ref: 'Psalm 27:14',
    text: 'Wait on the LORD: be of good courage, and he shall strengthen thine heart: wait, I say, on the LORD.' },

  { keys: ['anger', 'angry', 'wrath', 'bitter'],
    ref: 'James 1:19',
    text: 'Wherefore, my beloved brethren, let every man be swift to hear, slow to speak, slow to wrath.' },

  { keys: ['pride', 'proud', 'humble', 'humility'],
    ref: 'James 4:10',
    text: 'Humble yourselves in the sight of the Lord, and he shall lift you up.' },

  { keys: ['wisdom', 'wise', 'decision', 'decide', 'choice', 'guidance'],
    ref: 'James 1:5',
    text: 'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.' },

  { keys: ['purpose', 'plan', 'will of god', 'calling', 'future'],
    ref: 'Jeremiah 29:11',
    text: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.' },

  { keys: ['trust', 'trusting'],
    ref: 'Proverbs 3:5',
    text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },

  { keys: ['hope'],
    ref: 'Romans 15:13',
    text: 'Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.' },

  { keys: ['peace', 'rest', 'calm'],
    ref: 'John 14:27',
    text: 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you.' },

  { keys: ['thank', 'thankful', 'grateful', 'gratitude', 'praise'],
    ref: '1 Thessalonians 5:18',
    text: 'In every thing give thanks: for this is the will of God in Christ Jesus concerning you.' },

  { keys: ['love', 'loving'],
    ref: '1 John 4:19',
    text: 'We love him, because he first loved us.' },

  { keys: ['friend', 'friendship', 'neighbor'],
    ref: 'Proverbs 17:17',
    text: 'A friend loveth at all times, and a brother is born for adversity.' },

  { keys: ['jesus', 'christ', 'cross', 'resurrection'],
    ref: 'John 14:6',
    text: 'I am the way, the truth, and the life: no man cometh unto the Father, but by me.' },

  { keys: ['holy spirit', 'spirit'],
    ref: 'Galatians 5:22',
    text: 'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith.' },

  { keys: ['church', 'worship', 'fellowship'],
    ref: 'Hebrews 10:25',
    text: 'Not forsaking the assembling of ourselves together, as the manner of some is; but exhorting one another.' },

  { keys: ['bible', 'scripture', 'word of god', 'read'],
    ref: '2 Timothy 3:16',
    text: 'All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness.' }
];

const FALLBACK_VERSE = {
  ref: 'Psalm 119:105',
  text: 'Thy word is a lamp unto my feet, and a light unto my path.'
};

function pickVerse(question) {
  const q = String(question || '').toLowerCase();
  for (const v of VERSES) {
    if (v.keys.some((k) => q.includes(k))) return v;
  }
  return FALLBACK_VERSE;
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
// ---------------------------------------------------------------------------

// --- Email building blocks --------------------------------------------------
function askLink(q) {
  return SITE + '?q=' + encodeURIComponent(q);
}

function button(url, label) {
  return '<p style="margin:0 0 28px">' +
    '<a href="' + url + '" style="display:inline-block;padding:12px 22px;background:#1a1a1a;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">' +
    esc(label) + '</a></p>';
}

function verseHtml(v) {
  return '<blockquote style="margin:0 0 20px;padding:14px 18px;border-left:3px solid #c9b896;background:#faf7f1">' +
    esc(v.text) +
    '<br><span style="font-size:13px;color:#777">&mdash; ' + esc(v.ref) + ' (KJV)</span>' +
    '</blockquote>';
}

function verseText(v) {
  return '"' + v.text + '"\n\u2014 ' + v.ref + ' (KJV)';
}

function wrapHtml(inner, unsubUrl) {
  return '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#222;max-width:540px">' +
    inner +
    '<p style="margin:0 0 10px;font-size:13px;color:#666">Does your church have an app? Tell your pastor about <a href="https://amenbell.com/?utm_source=askbibleanswers&utm_medium=email" style="color:#666">AmenBell</a>: announcements, prayer and live services, in every language.</p>' +
    '<p style="margin:0;font-size:12px;color:#888">AskBibleAnswers, Wheeling IL</p>' +
    '<p style="margin:4px 0 0;font-size:12px;color:#888"><a href="' + unsubUrl + '" style="color:#888">Unsubscribe</a></p>' +
    '</div>';
}

function wrapText(inner, unsubUrl) {
  return inner + '\n\nDoes your church have an app? Tell your pastor about AmenBell: https://amenbell.com/?utm_source=askbibleanswers&utm_medium=email' +
    '\n\nAskBibleAnswers, Wheeling IL\nUnsubscribe: ' + unsubUrl;
}

function p(html) {
  return '<p style="margin:0 0 16px">' + html + '</p>';
}

async function sendEmail(to, unsubUrl, mail) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + RESEND_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: FROM,
      reply_to: REPLY_TO,
      to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      headers: { 'List-Unsubscribe': '<' + unsubUrl + '>' }
    })
  });
  return r.ok;
}
// ---------------------------------------------------------------------------

// --- Follow-up sequence (emails 2-6) ----------------------------------------
// Days are counted from account creation (profiles.created_at).
// Email 1 is the "Yesterday you asked" email, sent the day after the first question.
function targetStep(ageDays) {
  if (ageDays >= 30) return 6;
  if (ageDays >= 14) return 5;
  if (ageDays >= 8) return 4;
  if (ageDays >= 6) return 3;
  if (ageDays >= 3) return 2;
  return 1;
}

const POPULAR_QUESTIONS = [
  'How do I know God hears my prayers?',
  'What does the Bible say about anxiety?',
  'How can I forgive someone who hurt me?'
];

const SEQUENCE = {
  // Day 3 - value, no selling
  2: (unsub) => {
    const v = { ref: 'Lamentations 3:22-23', text: 'It is of the LORD\u2019s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.' };
    const listHtml = POPULAR_QUESTIONS
      .map((q) => '<li style="margin:0 0 8px"><a href="' + askLink(q) + '" style="color:#1a1a1a">' + esc(q) + '</a></li>')
      .join('');
    const listText = POPULAR_QUESTIONS.map((q) => '- ' + q + ': ' + askLink(q)).join('\n');
    return {
      subject: '3 questions worth asking',
      html: wrapHtml(
        p('A verse for today:') +
        verseHtml(v) +
        p('Here are three questions many readers bring to the Bible. Tap one to see what Scripture says:') +
        '<ul style="margin:0 0 24px;padding-left:20px">' + listHtml + '</ul>' +
        button(SITE, 'Ask your own question'),
        unsub),
      text: wrapText(
        'A verse for today:\n\n' + verseText(v) + '\n\n' +
        'Here are three questions many readers bring to the Bible:\n\n' + listText + '\n\n' +
        'Ask your own question: ' + SITE,
        unsub)
    };
  },

  // Day 6 - reminder that a free question is waiting every day
  3: (unsub) => ({
    subject: 'Your free question for today is waiting',
    html: wrapHtml(
      p('Just a reminder: your AskBibleAnswers account includes 1 free question every day.') +
      p('Is there something on your heart you\u2019ve been meaning to ask?') +
      button(SITE, 'Ask a question now'),
      unsub),
    text: wrapText(
      'Just a reminder: your AskBibleAnswers account includes 1 free question every day.\n\n' +
      'Is there something on your heart you\u2019ve been meaning to ask?\n\n' +
      'Ask a question now: ' + SITE,
      unsub)
  }),

  // Day 8 - free question every day, plans for unlimited
  4: (unsub) => ({
    subject: 'Ask as many questions as you like',
    html: wrapHtml(
      p('Your AskBibleAnswers account gives you 1 free question every day, and you can read Bible verses, prayers and lessons for free, anytime.') +
      p('If you\u2019d like unlimited questions, try it free for 7 days, then <strong>$12 a month</strong> or <strong>$89 a year</strong>. Cancel anytime. You can manage your account at askbibleanswers.com.') +
      button(SITE, 'Start your free trial'),
      unsub),
    text: wrapText(
      'Your AskBibleAnswers account gives you 1 free question every day, and you can read Bible verses, prayers and lessons for free, anytime.\n\n' +
      'If you\u2019d like unlimited questions, try it free for 7 days, then $12 a month or $89 a year. Cancel anytime. You can manage your account at askbibleanswers.com.\n\n' +
      'Start your free trial: ' + SITE,
      unsub)
  }),

  // Day 14 - value + gentle invitation
  5: (unsub) => {
    const v = { ref: 'Psalm 46:1', text: 'God is our refuge and strength, a very present help in trouble.' };
    return {
      subject: 'A verse for this week',
      html: wrapHtml(
        p('A verse to carry with you this week:') +
        verseHtml(v) +
        p('Whenever you have a question about faith or life, your account is still there.') +
        button(SITE, 'Open AskBibleAnswers'),
        unsub),
      text: wrapText(
        'A verse to carry with you this week:\n\n' + verseText(v) + '\n\n' +
        'Whenever you have a question about faith or life, your account is still there.\n\n' +
        'Open AskBibleAnswers: ' + SITE,
        unsub)
    };
  },

  // Day 30 - last, personal, asks for a reply
  6: (unsub) => ({
    subject: 'One last note from Cristian',
    html: wrapHtml(
      p('Hi, this is Cristian. I built AskBibleAnswers on my own, to help people find what the Bible says about the questions they carry.') +
      p('This is the last email in this series. If the app helped you, I\u2019d love to hear how. If it didn\u2019t, I\u2019d be even more grateful to know why. Just hit reply; I read every message.') +
      p('God bless,<br>Cristian'),
      unsub),
    text: wrapText(
      'Hi, this is Cristian. I built AskBibleAnswers on my own, to help people find what the Bible says about the questions they carry.\n\n' +
      'This is the last email in this series. If the app helped you, I\u2019d love to hear how. If it didn\u2019t, I\u2019d be even more grateful to know why. Just hit reply; I read every message.\n\n' +
      'God bless,\nCristian',
      unsub)
  })
};
// ---------------------------------------------------------------------------

async function sb(path, options = {}) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    ...options,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: 'Bearer ' + SERVICE_KEY,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!res.ok) throw new Error(path + ' -> ' + res.status + ' ' + (await res.text()));
  const t = await res.text();
  return t ? JSON.parse(t) : null;
}

// Email 1: "Yesterday you asked" (unchanged behaviour)
async function sendFirstEmails() {
  const since = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
  const until = new Date(Date.now() - 0 * 3600 * 1000).toISOString();

  const msgs = await sb(
    'chat_messages?select=user_id,content,created_at&role=eq.user' +
    '&created_at=gte.' + since + '&created_at=lte.' + until +
    '&order=created_at.desc&limit=200'
  );

  const firstByUser = new Map();
  for (const m of msgs) if (!firstByUser.has(m.user_id)) firstByUser.set(m.user_id, m.content);
  if (firstByUser.size === 0) return 0;

  const ids = [...firstByUser.keys()];
  const sent = await sb('reminder_log?select=user_id&user_id=in.(' + ids.join(',') + ')');
  for (const r of sent) firstByUser.delete(r.user_id);
  if (firstByUser.size === 0) return 0;

  let count = 0;
  for (const [userId, question] of firstByUser) {
    const users = await sb('profiles?select=email,daily_email,unsubscribe_token&id=eq.' + userId);
    if (!users?.[0]?.daily_email) continue;

    const email = users?.[0]?.email;
    if (!email) continue;
    const unsubUrl = 'https://askbibleanswers.com/api/unsubscribe?token=' + users[0].unsubscribe_token;

    const raw = String(question).replace(/\s+/g, ' ').trim();
    const q = raw.length > 120 ? raw.slice(0, 120).trim() + '\u2026' : raw;
    const verse = pickVerse(raw);
    const askUrl = askLink(raw);

    const ok = await sendEmail(email, unsubUrl, {
      subject: 'More on "' + q.replace(/"/g, '\u201d') + '"',
      text: wrapText(
        'Yesterday you asked: "' + q + '"\n\n' +
        'Scripture has more to say on it:\n\n' +
        verseText(verse) + '\n\n' +
        'Ask a follow-up question: ' + askUrl,
        unsubUrl),
      html: wrapHtml(
        '<p style="margin:0 0 16px">Yesterday you asked:<br><strong>&ldquo;' + esc(q) + '&rdquo;</strong></p>' +
        '<p style="margin:0 0 12px">Scripture has more to say on it:</p>' +
        verseHtml(verse) +
        button(askUrl, 'Ask a follow-up question'),
        unsubUrl)
    });
    if (!ok) continue;

    await sb('reminder_log', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ user_id: userId, step: 1 })
    });
    count++;
  }
  return count;
}

// Emails 2-6: the follow-up sequence
async function sendSequenceEmails() {
  // At most one email per person per day.
  const cutoff = new Date(Date.now() - 20 * 3600 * 1000).toISOString();
  const logs = await sb('reminder_log?select=user_id,step,sent_at&step=lt.6&sent_at=lt.' + cutoff + '&limit=500');
  if (!logs || logs.length === 0) return 0;

  const profs = await sb(
    'profiles?select=id,email,daily_email,unsubscribe_token,subscription_status,created_at' +
    '&id=in.(' + logs.map((l) => l.user_id).join(',') + ')'
  );
  const byId = new Map((profs || []).map((p) => [p.id, p]));

  // People who get the daily encouragement email already hear from us every
  // morning, so they skip the follow-up sequence (one email a day at most).
  let encouraged = new Set();
  try {
    const enc = await sb(
      'encouragement_profiles?select=user_id&email_enabled=eq.true' +
      '&user_id=in.(' + logs.map((l) => l.user_id).join(',') + ')'
    );
    encouraged = new Set((enc || []).map((e) => e.user_id));
  } catch (e) {
    // Table not created yet: nobody is skipped.
  }

  let count = 0;
  for (const log of logs) {
    const prof = byId.get(log.user_id);
    if (!prof || !prof.email || !prof.daily_email || !prof.created_at) continue;
    if (encouraged.has(log.user_id)) continue;

    // Already paying: stop the sequence, send nothing.
    if (PAYING.includes(prof.subscription_status)) {
      await sb('reminder_log?user_id=eq.' + log.user_id, {
        method: 'PATCH',
        body: JSON.stringify({ step: 6 })
      });
      continue;
    }

    const ageDays = (Date.now() - new Date(prof.created_at).getTime()) / 86400000;
    // Accounts older than the sequence (old test accounts etc.) get nothing.
    if (ageDays > 31) continue;
    const target = targetStep(ageDays);
    if (target <= log.step) continue;

    const unsubUrl = 'https://askbibleanswers.com/api/unsubscribe?token=' + prof.unsubscribe_token;
    const ok = await sendEmail(prof.email, unsubUrl, SEQUENCE[target](unsubUrl));
    if (!ok) continue;

    await sb('reminder_log?user_id=eq.' + log.user_id, {
      method: 'PATCH',
      body: JSON.stringify({ step: target, sent_at: new Date().toISOString() })
    });
    count++;
  }
  return count;
}

// --- Gift / family Premium ending soon -------------------------------------
// One email 30 days before a gift or family year ends, one more 7 days before.
// Skipped for people who already pay for their own subscription.
const FAMILY_RENEW_URL = 'https://buy.stripe.com/00w8wQ1da21Gd2b7do7Re02';
function grantMail(days, isFamilyBuyer, endDate) {
  const when = endDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
  const url = isFamilyBuyer ? FAMILY_RENEW_URL : SITE;
  const label = isFamilyBuyer ? 'Renew the family plan' : 'Keep Premium';
  const subject = days > 7 ? 'A gentle reminder: your Premium year ends in 30 days' : 'One more week of your AskBibleAnswers Premium';
  const lead = isFamilyBuyer
    ? 'Thank you for sharing AskBibleAnswers with your family this year. It has been a joy to walk alongside each of you. Just a gentle note: your family plan ends on ' + when + '. If it has been a blessing, you can renew it in a minute and everyone keeps Premium.'
    : 'Thank you for spending this year with AskBibleAnswers. It has been a joy to be part of your time in God\u2019s Word. Just a gentle note: your year of Premium ends on ' + when + '. If you would like to keep asking up to 50 questions a day, you can continue in a minute.';
  const after = 'And if now is not the right time, that is perfectly okay. Your account simply goes back to the free plan, and the daily verse, prayers, puzzle and reading plans stay free for you.';
  const v = { ref: 'Lamentations 3:22-23', text: 'It is of the LORD\u2019s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.' };
  return {
    subject,
    url,
    html: p('Hi,') + p(esc(lead)) + button(url, label) + p(esc(after)) + verseHtml(v) + p('With you in prayer,<br>Cristian'),
    text: 'Hi,\n\n' + lead + '\n\n' + label + ': ' + url + '\n\n' + after + '\n\n' + verseText(v) + '\n\nWith you in prayer,\nCristian'
  };
}

async function sendGrantExpiryEmails() {
  const now = Date.now();
  const in30 = new Date(now + 30 * 86400000).toISOString();
  let grants;
  try {
    grants = await sb('premium_grants?select=id,email,source,purchaser_email,expires_at,reminded_30,reminded_7' +
      '&expires_at=gt.' + encodeURIComponent(new Date(now).toISOString()) + '&expires_at=lte.' + encodeURIComponent(in30) + '&order=expires_at.asc&limit=200');
  } catch (e) {
    return 0; // reminder columns not created yet
  }
  let sent = 0;
  const done = {};
  for (const g of grants || []) {
    const daysLeft = (new Date(g.expires_at).getTime() - now) / 86400000;
    const step = daysLeft <= 7 ? (g.reminded_7 ? null : '7') : (g.reminded_30 ? null : '30');
    if (!step) continue;
    const email = String(g.email || '').toLowerCase();
    if (done[email + step]) continue;
    done[email + step] = true;
    const profs = await sb('profiles?select=subscription_status,unsubscribe_token&email=eq.' + encodeURIComponent(email) + '&limit=1').catch(() => []);
    const prof = profs && profs[0];
    const mark = step === '7' ? { reminded_7: new Date().toISOString(), reminded_30: g.reminded_30 || new Date().toISOString() } : { reminded_30: new Date().toISOString() };
    if (prof && PAYING.includes(prof.subscription_status)) {
      await sb('premium_grants?id=eq.' + g.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(mark) });
      continue;
    }
    const isFamilyBuyer = g.source === 'family' && g.purchaser_email && String(g.purchaser_email).toLowerCase() === email;
    const mail = grantMail(step === '7' ? 7 : 30, isFamilyBuyer, new Date(g.expires_at));
    const unsubUrl = prof && prof.unsubscribe_token ? 'https://askbibleanswers.com/api/unsubscribe?token=' + prof.unsubscribe_token : SITE;
    if (await sendEmail(email, unsubUrl, mail)) {
      sent++;
      await sb('premium_grants?id=eq.' + g.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(mark) });
    }
  }
  return sent;
}

export default async function handler(req, res) {
  if (req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const first = await sendFirstEmails();
    const sequence = await sendSequenceEmails();
    const giftEnding = await sendGrantExpiryEmails();
    return res.status(200).json({ sent: first, sequence, giftEnding });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
