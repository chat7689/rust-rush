// The game screen: input, drawing loop, shop and upgrade panel.
import { W, H, TOWERS, TKEYS, DIFFS, FINAL, YARDS } from './data.js';
import { Game } from './engine.js'; import * as art from './art.js'; import { net } from './net.js';
import { $, esc, store, toast, ask, icon, snd, calm } from './ui.js';
const cv = $('#cv'), c = cv.getContext('2d'); let g = null, bg, pick = null, sel = null, pt = null, speed = 1, auto = false, watch = null, acc = 0, last = 0, fx = [], hurt = 0, scale = 1, dirty = true, ended = false, raf = 0, sent = 0;
export const game = { get g() { return g; }, get watching() { return !!watch; } }; const hooks = { name: null }; export const setHooks = h => Object.assign(hooks, h);
const AIMS = { first: 'First', last: 'Last', strong: 'Strongest', close: 'Closest' };
const back = () => { bg = document.createElement('canvas'); bg.width = W * scale; bg.height = H * scale; const b = bg.getContext('2d'); b.scale(scale, scale); art.ground(b, g.map, g.paths); };
export function fit() {
  if (!g || $('#game').hidden) return; const v = $('#view'), small = innerWidth <= 860, w = v.clientWidth, h = small ? innerHeight * .46 : v.clientHeight, k = Math.max(.2, Math.min(w / W, h / H)), d = Math.min(2, devicePixelRatio || 1);
  cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; scale = k * d; cv.width = W * scale; cv.height = H * scale; back();
}
export function begin(ng, w = null) {
  g = ng; watch = w; pick = sel = pt = null; fx = []; acc = 0; ended = false; sent = 0; auto = !!w; speed = 1; if (w) { g.wave = Math.max(0, w.wave - 1); g.start(); }
  $('#bGo').hidden = !!w; $('#bSurge').hidden = !!w; $('#shop').hidden = !!w; shopUI(); dirty = true; fit(); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop);
}
export const stop = () => { if (raf && g) score(); cancelAnimationFrame(raf); raf = 0; };
const save = () => { if (g && !watch && !g.on && !g.over && !g.map.draft) store.set('rr.save', g.save()); };
function shopUI() {
  $('#shop').innerHTML = TKEYS.map((k, i) => `<button data-k="${k}" aria-pressed="false" title="${esc(TOWERS[k].d)} (key ${i + 1})"><canvas width="112" height="112"></canvas><span>${TOWERS[k].n}</span><b></b></button>`).join('');
  $('#shop').querySelectorAll('button').forEach(b => { const x = b.querySelector('canvas').getContext('2d'); x.scale(2, 2); art.tower(x, b.dataset.k, 28, 32, { ang: -.7 }); });
}
$('#shop').onclick = e => { const b = e.target.closest('button'); if (b) choose(b.dataset.k); };
const choose = k => { snd.wake(); pick = pick === k ? null : k; sel = null; dirty = true; };
const xy = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
cv.onpointermove = e => { if (pick) pt = xy(e); }; cv.onpointerleave = e => { if (e.pointerType === 'mouse') pt = null; };
cv.onpointerdown = e => { snd.wake(); if (e.button) { pick = null; dirty = true; return; } cv.setPointerCapture(e.pointerId); const p = xy(e); if (pick) { pt = p; return; } sel = g.towers.find(t => Math.hypot(t.x - p[0], t.y - p[1]) < 26) || null; dirty = true; };
cv.onpointerup = e => { if (!pick || !pt || e.button) return; const [x, y] = pt; if (x < 0 || y < 0 || x > W || y > H) return; if (g.cash < g.cost(TOWERS[pick].$)) return toast('Not enough cash'); if (!g.canPlace(x, y)) return toast('No room there'); const t = g.add(pick, x, y); if (!e.shiftKey) { pick = null; sel = t; } pt = null; dirty = true; save(); };
cv.oncontextmenu = e => e.preventDefault();
addEventListener('keydown', e => {
  if ($('#game').hidden || $('#dlg').open || e.target.matches('input,select') || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); g.on ? $('#bSpeed').click() : $('#bGo').click(); } else if (k === 'escape') { pick = sel = null; dirty = true; } else if (!watch && +k >= 1 && +k <= TKEYS.length) choose(TKEYS[k - 1]);
  else if (sel && !watch) { if (k === 'q') up(0); if (k === 'e') up(1); if (k === 'x') sell(); } if (k === 's' && !watch) $('#bSurge').click();
});
const up = i => { if (g.upgrade(sel, i)) save(); else if (g.options(sel)[i]) toast('Not enough cash'); dirty = true; }, sell = () => { g.sell(sel); sel = null; dirty = true; save(); };
$('#info').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.u) up(+b.dataset.u); if (b.dataset.sell) sell(); if (b.dataset.aim) { const a = Object.keys(AIMS); sel.aim = a[(a.indexOf(sel.aim) + 1) % a.length]; dirty = true; } if (b.dataset.act) hooks[b.dataset.act]?.(g, watch); };
const press = (b, on) => b.setAttribute('aria-pressed', on);
$('#bGo').onclick = () => { snd.wake(); if (g.start()) dirty = true; }; $('#bSpeed').onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; dirty = true; }; $('#bAuto').onclick = () => { auto = !auto; dirty = true; }; $('#bSurge').onclick = () => { if (g.useSurge()) { toast('Surge! Double speed for 8 seconds'); dirty = true; } };
$('#bMute').onclick = () => { snd.on = !snd.on; store.set('rr.snd', snd.on); snd.wake(); dirty = true; };
$('#bMenu').onclick = async () => { const s = speed; speed = 0; const v = watch ? 'x0' : await ask({ title: 'Paused', body: `<p>${g.map.draft ? 'This is a test run, so nothing is saved.' : 'Your base is saved after every wave and every change between waves.'}</p>`, ok: 'Keep playing', extra: [['Restart yard', null], ['Share this base', null], ['Leave', null]], cancel: null }); speed = s; if (v === 'x0' && watch) hooks.leave(g); else if (v === 'x0') hooks.restart(g); else if (v === 'x1') hooks.share(g); else if (v === 'x2') hooks.leave(g); };
function stats(t) { const s = t.s, a = []; if (s.dmg) a.push(`${s.dmg + t.hubd} damage`); if (s.rate) a.push(`${(g.rate(t)).toFixed(1)} a second`); if (s.slow) a.push(`slows ${Math.round(s.slow * 100)}%`); if (s.pay) a.push(`$${s.pay} a wave`); if (s.ap) a.push('cuts plating'); return a.join(', '); }
function info() {
  if (watch) return `<h3>${esc(watch.title)}</h3><p>Built by <b>${esc(watch.by)}</b>. ${DIFFS[g.dk].n}, wave ${watch.wave}. You are watching a live run of this base.</p><button class="go" data-act="playYard">Play this yard</button><button class="btn" data-act="copyBase">Copy link</button><button class="ghost" data-act="leave">Back</button>`;
  if (sel) { const T = TOWERS[sel.k], o = g.options(sel); return `<h3>${T.n}</h3><p>${stats(sel)}${sel.link ? `. Wired: +${Math.round(sel.link * 100)}% speed` : ''}. ${sel.kills} broken.</p>${o.map((q, i) => { const $c = g.cost(q.u.$); return `<button class="up ${q.f ? q.f + '2' : ''}" data-u="${i}" ${g.cash < $c ? 'disabled' : ''}><span>${q.u.n}<small>${q.u.d}</small></span><b>$${$c}</b></button>`; }).join('') || '<p>Fully built.</p>'}${o.length > 1 ? '<p>Pick one rebuild. The other is locked for this gadget.</p>' : ''}<div class="row">${T.base.rate ? `<button class="ghost sm" data-aim="1">Aim: ${AIMS[sel.aim]}</button>` : ''}<button class="ghost sm" data-sell="1">Sell $${g.value(sel)}</button></div>`; }
  if (pick) return `<h3>${TOWERS[pick].n}</h3><p>${TOWERS[pick].d}</p><p>Tap the yard to place it. Put different gadgets close together and they wire up, firing 8% faster per kind.</p><button class="ghost" data-act="cancelPick">Cancel</button>`;
  return `<p>${g.wave ? 'Tap a gadget in the yard to upgrade or sell it.' : 'Pick a gadget, place it beside the belt, then start the wave.'}</p>`;
}
setHooks({ cancelPick() { pick = null; dirty = true; } });
let ui = '';
function hud() {
  $('#hLives').innerHTML = watch ? '' : icon.heart + g.lives; $('#hCash').innerHTML = watch ? '' : icon.coin + '$' + g.cash; $('#hWave').textContent = `Wave ${g.wave}${g.wave <= FINAL ? ' of ' + FINAL : ', endless'}`;
  $('#bGo').disabled = g.on; $('#bGo').textContent = g.on ? 'Wave running' : `Start wave ${g.wave + 1}`; $('#bSpeed').textContent = `Speed ${speed || 1}x`; $('#bAuto').textContent = `Auto: ${auto ? 'on' : 'off'}`; press($('#bAuto'), auto); $('#bMute').textContent = snd.on ? 'Sound on' : 'Sound off';
  const s = $('#bSurge'); s.style.setProperty('--p', g.surge / 100); s.disabled = g.surge < 100; s.classList.toggle('full', g.surge >= 100);
  for (const b of $('#shop').children) { const $c = g.cost(TOWERS[b.dataset.k].$); b.lastChild.textContent = '$' + $c; b.classList.toggle('poor', g.cash < $c); press(b, pick === b.dataset.k); }
  const h = info(); if (h !== ui || !$('#info').firstChild) { const f = document.activeElement?.dataset?.u; $('#info').innerHTML = ui = h; if (f) $(`#info [data-u="${f}"]`)?.focus(); }
}
const puff = (x, y, n, col, sp = 90) => { if (!calm && fx.length < 400) for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = sp * (.4 + Math.random()); fx.push({ k: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, T: .45, col, r: 1.5 + Math.random() * 3 }); } };
function events() {
  for (const e of g.ev) { const [k, x, y, z, w] = e;
    if (k === 'pop') { puff(x, y, 5, ['#ff7b6b', '#ffd23f', '#c9d4de'][Math.random() * 3 | 0]); snd.play('pop'); } else if (k === 'fire') snd.play(z); else if (k === 'zap') fx.push({ k, pts: x, t: 0, T: .14 });
    else if (k === 'steam' || k === 'pull') fx.push({ k, x, y, r: z, hot: w, t: 0, T: .4 }); else if (k === 'rail') fx.push({ k, x, y, a: z, w, t: 0, T: .18 }); else if (k === 'boom') { fx.push({ k, x, y, r: z, t: 0, T: .3 }); puff(x, y, 7, '#a98bdc', 130); snd.play('boom'); }
    else if (k === 'build' || k === 'up' || k === 'sell') { puff(x, y, 9, '#ffd23f'); snd.play(k === 'sell' ? 'build' : k); } else if (k === 'leak') { hurt = .4; snd.play('leak'); } else if (k === 'surge') snd.play('surge');
    else if (k === 'clear') { snd.play('clear'); if (!watch) toast(`Wave ${g.wave} cleared: +$${x + y}`); save(); if (g.wave === 1 || g.wave % 5 === 0) score(); if (auto) setTimeout(() => { if (auto && g && !g.on && !g.over && !$('#game').hidden && !$('#dlg').open) g.start(); }, 900); }
    else if (k === 'win' && !watch) { snd.play('win'); finish(true); } else if (k === 'lose') { snd.play('lose'); finish(false); } }
  if (g.ev.length) dirty = true; g.ev.length = 0;
}
// Send the score quietly at checkpoints, and at the end. Lost waves don't count.
export async function score() { const w = g.over || g.on ? g.wave - 1 : g.wave; if (watch || g.map.draft || !net.me || w < 1 || !g.towers.length || sent === w) return null; sent = w; try { return await net.run({ p_map: g.map.id, p_diff: g.dk, p_wave: w, p_kills: g.kills, p_towers: g.layout() }); } catch (e) { sent = 0; return { err: e.message }; } }
async function finish(won) {
  if (ended && !won) return; ended = true; const now = g, w = g.over ? g.wave - 1 : g.wave; if (!won) store.set('rr.save', null); const b = store.get('rr.best', {}), id = g.map.id + '/' + g.dk; if (!g.map.draft && w > (b[id] || 0)) { b[id] = w; store.set('rr.best', b); }
  const r = await score(); if (g !== now) return;
  const line = g.map.draft ? 'This was a test run of your map.' : r?.rank ? `You are number ${r.rank} on this yard's ${DIFFS[g.dk].n} board.` : r?.err ? r.err : net.me ? '' : 'Pick a name to put your score on the board.';
  ask({ title: won ? 'The yard is safe' : 'The workshop fell', body: `<p>${won ? `You held all ${FINAL} waves and broke ${g.kills} machines. Endless waves start now.` : `You cleared ${w} wave${w === 1 ? '' : 's'} and broke ${g.kills} machines.`}</p><p>${esc(line)}</p>`, ok: won ? 'Keep going' : 'Try again', act: () => { if (!won) setTimeout(() => hooks.restart(now)); }, extra: g.map.draft ? [['Back to map maker', () => hooks.leave(now)]] : [['Share this base', () => hooks.share(now)], ...(net.me ? [] : [['Pick a name', async () => { if (await hooks.name()) { sent = 0; score(); } }]]), ['Leave', () => hooks.leave(now)]], cancel: null });
}
export function draw(c, g, o = {}) {
  const t = g.t; art.belt(c, g.map, g.paths, o.time ?? t);
  c.lineCap = 'round'; for (const [a, b] of g.links || []) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 14; c.strokeStyle = '#241629'; c.lineWidth = 5; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mx, my, b.x, b.y); c.stroke(); c.strokeStyle = g.surging > 0 ? '#ffd23f' : '#5fdcb4'; c.lineWidth = 2; c.stroke(); const q = (t * .8 + a.id * .3) % 1, u = 1 - q; c.fillStyle = '#fff'; c.beginPath(); c.arc(u * u * a.x + 2 * u * q * mx + q * q * b.x, u * u * a.y + 2 * u * q * my + q * q * b.y, 2.6, 0, 7); c.fill(); }
  art.shop(c, g.paths, o.hurt || 0); for (const s of g.saws) { c.save(); c.translate(s.x, s.y); c.rotate(-t * 14); c.fillStyle = '#241629'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, r = i % 2 ? 9 : 14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = '#e8eef4'; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.fill(); c.fillStyle = '#ff7b6b'; c.fillRect(-2, -7, 4, 14); c.restore(); }
  for (const e of [...g.mobs].sort((a, b) => a.y - b.y)) if (e.d > 4 || e.x > 0) art.mob(c, e, t, g.hidden(e));
  for (const w of [...g.towers].sort((a, b) => a.y - b.y)) art.tower(c, w.k, w.x, w.y, { ...w, t });
  c.lineCap = 'round'; for (const b of g.shots) { c.strokeStyle = '#241629'; c.lineWidth = 6; const u = Math.cos(b.a) * 7, v = Math.sin(b.a) * 7; c.beginPath(); c.moveTo(b.x - u, b.y - v); c.lineTo(b.x + u, b.y + v); c.stroke(); c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.stroke(); }
  for (const h of g.shells) { const k = h.t / h.T, x = h.x0 + (h.x - h.x0) * k, y = h.y0 + (h.y - h.y0) * k; c.fillStyle = 'rgba(30,10,36,.3)'; c.beginPath(); c.ellipse(x, y, 8, 4, 0, 0, 7); c.fill(); const Y = y - Math.sin(k * Math.PI) * 90; c.save(); c.translate(x, Y); c.rotate(k * 9); c.fillStyle = '#a98bdc'; c.strokeStyle = '#241629'; c.lineWidth = 2.5; art.rr(c, -8, -8, 16, 16, 3); c.fill(); c.stroke(); c.restore(); }
}
function effects(dt) {
  for (const f of fx) { f.t += dt; const k = Math.min(1, f.t / f.T); c.globalAlpha = 1 - k;
    if (f.k === 'bit') { f.vy += 260 * dt; f.x += f.vx * dt; f.y += f.vy * dt; c.fillStyle = f.col; c.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
    if (f.k === 'zap') { c.lineJoin = 'round'; for (const [w, col] of [[7, '#2c7fb8'], [3, '#f0fdff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); f.pts.forEach(([x, y], i) => { if (!i) return c.moveTo(x, y); const [a, b] = f.pts[i - 1]; for (const q of [.33, .66]) c.lineTo(a + (x - a) * q + (Math.sin(q * 99 + i * 7 + f.pts[0][0]) * 9), b + (y - b) * q + Math.cos(q * 77 + i * 5) * 9); c.lineTo(x, y); }); c.stroke(); } }
    if (f.k === 'steam') { c.globalAlpha *= .6; c.fillStyle = f.hot ? '#ffb37a' : '#fff'; for (let i = 0; i < 10; i++) { const a = i * .628, R = f.r * (.3 + k * .6); c.beginPath(); c.arc(f.x + Math.cos(a) * R, f.y + Math.sin(a) * R, 6 + k * 13, 0, 7); c.fill(); } }
    if (f.k === 'pull' || f.k === 'boom') { c.strokeStyle = f.k === 'pull' ? '#ff8fbf' : '#ffd23f'; c.lineWidth = f.k === 'pull' ? 4 : 9 * (1 - k) + 1; c.beginPath(); c.arc(f.x, f.y, Math.max(1, f.r * (f.k === 'pull' ? 1 - k : .3 + k * .7)), 0, 7); c.stroke(); }
    if (f.k === 'rail') for (const [w, col] of [[f.w * 1.6 + 4, '#ff8f3f'], [f.w * .7, '#fff']]) { c.strokeStyle = col; c.lineWidth = w * (1 - k * .7); c.beginPath(); c.moveTo(f.x + Math.cos(f.a) * 26, f.y + Math.sin(f.a) * 26); c.lineTo(f.x + Math.cos(f.a) * 1300, f.y + Math.sin(f.a) * 1300); c.stroke(); } }
  c.globalAlpha = 1; fx = fx.filter(f => f.t < f.T);
}
const ring = (x, y, r, ok) => { r = Math.min(r, 1400); c.fillStyle = ok ? 'rgba(255,255,255,.18)' : 'rgba(255,70,60,.28)'; c.strokeStyle = ok ? '#fff3e2' : '#ff5a4d'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); };
function loop(now) {
  raf = requestAnimationFrame(loop); const real = Math.min(.1, (now - last) / 1000); last = now; const paused = $('#dlg').open; if (!paused) { acc += real * speed; let n = 0; while (acc >= 1 / 60 && n++ < 14) { g.step(1 / 60); acc -= 1 / 60; } if (n >= 14) acc = 0; }
  events(); hurt = Math.max(0, hurt - real); if (sel && !g.towers.includes(sel)) sel = null;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(scale, 0, 0, scale, 0, 0); if (sel) ring(sel.x, sel.y, sel.s.range, true); draw(c, g, { hurt }); effects(paused ? 0 : real);
  if (pick && pt) { const ok = g.canPlace(...pt) && g.cash >= g.cost(TOWERS[pick].$); ring(pt[0], pt[1], TOWERS[pick].base.range, ok); c.globalAlpha = .85; art.tower(c, pick, ...pt); c.globalAlpha = 1; }
  if (hurt > 0 && !calm) { c.fillStyle = `rgba(255,60,50,${hurt * .5})`; c.fillRect(0, 0, W, H); } if (dirty || g.on && (now / 200 | 0) !== ((now - real * 1000) / 200 | 0)) { hud(); dirty = false; }
}
export const yardName = k => YARDS.find(y => y.id === k)?.name;
