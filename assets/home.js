/* ==========================================================
   AskBibleAnswers – warm home page features.
   Everything here is free to run: no AI calls, no database.
   Personal things (streak, plan progress, prayer journal) are
   kept on this device in localStorage.
   Relies on globals from index.html: sb, currentUser,
   searchAndRun, sendAiQuestion, aiConversation.
   ========================================================== */
(function () {
    'use strict';

    // ---- Settings you can change ----
    // App Store link of "Bible Word Search: Daily Verse". Paste the real link here
    // (App Store Connect -> the app -> App Information -> View on App Store).
    var WORDSEARCH_APP_URL = 'https://apps.apple.com/us/app/bible-word-search-daily-verse/id6841104865';
    // Stripe Payment Link for "Support AskBibleAnswers" (customer chooses amount).
    // Leave empty to hide the button.
    var SUPPORT_URL = 'https://buy.stripe.com/14A5kE096dKo6DNdBM7Re00';

    // Payment links for a gift year and the family plan (website only). Empty = hidden.
    var GIFT_URL = 'https://buy.stripe.com/cNi9AU4pmbCgbY7btE7Re01';
    var FAMILY_URL = 'https://buy.stripe.com/00w8wQ1da21Gd2b7do7Re02';

    var IN_APP = !!window.Capacitor;
    var $ = function (id) { return document.getElementById(id); };

    // ---------- safe storage ----------
    function load(key, fallback) {
        try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    }
    function save(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
        if (window.abaSyncSoon && /^aba(Streak|Plan-|PrayerJournal|Log|Quiz-|WallBlocked|Bible$)/.test(key)) window.abaSyncSoon();
    }
    function esc(s) {
        return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ---------- local calendar ----------
    function dayKey(d) {
        d = d || new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function dayOfYear(d) {
        d = d || new Date();
        return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
    }
    function daysBetween(a, b) {
        var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
        return Math.round((new Date(pb[0], pb[1] - 1, pb[2]) - new Date(pa[0], pa[1] - 1, pa[2])) / 86400000);
    }

    // =========================================================
    // VERSES (King James Version, public domain)
    // =========================================================
    var VERSES = [
        ['Jeremiah 29:11', 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.'],
        ['Isaiah 41:10', 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.'],
        ['Philippians 4:13', 'I can do all things through Christ which strengtheneth me.'],
        ['Psalm 23:1', 'The LORD is my shepherd; I shall not want.'],
        ['Matthew 11:28', 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.'],
        ['John 3:16', 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.'],
        ['Romans 8:28', 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.'],
        ['Proverbs 3:5-6', 'Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.'],
        ['Joshua 1:9', 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.'],
        ['Psalm 46:1', 'God is our refuge and strength, a very present help in trouble.'],
        ['Isaiah 40:31', 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.'],
        ['1 Peter 5:7', 'Casting all your care upon him; for he careth for you.'],
        ['Psalm 34:18', 'The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.'],
        ['Lamentations 3:22-23', 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.'],
        ['John 14:27', 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.'],
        ['Psalm 118:24', 'This is the day which the LORD hath made; we will rejoice and be glad in it.'],
        ['2 Corinthians 12:9', 'And he said unto me, My grace is sufficient for thee: for my strength is made perfect in weakness.'],
        ['Psalm 119:105', 'Thy word is a lamp unto my feet, and a light unto my path.'],
        ['Romans 15:13', 'Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.'],
        ['Deuteronomy 31:6', 'Be strong and of a good courage, fear not, nor be afraid of them: for the LORD thy God, he it is that doth go with thee; he will not fail thee, nor forsake thee.'],
        ['Psalm 27:1', 'The LORD is my light and my salvation; whom shall I fear? the LORD is the strength of my life; of whom shall I be afraid?'],
        ['Matthew 6:34', 'Take therefore no thought for the morrow: for the morrow shall take thought for the things of itself. Sufficient unto the day is the evil thereof.'],
        ['Psalm 37:4', 'Delight thyself also in the LORD; and he shall give thee the desires of thine heart.'],
        ['1 John 4:19', 'We love him, because he first loved us.'],
        ['Psalm 55:22', 'Cast thy burden upon the LORD, and he shall sustain thee: he shall never suffer the righteous to be moved.'],
        ['Zephaniah 3:17', 'The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy; he will rest in his love, he will joy over thee with singing.'],
        ['Micah 6:8', 'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?'],
        ['Galatians 6:9', 'And let us not be weary in well doing: for in due season we shall reap, if we faint not.'],
        ['Psalm 121:1-2', 'I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD, which made heaven and earth.'],
        ['Psalm 147:3', 'He healeth the broken in heart, and bindeth up their wounds.'],
        ['Romans 8:38-39', 'For I am persuaded, that neither death, nor life, nor angels, nor principalities, nor powers, nor things present, nor things to come, nor height, nor depth, nor any other creature, shall be able to separate us from the love of God, which is in Christ Jesus our Lord.']
    ];
    var todayVerse = VERSES[dayOfYear() % VERSES.length];

    // =========================================================
    // STREAK (one day counts when you do something meaningful)
    // =========================================================
    var STREAK_KEY = 'abaStreak';
    function getStreak() {
        var s = load(STREAK_KEY, { count: 0, last: null, best: 0 });
        // A missed day breaks the streak.
        if (s.last && daysBetween(s.last, dayKey()) > 1) s.count = 0;
        return s;
    }
    var MILESTONES = { 3: 'Three days in a row. Keep going!', 7: 'A whole week with God’s Word. Well done!', 14: 'Two weeks strong!', 30: 'Thirty days! What a faithful month.', 100: 'One hundred days. Praise God!' };
    function logActivity(kind) {
        var log = load('abaLog', {});
        var today = dayKey();
        log[today] = log[today] || {};
        log[today][kind] = (log[today][kind] || 0) + 1;
        // Keep about two months.
        Object.keys(log).forEach(function (d) { if (daysBetween(d, today) > 62) delete log[d]; });
        save('abaLog', log);
    }
    function markActive(kind) {
        logActivity(kind || 'visit');
        var s = getStreak();
        var today = dayKey();
        if (s.last === today) { if (window.renderWeek) renderWeek(); return; }
        s.count = s.last && daysBetween(s.last, today) === 1 ? s.count + 1 : 1;
        s.last = today;
        s.best = Math.max(s.best || 0, s.count);
        save(STREAK_KEY, s);
        renderGreeting();
        if (window.renderWeek) renderWeek();
        if (MILESTONES[s.count]) {
            var chip = $('streakChip');
            if (chip) {
                chip.title = MILESTONES[s.count];
                var sub = chip.querySelector('.streak-sub');
                if (sub) sub.textContent = MILESTONES[s.count];
            }
        }
    }
    window.markActive = markActive;

    // =========================================================
    // GREETING
    // =========================================================
    function firstName() {
        try {
            var u = window.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
            var n = u && u.user_metadata && u.user_metadata.first_name;
            return n ? String(n).trim().split(/\s+/)[0].slice(0, 30) : '';
        } catch (e) { return ''; }
    }
    function renderGreeting() {
        var el = $('greeting');
        if (!el) return;
        var h = new Date().getHours();
        var part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
        var name = firstName();
        el.innerHTML = name ? part + ', <strong>' + esc(name) + '</strong>' : part;
        var s = getStreak();
        var chip = $('streakChip');
        if (!chip) return;
        var doneToday = s.last === dayKey();
        chip.classList.toggle('lit', s.count > 0);
        if (s.count > 0) {
            chip.innerHTML = '🔥 ' + s.count + '-day streak <span class="streak-sub">' +
                (doneToday ? '· today done' : '· keep it going today') + '</span>';
        } else {
            chip.innerHTML = '🌱 Start your streak <span class="streak-sub">· read, pray or ask today</span>';
        }
    }

    // =========================================================
    // BIBLE CHOICE: five public-domain Bibles. Verse cards show the
    // chosen one; the KJV text written in this file is the fallback.
    // =========================================================
    var BIBLES = [
        ['kjv', 'KJV', 'King James Version'],
        ['dra', 'Douay-Rheims', 'Douay-Rheims (Catholic)'],
        ['bsb', 'BSB', 'Berean Standard Bible (modern)'],
        ['web', 'WEB', 'World English Bible (modern)'],
        ['asv', 'ASV', 'American Standard Version (1901)'],
        ['bbe', 'BBE', 'Bible in Basic English (simple)']
    ];
    function getBible() {
        var b = load('abaBible', 'kjv');
        return BIBLES.some(function (x) { return x[0] === b; }) ? b : 'kjv';
    }
    window.abaBible = getBible;
    var verseCache = load('abaVerseCache', {});
    // cb(text, ref, label) runs once with the KJV text, then again if another Bible's text arrives.
    function bibleVerse(ref, kjvText, cb) {
        var t = getBible();
        cb(kjvText, ref, 'KJV');
        if (t === 'kjv') return;
        var key = t + '|' + ref;
        var hit = verseCache[key];
        if (hit) { cb(hit.text, hit.ref, hit.label); return; }
        fetch('https://askbibleanswers.com/api/verse?t=' + t + '&ref=' + encodeURIComponent(ref))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (v) {
                if (!v || !v.text || getBible() !== t) return;
                verseCache[key] = v;
                var keys = Object.keys(verseCache);
                if (keys.length > 80) delete verseCache[keys[0]];
                try { localStorage.setItem('abaVerseCache', JSON.stringify(verseCache)); } catch (e) {}
                cb(v.text, v.ref, v.label);
            }).catch(function () {});
    }
    window.abaBibleVerse = bibleVerse;
    var bibleListeners = [];
    function onBibleChange(fn) { bibleListeners.push(fn); }
    var BIBLE_CHIP = { kjv: 'King James', bsb: 'Berean', web: 'World English', asv: 'American Standard', bbe: 'Basic English', dra: 'Catholic' };
    var BIBLE_HINT = {
        kjv: 'King James Version: the classic 1611 wording, loved by generations.',
        dra: 'Douay-Rheims: the traditional Catholic Bible, with Tobit, Wisdom and Maccabees.',
        bsb: 'Berean Standard Bible: modern, clear and close to the original languages.',
        web: 'World English Bible: modern, easy-to-read English.',
        asv: 'American Standard Version: a careful word-for-word translation from 1901.',
        bbe: 'Bible in Basic English: very simple words, great for new readers and kids.'
    };
    function setupBiblePicker() {
        var box = $('bibleChips');
        if (!box) return;
        // The chips are already in index.html (no jump on load); build them only if missing.
        if (!box.querySelector('.bible-chip')) box.innerHTML = BIBLES.map(function (b) {
            return '<button type="button" class="bible-chip" role="radio" data-bible="' + b[0] + '" title="' + esc(b[2]) + '">' + BIBLE_CHIP[b[0]] + '</button>';
        }).join('');
        var show = function () {
            var t = getBible();
            box.querySelectorAll('.bible-chip').forEach(function (c) {
                var on = c.dataset.bible === t;
                c.classList.toggle('on', on);
                c.setAttribute('aria-checked', on ? 'true' : 'false');
            });
            var b = BIBLES.filter(function (x) { return x[0] === t; })[0];
            var n = $('bibleName'); if (n) n.textContent = b[2];
            var h = $('bibleHint');
            var chosen = false;
            try { chosen = !!localStorage.getItem('abaBible'); } catch (e) {}
            if (h && chosen) h.textContent = BIBLE_HINT[t];
        };
        show();
        box.addEventListener('click', function (e) {
            var c = e.target.closest('.bible-chip');
            if (!c || c.dataset.bible === getBible()) return;
            save('abaBible', c.dataset.bible);
            show();
            bibleListeners.forEach(function (fn) { try { fn(); } catch (err) {} });
            if (window.gtag) gtag('event', 'bible_pick', { bible: c.dataset.bible });
        });
        window.abaBibleRefresh = show;
    }

    // =========================================================
    // TODAY: verse, prayer, puzzle, encouragement
    // =========================================================
    var shownVerse = null;
    function renderToday() {
        bibleVerse(todayVerse[0], todayVerse[1], function (text, ref, label) {
            shownVerse = { text: text, ref: ref, label: label };
            $('todayVerseText').textContent = '“' + text + '”';
            $('todayVerseRef').textContent = ref + ' (' + label + ')';
        });
        var p = typeof getDailyPrayer === 'function' ? getDailyPrayer() : null;
        if (p) {
            $('todayPrayerTitle').textContent = p.title;
            $('todayPrayerText').textContent = p.text;
        }
    }

    // Share the verse as a picture (Instagram, WhatsApp, Facebook...)
    function wrapLines(ctx, text, maxWidth) {
        var words = text.split(' '), lines = [], line = '';
        words.forEach(function (w) {
            var test = line ? line + ' ' + w : w;
            if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else { line = test; }
        });
        if (line) lines.push(line);
        return lines;
    }
    async function verseImageBlob() {
        try { if (document.fonts && document.fonts.load) await document.fonts.load('600 52px Lora'); } catch (e) {}
        var W = 1080, H = 1350;
        var c = document.createElement('canvas');
        c.width = W; c.height = H;
        var ctx = c.getContext('2d');
        var g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#fbd9a6'); g.addColorStop(0.5, '#fcecd6'); g.addColorStop(1, '#fbf6ee');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(W / 2, 250, 150, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3a2a16';
        ctx.textAlign = 'center';
        var sv = shownVerse || { text: todayVerse[1], ref: todayVerse[0], label: 'KJV' };
        var size = sv.text.length > 230 ? 40 : sv.text.length > 170 ? 46 : sv.text.length > 110 ? 54 : 62;
        ctx.font = '600 ' + size + 'px Lora, Georgia, serif';
        var lines = wrapLines(ctx, '“' + sv.text + '”', W - 200);
        var lh = size * 1.42;
        var y = H / 2 - (lines.length * lh) / 2 + size * 0.4;
        lines.forEach(function (l, i) { ctx.fillText(l, W / 2, y + i * lh); });
        ctx.font = '600 38px Lora, Georgia, serif';
        ctx.fillStyle = '#9a6a1f';
        ctx.fillText(sv.ref + ' (' + sv.label + ')', W / 2, y + lines.length * lh + 50);
        ctx.font = '500 32px -apple-system, Segoe UI, Roboto, sans-serif';
        ctx.fillStyle = '#6b5a44';
        ctx.fillText('askbibleanswers.com', W / 2, H - 80);
        return new Promise(function (resolve) { c.toBlob(resolve, 'image/png'); });
    }
    async function shareVerseImage() {
        markActive('verse');
        var btn = $('shareVerseBtn');
        if (btn) btn.disabled = true;
        try {
            var blob = await verseImageBlob();
            var file = new File([blob], 'verse-of-the-day.png', { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: 'Verse of the Day', text: todayVerse[0] + ' – askbibleanswers.com' });
            } else {
                var a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'verse-of-the-day.png';
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
            }
        } catch (e) { /* cancelled */ }
        if (btn) btn.disabled = false;
    }

    // =========================================================
    // "What's on your heart today?" – free, prepared encouragements
    // =========================================================
    var MOODS = [
        { key: 'anxious', label: '😟 Anxious', ref: 'Philippians 4:6-7', verse: 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God. And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.', msg: 'You do not have to carry tomorrow today. Name your worry to God, one thing at a time, and let His peace stand guard over your heart.' },
        { key: 'lonely', label: '😔 Lonely', ref: 'Hebrews 13:5', verse: 'For he hath said, I will never leave thee, nor forsake thee.', msg: 'Even in a quiet house, you are not alone. God has not stepped away from you, and He sees every long evening.' },
        { key: 'sad', label: '😢 Sad or grieving', ref: 'Psalm 34:18', verse: 'The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.', msg: 'Your tears are not a sign of weak faith. God draws closest to the brokenhearted, and He is close to you right now.' },
        { key: 'tired', label: '😴 Tired', ref: 'Matthew 11:28', verse: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.', msg: 'Rest is not something you have to earn. Jesus invites you to bring Him the weight you are carrying and simply rest.' },
        { key: 'afraid', label: '😨 Afraid', ref: 'Isaiah 41:10', verse: 'Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.', msg: 'Whatever is in front of you, you will not face it alone. God promises strength for today and His hand to hold you up.' },
        { key: 'guilty', label: '😞 Guilty', ref: '1 John 1:9', verse: 'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.', msg: 'Your story is not over. Bring it honestly to God; His forgiveness is faithful, and He makes things clean again.' },
        { key: 'money', label: '💸 Money worries', ref: 'Philippians 4:19', verse: 'But my God shall supply all your need according to his riches in glory by Christ Jesus.', msg: 'Bills feel loud, but they do not have the last word. Take the next wise step, and trust God with what you cannot control.' },
        { key: 'grateful', label: '🙏 Grateful', ref: 'Psalm 118:24', verse: 'This is the day which the LORD hath made; we will rejoice and be glad in it.', msg: 'What a gift to notice God’s goodness today. Thank Him by name for one thing, and carry that joy into someone else’s day.' },
        { key: 'hopeful', label: '🌅 Hopeful', ref: 'Romans 15:13', verse: 'Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.', msg: 'Hold on to that hope. It is not wishful thinking; it rests on a God who keeps His promises.' }
    ];
    var lastMood = null;
    function showMoodVerse() {
        if (!lastMood) return;
        bibleVerse(lastMood.ref, lastMood.verse, function (text, ref, label) {
            $('moodVerse').textContent = '“' + text + '”';
            $('moodRef').textContent = ref + ' (' + label + ')';
        });
    }
    function renderMoods() {
        var grid = $('moodGrid');
        if (!grid) return;
        grid.innerHTML = MOODS.map(function (m) {
            return '<button type="button" class="mood-btn" aria-pressed="false" data-mood="' + m.key + '">' + m.label + '</button>';
        }).join('');
        grid.addEventListener('click', function (e) {
            var b = e.target.closest('.mood-btn');
            if (!b) return;
            grid.querySelectorAll('.mood-btn').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
            var m = MOODS.filter(function (x) { return x.key === b.dataset.mood; })[0];
            $('moodMsg').textContent = m.msg;
            lastMood = m;
            showMoodVerse();
            $('moodResult').hidden = false;
            $('moodAskBtn').dataset.q = 'I feel ' + b.textContent.replace(/^[^A-Za-z]+/, '').toLowerCase() + '. What does the Bible say to me?';
            markActive('mood');
            if (window.gtag) gtag('event', 'mood_pick', { mood: m.key });
        });
        $('moodAskBtn').addEventListener('click', function () {
            askInChat(this.dataset.q || 'What does the Bible say to me today?');
        });
        $('moodEncBtn').addEventListener('click', function () {
            var box = $('encourageBox');
            if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }

    function askInChat(q) {
        var input = $('aiInput'), box = $('aiChatBox');
        if (!input || !box) return;
        input.value = q;
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(function () { if (typeof sendAiQuestion === 'function') sendAiQuestion(); }, 450);
    }
    window.askInChat = askInChat;

    // =========================================================
    // Starter questions under the ask box + Clear only when needed
    // =========================================================
    var STARTERS = ['Verse for anxiety', 'Why does God allow suffering?', 'Prayer for my family', 'How do I forgive someone?'];
    function renderStarters() {
        var el = $('starterChips');
        if (!el) return;
        el.innerHTML = STARTERS.map(function (q) {
            return '<button type="button" class="starter-chip" data-q="' + esc(q) + '">' + esc(q) + '</button>';
        }).join('');
        el.addEventListener('click', function (e) {
            var b = e.target.closest('.starter-chip');
            if (!b) return;
            var input = $('aiInput');
            input.value = b.dataset.q;
            if (typeof sendAiQuestion === 'function') sendAiQuestion();
        });
    }
    function syncChatChrome() {
        var msgs = $('aiMessages');
        var has = !!(msgs && msgs.children.length);
        var clear = $('aiClearBtn');
        if (clear) clear.hidden = !has;
        var chips = $('starterChips');
        if (chips) chips.hidden = has;
    }

    // =========================================================
    // DAILY MINI WORD SEARCH
    // =========================================================
    var WORD_SETS = [
        ['GRACE', 'FAITH', 'HOPE', 'LOVE', 'PEACE'],
        ['JESUS', 'CROSS', 'SAVIOR', 'LAMB', 'KING'],
        ['PSALM', 'PRAISE', 'SING', 'HARP', 'JOY'],
        ['MOSES', 'EGYPT', 'MANNA', 'SINAI', 'SEA'],
        ['DAVID', 'GOLIATH', 'SLING', 'STONE', 'KING'],
        ['NOAH', 'ARK', 'DOVE', 'FLOOD', 'RAIN'],
        ['MARY', 'JOSEPH', 'MANGER', 'STAR', 'INN'],
        ['RUTH', 'NAOMI', 'BOAZ', 'FIELD', 'GRAIN'],
        ['PAUL', 'LETTER', 'ROME', 'CHURCH', 'GRACE'],
        ['PETER', 'BOAT', 'NET', 'FISH', 'ROCK'],
        ['LIGHT', 'WORD', 'LAMP', 'PATH', 'TRUTH'],
        ['PRAYER', 'AMEN', 'FATHER', 'BREAD', 'WILL'],
        ['ABRAHAM', 'SARAH', 'ISAAC', 'STARS', 'SAND'],
        ['DANIEL', 'LIONS', 'DEN', 'KING', 'FAITH'],
        ['JONAH', 'WHALE', 'NINEVEH', 'SHIP', 'SEA'],
        ['ESTHER', 'QUEEN', 'BRAVE', 'FEAST', 'KING']
    ];
    var WS_SIZE = 8;
    function rng(seed) {
        return function () {
            seed |= 0; seed = seed + 0x6D2B79F5 | 0;
            var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function buildPuzzle(words, seed) {
        var rand = rng(seed);
        for (var attempt = 0; attempt < 60; attempt++) {
            var grid = [], placed = [], ok = true;
            for (var r = 0; r < WS_SIZE; r++) { grid.push(new Array(WS_SIZE).fill('')); }
            var dirs = [[0, 1], [1, 0], [1, 1]];
            for (var w = 0; w < words.length && ok; w++) {
                var word = words[w], done = false;
                for (var t = 0; t < 200 && !done; t++) {
                    var d = dirs[Math.floor(rand() * dirs.length)];
                    var maxR = WS_SIZE - (d[0] ? word.length : 1), maxC = WS_SIZE - (d[1] ? word.length : 1);
                    if (maxR < 0 || maxC < 0) continue;
                    var r0 = Math.floor(rand() * (maxR + 1)), c0 = Math.floor(rand() * (maxC + 1));
                    var fits = true;
                    for (var i = 0; i < word.length; i++) {
                        var ch = grid[r0 + d[0] * i][c0 + d[1] * i];
                        if (ch && ch !== word[i]) { fits = false; break; }
                    }
                    if (!fits) continue;
                    var cells = [];
                    for (var j = 0; j < word.length; j++) {
                        grid[r0 + d[0] * j][c0 + d[1] * j] = word[j];
                        cells.push((r0 + d[0] * j) * WS_SIZE + (c0 + d[1] * j));
                    }
                    placed.push({ word: word, cells: cells });
                    done = true;
                }
                if (!done) ok = false;
            }
            if (!ok) continue;
            var abc = 'ABCDEFGHIJKLMNOPRSTUVWY';
            for (var rr = 0; rr < WS_SIZE; rr++) for (var cc = 0; cc < WS_SIZE; cc++) {
                if (!grid[rr][cc]) grid[rr][cc] = abc[Math.floor(rand() * abc.length)];
            }
            return { grid: grid, placed: placed };
        }
        return null;
    }
    function renderPuzzle() {
        var host = $('wsGrid');
        if (!host) return;
        var seed = Number(dayKey().replace(/-/g, ''));
        var words = WORD_SETS[dayOfYear() % WORD_SETS.length].filter(function (w) { return w.length <= WS_SIZE; });
        // Words repeat inside a set (e.g. KING) only once.
        words = words.filter(function (w, i) { return words.indexOf(w) === i; });
        var puzzle = buildPuzzle(words, seed);
        if (!puzzle) { $('wsCard').hidden = true; return; }
        var progressKey = 'abaPuzzle-' + dayKey();
        var found = load(progressKey, []);
        var start = null;

        host.innerHTML = '';
        puzzle.grid.forEach(function (row, r) {
            row.forEach(function (ch, c) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'ws-cell';
                b.textContent = ch;
                b.dataset.i = r * WS_SIZE + c;
                b.setAttribute('aria-label', ch + ', row ' + (r + 1) + ', column ' + (c + 1));
                host.appendChild(b);
            });
        });
        var cells = host.children;

        function paint() {
            Array.prototype.forEach.call(cells, function (el) { el.classList.remove('found', 'sel'); });
            puzzle.placed.forEach(function (p) {
                if (found.indexOf(p.word) !== -1) p.cells.forEach(function (i) { cells[i].classList.add('found'); });
            });
            if (start !== null) cells[start].classList.add('sel');
            $('wsWords').innerHTML = puzzle.placed.map(function (p) {
                return '<span class="ws-word' + (found.indexOf(p.word) !== -1 ? ' done' : '') + '">' + p.word + '</span>';
            }).join('');
            var left = puzzle.placed.length - found.length;
            $('wsStatus').textContent = left === 0
                ? '🎉 You found them all! Come back tomorrow for a new puzzle.'
                : 'Tap the first letter, then the last letter of a word. ' + left + ' to go.';
        }
        function lineCells(a, b) {
            var ra = Math.floor(a / WS_SIZE), ca = a % WS_SIZE, rb = Math.floor(b / WS_SIZE), cb = b % WS_SIZE;
            var dr = Math.sign(rb - ra), dc = Math.sign(cb - ca);
            var len = Math.max(Math.abs(rb - ra), Math.abs(cb - ca)) + 1;
            if (!(ra === rb || ca === cb || Math.abs(rb - ra) === Math.abs(cb - ca))) return null;
            var out = [];
            for (var i = 0; i < len; i++) out.push((ra + dr * i) * WS_SIZE + (ca + dc * i));
            return out;
        }
        host.addEventListener('click', function (e) {
            var b = e.target.closest('.ws-cell');
            if (!b) return;
            var i = Number(b.dataset.i);
            if (start === null) { start = i; paint(); return; }
            if (start === i) { start = null; paint(); return; }
            var line = lineCells(start, i);
            start = null;
            if (line) {
                var key = line.join(','), rev = line.slice().reverse().join(',');
                puzzle.placed.forEach(function (p) {
                    var pk = p.cells.join(',');
                    if ((pk === key || pk === rev) && found.indexOf(p.word) === -1) {
                        found.push(p.word);
                        save(progressKey, found);
                        markActive('puzzle');
                        if (found.length === puzzle.placed.length && window.gtag) gtag('event', 'puzzle_complete');
                    }
                });
            }
            paint();
        });
        paint();
        var link = $('wsAppLink');
        if (link) link.href = WORDSEARCH_APP_URL;
    }

    // =========================================================
    // READING PLAN (Advent in December, Psalms the rest of the year)
    // =========================================================
    var ADVENT = [
        ['Isaiah 9:2-7', 'A great light', 'isaiah-9'],
        ['Isaiah 7:14', 'Immanuel, God with us', 'isaiah-7'],
        ['Micah 5:2', 'Out of Bethlehem', 'micah-5'],
        ['Isaiah 40:1-5', 'Comfort ye my people', 'isaiah-40'],
        ['Isaiah 11:1-5', 'A rod out of Jesse', 'isaiah-11'],
        ['Jeremiah 23:5-6', 'The righteous Branch', 'jeremiah-23'],
        ['Malachi 3:1', 'My messenger', 'malachi-3'],
        ['Luke 1:5-25', 'A promise to Zacharias', 'luke-1'],
        ['Luke 1:26-38', 'The angel visits Mary', 'luke-1'],
        ['Luke 1:39-56', 'Mary’s song', 'luke-1'],
        ['Luke 1:57-80', 'John is born', 'luke-1'],
        ['Matthew 1:18-25', 'Joseph trusts God', 'matthew-1'],
        ['John 1:1-14', 'The Word became flesh', 'john-1'],
        ['Isaiah 53:1-6', 'The suffering servant', 'isaiah-53'],
        ['Galatians 4:4-7', 'In the fulness of time', 'galatians-4'],
        ['Philippians 2:5-11', 'He humbled himself', 'philippians-2'],
        ['Hebrews 1:1-4', 'God hath spoken by his Son', 'hebrews-1'],
        ['Colossians 1:15-20', 'The image of the invisible God', 'colossians-1'],
        ['Isaiah 60:1-3', 'Arise, shine', 'isaiah-60'],
        ['Luke 2:1-7', 'No room in the inn', 'luke-2'],
        ['Luke 2:8-14', 'Good tidings of great joy', 'luke-2'],
        ['Luke 2:15-20', 'The shepherds go to see', 'luke-2'],
        ['Matthew 2:1-12', 'Wise men follow the star', 'matthew-2'],
        ['Luke 2:25-38', 'Simeon and Anna', 'luke-2'],
        ['Luke 2:10-11', 'Unto you a Saviour is born', 'luke-2']
    ];
    var PSALMS_PLAN = [
        ['Psalm 23', 'The LORD is my shepherd', 'psalm-23'],
        ['Psalm 27', 'Whom shall I fear?', 'psalm-27'],
        ['Psalm 34', 'Near to the brokenhearted', 'psalm-34'],
        ['Psalm 46', 'Be still, and know', 'psalm-46'],
        ['Psalm 91', 'Under his wings', 'psalm-91'],
        ['Psalm 121', 'My help cometh from the LORD', 'psalm-121'],
        ['Psalm 139', 'Fearfully and wonderfully made', 'psalm-139']
    ];
    // Holy Week: Palm Sunday to Easter Sunday.
    var HOLY_WEEK = [
        ['Matthew 21:1-11', 'Palm Sunday: the King comes', 'matthew-21'],
        ['Mark 11:15-19', 'Jesus cleanses the temple', 'mark-11'],
        ['John 12:20-36', 'The hour is come', 'john-12'],
        ['Mark 14:1-11', 'Anointed at Bethany', 'mark-14'],
        ['John 13:1-17', 'Maundy Thursday: he washes their feet', 'john-13'],
        ['John 19:16-30', 'Good Friday: It is finished', 'john-19'],
        ['Matthew 27:57-66', 'Holy Saturday: the sealed tomb', 'matthew-27'],
        ['Matthew 28:1-10', 'Easter: He is risen', 'matthew-28']
    ];
    // Easter Sunday (Gregorian calendar), as a local Date.
    function easterDate(y) {
        var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
        var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
        var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
        var m = Math.floor((a + 11 * h + 22 * l) / 451);
        var month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(y, month - 1, day);
    }
    // The plan switches by itself with the season:
    // Advent Dec 1-25, Holy Week from Palm Sunday to a week after Easter, Psalms the rest of the year.
    function currentPlan(now) {
        if (now.getMonth() === 11 && now.getDate() <= 25) {
            return { dated: true, plan: ADVENT, id: 'advent-' + now.getFullYear(), idx: now.getDate() - 1,
                title: 'Advent: The Road to Christmas', sub: '25 short readings, one for each day of December until Christmas.',
                dayLabel: function (i) { return ' \u00B7 December ' + (i + 1); } };
        }
        var easter = easterDate(now.getFullYear());
        var palm = new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() - 7);
        var fromPalm = daysBetween(dayKey(palm), dayKey(now));
        if (fromPalm >= 0 && fromPalm <= 14) {
            return { dated: true, plan: HOLY_WEEK, id: 'holyweek-' + now.getFullYear(), idx: Math.min(fromPalm, HOLY_WEEK.length - 1),
                title: 'Holy Week: The Road to Easter', sub: '8 readings from Palm Sunday to the empty tomb.',
                dayLabel: function () { return ''; } };
        }
        return { dated: false, plan: PSALMS_PLAN, id: 'psalms7', title: 'Psalms for Anxious Days',
            sub: '7 days, one Psalm a day, for when your heart feels heavy.', dayLabel: function () { return ''; } };
    }
    function renderPlan() {
        var now = window.__abaNow ? new Date(window.__abaNow) : new Date();
        var cur = currentPlan(now);
        var plan = cur.plan, planId = cur.id, title = cur.title, sub = cur.sub;
        var isAdvent = cur.dated;
        var state = load('abaPlan-' + planId, { done: [], started: dayKey() });
        var todayIdx = isAdvent ? cur.idx : 0;
        // In the 7-day Psalms plan, "today" is the first reading not yet done.
        if (!isAdvent) {
            for (var k = 0; k < plan.length; k++) { if (state.done.indexOf(k) === -1) { todayIdx = k; break; } }
        }
        $('planTitle').textContent = title;
        $('planSub').textContent = sub;
        var pct = Math.round((state.done.length / plan.length) * 100);
        $('planBar').style.width = pct + '%';
        $('planMeta').textContent = state.done.length + ' of ' + plan.length + ' days read';
        var item = plan[todayIdx];
        var doneToday = state.done.indexOf(todayIdx) !== -1;
        $('planToday').innerHTML =
            '<div class="plan-day">Day ' + (todayIdx + 1) + cur.dayLabel(todayIdx) + '</div>' +
            '<div class="plan-title">' + esc(item[1]) + '</div>' +
            '<div><a href="/' + item[2] + '/">Read ' + esc(item[0]) + ' (KJV) →</a></div>';
        var btn = $('planDoneBtn');
        btn.textContent = doneToday ? '✓ Read today' : 'Mark today as read';
        btn.disabled = doneToday;
        btn.onclick = function () {
            if (state.done.indexOf(todayIdx) === -1) state.done.push(todayIdx);
            save('abaPlan-' + planId, state);
            markActive('plan');
            if (window.gtag) gtag('event', 'plan_day_read', { plan: planId, day: todayIdx + 1 });
            renderPlan();
        };
        $('planDays').innerHTML = plan.map(function (_, i) {
            var cls = 'plan-dot' + (state.done.indexOf(i) !== -1 ? ' done' : '') + (i === todayIdx ? ' today' : '');
            return '<span class="' + cls + '" title="Day ' + (i + 1) + '">' + (i + 1) + '</span>';
        }).join('');
    }

    // =========================================================
    // PRAYER JOURNAL + MY ANSWERED PRAYERS (kept on this device)
    // =========================================================
    var PJ_KEY = 'abaPrayerJournal';
    var pjView = 'open';
    function fmtDate(iso) {
        try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; }
    }
    function renderJournal() {
        var list = load(PJ_KEY, []);
        var open = list.filter(function (p) { return !p.answeredAt; });
        var answered = list.filter(function (p) { return p.answeredAt; });
        $('pjTabOpen').textContent = 'Praying for (' + open.length + ')';
        $('pjTabAnswered').textContent = 'My Answered Prayers (' + answered.length + ')';
        $('pjTabOpen').setAttribute('aria-pressed', pjView === 'open' ? 'true' : 'false');
        $('pjTabAnswered').setAttribute('aria-pressed', pjView === 'answered' ? 'true' : 'false');
        var shown = pjView === 'open' ? open : answered;
        var ul = $('pjList');
        if (!shown.length) {
            ul.innerHTML = '<li class="pj-empty">' + (pjView === 'open'
                ? 'Write down what you are praying for. When you feel God has answered, mark it, and look back on His faithfulness here.'
                : 'Prayers you mark as answered will gather here, a record of God’s faithfulness in your life.') + '</li>';
            return;
        }
        ul.innerHTML = shown.slice().reverse().map(function (p) {
            var date = p.answeredAt ? 'Answered ' + fmtDate(p.answeredAt) + ' · prayed since ' + fmtDate(p.createdAt) : 'Since ' + fmtDate(p.createdAt);
            return '<li class="pj-item' + (p.answeredAt ? ' answered' : '') + '" data-id="' + p.id + '">' +
                '<div class="pj-text">' + esc(p.text) + '<span class="pj-date">' + date + '</span></div>' +
                (p.answeredAt ? '<button type="button" class="pj-act" data-act="reopen">Still praying</button>'
                              : '<button type="button" class="pj-act" data-act="answer">Mark as answered</button>') +
                '<button type="button" class="pj-act pj-del" data-act="delete" aria-label="Delete">✕</button></li>';
        }).join('');
    }
    function setupJournal() {
        if (!$('pjForm')) return;
        $('pjForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var input = $('pjInput');
            var text = input.value.trim().slice(0, 280);
            if (!text) return;
            var list = load(PJ_KEY, []);
            list.push({ id: Date.now().toString(36), text: text, createdAt: new Date().toISOString(), answeredAt: null });
            save(PJ_KEY, list);
            input.value = '';
            pjView = 'open';
            markActive('journal');
            renderJournal();
        });
        $('pjTabOpen').onclick = function () { pjView = 'open'; renderJournal(); };
        $('pjTabAnswered').onclick = function () { pjView = 'answered'; renderJournal(); };
        $('pjList').addEventListener('click', function (e) {
            var b = e.target.closest('.pj-act');
            if (!b) return;
            var id = b.closest('.pj-item').dataset.id;
            var list = load(PJ_KEY, []);
            if (b.dataset.act === 'delete') {
                if (!confirm('Remove this prayer from your journal?')) return;
                list = list.filter(function (p) { return p.id !== id; });
            } else {
                list.forEach(function (p) {
                    if (p.id === id) p.answeredAt = b.dataset.act === 'answer' ? new Date().toISOString() : null;
                });
                if (b.dataset.act === 'answer') { markActive('answered'); pjView = 'answered'; }
            }
            save(PJ_KEY, list);
            renderJournal();
        });
        renderJournal();
    }

    // =========================================================
    // SHARING: friend, pastor
    // =========================================================
    async function shareLink(kind) {
        var url = 'https://askbibleanswers.com/';
        var text = kind === 'pastor'
            ? 'Pastor, I have been using AskBibleAnswers for daily verses, prayers and honest answers from Scripture (KJV). I thought it might bless our church family too.'
              + (IN_APP ? '' : ' The same team also makes AmenBell (amenbell.com), an app for churches with announcements and prayer requests in every member\'s language.')
            : 'I have been using AskBibleAnswers for a daily verse, prayer and answers from the Bible. Thought you might like it too.';
        if (window.gtag) gtag('event', 'share_' + kind);
        if (navigator.share) {
            try { await navigator.share({ title: 'AskBibleAnswers', text: text, url: url }); return; } catch (e) { return; }
        }
        if (kind === 'pastor') {
            location.href = 'mailto:?subject=' + encodeURIComponent('A Bible app for our church') + '&body=' + encodeURIComponent(text + '\n\n' + url);
            return;
        }
        try { await navigator.clipboard.writeText(text + ' ' + url); alert('Link copied. Paste it in a message to a friend.'); }
        catch (e) { prompt('Copy this link:', url); }
    }

    // =========================================================
    // SUPPORT (website only – never inside the iOS app)
    // =========================================================
    function setupSupport() {
        var btn = $('supportBtn');
        if (!btn) return;
        [['giftLink', GIFT_URL], ['familyLink', FAMILY_URL]].forEach(function (p) {
            var a = $(p[0]); if (a) { if (p[1] && !IN_APP) { a.href = p[1]; a.hidden = false; } else { a.hidden = true; } }
        });
        if (/[?&]gift=sent/.test(location.search)) {
            var t = $('giftThanks'); if (t) { t.hidden = false; setTimeout(function () { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 600); }
        }
        document.querySelectorAll('.support-link').forEach(function (a) {
            if (SUPPORT_URL && !IN_APP) { a.href = SUPPORT_URL; a.hidden = false; } else { a.hidden = true; }
        });
        if (IN_APP) { var n = $('supportNote'); if (n) n.hidden = true; }
    }


    // =========================================================
    // DAILY BIBLE QUIZ (3 questions a day, same for everyone)
    // =========================================================
    var QUIZ = [
        ['Who built the ark?', ['Noah', 'Moses', 'Abraham'], 0, 'Genesis 6:14'],
        ['How many days and nights did it rain during the flood?', ['Seven', 'Forty', 'Twelve'], 1, 'Genesis 7:12'],
        ['Who was swallowed by a great fish?', ['Elijah', 'Jonah', 'Peter'], 1, 'Jonah 1:17'],
        ['In which town was Jesus born?', ['Nazareth', 'Jerusalem', 'Bethlehem'], 2, 'Luke 2:4-7'],
        ['What is the first book of the Bible?', ['Genesis', 'Exodus', 'Matthew'], 0, 'Genesis 1:1'],
        ['Who led Israel out of Egypt?', ['Joshua', 'Moses', 'David'], 1, 'Exodus 3:10'],
        ['How many apostles did Jesus choose?', ['Seven', 'Ten', 'Twelve'], 2, 'Luke 6:13'],
        ['Who defeated Goliath?', ['Saul', 'David', 'Samson'], 1, '1 Samuel 17:50'],
        ['What did God create on the first day?', ['Light', 'The animals', 'The sea'], 0, 'Genesis 1:3-5'],
        ['Who was thrown into the den of lions?', ['Daniel', 'Joseph', 'Jeremiah'], 0, 'Daniel 6:16'],
        ['Which disciple denied Jesus three times?', ['John', 'Thomas', 'Peter'], 2, 'Luke 22:61'],
        ['What is the last book of the Bible?', ['Jude', 'Revelation', 'Acts'], 1, 'Revelation 22:21'],
        ['In which river was Jesus baptized?', ['The Jordan', 'The Nile', 'The Euphrates'], 0, 'Mark 1:9'],
        ['Who was Ruth’s mother-in-law?', ['Naomi', 'Sarah', 'Hannah'], 0, 'Ruth 1:4'],
        ['What was Paul called before his conversion?', ['Simon', 'Saul', 'Silas'], 1, 'Acts 13:9'],
        ['Who was the first king of Israel?', ['David', 'Solomon', 'Saul'], 2, '1 Samuel 10:1'],
        ['What did Jesus turn water into at Cana?', ['Wine', 'Oil', 'Milk'], 0, 'John 2:9'],
        ['On which mountain did Moses receive the Ten Commandments?', ['Mount Sinai', 'Mount Carmel', 'Mount Zion'], 0, 'Exodus 19:20'],
        ['Who wrote many of the Psalms?', ['Solomon', 'David', 'Isaiah'], 1, 'Psalm 23 (title)'],
        ['Which king asked God for wisdom?', ['Solomon', 'Hezekiah', 'Josiah'], 0, '1 Kings 3:9'],
        ['Who was Abraham’s wife?', ['Rebekah', 'Rachel', 'Sarah'], 2, 'Genesis 17:15'],
        ['How many books are in the Protestant Bible?', ['66', '73', '39'], 0, 'Old Testament 39 + New Testament 27'],
        ['Who was sold into Egypt by his brothers?', ['Benjamin', 'Joseph', 'Judah'], 1, 'Genesis 37:28'],
        ['Which sea did the Israelites cross on dry ground?', ['The Dead Sea', 'The Red Sea', 'The Sea of Galilee'], 1, 'Exodus 14:21-22']
    ];
    function renderQuiz() {
        var host = $('quizBody');
        if (!host) return;
        var start = (dayOfYear() * 3) % QUIZ.length;
        var items = [0, 1, 2].map(function (k) { return QUIZ[(start + k) % QUIZ.length]; });
        var key = 'abaQuiz-' + dayKey();
        var answers = load(key, {});
        host.innerHTML = items.map(function (q, i) {
            var picked = answers[i];
            return '<div class="quiz-q"><p class="quiz-text">' + (i + 1) + '. ' + esc(q[0]) + '</p><div class="quiz-opts">' +
                q[1].map(function (o, j) {
                    var cls = 'quiz-opt';
                    if (picked !== undefined) { if (j === q[2]) cls += ' right'; else if (j === picked) cls += ' wrong'; }
                    return '<button type="button" class="' + cls + '" data-q="' + i + '" data-o="' + j + '"' + (picked !== undefined ? ' disabled' : '') + '>' + esc(o) + '</button>';
                }).join('') + '</div>' +
                (picked !== undefined ? '<p class="quiz-ref">' + (picked === q[2] ? '✓ Right! ' : 'The answer is ' + esc(q[1][q[2]]) + '. ') + esc(q[3]) + '</p>' : '') +
                '</div>';
        }).join('');
        var done = Object.keys(answers).length;
        var score = items.filter(function (q, i) { return answers[i] === q[2]; }).length;
        $('quizStatus').textContent = done === 3 ? 'You got ' + score + ' of 3 today. New questions tomorrow!' : '';
        host.onclick = function (e) {
            var b = e.target.closest('.quiz-opt');
            if (!b || b.disabled) return;
            answers[b.dataset.q] = Number(b.dataset.o);
            save(key, answers);
            markActive('quiz');
            renderQuiz();
        };
    }

    // =========================================================
    // YOUR WEEK + BADGES
    // =========================================================
    function earnedBadges() {
        var s = getStreak();
        var log = load('abaLog', {});
        var totals = {};
        Object.keys(log).forEach(function (d) { Object.keys(log[d]).forEach(function (k) { totals[k] = (totals[k] || 0) + log[d][k]; }); });
        var answered = load(PJ_KEY, []).filter(function (p) { return p.answeredAt; }).length;
        var best = s.best || 0;
        var list = [
            [best >= 3, '🔥', '3-day streak'],
            [best >= 7, '🌟', '7-day streak'],
            [best >= 30, '👑', '30-day streak'],
            [(totals.question || 0) >= 10, '💬', '10 questions'],
            [(totals.plan || 0) >= 7, '📖', '7 readings'],
            [(totals.quiz || 0) >= 9, '🏆', 'Quiz regular'],
            [answered >= 1, '🙌', 'Answered prayer']
        ];
        return list.filter(function (b) { return b[0]; });
    }
    function renderWeek() {
        var card = $('weekCard');
        if (!card) return;
        var log = load('abaLog', {});
        var today = dayKey();
        var days = 0, t = {};
        Object.keys(log).forEach(function (d) {
            if (daysBetween(d, today) <= 6) {
                days++;
                Object.keys(log[d]).forEach(function (k) { t[k] = (t[k] || 0) + log[d][k]; });
            }
        });
        if (typeof renderJourney === 'function') renderJourney();
        if (!days) { card.hidden = true; return; }
        card.hidden = false;
        var parts = [];
        if (t.question) parts.push(t.question + ' question' + (t.question > 1 ? 's' : '') + ' asked');
        if (t.plan) parts.push(t.plan + ' reading' + (t.plan > 1 ? 's' : ''));
        if (t.prayer) parts.push(t.prayer + ' prayer' + (t.prayer > 1 ? 's' : '') + ' prayed');
        if (t.puzzle) parts.push(t.puzzle + ' puzzle word' + (t.puzzle > 1 ? 's' : '') + ' found');
        if (t.quiz) parts.push(t.quiz + ' quiz answer' + (t.quiz > 1 ? 's' : ''));
        $('weekText').textContent = 'This week you showed up on ' + days + ' of 7 days' + (parts.length ? ': ' + parts.join(', ') + '.' : '.') +
            ' Your streak is ' + getStreak().count + (getStreak().count === 1 ? ' day.' : ' days.');
        var badges = earnedBadges();
        $('weekBadges').innerHTML = badges.length
            ? badges.map(function (b) { return '<span class="badge">' + b[1] + ' ' + b[2] + '</span>'; }).join('')
            : '<span class="badge muted">🌱 Your first badge comes at a 3-day streak</span>';
    }
    window.renderWeek = renderWeek;

    // =========================================================
    // TODAY'S JOURNEY: four small steps, checked off as you go
    // =========================================================
    var JOURNEY = [
        { key: 'verse', icon: '\uD83D\uDCD6', name: 'Read', kinds: ['verse', 'read', 'plan'], target: 'todayVerseCard' },
        { key: 'pray', icon: '\uD83D\uDE4F', name: 'Pray', kinds: ['prayer', 'journal', 'answered'], target: 'todayPrayerTitle' },
        { key: 'puzzle', icon: '\uD83E\uDDE9', name: 'Puzzle', kinds: ['puzzle'], target: 'wsCard' },
        { key: 'quiz', icon: '\uD83E\uDDE0', name: 'Quiz', kinds: ['quiz'], target: 'quizCard' }
    ];
    function renderJourney() {
        var host = $('journeySteps');
        if (!host) return;
        var today = load('abaLog', {})[dayKey()] || {};
        var done = 0;
        host.innerHTML = JOURNEY.map(function (st) {
            var ok = st.kinds.some(function (k) { return today[k]; });
            if (ok) done++;
            return '<button type="button" class="journey-step' + (ok ? ' done' : '') + '" data-target="' + st.target + '">' +
                '<span class="j-icon">' + (ok ? '\u2713' : st.icon) + '</span><span class="j-name">' + st.name + '</span></button>';
        }).join('');
        $('journeyCount').textContent = done + ' of ' + JOURNEY.length;
        var j = $('journey');
        var msg = j.querySelector('.journey-done');
        if (done === JOURNEY.length && !msg) {
            msg = document.createElement('p'); msg.className = 'journey-done';
            msg.textContent = '\u2728 Well done! You walked with God today. See you tomorrow.';
            j.appendChild(msg);
        } else if (done < JOURNEY.length && msg) { msg.remove(); }
    }
    function setupJourney() {
        var host = $('journeySteps');
        if (!host) return;
        host.addEventListener('click', function (e) {
            var b = e.target.closest('.journey-step');
            if (!b) return;
            var t = $(b.dataset.target);
            var card = t && (t.closest('.today-card') || t);
            if (!card) return;
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            card.classList.remove('pulse'); void card.offsetWidth; card.classList.add('pulse');
        });
        renderJourney();
    }

    // Cards fade in gently as they scroll into view.
    function setupReveal() {
        if (!('IntersectionObserver' in window)) return;
        var els = document.querySelectorAll('.today-card, .warm-card, .topic-card, .journey');
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
        }, { rootMargin: '0px 0px -40px 0px' });
        els.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.top < window.innerHeight) return; // already on screen: no animation
            el.classList.add('reveal');
            io.observe(el);
        });
    }

    // =========================================================
    // DAILY DEVOTIONAL (same for everyone, written once a day)
    // =========================================================
    var lastDevo = null;
    function showDevoVerse() {
        if (!lastDevo) return;
        bibleVerse(lastDevo.verse_ref, lastDevo.verse_text, function (text, ref, label) {
            $('devoVerse').textContent = '“' + text + '”';
            $('devoRef').textContent = ref + ' (' + label + ')';
        });
    }
    function loadDevotional() {
        var card = $('devoCard');
        if (!card) return;
        fetch('https://askbibleanswers.com/api/devotional').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
            var v = d && d.devotional;
            if (!v) return;
            $('devoTitle').textContent = v.title;
            lastDevo = v;
            showDevoVerse();
            $('devoBody').textContent = v.body;
            $('devoQuestion').textContent = v.question;
            card.hidden = false;
        }).catch(function () {});
        $('devoReadBtn').onclick = function () { markActive('read'); this.textContent = '✓ Read today'; this.disabled = true; };
    }

    // =========================================================
    // PRAYER WALL
    // =========================================================
    var WALL_API = 'https://askbibleanswers.com/api/prayer-wall';
    function wallClientId() {
        try { return localStorage.getItem('baClientId') || ''; } catch (e) { return ''; }
    }
    async function authToken() {
        try { var r = await sb.auth.getSession(); return r.data.session ? r.data.session.access_token : null; } catch (e) { return null; }
    }
    function timeAgo(iso) {
        var m = Math.max(1, Math.round((Date.now() - new Date(iso)) / 60000));
        if (m < 60) return m + ' min ago';
        var h = Math.round(m / 60); if (h < 24) return h + ' h ago';
        var d = Math.round(h / 24); return d + (d === 1 ? ' day ago' : ' days ago');
    }
    var wallCache = [];
    function renderWall(list) {
        wallCache = list;
        var prayed = load('abaWallPrayed', []);
        var blocked = load('abaWallBlocked', []);
        var hidden = 0;
        list = list.filter(function (r) { if (r.author && blocked.indexOf(r.author) !== -1) { hidden++; return false; } return true; });
        var bn = $('wallBlockedNote');
        if (bn) {
            bn.hidden = !hidden && !blocked.length;
            bn.innerHTML = blocked.length ? 'You blocked ' + blocked.length + (blocked.length === 1 ? ' person' : ' people') + '. <button type="button" class="wall-report" id="wallUnblock">Unblock all</button>' : '';
        }
        $('wallList').innerHTML = list.length ? list.map(function (r) {
            var did = prayed.indexOf(r.id) !== -1;
            return '<li class="wall-item" data-id="' + r.id + '"><p class="wall-body">' + esc(r.body) + '</p>' +
                '<div class="wall-meta"><span>' + esc(r.display_name) + ' · ' + timeAgo(r.created_at) + '</span>' +
                '<button type="button" class="wall-pray' + (did ? ' done' : '') + '" data-act="prayed"' + (did ? ' disabled' : '') + '>🙏 ' + (did ? 'Prayed' : 'I prayed') + ' · ' + r.prayed_count + '</button>' +
                '<button type="button" class="wall-report" data-act="report">Report</button>' +
                (r.author ? '<button type="button" class="wall-report" data-act="block" data-author="' + esc(r.author) + '">Block</button>' : '') +
                '</div></li>';
        }).join('') : '<li class="pj-empty">Be the first to share a prayer request.</li>';
    }
    function loadWall() {
        var card = $('wallCard');
        if (!card) return;
        fetch(WALL_API).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
            if (!d) return;
            card.hidden = false;
            renderWall(d.requests || []);
        }).catch(function () {});
        $('wallList').addEventListener('click', async function (e) {
            var b = e.target.closest('button[data-act]');
            if (!b) return;
            if (b.dataset.act === 'block') {
                if (!confirm('Block this person? You will no longer see their prayer requests on this device and account.')) return;
                var bl = load('abaWallBlocked', []);
                if (bl.indexOf(b.dataset.author) === -1) bl.push(b.dataset.author);
                save('abaWallBlocked', bl);
                renderWall(wallCache);
                return;
            }
            var id = b.closest('.wall-item').dataset.id;
            if (b.dataset.act === 'report' && !confirm('Report this request as inappropriate? It will be reviewed and hidden.')) return;
            b.disabled = true;
            var t = await authToken();
            var r = await fetch(WALL_API, {
                method: 'POST',
                headers: Object.assign({ 'Content-Type': 'application/json' }, t ? { Authorization: 'Bearer ' + t } : {}),
                body: JSON.stringify({ action: b.dataset.act, id: id, clientId: wallClientId() })
            }).then(function (x) { return x.json(); }).catch(function () { return null; });
            if (b.dataset.act === 'prayed' && r && r.ok) {
                var prayed = load('abaWallPrayed', []); prayed.push(id); save('abaWallPrayed', prayed.slice(-300));
                b.classList.add('done'); b.textContent = '🙏 Prayed · ' + r.prayed_count;
                markActive('prayer');
            } else if (b.dataset.act === 'report') {
                b.textContent = 'Reported';
            }
        });
        var cardEl = $('wallCard');
        cardEl.addEventListener('click', function (e) {
            if (e.target && e.target.id === 'wallUnblock') { save('abaWallBlocked', []); renderWall(wallCache); }
        });
        $('wallForm').addEventListener('submit', async function (e) {
            e.preventDefault();
            var msg = $('wallMsg');
            var text = $('wallInput').value.trim();
            if (text.length < 5) { msg.textContent = 'Please write a few words.'; return; }
            var t = await authToken();
            if (!t) {
                if (typeof openAuthModal === 'function') { openAuthModal('signup'); setAuthMessage('Create a free account to share a prayer request.', 'success'); }
                return;
            }
            var btn = $('wallSubmit'); btn.disabled = true;
            var r = await fetch(WALL_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
                body: JSON.stringify({ action: 'post', body: text, anonymous: $('wallAnon').checked })
            }).then(function (x) { return x.json(); }).catch(function () { return { error: 'network' }; });
            btn.disabled = false;
            if (r.crisis) {
                msg.innerHTML = 'We did not post this, because it sounds like you may be in danger. Please call or text <a href="tel:988"><strong>988</strong></a> (Suicide & Crisis Lifeline, US) now, or your local emergency number. You matter, and you do not have to carry this alone.';
                return;
            }
            if (r.request) {
                $('wallInput').value = '';
                msg.textContent = 'Shared. People will be praying with you.';
                markActive('journal');
                fetch(WALL_API).then(function (x) { return x.json(); }).then(function (d) { renderWall(d.requests || []); });
                return;
            }
            msg.textContent = r.error === 'limit' ? 'You can share up to 3 requests a day.'
                : r.error === 'not_allowed' ? 'This could not be posted. Please share a sincere prayer request, without links, contact details or inappropriate words.'
                : 'Something went wrong. Please try again.';
        });
    }

    // =========================================================
    // ACCOUNT SYNC: streak, plans, journal, quiz, activity follow the account
    // =========================================================
    var SYNC_RE = /^aba(Streak|Plan-|PrayerJournal|Log|Quiz-|WallBlocked|Bible$)/;
    var syncTimer = null, syncReady = false, syncUser = null;
    function localSnapshot() {
        var out = {};
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (SYNC_RE.test(k)) out[k] = JSON.parse(localStorage.getItem(k));
            }
        } catch (e) {}
        return out;
    }
    function mergeInto(local, remote) {
        Object.keys(remote || {}).forEach(function (k) {
            var r = remote[k], l = local[k];
            if (l === undefined) { local[k] = r; return; }
            if (k === 'abaStreak') {
                local[k] = (r.last || '') > (l.last || '') || ((r.last === l.last) && r.count > l.count) ? r : l;
                local[k].best = Math.max(r.best || 0, l.best || 0);
            } else if (k === 'abaPrayerJournal') {
                var byId = {};
                l.concat(r).forEach(function (p) {
                    var cur = byId[p.id];
                    if (!cur || (p.answeredAt && !cur.answeredAt)) byId[p.id] = p;
                });
                local[k] = Object.keys(byId).map(function (id) { return byId[id]; }).sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; });
            } else if (k.indexOf('abaPlan-') === 0) {
                var done = (l.done || []).concat(r.done || []).filter(function (x, i, a) { return a.indexOf(x) === i; });
                local[k] = { done: done, started: (l.started < r.started ? l.started : r.started) };
            } else if (k === 'abaLog') {
                Object.keys(r).forEach(function (d) {
                    l[d] = l[d] || {};
                    Object.keys(r[d]).forEach(function (kind) { l[d][kind] = Math.max(l[d][kind] || 0, r[d][kind]); });
                });
            } else if (k.indexOf('abaQuiz-') === 0) {
                local[k] = Object.assign({}, r, l);
            } else if (k === 'abaWallBlocked') {
                local[k] = l.concat(r).filter(function (x, i, a) { return a.indexOf(x) === i; });
            }
        });
        return local;
    }
    async function pushSync() {
        if (!syncReady || !syncUser) return;
        try {
            await sb.from('user_progress').upsert({ user_id: syncUser, data: localSnapshot(), updated_at: new Date().toISOString() });
        } catch (e) {}
    }
    window.abaSyncSoon = function () {
        if (!syncReady) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(pushSync, 1500);
    };
    async function pullSync(user) {
        syncReady = false; syncUser = user ? user.id : null;
        updateJournalNote();
        if (!user) return;
        try {
            var r = await sb.from('user_progress').select('data').eq('user_id', user.id).maybeSingle();
            if (r.error) return; // table not created yet: stay local
            var merged = mergeInto(localSnapshot(), r.data ? r.data.data : {});
            Object.keys(merged).forEach(function (k) { try { localStorage.setItem(k, JSON.stringify(merged[k])); } catch (e) {} });
            syncReady = true;
            updateJournalNote();
            pushSync();
            renderGreeting(); renderPlan(); renderJournal(); renderQuiz(); renderWeek();
            if (window.abaBibleRefresh) { window.abaBibleRefresh(); bibleListeners.forEach(function (fn) { try { fn(); } catch (e) {} }); }
        } catch (e) {}
    }
    function updateJournalNote() {
        var n = $('pjNote');
        if (!n) return;
        n.textContent = syncReady
            ? '🔒 Private: saved to your account, so it follows you on every device. Only you can see it.'
            : '🔒 Private: saved only on this device. Sign in to keep it on all your devices.';
    }

    // Tapping the streak chip takes you somewhere useful:
    // not done today -> today's verse to start; done -> your week and badges.
    function setupStreakChip() {
        var chip = $('streakChip');
        if (!chip) return;
        chip.setAttribute('role', 'button');
        chip.setAttribute('tabindex', '0');
        chip.title = 'Your daily streak. Tap to keep it going.';
        var go = function () {
            var doneToday = getStreak().last === dayKey();
            var week = $('weekCard');
            var target = doneToday && week && !week.hidden ? week : $('todayVerseCard');
            if (!target) return;
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            target.classList.remove('pulse');
            void target.offsetWidth;
            target.classList.add('pulse');
            if (window.gtag) gtag('event', 'streak_chip_tap', { done_today: doneToday });
        };
        chip.addEventListener('click', go);
        chip.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    }

    // =========================================================
    // LISTEN: read the prayer or devotional aloud with the phone's own voice (free)
    // =========================================================
    function setupListen() {
        if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
        var pickVoice = function () {
            var vs = speechSynthesis.getVoices().filter(function (v) { return /^en(-|_)US/i.test(v.lang); });
            return vs.filter(function (v) { return /Samantha|Ava|Allison|Susan|Google US English|Natural|Premium|Enhanced/i.test(v.name); })[0] || vs[0] || null;
        };
        document.querySelectorAll('.listen-btn').forEach(function (b) {
            b.hidden = false;
            b.addEventListener('click', function () {
                if (speechSynthesis.speaking) { speechSynthesis.cancel(); document.querySelectorAll('.listen-btn').forEach(function (x) { x.textContent = '🔊 Listen'; }); return; }
                var text = b.dataset.listen === 'prayer'
                    ? ($('todayPrayerTitle').textContent + '. ' + $('todayPrayerText').textContent)
                    : ($('devoTitle').textContent + '. ' + $('devoVerse').textContent + ' ' + $('devoRef').textContent.replace(/\s*\([^)]*\)\s*$/, '') + '. ' + $('devoBody').textContent + ' ' + $('devoQuestion').textContent);
                var u = new SpeechSynthesisUtterance(text);
                var v = pickVoice(); if (v) u.voice = v;
                u.rate = 0.92; u.pitch = 1;
                u.onend = u.onerror = function () { b.textContent = '🔊 Listen'; };
                b.textContent = '⏹ Stop';
                speechSynthesis.speak(u);
                markActive(b.dataset.listen === 'prayer' ? 'prayer' : 'read');
            });
        });
    }

    // =========================================================
    // GENTLE FOLLOW-UP: "Last time you asked about…" (no AI cost until they tap)
    // =========================================================
    async function setupFollowup(user) {
        var card = $('followupCard');
        if (!card) return;
        card.hidden = true;
        if (!user) return;
        try {
            var r = await sb.from('chat_messages').select('content, created_at').eq('user_id', user.id).eq('role', 'user').order('created_at', { ascending: false }).limit(1);
            var row = r.data && r.data[0];
            if (!row) return;
            var hours = (Date.now() - new Date(row.created_at)) / 3600000;
            var seenKey = 'abaFollowupSeen';
            if (hours < 20 || hours > 24 * 14 || load(seenKey, '') === row.created_at) return;
            var q = row.content.trim().replace(/\s+/g, ' ');
            if (q.length > 90) q = q.slice(0, 87) + '…';
            var name = firstName();
            $('followupText').textContent = (name ? name + ', last' : 'Last') + ' time you asked: “' + q + '”. How are things going with that today?';
            card.hidden = false;
            $('followupYes').onclick = function () {
                save(seenKey, row.created_at); card.hidden = true;
                var input = $('aiInput');
                input.value = 'A few days ago I asked: "' + q + '". I want to share how it is going now.';
                input.focus(); input.scrollIntoView({ behavior: 'smooth', block: 'center' });
            };
            $('followupNo').onclick = function () { save(seenKey, row.created_at); card.hidden = true; };
        } catch (e) {}
    }

    // =========================================================
    // INIT
    // =========================================================
    // AmenBell (our app for churches) is mentioned only on the website, not inside the iPhone app.
    function setupWebOnly() {
        if (IN_APP) return;
        var els = document.querySelectorAll('.web-only');
        for (var i = 0; i < els.length; i++) els[i].hidden = false;
    }

    function init() {
        setupWebOnly();
        renderGreeting();
        setupBiblePicker();
        renderToday();
        renderMoods();
        onBibleChange(renderToday);
        onBibleChange(showMoodVerse);
        onBibleChange(showDevoVerse);
        onBibleChange(function () { if (window.abaEncRefresh) window.abaEncRefresh(); });
        renderStarters();
        renderPuzzle();
        renderPlan();
        setupJournal();
        setupSupport();
        renderQuiz();
        renderWeek();
        setupStreakChip();
        setupJourney();
        setupListen();
        setupReveal();
        loadDevotional();
        loadWall();
        updateJournalNote();
        $('shareVerseBtn') && $('shareVerseBtn').addEventListener('click', shareVerseImage);
        $('askVerseBtn') && $('askVerseBtn').addEventListener('click', function () {
            markActive('verse');
            askInChat('What does ' + todayVerse[0] + ' mean for my life today?');
        });
        $('prayedBtn') && $('prayedBtn').addEventListener('click', function () {
            markActive('prayer');
            this.textContent = '✓ Amen';
            this.disabled = true;
        });
        $('sharePastorBtn') && $('sharePastorBtn').addEventListener('click', function () { shareLink('pastor'); });
        $('shareFriendBtn') && $('shareFriendBtn').addEventListener('click', function () { shareLink('friend'); });
        // Keep Clear / starter chips in step with the conversation.
        var msgs = $('aiMessages');
        if (msgs && window.MutationObserver) new MutationObserver(syncChatChrome).observe(msgs, { childList: true });
        syncChatChrome();
        // The greeting can use a first name once the account loads.
        try {
            var lastSyncUser;
            var onAuth = function (session) {
                setTimeout(renderGreeting, 0);
                var u = session ? session.user : null;
                if ((u && u.id) === lastSyncUser) return;
                lastSyncUser = u && u.id;
                pullSync(u);
                setupFollowup(u);
            };
            sb.auth.onAuthStateChange(function (_e, session) { onAuth(session); });
            sb.auth.getSession().then(function (r) { onAuth(r.data.session); });
        } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
