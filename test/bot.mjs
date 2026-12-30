import { Game, at } from '../site/js/engine.js'; import { YARDS, TOWERS } from '../site/js/data.js';
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export function spots(g, r) { const out = []; for (let x = 30; x < 970; x += 22) for (let y = 30; y < 610; y += 22) if (g.canPlace(x, y)) { let n = 0; for (const p of g.paths) for (let d = 0; d < p.len; d += 12) { const [a, b] = at(p, d); if (Math.hypot(a - x, b - y) < r) n++; } out.push([n + rnd() * 2, x, y]); } return out.sort((a, b) => b[0] - a[0]); }
function play(y, dk, order, max = 45, forks = {}) {
  const g = new Game(y, dk), log = [];
  let i = 0;
  const shop = () => { for (let n = 0; n < 60; n++) {
    const want = order[i % order.length], isNew = i < order.length;
    if (isNew) { const [k, lv] = want.split(':'); let c = g.cost(TOWERS[k].$); if (g.cash < c) return; const s = spots(g, Math.min(TOWERS[k].base.range, 180))[0]; if (!s) { i++; continue; } g.add(k, s[1], s[2]); i++; }
    else { const c = g.towers.filter(t => g.options(t).length && t.k !== 'magnet').sort((a, b) => a.lv - b.lv || a.id - b.id)[0]; if (!c) { i = 0; continue; } const f = forks[c.k] ?? (c.id % 2); if (!g.upgrade(c, c.lv === 2 ? f : 0)) return; } } };
  while (!g.over && g.wave < max) { shop(); g.start(); let s = 0; while (g.on && !g.over && s++ < 60 * 400) { g.step(1 / 60); if (g.surge >= 100) g.useSurge(); g.ev.length = 0; if (s % 120 === 0) shop(); } if (s >= 24000) { log.push('STALL'); break; } if ([5, 10, 15, 20, 25, 30, 35, 40].includes(g.wave)) log.push(`w${g.wave}:${g.lives}L $${g.cash} t${g.towers.length}`); }
  return `${y.id}/${dk} died/ended ${g.wave} | ` + log.join(' ');
}
const mix = ['bolt', 'bolt', 'boiler', 'arc', 'bolt', 'dynamo', 'mortar', 'saw', 'arc', 'magnet', 'lance', 'mortar', 'boiler'];
for (const y of YARDS) for (const d of ['calm', 'steady', 'frantic']) console.log(play(y, d, mix));
for (const k of ['bolt', 'arc', 'boiler', 'saw', 'mortar', 'lance']) console.log(k, 'only', play(YARDS[0], 'steady', ['bolt', 'bolt', ...Array(9).fill(k)]));
