/* AskBibleAnswers – links to Cristian's Bible games that are not live yet.
   The list of games lives in ONE file: cristimaxinmihai/auralith/games.json (the same list all games use).
   When a Bible game appears there with its App Store id, every link marked data-xp="<key>" shows up
   on askbibleanswers.com by itself, with no change here. Until then the links stay hidden. */
(function () {
    'use strict';
    // the site's own visitor counter; loaded from here because this file is already on every page
    var c = document.createElement('script'); c.src = '/assets/count.js'; c.async = true; document.head.appendChild(c);

    var URL_ = 'https://raw.githubusercontent.com/cristimaxinmihai/auralith/main/games.json';
    var KEY = 'aba_xpromo_v1', TTL = 12 * 3600 * 1000;

    function apply(list) {
        var els = document.querySelectorAll('[data-xp]');
        for (var i = 0; i < els.length; i++) {
            var el = els[i], g = null;
            for (var j = 0; j < list.length; j++) if (list[j] && list[j].key === el.getAttribute('data-xp')) g = list[j];
            if (!g || !/^\d{6,12}$/.test(String(g.id)) || g.live === false) continue;
            var a = el.tagName === 'A' ? el : el.querySelector('a');
            if (a) a.href = 'https://apps.apple.com/us/app/id' + g.id + '?utm_source=askbibleanswers';
            el.hidden = false;
        }
    }

    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (cached && Array.isArray(cached.games)) apply(cached.games);
    if (cached && Date.now() - cached.at < TTL) return;
    if (!window.fetch) return;
    fetch(URL_ + '?d=' + new Date().toISOString().slice(0, 13))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
            if (!j || !Array.isArray(j.games)) return;
            try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), games: j.games })); } catch (e) {}
            apply(j.games);
        })
        .catch(function () {});
})();
