/* صانع ستوري كورة شو */
(() => {
'use strict';
const D = window.KS_DATA, W = 1080, H = 1920;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const cv = $('#cv'), ctx = cv.getContext('2d');

/* ---------------- memory (this browser only) ---------------- */
const MEM_KEY = 'ks_story_mem_v1';
const MEM = { names:{}, venues:{}, stadiums:[], comms:[], chans:{}, spons:[], spOff:[], last:{}, compLogos:{}, adj:{} };
try { Object.assign(MEM, JSON.parse(localStorage.getItem(MEM_KEY) || '{}')); } catch (e) {}
function saveMem() { try { localStorage.setItem(MEM_KEY, JSON.stringify(MEM)); } catch (e) {} }
function remember(list, v) { v = (v || '').trim(); if (!v) return; const i = MEM[list].indexOf(v); if (i > -1) MEM[list].splice(i, 1); MEM[list].unshift(v); MEM[list] = MEM[list].slice(0, 40); }

/* ---------------- images ---------------- */
const cache = new Map();
function loadImg(src, cors) {
  if (!src) return Promise.resolve(null);
  if (cache.has(src)) return cache.get(src);
  const p = new Promise(res => { const im = new Image(); if (cors) im.crossOrigin = 'anonymous'; im.decoding = 'async';
    im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  cache.set(src, p); return p;
}
async function espnLogo(url) {
  if (!url) return null;
  let im = await loadImg(url, true);
  if (!im && url.includes('/500-dark/')) im = await loadImg(url.replace('/500-dark/', '/500/'), true);
  return im;
}
const darkUrl = u => u ? u.replace('/500/', '/500-dark/') : u;
function fileToImg(file) { return loadImg(URL.createObjectURL(file), false); }
function shrinkToDataURL(im, max) {
  const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png');
}

/* ---------------- text helpers ---------------- */
const DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function fmtDate(v) { if (!v) return ''; const [y, m, d] = v.split('-').map(Number); const dt = new Date(y, m - 1, d); return `${DAYS[dt.getDay()]} ${d} ${MONTHS[m - 1]}`; }
function fmtTime(v) { if (!v) return ''; let [h, m] = v.split(':').map(Number); const pm = h >= 12; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${pm ? 'مساءً' : 'صباحًا'}`; }
const ORD = ['','الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'];
const TENS = {20:'العشرون',30:'الثلاثون'};
function ordinal(n) {
  if (n <= 10) return ORD[n];
  if (n < 20) return (n === 11 ? 'الحادية' : ORD[n - 10]) + ' عشرة';
  const t = Math.floor(n / 10) * 10, u = n % 10; if (!u) return TENS[t];
  return (u === 1 ? 'الحادية' : ORD[u]) + ' و' + TENS[t];
}
const ROUNDS = [...Array(38)].map((_, i) => 'الجولة ' + ordinal(i + 1))
  .concat(['دور المجموعات','مرحلة الدوري','الملحق','دور الـ32','دور الـ16','ربع النهائي','نصف النهائي','النهائي']);

const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const VENUES = [
  ['bernabeu','سانتياغو برنابيو'],['camp nou','كامب نو'],['montjuic','مونتجويك'],['metropolitano','ميتروبوليتانو'],['san mames','سان ماميس'],
  ['mestalla','ميستايا'],['sanchez-pizjuan','رامون سانشيز بيزخوان'],['sanchez pizjuan','رامون سانشيز بيزخوان'],['ceramica','لا سيراميكا'],
  ['villamarin','بينيتو فيامارين'],['la cartuja','لا كارتوخا'],['anoeta','أنويتا'],['reale arena','ريال أرينا'],
  ['anfield','أنفيلد'],['old trafford','أولد ترافورد'],['etihad stadium','ملعب الاتحاد'],['emirates stadium','ملعب الإمارات'],
  ['stamford bridge','ستامفورد بريدج'],['tottenham hotspur stadium','ملعب توتنهام'],['st. james','سانت جيمس بارك'],['st james','سانت جيمس بارك'],
  ['villa park','فيلا بارك'],['goodison','غوديسون بارك'],['london stadium','الملعب الأولمبي في لندن'],
  ['san siro','سان سيرو'],['giuseppe meazza','سان سيرو'],['allianz stadium','أليانز ستاديوم'],['olimpico','الأولمبيكو'],['maradona','دييغو أرماندو مارادونا'],
  ['allianz arena','أليانز أرينا'],['signal iduna','سيغنال إيدونا بارك'],['bayarena','باي أرينا'],
  ['parc des princes','حديقة الأمراء'],['velodrome','فيلودروم'],
  ['king abdullah sports city','مدينة الملك عبدالله الرياضية'],['kingdom arena','المملكة أرينا'],['al-awwal park','الأول بارك'],['al awwal park','الأول بارك'],
  ['king fahd','استاد الملك فهد الدولي'],['prince faisal bin fahd','ملعب الأمير فيصل بن فهد'],['prince abdullah al-faisal','ملعب الأمير عبدالله الفيصل'],
  ['prince mohamed bin fahd','ملعب الأمير محمد بن فهد'],['prince mohammed bin fahd','ملعب الأمير محمد بن فهد'],['king saud university','ملعب جامعة الملك سعود'],
  ['king abdulaziz','ملعب الملك عبدالعزيز'],['prince sultan bin abdulaziz','ملعب الأمير سلطان بن عبدالعزيز'],['al-ettifaq club','ملعب نادي الاتفاق']
];
function venueAr(en) {
  if (!en) return '';
  if (MEM.venues[en]) return MEM.venues[en];
  const n = norm(en); for (const [k, v] of VENUES) if (n.includes(k)) return v;
  return en;
}

/* ---------------- state ---------------- */
const blankTeam = () => ({ id:null, name:'', logo:null, pl:{ img:null, flip:false } });
const S = {
  mode:'pre', theme:'dark', league:null, leagueName:'', leagueLogo:null, round:'',
  home:blankTeam(), away:blankTeam(),
  date:'', time:'', stadium:'', stadiumEn:'', comm:'',
  chan:{ prov:'bein', num:'1', name:'', img:null },
  chips:{ date:true, stadium:true, time:true, comm:true },
  score:{ h:'', a:'' }, resLabel:'نهاية المباراة',
  news:{ label:'خبر عاجل', head:'', sub:'', img:null, headSize:76, subSize:40, headColor:'', subColor:'', labelColor:'', showLogo:true, showName:false },
  spons:[]
};
const IMG = {};
const ICONS = {
  cal:`<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="8.5" cy="14" r=".6" fill="#fff"/><circle cx="12" cy="14" r=".6" fill="#fff"/><circle cx="15.5" cy="14" r=".6" fill="#fff"/><circle cx="8.5" cy="17.2" r=".6" fill="#fff"/><circle cx="12" cy="17.2" r=".6" fill="#fff"/></svg>`,
  clk:`<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/></svg>`,
  std:`<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="10.5" rx="9" ry="3.6"/><path d="M3 10.5v5.2c0 2 4 3.6 9 3.6s9-1.6 9-3.6v-5.2"/><ellipse cx="12" cy="10.5" rx="4.6" ry="1.5"/><path d="M5 4.5v3M19 4.5v3M5 4.5l2 .8-2 .8M19 4.5l2 .8-2 .8"/></svg>`,
  mic:`<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/></svg>`
};
const DEF_SP = [
  { key:'laverne', src:'assets/spw_laverne.png', srcL:'assets/sp_laverne.png', h:60 },
  { key:'yelo', src:'assets/spw_yelo.png', srcL:'assets/sp_yelo.png', h:38 },
  { key:'dominos', src:'assets/spw_dominos.png', srcL:'assets/sp_dominos.png', h:60 },
  { key:'baytoti', src:'assets/spw_baytoti.png', srcL:'assets/sp_baytoti.png', h:60 },
  { key:'wafi', src:'assets/spw_wafi.png', srcL:'assets/sp_wafi.png', h:44 }
];
const THEMES = {
  dark:{ title:'#fff', tSh:[0, 6, 30, 'rgba(0,0,0,.45)'], round:'rgba(255,255,255,.88)', name:'#fff', nSh:[0, 4, 18, 'rgba(0,0,0,.5)'], nameGhost:'rgba(255,255,255,.25)', ghost:'rgba(255,255,255,.22)', crestSh:[0, 14, 26, 'rgba(0,0,0,.55)'],
    chipFill:'rgba(255,255,255,.10)', chipLine:'rgba(255,255,255,.16)', chipSh:null, chipText:'#fff', score:'#fff', scoreSh:[0, 8, 30, 'rgba(0,0,0,.5)'], dash:'rgba(255,255,255,.55)',
    head:'#ffffff', sub:'#cfaef3', accent:'#cfaef3', txtSh:[0, 6, 30, 'rgba(0,0,0,.5)'], shade:'13,6,23', pill:'rgba(255,255,255,.95)', div:null },
  light:{ title:'#6c3489', tSh:null, round:'#3a3a3a', name:'#1d1d1f', nSh:null, nameGhost:'rgba(0,0,0,.18)', ghost:'rgba(0,0,0,.16)', crestSh:[0, 10, 22, 'rgba(0,0,0,.12)'],
    chipFill:'#ffffff', chipLine:'rgba(0,0,0,.07)', chipSh:[0, 6, 18, 'rgba(40,20,60,.13)'], chipText:'#1d1d1f', score:'#1d1d1f', scoreSh:null, dash:'rgba(0,0,0,.35)',
    head:'#1d1d1f', sub:'#6c3489', accent:'#6c3489', txtSh:null, shade:'255,255,255', pill:'#f1ebf7', div:'rgba(0,0,0,.16)' }
};
const T = () => THEMES[S.theme] || THEMES.dark;
const themed = u => !u || S.theme !== 'light' ? u : u.replace('/500-dark/', '/500/').replace('default-dark.png', 'default.png').replace('assets/comp/fm', 'assets/comp/l_fm');
const SW = ['#ffffff', '#1d1d1f', '#6c3489', '#cfaef3', '#2f86bd', '#d9a93a', '#e0393e', '#2e9e62'];
const NUMS = (a, b, pre = '') => Array.from({ length:b - a + 1 }, (_, i) => pre + (a + i));
const CH = [
  { key:'bein', ar:'beIN SPORTS', style:'bein', list:[...NUMS(1, 9), ...NUMS(1, 3, 'PREMIUM '), ...NUMS(1, 2, 'XTRA '), ...NUMS(1, 3, 'AFC '), ...NUMS(1, 6, 'MAX '), ...NUMS(1, 3, 'ENGLISH '), '4K'] },
  { key:'thmanyah', ar:'ثمانية', logo:'assets/ch/thmanyah.png', list:NUMS(1, 6) },
  { key:'ksa', ar:'السعودية الرياضية', list:NUMS(1, 4) },
  { key:'ad', ar:'أبوظبي الرياضية', list:[...NUMS(1, 6), ...NUMS(1, 2, 'بريميوم ')] },
  { key:'dubai', ar:'دبي الرياضية', logo:'assets/ch/dubai.png', list:NUMS(1, 4) },
  { key:'alkass', ar:'الكأس', logo:'assets/ch/alkass.png', list:NUMS(1, 7) },
  { key:'shahid', ar:'شاهد' },
  { key:'tod', ar:'TOD' },
  { key:'stc', ar:'STC TV' },
  { key:'mbc', ar:'MBC Action' },
  { key:'ontime', ar:'أون تايم سبورت', list:NUMS(1, 3) },
  { key:'none', ar:'بدون قناة' },
  { key:'custom', ar:'قناة أخرى' }
];

/* ---------------- drawing helpers ---------------- */
function font(w, s, fam) { ctx.font = `${w} ${s}px ${fam || 'Saudi'}`; }
function fit(text, w, s, maxW, min, fam) { let z = s; font(w, z, fam); while (ctx.measureText(text).width > maxW && z > min) { z -= 1; font(w, z, fam); } return z; }
function shadow(o) { if (o) { ctx.shadowOffsetX = o[0]; ctx.shadowOffsetY = o[1]; ctx.shadowBlur = o[2]; ctx.shadowColor = o[3]; } else { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = ctx.shadowOffsetY = 0; } }
function text(str, x, y, o) {
  if (!str) return null;
  ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  const z = fit(str, o.w || 700, o.size, o.maxW || 1000, o.min || 20, o.fam), tw = Math.min(ctx.measureText(str).width, o.maxW || 1000);
  shadow(o.shadow); ctx.fillStyle = o.color || '#fff'; ctx.fillText(str, x, y); ctx.restore();
  return [x - tw / 2, y - z * 0.62, tw, z * 1.24];
}
function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else { const R = Array.isArray(r) ? r : [r, r, r, r]; ctx.moveTo(x + R[0], y); ctx.lineTo(x + w - R[1], y); ctx.quadraticCurveTo(x + w, y, x + w, y + R[1]); ctx.lineTo(x + w, y + h - R[2]); ctx.quadraticCurveTo(x + w, y + h, x + w - R[2], y + h); ctx.lineTo(x + R[3], y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - R[3]); ctx.lineTo(x, y + R[0]); ctx.quadraticCurveTo(x, y, x + R[0], y); ctx.closePath(); } }
function contain(im, cx, cy, maxW, maxH, sh) {
  if (!im) return null; const s = Math.min(maxW / im.naturalWidth, maxH / im.naturalHeight);
  const w = im.naturalWidth * s, h = im.naturalHeight * s; ctx.save(); shadow(sh); ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); ctx.restore();
  return [cx - w / 2, cy - h / 2, w, h];
}
function ghostCrest(cx, cy, r) { ctx.save(); ctx.setLineDash([10, 12]); ctx.lineWidth = 3; ctx.strokeStyle = T().ghost; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
let OC = null; function off(w, h) { if (!OC) OC = document.createElement('canvas'); OC.width = w; OC.height = h; const c = OC.getContext('2d'); c.clearRect(0, 0, w, h); return [OC, c]; }

/* ---------------- move / resize any element ---------------- */
const EL = {
  logo:'شعار كورة شو', title:'اسم البطولة (العنوان)', round:'الجولة (تحت العنوان)', crestH:'شعار صاحب الأرض', crestA:'شعار الضيف',
  nameH:'اسم صاحب الأرض', nameA:'اسم الضيف', lg:'شعار البطولة (بالنص)', score:'النتيجة', resLabel:'عبارة النتيجة', chips:'الخانات (التاريخ والملعب...)',
  plH:'صورة لاعب صاحب الأرض', plA:'صورة لاعب الضيف',
  nimg:'صورة الخبر', nlogos:'الشعارات فوق الخبر', ncomp:'اسم البطولة', nlabel:'الوسم (خبر عاجل)', nhead:'عنوان الخبر', nsub:'تفاصيل الخبر',
  spons:'الرعاة'
};
const MODE_EL = {
  pre:['logo', 'title', 'round', 'crestH', 'lg', 'crestA', 'nameH', 'nameA', 'chips', 'plH', 'plA', 'spons'],
  result:['logo', 'title', 'round', 'crestH', 'score', 'crestA', 'resLabel', 'nameH', 'nameA', 'chips', 'plH', 'plA', 'spons'],
  news:['logo', 'nlogos', 'ncomp', 'nlabel', 'nhead', 'nsub', 'nimg', 'spons']
};
const SHARED_EL = new Set(['logo', 'spons']);   // same place in all three modes
const ADJ0 = () => ({ x:0, y:0, s:1, h:false });
function A(k) {
  const g = SHARED_EL.has(k) ? 'all' : S.mode, b = MEM.adj[g] || (MEM.adj[g] = {});
  if (!b[k]) b[k] = ADJ0(); return b[k];
}
const isMoved = a => a.h || a.x || a.y || a.s !== 1;
let HIT = {}, SEL = null, CLEAN = false;
// draw one element moved/scaled around its pivot; fn draws it in its normal place and returns its box
function E(k, px, py, fn) {
  const a = A(k); if (a.h) return;
  ctx.save(); ctx.translate(px + a.x, py + a.y); ctx.scale(a.s, a.s); ctx.translate(-px, -py);
  const b = fn(); ctx.restore();
  if (b) HIT[k] = [px + a.x + (b[0] - px) * a.s, py + a.y + (b[1] - py) * a.s, b[2] * a.s, b[3] * a.s];
}

/* ---------------- layouts ---------------- */
const LAY_PL = { titleY:315, titleS:82, roundY:401, roundS:42, crestY:586, crestW:270, crestH:236, lgW:200, lgH:138, nameY:755, nameS:52, chipTop:826, chipH:72, chipGap:20, chipS:34, scoreS:130 };
const LAY_NO = { titleY:535, titleS:92, roundY:650, roundS:46, crestY:865, crestW:320, crestH:290, lgW:230, lgH:165, nameY:1085, nameS:60, chipTop:1182, chipH:82, chipGap:22, chipS:37, scoreS:150 };

function draw() {
  HIT = {};
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  if (S.theme === 'light') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
  else if (IMG.plate) ctx.drawImage(IMG.plate, 0, 0, W, H); else { ctx.fillStyle = '#0d0617'; ctx.fillRect(0, 0, W, H); }
  if (S.mode === 'news') drawNews(); else drawMatch();
  drawSponsors();
  drawLogo();
  if (!CLEAN && SEL && HIT[SEL]) {   // selection frame: preview only, never in the downloaded PNG
    const [x, y, w, h] = HIT[SEL]; ctx.save(); ctx.setLineDash([16, 10]); ctx.lineWidth = 5;
    ctx.strokeStyle = S.theme === 'light' ? '#8d43c0' : '#e2c8ff'; ctx.strokeRect(x - 10, y - 10, w + 20, h + 20); ctx.restore();
  }
}

function drawLogo() {
  const im = S.theme === 'light' ? IMG.logoC : IMG.logoW; if (!im) return;
  const x = 389, y = 150, w = 301, h = w * im.naturalHeight / im.naturalWidth;
  E('logo', x + w / 2, y + h / 2, () => { ctx.drawImage(im, x, y, w, h); return [x, y, w, h]; });
}

function drawMatch() {
  const hasPl = !!(S.home.pl.img || S.away.pl.img), L = hasPl ? LAY_PL : LAY_NO;
  if (hasPl) drawPlayers();
  const th = T();
  const tc = S.news.headColor;
  E('title', 540, L.titleY, () => text(S.leagueName, 540, L.titleY, { size:L.titleS, maxW:980, min:48, shadow:th.tSh, color:tc || th.title }));
  E('round', 540, L.roundY, () => text(S.round, 540, L.roundY, { size:L.roundS, w:500, maxW:900, min:28, color:th.round }));
  const crestSh = th.crestSh;
  [['home', 840, 'H'], ['away', 240, 'A']].forEach(([s, x, K]) => {
    const t = S[s];
    E('crest' + K, x, L.crestY, () => { if (t.logo) return contain(t.logo, x, L.crestY, L.crestW, L.crestH, crestSh);
      const r = L.crestH * 0.42; ghostCrest(x, L.crestY, r); return [x - r, L.crestY - r, r * 2, r * 2]; });
    E('name' + K, x, L.nameY, () => text(t.name || (s === 'home' ? 'صاحب الأرض' : 'الضيف'), x, L.nameY, { size:L.nameS, maxW:420, min:28, shadow:th.nSh, color:t.name ? (tc || th.name) : th.nameGhost }));
  });
  if (S.mode === 'result') drawScore(L); else if (S.leagueLogo) E('lg', 540, L.crestY, () => contain(S.leagueLogo, 540, L.crestY, L.lgW, L.lgH));
  drawChips(L);
}

function drawScore(L) {
  const h = String(S.score.h === '' ? '-' : S.score.h), a = String(S.score.a === '' ? '-' : S.score.a);
  const sz = Math.max(h.length, a.length) > 1 ? L.scoreS * 0.78 : L.scoreS, dx = L.scoreS * 0.68;
  E('score', 540, L.crestY, () => {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; font(700, sz, 'KSNum'); shadow(T().scoreSh); ctx.fillStyle = S.news.headColor || T().score;
    const wh = ctx.measureText(h).width, wa = ctx.measureText(a).width;
    ctx.fillText(h, 540 + dx, L.crestY + 4); ctx.fillText(a, 540 - dx, L.crestY + 4);
    ctx.fillStyle = T().dash; font(700, sz * 0.5, 'KSNum'); ctx.fillText('-', 540, L.crestY);
    ctx.restore();
    const x0 = 540 - dx - wa / 2, x1 = 540 + dx + wh / 2; return [x0, L.crestY - sz * 0.42, x1 - x0, sz * 0.84];
  });
  if (S.resLabel) {
    font(500, 32); const tw = Math.min(ctx.measureText(S.resLabel).width, 240), pw = tw + 48, ph = 54, y = L.crestY + L.scoreS * 0.62;
    E('resLabel', 540, y, () => {
      const tcol = pill(540 - pw / 2, y - ph / 2, pw, ph, 25, [0, 8, 20, 'rgba(0,0,0,.35)']);
      text(S.resLabel, 540, y + 1, { size:32, w:500, maxW:240, min:18, color:tcol });
      return [540 - pw / 2, y - ph / 2, pw, ph];
    });
  }
}

function drawChips(L) {
  const list = [];
  if (S.chips.date && S.date) list.push(['cal', fmtDate(S.date)]);
  if (S.chips.stadium && S.stadium) list.push(['std', S.stadium]);
  if (S.chips.time && S.time) list.push(['clk', fmtTime(S.time)]);
  if (S.chips.comm && (S.comm || S.chan.prov !== 'none')) list.push(['mic', S.comm, true]);
  if (!list.length) return;
  const cw = 422, gap = 44, left = 96, rows = Math.ceil(list.length / 2), bh = rows * L.chipH + (rows - 1) * L.chipGap;
  E('chips', 540, L.chipTop + bh / 2, () => {
    let x0 = left, x1 = left + cw * 2 + gap;
    list.forEach((c, i) => {
      const row = Math.floor(i / 2), col = i % 2, alone = i === list.length - 1 && list.length % 2 === 1;
      let w = cw;
      if (alone && c[2]) { const h = L.chipH, B = chanBadge(50 * h / 72); font(500, L.chipS); w = Math.min(760, Math.max(cw, (c[1] ? ctx.measureText(c[1]).width : 0) + (c[1] && B ? 14 : 0) + (B ? B.w : 0) + Math.round(h * 84 / 72) + 64)); }
      const x = alone ? 540 - w / 2 : (col === 0 ? left + cw + gap : left), y = L.chipTop + row * (L.chipH + L.chipGap);
      if (list.length === 1) { x0 = x; x1 = x + w; }
      chip(x, y, w, L.chipH, c[0], c[1], c[2], L.chipS);
    });
    return [x0, L.chipTop, x1 - x0, bh];
  });
}
function chip(x, y, w, h, icon, label, isComm, size) {
  const ib = Math.round(h * 84 / 72);
  ctx.save();
  const th = T(); rr(x, y, w - ib, h, [18, 0, 0, 18]); shadow(th.chipSh); ctx.fillStyle = th.chipFill; ctx.fill(); shadow(); ctx.lineWidth = 1.5; ctx.strokeStyle = th.chipLine; ctx.stroke();
  const fc = S.news.labelColor, fb = fc && lum(fc) > 0.6;
  let g = fc; if (!fc) { g = ctx.createLinearGradient(x + w - ib, y, x + w - ib * 0.5, y + h); g.addColorStop(0, '#8d43c0'); g.addColorStop(1, '#5a2380'); }
  rr(x + w - ib, y, ib, h, [0, 18, 18, 0]); shadow([0, 8, 20, 'rgba(0,0,0,.35)']); ctx.fillStyle = g; ctx.fill(); shadow(); if (fb) { ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.stroke(); }
  const hl = ctx.createLinearGradient(0, y, 0, y + 6); hl.addColorStop(0, 'rgba(255,255,255,.25)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  rr(x + w - ib, y, ib, h, [0, 18, 18, 0]); ctx.save(); ctx.clip(); ctx.fillStyle = hl; ctx.fillRect(x + w - ib, y, ib, 2); ctx.restore();
  const ic = IMG[(fb ? 'icd_' : 'ic_') + icon]; if (ic) ctx.drawImage(ic, x + w - ib / 2 - 19 * h / 72, y + h / 2 - 19 * h / 72, 38 * h / 72, 38 * h / 72);
  ctx.restore();
  const tx = x + (w - ib) / 2, maxW = w - ib - 32;
  if (!isComm) {
    const one = fit(label, 500, size, maxW, 10);
    const words = label.trim().split(/\s+/);
    if (one >= 30 || words.length < 2) { text(label, tx, y + h / 2 + 1, { size, w:500, maxW, min:20, color:th.chipText }); return; }
    // long label: two balanced lines
    let best = null;
    for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); font(500, 100); const m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (!best || m < best.m) best = { a, b, m }; }
    const s2 = Math.min(size * 0.82, Math.floor(100 * maxW / best.m), (h - 10) / 2 / 1.12);
    text(best.a, tx, y + h / 2 - s2 * 0.56 + 1, { size:s2, w:500, maxW, min:16, color:th.chipText });
    text(best.b, tx, y + h / 2 + s2 * 0.56 + 1, { size:s2, w:500, maxW, min:16, color:th.chipText });
    return;
  }
  // commentator + channel badge
  const bh0 = 50 * h / 72; let B = chanBadge(bh0);
  const gp = label && B ? 14 : 0;
  let s = size; font(500, s); let tw = label ? ctx.measureText(label).width : 0;
  if (B && tw + gp + B.w > maxW) B = chanBadge(bh0 * Math.max(.74, (maxW - tw - gp) / B.w));
  while (label && tw + gp + (B ? B.w : 0) > maxW && s > 24) { s -= 1; font(500, s); tw = ctx.measureText(label).width; }
  if (B && tw + gp + B.w > maxW) B = chanBadge(B.h * Math.max(.5, (maxW - tw - gp) / B.w));
  while (label && tw + gp + (B ? B.w : 0) > maxW && s > 16) { s -= 1; font(500, s); tw = ctx.measureText(label).width; }
  const gapL = () => gp;
  const lw = B ? B.w : 0, bh = B ? B.h : 0;
  const total = tw + gp + lw, right = tx + total / 2;
  if (label) { ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = th.chipText; font(500, s); ctx.fillText(label, right, y + h / 2 + 1); ctx.restore(); }
  if (B) B.draw(right - tw - gapL() - lw, y + (h - bh) / 2);
}

function chanBadge(h) {
  const c = CH.find(x => x.key === S.chan.prov); if (!c || c.key === 'none') return null;
  if (S.chan.img) { const im = S.chan.img, w = im.naturalWidth * h / im.naturalHeight; return { w, h, draw:(x, y) => { ctx.save(); rr(x, y, w, h, 6 * h / 50); ctx.clip(); ctx.drawImage(im, x, y, w, h); ctx.restore(); } }; }
  const num = S.chan.num || '';
  if (c.style === 'bein' && IMG.bein) {
    const bw = IMG.bein.naturalWidth * h / IMG.bein.naturalHeight, th = h * 0.436, ty = h * 0.012, gap = h * 0.016, fs = th * (num.length > 2 ? 0.5 : 0.66);
    font(700, fs, 'KSNum'); const tw = Math.max(h * 0.478, ctx.measureText(num).width + th * 0.55);
    return { w:bw + gap + tw, h, draw:(x, y) => {
      ctx.drawImage(IMG.bein, x, y, bw, h);
      const tx = x + bw + gap, r = th * 0.24;
      ctx.save(); ctx.fillStyle = '#593289'; rr(tx, y + ty, tw, th, [r, 0, r, 0]); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; font(700, fs, 'KSNum'); ctx.fillText(num, tx + tw / 2, y + ty + th / 2 + th * 0.03); ctx.restore();
    } };
  }
  const m = num.match(/^(.*?)\s*(\d+)$/), word = m ? m[1] : num, dig = m ? m[2] : '';
  const name = c.key === 'custom' ? S.chan.name : [c.logo ? '' : c.ar, word].filter(Boolean).join(' ');
  const lg = c.logo ? IMG['ch_' + c.key] : null, pad = h * 0.24, fs = h * 0.44, ds = h * 0.5, lgH = h * 0.62;
  font(700, fs); const nw = name ? ctx.measureText(name).width : 0;
  font(700, ds, 'KSNum'); const dw = dig ? ctx.measureText(dig).width : 0;
  const gw = lg ? lg.naturalWidth * lgH / lg.naturalHeight : 0, sp = h * 0.16;
  const parts = [gw, nw, dw].filter(Boolean);
  if (!parts.length) return null;
  const w = pad * 2 + parts.reduce((a, b) => a + b, 0) + sp * (parts.length - 1);
  return { w, h, draw:(x, y) => {
    ctx.save(); rr(x, y, w, h, h * 0.18); ctx.fillStyle = T().pill; ctx.fill();
    let cx = x + w - pad; const cy = y + h / 2;
    ctx.fillStyle = '#3b1760'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    if (gw) { ctx.drawImage(lg, cx - gw, y + (h - lgH) / 2, gw, lgH); cx -= gw + sp; }
    if (nw) { ctx.direction = 'rtl'; font(700, fs); ctx.fillText(name, cx, cy + h * 0.04); cx -= nw + sp; }
    if (dw) { ctx.direction = 'ltr'; font(700, ds, 'KSNum'); ctx.fillText(dig, cx, cy + h * 0.03); }
    ctx.restore();
  } };
}

// each player is a block (photo + its bottom fade) that moves and scales as one piece
function drawPlayers() {
  const top = 1034, ah = 540, pw = 520;
  for (const [s, cx, K] of [['away', 284, 'A'], ['home', 796, 'H']]) {
    const p = S[s].pl; if (!p.img) continue;
    const h = pw * p.img.naturalHeight / p.img.naturalWidth, [oc, o] = off(pw, ah);
    o.save(); if (p.flip) { o.translate(pw, 0); o.scale(-1, 1); } o.drawImage(p.img, 0, 0, pw, h); o.restore();
    o.globalCompositeOperation = 'destination-in';
    const g = o.createLinearGradient(0, 0, 0, ah);
    [[0, 1], [249, 1], [332, .75], [407, .4], [465, .14], [515, 0], [540, 0]].forEach(([y, a]) => g.addColorStop(y / ah, `rgba(0,0,0,${a})`));
    o.fillStyle = g; o.fillRect(0, 0, pw, ah); o.globalCompositeOperation = 'source-over';
    const vis = Math.min(h, 470);
    E('pl' + K, cx, top + vis / 2, () => { ctx.drawImage(oc, cx - pw / 2, top); return [cx - pw / 2, top, pw, vis]; });
  }
}

function wrapLines(str, maxW) {
  const out = [];
  for (const para of str.split(/\n/)) {
    const words = para.trim().split(/\s+/).filter(Boolean); let line = '';
    for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; } else line = t; }
    if (line) out.push(line);
  }
  return out;
}
// pill in the frame colour (default blue -> purple); returns the text colour to use on it
function pill(x, y, w, h, r, sh) {
  const fc = S.news.labelColor, bright = fc && lum(fc) > 0.6;
  let g = fc;
  if (!fc) { g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(26,95,139,.92)'); g.addColorStop(1, 'rgba(106,44,142,.92)'); }
  ctx.save(); rr(x, y, w, h, r); ctx.fillStyle = g; shadow(sh); ctx.fill(); shadow(); ctx.lineWidth = 1.5; ctx.strokeStyle = bright ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.22)'; ctx.stroke(); ctx.restore();
  return bright ? '#1d1d1f' : '#fff';
}
function lum(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; }
function newsLayout(N, head, sub, logos, cname, k) {
  const r = { logoH:logos.length ? (N.img ? 120 : 165) * Math.max(k, .7) : 0 };
  r.hs = Math.max(22, Math.round(N.headSize * k)); r.ss = Math.max(18, Math.round(N.subSize * k)); r.cs = Math.round((N.img ? 40 : 46) * Math.max(k, .8));
  font(700, r.hs); r.hl = head ? wrapLines(head, 950) : [];
  font(500, r.ss); r.sl = sub ? wrapLines(sub, 950) : [];
  r.hlh = r.hs * 1.32; r.slh = r.ss * 1.5;
  r.h = (logos.length ? r.logoH + 34 : 0) + (cname ? r.cs * 1.3 + 18 : 0) + (N.label ? 66 + 30 : 0) + r.hl.length * r.hlh + (r.sl.length ? (r.hl.length ? 22 : 0) + r.sl.length * r.slh : 0);
  return r;
}
function drawNews() {
  const N = S.news, th = T(), top = 270, bot = 1560, ah = bot - top;
  const logos = [];
  if (S.home.logo) logos.push(S.home.logo);
  if (N.showLogo && S.leagueLogo) logos.push(S.leagueLogo);
  if (S.away.logo) logos.push(S.away.logo);
  const cname = N.showName ? (S.leagueName || '').trim() : '';
  const head = (N.head || '').trim(), sub = (N.sub || '').trim();
  const empty = !head && !N.label && !sub && !logos.length && !cname;
  const avail = N.img ? 1532 - 300 : 1545 - 300;
  let k = 1, L = newsLayout(N, head, sub, logos, cname, k);
  for (let it = 0; it < 40 && L.h > avail; it++) { k *= 0.96; L = newsLayout(N, head, sub, logos, cname, k); }
  let y = empty ? 1532 : N.img ? 1532 - L.h : Math.max(300, 920 - L.h / 2);
  if (N.img) {
    // the photo and its soft edges are one block that moves and scales together
    const [oc, o] = off(W, ah), im = N.img;
    const s = Math.max(W / im.naturalWidth, ah / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    o.drawImage(im, (W - w) / 2, 0, w, h);
    o.globalCompositeOperation = 'destination-in';
    const g = o.createLinearGradient(0, 0, 0, ah); [[0, 0], [.13, 1], [.62, 1], [.95, 0], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(0,0,0,${a})`));
    o.fillStyle = g; o.fillRect(0, 0, W, ah);
    const gx = o.createLinearGradient(0, 0, W, 0); [[0, .35], [.12, 1], [.88, 1], [1, .35]].forEach(([p, a]) => gx.addColorStop(p, `rgba(0,0,0,${a})`));
    o.fillStyle = gx; o.fillRect(0, 0, W, ah); o.globalCompositeOperation = 'source-over';
    E('nimg', 540, top + ah / 2, () => { ctx.drawImage(oc, 0, top); return [0, top, W, Math.min(h, ah * 0.95)]; });
    // the dark shade behind the text follows the text up if it was moved up
    const up = Math.min(0, ...['nlogos', 'ncomp', 'nlabel', 'nhead', 'nsub'].map(k => A(k).y));
    const y0 = Math.max(0, Math.min(1000, Math.max(top, y - 170)) + up), sh = ctx.createLinearGradient(0, y0, 0, 1720);
    (S.theme === 'light' ? [[0, 0], [.22, .82], [.45, .95], [.86, .9], [1, 0]] : [[0, 0], [.25, .72], [.5, .9], [.86, .6], [1, 0]]).forEach(([p, a]) => sh.addColorStop(p, `rgba(${th.shade},${a})`));
    ctx.fillStyle = sh; ctx.fillRect(0, y0, W, 1720 - y0);
  }
  if (empty) return;
  if (logos.length) {
    const bw = L.logoH * 1.3, gap = 56, y1 = y;
    const sz = logos.map(im => { const f = Math.min(bw / im.naturalWidth, L.logoH / im.naturalHeight); return [im.naturalWidth * f, im.naturalHeight * f]; });
    const tw = sz.reduce((a, b) => a + b[0], 0) + gap * (logos.length - 1);
    E('nlogos', 540, y1 + L.logoH / 2, () => {
      let x = 540 + tw / 2;
      logos.forEach((im, i) => { const [w, h] = sz[i]; ctx.save(); shadow(th.crestSh); ctx.drawImage(im, x - w, y1 + (L.logoH - h) / 2, w, h); ctx.restore(); x -= w + gap; });
      return [540 - tw / 2, y1, tw, L.logoH];
    });
    y += L.logoH + 34;
  }
  if (cname) { const cy = y + L.cs * 0.65; E('ncomp', 540, cy, () => text(cname, 540, cy, { size:L.cs, w:700, maxW:960, min:24, color:th.accent, shadow:th.txtSh })); y += L.cs * 1.3 + 18; }
  if (N.label) {
    const pillH = 66, y1 = y; font(500, 36); const pw = Math.min(ctx.measureText(N.label).width, 600) + 76;
    E('nlabel', 540, y1 + pillH / 2, () => {
      const tcol = pill(540 - pw / 2, y1, pw, pillH, 33, [0, 10, 30, 'rgba(0,0,0,.25)']);
      text(N.label, 540, y1 + pillH / 2 + 1, { size:36, w:500, maxW:600, min:22, color:tcol });
      return [540 - pw / 2, y1, pw, pillH];
    });
    y += pillH + 30;
  }
  const lines = (arr, y1, lh, wgt, size, color, sh) => () => {
    ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(wgt, size); ctx.fillStyle = color; shadow(sh);
    let mw = 0; arr.forEach((ln, i) => { ctx.fillText(ln, 540, y1 + lh * i + lh / 2); mw = Math.max(mw, ctx.measureText(ln).width); });
    ctx.restore(); return [540 - mw / 2, y1, mw, arr.length * lh];
  };
  if (L.hl.length) { const bh = L.hl.length * L.hlh; E('nhead', 540, y + bh / 2, lines(L.hl, y, L.hlh, 700, L.hs, N.headColor || th.head, th.txtSh)); y += bh; }
  if (L.sl.length) { if (L.hl.length) y += 22; const bh = L.sl.length * L.slh; E('nsub', 540, y + bh / 2, lines(L.sl, y, L.slh, 500, L.ss, N.subColor || th.sub, th.txtSh ? [0, 4, 18, 'rgba(0,0,0,.5)'] : null)); }
}

function drawSponsors() {
  const items = S.spons.filter(s => s.on && s.img);
  if (!items.length) return;
  const n = items.length, per = n <= 3 ? n : n === 4 ? 2 : Math.ceil(n / 2), rows = [];
  for (let i = 0; i < n; i += per) rows.push(items.slice(i, i + per));
  const pad = 34, maxRow = 1016 - 60, gap = 22;
  const rowH = rows.map(r => Math.max(...r.map(s => s.h)));
  const total = rowH.reduce((a, b) => a + b, 0) + gap * (rows.length - 1);
  const y0 = 1572 + (200 - total) / 2;
  E('spons', 540, y0 + total / 2, () => {
    let y = y0, mw = 0;
    rows.forEach((r, ri) => {
      let ws = r.map(s => s.h * s.img.naturalWidth / s.img.naturalHeight), sum = ws.reduce((a, b) => a + b, 0) + pad * 2 * r.length;
      const k = Math.min(1, maxRow / sum); sum *= k; mw = Math.max(mw, sum);
      let x = 540 + sum / 2; // right to left
      const dv = T().div;
      r.forEach((s, i) => { const im = (S.theme === 'light' && s.imgL) || s.img, w = ws[i] * k, h = s.h * k; x -= pad * k; ctx.drawImage(im, x - w, y + (rowH[ri] - h) / 2, w, h); x -= w;
        if (dv && i < r.length - 1) { const dh = rowH[ri] * 0.95; ctx.fillStyle = dv; ctx.fillRect(x - pad * k - 1, y + (rowH[ri] - dh) / 2, 2, dh); }
        x -= pad * k; });
      y += rowH[ri] + gap;
    });
    return [540 - mw / 2 + pad, y0, mw - pad * 2, total];
  });
}

let raf = 0; function redraw() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }

/* ---------------- UI: competitions + teams ---------------- */
const COMP = {}; D.groups.forEach(g => g.comps.forEach(c => { c.group = g.key; COMP[c.id] = c; }));
const RT = {};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
function team(id) { const t = D.teams[id] || RT[id]; if (!t) return null; return { id, ar:MEM.names[id] || t[0], en:t[1], logo:t[2], nat:t[3] }; }
const logoUrl = u => !u ? '' : u.startsWith('assets/') ? u : u;
async function logoImg(u) { if (!u) return null; return u.startsWith('assets/') ? loadImg(u) : espnLogo(u); }
const countrySel = $('#country'), leagueSel = $('#league');
function countryOptions() { countrySel.innerHTML = D.groups.map(g => `<option value="${g.key}">${g.ar}</option>`).join('') + `<option value="custom">بطولة أخرى</option>`; }
function leagueOptions(gk) {
  const g = D.groups.find(x => x.key === gk);
  leagueSel.innerHTML = g ? g.comps.map(c => `<option value="${c.id}">${c.ar}</option>`).join('') : `<option value="custom">بطولة أخرى</option>`;
  leagueSel.disabled = !g;
}
async function setCountry(gk, compId) {
  countrySel.value = gk; leagueOptions(gk);
  const g = D.groups.find(x => x.key === gk);
  const id = compId && COMP[compId] && COMP[compId].group === gk ? compId : (g ? g.comps[0].id : 'custom');
  leagueSel.value = id; await setLeague(id);
}
async function setLeague(id) {
  S.league = id; MEM.last.league = id; saveMem();
  const c = COMP[id];
  S.leagueName = MEM.last['ln_' + id] || (c ? c.ar : ''); $('#leagueName').value = S.leagueName;
  $('#fetchFx').parentElement.classList.toggle('hidden', !(c && c.espn));
  $('#fixtures').innerHTML = ''; $('#fxStatus').textContent = '';
  S.leagueLogo = null; redraw();
  const own = MEM.compLogos[id];
  const im = own === 'none' ? null : own ? await loadImg(own) : await logoImg(themed(c && c.logo));
  if (S.league !== id) return;
  S.leagueLogo = im; redraw();
}

const normAr = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٰٕ]/g, '').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(^|\s)ال/g, '$1').replace(/[\-\.]/g, ' ').replace(/\s+/g, ' ').trim();
let pickSide = null;
function defaultIds(c) {
  if (c && c.teams.length) return c.teams;
  if (c && c.pool === 'nations') return Object.keys(D.teams).filter(i => D.teams[i][3]);
  return ['ksa.1', 'x.ksa.fd', 'eng.1', 'esp.1', 'ger.1', 'ita.1', 'fra.1'].flatMap(k => COMP[k] ? COMP[k].teams : []);
}
function openPicker(side) { pickSide = side; $('#picker').classList.remove('hidden'); $('#pkSearch').value = ''; renderPicker(); if (!matchMedia('(pointer:coarse)').matches) setTimeout(() => $('#pkSearch').focus(), 30); }
function closePicker() { $('#picker').classList.add('hidden'); pickSide = null; }
function renderPicker() {
  const q = normAr($('#pkSearch').value), c = COMP[S.league];
  let list;
  if (!q) {
    const top = t => /^السعودية/.test(t.ar) ? 0 : 1;
    list = [...new Set(defaultIds(c))].map(team).filter(Boolean).sort((a, b) => top(a) - top(b) || a.ar.localeCompare(b.ar, 'ar'));
    $('#pkHint').textContent = c && c.teams.length ? `${c.pool === 'nations' || (c.group === 'world' && c.pool !== 'clubs') ? 'منتخبات' : 'فرق'} ${c.ar}. وتقدر تبحث عن أي فريق ثاني` : 'ابحث عن أي فريق أو منتخب بالعربي أو الإنجليزي';
  } else {
    const inC = new Set(c ? c.teams : []);
    const rank = t => (inC.has(t.id) ? 0 : 2) + (normAr(t.ar).startsWith(q) || normAr(t.en).startsWith(q) ? 0 : 1);
    list = Object.keys(D.teams).concat(Object.keys(RT)).map(team).filter(t => t && (normAr(t.ar).includes(q) || normAr(t.en).includes(q) || (D.teams[t.id] && normAr(D.teams[t.id][0]).includes(q))));
    list.sort((a, b) => rank(a) - rank(b) || a.ar.localeCompare(b.ar, 'ar')); list = list.slice(0, 150);
    $('#pkHint').textContent = list.length ? '' : 'ما لقيته. اضغط الزر تحت وأضفه بنفسك';
  }
  $('#pkList').innerHTML = list.map(t => `<button class="pk" type="button" data-id="${esc(t.id)}"><img loading="lazy" src="${esc(t.logo)}" alt="" onerror="this.style.visibility='hidden'"><span><b>${esc(t.ar)}</b><small>${esc(t.en)}</small></span></button>`).join('');
}
async function setTeam(side, id) {
  const t = S[side]; t.id = id || null; t.own = false;
  const info = id && id !== 'custom' ? team(id) : null;
  t.name = info ? info.ar : ''; t.logo = null; updateTeamUI(side); redraw();
  if (info && info.logo) { const im = await logoImg(themed(info.logo)); if (t.id === id && !t.own) t.logo = im; }
  updateTeamUI(side); updateScoreLabels(); redraw();
}
function updateTeamUI(side) {
  const t = S[side], box = $(`.team[data-side=${side}]`);
  box.querySelector('.tname').value = t.name;
  box.querySelector('.tp').textContent = t.id === 'custom' ? (t.name || 'فريق آخر') : (t.name || 'اختر الفريق');
  const im = box.querySelector('.crest img'); if (t.logo) { im.src = t.logo.src; im.style.visibility = 'visible'; } else { im.removeAttribute('src'); im.style.visibility = 'hidden'; }
}
function updateScoreLabels() { $('#sHomeL').textContent = S.home.name || 'صاحب الأرض'; $('#sAwayL').textContent = S.away.name || 'الضيف'; }

/* ---------------- fixtures from ESPN ---------------- */
function riyadhParts(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Riyadh', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return { date:`${p.year}-${p.month}-${p.day}`, time:`${p.hour}:${p.minute}`, ymd:`${p.year}${p.month}${p.day}` };
}
async function fetchFixtures() {
  const id = S.league, c = COMP[id]; if (!c || !c.espn) return;
  const code = c.espn, st = $('#fxStatus'), box = $('#fixtures'); box.innerHTML = '';
  st.innerHTML = '<span class="row" style="gap:8px"><span class="spin"></span>جاري جلب المباريات</span>';
  const past = S.mode === 'result', now = Date.now();
  const days = past ? [-4, -3, -2, -1, 0, 1] : [...Array(15)].map((_, i) => i);
  const ymds = [...new Set(days.map(i => riyadhParts(new Date(now + i * 864e5)).ymd))];
  const res = await Promise.all(ymds.map(d => fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${d}`).then(r => r.ok ? r.json() : null).catch(() => null)));
  if (S.league !== id) return;
  const seen = new Set(), evs = [];
  res.forEach(j => (j && j.events || []).forEach(e => { if (seen.has(e.id)) return; seen.add(e.id);
    const cm = e.competitions[0], state = (e.status && e.status.type && e.status.type.state) || 'pre';
    if (!past && state === 'post') return;
    if (past && state === 'pre') return;
    const tm = side => { const x = cm.competitors.find(k => k.homeAway === side) || {}; const t = x.team || {}; return { id:t.id, en:t.displayName || '', logo:t.logo, score:x.score }; };
    evs.push({ id:e.id, when:new Date(e.date), home:tm('home'), away:tm('away'), venue:(cm.venue && cm.venue.fullName) || '' });
  }));
  if (!res.some(Boolean)) { st.textContent = 'ما قدرت أوصل للمباريات. تأكد من النت أو عبّي البيانات يدويًا'; return; }
  if (!evs.length) { st.textContent = past ? 'ما فيه نتائج في الأيام الأخيرة' : 'ما فيه مباريات في الأسبوعين الجايين'; return; }
  evs.forEach(ev => ['home', 'away'].forEach(sd => { const t = ev[sd]; if (t.id && !D.teams[t.id] && !RT[t.id]) RT[t.id] = [t.en, t.en, darkUrl(t.logo) || '', 0]; }));
  evs.sort((a, b) => past ? b.when - a.when : a.when - b.when);
  st.textContent = past ? 'اختر المباراة وتنعبى النتيجة' : 'اختر المباراة وتنعبى بياناتها';
  let lastDay = '';
  evs.forEach(ev => {
    const p = riyadhParts(ev.when), h = team(ev.home.id) || { ar:ev.home.en, logo:'' }, a = team(ev.away.id) || { ar:ev.away.en, logo:'' };
    if (p.date !== lastDay) { lastDay = p.date; box.insertAdjacentHTML('beforeend', `<div class="fday">${fmtDate(p.date)}</div>`); }
    const b = document.createElement('button'); b.className = 'fx'; b.type = 'button';
    const mid = past ? `${ev.home.score ?? ''} - ${ev.away.score ?? ''}` : p.time;
    b.innerHTML = `<span class="t h"><img src="${esc(h.logo)}" alt="" onerror="this.style.visibility='hidden'"><span>${esc(h.ar)}</span></span><span class="k">${mid}</span><span class="t a"><img src="${esc(a.logo)}" alt="" onerror="this.style.visibility='hidden'"><span>${esc(a.ar)}</span></span>`;
    b.onclick = () => pickFixture(ev, p);
    box.appendChild(b);
  });
}
async function pickFixture(ev, p) {
  setTeam('home', ev.home.id); setTeam('away', ev.away.id);
  S.date = p.date; $('#date').value = p.date; S.time = p.time; $('#time').value = p.time;
  S.stadiumEn = ev.venue; S.stadium = venueAr(ev.venue); $('#stadium').value = S.stadium;
  if (S.mode === 'result') { S.score.h = ev.home.score ?? ''; S.score.a = ev.away.score ?? ''; $('#sHome').value = S.score.h; $('#sAway').value = S.score.a; }
  toast('تمت تعبئة المباراة');
  if (matchMedia('(max-width:900px)').matches) $('#previewCol').scrollIntoView({ behavior:'smooth' });
  redraw();
}

/* ---------------- UI: details ---------------- */
function fillDatalists() {
  $('#roundList').innerHTML = ROUNDS.map(r => `<option value="${r}">`).join('');
  $('#stadiumList').innerHTML = [...new Set(MEM.stadiums.concat(VENUES.map(v => v[1])))].map(v => `<option value="${esc(v)}">`).join('');
  $('#commList').innerHTML = MEM.comms.map(v => `<option value="${esc(v)}">`).join('');
}
function fillChannels() { $('#channel').innerHTML = CH.map(c => `<option value="${c.key}">${c.ar}</option>`).join(''); }
function chanKey() { return S.chan.prov === 'custom' ? 'custom:' + S.chan.name : S.chan.prov + ':' + S.chan.num; }
async function loadChanLogo() {
  const m = MEM.chans[chanKey()]; S.chan.img = m ? await loadImg(m) : null;
  $('#chanLogoDel').classList.toggle('hidden', !m); redraw();
}
async function setChannel(prov, num) {
  const c = CH.find(x => x.key === prov) || CH[0];
  S.chan.prov = c.key; $('#channel').value = c.key;
  const has = !!(c.list && c.list.length);
  $('#chanNumBox').classList.toggle('hidden', !has);
  $('#chanNameBox').classList.toggle('hidden', c.key !== 'custom');
  $('#chanLogoRow').classList.toggle('hidden', c.key === 'none');
  if (has) {
    $('#chanNum').innerHTML = c.list.map(n => `<option value="${esc(n)}">${c.key === 'bein' ? 'beIN SPORTS ' + n : c.ar + ' ' + n}</option>`).join('');
    S.chan.num = c.list.includes(num) ? num : c.list[0]; $('#chanNum').value = S.chan.num;
  } else S.chan.num = '';
  if (c.key === 'custom') S.chan.name = $('#chanName').value.trim();
  MEM.last.chan = c.key; MEM.last.chanNum = S.chan.num; saveMem();
  await loadChanLogo();
}

/* ---------------- UI: players / news / sponsors ---------------- */
function bindPlayer(box, get, key) {
  const thumb = box.querySelector('.thumb'), file = box.querySelector('input[type=file]');
  file.onchange = async () => { const f = file.files[0]; if (!f) return; const im = await fileToImg(f); if (!im) return toast('ما قدرت أفتح الصورة');
    get().img = im; thumb.innerHTML = ''; thumb.appendChild(im.cloneNode()); file.value = ''; selectEl(key); };
}
async function initSponsors() {
  const off = new Set(MEM.spOff);
  const base = await Promise.all(DEF_SP.map(async s => ({ ...s, img:await loadImg(s.src), imgL:await loadImg(s.srcL), on:!off.has(s.key) })));
  const custom = await Promise.all(MEM.spons.map(async s => ({ key:s.key, src:s.src, h:s.h || 56, custom:true, img:await loadImg(s.src), on:!off.has(s.key) })));
  S.spons = base.concat(custom.filter(s => s.img)); renderSponsorUI(); redraw();
}
function renderSponsorUI() {
  const box = $('#spons'); box.innerHTML = '';
  S.spons.forEach(s => {
    const d = document.createElement('div'); d.className = 'sp' + (s.on ? '' : ' off') + (s.custom ? ' custom' : ''); d.title = s.on ? 'اضغط للإخفاء' : 'اضغط للإظهار';
    d.innerHTML = `<img src="${s.src}" alt=""><span class="st">${s.on ? 'ظاهر' : 'مخفي'}</span><button class="x" title="حذف">✕</button>`;
    d.onclick = e => {
      if (e.target.classList.contains('x')) { S.spons = S.spons.filter(x => x !== s); MEM.spons = MEM.spons.filter(x => x.key !== s.key); }
      else s.on = !s.on;
      MEM.spOff = S.spons.filter(x => !x.on).map(x => x.key); saveMem(); renderSponsorUI(); redraw();
    };
    box.appendChild(d);
  });
}

/* ---------------- template + text colours ---------------- */
async function reloadLogos() {
  for (const side of ['home', 'away']) {
    const t = S[side]; if (t.own || !t.id || t.id === 'custom') continue;
    const info = team(t.id), id = t.id; if (!info || !info.logo) continue;
    const im = await logoImg(themed(info.logo)); if (t.id === id && !t.own) t.logo = im;
  }
  const lid = S.league, c = COMP[lid];
  if (!MEM.compLogos[lid] && c) { const im = await logoImg(themed(c.logo)); if (S.league === lid) S.leagueLogo = im; }
  updateTeamUI('home'); updateTeamUI('away'); redraw();
}
async function setTheme(th) {
  S.theme = th === 'light' ? 'light' : 'dark'; MEM.last.theme = S.theme; saveMem();
  $$('#tplBar button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === S.theme)));
  redraw(); await reloadLogos();
}
function renderSwatches() {
  $$('.sws').forEach(box => {
    const cur = (S.news[box.dataset.t + 'Color'] || '').toLowerCase(), custom = cur && !SW.includes(cur);
    box.innerHTML = `<button type="button" class="sw auto${cur ? '' : ' on'}" data-c="">${box.dataset.t === 'label' ? 'الأصلي' : 'لون القالب'}</button>`
      + SW.map(c => `<button type="button" class="sw${cur === c ? ' on' : ''}" data-c="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')
      + `<label class="sw pick${custom ? ' on' : ''}" title="اختر أي لون" style="--c:${custom ? cur : '#888'}"><input type="color" value="${custom ? cur : '#ffffff'}" aria-label="اختر أي لون"></label>`;
  });
}
function setNewsColor(t, c) { S.news[t + 'Color'] = c; MEM.last['n_' + t + 'Color'] = c; saveMem(); redraw(); }

/* ---------------- UI: move / resize ---------------- */
const RANGE = { s:[20, 250], y:[-960, 960], x:[-540, 540] };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const elList = () => MODE_EL[S.mode] || [];
function syncAdj() {
  const sel = $('#adjSel');
  sel.innerHTML = `<option value="">اختر العنصر</option>` + elList().map(k => { const a = A(k);
    return `<option value="${k}">${EL[k]}${a.h ? ' (مخفي)' : isMoved(a) ? ' (معدّل)' : ''}</option>`; }).join('');
  sel.value = SEL || '';
  const a = SEL ? A(SEL) : ADJ0();
  $$('#adjBox [data-p]').forEach(i => { i.value = i.dataset.p === 's' ? Math.round(a.s * 100) : a[i.dataset.p]; });
  $$('#adjBox [data-v]').forEach(v => { const p = v.dataset.v; v.textContent = p === 's' ? Math.round(a.s * 100) + '%' : a[p]; });
  $$('#adjBox input, #adjBox button[data-step], #adjReset').forEach(i => { if (i.id !== 'adjSel') i.disabled = !SEL; });
  $('#adjHide').checked = !!a.h;
  $$('[data-adj]').forEach(i => { const b = A(i.dataset.adj), p = i.dataset.p; i.value = p === 's' ? Math.round(b.s * 100) : b[p]; });
}
function setAdj(k, p, v) {
  const a = A(k), [lo, hi] = RANGE[p];
  if (p === 's') a.s = clamp(Math.round(v), lo, hi) / 100; else a[p] = clamp(Math.round(v), lo, hi);
  saveMem(); syncAdj(); redraw();
}
function selectEl(k) { SEL = k && elList().includes(k) ? k : null; syncAdj(); redraw(); }
function cvPt(cx, cy) { const r = cv.getBoundingClientRect(); return [(cx - r.left) * W / r.width, (cy - r.top) * H / r.height]; }
function inBox(k, x, y, t) { const b = HIT[k]; return !!b && x >= b[0] - t && x <= b[0] + b[2] + t && y >= b[1] - t && y <= b[1] + b[3] + t; }
function hitAt(x, y) {   // smallest element under the point wins (text over photo)
  let best = null, ba = Infinity;
  for (const k of elList()) if (inBox(k, x, y, 16)) { const b = HIT[k], ar = b[2] * b[3]; if (ar < ba) { ba = ar; best = k; } }
  return best;
}
function bindAdjust() {
  $('#adjSel').onchange = e => selectEl(e.target.value || null);
  $$('#adjBox [data-p]').forEach(i => i.oninput = () => SEL && setAdj(SEL, i.dataset.p, +i.value));
  // − / + / arrows: one step per tap, keeps going while held
  $$('#adjBox [data-step]').forEach(b => {
    const [p, d] = b.dataset.step.split(','), step = () => { if (!SEL) return; const a = A(SEL); setAdj(SEL, p, p === 's' ? a.s * 100 + +d : a[p] + +d); };
    let t1, t2; const stop = () => { clearTimeout(t1); clearInterval(t2); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); step(); t1 = setTimeout(() => { t2 = setInterval(step, 45); }, 380); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, stop));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(); } });
  });
  $('#adjHide').onchange = e => { if (!SEL) return; A(SEL).h = e.target.checked; saveMem(); syncAdj(); redraw(); };
  $('#adjReset').onclick = () => { if (!SEL) return; Object.assign(A(SEL), ADJ0()); saveMem(); syncAdj(); redraw(); toast('رجع لمكانه الأصلي'); };
  $('#adjResetAll').onclick = () => {
    if (!elList().some(k => isMoved(A(k)))) return toast('كل شي في مكانه الأصلي');
    if (!confirm('ترجع كل العناصر في هالستوري لمكانها وحجمها الأصلي؟')) return;
    elList().forEach(k => Object.assign(A(k), ADJ0())); saveMem(); syncAdj(); redraw(); toast('رجعت كل العناصر لمكانها');
  };
  // the same sliders next to the photos (players + news photo)
  $$('[data-adj]').forEach(i => i.oninput = () => setAdj(i.dataset.adj, i.dataset.p, +i.value));
  $('#adjHint').textContent = matchMedia('(pointer:coarse)').matches
    ? 'اضغط على أي شي في الستوري عشان تختاره، بعدها اسحبه بإصبعك أو كبّره وصغّره بإصبعين'
    : 'اضغط على أي شي في الستوري واسحبه. عجلة الماوس تكبّر وتصغّر، وأسهم الكيبورد تحرك بدقة';

  // mouse / pen: press = select + drag
  let drag = null;
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;
    const [x, y] = cvPt(e.clientX, e.clientY), k = hitAt(x, y); selectEl(k);
    if (!k) return; const a = A(k); drag = { k, x, y, ax:a.x, ay:a.y }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing';
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const [x, y] = cvPt(e.clientX, e.clientY);
    if (!drag) { cv.style.cursor = hitAt(x, y) ? 'grab' : 'default'; return; }
    const a = A(drag.k); a.x = clamp(Math.round(drag.ax + x - drag.x), ...RANGE.x); a.y = clamp(Math.round(drag.ay + y - drag.y), ...RANGE.y); redraw();
  });
  const endDrag = () => { if (!drag) return; drag = null; cv.style.cursor = 'grab'; saveMem(); syncAdj(); };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('wheel', e => {
    if (!SEL) return; const [x, y] = cvPt(e.clientX, e.clientY); if (!inBox(SEL, x, y, 30)) return;
    e.preventDefault(); setAdj(SEL, 's', A(SEL).s * 100 * (e.deltaY < 0 ? 1.04 : 1 / 1.04));
  }, { passive:false });

  // touch: tap = select; then one finger drags the selected thing, two fingers resize it. Elsewhere the page scrolls as usual
  let tt = null;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  cv.addEventListener('touchstart', e => {
    const t = e.touches;
    if (t.length === 2 && SEL) { e.preventDefault(); tt = { pinch:true, d:dist(t), s:A(SEL).s }; return; }
    if (t.length !== 1) { tt = null; return; }
    const [x, y] = cvPt(t[0].clientX, t[0].clientY);
    const own = SEL && inBox(SEL, x, y, 24);
    if (own) e.preventDefault();
    tt = { own, x, y, cx:t[0].clientX, cy:t[0].clientY, at:Date.now(), moved:false, ax:own ? A(SEL).x : 0, ay:own ? A(SEL).y : 0 };
  }, { passive:false });
  cv.addEventListener('touchmove', e => {
    if (!tt) return; const t = e.touches;
    if (tt.pinch) { if (t.length < 2 || !SEL) return; e.preventDefault(); A(SEL).s = clamp(tt.s * dist(t) / tt.d, RANGE.s[0] / 100, RANGE.s[1] / 100); redraw(); return; }
    if (Math.hypot(t[0].clientX - tt.cx, t[0].clientY - tt.cy) > 8) tt.moved = true;
    if (!tt.own) return; e.preventDefault();
    const [x, y] = cvPt(t[0].clientX, t[0].clientY), a = A(SEL);
    a.x = clamp(Math.round(tt.ax + x - tt.x), ...RANGE.x); a.y = clamp(Math.round(tt.ay + y - tt.y), ...RANGE.y); redraw();
  }, { passive:false });
  cv.addEventListener('touchend', e => {
    if (!tt) return; const was = tt;
    if (was.pinch) { if (e.touches.length === 0) { tt = null; saveMem(); syncAdj(); } return; }
    tt = null;
    if (!was.moved && Date.now() - was.at < 600) { e.preventDefault(); selectEl(hitAt(was.x, was.y)); }
    else if (was.own) { saveMem(); syncAdj(); }
  }, { passive:false });
  cv.addEventListener('touchcancel', () => { if (tt) { tt = null; saveMem(); syncAdj(); } });

  // keyboard: arrows nudge the selected thing (Shift = bigger steps), Esc = deselect
  document.addEventListener('keydown', e => {
    if (!SEL || pickSide || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    if (e.key === 'Escape') { selectEl(null); return; }
    const st = e.shiftKey ? 20 : 2, m = { ArrowUp:['y', -st], ArrowDown:['y', st], ArrowLeft:['x', -st], ArrowRight:['x', st] }[e.key];
    if (m) { e.preventDefault(); const a = A(SEL); setAdj(SEL, m[0], a[m[0]] + m[1]); }
  });
}

/* ---------------- mode ---------------- */
function setMode(m) {
  S.mode = m;
  $$('#modeTabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  $$('.m-only').forEach(e => e.classList.toggle('hidden', m === 'news'));
  $$('.r-only').forEach(e => e.classList.toggle('hidden', m !== 'result'));
  $$('.n-only').forEach(e => e.classList.toggle('hidden', m !== 'news'));
  $('#fetchFx').lastChild.textContent = m === 'result' ? 'جيب نتائج آخر الأيام' : 'جيب مباريات الأسبوعين الجايين';
  $('#detN').textContent = m === 'result' ? '4' : '3'; $('#plN').textContent = m === 'result' ? '5' : '4'; $('#spN').textContent = m === 'news' ? '4' : m === 'result' ? '6' : '5';
  const nw = m === 'news';
  $('#s1T').textContent = nw ? 'البطولة' : 'البطولة والمباراة'; $('#s2T').textContent = nw ? 'الفريق' : 'الفريقين';
  $('.team[data-side=home] .ttl').textContent = nw ? 'الفريق' : 'صاحب الأرض'; $('.team[data-side=away] .ttl').textContent = nw ? 'فريق ثاني' : 'الضيف';
  const defs = m === 'result' ? { date:true, stadium:true, time:false, comm:false } : { date:true, stadium:true, time:true, comm:true };
  Object.assign(S.chips, defs); $$('[data-chip]').forEach(c => c.checked = S.chips[c.dataset.chip]);
  $('#fixtures').innerHTML = ''; $('#fxStatus').textContent = '';
  if (SEL && !elList().includes(SEL)) SEL = null;
  syncAdj(); redraw();
}

/* ---------------- export ---------------- */
function fileName() {
  if (S.mode === 'news') return 'كورة شو - خبر.png';
  const n = [S.home.name, S.away.name].filter(Boolean).join(' و ');
  return `كورة شو - ${n || 'ستوري'}${S.mode === 'result' ? ' - النتيجة' : ''}.png`;
}
function getBlob() {   // no selection frame in the file
  CLEAN = true; draw();
  return new Promise((res, rej) => { const done = () => { CLEAN = false; redraw(); };
    try { cv.toBlob(b => { done(); b ? res(b) : rej(new Error('blob')); }, 'image/png'); } catch (e) { done(); rej(e); } });
}
async function download() {
  try { const b = await getBlob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fileName(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('تم تحميل الستوري'); rememberAll(); }
  catch (e) { toast('صار خطأ في التحميل. جرب ترفع الشعار من جهازك'); console.error(e); }
}
async function share() {
  try { const b = await getBlob(); const f = new File([b], fileName(), { type:'image/png' }); await navigator.share({ files:[f] }); rememberAll(); }
  catch (e) { if (e && e.name !== 'AbortError') toast('ما قدرت أشارك. استخدم التحميل'); }
}
function rememberAll() { remember('stadiums', S.stadium); remember('comms', S.comm); saveMem(); fillDatalists(); }

let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }

/* ---------------- wire up ---------------- */
async function init() {
  countryOptions(); fillDatalists(); fillChannels();
  IMG.bein = await loadImg('assets/ch/bein_block.png');
  for (const c of CH) if (c.logo) IMG['ch_' + c.key] = await loadImg(c.logo);
  await Promise.all([document.fonts.load('700 50px Saudi'), document.fonts.load('500 50px Saudi'), document.fonts.load('400 50px Saudi'), document.fonts.load('700 50px KSNum')]).catch(() => {});
  IMG.plate = await loadImg('assets/plate2.jpg');   // stadium without the logo; the logo is drawn on its own so it can move
  IMG.logoC = await loadImg('assets/logo_h_c.png');
  IMG.logoW = await loadImg('assets/logo_h_w.png');
  await Promise.all(Object.entries(ICONS).map(async ([k, v]) => { IMG['ic_' + k] = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v)); IMG['icd_' + k] = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v.replaceAll('#fff', '#1d1d1f'))); }));
  draw();

  $$('#modeTabs button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  countrySel.onchange = () => setCountry(countrySel.value);
  leagueSel.onchange = () => setLeague(leagueSel.value);
  $('#leagueName').oninput = e => { S.leagueName = e.target.value; MEM.last['ln_' + S.league] = S.leagueName; saveMem(); redraw(); };
  $('#leagueLogoFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const im = await fileToImg(f); if (!im) return; MEM.compLogos[S.league] = shrinkToDataURL(im, 500); saveMem(); S.leagueLogo = await loadImg(MEM.compLogos[S.league]); redraw(); };
  $('#leagueLogoDel').onclick = () => { MEM.compLogos[S.league] = 'none'; saveMem(); S.leagueLogo = null; redraw(); };
  $('#round').oninput = e => { S.round = e.target.value; redraw(); };
  $('#fetchFx').onclick = fetchFixtures;
  $$('.team').forEach(box => {
    const side = box.dataset.side;
    box.querySelector('.tpick').onclick = () => openPicker(side);
    box.querySelector('.tname').oninput = e => { const t = S[side]; t.name = e.target.value; if (t.id && t.id !== 'custom') { MEM.names[t.id] = t.name; saveMem(); } box.querySelector('.tp').textContent = t.name || 'اختر الفريق'; updateScoreLabels(); redraw(); };
    box.querySelector('.tlogo').onchange = async e => { const f = e.target.files[0]; if (!f) return; S[side].logo = await fileToImg(f); S[side].own = true; const im = box.querySelector('.crest img'); im.src = S[side].logo.src; im.style.visibility = 'visible'; e.target.value = ''; redraw(); };
  });
  $('#sHome').oninput = e => { S.score.h = e.target.value; redraw(); };
  $('#sAway').oninput = e => { S.score.a = e.target.value; redraw(); };
  $('#resLabel').oninput = e => { S.resLabel = e.target.value; redraw(); };
  $('#date').oninput = e => { S.date = e.target.value; redraw(); };
  $('#time').oninput = e => { S.time = e.target.value; redraw(); };
  $('#stadium').oninput = e => { S.stadium = e.target.value; if (S.stadiumEn) { MEM.venues[S.stadiumEn] = S.stadium; saveMem(); } redraw(); };
  $('#comm').oninput = e => { S.comm = e.target.value; MEM.last.comm = S.comm; saveMem(); redraw(); };
  $('#channel').onchange = e => setChannel(e.target.value);
  $('#chanNum').onchange = e => { S.chan.num = e.target.value; MEM.last.chanNum = S.chan.num; saveMem(); loadChanLogo(); };
  $('#chanName').oninput = e => { S.chan.name = e.target.value.trim(); loadChanLogo(); };
  $('#chanFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const im = await fileToImg(f); if (!im) return;
    if (S.chan.prov === 'custom' && !S.chan.name) return toast('اكتب اسم القناة أول');
    MEM.chans[chanKey()] = shrinkToDataURL(im, 400); saveMem(); loadChanLogo();
  };
  $('#chanLogoDel').onclick = () => { delete MEM.chans[chanKey()]; saveMem(); loadChanLogo(); };
  $('#pkSearch').oninput = renderPicker;
  $('#pkClose').onclick = closePicker;
  $('#picker').onclick = e => { if (e.target.id === 'picker') closePicker(); };
  $('#pkList').onclick = e => { const b = e.target.closest('.pk'); if (!b || !pickSide) return; const side = pickSide; closePicker(); setTeam(side, b.dataset.id); };
  $('#pkCustom').onclick = () => { const side = pickSide; closePicker(); setTeam(side, 'custom'); const inp = $(`.team[data-side=${side}] .tname`); inp.focus(); toast('اكتب اسم الفريق وارفع شعاره'); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && pickSide) closePicker(); });
  $$('[data-chip]').forEach(c => c.onchange = () => { S.chips[c.dataset.chip] = c.checked; redraw(); });
  $$('.pl[data-side]').forEach(box => {
    const side = box.dataset.side, p = () => S[side].pl;
    bindPlayer(box, p, side === 'home' ? 'plH' : 'plA');
    box.querySelector('.pdel').onclick = () => { p().img = null; box.querySelector('.thumb').textContent = 'ارفع صورة مفرغة PNG'; redraw(); };
    box.querySelector('.pflip').onchange = e => { p().flip = e.target.checked; redraw(); };
  });
  bindPlayer($('#newsPhoto'), () => S.news, 'nimg');
  $('#nDel').onclick = () => { S.news.img = null; $('#newsPhoto .thumb').textContent = 'ارفع صورة لاعب أو لقطة من المباراة'; redraw(); };
  bindAdjust();
  $('#nLabel').oninput = e => { S.news.label = e.target.value.trim(); redraw(); };
  $('#nHead').oninput = e => { S.news.head = e.target.value; redraw(); };
  $('#nSub').oninput = e => { S.news.sub = e.target.value; redraw(); };
  const bindSize = (id, key) => { const r = $('#' + id), v = $('#' + id + 'V'); r.value = S.news[key]; v.textContent = S.news[key];
    r.oninput = () => { S.news[key] = +r.value; v.textContent = r.value; MEM.last['n_' + key] = S.news[key]; saveMem(); redraw(); }; };
  bindSize('nHeadSize', 'headSize'); bindSize('nSubSize', 'subSize');
  $$('.sws').forEach(box => {
    box.addEventListener('click', e => { const b = e.target.closest('button.sw'); if (!b) return; setNewsColor(box.dataset.t, b.dataset.c); renderSwatches(); });
    box.addEventListener('input', e => { if (e.target.type !== 'color') return; const lb = e.target.parentElement; box.querySelectorAll('.sw').forEach(x => x.classList.remove('on')); lb.classList.add('on'); lb.style.setProperty('--c', e.target.value); setNewsColor(box.dataset.t, e.target.value); });
    box.addEventListener('change', e => { if (e.target.type !== 'color') return; setNewsColor(box.dataset.t, e.target.value); renderSwatches(); });
  });
  $('#nShowLogo').checked = S.news.showLogo; $('#nShowName').checked = S.news.showName;
  $('#nShowLogo').onchange = e => { S.news.showLogo = e.target.checked; MEM.last.n_showLogo = S.news.showLogo; saveMem(); redraw(); };
  $('#nShowName').onchange = e => { S.news.showName = e.target.checked; MEM.last.n_showName = S.news.showName; saveMem(); redraw(); };
  $$('#tplBar button').forEach(b => b.onclick = () => setTheme(b.dataset.theme));
  $('#pkNone').onclick = () => { const side = pickSide; closePicker(); setTeam(side, null); };
  $('#spFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const im = await fileToImg(f); if (!im) return;
    const src = shrinkToDataURL(im, 700), key = 'u' + Date.now(), img = await loadImg(src);
    const s = { key, src, h:56, custom:true, img, on:true }; S.spons.push(s); MEM.spons.push({ key, src, h:56 }); saveMem(); renderSponsorUI(); redraw();
  };
  $$('.dl').forEach(b => b.onclick = download);
  const canShare = (() => { try { return !!(navigator.canShare && navigator.canShare({ files:[new File([new Blob(['x'])], 'x.png', { type:'image/png' })] })); } catch (e) { return false; } })();
  if (canShare) $$('.share').forEach(b => { b.classList.remove('hidden'); b.onclick = share; });

  // restore last choices
  for (const k of ['headSize', 'subSize', 'headColor', 'subColor', 'labelColor', 'showLogo', 'showName']) if (MEM.last['n_' + k] !== undefined) S.news[k] = MEM.last['n_' + k];
  renderSwatches();
  ['headSize', 'subSize'].forEach(k => { const id = k === 'headSize' ? 'nHeadSize' : 'nSubSize'; $('#' + id).value = S.news[k]; $('#' + id + 'V').textContent = S.news[k]; });
  $('#nShowLogo').checked = S.news.showLogo; $('#nShowName').checked = S.news.showName;
  S.theme = MEM.last.theme === 'light' ? 'light' : 'dark';
  $$('#tplBar button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === S.theme)));
  // every visit starts empty: no competition, no channel, no commentator, no teams
  S.comm = ''; $('#comm').value = '';
  await setChannel('none');
  await setCountry('custom');
  setTeam('home', null); setTeam('away', null);
  await initSponsors();
  syncAdj();
  window.KS = { S, draw, loadImg, setTeam, setLeague, setCountry, setChannel, openPicker, setMode, setTheme, IMG, COMP, A, selectEl, setAdj, hit:() => HIT, MEM };
  window.__ready = true;
}
init();
})();
