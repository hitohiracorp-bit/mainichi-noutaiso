/* ---------- タイトル ---------- */
function testTitle(){
  const best = lsGet('ninchi_best');
  app.innerHTML = `<div class="sheet">
    <div style="margin-top:10px"><span class="stamp">くそ判定つき</span></div>
    <h1>たぶん<br>大丈夫テスト</h1>
    <p class="sub">本気の脳トレ 7問・30点満点</p>
    ${sensei('検査官のミミズクです。<br>これは認知症の検査の<b>マネをした本気の脳トレ</b>です。診断ではありません。でも手は抜きません。')}
    <button class="btn big" data-v="go">はじめる（約5分）</button>
    <button class="btn ghost" data-v="learn">本物の検査は何を見ている？</button>
    ${best !== null ? `<p class="best">これまでの最高：${best}点</p>` : ''}
    <button class="btn ghost" data-v="home">ホームへもどる</button>
    <p class="fine">※このゲームで認知症かどうかはわかりません。点数は眠さ・慣れ・スマホの操作でかなり変わります。</p>
  </div>`;
  window.scrollTo(0,0);
  wait('[data-v]').then(v => v === 'go' ? run() : v === 'home' ? home() : learn(testTitle));
}

/* ---------- 1 いまはいつ？ ---------- */
async function g1(){
  await intro(1, 'いまはいつ？', '今日の日付と曜日を答えます。<br>スマホの時計を見るのは<b>禁止</b>です。', '簡単でしょう？　みなさん、そう言います。');
  const d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate(), w = d.getDay();
  const last = new Date(y, m, 0).getDate();
  const SEA = m>=3&&m<=5?'春':m>=6&&m<=8?'夏':m>=9&&m<=11?'秋':'冬';
  const seaOk = [SEA]; // 季節の変わり目は前の季節もよしとする
  if ([3,6,9,12].includes(m)) seaOk.push({3:'冬',6:'春',9:'夏',12:'秋'}[m]);
  let days = [];
  for (let k = -3; k <= 3; k++) { const v = dd + k; if (v >= 1 && v <= last) days.push(v); }
  days = shuffle(days.filter(v => v !== dd)).slice(0,3).concat(dd).sort((a,b)=>a-b);
  const qs = [
    {q:'今年は西暦何年？', ok:[y+'年'], o:[y-1,y,y+1,y+2].map(v=>v+'年'), c:'', ng:'年末年始は、誰でもそうなります。'},
    {q:'今は何月？', ok:[m+'月'], o:Array.from({length:12},(_,i)=>(i+1)+'月'), c:'c4', ng:'カレンダーをめくり忘れていませんか。'},
    {q:'今日は何日？', ok:[dd+'日'], o:days.map(v=>v+'日'), c:'', ng:'給料日以外は覚えていない派ですね。'},
    {q:'今日は何曜日？', ok:[W7[w]+'曜日'], o:W7.split('').map(c=>c+'曜日'), c:'c4', ng:'わかります。連休明けはそうなります。'},
    {q:'今の季節は？', ok:seaOk, o:['春','夏','秋','冬'], c:'c4', ng:'最近は春と秋が短いですからね。'}
  ];
  let sc = 0;
  for (let i = 0; i < qs.length; i++) {
    const Q = qs[i];
    frame('1/7', 'いまはいつ？', `<p class="q">${Q.q}</p><div class="opts ${Q.c}">${Q.o.map(o=>`<button class="opt" data-v="${o}">${o}</button>`).join('')}</div><p class="say"></p>`, `${i+1}/5`);
    const v = await wait('.opt');
    const ok = Q.ok.includes(v); if (ok) sc++;
    await mark(ok);
    if (!ok) { app.querySelector('.say').textContent = Q.ng; await sleep(1300); }
  }
  S.sc.g1 = sc;
}

/* ---------- 2 3つのことば ---------- */
async function g2(){
  await intro(2, '3つのことば', '3つのことばを覚えてください。<br><b>あとでもう一度</b>聞きます。', '声に出して覚えるのがコツです。ここだけの話。');
  const pool = shuffle(WORDS);
  S.words = pool.slice(0,3); S.seen = pool.slice(3,9); S.rest = pool.slice(9);
  frame('2/7', '3つのことば', `<div class="words">${S.words.map(w=>`<div class="word">${w}</div>`).join('')}</div><div class="tbar"><i></i></div><p class="hint">5秒で消えます</p>`);
  await timeBar(5000).p;
  frame('2/7', '3つのことば', `<p class="q">いま見た3つは？</p><div class="pick"></div><button class="btn" data-v="ok"></button>`);
  const opts = shuffle(S.words.concat(S.seen));
  const sel = await multiPick(opts, 3);
  const sc = sel.filter(w => S.words.includes(w)).length;
  S.sc.g2 = sc;
  reveal(opts, sel, w => S.words.includes(w));
  await mark(sc === 3);
  app.querySelector('[data-v="ok"]').remove();
  app.querySelector('.sheet').insertAdjacentHTML('beforeend', sensei(sc === 3 ? '全問正解。……では、この3つ、<b>最後まで覚えておいてください</b>。' : `${sc}つ正解。まだ大丈夫、<b>最後にもう一度</b>聞きますから。`));
  await next();
}
function reveal(opts, sel, isOk){
  app.querySelectorAll('.pick .opt').forEach((b,i) => {
    const w = opts[i]; b.onclick = null;
    if (isOk(w)) b.classList.add('hit'); else if (sel.includes(w)) b.classList.add('miss');
  });
}

/* ---------- 3 おつり ---------- */
function changeOpts(pay, price){
  const c = pay - price, s = new Set([c]);
  // ありがちなまちがい：くり下がりを忘れる（各けたで大きい方から小さい方を引く）
  const a = String(pay).padStart(5,'0'), b = String(price).padStart(5,'0');
  let nb = ''; for (let i = 0; i < 5; i++) nb += Math.abs(+a[i] - +b[i]);
  const cands = [+nb, c+10, c-10, c+100, c-100, c+1, c-1, c+110];
  for (const v of shuffle(cands)) { if (s.size >= 4) break; if (v > 0 && v !== c) s.add(v); }
  return shuffle([...s]);
}
async function g3(){
  await intro(3, 'おつり道場', 'お会計のおつりを答えます。<br>1問<b>10秒</b>。5問。', '暗算です。指を使ってもかまいません。見ませんから。');
  const probs = [];
  for (let i = 0; i < 4; i++) {
    const pay = i < 2 ? 1000 : (i === 2 ? 5000 : 10000);
    let price; do { price = 100 + R(pay === 1000 ? 890 : pay - 200); } while (price % 10 === 0 || price % 100 < 11);
    probs.push({pay, price});
  }
  probs.push({pay:1000, price:1000, trick:true});
  let sc = 0;
  for (let i = 0; i < probs.length; i++) {
    const {pay, price, trick} = probs[i];
    const opts = trick ? shuffle([0,1000,100,10]) : changeOpts(pay, price);
    frame('3/7', 'おつり道場', `<div class="tbar"><i></i></div><p class="q">${yen(pay)}出しました。<br>お会計は <span style="color:var(--blue)">${yen(price)}</span>。<br>おつりは？</p><div class="opts">${opts.map(o=>`<button class="opt" data-v="${o}">${yen(o)}</button>`).join('')}</div><p class="say"></p>`, `${i+1}/5`);
    const t = timeBar(10000);
    const v = await Promise.race([wait('.opt'), t.p]); t.stop();
    const ok = +v === pay - price && v !== '__timeout'; if (ok) sc++;
    await mark(ok);
    const say = app.querySelector('.say');
    if (trick) { say.textContent = ok ? 'まれに、こういう日もあります。' : 'ぴったりでした。こういう日もあります。'; await sleep(1500); }
    else if (v === '__timeout') { say.textContent = `時間切れ。正解は${yen(pay-price)}です。`; await sleep(1400); }
    else if (!ok) { say.textContent = `正解は${yen(pay-price)}。レジの人は優しかったはずです。`; await sleep(1400); }
  }
  S.sc.g3 = sc;
}

/* ---------- 4 数字を逆から ---------- */
async function g4(){
  await intro(4, '数字を逆から', '数字がひとつずつ出ます。<br>出た順と<b>逆から</b>押してください。', '電話番号を聞き返すことが多い方は、ちょっと苦手かもしれません。');
  let sc = 0; const lens = [3,4,5,6];
  for (let i = 0; i < lens.length; i++) {
    const L = lens[i]; const ds = [];
    while (ds.length < L) { const v = R(10); if (v !== ds[ds.length-1]) ds.push(v); }
    frame('4/7', '数字を逆から', `<p class="hint">${L}けた・よく見て</p><div class="digit"></div>`, `${i+1}/4`);
    const el = app.querySelector('.digit');
    await sleep(600);
    for (const v of ds) { el.textContent = v; await sleep(850); el.textContent = ''; await sleep(250); }
    frame('4/7', '数字を逆から', `<p class="q" style="text-align:center">逆から押してください</p><div class="slots">${'<span></span>'.repeat(L)}</div>
      <div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>`<button class="opt" data-n="${n}">${n}</button>`).join('')}<button class="opt" data-n="del" style="font-size:16px">けす</button><button class="opt" data-n="0">0</button><span></span></div><p class="say"></p>`, `${i+1}/4`);
    const inp = await new Promise(res => {
      const a = []; const slots = app.querySelectorAll('.slots span');
      app.querySelectorAll('.pad .opt').forEach(b => b.onclick = () => {
        if (b.dataset.n === 'del') a.pop(); else if (a.length < L) a.push(+b.dataset.n);
        slots.forEach((s,k) => s.textContent = a[k] ?? '');
        if (a.length === L) setTimeout(() => res(a.slice()), 250);
      });
    });
    const want = ds.slice().reverse();
    const ok = inp.join('') === want.join(''); if (ok) sc++;
    await mark(ok);
    if (!ok) { app.querySelector('.say').textContent = `正解は ${want.join(' ')}（出た順は ${ds.join(' ')}）`; await sleep(1700); }
  }
  S.sc.g4 = sc;
}

/* ---------- 宅配便 ---------- */
async function interrupt(){
  frame('…', 'ちょっと休憩', `<div class="pinpon">ピンポーン</div>${sensei('あ、宅配便だ。すみません、ちょっと出ます。')}`);
  await sleep(2600);
  frame('…', 'ちょっと休憩', sensei('お待たせしました。通販で買った「脳にいい」サプリでした。<br>では、つづきを。'));
  await next('つづける');
}

/* ---------- 5 野菜だけ ---------- */
async function g5(){
  await intro(5, '野菜だけタップ', '16この中から<b>野菜だけ</b>を全部タップ。<br>制限時間<b>20秒</b>。', '本物の検査では「野菜の名前をできるだけ言ってください」と聞くことがあります。ここでは選ぶだけ。親切でしょう。');
  const veg = shuffle(VEG).slice(0,9), non = shuffle(NON).slice(0,5), amb = shuffle(Object.keys(AMB)).slice(0,2);
  const all = shuffle(veg.concat(non, amb));
  frame('5/7', '野菜だけタップ', `<div class="tbar"><i></i></div><div class="opts c4 pick">${all.map((w,i)=>`<button class="opt" data-i="${i}" style="font-size:14px;padding:14px 2px">${w}</button>`).join('')}</div><button class="btn" data-v="end">おわり</button>`);
  const sel = new Set();
  app.querySelectorAll('.pick .opt').forEach(b => b.onclick = () => { const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); b.classList.toggle('on', sel.has(i)); });
  const t = timeBar(20000);
  await Promise.race([wait('[data-v="end"]'), t.p]); t.stop();
  const picked = [...sel].map(i => all[i]);
  const hits = picked.filter(w => veg.includes(w)).length, wrong = picked.filter(w => non.includes(w)).length;
  const sc = Math.max(0, Math.min(4, Math.round((hits - wrong) / 9 * 4)));
  S.sc.g5 = sc;
  app.querySelectorAll('.pick .opt').forEach((b,i) => {
    b.onclick = null; const w = all[i];
    if (veg.includes(w)) b.classList.add('hit'); else if (amb.includes(w)) b.classList.add('amb'); else if (sel.has(i)) b.classList.add('miss');
    if (sel.has(i)) b.innerHTML = w + '<small>（選んだ）</small>';
  });
  app.querySelector('[data-v="end"]').remove();
  app.querySelector('.tbar').remove();
  await mark(sc >= 3);
  app.querySelector('.sheet').insertAdjacentHTML('beforeend',
    `<p class="res-q">野菜 ${hits}/9・まちがい ${wrong} → <b>${sc}点</b>（緑＝野菜、赤＝選んだけど野菜じゃない）</p>
     <div class="note"><b>点線のふたつは、どちらでも正解にしました。</b><br>${amb.map(w=>`<b>${w}</b>：${AMB[w]}`).join('<br>')}</div>`);
  await next();
}

/* ---------- 6 時計の針 ---------- */
function clockSVG(){
  let nums = '';
  for (let i = 1; i <= 12; i++) { const a = i * 30 * Math.PI / 180; nums += `<text x="${120 + Math.sin(a)*88}" y="${120 - Math.cos(a)*88 + 8}" text-anchor="middle" font-size="22" font-weight="900" fill="#2b2a27">${i}</text>`; }
  let ticks = '';
  for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, r1 = i % 5 ? 106 : 100; ticks += `<line x1="${120+Math.sin(a)*r1}" y1="${120-Math.cos(a)*r1}" x2="${120+Math.sin(a)*110}" y2="${120-Math.cos(a)*110}" stroke="#2b2a27" stroke-width="${i%5?1:2.5}"/>`; }
  return `<svg class="clock" viewBox="0 0 240 240"><circle cx="120" cy="120" r="114" fill="#fff" stroke="#2b2a27" stroke-width="4"/>${ticks}${nums}
    <g id="ans" opacity="0"><line id="ah" x1="120" y1="120" x2="120" y2="62" stroke="#d2352b" stroke-width="7" stroke-linecap="round" opacity=".45"/><line id="am" x1="120" y1="120" x2="120" y2="30" stroke="#d2352b" stroke-width="4" stroke-linecap="round" opacity=".45"/></g>
    <line id="hh" x1="120" y1="120" x2="120" y2="62" stroke="#2b2a27" stroke-width="8" stroke-linecap="round"/>
    <line id="mh" x1="120" y1="120" x2="120" y2="30" stroke="#2c5d8f" stroke-width="5" stroke-linecap="round"/>
    <circle cx="120" cy="120" r="6" fill="#2b2a27"/></svg>`;
}
const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
async function g6(){
  await intro(6, '時計の針', '言われた時刻に<b>針を合わせて</b>ください。<br>ドラッグで回します。', '時計の絵を描いてもらう検査があります。針の位置で、空間の感覚や段取りの力がわかるそうです。');
  const [h, m] = pick([[10,10],[8,20],[3,45],[11,50],[2,35],[7,5],[4,40]]);
  frame('6/7', '時計の針', `<p class="q" style="text-align:center;margin:6px 0">${h}時${m}分 にしてください</p>
    <div class="seg"><button class="opt on" data-hand="h">短い針（時）</button><button class="opt" data-hand="m">長い針（分）</button></div>
    <div class="clockwrap">${clockSVG()}</div><button class="btn" data-v="done">できた</button><p class="say"></p>`);
  const t0 = Date.now();
  const svg = app.querySelector('svg.clock'), hh = svg.querySelector('#hh'), mh = svg.querySelector('#mh');
  const ang = {h:0, m:0}; let act = 'h', drag = false, movedH = false;
  const segs = app.querySelectorAll('[data-hand]');
  const setAct = a => { act = a; segs.forEach(b => b.classList.toggle('on', b.dataset.hand === a)); };
  segs.forEach(b => b.onclick = () => setAct(b.dataset.hand));
  const draw = () => { hh.setAttribute('transform', `rotate(${ang.h} 120 120)`); mh.setAttribute('transform', `rotate(${ang.m} 120 120)`); };
  const upd = e => {
    const r = svg.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width/2), y = e.clientY - (r.top + r.height/2);
    let a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    if (act === 'm') a = Math.round(a / 6) * 6 % 360;
    ang[act] = a; if (act === 'h') movedH = true; draw();
  };
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); upd(e); });
  svg.addEventListener('pointermove', e => { if (drag) upd(e); });
  const end = () => { if (drag && act === 'h' && movedH) setAct('m'); drag = false; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  await wait('[data-v="done"]');
  const sec = (Date.now() - t0) / 1000;
  const wantH = ((h % 12) + m / 60) * 30, wantM = m * 6;
  const okH = angDiff(ang.h, wantH) <= 15, okM = angDiff(ang.m, wantM) <= 6;
  const sc = (okH ? 1 : 0) + (okM ? 1 : 0) + (okH && okM && sec <= 25 ? 1 : 0);
  S.sc.g6 = sc;
  svg.querySelector('#ah').setAttribute('transform', `rotate(${wantH} 120 120)`);
  svg.querySelector('#am').setAttribute('transform', `rotate(${wantM} 120 120)`);
  svg.querySelector('#ans').setAttribute('opacity', '1');
  app.querySelector('[data-v="done"]').remove();
  app.querySelectorAll('[data-hand]').forEach(b => b.onclick = null);
  drag = false; svg.style.pointerEvents = 'none';
  await mark(okH && okM);
  let msg;
  if (okH && okM) msg = sec <= 25 ? `完璧。${Math.round(sec)}秒でした。` : `正解。ただ${Math.round(sec)}秒かかったので、早さの1点はなしです。`;
  else if (!okH && okM) msg = m >= 30 ? `短い針がおしい。${m}分なら、短い針は次の数字に<b>だいぶ近づいて</b>います。` : '短い針がずれています。分が進むと、短い針も少しずつ動きます。';
  else if (okH) msg = '長い針がずれています。「10分」は数字の「2」の位置です。';
  else msg = 'うすい赤が正解の位置です。デジタル時計に慣れると、みなさんこうなります。';
  app.querySelector('.say').innerHTML = msg + `（${sc}点）`;
  await next();
}

/* ---------- 7 思い出す ---------- */
async function g7(){
  await intro(7, 'さっきの3つ', '2問目で覚えた<b>3つのことば</b>を選んでください。', '宅配便のせいで忘れた、は通用しません。');
  const opts = shuffle(S.words.concat(shuffle(S.seen).slice(0,4), S.rest.slice(0,5)));
  frame('7/7', 'さっきの3つ', `<p class="q">最初に覚えた3つは？</p><div class="pick"></div><button class="btn" data-v="ok"></button>`);
  const sel = await multiPick(opts, 3);
  const hit = sel.filter(w => S.words.includes(w)).length;
  S.sc.g7 = hit * 2;
  reveal(opts, sel, w => S.words.includes(w));
  await mark(hit === 3);
  app.querySelector('[data-v="ok"]').remove();
  const lure = sel.filter(w => S.seen.includes(w));
  app.querySelector('.sheet').insertAdjacentHTML('beforeend', sensei(
    hit === 3 ? '全部覚えていました。宅配便にも負けませんでしたね。' :
    lure.length ? `「${lure[0]}」は、2問目で<b>まちがいの選択肢</b>として見せたことばです。見覚えがあるのに、覚えたものではない。脳はよくこうなります。` :
    `正解は「${S.words.join('・')}」でした。`));
  await next('結果を見る');
}

/* ---------- 結果 ---------- */
const VERDICT = [
  {min:28, stamp:'たぶん大丈夫（本気で）', lines:[
    ['脳年齢','新品（ただし説明書は読まないタイプ）','新品同様の中古','生まれたて（ただし今朝の朝ごはんは思い出せない）'],
    ['脳の状態','有給明けの月曜朝（やる気以外は満タン）','締め切り前日の夜','ゲームのセーブ直後'],
    ['家電でいうと','最新型の炊飯器（機能が多すぎて使いこなせていない）','買ったばかりのスマホ（保護フィルムがまだ気泡だらけ）','高級な電動歯ブラシ（充電を忘れがち）']]},
  {min:24, stamp:'たぶん大丈夫', lines:[
    ['脳年齢','だいたい年相応（自己申告より3歳上）','実年齢（たまに10歳若いと言い張る）','年相応（ただし誕生日がくると1歳ふえる）'],
    ['脳の状態','昼ごはん後の14時','ノートパソコンの電池残り40%','タブを37個開いたブラウザ'],
    ['家電でいうと','まだまだ使える扇風機（首ふりがときどき止まる）','実家のテレビ（リモコンのボタンの文字が消えている）','よく働く洗濯機（脱水のときだけうるさい）']]},
  {min:18, stamp:'たぶん大丈夫（たぶん）', lines:[
    ['脳年齢','昨夜の寝不足ぶん＋5歳','スマホの使用時間ぶん＋8歳','繁忙期ぶん＋7歳'],
    ['脳の状態','通知が99件たまったスマホ','金曜日の17時58分','メガネを頭にのせたままメガネを探している'],
    ['家電でいうと','リモコンの電池が弱ってきたテレビ','フィルター掃除を3年していないエアコン','冷蔵庫（開けた瞬間に何を取りに来たか忘れる）']]},
  {min:0, stamp:'たぶん大丈夫（今日はもう寝てください）', lines:[
    ['脳年齢','判定不能（集中できていなかった可能性大）','測定中にどこかへ出かけていた','計測器のほうがこわれていたことにします'],
    ['脳の状態','テスト中に宅配便が来た人','画面を見ていなかった人','片手でごはんを食べながらやった人'],
    ['家電でいうと','コンセントが抜けている（本体は無事）','省エネモード中','電源ボタンを長押ししないと起きないタイプ']]}
];
function result(){
  if (!S.res) {
    const total = Object.values(S.sc).reduce((a,b) => a + b, 0);
    const V = VERDICT.find(v => total >= v.min);
    S.res = {total, V, sec: Math.round((Date.now() - S.t0) / 1000), lines: V.lines.map(([k, ...vs]) => [k, pick(vs)])};
    const best = +(lsGet('ninchi_best') ?? -1);
    if (total > best) lsSet('ninchi_best', total);
  }
  const {total, V, sec, lines} = S.res;
  const doms = DOMAINS.map(d => ({...d, v: d.keys.reduce((a,k) => a + (S.sc[k] || 0), 0)}));
  const low = total < 24;
  const share = `たぶん大丈夫テスト ${total}/30点\n総合判定：${V.stamp}\n${lines[0][0]}：${lines[0][1]}\n#たぶん大丈夫テスト`;
  app.innerHTML = `<div class="sheet">
    <div class="hd"><span class="no">結果</span><span class="tt">採点しました</span><span class="pt">${Math.floor(sec/60)}分${sec%60}秒</span></div>
    <div class="score">${total}<small> / 30</small></div>
    <div class="verdict"><span class="stamp">総合判定：${V.stamp}</span></div>
    <div class="lines">${lines.map(([k,v]) => `${k}：<b>${v}</b>`).join('<br>')}</div>
    <h2>どこが得意で、どこが苦手？</h2>
    ${doms.map(d => `<div class="dom"><div class="lb"><span>${d.name}<span style="color:var(--sub)">（${d.real}）</span></span><span>${d.v}/${d.max}</span></div><div class="bar"><i style="width:${d.v/d.max*100}%"></i></div></div>`).join('')}
    <div class="note ${low ? 'strong' : ''}">
      <b>これはゲームです。</b>点数で認知症かどうかはわかりません。点数は眠さ・緊張・慣れ・スマホの操作で大きく変わります。<br>
      ${low ? 'それでも、<b>もの忘れが前より増えた</b>、<b>同じことを何度も聞くと言われる</b>など、ふだんの生活で気になる変化があるなら、かかりつけ医か地域包括支援センターに相談してみてください。早めに気づくほど、できることが多くなります。' : 'ふだんの生活で気になる変化があるときは、点数ではなくその変化のほうを、かかりつけ医か地域包括支援センターに相談してください。'}
    </div>
    <button class="btn" data-v="learn">本物の検査は何を見ている？</button>
    <button class="btn ghost" data-v="copy">結果をコピー</button>
    <button class="btn ghost" data-v="again">もう一度</button>
    <button class="btn ghost" data-v="title">ホームへ</button>
  </div>`;
  window.scrollTo(0,0);
  const loop = () => wait('[data-v]').then(async v => {
    if (v === 'copy') {
      const b = app.querySelector('[data-v="copy"]');
      try { await navigator.clipboard.writeText(share); b.textContent = 'コピーしました'; } catch(e) { b.textContent = 'コピーできませんでした'; }
      return loop();
    }
    if (v === 'learn') return learn(result);
    if (v === 'again') return run();
    home();
  });
  loop();
}

/* ---------- 本物の検査は何を見ている？ ---------- */
function learn(back){
  const keep = S ? {...S} : null;
  app.innerHTML = `<div class="sheet learn">
    <div class="hd"><span class="no">解説</span><span class="tt">本物の検査は何を見ている？</span></div>
    ${sensei('ここからは、くそ判定なしの<b>まじめな話</b>です。')}
    <h2>このゲームと本物の検査の対応</h2>
    <div class="card"><div class="k">1 いまはいつ？ → 見当識</div><p>今がいつか、ここがどこかを正しくつかめているか。本物の検査でも日付や場所をたずねます。</p></div>
    <div class="card"><div class="k">2・7 3つのことば → 記憶</div><p>覚える力と、<b>しばらく別のことをしてから思い出す力</b>。アルツハイマー型認知症では、早い段階から「あとで思い出す」が苦手になりやすいと言われます。宅配便は、そのための「別のこと」でした。</p></div>
    <div class="card"><div class="k">3・4 おつり・数字を逆から → 注意・作業記憶</div><p>頭の中に数字をおいたまま操作する力。計算や数字の逆唱は、多くの検査で使われます。</p></div>
    <div class="card"><div class="k">5 野菜だけ → ことば</div><p>本物では「決められた仲間のことばを、時間内にできるだけたくさん言う」形が多く、ことばを引き出す力や段取りを見ます。</p></div>
    <div class="card"><div class="k">6 時計の針 → 空間・段取り</div><p>時計の絵を描いてもらう「時計描画テスト」があります。数字の配置や針の位置から、空間の感覚や計画する力を見ます。</p></div>

    <h2>よく使われる検査</h2>
    <div class="card"><div class="k">改訂長谷川式簡易知能評価スケール（HDS-R）</div><div class="g">日本で広く使われる・30点満点</div><p>口頭の質問だけで10分ほど。20点以下で認知症の疑いとする目安があります。</p></div>
    <div class="card"><div class="k">MMSE</div><div class="g">世界で広く使われる・30点満点</div><p>書く・図形を写すなどの課題も入ります。23点以下を疑いの目安とすることが多い検査です。</p></div>
    <div class="card"><div class="k">MoCA-J</div><div class="g">30点満点</div><p>軽度認知障害（MCI）に気づくのに向くとされ、25点以下を疑いの目安とします。</p></div>
    <div class="card"><div class="k">時計描画テスト</div><p>紙に時計を描いてもらう検査。ほかの検査と組み合わせて使われます。</p></div>
    <div class="card"><div class="k">運転免許の認知機能検査</div><p>75歳以上の方が免許を更新するときに受けます。</p></div>
    <p class="fine">※このゲームの問題は、本物の検査の問題文を使わず、雰囲気だけまねて作ったオリジナルです。</p>

    <h2>大事なこと</h2>
    <ul>
      <li><b>点数だけで認知症とは決まりません。</b>医師が、ふだんの生活の様子・これまでの経過・血液検査や画像検査などとあわせて判断します。</li>
      <li>点数は、緊張・耳や目の聞こえ見え・眠気・気分の落ち込み・慣れでも変わります。</li>
      <li><b>治る病気がまぎれていることがあります。</b>甲状腺の病気、ビタミン不足、正常圧水頭症、慢性硬膜下血腫など。だから早めの受診が大切です。</li>
      <li>家族がいきなりテストのように問いただすと、本人の自尊心を傷つけることがあります。検査は、医療者が説明したうえで行うものです。</li>
    </ul>

    <h2>気になったら、ここに相談</h2>
    <ul>
      <li><b>かかりつけ医</b>：まずはここから。必要なら専門の病院を紹介してもらえます。</li>
      <li><b>もの忘れ外来・認知症外来</b>：専門の外来。</li>
      <li><b>地域包括支援センター</b>：市区町村ごとにある、高齢者の暮らしの相談窓口。無料。家族だけの相談もできます。</li>
      <li><b>認知症疾患医療センター</b>：都道府県や政令指定都市が指定する専門の医療機関。</li>
      <li><b>認知症の人と家族の会</b>：本人・家族のための電話相談をしています。</li>
    </ul>
    <p class="fine">このページは一般向けのまとめです。個別の判断は医師・専門職にご相談ください。</p>
    <button class="btn" data-v="back">もどる</button>
  </div>`;
  window.scrollTo(0,0);
  wait('[data-v="back"]').then(() => { if (keep) S = keep; back(); });
}

/* ---------- 流れ ---------- */
async function run(){
  newRun();
  await g1(); await g2(); await g3(); await g4();
  await interrupt();
  await g5(); await g6(); await g7();
  result();
}

