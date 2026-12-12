/* 12.12 «нема озвучки слів»: на статичних сторінках уроків кожне німецьке слово і речення озвучується по кліку (Web Speech API) */
(function () {
  var SS = window.speechSynthesis;
  if (!SS || typeof SpeechSynthesisUtterance !== 'function') return;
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
  pick();
  if (SS.addEventListener) SS.addEventListener('voiceschanged', pick); else SS.onvoiceschanged = pick;
  function off(el) { if (el) el.classList.remove('playing'); if (cur === el) cur = null; }
  function speak(el) {
    var text = (el.textContent || '').replace(/\s+—\s+/g, ', ').trim();
    if (!text) return;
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
