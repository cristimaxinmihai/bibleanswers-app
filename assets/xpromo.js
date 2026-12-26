/* AskBibleAnswers – links to Cristian's Bible games that are not live yet.
   The list of games lives in ONE file: cristimaxinmihai/auralith/games.json (the same list all games use).
   When a Bible game appears there with its App Store id, every link marked data-xp="<key>" shows up
   on askbibleanswers.com by itself, with no change here. Until then the links stay hidden. */
(function () {
    'use strict';
    // the site's own visitor counter; loaded from here because this file is already on every page
    var c = document.createElement('script'); c.src = '/assets/count.js'; c.async = true; document.head.appendChild(c);

    // A tap on a ready question (or the ask box) on a chapter, verse or topic page: the home page then
    // sends it at once. Only real taps count, so bots that follow the links never cost anything.
    function mark(skip) {
        // the page's other questions come along, to be offered under the answer
        var next = [], as = document.querySelectorAll('.ask .qs a');
        for (var i = 0; i < as.length; i++) if (as[i] !== skip) next.push(as[i].textContent.trim());
        try { sessionStorage.setItem('aba_ask', String(Date.now())); sessionStorage.setItem('aba_next', JSON.stringify(next.slice(0, 3))); } catch (e) {}
    }
    document.addEventListener('click', function (ev) {
        var a = ev.isTrusted && ev.target.closest && ev.target.closest('a[href^="/?q="]');
        if (a) mark(a);
    }, true);
    document.addEventListener('submit', function (ev) {
        var f = ev.target; if (!ev.isTrusted || !f.classList || !f.classList.contains('askf')) return;
        var i = f.elements.q, ref = f.getAttribute('data-ref') || '', q = i.value.trim();
        if (!q) { ev.preventDefault(); return; }
        // "what does this mean?" says nothing on its own: tell the answer which passage it is about
        if (ref && q.toLowerCase().indexOf(ref.toLowerCase()) === -1) {
            var h = document.createElement('input'); h.type = 'hidden'; h.name = 'q'; h.value = q + ' (about ' + ref + ')';
            i.removeAttribute('name'); f.appendChild(h);
            setTimeout(function () { f.removeChild(h); i.name = 'q'; }, 0); // so Back finds the box as it was
        }
        mark();
    }, true);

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
