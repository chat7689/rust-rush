// Map maker: draw belts, drop scrap, test it, publish it.
import { W, H, BELT, THEMES } from './data.js'; import { buildPath, PROP_R, Game } from './engine.js'; import * as art from './art.js'; import { $, esc, store, segs } from './ui.js';
const cv = $('#mCv'), c = cv.getContext('2d'), blank = () => ({ name: '', theme: 'moss', paths: [[[-30, 200], [260, 200], [420, 420], [680, 420], [860, 240]]], props: [] });
let m = store.get('rr.draft', null) || blank(), tool = 'belt0', drag = null, undo = [], scale = 1, hooks = {}, report = null;
const TOOLS = { belt0: 'Belt', belt1: 'Second belt', gear: 'Gear', tyre: 'Tyre', crate: 'Crate', pipe: 'Pipes', erase: 'Erase' };
const HINT = { belt0: 'Tap empty ground to extend the belt. Drag a dot to move it.', belt1: 'Tap to draw a second belt. Leave it empty for a one-belt yard.', erase: 'Tap a belt dot or a piece of scrap to remove it.' };
const keep = () => { undo.push(JSON.stringify(m)); if (undo.length > 60) undo.shift(); }, belts = () => m.paths.filter(p => p.length > 1);
export function check() {
  const P = belts(), bad = s => ({ ok: false, s }); if (!P.length || P.some(p => p.length < 3)) return bad('Each belt needs at least three dots.');
  const B = P.map(buildPath); for (const b of B) { const [x, y] = b[b.length - 1]; if (b.len < 700) return bad('Belts need to be longer, so there is time to build.'); if (x < 60 || x > W - 60 || y < 80 || y > H - 50) return bad('Move the workshop further in from the edge.'); }
  for (const [k, x, y] of m.props) for (const b of B) if (b.some(q => Math.hypot(q[0] - x, q[1] - y) < PROP_R[k] + BELT - 4)) return bad('Some scrap is sitting on the belt. Move or erase it.');
  const g = new Game({ ...m, paths: P }); let n = 0; for (let x = 30; x < W; x += 44) for (let y = 30; y < H; y += 44) if (g.canPlace(x, y)) n++; if (n < 40) return bad('There is not enough open ground for gadgets.');
  return { ok: true, s: `Ready. ${P.length > 1 ? 'Two belts' : 'One belt'}, about ${Math.round(Math.min(...B.map(b => b.len)) / 62)} seconds for a Pip to cross.` };
}
// The first dot always starts just outside the nearest edge, so machines roll in from off screen.
const snap = p => { if (!p.length) return; const [x, y] = p[0], d = [[x, [-30, y]], [W - x, [W + 30, y]], [y, [x, -30]], [H - y, [x, H + 30]]].sort((a, b) => a[0] - b[0])[0][1]; p[0] = d; };
export const clean = () => ({ theme: m.theme, paths: belts().map(p => p.map(q => q.map(Math.round))), props: m.props.map(([k, x, y]) => [k, Math.round(x), Math.round(y)]) });
const bi = () => tool === 'belt1' ? 1 : 0;
function near(x, y) { for (const [b, p] of m.paths.entries()) for (const [i, q] of p.entries()) if (Math.hypot(Math.max(12, Math.min(W - 12, q[0])) - x, Math.max(12, Math.min(H - 12, q[1])) - y) < 24) return ['p', b, i]; const j = m.props.findIndex(q => Math.hypot(q[1] - x, q[2] - y) < 28); return j < 0 ? null : ['s', j]; }
const xy = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(W, (e.clientX - r.left) / r.width * W)), Math.max(0, Math.min(H, (e.clientY - r.top) / r.height * H))]; };
cv.onpointerdown = e => {
  const [x, y] = xy(e), h = near(x, y); cv.setPointerCapture(e.pointerId); if (tool === 'erase') { if (h) { keep(); h[0] === 's' ? m.props.splice(h[1], 1) : m.paths[h[1]].splice(h[2], 1); m.paths.forEach(snap); } return paint(); }
  if (h) { keep(); drag = h; return; } keep(); if (tool.startsWith('belt')) { const b = bi(); while (m.paths.length <= b) m.paths.push([]); const p = m.paths[b]; if (p.length < 24) { p.push([x, y]); if (p.length === 1) snap(p); drag = ['p', b, p.length - 1]; } } else if (m.props.length < 16) { m.props.push([tool, x, y]); drag = ['s', m.props.length - 1]; } paint();
};
cv.onpointermove = e => { if (!drag) return; const [x, y] = xy(e); if (drag[0] === 's') { m.props[drag[1]][1] = x; m.props[drag[1]][2] = y; } else { m.paths[drag[1]][drag[2]] = [x, y]; if (!drag[2]) snap(m.paths[drag[1]]); } paint(true); };
cv.onpointerup = cv.onpointercancel = () => { drag = null; paint(); };
export function paint(quick) {
  if ($('#maker').hidden) return; const P = belts().map(buildPath), map = { ...m }; c.setTransform(scale, 0, 0, scale, 0, 0); art.ground(c, map, P); art.belt(c, map, P, 0); if (P.length) art.shop(c, P, 0);
  m.paths.forEach((p, b) => p.forEach((q, i) => { const x = Math.max(12, Math.min(W - 12, q[0])), y = Math.max(12, Math.min(H - 12, q[1])); c.beginPath(); c.arc(x, y, i ? 9 : 12, 0, 7); c.fillStyle = b ? '#ff8fbf' : '#ffd23f'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#241629'; c.stroke(); }));
  if (quick) return; store.set('rr.draft', m); report = check(); const k = $('#mCheck'); k.textContent = report.s; k.className = report.ok ? 'good' : 'bad'; $('#mTest').disabled = $('#mPub').disabled = !report.ok; $('#mHint').textContent = HINT[tool] || `Tap to drop scrap. Gadgets can't be built on it. ${16 - m.props.length} left.`; $('#mTools [data-undo]').disabled = !undo.length;
}
export function fit() { if ($('#maker').hidden) return; const v = $('#mView'), small = innerWidth <= 860, k = Math.max(.2, Math.min(v.clientWidth / W, (small ? innerHeight * .5 : v.clientHeight) / H)), d = Math.min(2, devicePixelRatio || 1); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; scale = k * d; cv.width = W * scale; cv.height = H * scale; paint(); }
const tools = () => { $('#mTools').innerHTML = Object.entries(TOOLS).map(([k, n]) => `<button class="ghost" data-t="${k}" aria-pressed="${k === tool}">${n}</button>`).join('') + '<button class="ghost" data-undo>Undo</button>'; };
$('#mTools').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('undo' in b.dataset) { if (undo.length) m = JSON.parse(undo.pop()); $('#mName').value = m.name; themes(); } else tool = b.dataset.t; tools(); paint(); };
const themes = () => segs($('#mThemes'), Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, t.n])), m.theme, 'radio', k => { keep(); m.theme = k; paint(); });
$('#mName').oninput = e => { m.name = e.target.value; store.set('rr.draft', m); };
$('#mClear').onclick = () => { keep(); m = blank(); m.paths = [[]]; $('#mName').value = ''; themes(); paint(); };
$('#mTest').onclick = () => hooks.test({ id: 'draft', draft: true, name: m.name || 'Your map', ...clean() }); $('#mPub').onclick = () => hooks.publish(m.name.trim(), clean());
export function open(h) { hooks = h; tools(); themes(); $('#mName').value = m.name; fit(); }
