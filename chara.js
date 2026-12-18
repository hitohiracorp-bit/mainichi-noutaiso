/* ===== 育つフクロウ =====
   けいけんちは記録（D.days）から毎回計算する。1日 = 3 + その日の★ + 連続ボーナス。
   D.name 名前 / D.seen 見せた段階 / D.items 見せた持ち物 / D.hold 持たせる物 */

const STAGES = [
  {xp:0,    name:'たまご',           line:'……（中で何かが動いています）'},
  {xp:15,   name:'ヒナ',             line:'ピィ。（買い物メモを食べようとしています）'},
  {xp:60,   name:'こどもフクロウ',   line:'ホー。（最近、数字に興味があるようです）'},
  {xp:150,  name:'わかものフクロウ', line:'ホーホー。（反抗期。でも毎日来てくれるとうれしい）'},
  {xp:300,  name:'一人前フクロウ',   line:'一人前になりました。おつりの計算は任せてください。'},
  {xp:520,  name:'物知りフクロウ',   line:'メガネをかけたら、急に賢そうに見えると評判です。'},
  {xp:820,  name:'博士フクロウ',     line:'博士号をとりました。論文のテーマは「すいかは野菜か」。'},
  {xp:1200, name:'森のフクロウ王',   line:'森の王になりました。ここまで来た人は、たぶん大丈夫です。'}
];
const ITEMS = [
  {id:'memo',   name:'買い物かご', from:'買い物メモ'},
  {id:'otsuri', name:'がま口',     from:'おつりラッシュ'},
  {id:'touch',  name:'虫めがね',   from:'数字タッチ'},
  {id:'iro',    name:'赤いベレー帽', from:'色ことば', hat:true},
  {id:'card',   name:'トランプ',   from:'カードめくり'},
  {id:'nakama', name:'ことばの本', from:'なかまさがし'},
  {id:'tokei',  name:'懐中時計',   from:'時計よみ'}
];
const ITEM_LV = 3; // このレベルに届くと手に入る

const petName = () => (typeof D.name === 'string' && D.name.trim()) ? D.name.trim().slice(0, 8) : 'ホー太';
function xpTotal(days = D.days){
  const ks = Object.keys(days).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort();
  let xp = 0, run = 0, prev = null;
  for (const k of ks) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1; prev = k;
    xp += 3 + Math.max(0, Math.min(12, +days[k].stars || 0)) + (run >= 7 ? 2 : run >= 3 ? 1 : 0);
  }
  return xp;
}
const stageOf = xp => STAGES.reduce((s, st, i) => xp >= st.xp ? i : s, 0);
const unlocked = () => ITEMS.filter(it => lvOf(it.id) >= ITEM_LV).map(it => it.id);
function holding(){
  const u = unlocked().filter(id => !ITEMS.find(i => i.id === id).hat);
  return u.includes(D.hold) ? D.hold : u[u.length - 1] || null;
}
function xpProgress(xp){
  const s = stageOf(xp), cur = STAGES[s], nx = STAGES[s + 1];
  if (!nx) return {s, pct: 100, left: 0, next: null};
  return {s, pct: (xp - cur.xp) / (nx.xp - cur.xp) * 100, left: nx.xp - xp, next: nx.name};
}

/* ---------- 絵 ---------- */
const INK = '#2b2a27';
const ITEM_SVG = {
  memo:   `<path d="M-16 -2 h32 l-4 18 h-24z" fill="#c98a3c" stroke="${INK}" stroke-width="2"/><path d="M-16 4 h32 M-15 10 h30" stroke="#8a5a24" stroke-width="1.5"/><path d="M-11 -2 q11 -20 22 0" fill="none" stroke="${INK}" stroke-width="2.5"/>`,
  otsuri: `<rect x="-14" y="-6" width="28" height="22" rx="8" fill="#d2352b" stroke="${INK}" stroke-width="2"/><path d="M-14 0 h28" stroke="${INK}" stroke-width="1.5"/><circle cx="-4" cy="-8" r="3.5" fill="#e0a800" stroke="${INK}" stroke-width="1.5"/><circle cx="4" cy="-8" r="3.5" fill="#e0a800" stroke="${INK}" stroke-width="1.5"/>`,
  touch:  `<line x1="6" y1="6" x2="16" y2="18" stroke="#6e5238" stroke-width="5" stroke-linecap="round"/><circle cx="-2" cy="-2" r="11" fill="#dff0fb" stroke="${INK}" stroke-width="3"/><path d="M-8 -5 q2 -5 7 -6" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  iro:    `<ellipse cx="0" cy="2" rx="18" ry="8" fill="#d2352b" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="-6" r="3" fill="#d2352b" stroke="${INK}" stroke-width="1.5"/>`,
  card:   `<rect x="-11" y="-15" width="22" height="30" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M0 6 C-10 -2 -6 -10 0 -5 C6 -10 10 -2 0 6z" fill="#d2352b"/>`,
  nakama: `<rect x="-14" y="-16" width="28" height="32" rx="2" fill="#2c5d8f" stroke="${INK}" stroke-width="2"/><rect x="-10" y="-11" width="20" height="6" fill="#fbf8ef"/><path d="M-14 12 h28" stroke="#fbf8ef" stroke-width="2"/>`,
  tokei:  `<path d="M0 -13 q-8 -10 -18 -4" fill="none" stroke="#c9a23a" stroke-width="2.5"/><circle r="13" fill="#e0b84a" stroke="${INK}" stroke-width="2"/><circle r="9" fill="#fff"/><path d="M0 0V-6M0 0L4 2" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`
};
const itemSVG = (id, size = 44) => `<svg viewBox="-24 -24 48 48" width="${size}" height="${size}" aria-hidden="true">${ITEM_SVG[id]}</svg>`;

function eggSVG(crack){
  const cracks = [
    '', '<path d="M78 92 l8 8 l-6 6 l9 7" fill="none" stroke="#2b2a27" stroke-width="2.5" stroke-linejoin="round"/>',
    '<path d="M78 92 l8 8 l-6 6 l9 7 M118 120 l-7 6 l6 6 l-8 8" fill="none" stroke="#2b2a27" stroke-width="2.5" stroke-linejoin="round"/>',
    '<path d="M60 110 l10 -6 l8 8 l9 -9 l8 8 l10 -8 l9 8 l10 -7 l14 5 M78 92 l8 8" fill="none" stroke="#2b2a27" stroke-width="2.5" stroke-linejoin="round"/>'
  ][Math.min(3, crack)];
  return `<g class="egg"><ellipse cx="100" cy="122" rx="50" ry="64" fill="#f4ead6" stroke="${INK}" stroke-width="3.5"/>
    <ellipse cx="82" cy="104" rx="8" ry="6" fill="#d9c49a"/><ellipse cx="122" cy="140" rx="10" ry="7" fill="#d9c49a"/><ellipse cx="96" cy="160" rx="6" ry="4" fill="#d9c49a"/><ellipse cx="117" cy="94" rx="5" ry="4" fill="#d9c49a"/>
    ${cracks}</g>`;
}
function owlSVG(stage, o = {}){
  const mood = o.mood || 'normal';
  let body;
  if (stage === 0) body = eggSVG(o.crack || 0);
  else {
    const sc = [0, .62, .72, .82, .9, .95, 1, 1.03][stage];
    const bc = stage === 1 ? '#c9bfb2' : stage === 2 ? '#a8896a' : '#8a6a4a';
    const wc = stage === 1 ? '#a99f92' : '#6e5238';
    let eyes;
    if (mood === 'sleep') eyes = `<path d="M66 100 Q78 107 90 100 M110 100 Q122 107 134 100" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
    else if (mood === 'happy') eyes = `<path d="M66 103 Q78 88 90 103 M110 103 Q122 88 134 103" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    else eyes = `<g class="eyes"><circle cx="78" cy="98" r="15" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="122" cy="98" r="15" fill="#fff" stroke="${INK}" stroke-width="2"/>
      <circle cx="80" cy="99" r="8.5" fill="${INK}"/><circle cx="120" cy="99" r="8.5" fill="${INK}"/><circle cx="83" cy="95" r="3" fill="#fff"/><circle cx="123" cy="95" r="3" fill="#fff"/></g>`;
    let marks = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - (r === 2 ? 1 : 0); c++) {
      const x = 84 + c * 16 + (r === 2 ? 8 : 0), y = 134 + r * 14;
      marks += `<path d="M${x - 4} ${y} l4 4 l4 -4" fill="none" stroke="#c9b48c" stroke-width="2" stroke-linecap="round"/>`;
    }
    const tufts = stage >= 3 ? `<polygon points="60,72 64,34 86,60" fill="${bc}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><polygon points="140,72 136,34 114,60" fill="${bc}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` : '';
    const fluff = stage === 1 ? `<path d="M96 58 q2 -12 8 -6 q2 -8 6 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>` : '';
    const shell = stage === 1 ? `<path d="M44 150 l12 -10 l10 10 l12 -12 l11 11 l11 -11 l12 12 l11 -11 l11 10 l12 -8 V190 H44z" fill="#f4ead6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` : '';
    const glasses = stage >= 5 ? `<g fill="none" stroke="${INK}" stroke-width="3"><circle cx="78" cy="98" r="19"/><circle cx="122" cy="98" r="19"/><path d="M97 96 q3 -4 6 0"/></g>` : '';
    const brows = stage >= 7 ? `<path d="M58 78 q20 -12 36 2 M142 78 q-20 -12 -36 2" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M58 78 q20 -12 36 2 M142 78 q-20 -12 -36 2" fill="none" stroke="#bbb" stroke-width="1.5" stroke-linecap="round"/>` : '';
    let hat = '';
    if (stage >= 7) hat = `<g transform="translate(100 50)"><polygon points="-26,8 -26,-12 -13,0 0,-18 13,0 26,-12 26,8" fill="#e0b84a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><circle cy="-2" r="3.5" fill="#d2352b"/></g>`;
    else if (stage === 6) hat = `<g transform="translate(100 56)"><rect x="-22" y="-6" width="44" height="14" fill="${INK}"/><polygon points="-40,-8 0,-22 40,-8 0,6" fill="${INK}"/><path d="M30 -10 v18" stroke="#e0a800" stroke-width="3"/><circle cx="30" cy="10" r="3.5" fill="#e0a800"/></g>`;
    else if (!o.plain && stage >= 2 && unlocked().includes('iro')) hat = `<g transform="translate(106 62) rotate(-12)"><ellipse rx="32" ry="11" fill="#d2352b" stroke="${INK}" stroke-width="2.5"/><circle cy="-11" r="4" fill="#d2352b" stroke="${INK}" stroke-width="2"/></g>`;
    const h = !o.plain && stage >= 2 ? holding() : null;
    const held = h ? `<g transform="translate(156 148) rotate(-8)">${ITEM_SVG[h]}</g>` : '';
    body = `<g transform="translate(100 190) scale(${sc}) translate(-100 -190)">
      ${tufts}
      <ellipse cx="50" cy="132" rx="15" ry="38" fill="${wc}" stroke="${INK}" stroke-width="3" transform="rotate(12 50 132)"/>
      <ellipse cx="150" cy="132" rx="15" ry="38" fill="${wc}" stroke="${INK}" stroke-width="3" transform="rotate(-12 150 132)"/>
      <ellipse cx="100" cy="122" rx="54" ry="64" fill="${bc}" stroke="${INK}" stroke-width="3.5"/>
      <ellipse cx="100" cy="142" rx="36" ry="40" fill="#efe2c8"/>${marks}
      <circle cx="78" cy="98" r="25" fill="#f6ead2"/><circle cx="122" cy="98" r="25" fill="#f6ead2"/>
      ${eyes}${glasses}${brows}
      <polygon points="93,110 107,110 100,124" fill="#e7962d" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <g fill="#e7962d" stroke="${INK}" stroke-width="2"><ellipse cx="80" cy="186" rx="7" ry="5"/><ellipse cx="92" cy="187" rx="7" ry="5"/><ellipse cx="108" cy="187" rx="7" ry="5"/><ellipse cx="120" cy="186" rx="7" ry="5"/></g>
      ${fluff}${hat}${held}${shell}
    </g>`;
  }
  const zz = mood === 'sleep' && stage > 0 ? `<g class="zz" fill="${INK}" font-weight="900" font-family="sans-serif"><text x="148" y="62" font-size="22">Z</text><text x="166" y="42" font-size="16">z</text></g>` : '';
  return `<svg viewBox="0 0 200 200" class="owl-svg" ${o.plain ? 'aria-hidden="true"' : `role="img" aria-label="${STAGES[stage].name}"`}><ellipse cx="100" cy="193" rx="48" ry="6" fill="#0002"/><g class="bd">${body}</g>${zz}</svg>`;
}

/* ---------- ホームのカード ---------- */
const PET_TALK = ['ホー。（なでられて、まんざらでもない様子）','ホッホー。（今日のメニューを確認しています）','ホー？（あなたの買い物メモを狙っています）','（首が270度まわりました）','ホー。（夜型なので、朝は少し眠そうです）','ホッ。（おつりを数えるふりをしています）'];
function petMood(){
  const k = today();
  if (D.days[k]) return 'happy';
  if (Object.keys(D.days).length && !D.days[addDays(k, -1)]) return 'sleep';
  return 'normal';
}
function petCard(o = {}){
  const xp = xpTotal(), p = xpProgress(xp), mood = petMood();
  const crack = p.s === 0 ? Math.floor(p.pct / 34) : 0;
  const line = mood === 'sleep' && p.s > 0 ? 'Zzz……（待ちくたびれて寝ています。今日やると起きます）'
    : mood === 'happy' ? (p.s === 0 ? '……（たまごが、ほんのり温かい）' : 'ホー！（今日の脳たいそう、見てました）')
    : STAGES[p.s].line;
  return `<div class="pet">
    <button class="petimg" id="petTap" aria-label="なでる">${owlSVG(p.s, {mood, crack})}</button>
    <div class="petinfo">
      <div class="pn"><b id="petName"></b><button class="icbtn" id="petRen" aria-label="名前を変える" title="名前を変える"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button></div>
      <div class="ps">${STAGES[p.s].name}</div>
      <div class="xpbar"><i style="width:${p.pct}%"></i></div>
      <small class="xpl">${p.next ? `あと${p.left}けいけんちで「${p.next}」` : 'これ以上は育ちません（たぶん）'}</small>
    </div>
    <div class="pbub" id="petBub">${line}</div>
    ${o.streak || ''}
  </div>`;
}
function bindPet(onDone){
  const nm = document.getElementById('petName'); if (!nm) return;
  nm.textContent = petName();
  document.getElementById('petTap').onclick = () => {
    const img = document.getElementById('petTap');
    img.classList.remove('boing'); void img.offsetWidth; img.classList.add('boing');
    const s = stageOf(xpTotal());
    document.getElementById('petBub').textContent = s === 0 ? pick(['……（コトッと動いた）','……（中からノックの音）','……（あたためると早く育つ、かもしれません）']) : pick(PET_TALK);
  };
  document.getElementById('petRen').onclick = () => {
    const box = nm.parentElement;
    box.innerHTML = `<input id="petIn" maxlength="8" class="petin" aria-label="名前"><button class="mini" id="petOk">決定</button>`;
    const inp = document.getElementById('petIn'); inp.value = petName(); inp.focus();
    const ok = () => { const v = inp.value.trim().slice(0, 8); if (v) { D.name = v; D.upd = Date.now(); saveLocal(); pushProf(); } onDone(); };
    document.getElementById('petOk').onclick = ok;
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
  };
}

/* ---------- 育った・手に入れた ---------- */
function overlay(html){
  const ov = document.createElement('div'); ov.className = 'evo'; ov.innerHTML = `<div class="evobox">${html}</div>`;
  document.body.appendChild(ov); return ov;
}
async function evolve(from, to){
  const ov = overlay(`<p class="evt"></p><div class="evimg">${owlSVG(from, {crack: 3})}</div><p class="evn"></p><p class="evl"></p><button class="btn" hidden>やったね</button>`);
  const t = ov.querySelector('.evt'), img = ov.querySelector('.evimg');
  t.textContent = from === 0 ? 'おや？ たまごが……！' : `おや？ ${petName()}のようすが……`;
  await sleep(1300);
  img.classList.add('flash');
  await sleep(1300);
  img.innerHTML = owlSVG(to, {mood: 'happy'});
  await sleep(500);
  img.classList.remove('flash'); img.classList.add('pop');
  ov.querySelector('.evn').textContent = from === 0 ? `${petName()}が うまれた！` : `${petName()}は「${STAGES[to].name}」になった！`;
  ov.querySelector('.evl').textContent = STAGES[to].line;
  const b = ov.querySelector('button'); b.hidden = false;
  await new Promise(r => b.onclick = r);
  ov.remove();
}
async function gotItem(id){
  const it = ITEMS.find(i => i.id === id);
  const ov = overlay(`<p class="evt">持ち物を手に入れた！</p><div class="evimg pop">${itemSVG(id, 120)}</div><p class="evn"></p><p class="evl"></p><button class="btn">しまう</button>`);
  ov.querySelector('.evn').textContent = `「${it.name}」`;
  ov.querySelector('.evl').textContent = `${it.from}で Lv${ITEM_LV} に届いたごほうび。${it.hat ? petName() + 'がかぶります。' : petName() + 'に持たせられます（記録の「持ち物」から）。'}`;
  await new Promise(r => ov.querySelector('button').onclick = r);
  ov.remove();
}
// 見せていない成長や持ち物があれば順に見せる
async function checkGrow(){
  if (document.querySelector('.evo')) return;
  const s = stageOf(xpTotal());
  if (typeof D.seen !== 'number') D.seen = 0;
  if (!Array.isArray(D.items)) D.items = [];
  let changed = false;
  if (s > D.seen) { const from = D.seen; D.seen = s; saveLocal(); changed = true; await evolve(from, s); }
  for (const id of unlocked()) if (!D.items.includes(id)) { D.items.push(id); if (!ITEMS.find(i => i.id === id).hat) D.hold = id; saveLocal(); changed = true; await gotItem(id); }
  if (changed) { D.upd = Date.now(); saveLocal(); pushProf(); }
  return changed;
}

/* ---------- 記録ページの図鑑 ---------- */
function petBook(){
  const xp = xpTotal(), s = stageOf(xp), u = unlocked(), h = holding();
  return `<h2>${'<span id="bookName"></span>'}の育ち</h2>
    <div class="book">${STAGES.map((st, i) => `<div class="bk ${i <= s ? '' : 'lock'}">${i <= s ? owlSVG(i, {crack: 0}) : '<div class="q">？</div>'}<span>${i <= s ? st.name : `${st.xp}けいけんち`}</span></div>`).join('')}</div>
    <p class="fine">いまのけいけんち：${xp}。1日あそぶと「3＋その日の★」、3日続くと＋1、7日続くと＋2。</p>
    <h2>持ち物</h2>
    <div class="items">${ITEMS.map(it => u.includes(it.id)
      ? `<button class="it ${h === it.id ? 'on' : ''}" data-hold="${it.id}" ${it.hat ? 'disabled' : ''}>${itemSVG(it.id)}<span>${it.name}</span><small>${it.hat ? 'かぶっています' : h === it.id ? '持っています' : '持たせる'}</small></button>`
      : `<div class="it lock"><div class="q">？</div><span>？？？</span><small>${it.from} Lv${ITEM_LV}で</small></div>`).join('')}</div>`;
}
function bindBook(rerender){
  const bn = document.getElementById('bookName'); if (bn) bn.textContent = petName();
  app.querySelectorAll('[data-hold]').forEach(b => b.onclick = () => { D.hold = b.dataset.hold; D.upd = Date.now(); saveLocal(); pushProf(); rerender(); });
}
