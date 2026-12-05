// Daily 9:16 short for TikTok / Reels / Shorts.  node make.js [YYYY-MM-DD] [outDir]
// Three scenes: hook question -> KJV verse -> "ask your own question" with the site.
// Real typography on painted backgrounds (no AI images), no music: add a sound in the app.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const day = process.argv[2] || new Date().toISOString().slice(0, 10);
const out = process.argv[3] || path.join(__dirname, 'out');
fs.mkdirSync(out, { recursive: true });
const topics = JSON.parse(fs.readFileSync(path.join(__dirname, 'topics.json'), 'utf8'));
const n = Math.floor(Date.parse(day + 'T12:00:00Z') / 86400000);
const t = topics[n % topics.length];
// Six warm palettes, so consecutive days look different: [sky top, sky mid, glow, hills far, hills near]
const PAL = [
  ['#2b1d3a', '#c2674a', '#ffd08a', '#5a3a4a', '#2a1c26'],
  ['#14243d', '#3f6c8e', '#ffe1a8', '#24405a', '#122236'],
  ['#3a2414', '#b8743a', '#ffe3a3', '#6b4526', '#2e1d10'],
  ['#1d2a22', '#6f8f6a', '#fff0c2', '#3d5643', '#1b2a20'],
  ['#2a1a2e', '#a3506a', '#ffc9a0', '#56304a', '#24142a'],
  ['#10202e', '#5e88a8', '#fff4d6', '#2f4c66', '#14263a']
][n % 6];

const W = 1080, H = 1920, FPS = 30;
const base = `<style>
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
body{font-family:'Inter',sans-serif;color:#fff;background:linear-gradient(180deg,${PAL[0]} 0%,${PAL[1]} 58%,${PAL[2]} 78%,${PAL[3]} 100%);position:relative}
.glow{position:absolute;left:50%;top:820px;width:1000px;height:1000px;margin-left:-500px;border-radius:50%;background:radial-gradient(circle,${PAL[2]}ee 0%,${PAL[2]}66 22%,transparent 62%)}
svg.hills{position:absolute;left:0;bottom:0}
/* TikTok safe zone: top bar ~260px, right rail ~180px, caption area at the bottom */
.wrap{position:absolute;left:120px;right:190px;top:330px;text-align:center}
.serif{font-family:'Crimson Text',serif}
.shadow{text-shadow:0 4px 28px rgba(0,0,0,.45)}
.brand{position:absolute;top:330px;left:120px;right:190px;text-align:center;font-weight:600;font-size:38px;letter-spacing:.5px;opacity:.92}
</style>
<div class="glow"></div>
<svg class="hills" width="${W}" height="760" viewBox="0 0 1080 760"><path d="M0 330 C180 250 330 300 500 260 C700 210 860 300 1080 240 L1080 760 L0 760Z" fill="${PAL[3]}" opacity=".9"/><path d="M0 470 C220 400 400 470 600 420 C800 370 930 440 1080 400 L1080 760 L0 760Z" fill="${PAL[4]}"/></svg>
<div class="brand shadow">📖 AskBibleAnswers</div>`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const vsize = t.verse.length > 190 ? 58 : t.verse.length > 130 ? 66 : t.verse.length > 80 ? 76 : 90;
const scenes = [
  { name: 's1', dur: 2.6, html: `${base}<div class="wrap" style="top:640px"><div class="serif shadow" style="font-size:120px;line-height:1.08;font-weight:600">${esc(t.hook)}</div><div class="shadow" style="margin-top:56px;font-size:46px;opacity:.95">Here’s what God says 👇</div></div>` },
  { name: 's2', dur: Math.min(8, 3.2 + t.verse.split(' ').length / 4.2), html: `${base}<div class="wrap" style="top:500px"><div class="serif shadow" style="font-size:${vsize}px;line-height:1.28;font-weight:600">“${esc(t.verse)}”</div><div class="shadow" style="margin-top:50px;font-size:46px;font-weight:600;color:#ffe6b0">${esc(t.ref)} (KJV)</div></div>` },
  { name: 's3', dur: 3.6, html: `${base}<div class="wrap" style="top:480px"><div class="serif shadow" style="font-size:88px;line-height:1.12;font-weight:600">Ask the Bible anything.</div><div style="margin:56px auto 0;max-width:700px;background:rgba(255,255,255,.94);color:#2b2118;border-radius:36px;padding:34px 40px;font-size:42px;line-height:1.3;text-align:left;box-shadow:0 18px 50px rgba(0,0,0,.3)">💬 ${esc(t.q)}</div><div class="shadow" style="margin-top:46px;font-size:40px;opacity:.95">6 Bibles: King James, Catholic & more</div><div style="display:inline-block;margin-top:50px;background:#c8893a;color:#fff;font-weight:700;font-size:46px;padding:24px 44px;border-radius:999px;box-shadow:0 14px 40px rgba(0,0,0,.3)">askbibleanswers.com</div><div class="shadow" style="margin-top:26px;font-size:38px;opacity:.9">Free to start</div></div>` }
];

(async () => {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'aba-video-'));
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const files = [];
  for (const s of scenes) {
    await page.setContent('<!doctype html><meta charset="utf-8">' + s.html);
    await page.evaluate(() => document.fonts.ready);
    const png = path.join(tmp, s.name + '.png');
    await page.screenshot({ path: png });
    const mp4 = path.join(tmp, s.name + '.mp4'), part = path.join(tmp, s.name + '.part.mp4');
    const D = s.dur.toFixed(2), fo = (s.dur - 0.3).toFixed(2);
    // Gentle push-in: grow 5% over the scene and keep the centre.
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', png, '-vf',
      `loop=-1:1,trim=duration=${D},scale=w='trunc(${W}*(1+0.05*t/${D})/2)*2':h='trunc(${H}*(1+0.05*t/${D})/2)*2':eval=frame,crop=${W}:${H},setsar=1,fade=t=in:st=0:d=0.35,fade=t=out:st=${fo}:d=0.3,format=yuv420p`,
      '-r', String(FPS), '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', part]);
    fs.renameSync(part, mp4);
    files.push(mp4);
    if (s.name === 's2') fs.copyFileSync(png, path.join(out, day + '-frame.png'));
  }
  await b.close();
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join('\n'));
  const final = path.join(out, `AskBibleAnswers-${day}.mp4`);
  // Silent AAC track so every app accepts the file; add a sound inside TikTok/Instagram.
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest', '-c:v', 'copy', '-c:a', 'aac', '-movflags', '+faststart', final]);
  const caption = `${t.hook} ${t.ref} 🙏\n\nAsk your own question free at askbibleanswers.com\n\n#bibleverse #jesus #christian #faith #prayer #god #biblestudy #christiantiktok`;
  fs.writeFileSync(path.join(out, `AskBibleAnswers-${day}-caption.txt`), caption);
  console.log(final);
})();
