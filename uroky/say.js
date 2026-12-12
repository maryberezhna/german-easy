/* 12.12 озвучка на статичних сторінках уроків: записаний mp3 (/audio/<fnv1a32>.mp3, голос Thorsten, CC0); якщо файлу нема — браузерний голос */
(function () {
  var SS = window.speechSynthesis && typeof SpeechSynthesisUtterance === 'function' ? window.speechSynthesis : null;
  var player = new Audio(), seq = 0;
  function norm(t) { return t.normalize('NFC').replace(/\s+—\s+/g, ', ').replace(/\s+/g, ' ').trim(); }
  function key(t) { var b = new TextEncoder().encode(norm(t)), h = 0x811c9dc5, i; for (i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); }
  var voice = null, cur = null, timer = 0;
  function pick() {
    try {
      var vs = SS.getVoices(), i, v, best = null, de = null, any = null;
      for (i = 0; i < vs.length; i++) {
        v = vs[i];
        if (/^de[-_]DE/i.test(v.lang)) { if (!best && /google|premium|enhanced|anna|helena|petra/i.test(v.name)) best = v; if (!de) de = v; }
        if (!any && /^de/i.test(v.lang)) any = v;
      }
      voice = best || de || any;
    } catch (e) {}
  }
  if (SS) pick();
  if (!SS) {} else if (SS.addEventListener) SS.addEventListener('voiceschanged', pick); else SS.onvoiceschanged = pick;
  function off(el) { if (el) el.classList.remove('playing'); if (cur === el) cur = null; }
  function speak(el) {
    var text = norm(el.textContent || '');
    if (!text) return;
    var my = ++seq;
    if (cur) off(cur);
    if (SS && (SS.speaking || SS.pending)) SS.cancel();
    cur = el; el.classList.add('playing');
    player.onended = function () { if (my === seq) off(el); };
    player.onerror = function () { if (my !== seq) return; seq++; off(el); speakTTS(el, text); };
    player.src = '/audio/' + key(text) + '.mp3';
    var pr = player.play(); if (pr && pr.catch) pr.catch(function (e) { if (my === seq && e && e.name !== 'AbortError') player.onerror(); });
  }
  function speakTTS(el, text) {
    if (!SS) return;
    if (!voice) pick();
    var busy = SS.speaking || SS.pending;
    if (busy) SS.cancel();
    clearTimeout(timer);
    if (cur) off(cur);
    function go() {
      try { SS.resume(); } catch (e) {}
      var u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : 'de-DE';
      u.rate = 0.9;
      u.onend = u.onerror = function () { off(el); };
      speak.u = u; /* тримаємо посилання, щоб браузер не обірвав озвучку */
      cur = el; el.classList.add('playing');
      SS.speak(u);
    }
    if (busy) timer = setTimeout(go, 60); else go();
  }
  var els = document.querySelectorAll('body [lang="de"]');
  for (var i = 0; i < els.length; i++) {
    var el = els[i];
    if (el.parentElement && el.parentElement.closest('[lang="de"]')) continue;
    el.classList.add('say');
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('title', 'Послухати');
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('.say');
    if (el) speak(el);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target.closest && e.target.closest('.say');
    if (el) { e.preventDefault(); speak(el); }
  });
})();
