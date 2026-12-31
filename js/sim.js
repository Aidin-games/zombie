// Game rules only: no drawing, no DOM, fixed time step, seeded random. Runs the same in the browser and in the headless tester.
(function (G) {
const DT = 1 / 30, TAU = Math.PI * 2;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// st = ground covered by one full walk cycle (as baked, feet stand still), sc = drawn scale, r = hit radius, hit = damage to the base per blow, res = damage multiplier by type
const EN = {
  walk1:  { fa: 'زامبی',        st: 1.12, hp: 62,   sp: 1.0,  pay: 5,  hit: 2,  r: .35, sc: 1,    h: 1.7, from: 1,  w: 10 },
  walk2:  { fa: 'زامبی لنگ',    st: 0.92, hp: 52,   sp: 1.12, pay: 5,  hit: 2,  r: .35, sc: .97,  h: 1.6, from: 1,  w: 9 },
  walk3:  { fa: 'زامبی چاق',    st: 1.12, hp: 120,  sp: .74,  pay: 7,  hit: 3,  r: .42, sc: 1.03, h: 1.7, from: 1,  w: 7 },
  rat:    { fa: 'موش',          st: 0.486, hp: 18,   sp: 1.9,  pay: 2,  hit: 1,  r: .3,  sc: 1,    h: .4,  from: 1,  w: 9, pack: 5, small: 1 },
  dog:    { fa: 'سگ',           st: 1.5, hp: 44,   sp: 2.7,  pay: 5,  hit: 2,  r: .4,  sc: 1,    h: .8,  from: 2,  w: 8, pack: 3 },
  runner: { fa: 'دونده',        st: 1.62, hp: 48,   sp: 2.2,  pay: 6,  hit: 2,  r: .35, sc: 1,    h: 1.6, from: 2,  w: 8 },
  bath:   { fa: 'سوسک حموم',    st: .572, hp: 34,   sp: 4.4,  pay: 3,  hit: 1,  r: .3,  sc: 1,    h: .25, from: 2,  w: 9, dodge: .3, res: { x: .7, s: .6 }, pack: 4, goo: 1, small: 1, fast: 1 },
  sprint: { fa: 'زامبی تندرو',  st: 2.25, hp: 78,   sp: 6.0,  pay: 8,  hit: 2,  r: .35, sc: 1,    h: 1.6, from: 3,  w: 6, dodge: .3, fast: 1 },
  fury:   { fa: 'زامبی جیغ‌جیغو', st: 2.05, hp: 105, sp: 5.3,  pay: 9,  hit: 3,  r: .35, sc: .97,  h: 1.6, from: 7,  w: 6, dodge: .25, res: { c: .7 }, fast: 1 },
  cat:    { fa: 'گربه',         st: 1.058, hp: 30,   sp: 3.1,  pay: 5,  hit: 1,  r: .3,  sc: 1,    h: .5,  from: 3,  w: 6, dodge: .35, pack: 2, small: 1 },
  roach:  { fa: 'سوسک',         st: 0.45, hp: 88,   sp: 1.45, pay: 7,  hit: 2,  r: .5,  sc: 1,    h: .4,  from: 4,  w: 8, res: { b: .5, x: .7, c: 1.5, f: 1.3, a: .5 }, pack: 3, goo: 1, small: 1 },
  wreck:  { fa: 'تفنگ‌شکن',     st: 1.12, hp: 120,  sp: 1.15, pay: 10, hit: 4,  r: .4,  sc: 1.04, h: 1.7, from: 3,  w: 5, atk: 1 },
  riot:   { fa: 'زرهی',         st: 0.96, hp: 170,  sp: .82,  pay: 11, hit: 4,  r: .4,  sc: 1.04, h: 1.7, from: 5,  w: 7, res: { b: .45, l: .8, e: 1.5, a: 1.6, s: .7 } },
  bomber: { fa: 'انفجاری',      st: 0.86, hp: 150,  sp: .78,  pay: 11, hit: 16, r: .5,  sc: 1.12, h: 1.7, from: 6, w: 5, boom: { d: 150, r: 2.1 }, res: { f: 1.5 } },
  lizard: { fa: 'مارمولک',      st: 0.525, hp: 140,  sp: 1.6,  pay: 9,  hit: 3,  r: .6,  sc: 1,    h: .4,  from: 7, w: 6, res: { f: .35, c: 1.6 }, regen: .035, small: 1 },
  tara:   { fa: 'رتیل',         st: .483, hp: 40,   sp: 1.9,  pay: 4,  hit: 2,  r: .4,  sc: 1,    h: .4,  from: 2,  w: 8, res: { f: 1.6, p: .8 }, pack: 4, goo: 1, small: 1 },
  worm:   { fa: 'کرم لاشه‌خور',  st: .391, hp: 190,  sp: .55,  pay: 9,  hit: 5,  r: .45, sc: 1,    h: .45, from: 3,  w: 6, res: { b: .8, e: 1.4, s: 1.5, f: 1.3 }, goo: 1, fat: .9 },
  alien:  { fa: 'موجود فضایی',  st: 1.15, hp: 105,  sp: 1.75, pay: 9,  hit: 4,  r: .4,  sc: 1.12, h: 1.6, from: 3,  w: 7, dodge: .18, res: { e: .55, l: .6, c: 1.4 }, pack: 2, goo: 2 },
  centi:  { fa: 'هزارپا',       st: .462, hp: 125,  sp: 1.7,  pay: 8,  hit: 3,  r: .55, sc: 1,    h: .3,  from: 4,  w: 6, res: { b: .7, s: 1.6, a: .6 }, goo: 1, small: 1 },
  spider: { fa: 'عنکبوت غول‌پیکر', st: 1.15, hp: 560, sp: .85, pay: 26, hit: 8, r: .9,  sc: 1.05, h: 1.3, from: 5,  w: 2.2, res: { f: 1.4, x: .85 }, goo: 1, fat: 1.7, brood: 3 },
  tent:   { fa: 'هیولای شاخک‌دار', st: .7, hp: 430, sp: .62, pay: 22, hit: 9, r: .75, sc: 1.15, h: 1.5, from: 6, w: 2.6, res: { e: .4, c: .7, s: 1.4, b: .85 }, regen: .012, goo: 2, fat: 1.5 },
  giant:  { fa: 'غول',          st: 0.86, hp: 1500, sp: .52,  pay: 60, hit: 14, r: .8,  sc: 1.75, h: 3.0, from: 4,  w: 0, res: { c: .7, e: .8 }, big: 1 },
  boss:   { fa: 'غول آتشین',    st: 0.86, hp: 6500, sp: .4,   pay: 260, hit: 30, r: 1.1, sc: 2.3, h: 3.9, from: 5, w: 0, res: { f: .1, c: .6, e: .7, l: .8 }, big: 1, burnAura: 1 },
};
const EK = Object.keys(EN), RUN = .2, WK_ = [.30, .43, .62, .88, 1.2]; /* toughness from wave to wave: a first gun can hold the first ones, never the last */
const WP = {
  mg:      { fa: 'مسلسل',       cost: 100, d: 9,   rate: 7,   r: 5.4, ty: 'b', from: 1,  info: 'تیر پیوسته، ارزان و همه‌کاره' },
  shotgun: { fa: 'شات‌گان',     cost: 130, d: 11,  rate: 1.0, r: 3.9, ty: 'b', from: 1,  n: 8, info: 'ساچمهٔ پخش، عالی برای گله‌های نزدیک' },
  sniper:  { fa: 'تک‌تیرانداز', cost: 190, d: 150, rate: .55, r: 11,  ty: 'p', from: 1,  info: 'برد بلند، زره را سوراخ می‌کند' },
  flame:   { fa: 'شعله‌افکن',   cost: 270, uc: 220, d: 20,  rate: 10,  r: 3.9, ty: 'f', from: 2,  cone: .42, info: 'همه را آتش می‌زند؛ مارمولک مقاوم است' },
  cryo:    { fa: 'یخ‌ساز',      cost: 180, d: 11,  rate: 10,  r: 4.4, ty: 'c', from: 3,  cone: .45, info: 'دشمن را کند و یخ‌زده می‌کند' },
  acid:    { fa: 'اسیدپاش',     cost: 260, d: 46,  rate: .42, r: 6.6, ty: 'a', from: 7, sp: 1.35, info: 'برکهٔ اسید؛ هر که از آن رد شود ۳۵٪ آسیب‌پذیرتر می‌شود' },
  mortar:  { fa: 'خمپاره',      cost: 420, uc: 280, d: 60, rate: .36, r: 10.5,  ty: 'x', from: 5,  min: 3, sp: 1.5, info: 'انفجار دوربرد؛ از نزدیک نمی‌زند' },
  minigun: { fa: 'مینی‌گان',    cost: 800, uc: 380, d: 10.5, rate: 17,  r: 6.2, ty: 'b', from: 9, info: 'رگبار سنگین، اول باید دور بگیرد' },
  tesla:   { fa: 'تسلا',        cost: 850, uc: 850, d: 135, rate: 1.1, r: 4.9, ty: 'e', from: 11, chain: 3, fall: .7, stun: .22, info: 'برق زنجیره‌ای، زره را دور می‌زند' },
  rocket:  { fa: 'موشک‌انداز',  cost: 1000, uc: 480, d: 54, rate: .5,  r: 8.6, ty: 'x', from: 14, n: 2, sp: 1.5, info: 'رگبار موشک هدایت‌شونده' },
  laser:   { fa: 'لیزر',        cost: 1150, uc: 540, d: 10.5,  rate: 10,  r: 7.2, ty: 'l', from: 18, info: 'پرتو ممتد؛ هرچه بیشتر بتابد داغ‌تر' },
  rail:    { fa: 'ریل‌گان',     cost: 1300, uc: 620, d: 700, rate: .3,  r: 13,  ty: 'p', from: 24, info: 'شلیک مغناطیسی؛ هر چه سر راه باشد سوراخ می‌شود' },
};
const WK = Object.keys(WP), MAXLV = 4, TOP = 5;
const lvD = l => Math.pow(1.36, l - 1) * (l === TOP ? 1.2 : 1), lvR = l => 1 + .06 * (l - 1), LONG = { flame: 1.3, cryo: 1.15 }, lvK = (k, l) => l >= 4 && LONG[k] || 1; // three stars: the jets reach further
const upCost = (k, l) => Math.round((WP[k].uc || WP[k].cost) * (.75 + .5 * l) / 5) * 5;
const TR = {
  mine:    { fa: 'مین',          cost: 50, d: 330, r: 1.9, from: 2 },
  spikes:  { fa: 'تختهٔ میخ',    cost: 60, d: 46, hp: 45, r: 1.6, from: 3 },
  barrier: { fa: 'بلوک بتنی',    cost: 75, hp: 420, r: .8, from: 4 },
  barrel:  { fa: 'بشکهٔ بنزین',  cost: 65, d: 210, r: 2.4, from: 5 },
};
// powers open one by one on the way to level 100 and stay open; one of each for a whole neighbourhood (five levels); o.used tells what is already spent there
const SU = {
  air:    { fa: 'بمباران هوایی',    from: 3,   n: 1, aim: 1, info: 'دو جنگنده یک خیابان را زیر بمب می‌گیرند' },
  bolt:   { fa: 'رعد و برق',        from: 5,  n: 1, info: 'هجده صاعقه روی سر دشمن‌ها' },
  ice:    { fa: 'بمب یخی',          from: 10,  n: 1, aim: 1, info: 'همه را همان‌جا یخ می‌زند' },
  drone:  { fa: 'پهپاد انتحاری',    from: 15,  n: 1, info: 'هشت پهپاد، قوی‌ترین‌ها را می‌زنند' },
  gas:    { fa: 'گاز سمی',          from: 20,  n: 1, aim: 1, info: 'ابر سمی؛ هر که داخلش باشد آرام‌آرام می‌میرد' },
  heli:   { fa: 'هلیکوپتر جنگی',    from: 25,  n: 1, info: 'دوازده ثانیه از بالا همه را به رگبار می‌بندد' },
  napalm: { fa: 'باران ناپالم',     from: 30,  n: 1, aim: 1, info: 'یک خیابان آتش' },
  arty:   { fa: 'توپخونه',          from: 35,  n: 1, info: 'شانزده گلولهٔ توپ روی شلوغ‌ترین جاها' },
  sat:    { fa: 'لیزر ماهواره‌ای',  from: 40,  n: 1, aim: 1, info: 'پرتویی از آسمان که خیابان را می‌بُرد' },
  nissan: { fa: 'نیسان آبی',        from: 45,  n: 1, info: 'با سرعت می‌رود تو دل خیابان و همه را زیر می‌گیرد' },
  nuke:   { fa: 'بمب اتم کوچیک',    from: 50, n: 1, info: 'همه‌جا را می‌سوزاند' },
};
// a lost level sends you five back, but never out of the ten you are in
const back = L => ((L - 1) / 5 | 0) * 5 + 1; // a loss: the first level of this neighbourhood
// other bodies for the same kind of enemy, each with its own walk
// the giants' blood in thousands, neighbourhood by neighbourhood: very strong on purpose: a decent player beats a giant's level only now and then (2-5 of 12 games)
const GH = [30, 40, 54, 31, 80, 82, 80, 74, 74, 155, 220];
const LOOK = { walk1: ['walk1', 'walk1b'], walk2: ['walk2', 'walk2b'] }, LST = { walk1b: 1.04, walk2b: .86, mahmood: .98, soroush: .98, rahman: .98, dezhban: .98, wreck: 1.04 };
const BOSS = { mahmood: { fa: 'محمود چت', dead: 'محمود چت نفله شد', v: 'mahmood', dash: 1 }, soroush: { fa: 'سروش', dead: 'سروش نفله شد', v: 'soroush', dash: 0 }, rahman: { fa: 'رحمان', dead: 'رحمان نفله شد', v: 'rahman', dash: 2 }, ghassab: { fa: 'ماشاءالله قصاب', dead: 'ماشاءالله قصاب نفله شد', v: 'ghassab', dash: 0 }, sagayi: { fa: 'محمد سگایی', dead: 'محمد سگایی نفله شد', v: 'sagayi', dash: 0 }, sagayi2: { fa: 'محمد سگایی', dead: 'محمد سگایی نفله شد', v: 'sagayi2', vo: 'sagayi', dash: 0 }, gondele: { fa: 'علی گندله', dead: 'علی گندله نفله شد', v: 'gondele', dash: 0, wrench: 1 }, javad: { fa: 'جعفر جنی', dead: 'جعفر جنی نفله شد', v: 'javad', dash: 0 }, dezhban: { fa: 'دژبان', dead: 'دژبان نفله شد', v: 'dezhban', dash: 1 }, haji: { fa: 'حاجی', dead: 'حاجی نفله شد', v: 'haji', dash: 0, mic: 1 }, atashin: { fa: 'آیدین', hs: 1.16, dead: 'آیدین نفله شد', v: 'atashin', dash: 0, fire: 1 } };
const UP = { // workshop: permanent upgrades bought with coins
  dmg:  { fa: 'قدرت سلاح‌ها',  n: 10, v: .05,  info: '۵٪ آسیب بیشتر' },
  rng:  { fa: 'برد سلاح‌ها',    n: 5,  v: .03,  info: '۳٪ برد بیشتر' },
  cash: { fa: 'پول اول مرحله', n: 10, v: 25,   info: '۲۵ پول بیشتر' },
  loot: { fa: 'غنیمت',         n: 8,  v: .04,  info: '۴٪ پول بیشتر از هر زامبی' },
  base: { fa: 'سنگر',          n: 10, v: 12,   info: '۱۲ جان بیشتر برای سنگر' },
  sup:  { fa: 'قدرت‌های ویژه',  n: 8,  v: .06,  info: '۶٪ آسیب بیشتر از هر قدرت ویژه' },
};
const upPrice = (k, n) => 40 + n * n * 14 + n * 26;

class Sim {
  constructor(maps, L, o = {}) {
    this.L = L; this.w = (L - 1) / 5 | 0; this.map = maps[this.w]; this.R = rng(L * 7919 + (o.seed || 0)); this.up = o.up || {}; this.mul = o.mul || 1; this.lv = o.level || G.makeLevel(L);
    const U = (k) => (this.up[k] || 0) * UP[k].v; this.kD = 1 + U('dmg'); this.kR = 1 + U('rng'); this.kM = 1 + U('loot'); this.kS = 1 + U('sup');
    this.money = this.lv.cash + U('cash'); this.hp = this.mhp = 100 + U('base'); this.t = 0; this.wave = 0; this.state = 'ready'; this.brk = 9999; this.q = []; this.en = []; this.tw = []; this.tr = []; this.sh = []; this.zone = []; this.ev = []; this.id = 1; this.kills = 0; this.total = this.lv.waves.reduce((a, w) => a + w.n, 0); this.spawned = 0; this.used = 0; this.night = 0; this.mark = 0; this.sup = {}; this.act = [];
    this.trK = 1 + L * .035; let H = 0; for (const w of this.lv.waves) for (const s of w.list) H += EN[s.k].hp * (s.hk || 1) * WK_[Math.min(4, this.lv.waves.indexOf(w))]; this.H = H * this.mul;
    this.top = Math.max(L, o.top || 0); this.sT = 0; for (const k in SU) if (SU[k].from <= this.top) this.sup[k] = o.used && o.used[k] ? 0 : SU[k].n; this.focus = null; this.gate = 0; this.gateB = 0; this.pw = 0;
    this.cars = this.map.cars.map((c, i) => ({ i, x: c[0], y: c[1], a: c[2], hp: 150 * Math.sqrt(this.mul), mhp: 150 * Math.sqrt(this.mul), dead: 0 }));
    this.P = this.map.paths.map(p => ({ p, L: (p.length - 1) * .5 }));
    // the stand by the barricade: whatever stands on it reaches those who stand at the barricade
    { const E = []; this.P.forEach((P, i) => { for (const b of [.3, 2]) E.push(this.at(i, P.L - b, 0, {})); }); const d = this.map.pads.map(p => Math.max(...E.map(e => Math.hypot(e.x - p[0], e.y - p[1])))); this.gp = d.indexOf(Math.min(...d)); this.gr = d[this.gp] + 1.2; }
  }
  at(pi, s, lat, o) { const P = this.P[pi], p = P.p, u = Math.max(0, Math.min(p.length - 1.001, s * 2)), i = u | 0, f = u - i, a = p[i], b = p[i + 1]; let dx = b[0] - a[0], dy = b[1] - a[1]; const q = p[Math.min(p.length - 1, i + 2)], r = p[Math.max(0, i - 1)], tx = (dx * (1 - f) + (q[0] - b[0]) * f) + (a[0] - r[0]) * .3, ty = (dy * (1 - f) + (q[1] - b[1]) * f) + (a[1] - r[1]) * .3, l = Math.hypot(tx, ty) || 1; o.x = a[0] + dx * f - ty / l * lat; o.y = a[1] + dy * f + tx / l * lat; o.a = Math.atan2(ty, tx); return o; }
  emit(k, o) { if (this.ev.length < 900) this.ev.push({ k, ...o }); }
  // ---- waves
  go() { if (this.state !== 'ready' || this.wave >= this.lv.waves.length) return false; if (this.wave > 0 && this.brk > 0 && this.brk < 900) this.money += Math.round(this.brk * 2); const w = this.lv.waves[this.wave++]; this.q = w.list.map(s => ({ ...s, t: s.t + this.t })); this.state = 'wave'; this.emit('wave', { n: this.wave }); return true; }
  spawn(k, pi, lat, s = 0, hk = 1, nm = 0) {
    const e = EN[k], hp = (nm ? GH[(this.lv.L - 1) / 5 | 0] * 1000 : e.hp * hk * this.mul * WK_[Math.min(4, this.wave - 1)]) * (.92 + this.R() * .16), o = { id: this.id++, k, pi: pi % this.P.length, s, lat, sp: e.sp * (.9 + this.R() * .2), hp, mhp: hp, x: 0, y: 0, a: 0, an: this.R(), slow: 0, sT: 0, burn: 0, bT: 0, cor: 0, stun: 0, st: 0, cd: this.R(), stop: .3 + this.R() * 1.7, hurt: 0, hot: 0 }; // everyone walks a little differently: own body, height, shade, rhythm, line on the road
    const B = nm && BOSS[nm], q = LOOK[k]; o.nm = B ? nm : 0; o.v = B ? B.v : q ? q[this.R() * q.length | 0] : k; o.sl = LST[o.v] || (EN[o.v] || e).st; o.hs = B ? B.hs || 1.04 : .92 + this.R() * .15; o.tn = [0, 0, 0].map(() => .86 + this.R() * .26); o.ph = this.R() * 6.28; o.wf = .5 + this.R() * .9; o.l0 = lat; o.lt = lat; o.lT = this.R() * 2; o.gt = 3 + this.R() * 9; o.gk = 1; o.gd = 0; o.rx = 0; o.ry = 0; if (B && B.dash) o.ds = 5 + this.R() * 3; if (B && (B.mic || B.wrench)) o.sk = 3; if (e.h > 1 && !e.big && !e.fat && !e.fast && k !== 'riot') { const u = this.R(); o.sp *= u < .2 ? .72 : u < .62 ? 1 : u < .85 ? 1.28 : 1.6; } this.at(o.pi, s, lat, o); this.en.push(o); this.spawned++; return o;
  }
  // ---- building
  can(k) { return WP[k].from <= this.L; }
  tower(p) { return this.tw.find(t => t.p === p); }
  build(p, k) { if (this.tower(p) || !this.map.pads[p] || !this.can(k) || this.money < WP[k].cost || this.over) return null; this.money -= WP[k].cost; const t = { p, k, l: 1, x: this.map.pads[p][0], y: this.map.pads[p][1], a: Math.PI, cd: 0, spin: 0, inv: WP[k].cost, tg: 0, rec: 0, stun: 0, md: 0, ramp: 0, on: 0, hp: 100, mhp: 100, out: 0 }; this.tw.push(t); this.emit('build', { x: t.x, y: t.y, w: k }); return t; }
  upgrade(p) { const t = this.tower(p); if (!t || t.l >= MAXLV || t.out) return false; const c = upCost(t.k, t.l); if (this.money < c) return false; this.money -= c; t.inv += c; t.l++; this.tough(t); this.emit('up', { x: t.x, y: t.y, l: t.l }); return true; }
  tough(t) { t.mhp = 100 + 45 * (t.l - 1); t.hp = t.mhp; t.out = 0; }
  fixCost(t) { return Math.max(5, Math.round((t.out ? .4 : .3) * (t.inv - WP[t.k].cost + (WP[t.k].uc || WP[t.k].cost)) * (1 - t.hp / t.mhp) / 5) * 5); }
  fix(p) { const t = this.tower(p); if (!t || t.hp >= t.mhp) return false; const c = this.fixCost(t); if (this.money < c) return false; this.money -= c; t.hp = t.mhp; t.out = 0; this.emit('fix', { x: t.x, y: t.y }); return true; }
  // a blow on a gun: at zero it is a smoking wreck until it is paid for
  bash(t, d) { if (t.out) return; t.hp -= d * (1 + this.L * .012); this.emit('bash', { x: t.x, y: t.y, t }); if (t.hp <= 0) { t.hp = 0; t.out = 1; t.on = 0; t.tg = 0; this.emit('gunout', { x: t.x, y: t.y, t }); } }
  sell(p) { const i = this.tw.findIndex(t => t.p === p); if (i < 0) return 0; const t = this.tw[i], v = Math.round(t.inv * (t.out ? .35 : .7)); this.tw.splice(i, 1); this.money += v; this.emit('sell', { x: t.x, y: t.y }); return v; }
  canMerge(a, b) { const s = this.tower(a), t = this.tower(b); return !!(s && t && s !== t && s.k === t.k && s.l === t.l && t.l < TOP && !s.out && !t.out); }
  merge(a, b) { if (!this.canMerge(a, b)) return false; const s = this.tower(a), t = this.tower(b); this.tw.splice(this.tw.indexOf(s), 1); t.inv += s.inv; t.l++; this.tough(t); this.emit('up', { x: t.x, y: t.y, l: t.l, merge: 1 }); return true; }
  move(a, b) { const s = this.tower(a); if (!s || this.tower(b) || !this.map.pads[b] || this.state === 'wave') return false; s.p = b; s.x = this.map.pads[b][0]; s.y = this.map.pads[b][1]; this.emit('build', { x: s.x, y: s.y, w: s.k }); return true; }
  near(x, y) { let b = null, d = 1e9; this.P.forEach((P, pi) => P.p.forEach((q, i) => { const e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; b = { pi, s: i * .5 }; } })); return d < 2 ? b : null; }
  trap(k, x, y) { const T = TR[k], n = this.near(x, y); if (!n || T.from > this.L || this.money < T.cost || this.tr.length >= 14 || this.over || n.s < 5 || n.s > this.P[n.pi].L - 2) return null; const o = this.at(n.pi, n.s, 0, {}); if (k !== 'barrier' && k !== 'spikes') { const lx = x - o.x, ly = y - o.y, l = Math.hypot(lx, ly), m = Math.min(1, 1.2 / (l || 1)); o.x += lx * m; o.y += ly * m; } if (this.tr.some(t => Math.hypot(t.x - o.x, t.y - o.y) < 1.1)) return null; this.money -= T.cost; const t = { id: this.id++, k, x: o.x, y: o.y, a: o.a, pi: n.pi, s: n.s, hp: (T.hp || 1) * (k === 'barrier' ? this.trK * this.mul ** .5 : 1), t: 0 }; t.mhp = t.hp; this.tr.push(t); this.emit('trap', { x: o.x, y: o.y, w: k }); return t; }
  // ---- damage
  // the last one standing in a wave (nothing more on its way), or null
  lone() { if (this.state !== 'wave' || this.q.length) return null; let l = null; for (const e of this.en) if (!e.dead) { if (l) return null; l = e; } return l; }
  // a giant shrugs powers off: one power takes an eighth of his blood at most (the bomb a fifth), all of them together two fifths. The guns have to bring him down
  weak(e, d) { const p = e.pd || (e.pd = { all: 0 }), k = this.pw, left = Math.max(0, Math.min((k === 'nuke' ? .22 : .12) * e.mhp - (p[k] || 0), .4 * e.mhp - p.all)); d = Math.min(d * .5, left * (k === 'nuke' ? 1 : .3)); p[k] = (p[k] || 0) + d; p.all += d; return d; }
  hurt(e, d, ty, o = {}) {
    if (e.hp <= 0 || e.show) return; const E = EN[e.k]; if (E.dodge && !(E.fast && e.st) && (ty === 'b' || ty === 'p') && this.R() < E.dodge && !e.stun && e.slow < .3) { this.emit('miss', { x: e.x, y: e.y }); return; }
    let m = ty === 'p' ? 1 : (E.res && E.res[ty]) || 1; if (e.id === this.mark) m *= 1.3; if (e.slow >= .5 && ty === 'x') m *= 1.25; if (e.cor > 0 && ty !== 'a') m *= 1.35; if (E.fast && !e.st && !(e.ice > 0)) m *= ty === 'x' ? .5 : RUN; /* a blur while it runs; once it stands at the barricade it is an easy target */ d *= m; if (this.pw && e.nm) d = this.weak(e, d); e.hp -= d; const fc = this.focus; if (fc && fc.end && e.id === fc.end && fc.t > (e.nm ? 2 : 1.5)) e.hp = Math.min(e.hp, 0); if (e.hp <= 0 && (fc && fc.end === e.id ? fc.t < 1 : this.star(e) ? this.gateB > 0 : this.gate > 0) && (e.nm && fc && fc.end === e.id || this.star(e) || this.lone() === e)) { e.hp = 1; e.wt = 1; } e.hurt = .12; /* film: the last one holds on until the camera is there */ if (!o.quiet && o.a !== undefined) { const f = Math.min(1, d / e.mhp * (E.big ? 1.2 : 4)); e.rx = Math.cos(o.a) * f; e.ry = Math.sin(o.a) * f; if (!E.big && f > .55 && e.s > 1) { e.s -= .05 * f; if (e.gd <= 0 && this.R() < .35) { e.gd = .35 + this.R() * .4; e.gk = .25; } } } if (!o.quiet) this.emit('hit', { x: e.x, y: e.y, ty, ek: e.k, e, a: o.a, d: d / e.mhp });
    if (e.hp <= 0) this.die(e, ty, o, -e.hp / e.mhp);
  }
  die(e, ty, o, over) {
    const E = EN[e.k]; e.dead = 1; this.kills++; this.money += E.pay * this.kM * this.lv.pay;
    this.emit('die', { x: e.x, y: e.y, e, ty, a: o.a === undefined ? e.a + Math.PI : o.a, gib: ty === 'x' || ty === 's' && this.R() < .75 || ty === 'e' && this.R() < .3 || over > .5 || E.boom || this.R() < .35, big: E.big });
    if (this.mark === e.id) this.mark = 0; if (E.boom) this.boom(e.x, e.y, E.boom.d * this.mul * .8, E.boom.r, 'mid', { goo: 1, from: e }); if (E.big) this.slowmo = 1; if (e.nm) this.emit('bossdie', { x: e.x, y: e.y, e });
    if (E.brood) for (let i = 0; i < E.brood; i++) { this.spawn('tara', e.pi, e.lat + (i - 1) * .7, Math.max(0, e.s - .3 + this.R() * .6), .6); this.total++; }
  }
  boom(x, y, d, r, vis, o = {}) {
    this.emit('boom', { x, y, vis, r, z: o.z || 0, goo: o.goo, h: o.h }); for (const e of this.en) if (!e.dead && e !== o.from) { const q = Math.hypot(e.x - x, e.y - y) - EN[e.k].r; if (q < r) this.hurt(e, d * (1 - .55 * Math.max(0, q) / r), o.ty || 'x', { a: Math.atan2(e.y - y, e.x - x), quiet: 1 }); }
    if (o.burn) { for (const e of this.en) if (!e.dead && Math.hypot(e.x - x, e.y - y) < r * 1.25 + EN[e.k].r) { this.light(e, o.burn, 3.6); e.bh = o.h || 0; } this.fire(x, y, r * .72, 4.5, o.burn * 1.1, o.h); }
    for (const c of this.cars) if (!c.dead && Math.hypot(c.x - x, c.y - y) < r + 1.4) this.carHit(c, d * .5); for (const t of this.tr) if (t.k === 'barrel' && !t.gone && Math.hypot(t.x - x, t.y - y) < r + .3) this.trig(t);
    if (o.goo) for (const t of this.tw) if (Math.hypot(t.x - x, t.y - y) < r + .9) t.stun = Math.max(t.stun, 2.2);
  }
  light(e, d, T) { if (e.dead || e.ice > 0) return; if (e.bT <= 0 || d > e.burn) e.bp = this.pw; e.burn = Math.max(e.bT > 0 ? e.burn : 0, d); e.bT = Math.max(e.bT, T); e.fz = 0; }
  carHit(c, d) { if (c.dead) return; c.hp -= d; if (c.hp <= 0) { c.dead = 1; this.later(.12 + this.R() * .3, () => { this.boom(c.x, c.y, 260 * this.mul ** .85, 3, 'big'); this.fire(c.x, c.y, 1.6, 7, 14 * this.mul ** .8); this.emit('car', { c }); }); } else if (c.hp < c.mhp * .5) this.emit('smoke', { x: c.x, y: c.y }); }
  trig(t) { if (t.gone) return; t.gone = 1; const T = TR[t.k]; this.later(t.k === 'barrel' ? .15 : 0, () => { this.boom(t.x, t.y, T.d * this.trK * this.mul ** .5, T.r, t.k === 'barrel' ? 'big' : 'mid'); if (t.k === 'barrel') this.fire(t.x, t.y, 1.7, 6, 22 * this.trK); }); }
  fire(x, y, r, T, d, h) { for (const z of this.zone) if (!z.ac && !z.gas && z.T - z.t > 2 && z.r >= r * .8 && Math.hypot(z.x - x, z.y - y) < z.r * .55) { if (d > z.d) { z.d = d; z.pw = this.pw; } return; } this.zone.push({ x, y, r, t: 0, T, d, pw: this.pw }); this.emit('zone', { x, y, r, T, h }); }
  pool(x, y, r, T, d, h) { this.zone.push({ x, y, r, t: 0, T, d, ac: 1 }); this.emit('zone', { x, y, r, T, ac: 1, h }); }
  later(t, f) { this.act.push({ t, f, pw: this.pw }); } // pw: the power behind what is going on right now
  road(pi, s) { const L = this.P[pi].L, o = this.at(pi, Math.max(0, Math.min(L, s)), 0, {}), d = s < 0 ? s : s > L ? s - L : 0; if (d) { o.x += Math.cos(o.a) * d; o.y += Math.sin(o.a) * d; } return o; } // goes on straight past both ends
  // ---- super weapons: scaled by the level so that they always matter
  super(k, x, y) {
    if (!(this.sup[k] > 0) || this.over || this.state !== 'wave' || this.sT > 0) return false; this.sup[k]--; this.used++; this.sT = 1.2; this.pw = k; const m = (2.5 + 1.1 * (this.L * 2) ** .72) * Math.max(.18, .72 - this.L * .017) * 1.45 * this.kS, D = 1 + (this.kD - 1) * .5, R = this.R; this.emit('super', { w: k, x, y });
    const live = () => this.en.filter(e => !e.dead && e.s > 1), crowd = () => { const a = live(); let b = null, bv = 0; for (let i = 0; i < 9 && a.length; i++) { const e = a[R() * a.length | 0]; let v = 0; for (const q of a) if (Math.hypot(q.x - e.x, q.y - e.y) < 2.4) v += Math.min(q.hp, 900 * m); if (v > bv) { bv = v; b = e; } } return b; };
    if (k === 'air') for (let i = 0; i < 12; i++) this.later(1.15 + i * .11, () => this.boom(x + (i - 5.5) * 1.15, y + (R() - .5) * 1.9, 560 * m * D, 2.5, i % 2 ? 'big' : 'mid'));
    if (k === 'bolt') for (let i = 0; i < 18; i++) this.later(.25 + i * .19 + R() * .1, () => { const a = live(); if (!a.length) return; const e = R() < .4 ? a.reduce((p, q) => q.hp > p.hp ? q : p) : a[R() * a.length | 0]; this.emit('bolt', { x: e.x, y: e.y }); for (const q of this.en) if (!q.dead && Math.hypot(q.x - e.x, q.y - e.y) < 1.7) { q.stun = Math.max(q.stun, .9); this.hurt(q, (q === e ? 980 : 340) * m * D, 'x', { a: Math.atan2(q.y - e.y, q.x - e.x) }); } });
    if (k === 'ice') this.later(.75, () => { this.emit('ice', { x, y, r: 5 }); for (const e of this.en) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 5 + EN[e.k].r) { e.stun = Math.max(e.stun, 5.5); e.ice = 5.5; e.fz = 1; e.fT = 9; e.slow = .75; e.sT = 10; e.bT = 0; this.hurt(e, 420 * m * D, 'c', { quiet: 1 }); } });
    if (k === 'drone') for (let i = 0; i < 8; i++) this.later(.3 + i * .25, () => { const o = { k: 'drone', x: -17, y: (R() - .5) * 14, z: 4 + R() * 1.5, d: 880 * m * D, r: 2.1, sp: 9, tg: 0, t: 0, a: 0 }; this.sh.push(o); });
    if (k === 'gas') this.later(.7, () => { this.zone.push({ x, y, r: 3.4, t: 0, T: 12, d: 90 * m * D, gas: 1, pc: .045, pw: 'gas' }); this.emit('zone', { x, y, r: 3.4, T: 12, gas: 1 }); });
    if (k === 'heli') this.sh.push({ k: 'heli', x: -22, y: 2, z: 6.2, a: 0, t: 0, T: 12, d: 95 * m * D, cd: 0, rk: 1.5, tg: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
    if (k === 'napalm') for (let i = 0; i < 9; i++) this.later(.8 + i * .14, () => { const X = x + (i - 4) * 1.45, Y = y + (R() - .5) * 1.2; this.emit('boom', { x: X, y: Y, vis: 'napalm', r: 2, z: 0 }); this.fire(X, Y, 1.85, 9, 165 * m * D); });
    if (k === 'arty') for (let i = 0; i < 16; i++) this.later(1 + i * .3 + R() * .12, () => { const e = crowd(); if (!e) return; const X = e.x + (R() - .5) * 1.4, Y = e.y + (R() - .5) * 1.4; this.emit('inc', { x: X, y: Y }); this.later(.42, () => this.boom(X, Y, 560 * m * D, 2.5, i % 3 ? 'mid' : 'big')); });
    if (k === 'sat') { const o = { k: 'sat', x: x - 4.5, y, t: -.9, T: 4, x0: x - 4.5, y0: y, d: 1900 * m * D }; this.sh.push(o); }
    if (k === 'nissan') { let n = 0; this.P.forEach((P, i) => { if (this.P.length < 2 || live().some(e => e.pi === i) || !live().length) { this.sh.push({ k: 'nissan', pi: i, s: P.L + 8, x: -40, y: 0, z: 0, a: 0, t: -.35 - n++ * 1.1, d: 900 * m * D, n: this.P.length > 1 ? 19 : 32, hit: {} }); } }); } // one for every street that has somebody on it
    if (k === 'nuke') this.later(1.6, () => { this.emit('nuke', { x: 0, y: 1.5 }); for (const e of this.en) if (!e.dead) this.hurt(e, EN[e.k].big ? Math.max(e.mhp * .5, 3000 * m) : 9000 * m, 'x', { a: Math.atan2(e.y - 1.5, e.x), quiet: 1 }); for (const c of this.cars) if (!c.dead) this.carHit(c, 1e9); });
    this.pw = 0; return true;
  }
  // ---- step
  step() {
    const dt = DT; this.t += dt; if (this.over) return; if (this.focus && this.focus.end) this.focus.t += dt; else if (this.gate > 0) { const l = this.lone(); if (l && l.wt && !this.star(l)) this.gate -= dt; } if (this.gateB > 0 && !(this.focus && this.focus.end) && this.en.some(e => e.wt && this.star(e))) this.gateB -= dt; if (this.sT > 0) this.sT -= dt;
    if (this.state === 'ready') { if (this.wave > 0) { this.brk -= dt; if (this.brk <= 0) this.go(); } }
    for (let i = 0; i < this.q.length; i++) { const s = this.q[i]; if (s.ch && s.t - 1.8 <= this.t) { s.ch = 0; this.emit('chief', { e: s.k, nm: s.nm }); } if (s.t <= this.t) { this.spawn(s.k, s.p, s.lat, 0, s.hk || 1, s.nm); this.q.splice(i--, 1); } }
    for (let i = this.act.length; i--;) { const a = this.act[i]; a.t -= dt; if (a.t <= 0) { this.act.splice(i, 1); this.pw = a.pw; a.f(); this.pw = 0; } }
    this.enemies(dt); this.zones(dt); this.traps(dt); this.towers(dt); this.shots(dt);
    if (this.en.some(e => e.dead)) this.en = this.en.filter(e => !e.dead);
    if (this.hp <= 0 && !this.over) { this.hp = 0; this.over = 'lose'; this.emit('lose', {}); return; }
    if (this.state === 'wave' && !this.q.length && !this.en.length && !this.act.length && !this.sh.length && !(this.focus && this.focus.end)) { this.emit('clear', { n: this.wave }); if (this.wave >= this.lv.waves.length) { this.over = 'win'; const f = this.hp / this.mhp; this.stars = f > .85 ? 3 : f > .45 ? 2 : 1; this.emit('win', {}); } else { this.state = 'ready'; this.brk = 14; this.money += 30 + this.wave * 10; } }
  }
  enemies(dt) {
    const nb = 1 + .14 * this.night, bl = this.tr.filter(t => t.k === 'barrier' && !t.gone);
    const fE = this.focus && this.focus.end, DTT = dt; for (const e of this.en) {
      const dt = fE && fE !== e.id ? DTT * .3 : DTT; /* all guns but one are silent during a death on film, so the others hold back too */ if (e.dead) continue; const E = EN[e.k], P = this.P[e.pi]; if (e.hurt > 0) e.hurt -= dt; if (e.cor > 0) e.cor -= dt; if (e.sT > 0) { e.sT -= dt; if (e.sT <= 0) e.slow = 0; }
      if (e.fz > 0) { if (e.fT > 0) e.fT -= dt; else e.fz = Math.max(0, e.fz - dt * .3); } if (e.rage > 0) e.rage -= dt; if (e.bT > 0) { e.ch = Math.min(1, (e.ch || 0) + dt * .45); e.bT -= dt; this.pw = e.bp || 0; this.hurt(e, e.burn * dt, 'f', { quiet: 1 }); this.pw = 0; if (e.dead) continue; } if (E.regen && e.hp < e.mhp && e.bT <= 0) e.hp = Math.min(e.mhp, e.hp + e.mhp * E.regen * dt); if (e.stun > 0) { e.stun -= dt * (E.big ? 2.5 : E.fast ? 2 : 1); continue; }
      const wk = E.h > 1 && !E.fat && !E.fast; if (e.ice > 0) e.ice -= dt; const fr = Math.exp(-dt * 7); e.rx *= fr; e.ry *= fr;
      if (e.gd > 0) { e.gd -= dt; if (e.gd <= 0) { e.gk = 1.22; e.gd = 0; } } else { e.gk += (1 - e.gk) * dt * .8; if ((e.gt -= dt) < 0) { e.gt = 4 + this.R() * 10; if (wk) { e.gd = .3 + this.R() * .8; e.gk = this.R() < .4 ? .12 : .45; } } } // a hesitation or a stumble, then it catches up
      if (e.ds !== undefined && e.s > 4) { e.ds -= dt; if (e.ds <= 0) { if (e.dT) { e.dT = 0; e.ds = (5 + this.R() * 4) / BOSS[e.nm].dash; } else { e.dT = 1; e.ds = 1.7 / BOSS[e.nm].dash; this.emit('dash', { x: e.x, y: e.y, e }); } } }
      if ((e.lT -= dt) < 0) { e.lT = 1.2 + this.R() * 2.6; e.lt = Math.max(-1.55, Math.min(1.55, e.l0 + (this.R() - .5) * (e.nm ? 2.6 : E.big ? .3 : 1.5))); } if (e.s < P.L - 3) e.lat += Math.max(-1, Math.min(1, e.lt - e.lat)) * dt * Math.min(.5, e.sp * .32) * (1 - e.slow);
      const v = e.sp * nb * (1 - e.slow * (E.big || E.fast ? .5 : 1)) * e.gk * (1 + .17 * Math.sin(this.t * e.wf * 2 + e.ph)) * (e.dT ? 2.5 : 1) * (e.rage > 0 ? 1.65 : 1) * (e.show ? .45 : 1) * (this.focus && this.focus.end === e.id ? .6 : 1); let end = P.L - e.stop, block = null; for (const b of bl) if (!b.gone && b.pi === e.pi && b.s > e.s - .2 && b.s - .75 - e.stop * .45 < end || (!b.gone && b.pi !== e.pi && Math.hypot(b.x - e.x, b.y - e.y) < 1.1)) { const q = b.pi === e.pi ? b.s - .75 - e.stop * .45 : e.s; if (q < end) { end = q; block = b; } }
      if (E.atk && this.foray(e, E, v, dt)) continue; if (e.sk !== undefined && e.s > 3) this.trick(e, dt);
      if (e.s < end) { e.s += v * dt; e.st = 0; const x0 = e.x, y0 = e.y; this.at(e.pi, e.s, e.lat, e); e.an = (e.an + Math.hypot(e.x - x0, e.y - y0) / (E.sc * e.hs * e.sl)) % 1; } // the legs turn by the ground really covered
     
      else { if (!e.st) { e.st = 1; e.cd = .25 + this.R() * .5; } e.cd -= dt * (1 - e.slow * .6); e.an = 1 - Math.max(0, Math.min(1, e.cd)); if (e.cd <= 0) { e.cd = 1; if (E.boom) { if (block) block.hp -= 220 * this.mul; else { this.hp -= E.hit; this.emit('base', { d: E.hit }); } e.hp = 0; this.die(e, 'x', {}, 1); this.money -= E.pay * this.kM * this.lv.pay; } else if (block) { block.hp -= E.hit * 11 * this.mul ** .5; this.emit('bump', { x: block.x, y: block.y }); } else { this.hp -= E.hit; this.emit('base', { d: E.hit, x: e.x, y: e.y }); } } }
    }
    for (const b of bl) if (b.hp <= 0 && !b.gone) { b.gone = 1; this.emit('broke', { x: b.x, y: b.y, a: b.a }); }
  }
  // the ones with a hammer leave the road for the nearest gun, break it, and come back
  foray(e, E, v, dt) {
    if (!e.off) { if (e.s < 4 || (e.lk = (e.lk || 0) - dt) > 0) return false; e.lk = .25; let b = null, bd = 3.7; for (const t of this.tw) { if (t.out) continue; const d = Math.hypot(t.x - e.x, t.y - e.y); if (d < bd) { bd = d; b = t; } } if (!b) return false; e.off = 1; e.gn = b; }
    const t = e.gn; if (e.off === 1 && (t.out || !this.tw.includes(t))) { e.off = 2; e.st = 0; }
    let tx, ty, stop = 0; if (e.off === 1) { tx = t.x; ty = t.y; stop = 1.02; } else { const o = this.at(e.pi, e.s, e.lat, {}); tx = o.x; ty = o.y; stop = .12; }
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); let da = ((Math.atan2(dy, dx) - e.a + Math.PI) % TAU + TAU) % TAU - Math.PI; e.a += Math.max(-6 * dt, Math.min(6 * dt, da));
    if (d > stop) { const m = Math.min(v * 1.15 * dt, d); e.st = 0; e.x += dx / d * m; e.y += dy / d * m; e.an = (e.an + m / (E.sc * e.hs * e.sl)) % 1; return true; }
    if (e.off === 2) { e.off = 0; e.lk = 1.5; return false; }
    if (!e.st) { e.st = 1; e.cd = .5; } e.cd -= dt * (1 - e.slow * .6); e.an = 1 - Math.max(0, Math.min(1, e.cd)); if (e.cd <= 0) { e.cd = 1.05; this.bash(t, 11); } return true;
  }
  // what a giant can do besides walking
  trick(e, dt) {
    if ((e.sk -= dt) > 0) return; const B = BOSS[e.nm]; if (B.mic) { e.sk = 6.5; let n = 0; for (const q of this.en) if (q !== e && !q.dead && Math.hypot(q.x - e.x, q.y - e.y) < 7) { q.rage = 3.2; n++; } this.emit('mic', { x: e.x, y: e.y, e, r: 7, n }); }
    else if (B.wrench) { let b = null, bd = 9; for (const t of this.tw) if (!t.out) { const d = Math.hypot(t.x - e.x, t.y - e.y) + this.R() * 3; if (d < bd) { bd = d; b = t; } } if (!b) { e.sk = 1; return; } e.sk = 5.5; const d = Math.hypot(b.x - e.x, b.y - e.y), T = .55 + d * .07; this.sh.push({ k: 'wrench', x: e.x, y: e.y, z: 2.4, x0: e.x, y0: e.y, x1: b.x, y1: b.y, p: b.p, t: 0, T, h: .5 + d * .1 }); this.emit('throw', { x: e.x, y: e.y, e }); }
  }
  zones(dt) { for (const z of this.zone) { z.t += dt; this.pw = z.pw || 0; const k = z.t > z.T - 1 ? z.T - z.t : 1; for (const e of this.en) if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r) { if (z.gas) { this.hurt(e, (z.d + e.mhp * z.pc * (EN[e.k].big ? .25 : 1)) * k * dt, 'a', { quiet: 1 }); e.cor = 2; e.slow = Math.max(e.slow, .25); e.sT = Math.max(e.sT, .5); continue; } this.hurt(e, z.d * k * dt, z.ac ? 'a' : 'f', { quiet: 1 }); if (z.ac) e.cor = 2.5; else if (e.bT < 1) this.light(e, z.d * .25, 2.4); } } this.pw = 0; this.zone = this.zone.filter(z => z.t < z.T); }
  traps(dt) {
    for (const t of this.tr) { if (t.gone) continue; t.t += dt; if (t.t < .4) continue; const T = TR[t.k];
      if (t.k === 'mine') { if (this.en.some(e => !e.dead && !EN[e.k].small && Math.hypot(e.x - t.x, e.y - t.y) < .7) || this.en.filter(e => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) < .9).length > 2) this.trig(t); }
      else if (t.k === 'barrel') { if (this.en.filter(e => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) < 1.7).length >= 5 || this.en.some(e => !e.dead && EN[e.k].big && Math.hypot(e.x - t.x, e.y - t.y) < 1.3)) this.trig(t); }
      else if (t.k === 'spikes') { for (const e of this.en) if (!e.dead && t.hp > 0 && Math.hypot(e.x - t.x, e.y - t.y) < T.r) { this.hurt(e, T.d * this.trK * dt * this.mul ** .4, 'p', { quiet: this.R() > .06 }); e.slow = Math.max(e.slow, .3); e.sT = Math.max(e.sT, .2); t.hp -= dt; } if (t.hp <= 0) { t.gone = 1; this.emit('broke', { x: t.x, y: t.y, sp: 1 }); } }
    } if (this.tr.some(t => t.gone)) this.tr = this.tr.filter(t => !t.gone);
  }
  lead(e, T) { return e.off ? { x: e.x, y: e.y } : this.at(e.pi, Math.min(this.P[e.pi].L - e.stop, e.s + (e.st || e.stun > 0 ? 0 : e.sp * (1 - e.slow) * T)), e.lat, {}); }
  stat(t) { const w = WP[t.k]; return { d: w.d * lvD(t.l) * this.kD, r: Math.max(t.p === this.gp ? this.gr : 0, w.r * lvR(t.l) * lvK(t.k, t.l) * this.kR), rate: w.rate }; }
  star(e) { return !!(e && e.nm && !e.dead && !e.flm); } // a giant whose death has not been on film yet: he gets his picture whoever else is still on the road
  spare(e) { return e.wt && (this.star(e) ? this.gateB : this.gate) > 0 && !(this.focus && this.focus.end === e.id); } // guns fall silent for a moment while the last one staggers on
  aimed(t, e) { const f = this.focus; if (!f || f.p !== t.p) return true; const a = Math.atan2(e.y - t.y, e.x - t.x) - f.a; return Math.abs(((a + Math.PI) % TAU + TAU) % TAU - Math.PI) < f.w; }
  pick(t, r, min = 0) { // 0 first, 1 strongest, 2 nearest, 3 weakest
    let b = null, s = -1e9; for (const e of this.en) { if (e.dead || e.s < .8) continue; if (this.spare(e)) continue; const d = Math.hypot(e.x - t.x, e.y - t.y); if (d > r || d < min || !this.aimed(t, e)) continue; let q = t.md === 1 ? e.hp : t.md === 2 ? -d : t.md === 3 ? -e.hp : e.s - this.P[e.pi].L; if (e.id === this.mark) q += 1e8; if (q > s) { s = q; b = e; } } return b;
  }
  towers(dt) {
    for (const t of this.tw) {
      const w = WP[t.k], S = this.stat(t), f = this.R; if (this.focus && this.focus.end && this.focus.p === t.p) S.r += 3; if (t.rec > 0) t.rec -= dt * 6; if (t.out) { t.on = 0; continue; } if (t.stun > 0) { t.stun -= dt; t.on = 0; continue; } t.cd -= dt;
      let e = t.tg && this.en.find(q => q.id === t.tg && !q.dead); const fe = this.focus && this.focus.end && this.focus.p === t.p && this.en.find(q => q.id === this.focus.end && !q.dead); if (fe) { e = fe; t.tg = e.id; } else if (!e || this.spare(e) || Math.hypot(e.x - t.x, e.y - t.y) > S.r || this.mark && this.mark !== t.tg || this.focus && !this.aimed(t, e) || (t.rt = (t.rt || 0) - dt) <= 0) { e = this.pick(t, S.r, w.min); t.rt = .35; if (!e || e.id !== t.tg) t.ramp = 0; t.tg = e ? e.id : 0; }
      if (!e) { t.on = 0; t.spin = Math.max(0, t.spin - dt * .7); t.ramp = 0; continue; }
      const A = Math.atan2(e.y - t.y, e.x - t.x); let da = ((A - t.a + Math.PI) % TAU + TAU) % TAU - Math.PI; const tr = (t.k === 'sniper' ? 6 : 9) * dt; t.a += Math.max(-tr, Math.min(tr, da)); if (t.k === 'minigun') t.spin = Math.min(1, t.spin + dt * 1.1); if (Math.abs(da) > .3 && t.k !== 'tesla') { t.on = 0; continue; } t.on = 1;
      if (this.focus && this.focus.end && (this.focus.p !== t.p || this.focus.t < 0)) { t.cd = Math.max(t.cd, 0); t.on = 0; continue; }
      if (t.cd > 0) continue; t.cd += 1 / (S.rate * (this.focus && this.focus.p === t.p ? 1.8 : 1) * (t.k === 'minigun' ? .25 + .75 * t.spin : 1)); if (t.cd < -.1) t.cd = 0; t.rec = 1; const D = Math.hypot(e.x - t.x, e.y - t.y);
      switch (t.k) {
        case 'mg': case 'minigun': this.emit('shot', { t, x: e.x, y: e.y, z: EN[e.k].h * .6 }); this.hurt(e, S.d, 'b', { a: A }); break;
        case 'shotgun': { this.emit('shot', { t, x: e.x, y: e.y, z: .8, n: w.n }); for (let i = 0; i < w.n; i++) { const a = A + (f() - .5) * .62; let b = null, bd = 1e9; for (const q of this.en) { if (q.dead) continue; const dx = q.x - t.x, dy = q.y - t.y, u = dx * Math.cos(a) + dy * Math.sin(a), v = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (u > 0 && u < S.r + .5 && v < EN[q.k].r + .12 && u < bd) { bd = u; b = q; } } if (b) this.hurt(b, S.d, 'b', { a }); } break; }
        case 'sniper': { this.emit('shot', { t, x: e.x, y: e.y, z: EN[e.k].h * .8 }); this.hurt(e, S.d, 'p', { a: A }); let n = t.l; for (const q of this.en) { if (!n) break; if (q.dead || q === e) continue; const dx = q.x - t.x, dy = q.y - t.y, u = dx * Math.cos(A) + dy * Math.sin(A), v = Math.abs(-dx * Math.sin(A) + dy * Math.cos(A)); if (u > 0 && u < S.r && v < EN[q.k].r) { this.hurt(q, S.d * .6, 'p', { a: A }); n--; } } break; }
        case 'rail': { this.emit('shot', { t, x: t.x + Math.cos(A) * S.r, y: t.y + Math.sin(A) * S.r, z: .9 }); for (const q of this.en.slice()) { if (q.dead) continue; const dx = q.x - t.x, dy = q.y - t.y, u = dx * Math.cos(A) + dy * Math.sin(A), v = Math.abs(-dx * Math.sin(A) + dy * Math.cos(A)); if (u > 0 && u < S.r && v < EN[q.k].r + .22) this.hurt(q, S.d * (q === e ? 1 : .7), 'p', { a: A }); } break; }
        case 'acid': { const T = .7 + D * .06, g = this.lead(e, T); this.emit('shot', { t, x: g.x, y: g.y }); this.sh.push({ k: t.k, x: t.x, y: t.y, x0: t.x, y0: t.y, x1: g.x, y1: g.y, t: 0, T, h: .6 + D * .22, z: 1, d: S.d, r: w.sp + .08 * t.l, l: t.l }); break; }
        case 'flame': case 'cryo': for (const q of this.en) { if (q.dead) continue; const dx = q.x - t.x, dy = q.y - t.y, d = Math.hypot(dx, dy); if (d > S.r + EN[q.k].r) continue; const b = Math.abs(((Math.atan2(dy, dx) - t.a + Math.PI) % TAU + TAU) % TAU - Math.PI); if (b < w.cone || d < .9) { if (t.k === 'flame') { this.hurt(q, S.d / w.rate, 'f', { quiet: 1 }); this.light(q, S.d * .3, 4); q.bh = t.l >= 4 ? 1 : 0; if (q.dead) continue; if (d > 1.6 && this.t > (t.fT || 0)) { t.fT = this.t + .9; this.fire(q.x, q.y, .8 + .08 * t.l, 4.5, S.d * .22, t.l >= 4 ? 1 : 0); } for (const n of this.en) if (n !== q && !n.dead && n.bT <= 0 && Math.hypot(n.x - q.x, n.y - q.y) < .9) this.light(n, S.d * .2, 3); } else { this.hurt(q, S.d / w.rate, 'c', { quiet: 1 }); q.slow = Math.max(q.slow, Math.min(.72, .42 + .07 * t.l)); q.sT = 1.4; q.bT = 0; q.fz = Math.min(1, (q.fz || 0) + .09); q.fT = 3.5; } } } break;
        case 'mortar': { const T = 1.0 + D * .05, g = this.lead(e, T); this.emit('shot', { t, x: g.x, y: g.y }); this.sh.push({ k: 'shell', x: t.x, y: t.y, x0: t.x, y0: t.y, x1: g.x, y1: g.y, t: 0, T, h: 4 + D * .35, z: 1, d: S.d, r: w.sp + .12 * t.l, l: t.l }); break; }
        case 'rocket': for (let i = 0; i < w.n + (t.l > 2) + (t.l > 4); i++) this.later(i * .13, () => { this.emit('shot', { t, x: e.x, y: e.y }); this.sh.push({ k: 'rocket', x: t.x + Math.cos(t.a) * .6, y: t.y + Math.sin(t.a) * .6, z: 1.2, a: t.a + (f() - .5) * .9, sp: 5, tg: e.id, tx: e.x, ty: e.y, t: 0, d: S.d, r: w.sp + .1 * t.l, l: t.l }); }); break;
        case 'tesla': { const hit = [e]; let c = e; for (let i = 0; i < w.chain + (t.l >> 1); i++) { let b = null, bd = 2.4; for (const q of this.en) { if (q.dead || hit.includes(q)) continue; const d = Math.hypot(q.x - c.x, q.y - c.y); if (d < bd) { bd = d; b = q; } } if (!b) break; hit.push(b); c = b; } this.emit('arc', { t, p: hit.map(q => [q.x, q.y, EN[q.k].h * .6]) }); hit.forEach((q, i) => { q.stun = Math.max(q.stun, EN[q.k].big ? 0 : w.stun); this.hurt(q, S.d * Math.pow(w.fall, i), 'e', { a: A }); }); break; }
        case 'laser': { t.ramp = Math.min(3, t.ramp + .1); for (const q of this.en) { if (q.dead) continue; const dx = q.x - t.x, dy = q.y - t.y, u = dx * Math.cos(t.a) + dy * Math.sin(t.a), v = Math.abs(-dx * Math.sin(t.a) + dy * Math.cos(t.a)); if (u > 0 && u < S.r && v < EN[q.k].r + .05) this.hurt(q, S.d * (1 + t.ramp) * (q === e ? 1 : .55), 'l', { quiet: 1, a: t.a }); } break; }
      }
    }
  }
  shots(dt) {
    for (const s of this.sh) {
      s.t += dt; this.pw = s.pw || (SU[s.k] ? s.k : 0);
      if (s.k === 'wrench') { const u = Math.min(1, s.t / s.T); s.x = s.x0 + (s.x1 - s.x0) * u; s.y = s.y0 + (s.y1 - s.y0) * u; s.z = 2.4 + s.h * 4 * u * (1 - u) - u * 1.5; if (u >= 1) { s.gone = 1; const t = this.tw.find(q => q.p === s.p); this.emit('clang', { x: s.x1, y: s.y1 }); if (t) { this.bash(t, 34); t.stun = Math.max(t.stun, 2.6); } } }
      else if (s.k === 'acid') { const u = Math.min(1, s.t / s.T); s.x = s.x0 + (s.x1 - s.x0) * u; s.y = s.y0 + (s.y1 - s.y0) * u; s.z = 1 + s.h * 4 * u * (1 - u) - u * .9; if (u >= 1) { s.gone = 1; this.emit('splash', { x: s.x1, y: s.y1, r: s.r, h: s.l >= 4 ? 1 : 0 }); this.pool(s.x1, s.y1, s.r, 4, s.d, s.l >= 4 ? 1 : 0); } }
      else if (s.k === 'shell') { const u = Math.min(1, s.t / s.T); s.x = s.x0 + (s.x1 - s.x0) * u; s.y = s.y0 + (s.y1 - s.y0) * u; s.z = 1 + s.h * 4 * u * (1 - u) - u; if (u >= 1) { s.gone = 1; this.boom(s.x1, s.y1, s.d, s.r, s.l > 2 ? 'big' : 'mid', { burn: s.d * .13, h: s.l >= 4 ? 3 : 0 }); } }
      else if (s.k === 'rocket' || s.k === 'drone') {
        let e = this.en.find(q => q.id === s.tg && !q.dead); if (!e && (s.k === 'drone' || !s.lost)) { let b = null, bd = s.k === 'drone' ? 1e9 : 5; for (const q of this.en) if (!q.dead && q.s > .5) { const d = s.k === 'drone' ? -q.hp  : Math.hypot(q.x - s.x, q.y - s.y); if (d < bd) { bd = d; b = q; } } e = b; s.tg = b ? b.id : 0; if (!b) s.lost = 1; } if (e) { s.tx = e.x; s.ty = e.y; } if (s.tx === undefined) { s.tx = 0; s.ty = 0; }
        const A = Math.atan2(s.ty - s.y, s.tx - s.x), D = Math.hypot(s.tx - s.x, s.ty - s.y); if (s.k === 'rocket') { let da = ((A - s.a + Math.PI) % TAU + TAU) % TAU - Math.PI; const m = (4 + s.t * 14) * dt; s.a += Math.max(-m, Math.min(m, da)); s.sp = Math.min(15, s.sp + 22 * dt); s.z += ((D < 2 ? .5 : 1.3) - s.z) * dt * 5; } else { s.a = A; if (D < 4) s.z += (.4 - s.z) * dt * 6; }
        s.x += Math.cos(s.a) * s.sp * dt; s.y += Math.sin(s.a) * s.sp * dt; if (D < s.sp * dt * 1.4 + .3 || s.t > (s.k === 'drone' ? 9 : 4)) { s.gone = 1; this.boom(s.x, s.y, s.d, s.r, s.k === 'drone' || s.big ? 'big' : 'mid', { z: .4, burn: s.d * .09, h: s.l >= 4 ? 2 : 0 }); }
      } else if (s.k === 'heli') {
        let e = this.en.find(q => q.id === s.tg && !q.dead); if (!e || (s.rt = (s.rt || 0) - dt) < 0) { s.rt = 1.2; let b = null, bv = -1; for (const q of this.en) if (!q.dead && q.s > 1) { const v = Math.min(q.hp, q.mhp) * (.4 + q.s / this.P[q.pi].L) * (1 + this.R() * .4); if (v > bv) { bv = v; b = q; } } e = b; s.tg = b ? b.id : 0; }
        const out = s.t > s.T, gx = out ? 30 : (e ? e.x * .72 : 0) - 3.2 + Math.sin(s.t * .8) * 2, gy = out ? 4 : (e ? e.y * .6 : 0) + 2.2 + Math.cos(s.t * .9) * 1.4, ax = gx - s.x, ay = gy - s.y, l = Math.hypot(ax, ay) || 1, vm = out ? 13 : Math.min(11, l * 1.6); s.vx += (ax / l * vm - s.vx) * dt * 2.2; s.vy += (ay / l * vm - s.vy) * dt * 2.2; s.x += s.vx * dt; s.y += s.vy * dt; if (e) { s.tx = e.x; s.ty = e.y; s.f = e.x < s.x ? 1 : 0; } if (out) s.f = 0;
        if (e && !out && s.x > -15) { s.cd -= dt; while (s.cd <= 0) { s.cd += 1 / 14; const x = e.x + (this.R() - .5) * 1.1, y = e.y + (this.R() - .5) * 1.1; this.emit('hshot', { s, x, y }); for (const q of this.en) if (!q.dead && Math.hypot(q.x - x, q.y - y) < .55 + EN[q.k].r) { this.hurt(q, s.d, 'h', { a: Math.atan2(y - s.y, x - s.x) }); break; } } s.rk -= dt; if (s.rk <= 0) { s.rk = 2.1; for (const g of [0, 1]) this.later(g * .18, () => this.sh.push({ k: 'rocket', x: s.x, y: s.y, z: s.z - .6, a: Math.atan2(e.y - s.y, e.x - s.x), sp: 9, tg: e.id, tx: e.x, ty: e.y, t: 0, d: s.d * 7, r: 2, pw: 'heli' })); } }
        if (s.x > 24) s.gone = 1;
      } else if (s.k === 'nissan') { // jumps the sandbags and races up the street, against the crowd
        if (s.t < 0) continue; const P = this.P[s.pi]; s.s -= (s.s > P.L ? 13 : 16) * dt; const f = this.road(s.pi, s.s - 1.4), b = this.road(s.pi, s.s + 1.4), c = f.x - b.x, n = f.y - b.y, l = Math.hypot(c, n) || 1; s.x = (f.x + b.x) / 2; s.y = (f.y + b.y) / 2; s.a = Math.atan2(n, c); const u = (s.s - P.L + 2.6) / 5.6; s.up = s.z; s.z = u > 0 && u < 1 ? 1.5 * 4 * u * (1 - u) : 0; if (s.up > 0 && !s.z) this.emit('land', { x: s.x, y: s.y, a: s.a });
        for (const e of this.en) { if (e.dead || s.hit[e.id] || e.s < .5) continue; const E = EN[e.k], dx = e.x - s.x, dy = e.y - s.y, v = (dx * c + dy * n) / l, w = (dy * c - dx * n) / l; if (Math.abs(v) > 2.5 + E.r || Math.abs(w) > 1.35 + E.r) continue; s.hit[e.id] = 1; this.emit('ram', { x: e.x, y: e.y, big: E.big }); if (!E.big) e.stun = Math.max(e.stun, .8); this.hurt(e, s.d + e.mhp * (E.big ? .07 : .3), 'x', { a: s.a + (w < 0 ? -1 : 1) * .5 }); s.n -= E.big ? 8 : 1; if (s.n <= 0) { s.gone = 1; const X = s.x, Y = s.y; this.boom(X, Y, s.d * .8, 3.4, 'big', { z: .5, burn: s.d * .05 }); this.later(.16, () => this.boom(X + .8, Y + .5, s.d * .3, 2.4, 'big')); break; } } // so many bodies wreck it: it blows up in the middle of them
        if (s.s < -6) s.gone = 1;
      } else if (s.k === 'sat') { if (s.t < 0) continue; const u = s.t / s.T; s.x = s.x0 + u * 9; s.y = s.y0 + Math.sin(u * 9) * 1.1; for (const e of this.en) if (!e.dead && Math.hypot(e.x - s.x, e.y - s.y) < 1.5 + EN[e.k].r) this.hurt(e, s.d * dt * 2, 'x', { quiet: 1, a: this.R() * 6 }); for (const c of this.cars) if (Math.hypot(c.x - s.x, c.y - s.y) < 2.4) this.carHit(c, 400 * dt * this.mul); if (u >= 1) s.gone = 1; }
    } this.pw = 0; if (this.sh.some(s => s.gone)) this.sh = this.sh.filter(s => !s.gone);
  }
}
Object.assign(G, { Sim, EN, EK, WP, WK, TR, SU, UP, LOOK, BOSS, back, upCost, upPrice, lvD, lvR, lvK, MAXLV, TOP, DT, rng });
})(globalThis);
