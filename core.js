const app = document.getElementById('app');
const R = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[R(a.length)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lsGet = k => { try { return localStorage.getItem(k); } catch(e) { return null; } };
const lsSet = (k,v) => { try { localStorage.setItem(k,v); } catch(e) {} };
const yen = n => n.toLocaleString('ja-JP') + '円';

/* アプリ版の広告と買い切り。ウェブには window.APP_STORE が無いので、どれも何もしない。
   このアプリの広告は「1日ぶんを終えてホームへ戻るとき」だけ。問題の途中では出さない。 */
const INAPP = () => !!window.APP_STORE;
const adBreak = () => window.APP_STORE ? window.APP_STORE.next() : Promise.resolve(false);
const adShop = () => { if (window.APP_STORE) window.APP_STORE.open(); };

/* ---------- データ ---------- */
const WORDS = ['えんぴつ','かさ','みかん','ふうせん','はさみ','きゅうり','ほうき','めがね','たいこ','ぼうし','やかん','ふでばこ','くつした','とけい','かがみ','ちくわ','はぶらし','うちわ','せっけん','ふとん'];
const VEG = ['にんじん','だいこん','ごぼう','ピーマン','なす','キャベツ','はくさい','れんこん','ほうれんそう','ブロッコリー','かぼちゃ','たまねぎ','オクラ','ねぎ'];
const NON = ['りんご','バナナ','ぶどう','さんま','とうふ','こんにゃく','ちくわ','せんべい','みかん','もち','たまご','のり'];
const AMB = {
  'いちご':'国の統計では「野菜」（果実的野菜）。お店では果物の顔をしています。',
  'すいか':'国の統計では「野菜」（果実的野菜）。夏の果物売り場の主役ですが。',
  'メロン':'国の統計では「野菜」（果実的野菜）。贈答品のときだけ果物になります（うそ）。',
  'しいたけ':'国の統計では野菜ではなく「特用林産物」。でも八百屋さんにいます。'
};
const W7 = '日月火水木金土';

const DOMAINS = [
  {id:'kentou', name:'いまはいつ？', real:'見当識', max:5, keys:['g1']},
  {id:'kioku',  name:'覚える・思い出す', real:'記憶', max:9, keys:['g2','g7']},
  {id:'chui',   name:'おつり・逆から', real:'注意・計算', max:9, keys:['g3','g4']},
  {id:'kotoba', name:'野菜だけ', real:'ことば', max:4, keys:['g5']},
  {id:'kukan',  name:'時計の針', real:'空間・段取り', max:3, keys:['g6']}
];

let S;
function newRun(){ S = {sc:{}, t0:Date.now(), words:[], seen:[], rest:[]}; }

/* ---------- 画面の部品 ---------- */
function sensei(text){ return `<div class="sensei"><div class="owl" aria-hidden="true">${typeof owlSVG === 'function' ? owlSVG(5, {plain: true}) : ''}</div><div class="bubble">${text}</div></div>`; }
function frame(no, title, body, pt=''){
  app.innerHTML = `<div class="sheet"><div class="hd"><span class="no">${no}</span><span class="tt">${title}</span><span class="pt">${pt}</span></div>${body}</div>`;
  window.scrollTo(0,0);
}
function wait(sel){
  return new Promise(res => app.querySelectorAll(sel).forEach(b => b.onclick = () => res(b.dataset.v)));
}
function timeBar(ms){
  let id; const t0 = performance.now(); const bar = app.querySelector('.tbar i');
  const p = new Promise(res => {
    const f = () => {
      const r = 1 - (performance.now() - t0) / ms;
      if (bar) bar.style.width = Math.max(0, r * 100) + '%';
      if (r <= 0) res('__timeout'); else id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f);
  });
  return {p, stop: () => cancelAnimationFrame(id)};
}
async function mark(ok, ms=650){
  const d = document.createElement('div');
  d.className = 'mark ' + (ok ? 'ok' : 'ng');
  d.textContent = ok ? '〇' : '×';
  app.querySelector('.sheet').appendChild(d);
  await sleep(ms); d.remove();
}
async function intro(n, title, desc, line){
  frame(`${n}/7`, title, `<p class="q" style="font-size:18px">${desc}</p>${sensei(line)}<button class="btn big" data-v="go">はじめる</button>`);
  await wait('[data-v]');
}
async function next(label='つぎへ'){
  const b = document.createElement('button'); b.className = 'btn'; b.dataset.v = 'n'; b.textContent = label;
  app.querySelector('.sheet').appendChild(b);
  await wait('[data-v="n"]');
}
// いくつか選ぶ（ちょうど n 個）
function multiPick(opts, n, cols=3){
  return new Promise(res => {
    const box = app.querySelector('.pick');
    box.className = 'opts pick' + (cols === 3 ? ' c3' : '');
    box.innerHTML = opts.map((o,i) => `<button class="opt" data-i="${i}">${o}</button>`).join('');
    const ok = app.querySelector('[data-v="ok"]');
    const sel = new Set();
    box.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      const i = +b.dataset.i;
      if (sel.has(i)) sel.delete(i); else if (sel.size < n) sel.add(i);
      b.classList.toggle('on', sel.has(i));
      ok.disabled = sel.size !== n;
      ok.textContent = sel.size === n ? 'これで決定' : `あと${n - sel.size}つ`;
    });
    ok.disabled = true; ok.textContent = `あと${n}つ`;
    ok.onclick = () => res([...sel].map(i => opts[i]));
  });
}

