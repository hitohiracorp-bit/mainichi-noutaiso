/* ===== 毎日のミニゲーム =====
   どれも async (lv) => {score, wrong, stars, up, down, line}
   lv は 1〜10。up/down で次回のレベルが動く。 */

// 共通の外枠：見出し・残り時間・得点
function gframe(g, lv, body){
  app.innerHTML = `<div class="sheet game"><div class="hd"><span class="no">Lv${lv}</span><span class="tt">${g.name}</span><span class="pt">得点 <b id="gs">0</b></span></div><div class="tbar"><i></i></div><div id="gb">${body}</div></div>`;
  window.scrollTo(0,0);
}
function setScore(n){ const e = document.getElementById('gs'); if (e) e.textContent = n; }
function flash(el, ok){ if (!el) return; el.classList.remove('good','bad'); void el.offsetWidth; el.classList.add(ok ? 'good' : 'bad'); }
async function countdown(g, lv){
  gframe(g, lv, `<div class="cd">3</div>`);
  const el = app.querySelector('.cd');
  for (const t of ['3','2','1','スタート']) { el.textContent = t; await sleep(t === 'スタート' ? 450 : 650); }
}
// 時間切れまで round() を繰り返す。round は true を返すと続ける
async function playFor(ms, round){
  const t = timeBar(ms); let over = false;
  t.p.then(() => over = true);
  while (!over) { if (await round(() => over) === false) break; }
  t.stop();
}
// ボタンを1つ押すまで待つ（時間切れでも抜ける）
function tapOne(sel, isOver){
  return new Promise(res => {
    app.querySelectorAll(sel).forEach(b => b.onclick = () => res(b));
    const iv = setInterval(() => { if (isOver()) { clearInterval(iv); res(null); } }, 100);
  });
}
const starsBy = (s, a, b, c) => s >= c ? 3 : s >= b ? 2 : s >= a ? 1 : 0;

/* ---------- 1 おつりラッシュ（計算） ---------- */
async function gOtsuri(lv){
  const g = GAMES.otsuri; await countdown(g, lv);
  let sc = 0, ng = 0;
  gframe(g, lv, `<p class="q gq"></p><div class="opts"></div>`);
  setScore(0);
  await playFor(60000, async isOver => {
    let pay, price;
    if (lv <= 1) { pay = 100; price = 10 * (1 + R(9)); }
    else if (lv === 2) { pay = 500; price = 10 * (5 + R(44)); }
    else if (lv === 3) { pay = 1000; price = 10 * (10 + R(89)); }
    else if (lv <= 5) { pay = 1000; do { price = 101 + R(888); } while (price % 10 === 0); }
    else if (lv <= 7) { pay = pick([1000, 5000]); do { price = 101 + R(pay - 202); } while (price % 10 === 0); }
    else { pay = pick([5000, 10000]); do { price = 1001 + R(pay - 1102); } while (price % 10 === 0); }
    const opts = changeOpts(pay, price);
    app.querySelector('.gq').innerHTML = `${yen(pay)}で <span style="color:var(--blue)">${yen(price)}</span> のお会計。<br>おつりは？`;
    app.querySelector('#gb .opts').innerHTML = opts.map(o => `<button class="opt" data-v="${o}">${yen(o)}</button>`).join('');
    const b = await tapOne('#gb .opt', isOver); if (!b) return false;
    const ok = +b.dataset.v === pay - price;
    ok ? sc++ : ng++; setScore(sc); flash(b, ok);
    await sleep(ok ? 180 : 600);
  });
  const acc = sc / Math.max(1, sc + ng);
  return {score: sc, wrong: ng, stars: starsBy(sc, 4, 8, 12), up: sc >= 10 && acc >= .85, down: sc < 4 || acc < .6,
    line: sc >= 12 ? 'レジの人より速いかもしれません。' : sc >= 8 ? 'お釣りをごまかされる心配はなさそうです。' : '小銭は、ゆっくり数えるのが一番です。'};
}

/* ---------- 2 数字タッチ（注意） ---------- */
const KANA = 'あいうえおかきくけこさしすせそたちつてと';
function touchSeq(lv){
  if (lv <= 5) return Array.from({length:[0,9,12,16,20,25][lv]}, (_,i) => String(i + 1));
  const n = [0,0,0,0,0,0,10,12,16,20,24][lv]; const a = [];
  for (let i = 0; i < n / 2; i++) { a.push(String(i + 1)); a.push(KANA[i]); }
  return a;
}
async function gTouch(lv){
  const g = GAMES.touch; await countdown(g, lv);
  let sc = 0, ng = 0, rounds = 0;
  gframe(g, lv, `<p class="hint gh"></p><div class="tgrid"></div>`);
  await playFor(60000, async isOver => {
    const seq = touchSeq(lv); const cols = seq.length <= 9 ? 3 : seq.length <= 16 ? 4 : 5;
    const grid = app.querySelector('.tgrid'); grid.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
    grid.innerHTML = shuffle(seq).map(v => `<button class="opt tt" data-v="${v}">${v}</button>`).join('');
    let k = 0; const hint = app.querySelector('.gh');
    const show = () => hint.textContent = `つぎは「${seq[k]}」` + (lv >= 6 ? '（数字→ひらがな→数字…）' : '');
    show();
    while (k < seq.length) {
      const b = await tapOne('.tgrid .opt:not(.done)', isOver); if (!b) return false;
      if (b.dataset.v === seq[k]) { b.classList.add('done'); k++; sc++; setScore(sc); if (k < seq.length) show(); }
      else { ng++; flash(b, false); }
    }
    rounds++; hint.textContent = 'クリア！'; await sleep(400);
  });
  return {score: sc, wrong: ng, stars: starsBy(rounds, 1, 2, 3), up: rounds >= 3 && ng <= 3, down: rounds < 1,
    line: rounds >= 3 ? '目が速い。スーパーで特売品を見つけるのが得意なタイプです。' : rounds >= 1 ? '探しものの才能、あります。' : '数字は逃げません。ゆっくりで大丈夫。'};
}

/* ---------- 3 色ことば（注意の切りかえ） ---------- */
const COLS = [['あか','#d2352b'],['あお','#2c5d8f'],['きいろ','#d9a400'],['みどり','#2f8a4c']];
async function gIro(lv){
  const g = GAMES.iro; await countdown(g, lv);
  let sc = 0, ng = 0;
  gframe(g, lv, `<p class="rule"></p><div class="iro"></div><div class="opts c4">${COLS.map(([n,c],i) => `<button class="opt" data-i="${i}" style="font-size:15px">${n}</button>`).join('')}</div>`);
  await playFor(45000, async isOver => {
    const ink = R(4); let word; // 必ず文字を出す（Lv1を●にしていたら「文字が〇に化ける」と報告があった）
    if (lv <= 1) word = R(4) ? ink : R(4); // だいたい色と言葉が同じ
    else if (lv === 2) word = R(2) ? ink : R(4);
    else word = R(4) === 0 ? ink : (ink + 1 + R(3)) % 4;
    const ask = lv >= 5 && R(3) === 0 ? 'word' : 'ink';
    app.querySelector('.rule').innerHTML = ask === 'ink' ? '<b>文字の色</b>を押す' : '<b style="color:var(--red)">書いてある言葉</b>を押す';
    const el = app.querySelector('.iro');
    el.style.color = COLS[ink][1]; el.textContent = COLS[word][0];
    const b = await tapOne('#gb .opt', isOver); if (!b) return false;
    const ok = +b.dataset.i === (ask === 'ink' ? ink : word);
    ok ? sc++ : ng++; setScore(sc); flash(el, ok);
    await sleep(ok ? 120 : 500);
  });
  const acc = sc / Math.max(1, sc + ng);
  return {score: sc, wrong: ng, stars: starsBy(sc, 10, 18, 26), up: sc >= 20 && acc >= .9, down: acc < .7,
    line: acc >= .9 ? '「あか」と書いてある青に惑わされない。会議で流されないタイプです。' : 'つい文字を読んでしまう。それが人間です。'};
}

/* ---------- 4 カードめくり（記憶） ---------- */
const FACES = ['🍎','🐟','🌸','🚲','☂️','🎈','🍙','🐢','⏰','👓','🧦','🥕','🎹','🍵','🦆','🌙'];
async function gCard(lv){
  const g = GAMES.card; await countdown(g, lv);
  const pairs = [0,3,4,5,6,6,8,8,10,10,12][lv];
  let sc = 0, ng = 0, boards = 0;
  gframe(g, lv, `<p class="hint gh">同じ絵を2枚そろえる</p><div class="cards"></div>`);
  await playFor(75000, async isOver => {
    const deck = shuffle(shuffle(FACES).slice(0, pairs).flatMap(f => [f, f]));
    const cols = {6:3, 8:4, 10:5, 12:4, 16:4, 20:5, 24:6}[deck.length] || 4;
    const box = app.querySelector('.cards'); box.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
    box.innerHTML = deck.map((f,i) => `<button class="card2" data-i="${i}"><span>${f}</span></button>`).join('');
    // Lv7以上は最初に1.5秒だけ全部見せない（Lv6以下は見せる）
    if (lv <= 6) { box.querySelectorAll('.card2').forEach(c => c.classList.add('open')); await sleep(lv <= 2 ? 2000 : 1500); box.querySelectorAll('.card2').forEach(c => c.classList.remove('open')); }
    let left = pairs;
    while (left > 0) {
      const a = await tapOne('.card2:not(.open)', isOver); if (!a) return false;
      a.classList.add('open');
      const b = await tapOne('.card2:not(.open)', isOver); if (!b) return false;
      b.classList.add('open');
      if (deck[a.dataset.i] === deck[b.dataset.i]) { a.classList.add('got'); b.classList.add('got'); sc++; left--; setScore(sc); }
      else { ng++; await sleep(650); a.classList.remove('open'); b.classList.remove('open'); }
    }
    boards++; await sleep(400);
  });
  return {score: sc, wrong: ng, stars: starsBy(boards, 1, 2, 3), up: boards >= 2 && ng <= pairs, down: boards < 1,
    line: ng <= pairs ? '一度見た場所を覚えている。駐車場で車を見失わない人です。' : 'めくってから考える。行動派ですね。'};
}

/* ---------- 5 なかまさがし（ことば） ---------- */
const CATS = {
  '野菜':['にんじん','だいこん','ごぼう','ピーマン','なす','キャベツ','はくさい','れんこん','ほうれんそう','ブロッコリー','かぼちゃ','たまねぎ','オクラ','ねぎ','きゅうり','レタス'],
  '魚':['さんま','いわし','さば','あじ','まぐろ','かつお','たい','ぶり','さけ','ひらめ','かれい','にしん','たら','きす'],
  '動物':['きりん','ぞう','うさぎ','たぬき','きつね','くま','さる','しまうま','らくだ','ひつじ','やぎ','りす','ねこ','いぬ'],
  '乗り物':['でんしゃ','バス','タクシー','ひこうき','ふね','じてんしゃ','バイク','トラック','しんかんせん','ヘリコプター','ロープウェイ','いちりんしゃ'],
  'くだもの':['りんご','バナナ','ぶどう','みかん','もも','なし','かき','さくらんぼ','キウイ','パイナップル','レモン','びわ'],
  '文房具':['えんぴつ','けしゴム','じょうぎ','ホチキス','はさみ','のり','ふでばこ','クリップ','マーカー','コンパス','セロハンテープ','ノート']
};
async function gNakama(lv){
  const g = GAMES.nakama; await countdown(g, lv);
  const names = Object.keys(CATS); let sc = 0, ng = 0;
  gframe(g, lv, `<p class="rule"></p><div class="word big"></div><div class="tbar small"><i></i></div><div class="opts"><button class="opt" data-v="y">なかま</button><button class="opt" data-v="n">ちがう</button></div>`);
  let cat = pick(names), n = 0;
  const per = Math.max(1100, 3200 - lv * 210); // 1語あたりの時間
  await playFor(50000, async isOver => {
    if (n % 8 === 0) { cat = pick(names.filter(x => x !== cat)); app.querySelector('.rule').innerHTML = `<b>${cat}</b>の なかま？`; }
    n++;
    const yes = R(2) === 0;
    const w = yes ? pick(CATS[cat]) : pick(CATS[pick(names.filter(x => x !== cat && !(lv < 4 && ((cat === '野菜' && x === 'くだもの') || (cat === 'くだもの' && x === '野菜')))))]);
    const el = app.querySelector('.word'); el.textContent = w;
    const tb = app.querySelector('.tbar.small i'); tb.style.transition = 'none'; tb.style.width = '100%'; void tb.offsetWidth; tb.style.transition = `width ${per}ms linear`; tb.style.width = '0%';
    const b = await Promise.race([tapOne('#gb .opt', isOver), sleep(per).then(() => 'late')]);
    if (b === null) return false;
    const ok = b !== 'late' && (b.dataset.v === 'y') === yes;
    ok ? sc++ : ng++; setScore(sc); flash(el, ok);
    await sleep(ok ? 150 : 450);
  });
  const acc = sc / Math.max(1, sc + ng);
  return {score: sc, wrong: ng, stars: starsBy(sc, 10, 16, 22), up: acc >= .9 && sc >= 14, down: acc < .7,
    line: acc >= .9 ? 'ことばの棚が、よく整理されています。' : '「すいかは野菜か」みたいな迷いは、大人の証拠です。'};
}

/* ---------- 6 時計よみ（空間） ---------- */
function miniClock(h, m){
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  let t = ''; for (let i = 0; i < 12; i++) { const a = i * 30 * Math.PI / 180; t += `<line x1="${60+Math.sin(a)*46}" y1="${60-Math.cos(a)*46}" x2="${60+Math.sin(a)*54}" y2="${60-Math.cos(a)*54}" stroke="#2b2a27" stroke-width="${i%3?2:4}"/>`; }
  return `<svg viewBox="0 0 120 120" class="mclock"><circle cx="60" cy="60" r="57" fill="#fff" stroke="#2b2a27" stroke-width="3"/>${t}
    <line x1="60" y1="60" x2="60" y2="30" stroke="#2b2a27" stroke-width="6" stroke-linecap="round" transform="rotate(${ha} 60 60)"/>
    <line x1="60" y1="60" x2="60" y2="13" stroke="#2c5d8f" stroke-width="3.5" stroke-linecap="round" transform="rotate(${ma} 60 60)"/><circle cx="60" cy="60" r="4"/></svg>`;
}
async function gTokei(lv){
  const g = GAMES.tokei; await countdown(g, lv);
  let sc = 0, ng = 0;
  gframe(g, lv, `<p class="rule">数字のない時計。何時何分？</p><div class="clockwrap mc"></div><div class="opts"></div>`);
  const step = [0,60,30,15,10,5,5,1,1,1,1][lv];
  const fmt = (h, m) => `${h}:${String(m).padStart(2,'0')}`;
  await playFor(60000, async isOver => {
    const h = 1 + R(12), m = step === 60 ? 0 : R(60 / step) * step;
    const s = new Set([fmt(h, m)]);
    const near = lv >= 6;
    while (s.size < 4) {
      let hh = h, mm = m; const k = R(5);
      if (k === 0) hh = (h % 12) + 1; else if (k === 1) hh = h === 1 ? 12 : h - 1;
      else if (k === 2) mm = (m + (near ? 5 : step === 60 ? 0 : 30) + 60) % 60;
      else { hh = ((Math.round(m / 5) || 12) - 1) % 12 + 1; mm = (h % 12) * 5; } // 長短の取りちがえ
      if (k === 4) { hh = 1 + R(12); }
      s.add(fmt(hh, mm));
    }
    app.querySelector('.mc').innerHTML = miniClock(h, m);
    app.querySelector('#gb .opts').innerHTML = shuffle([...s]).map(v => `<button class="opt" data-v="${v}">${v}</button>`).join('');
    const b = await tapOne('#gb .opt', isOver); if (!b) return false;
    const ok = b.dataset.v === fmt(h, m);
    ok ? sc++ : ng++; setScore(sc); flash(b, ok);
    await sleep(ok ? 180 : 650);
  });
  const acc = sc / Math.max(1, sc + ng);
  return {score: sc, wrong: ng, stars: starsBy(sc, 6, 11, 16), up: sc >= 12 && acc >= .85, down: sc < 5 || acc < .6,
    line: acc >= .85 ? '駅の時計だけで電車に間に合う人です。' : '長い針と短い針、たまに入れかわりますよね。'};
}

/* ---------- 買い物メモ（覚えて、最後に思い出す） ---------- */
const SHOP = ['たまご','ぎゅうにゅう','とうふ','なっとう','パン','バナナ','トマト','ねぎ','しょうゆ','ティッシュ','でんち','せっけん','ヨーグルト','ちくわ','みそ','ハム','こめ','のり','おちゃ','はぶらし'];
async function memoShow(lv){
  const n = Math.min(7, 2 + Math.ceil(lv / 2)); // Lv1:3こ … Lv9以上:7こ
  const list = shuffle(SHOP).slice(0, n);
  app.innerHTML = `<div class="sheet"><div class="hd"><span class="no">Lv${lv}</span><span class="tt">買い物メモ</span></div>
    ${sensei(`買い物メモを覚えてください。<b>最後に</b>お店で選んでもらいます。`)}
    <div class="memo">${list.map(w => `<div>・${w}</div>`).join('')}</div><div class="tbar"><i></i></div><p class="hint">${n * 2 + 2}秒で消えます</p></div>`;
  await timeBar((n * 2 + 2) * 1000).p;
  return list;
}
async function memoRecall(lv, list){
  const shelf = shuffle(list.concat(shuffle(SHOP.filter(w => !list.includes(w))).slice(0, 12 - list.length)));
  app.innerHTML = `<div class="sheet"><div class="hd"><span class="no">Lv${lv}</span><span class="tt">お店にて</span></div>
    ${sensei(`最初の買い物メモ、何でしたっけ？　<b>${list.length}こ</b>選んでください。`)}
    <div class="pick"></div><button class="btn" data-v="ok"></button></div>`;
  const sel = await multiPick(shelf, list.length);
  const hit = sel.filter(w => list.includes(w)).length;
  reveal(shelf, sel, w => list.includes(w));
  app.querySelector('[data-v="ok"]').remove();
  await mark(hit === list.length);
  const miss = list.filter(w => !sel.includes(w));
  app.querySelector('.sheet').insertAdjacentHTML('beforeend', sensei(hit === list.length ? '全部買えました。おつかい名人です。' : `「${miss.join('・')}」を買い忘れました。家に帰ってから気づくやつです。`));
  await next('今日の結果へ');
  return {score: hit, wrong: list.length - hit, stars: hit === list.length ? 3 : hit >= list.length - 1 ? 2 : hit >= 1 ? 1 : 0,
    up: hit === list.length, down: hit < list.length - 2};
}

const GAMES = {
  otsuri: {name:'おつりラッシュ', area:'計算', fn: gOtsuri, desc:'60秒で、おつりを何問答えられるか。', tip:'頭の中に数字を置いたまま操作する力（作業記憶）を使います。'},
  touch:  {name:'数字タッチ', area:'注意', fn: gTouch, desc:'1から順番に、できるだけ速くタッチ。', tip:'見るべきものを探して、順番どおりに進める力を使います。'},
  iro:    {name:'色ことば', area:'切りかえ', fn: gIro, desc:'文字を読まずに「文字の色」を押す。', tip:'つい読んでしまう反応をおさえる力を使います。'},
  card:   {name:'カードめくり', area:'記憶', fn: gCard, desc:'同じ絵のカードを2枚ずつそろえる。', tip:'見た場所を短いあいだ覚えておく力を使います。'},
  nakama: {name:'なかまさがし', area:'ことば', fn: gNakama, desc:'出てきたことばが、お題のなかまかどうか。', tip:'ことばを仲間分けして、すばやく判断する力を使います。'},
  tokei:  {name:'時計よみ', area:'空間', fn: gTokei, desc:'数字のない時計を、すばやく読む。', tip:'針の向きから時刻を読みとる、空間の感覚を使います。'}
};
