/* まいにち脳たいそう：ほかのサイトに横から出る案内
   使い方（貼る側）:
   <script src="https://hitohiracorp-bit.github.io/mainichi-noutaiso/kit/slidein.js" data-site="caremiru" defer></script>
   data-site   … どのサイトから来たかの印（計測の utm_source になる）
   data-bottom … 画面の下からの位置（px）。下に固定の帯があるサイトは大きめに。既定 96
   ここを直せば、貼ってあるサイト全部に反映される */
(function () {
  if (window.__noutaisoSlide) return; window.__noutaisoSlide = 1;
  var me = document.currentScript || document.querySelector('script[src*="kit/slidein.js"]');
  var site = (me && me.getAttribute('data-site')) || location.hostname.replace(/^www\./, '').split('.')[0];
  var bottom = parseInt((me && me.getAttribute('data-bottom')) || '96', 10);
  var BASE = 'https://hitohiracorp-bit.github.io/mainichi-noutaiso/';
  var KEY = 'noutaiso_slide_closed';
  var DAYS = 14;
  try { var c = +localStorage.getItem(KEY); if (c && Date.now() - c < DAYS * 864e5) return; } catch (e) {}

  var href = BASE + 'install.html?utm_source=' + encodeURIComponent(site) + '&utm_medium=slidein&utm_campaign=noutaiso';
  var css = '' +
    '.nts-box{position:fixed;right:0;z-index:2147483000;width:min(300px,calc(100vw - 24px));box-sizing:border-box;' +
    'background:#fbf8ef;color:#2b2a27;border:2px solid #2b2a27;border-right:0;border-radius:16px 0 0 16px;' +
    'box-shadow:0 6px 24px rgba(0,0,0,.18);padding:12px 12px 12px 14px;display:flex;gap:12px;align-items:center;' +
    'font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif;line-height:1.5;' +
    'transform:translateX(110%);transition:transform .45s cubic-bezier(.2,.8,.2,1);visibility:hidden}' +
    '.nts-box.nts-in{transform:none;visibility:visible}' +
    '.nts-box *{box-sizing:border-box}' +
    '.nts-ic{width:52px;height:52px;flex:none;border-radius:12px;display:block}' +
    '.nts-tx{flex:1;min-width:0}' +
    '.nts-t{margin:0;font-size:16px;font-weight:700;letter-spacing:0}' +
    '.nts-s{margin:2px 0 8px;font-size:13px;color:#5f594e}' +
    '.nts-go{display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 14px;border-radius:12px;' +
    'background:#c8302a;color:#fff!important;font-size:15px;font-weight:700;text-decoration:none!important}' +
    '.nts-go:focus-visible,.nts-x:focus-visible{outline:3px solid #2c5d8f;outline-offset:2px}' +
    '.nts-x{position:absolute;top:-14px;left:-14px;width:44px;height:44px;border-radius:50%;border:0;padding:0;' +
    'background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '.nts-x span{display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;' +
    'background:#2b2a27;color:#fff;font-size:16px;line-height:1}' +
    '@media (prefers-reduced-motion:reduce){.nts-box{transition:none}}' +
    '@media print{.nts-box{display:none}}';

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var box = document.createElement('aside');
    box.className = 'nts-box'; box.setAttribute('aria-label', 'まいにち脳たいそうのご案内');
    box.style.bottom = bottom + 'px';
    box.innerHTML =
      '<img class="nts-ic" src="' + BASE + 'icon-192.png" alt="" width="52" height="52">' +
      '<div class="nts-tx"><p class="nts-t">まいにち脳たいそう</p>' +
      '<p class="nts-s">1日5分・無料・登録なし</p>' +
      '<a class="nts-go" href="' + href + '" target="_blank" rel="noopener">スマホに入れる</a></div>' +
      '<button class="nts-x" type="button" aria-label="閉じる"><span aria-hidden="true">×</span></button>';
    document.body.appendChild(box);
    box.querySelector('.nts-x').onclick = function () {
      box.classList.remove('nts-in');
      try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      setTimeout(function () { box.remove(); }, 500);
    };
    return box;
  }

  var shown = false;
  function show() {
    if (shown) return; shown = true;
    removeEventListener('scroll', onScroll);
    var box = build();
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add('nts-in'); }); });
  }
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h <= 0 || scrollY / h >= 0.3) show();
  }
  function start() {
    addEventListener('scroll', onScroll, { passive: true });
    setTimeout(show, 12000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
