/* 11.12: лічильник відвідувань — Google Analytics 4 (потік german-easy.online, G-HJWGX3NGCV).
   Базовий режим згоди (https://developers.google.com/tag-platform/security/guides/consent):
   тег Google не завантажується, поки людина не натисне «Так» у банері, тож до згоди
   в Google не йде нічого. Вибір памʼятаємо в localStorage ('de-ga': 'y' або 'n'),
   банер більше не показуємо. «Ні» — лічильник не вантажиться взагалі. */
(function () {
  var ID = 'G-HJWGX3NGCV', KEY = 'de-ga';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function load() {
    if (window.__deGa) return; window.__deGa = 1;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }
  function banner() {
    var st = document.createElement('style');
    st.textContent = '.ga-b{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:30;width:min(94vw,560px);display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:16px 18px;border-radius:16px;background:var(--bg,#fff);color:var(--ink,#1b1f2a);box-shadow:0 18px 50px -18px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.08);font:16px/1.45 "Onest",system-ui,sans-serif}'
      + '.ga-b p{flex:1 1 260px;margin:0}.ga-b div{display:flex;gap:8px}'
      + '.ga-b button{min-height:44px;padding:0 20px;border-radius:999px;font:600 16px/1 "Onest",system-ui,sans-serif;cursor:pointer;border:1px solid rgba(0,0,0,.15);background:transparent;color:inherit}'
      + '.ga-b .ga-y{background:#d44a33;border-color:#d44a33;color:#fff}'
      + '.ga-b button:focus-visible{outline:3px solid #2f6fdb;outline-offset:2px}';
    document.head.appendChild(st);
    var b = document.createElement('section');
    b.className = 'ga-b'; b.setAttribute('aria-label', 'Статистика відвідувань');
    b.innerHTML = '<p>Рахуємо відвідування через Google Analytics, щоб знати, чи курс комусь допомагає. Дозволяєш?</p>'
      + '<div><button type="button" class="ga-y">Так</button><button type="button" class="ga-n">Ні</button></div>';
    b.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('button'); if (!t) return;
      var ok = t.classList.contains('ga-y'); set(ok ? 'y' : 'n'); b.remove(); if (ok) load();
    });
    document.body.appendChild(b);
  }
  if (window.top !== window) return; // inside a frame (preview, artifact) — not counted
  var v = get();
  if (v === 'y') load();
  else if (v !== 'n') { if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner); }
})();
