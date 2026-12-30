/* ===== 使われ方の計測と、はじめのアンケート（公開版だけ） =====
   GA4 に送るもの：ページの閲覧・使った時間（GA4が自動で測る）・どのサイトから来たか（リンクの utm）・
   アンケートの答え（年代・だれが・理由）・ゲームの点数とレベル・1日ぶんの★と所要時間。
   名前・メール・ペットの名前など、人がわかるものは送らない。 */
const GA_ID = 'G-1C693XSZGG'; // GA4 の測定ID（G-XXXXXXXXXX）。空のあいだは何も送らない
const SV_KEY = 'ntaiso_sv';
const PUBLIC_WEB = () => !window.APP_STORE && /github\.io$/.test(location.hostname);
const TRACK = () => !!GA_ID && PUBLIC_WEB();
// アンケートは計測できるときだけ出す（?sv=1 で手元の確認用に出せる）
const SURVEY_ON = () => TRACK() || /[?&]sv=1/.test(location.search);

const svGet = () => { try { return JSON.parse(lsGet(SV_KEY) || 'null'); } catch(e) { return null; } };

(function gaInit(){
  if (!TRACK()) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ dataLayer.push(arguments); };
  gtag('js', new Date());
  const sv = svGet();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  gtag('set', 'user_properties', Object.assign({launch: standalone ? 'home_screen' : 'browser'},
    sv && !sv.skip ? {age: sv.age || 'na', who: sv.who || 'na', why: sv.why || 'na'} : {}));
  gtag('config', GA_ID);
  const s = document.createElement('script'); s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
})();

function track(name, params){
  if (window.gtag && TRACK()) { try { gtag('event', name, params || {}); } catch(e) {} }
}

const SV_Q = [
  {k: 'age', q: '年代', a: [['u40','40代以下'],['50s','50代'],['60s','60代'],['70s','70代'],['80p','80代以上']]},
  {k: 'who', q: 'だれが使いますか', a: [['self','自分'],['family','家族にすすめる'],['work','仕事で（介護・医療など）']]},
  {k: 'why', q: '使う理由にいちばん近いもの', a: [['worry','もの忘れが気になる'],['prevent','予防・習慣づくり'],['fun','楽しそう'],['job','仕事で使う']]}
];

// はじめに1回だけ。答えずに始めることもできる
function survey(done){
  const ans = {};
  app.innerHTML = `<div class="sheet sv">
    <h1 class="ht">はじめに3つだけ</h1>
    <p class="lead">よりよくするための、かんたんな質問です。押すだけで終わります。名前などは聞きません。</p>
    ${SV_Q.map(g => `<fieldset class="svg"><legend>${g.q}</legend><div class="svc">
      ${g.a.map(([v, t]) => `<button type="button" class="svb" data-k="${g.k}" data-a="${v}" aria-pressed="false">${t}</button>`).join('')}
    </div></fieldset>`).join('')}
    <div class="cta"><button class="btn big" data-v="ok" disabled>答えて始める</button></div>
    <button class="btn ghost" data-v="skip">答えずに始める</button>
    <p class="fine">答えは、使われ方の集計（Googleアナリティクス）にだけ使います。</p>
  </div>`;
  window.scrollTo(0,0);
  const ok = app.querySelector('[data-v="ok"]');
  app.querySelectorAll('.svb').forEach(b => b.onclick = () => {
    app.querySelectorAll(`.svb[data-k="${b.dataset.k}"]`).forEach(x => x.setAttribute('aria-pressed', x === b));
    ans[b.dataset.k] = b.dataset.a;
    ok.disabled = !Object.keys(ans).length;
  });
  ok.onclick = () => {
    lsSet(SV_KEY, JSON.stringify(Object.assign({t: Date.now()}, ans)));
    if (window.gtag && TRACK()) gtag('set', 'user_properties', {age: ans.age || 'na', who: ans.who || 'na', why: ans.why || 'na'});
    track('survey_answer', {age: ans.age || 'na', who: ans.who || 'na', why: ans.why || 'na'});
    done();
  };
  app.querySelector('[data-v="skip"]').onclick = () => {
    lsSet(SV_KEY, JSON.stringify({t: Date.now(), skip: 1}));
    track('survey_skip');
    done();
  };
}
const needSurvey = () => SURVEY_ON() && !svGet();
