// 55 levels: eleven neighbourhoods, five levels in each. The neighbourhood's giant comes once, at the very end of its fifth level. Wave contents come from a seeded generator; toughness from the table measured by tools/bot.js.
(function (G) {
const CH = ['dezhban', 'soroush', 'rahman', 'ghassab', 'sagayi', 'sagayi2', 'javad', 'gondele', 'mahmood', 'haji', 'atashin']; // whose giant it is
const NAMES = ['لویزون', 'گارد', 'کوچه خلیل احمدی', 'شهرک شهید فلاحی', 'گل‌آباد', 'مبارک آباد', 'سه‌راه لویزون', 'کوچه سخن', 'پارک جنگلی شیان', 'مسجد جامع لویزون', 'امامزاده پنج تن'];
const DAY = [[14, 0], [17.2, 0], [20.5, 0], [8, 'fog'], [12, 0], [18.4, 'rain'], [23, 0], [6.2, 0], [16.5, 'dust'], [1, 'storm']]; // hour at the start, weather
const SALT = { 19: 2 }; // another cast for a level where one gun was enough
const LAST = 55, ZO = new Set(['walk1', 'walk2', 'walk3', 'runner', 'riot', 'bomber', 'wreck', 'sprint', 'fury']);
function makeLevel(L) {
  const D = L * 2, r = G.rng(L * 104729 + 17 + (SALT[L] || 0)), w = (L - 1) / 5 | 0, n = (L - 1) % 5, E = G.EN, total = 2 * (100 + D), share = [.13, .17, .2, .22, .28], home = k => w || !['alien', 'tent', 'bomber', 'riot', 'worm', 'centi', 'cat'].includes(k), fresh = G.EK.filter(k => E[k].from === L && home(k)), pool = G.EK.filter(k => E[k].w && E[k].from <= L && home(k));
  const want = Math.min(pool.length, D < 4 ? pool.length : 6 + (D > 12) + (D > 25) + (D > 40)), use = [...fresh.filter(k => E[k].w)]; let rest = pool.filter(k => !use.includes(k)); while (use.length < want) { const k = rest.splice(r() * rest.length | 0, 1)[0]; use.push(k); }
  // always somebody on foot, somebody running, something crawling and, from the third level on, those who go for the guns
  const must = (f, pick) => { if (!use.some(f)) { const i = use.findIndex((k, j) => j >= fresh.length && !k.startsWith('walk') && k !== 'wreck' && k !== 'runner' && !E[k].fast); use[i < 0 ? use.length : i] = pick; } }; must(k => k.startsWith('walk'), 'walk1'); if (L > 1) must(k => k === 'runner', 'runner'); if (L > 2) must(k => k === 'wreck', 'wreck'); if (L > 2) must(k => k === 'sprint' || k === 'fury', L > 6 && r() < .5 ? 'fury' : 'sprint'); if (!use.some(k => E[k].small || k === 'dog' || k === 'spider')) use.push(L > 1 ? ['tara', 'rat', 'dog'][r() * 3 | 0] : 'rat');
  // the dead are the crowd (about three quarters of it), the creatures come in between them: at least five kinds of zombies as soon as there are that many, at most four kinds of creatures
  const Z = k => ZO.has(k); { const more = pool.filter(k => Z(k) && !use.includes(k)); while (more.length && use.filter(Z).length < 5) use.push(more.splice(r() * more.length | 0, 1)[0]); for (let i = use.length; --i >= 0 && use.filter(k => !Z(k)).length > 4;) if (!Z(use[i]) && !fresh.includes(use[i]) && (use[i] !== 'bath' || use.filter(k => !Z(k)).length < 2)) use.splice(i, 1); }
  const W = Object.fromEntries(use.map(k => [k, E[k].w * (.5 + r()) * (fresh.includes(k) ? 1.6 : 1) * (k.startsWith('walk') ? 1.35 : k === 'wreck' ? .6 : 1)])), waves = [], base = k => k === 'wreck' || E[k].fast ? .35 : k === 'bomber' || k === 'riot' ? .7 : 1; for (const k of use) if (Z(k)) W[k] = base(k) * (.75 + r() * .6) * (fresh.includes(k) ? 1.4 : 1);
  for (let i = 0; i < 5; i++) {
    const cnt = Math.round(total * share[i]), list = [], ks = use.filter((k, j) => !(E[k].fast && i < 1) && (i > 0 || k.startsWith('walk') || j < 3 || (L === 1 && k === 'rat'))), T = 8 + cnt * .16; let left = cnt, t = .5; const chief = n === 4 && i === 4; if (chief) left--;
    const zs = ks.filter(Z), cs = ks.filter(k => !Z(k)), max = Math.round(cnt * (.235 + r() * .035)); let crit = 0;
    while (left > 0) { const beast = cs.length && crit < max && r() * left < (max - crit) * .8, ps = beast ? cs : zs; let s = ps.reduce((a, k) => a + W[k], 0) * r(), k = ps[0]; for (const q of ps) if ((s -= W[q]) <= 0) { k = q; break; } const m = Math.min(left, beast ? max - crit : 99, E[k].pack ? E[k].pack + (r() * 3 | 0) : 1 + (r() * 3 | 0)), p = r() * 2 | 0; if (beast) crit += m; for (let j = 0; j < m; j++) list.push({ k, t: t + r() * .9, p, lat: (r() - .5) * 2.5 }); left -= m; t += (T / cnt) * m * (.35 + 1.3 * r()); }
    if (chief) list.push({ k: 'boss', t: Math.max(...list.map(s => s.t)) + 5, p: 0, lat: 0, hk: Math.min(1.5, .16 + D * .045), ch: 1, nm: CH[w] }); // after the whole crowd
    { let q = [2, 4, 5, 7, 9][i]; for (const s of list) if (s.k === 'wreck' && --q < 0) s.k = i % 2 ? 'walk2' : 'walk1'; } // only so many go for the guns: a lone first gun must have a chance
    list.sort((a, b) => a.t - b.t); waves.push({ list, n: list.length });
  }
  const d = DAY[(n * 3 + w * 2 + (w > 4 ? 1 : 0)) % 10]; let wx = d[1]; if (w === 8) wx = [0, 'fog', 0, 'snow', 'rain'][n]; // the wood: clear, misty, clear, under snow, in the rain
  return { L, name: NAMES[w], w, n: n + 1, waves, cash: 290 + Math.min(D, 40) * 6, pay: 1.05 + D * .012, hour: d[0], wx, use, mul: (G.BAL && G.BAL[L - 1]) || 1 + D * .1 };
}
Object.assign(G, { makeLevel, NAMES, LAST });
})(globalThis);
