/* Own visitor counter (see api/panou.js): one call when a page opens, then one a minute while it is open and in use. */
(function () {
  if (window.__pn || window.parent !== window || !navigator.cookieEnabled || navigator.webdriver || !/^(www\.)?askbibleanswers\.com$/.test(location.hostname) || /^\/panou/i.test(location.pathname)) return;
  window.__pn = 1;
  var MIN = 60000, last = 0, used = Date.now();
  function send(o) { try { fetch('/api/panou', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).catch(function () {}); } catch (e) {} }
  ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (k) { addEventListener(k, function () { used = Date.now(); }, { capture: true, passive: true }); });
  function beat() {
    if (document.visibilityState !== 'visible' || (last && Date.now() - last < MIN - 5000) || Date.now() - used > 30 * MIN) return;
    send(last ? { a: 'hit' } : { a: 'hit', p: location.pathname }); last = Date.now();
  }
  beat(); setInterval(beat, MIN); document.addEventListener('visibilitychange', beat);
})();
