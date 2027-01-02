/* ===== まいにち脳たいそう：ホーム・1日の流れ・記録 ===== */

/* ---------- 日付 ---------- */
const pad2 = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => dkey(new Date());
const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number); return dkey(new Date(y, m - 1, d + n)); };
const dayNum = k => { const [y, m, d] = k.split('-').map(Number); return Math.round(new Date(y, m - 1, d) / 86400000); };
function seeded(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- 記録（この端末＋ログイン中は自分だけの保存先） ---------- */
const KEY = 'ntaiso_v1';
function blank(){ return {days:{}, lv:{}, upd:0}; }
let D = (() => { try { const v = JSON.parse(lsGet(KEY)); return v && v.days ? v : blank(); } catch(e) { return blank(); } })();
const saveLocal = () => lsSet(KEY, JSON.stringify(D));
const lvOf = id => Math.max(1, Math.min(10, +D.lv[id] || 1));

let CLOUD = null; // {db, uid}
const monthDoc = mk => CLOUD.db.collection('data/users/' + CLOUD.uid).doc('m-' + mk);
async function cloudInit(){
  try {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    const snap = await db.collection('data/users/' + uid).get();
    if (snap.metadata && snap.metadata.fromCache) return; // 確かな中身が来ないうちは混ぜない
    CLOUD = {db, uid};
    const upMonths = new Set();
    const seen = new Set();
    for (const d of snap.docs) {
      const v = d.data() || {};
      if (d.id === 'prof') { if ((+v.upd || 0) > (D.upd || 0)) { adoptProf(v); D.upd = +v.upd; } continue; }
      if (!d.id.startsWith('m-')) continue;
      const days = v.days || {};
      for (const k of Object.keys(days)) {
        if (!/^\d{4}-\d\d-\d\d$/.test(k)) continue;
        seen.add(k);
        const r = days[k];
        if (!D.days[k] || (+r.stars || 0) > (+D.days[k].stars || 0)) D.days[k] = JSON.parse(JSON.stringify(r));
        else if ((+D.days[k].stars || 0) > (+r.stars || 0)) upMonths.add(k.slice(0, 7));
      }
    }
    for (const k of Object.keys(D.days)) if (!seen.has(k)) upMonths.add(k.slice(0, 7));
    saveLocal();
    for (const mk of upMonths) await pushMonth(mk);
    if (snap.docs.every(d => d.id !== 'prof') && D.upd) await pushProf();
    if (typeof onCloud === 'function') onCloud();
  } catch(e) { CLOUD = null; }
}
async function pushMonth(mk){
  if (!CLOUD) return;
  const days = {}; for (const k of Object.keys(D.days)) if (k.startsWith(mk)) days[k] = D.days[k];
  try { await monthDoc(mk).set({days}); } catch(e) {}
}
async function pushProf(){
  if (!CLOUD) return;
  try { await CLOUD.db.collection('data/users/' + CLOUD.uid).doc('prof').set({lv: D.lv, upd: D.upd, name: D.name || '', seen: D.seen || 0, items: D.items || [], hold: D.hold || ''}); } catch(e) {}
}
let onCloud = null;
// 別の端末・引っ越しから来たレベルとフクロウの情報を取りこむ（中身は信用しない）
function adoptProf(v){
  if (v.lv && typeof v.lv === 'object') { D.lv = {}; for (const id in v.lv) if (/^[a-z]+$/.test(id)) D.lv[id] = Math.max(1, Math.min(10, +v.lv[id] || 1)); }
  if (typeof v.name === 'string' && v.name.trim()) D.name = v.name.trim().slice(0, 8);
  if (Number.isFinite(+v.seen)) D.seen = Math.max(D.seen || 0, Math.max(0, Math.min(7, +v.seen)));
  if (Array.isArray(v.items)) D.items = [...new Set((D.items || []).concat(v.items.filter(x => typeof x === 'string' && /^[a-z]+$/.test(x))))];
  if (typeof v.hold === 'string' && /^[a-z]+$/.test(v.hold)) D.hold = v.hold;
}

/* ---------- 連続日数・称号 ---------- */
function streak(){
  let k = today(), n = 0;
  if (!D.days[k]) k = addDays(k, -1); // 今日まだでも、昨日までの連続は数える
  while (D.days[k]) { n++; k = addDays(k, -1); }
  return n;
}
const RANKS = [[0,'脳たいそう 見習い'],[3,'三日坊主を卒業'],[7,'一週間つづいた人'],[14,'ご近所で評判'],[30,'脳たいそうの常連'],[60,'町内会長'],[100,'生ける伝説（自称）'],[365,'脳たいそう仙人']];
const rankOf = n => RANKS.filter(r => n >= r[0]).pop()[1];
const nextRank = n => RANKS.find(r => r[0] > n);

/* ---------- 今日のメニュー ---------- */
function menuOf(k){
  const rnd = seeded(dayNum(k) * 7919);
  const ids = Object.keys(GAMES).map(id => [rnd(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return ids.slice(0, 3);
}

/* ---------- 予防のひとこと ---------- */
const TIPS = [
  ['耳','聞こえにくさをそのままにしないことは、認知症の危険を下げる大事な手立てのひとつです。聞き返しが増えたら、耳鼻科で相談を。'],
  ['目','見えにくさ（白内障など）の放置も危険因子に数えられています。メガネが合っているか、ときどき見直しましょう。'],
  ['運動','体を動かす習慣は、脳にもいい影響があります。息が少しはずむくらいの散歩を、こまめに。'],
  ['血圧','中年期の高血圧は危険因子のひとつ。40代からは、上の血圧130以下がひとつの目安とされています。'],
  ['コレステロール','中年期のLDL（悪玉）コレステロールが高いことも、危険因子に加わりました。健診の数字を見てみましょう。'],
  ['糖尿病','血糖の管理も、脳を守ることにつながります。'],
  ['たばこ','禁煙は、何歳から始めても遅くありません。'],
  ['お酒','飲みすぎは脳にも負担です。休肝日をつくりましょう。'],
  ['人とのつながり','人と話す・一緒に何かをすることは、脳への何よりの刺激です。このアプリの結果を誰かに話すのも、立派な交流です。'],
  ['気分','気分の落ち込みが続くときは、がまんせず相談を。うつも危険因子のひとつです。'],
  ['頭のけが','転倒や頭のけがを防ぐことも大切。自転車ではヘルメットを。'],
  ['体重','中年期の肥満も危険因子のひとつ。体重計に乗る習慣から。'],
  ['学び','新しいことを学ぶのに、年齢は関係ありません。習いごと、読書、このアプリも。'],
  ['空気','大気汚染も危険因子に数えられています。個人でできることは限られますが、知っておいて損はありません。'],
  ['睡眠','よく眠れているかどうかも、日中の頭の働きに大きく影響します。'],
  ['脳トレの話','脳トレだけで認知症を防げるという確かな証拠は、まだありません。運動・人との交流・耳や目のケアと組み合わせて、楽しく続けるのがおすすめです。']
];
const tipOf = k => TIPS[dayNum(k) % TIPS.length];

/* ---------- 線のアイコン（同じ太さ・同じ大きさでそろえる） ---------- */
const ic = d => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  rec:  ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15.5" r="2.5"/>'),
  test: ic('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8.5 12l2 2 4-4M8.5 17.5h7"/>'),
  prev: ic('<path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/>'),
  inst: ic('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M12 7v7M9 11l3 3 3-3M10.5 18.5h3"/>'),
  share: ic('<path d="M8 9H6v11h12V9h-2M12 3v11M8.5 6.5 12 3l3.5 3.5"/>')
};

/* ---------- ホーム ---------- */
/* ---------- ホーム画面に置く（公開版だけ。アプリ版・Claude上・置いたあとは出さない） ---------- */
let instEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEvt = e; if (app.querySelector('.home')) home(); });
addEventListener('appinstalled', () => { instEvt = null; if (app.querySelector('.home')) home(); });
const STANDALONE = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canInstall = () => !INAPP() && !CLOUD && !/claude/.test(location.hostname) && !STANDALONE() && !!(instEvt || IOS());
async function install(){
  if (instEvt) {
    const e = instEvt; instEvt = null;
    try { e.prompt(); await e.userChoice; } catch(_) {}
    return home();
  }
  const ov = overlay(`<h2 class="ist">ホーム画面に置く（iPhone）</h2>
    <ol class="isteps">
      <li>画面の下（iPadは右上）の <b>共有ボタン</b>${ICON.share}を押す</li>
      <li>メニューを上に動かして <b>「ホーム画面に追加」</b> を押す</li>
      <li>右上の <b>「追加」</b> を押す</li>
    </ol>
    <p class="fine">ホーム画面のハンコのアイコンから、次の日もすぐ始められます。共有ボタンが見つからないときは、Safariでこのページを開いてください。</p>
    <button class="btn">わかった</button>`);
  ov.querySelector('.btn').onclick = () => { ov.remove(); home(); };
}

function home(){
  onCloud = () => { if (app.querySelector('.home')) home(); };
  const k = today(), rec = D.days[k], st = streak(), menu = menuOf(k), tip = tipOf(k);
  const played = Object.keys(D.days).length;
  const nr = nextRank(st);
  const week = Array.from({length:7}, (_, i) => addDays(k, i - 6));
  const first = !played;
  app.innerHTML = `<div class="sheet home">
    <header class="top"><span class="stamp">たぶん大丈夫</span><span class="date">${+k.slice(5,7)}月${+k.slice(8)}日（${W7[new Date().getDay()]}）</span></header>
    <h1 class="ht">まいにち脳たいそう</h1>
    <div class="hgrid">
      <section class="hcol">
        ${petCard({streak: `<div class="streak"><span class="sn"><span class="n">${st}</span><span class="u">日連続</span></span><span class="rk">${rankOf(st)}${nr ? `<small>あと${nr[0] - st}日で「${nr[1]}」</small>` : ''}</span></div>`})}
        <div class="week" aria-label="この1週間">${week.map(d => { const r = D.days[d]; const w = W7[new Date(+d.slice(0,4), +d.slice(5,7)-1, +d.slice(8)).getDay()];
          return `<div class="wd ${d === k ? 'today' : ''}"><span>${w}</span><i class="${r ? 'han s' + Math.min(3, Math.floor((+r.stars||0) / 4)) : ''}">${r ? '済' : ''}</i></div>`; }).join('')}</div>
      </section>
      <section class="hcol">
        <h2>今日のメニュー<small>約5分</small></h2>
        ${first ? '<p class="lead">はじめての方へ：買い物メモを覚えてから、3つのミニゲームで遊び、最後にお店で思い出します。どれもLv1のやさしい問題から始まります。</p>' : ''}
        <ol class="menu">
          <li><b>買い物メモ</b><span>覚える・Lv${lvOf('memo')}</span></li>
          ${menu.map(id => `<li><b>${GAMES[id].name}</b><span>${GAMES[id].area}・Lv${lvOf(id)}${rec && rec.g && rec.g[id] ? '・★' + rec.g[id].stars : ''}</span></li>`).join('')}
          <li><b>お店で思い出す</b><span>記憶</span></li>
        </ol>
        ${rec ? `<p class="done">今日はクリアしました（★${rec.stars}/12）。もう一度やっても、ハンコは1日1つです。</p>` : ''}
        <div class="cta"><button class="btn big" data-v="go">${rec ? 'もう一度やる' : '今日の脳たいそうを始める'}</button></div>
        <div class="tip"><b>今日のひとこと（${tip[0]}）</b><br>${tip[1]}</div>
        <nav class="sub3" aria-label="ほかのページ">
          <button data-v="rec">${ICON.rec}<span>記録${played ? `<small>${played}日分</small>` : ''}</span></button>
          <button data-v="test">${ICON.test}<span>月1テスト</span></button>
          <button data-v="prev">${ICON.prev}<span>予防の話</span></button>
        </nav>
        ${canInstall() ? `<button class="btn ghost inst" data-v="inst">${ICON.inst}スマホのホーム画面に置く</button>` : ''}
      </section>
    </div>
    ${INAPP() ? '<button class="btn ghost" id="shopB">広告を消す</button>' : ''}
    <p class="fine">※医療的な判定はしません。脳トレだけで認知症を防げるという確かな証拠は、まだありません。${CLOUD ? '記録は、あなただけが見られる場所に保存しています。' : '記録はこの端末に保存しています。機種変更のときは「記録」から引っ越しできます。'}${TRACK() ? '使われ方を知るため、閲覧・使った時間・点数を、人がわからない形でGoogleアナリティクスに送っています。' : ''}</p>
  </div>`;
  window.scrollTo(0,0);
  bindPet(home);
  const shopB = app.querySelector('#shopB'); if (shopB) shopB.onclick = adShop;
  wait('[data-v]').then(v => ({go: day, rec: () => records(), test: testTitle, prev: prevention, inst: install})[v]());
  checkGrow().then(c => { if (c && app.querySelector('.home')) home(); });
}

/* ---------- 1日の流れ ---------- */
async function day(){
  onCloud = null;
  const k = today(), menu = menuOf(k), res = {};
  const xp0 = xpTotal(), t0 = Date.now();
  track('day_start', {menu: menu.join('-')});
  const memoLv = lvOf('memo');
  const list = await memoShow(memoLv);
  for (let i = 0; i < menu.length; i++) {
    const id = menu[i], g = GAMES[id], lv = lvOf(id);
    app.innerHTML = `<div class="sheet"><div class="hd"><span class="no">${i + 1}/3</span><span class="tt">${g.name}</span><span class="pt">Lv${lv}</span></div>
      <p class="q" style="font-size:20px">${g.desc}</p>${sensei(g.tip)}<p class="hint">買い物メモは、まだ覚えていますか？</p><button class="btn big" data-v="go">スタート</button></div>`;
    window.scrollTo(0,0);
    await wait('[data-v]');
    const r = await g.fn(lv);
    const nlv = Math.max(1, Math.min(10, lv + (r.up ? 1 : r.down ? -1 : 0)));
    res[id] = {score: r.score, stars: r.stars, lv};
    track('game_end', {game: id, level: lv, score: r.score, stars: r.stars});
    D.lv[id] = nlv;
    app.innerHTML = `<div class="sheet"><div class="hd"><span class="no">${i + 1}/3</span><span class="tt">${g.name}</span><span class="pt">Lv${lv}</span></div>
      <div class="gres"><div class="big">${r.score}<small>点</small></div><div class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</div>
      ${nlv > lv ? `<div class="lvup">レベルアップ！ 次回は Lv${nlv}</div>` : nlv < lv ? `<div class="lvdn">次回は Lv${nlv} で、肩の力を抜いて</div>` : ''}</div>
      ${sensei(r.line)}</div>`;
    await next(i < menu.length - 1 ? 'つぎのゲームへ' : 'お店へ行く');
  }
  const m = await memoRecall(memoLv, list);
  res.memo = {score: m.score, stars: m.stars, lv: memoLv};
  track('game_end', {game: 'memo', level: memoLv, score: m.score, stars: m.stars});
  D.lv.memo = Math.max(1, Math.min(10, memoLv + (m.up ? 1 : m.down ? -1 : 0)));
  D.upd = Date.now();
  const stars = Object.values(res).reduce((a, r) => a + r.stars, 0);
  const first = !D.days[k];
  const prev = D.days[k];
  if (first || stars > (+prev.stars || 0)) D.days[k] = {stars, g: res};
  saveLocal();
  track('day_complete', {stars, first_today: first ? 1 : 0, duration_sec: Math.round((Date.now() - t0) / 1000), streak: streak(), level_avg: Math.round(Object.values(res).reduce((a, r) => a + r.lv, 0) / Object.keys(res).length * 10) / 10});
  pushMonth(k.slice(0, 7)).then(pushProf);
  dayResult(stars, res, first, xp0);
}

const WEATHER = [
  [11,'快晴（ただし午後から慢心に注意）'],[8,'晴れ ときどき うっかり'],[5,'くもり（洗濯物は部屋干し推奨）'],[0,'霧（今日は早めに寝ましょう）']
];
function dayResult(stars, res, first, xp0){
  const k = today(), st = streak(), tip = tipOf(k);
  const w = WEATHER.find(x => stars >= x[0])[1];
  const names = {memo:'買い物メモ'}; for (const id in GAMES) names[id] = GAMES[id].name;
  const rk = RANKS.find(r => r[0] === st);
  app.innerHTML = `<div class="sheet">
    <div class="hd"><span class="no">結果</span><span class="tt">今日の脳たいそう</span><span class="pt">${+k.slice(5,7)}/${+k.slice(8)}</span></div>
    <div class="hanko-wrap"><div class="hanko big s${Math.min(3, Math.floor(stars / 4))}">${first ? '済' : '再'}</div></div>
    <div class="score2">★ ${stars}<small> / 12</small></div>
    ${(() => { const xp1 = xpTotal(), p0 = xpProgress(xp0), p1 = xpProgress(xp1), gain = xp1 - xp0;
      return `<div class="xpres"><div class="petimg sm">${owlSVG(p0.s, {mood: 'happy', crack: p0.s === 0 ? Math.floor(p0.pct / 34) : 0})}</div>
        <div class="xpr"><b>${gain > 0 ? `+${gain} けいけんち` : 'けいけんちは1日1回'}</b>
        <div class="xpbar"><i id="xpf" style="width:${p0.pct}%" data-to="${p1.s > p0.s ? 100 : p1.pct}"></i></div>
        <small>${p1.s > p0.s ? '……なにか起きそうです' : p1.next ? `あと${p1.left}で「${p1.next}」` : ''}</small></div></div>`; })()}
    <div class="lines">今日の脳の天気：<b>${w}</b><br>連続：<b>${st}日</b>（${rankOf(st)}）${rk && first && st > 0 ? '<br><b>称号を手に入れました！</b>' : ''}</div>
    ${Object.keys(res).map(id => `<div class="dom"><div class="lb"><span>${names[id]}</span><span>${'★'.repeat(res[id].stars)}${'☆'.repeat(3 - res[id].stars)}</span></div></div>`).join('')}
    <div class="tip"><b>今日のひとこと（${tip[0]}）</b><br>${tip[1]}</div>
    ${sensei(first ? 'おつかれさまでした。また明日。<br>明日のメニューは、日付が変わると入れかわります。' : 'もう一回、おつかれさまでした。ハンコは1日1つです。')}
    <button class="btn" data-v="home">ホームへ</button>
  </div>`;
  window.scrollTo(0,0);
  setTimeout(() => { const f = document.getElementById('xpf'); if (f) f.style.width = f.dataset.to + '%'; }, 300);
  setTimeout(() => { if (app.querySelector('.xpres')) checkGrow(); }, 1500);
  wait('[data-v]').then(async () => { await adBreak(); home(); });
}

/* ---------- 記録 ---------- */
function records(ym){
  const k = today();
  ym = ym || k.slice(0, 7);
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay(), last = new Date(y, m, 0).getDate();
  const cells = Array(first).fill('').concat(Array.from({length:last}, (_, i) => `${ym}-${pad2(i + 1)}`));
  const prevYm = dkey(new Date(y, m - 2, 1)).slice(0, 7), nextYm = dkey(new Date(y, m, 1)).slice(0, 7);
  const last14 = Array.from({length:14}, (_, i) => addDays(k, i - 13));
  const lvRows = [['memo','買い物メモ']].concat(Object.keys(GAMES).map(id => [id, GAMES[id].name]));
  const best = {}; for (const r of Object.values(D.days)) for (const [id, g] of Object.entries(r.g || {})) best[id] = Math.max(best[id] || 0, +g.score || 0);
  const empty = !Object.keys(D.days).length;
  app.innerHTML = `<div class="sheet">
    <div class="hd"><span class="no">記録</span><span class="tt">ハンコ帳</span><span class="pt">${Object.keys(D.days).length}日</span></div>
    ${empty ? `<div class="empty"><p><b>まだ記録がありません。</b><br>今日の脳たいそうを1回やると、ここにハンコが押され、たまごが育ちはじめます。</p><button class="btn" data-v="go">今日の脳たいそうを始める</button></div>` : ''}
    ${petBook()}
    <h2>ハンコ帳</h2>
    <div class="calnav"><button class="opt" data-m="${prevYm}">‹</button><b>${y}年${m}月</b><button class="opt" data-m="${nextYm}">›</button></div>
    <div class="cal">${W7.split('').map(w => `<span class="cw">${w}</span>`).join('')}${cells.map(d => { if (!d) return '<span></span>'; const r = D.days[d];
      return `<span class="cd2 ${d === k ? 'today' : ''}">${+d.slice(8)}${r ? `<i class="han s${Math.min(3, Math.floor((+r.stars||0) / 4))}">済</i>` : ''}</span>`; }).join('')}</div>
    <h2>この2週間の★</h2>
    <div class="bars">${last14.map(d => { const s = D.days[d] ? +D.days[d].stars || 0 : 0; return `<div class="bc"><i style="height:${s / 12 * 100}%"></i><span>${+d.slice(8)}</span></div>`; }).join('')}</div>
    <h2>いまのレベルと最高点</h2>
    ${lvRows.map(([id, n]) => `<div class="dom"><div class="lb"><span>${n}</span><span>Lv${lvOf(id)}・最高 ${best[id] || 0}点</span></div><div class="bar"><i style="width:${lvOf(id) * 10}%"></i></div></div>`).join('')}
    <p class="fine">レベルは、うまくいくと上がり、むずかしすぎると下がります。いつも「ちょっとむずかしい」くらいになるように動きます。</p>
    <h2>記録の引っ越し</h2>
    <p class="fine">機種変更やブラウザを変えるときに。古いほうで「引っ越し用の文字をコピー」して、新しいほうの下の欄に貼りつけます。</p>
    <button class="btn ghost" id="mvCopy">引っ越し用の文字をコピー</button>
    <textarea id="mvIn" class="mv" placeholder="ここに引っ越し用の文字を貼りつけ"></textarea>
    <button class="btn ghost" id="mvLoad">貼りつけた記録を取りこむ</button>
    <p class="say" id="mvMsg"></p>
    <button class="btn" data-v="home">ホームへ</button>
  </div>`;
  window.scrollTo(0,0);
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => records(b.dataset.m));
  bindBook(() => records(ym));
  const goB = app.querySelector('[data-v="go"]'); if (goB) goB.onclick = () => day();
  const msg = t => document.getElementById('mvMsg').textContent = t;
  document.getElementById('mvCopy').onclick = async () => {
    const code = 'NOUTAISO1:' + btoa(unescape(encodeURIComponent(JSON.stringify(D))));
    try { await navigator.clipboard.writeText(code); msg('コピーしました。新しいほうに貼りつけてください。'); }
    catch(e) { const t = document.getElementById('mvIn'); t.value = code; t.select(); msg('コピーできなかったので、上の欄に出しました。長押しでコピーしてください。'); }
  };
  document.getElementById('mvLoad').onclick = () => {
    const raw = document.getElementById('mvIn').value.trim().replace(/^NOUTAISO1:/, '');
    let v; try { v = JSON.parse(decodeURIComponent(escape(atob(raw)))); } catch(e) { return msg('読みとれませんでした。文字が全部貼りつけられているか確かめてください。'); }
    if (!v || typeof v.days !== 'object') return msg('脳たいそうの記録ではないようです。');
    let n = 0;
    for (const k of Object.keys(v.days)) {
      if (!/^\d{4}-\d\d-\d\d$/.test(k)) continue;
      const r = v.days[k], st = Math.max(0, Math.min(12, +r.stars || 0));
      if (!D.days[k] || st > (+D.days[k].stars || 0)) { D.days[k] = {stars: st, g: r.g && typeof r.g === 'object' ? r.g : {}}; n++; }
    }
    if ((+v.upd || 0) > (D.upd || 0)) { adoptProf(v); D.upd = +v.upd; }
    saveLocal();
    const months = new Set(Object.keys(D.days).map(k => k.slice(0, 7)));
    (async () => { for (const mk of months) await pushMonth(mk); await pushProf(); })();
    records(); msg(`${n}日分を取りこみました。`);
  };
  wait('[data-v="home"]').then(home);
}

/* ---------- 予防のまじめな話 ---------- */
function prevention(){
  app.innerHTML = `<div class="sheet learn">
    <div class="hd"><span class="no">解説</span><span class="tt">認知症予防の、まじめな話</span></div>
    ${sensei('ここは、辛口判定なしの<b>まじめな話</b>です。')}
    <h2>変えられる危険因子は14こ</h2>
    <p>医学誌ランセットの委員会は2024年、認知症の<b>約45%</b>は、生活の中で変えられる14の危険因子に関係すると推定しました。言いかえると、半分近くは「先のばしできるかもしれない」ということです。</p>
    <div class="card"><div class="k">若いころ</div><p>教育（学ぶ機会）</p></div>
    <div class="card"><div class="k">中年期（40〜65歳ごろ）</div><p>難聴／LDLコレステロールが高い／うつ／頭のけが／運動不足／糖尿病／喫煙／高血圧／肥満／お酒の飲みすぎ</p></div>
    <div class="card"><div class="k">高齢期</div><p>人とのつながりが少ない（社会的孤立）／大気汚染／視力の低下</p></div>
    <p class="fine">いちばん割合が大きいとされたのは、中年期の難聴と、LDLコレステロールの高さでした。</p>
    <h2>脳トレは効くの？</h2>
    <p>頭を使う活動を続けることは良いと考えられていますが、<b>脳トレのゲームだけで認知症を防げるという確かな証拠は、まだありません</b>。このアプリは、毎日の小さな習慣と、自分の調子に気づくきっかけとして使ってください。</p>
    <ul>
      <li>体を動かす（散歩、体操）</li>
      <li>人と話す・一緒に何かをする（結果を家族や友だちに話すのもおすすめ）</li>
      <li>耳と目のケア（補聴器・メガネ・白内障の治療）</li>
      <li>血圧・血糖・コレステロールを健診で確かめる</li>
      <li>よく眠る、たばこをやめる、お酒はほどほどに</li>
    </ul>
    <h2>こんな変化に気づいたら</h2>
    <p>同じことを何度も聞く、置き忘れが増えた、段取りが急に苦手になった、好きだったことに興味がなくなった——本人や家族が「前とちがう」と感じたら、点数より、その変化のほうが大事です。かかりつけ医か地域包括支援センターに相談してください。</p>
    <button class="btn ghost" data-v="kensa">本物の検査は何を見ている？</button>
    <p class="fine">このページは一般向けのまとめです。個別の判断は医師・専門職にご相談ください。</p>
    <button class="btn" data-v="home">ホームへ</button>
  </div>`;
  window.scrollTo(0,0);
  wait('[data-v]').then(v => v === 'kensa' ? learn(prevention) : home());
}

if (needSurvey()) survey(home); else home();
cloudInit();
