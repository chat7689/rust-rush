// The simulation. No drawing, no DOM: the same code runs live games, replays of shared bases, and tests.
import { W, H, BELT, BASE_R, LINK, DIFFS, FINAL, START_CASH, MOBS, TOWERS, bite, wave, hpMul } from './data.js';

const hyp = Math.hypot;
export function buildPath(pts) {
  const out = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.max(2, Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / 4));
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  // resample to even 3px steps so distance along the belt is a simple index
  const ev = [out[0]]; let carry = 0;
  for (let i = 1; i < out.length; i++) {
    let [x0, y0] = out[i - 1]; const [x1, y1] = out[i], L = hyp(x1 - x0, y1 - y0); let at = 3 - carry;
    while (at <= L) { ev.push([x0 + (x1 - x0) * at / L, y0 + (y1 - y0) * at / L]); at += 3; }
    carry = L - (at - 3);
  }
  ev.len = (ev.length - 1) * 3;
  return ev;
}
export function at(path, d) {
  const f = Math.max(0, Math.min(path.length - 1.001, d / 3)), i = f | 0, a = path[i], b = path[i + 1] || a, t = f - i;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])];
}
export const PROP_R = { gear: 26, tyre: 24, crate: 27, pipe: 30 };

export class Game {
  constructor(map, diff = 'steady', o = {}) {
    this.map = map; this.dk = diff; this.D = DIFFS[diff];
    this.paths = map.paths.map(buildPath);
    this.cash = o.cash ?? START_CASH; this.lives = this.D.lives; this.wave = 0; this.on = false; this.t = 0;
    this.towers = []; this.mobs = []; this.shots = []; this.saws = []; this.shells = []; this.q = []; this.ev = [];
    this.kills = 0; this.surge = 0; this.surging = 0; this.over = false; this.won = false; this.id = 1; this.free = !!o.free;
  }
  cost(n) { return Math.round(n * this.D.cost / 5) * 5; }
  offBelt(x, y, pad) { for (const p of this.paths) for (let i = 0; i < p.length; i += 3) if (hyp(p[i][0] - x, p[i][1] - y) < pad) return false; return true; }
  canPlace(x, y) {
    if (x < BASE_R + 4 || y < BASE_R + 4 || x > W - BASE_R - 4 || y > H - BASE_R - 4) return false;
    for (const t of this.towers) if (hyp(t.x - x, t.y - y) < BASE_R * 2 + 1) return false;
    for (const [k, a, b] of this.map.props || []) if (hyp(a - x, b - y) < PROP_R[k] + BASE_R - 4) return false;
    for (const p of this.paths) { const e = p[p.length - 1]; if (Math.abs(e[0] - x) < 62 && y > e[1] - 84 && y < e[1] + 50) return false; }
    return this.offBelt(x, y, BELT + BASE_R - 1);
  }
  add(k, x, y, o = {}) {
    const c = this.cost(TOWERS[k].$);
    if (!this.free && (this.cash < c || !this.canPlace(x, y))) return null;
    if (!this.free) this.cash -= c;
    const t = { id: this.id++, k, x, y, lv: 0, fork: '', aim: 'first', cd: 0, ang: -Math.PI / 2, spent: c, kills: 0, kick: 0 };
    this.towers.push(t);
    if (o.lv) { t.lv = o.lv; t.fork = o.fork || ''; }
    if (o.aim) t.aim = o.aim;
    this.wire(); this.ev.push(['build', x, y]); return t;
  }
  options(t) {
    const T = TOWERS[t.k];
    if (t.lv < 2) return [{ u: T.core[t.lv], f: '' }];
    if (t.lv === 2) return [{ u: T.a[0], f: 'a' }, { u: T.b[0], f: 'b' }];
    return t.lv === 3 ? [{ u: T[t.fork][1], f: t.fork }] : [];
  }
  upgrade(t, i = 0) {
    const o = this.options(t)[i]; if (!o) return false;
    const c = this.cost(o.u.$); if (!this.free && this.cash < c) return false;
    if (!this.free) this.cash -= c;
    t.spent += c; t.lv++; if (o.f) t.fork = o.f; this.wire(); this.ev.push(['up', t.x, t.y]); return true;
  }
  value(t) { return Math.floor(t.spent * .75); }
  sell(t) { this.cash += this.value(t); this.towers.splice(this.towers.indexOf(t), 1); this.wire(); this.ev.push(['sell', t.x, t.y]); }
  wire() {
    this.links = [];
    for (const t of this.towers) {
      const T = TOWERS[t.k], s = { ...T.base };
      for (let i = 0; i < Math.min(2, t.lv); i++) T.core[i].f(s);
      for (let i = 2; i < t.lv; i++) T[t.fork][i - 2].f(s);
      t.s = s;
    }
    for (const t of this.towers) {
      const seen = {}; t.link = 0; t.hub = 0; t.hubd = 0;
      for (const o of this.towers) {
        if (o === t) continue; const d = hyp(o.x - t.x, o.y - t.y);
        if (d <= LINK && o.k !== t.k) { if (!seen[o.k]) { seen[o.k] = 1; t.link += o.k === 'dynamo' ? .16 : .08; } if (o.id > t.id) this.links.push([t, o]); }
        if (o.s.hub && d <= o.s.range) { t.hub = Math.max(t.hub, o.s.hub); t.hubd = Math.max(t.hubd, o.s.hubd || 0); }
      }
      t.link = Math.min(.4, t.link);
    }
  }
  rate(t) { return (t.s.rate || 0) * (1 + t.link + t.hub) * (this.surging > 0 ? 2 : 1); }
  start() {
    if (this.on || this.over) return false;
    this.wave++; this.on = true; this.wt = 0; this.q = [];
    wave(this.wave).forEach(([k, n, gap, d]) => { for (let i = 0; i < n; i++) this.q.push([d + i * gap, k, i % this.paths.length]); });
    this.q.sort((a, b) => a[0] - b[0]); this.ev.push(['wave']); return true;
  }
  spawn(k, p, d = 0) {
    const M = MOBS[k], hp = M.hp * this.D.hp * hpMul(this.wave), e = { id: this.id++, k, M, p, d, hp, max: hp, stun: 0, burn: 0, bt: 0, slow: 0, vuln: 0, strip: false, ph: this.id % 7 * .5, hit: 0, x: 0, y: 0, a: 0 };
    [e.x, e.y, e.a] = at(this.paths[p], d); this.mobs.push(e); return e;
  }
  hidden(e) { return !!e.M.blink && (this.t + e.ph) % 3 < 1.25; }
  hurt(e, d, ap, t) {
    if (e.dead) return;
    d += t ? t.hubd : 0;
    e.hp -= Math.max(.25, d - (ap || e.strip ? 0 : e.M.armor || 0)) + e.vuln; e.hit = .1;
    if (e.hp <= 0) {
      e.dead = true; this.kills++; this.cash += this.pay(e.M.c); if (t) t.kills++;
      if (!this.surging) this.surge = Math.min(100, this.surge + (e.M.boss ? 14 : .38));
      this.ev.push(['pop', e.x, e.y, e.k]);
      e.M.kids.forEach((k, i) => { const c = this.spawn(k, e.p, Math.max(0, e.d + (i - (e.M.kids.length - 1) / 2) * 15)); c.burn = 0; });
    }
  }
  pay(c) { return this.wave > 20 ? Math.max(1, Math.round(c * .5)) : c; }
  pickTarget(t) {
    let best = null, bv = -1e9; const r = t.s.range, sees = TOWERS[t.k].sees;
    for (const e of this.mobs) {
      if (e.dead || e.d < 12) continue; const D = hyp(e.x - t.x, e.y - t.y); if (D > r + e.M.r * .5 || !sees && this.hidden(e)) continue;
      const left = e.d - this.paths[e.p].len, v = t.aim === 'first' ? left : t.aim === 'last' ? -e.d : t.aim === 'strong' ? e.hp * 1000 + left * .01 : -D;
      if (v > bv) { bv = v; best = e; }
    }
    return best;
  }
  useSurge() { if (this.surge < 100) return false; this.surge = 0; this.surging = 8; this.ev.push(['surge']); return true; }
  step(dt) {
    if (this.over) return; this.t += dt; this.surging = Math.max(0, this.surging - dt);
    if (this.on) { this.wt += dt; while (this.q.length && this.q[0][0] <= this.wt) { const [, k, p] = this.q.shift(); this.spawn(k, p); } }
    for (const e of this.mobs) { e.slow = 0; e.vuln = 0; e.strip = false; e.hit -= dt; }
    for (const t of this.towers) if (t.k === 'magnet') for (const e of this.mobs) if (hyp(e.x - t.x, e.y - t.y) < t.s.range + e.M.r * .5) {
      e.slow = Math.max(e.slow, t.s.slow * (e.M.boss ? .5 : 1)); e.vuln = Math.max(e.vuln, t.s.vuln || 0); if (t.s.strip) e.strip = true;
    }
    for (const e of this.mobs) {
      if (e.dead) continue;
      if (e.M.heal) for (const o of this.mobs) if (o !== e && !o.dead && !o.M.boss && hyp(o.x - e.x, o.y - e.y) < 80) o.hp = Math.min(o.max, o.hp + e.M.heal * dt);
      if (e.bt > 0) { e.bt -= dt; this.hurt(e, 0, true); if (!e.dead) { e.hp -= Math.max(0, e.burn * dt - .25 - e.vuln); if (e.hp <= 0) this.hurt(e, 1, true); } if (e.dead) continue; }
      if (e.stun > 0) e.stun -= dt; else e.d += e.M.sp * (1 - e.slow) * dt;
      const p = this.paths[e.p]; [e.x, e.y, e.a] = at(p, e.d);
      if (e.d >= p.len) { e.dead = true; if (!this.free) this.lives -= bite(e.k); this.ev.push(['leak', e.x, e.y]); if (this.lives <= 0) { this.lives = 0; this.over = true; this.ev.push(['lose']); } }
    }
    for (const t of this.towers) this.fire(t, dt);
    this.fly(dt);
    if (this.mobs.some(e => e.dead)) this.mobs = this.mobs.filter(e => !e.dead);
    if (this.on && !this.q.length && !this.mobs.length && !this.over) this.endWave();
  }
  endWave() {
    this.on = false; this.saws = []; let c = 90 + this.wave * 10, dy = 0; for (const t of this.towers) if (t.s.pay) dy += t.s.pay;
    this.cash += c + dy; this.ev.push(['clear', c, dy]);
    if (this.wave === FINAL && !this.won) { this.won = true; this.ev.push(['win']); }
  }
  fire(t, dt) {
    const s = t.s; t.kick = Math.max(0, t.kick - dt * 6); if (!s.rate) return;
    t.cd -= dt * this.rate(t); if (t.cd > 0) return;
    const e = this.pickTarget(t); if (!e) { t.cd = 0; return; }
    t.cd = 1; t.kick = 1; t.ang = Math.atan2(e.y - t.y, e.x - t.x); this.ev.push(['fire', t.x, t.y, t.k]);
    if (t.k === 'bolt') for (let i = 0; i < s.shots; i++) {
      const lead = Math.min(.5, hyp(e.x - t.x, e.y - t.y) / s.speed), [lx, ly] = e.stun > 0 ? [e.x, e.y] : at(this.paths[e.p], e.d + e.M.sp * (1 - e.slow) * lead), a = Math.atan2(ly - t.y, lx - t.x) + (i - (s.shots - 1) / 2) * .09;
      this.shots.push({ x: t.x + Math.cos(a) * 16, y: t.y + Math.sin(a) * 16, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, a, n: s.pierce, life: (s.range + 40) / s.speed, t, seen: new Set() });
    } else if (t.k === 'arc') {
      const pts = [[t.x, t.y - 16]], used = new Set(); let c = e;
      for (let i = 0; i < s.chain && c; i++) {
        used.add(c); pts.push([c.x, c.y]); const [cx, cy] = [c.x, c.y]; this.hurt(c, s.dmg, false, t); if (s.stun) c.stun = Math.max(c.stun, s.stun * (c.M.boss ? .25 : 1));
        let n = null, nd = 95; for (const o of this.mobs) if (!o.dead && !used.has(o) && o.d > 12) { const d = hyp(o.x - cx, o.y - cy); if (d < nd) { nd = d; n = o; } } c = n;
      }
      this.ev.push(['zap', pts]);
    } else if (t.k === 'boiler') {
      for (const o of this.mobs.slice()) if (!o.dead && hyp(o.x - t.x, o.y - t.y) < s.range + o.M.r * .5) { this.hurt(o, s.dmg, true, t); if (s.burn) { o.burn = Math.max(o.burn, s.burn); o.bt = 3; } }
      this.ev.push(['steam', t.x, t.y, s.range, !!s.burn]);
    } else if (t.k === 'magnet') {
      for (const o of this.mobs) if (hyp(o.x - t.x, o.y - t.y) < s.range) o.d = Math.max(0, o.d - s.pull * (o.M.boss ? .22 : 1));
      this.ev.push(['pull', t.x, t.y, s.range]);
    } else if (t.k === 'saw') {
      for (let i = 0; i < s.shots; i++) this.saws.push({ p: e.p, d: Math.min(this.paths[e.p].len - 20, e.d + 34 + i * 26), n: s.hits, life: 4, t, x: t.x, y: t.y, fly: .22, fx: t.x, fy: t.y, seen: new Map() });
    } else if (t.k === 'mortar') {
      for (let i = 0; i < s.shots; i++) {
        const T = .7, [x, y] = at(this.paths[e.p], e.d + (e.stun > 0 ? 0 : e.M.sp * (1 - e.slow) * T) + (i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 34 : 0)); this.shells.push({ x0: t.x, y0: t.y, x, y, t: 0, T, tw: t });
      }
    } else if (t.k === 'lance') {
      const c = Math.cos(t.ang), n = Math.sin(t.ang);
      for (const o of this.mobs.slice()) { if (o.dead || this.hidden(o) && o !== e) continue; const dx = o.x - t.x, dy = o.y - t.y; if (dx * c + dy * n > 0 && Math.abs(dy * c - dx * n) < s.width + o.M.r) this.hurt(o, s.dmg, true, t); }
      this.ev.push(['rail', t.x, t.y, t.ang, s.width]);
    }
  }
  fly(dt) {
    for (const b of this.shots) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of this.mobs) if (!e.dead && b.n > 0 && !b.seen.has(e.id) && hyp(e.x - b.x, e.y - b.y) < e.M.r + 6 && !this.hidden(e)) { b.seen.add(e.id); b.n--; this.hurt(e, b.t.s.dmg, b.t.s.ap, b.t); }
    }
    this.shots = this.shots.filter(b => b.life > 0 && b.n > 0);
    for (const s of this.saws) {
      s.life -= dt; const p = this.paths[s.p];
      if (s.fly > 0) { s.fly -= dt; const [x, y] = at(p, s.d), k = 1 - Math.max(0, s.fly) / .22; s.x = s.fx + (x - s.fx) * k; s.y = s.fy + (y - s.fy) * k; continue; }
      s.d -= 95 * dt; if (s.d < 0) s.life = 0; [s.x, s.y] = at(p, s.d);
      for (const e of this.mobs) if (!e.dead && s.n > 0 && hyp(e.x - s.x, e.y - s.y) < e.M.r + 11 && !(s.seen.get(e.id) > this.t)) { s.seen.set(e.id, this.t + .3); s.n--; this.hurt(e, s.t.s.dmg, s.t.s.ap, s.t); }
    }
    this.saws = this.saws.filter(s => s.life > 0 && s.n > 0);
    for (const h of this.shells) {
      h.t += dt; if (h.t < h.T) continue; const s = h.tw.s; this.ev.push(['boom', h.x, h.y, s.splash]);
      for (const e of this.mobs.slice()) if (!e.dead && hyp(e.x - h.x, e.y - h.y) < s.splash + e.M.r * .5) this.hurt(e, s.dmg * (e.M.boss && s.bossx || 1), false, h.tw);
    }
    this.shells = this.shells.filter(h => h.t < h.T);
  }
  layout() { return this.towers.map(t => [t.k, Math.round(t.x), Math.round(t.y), t.lv, t.fork, t.aim]); }
  save() { return { map: this.map, dk: this.dk, cash: this.cash, lives: this.lives, wave: this.wave, kills: this.kills, surge: this.surge, won: this.won, tw: this.towers.map(t => [t.k, t.x, t.y, t.lv, t.fork, t.aim, t.spent, t.kills]) }; }
  static load(s) {
    const g = new Game(s.map, s.dk), T = s.tw; g.free = true;
    for (const [k, x, y, lv, fork, aim, spent, kills] of T) { const t = g.add(k, x, y, { lv, fork, aim }); t.spent = spent; t.kills = kills; }
    g.free = false; g.ev = []; return Object.assign(g, { cash: s.cash, lives: s.lives, wave: s.wave, kills: s.kills, surge: s.surge, won: s.won });
  }
}
