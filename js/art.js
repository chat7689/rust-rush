// Everything you see on the belt is drawn here from plain shapes. Light comes from the top left.
import { W, H, BELT, THEMES, TOWERS } from './data.js';
import { at } from './engine.js';
const TAU = Math.PI * 2, INK = '#241629';
export const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); };
const out = (c, w = 2.5) => { c.strokeStyle = INK; c.lineWidth = w; c.stroke(); };
const eye = (c, x, y, r, mood = 0) => { dot(c, x, y, r, '#fff8e8'); dot(c, x + r * .3, y + r * .1, r * .5, INK); if (mood) line(c, INK, r * .55, [x - r * 1.1, y - r * 1.25], [x + r * 1.1, y - r * .55]); };
const box = (c, x, y, w, h, r, f, hi) => { rr(c, x, y, w, h, r); c.fillStyle = f; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(30,12,40,.2)'; c.fillRect(x, y + h * .66, w, h); c.fillStyle = hi || 'rgba(255,255,255,.28)'; c.fillRect(x, y, w, h * .16); c.restore(); rr(c, x, y, w, h, r); out(c); };
const cog = (c, x, y, r, n, f, a = 0) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < n * 4; i++) { const t = a + i / (n * 4) * TAU, R = i % 4 < 2 ? r : r * .78; c.lineTo(x + Math.cos(t) * R, y + Math.sin(t) * R); } c.closePath(); c.fill(); };
const key = (c, x, y, t, s = 1) => { const w = Math.abs(Math.cos(t * 5)) * 5 * s + 1.5; line(c, '#ffd23f', 2.5 * s, [x, y], [x - 6 * s, y]); oval(c, x - 9 * s, y, 3, w, '#ffd23f'); };

export function prop(c, k, x, y, th) {
  const [a, b, d] = th.prop; c.save(); c.translate(x, y); oval(c, 6, 12, 30, 16, 'rgba(40,15,40,.22)');
  if (k === 'gear') { cog(c, 2, 4, 26, 9, INK, .2); cog(c, 0, 0, 25, 9, a, .2); dot(c, 0, 0, 15, b); dot(c, 1, 2, 7, a); }
  if (k === 'tyre') { dot(c, 0, 0, 24, '#2f2436'); c.strokeStyle = '#51425a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 18, 3.4, 5.4); c.stroke(); dot(c, 0, 0, 11, th.blot); dot(c, 2, 3, 8, d); }
  if (k === 'crate') { box(c, -22, -22, 44, 44, 4, b); line(c, a, 5, [-18, 18], [18, -18]); line(c, a, 4, [-20, -12], [20, -12]); line(c, a, 4, [-20, 13], [20, 13]); }
  if (k === 'pipe') { for (const [px, py] of [[-15, 9], [14, 9], [0, -13]]) { dot(c, px, py, 15, INK); dot(c, px, py, 13, d); dot(c, px + 1, py + 1, 8, '#2b1d33'); } }
  c.restore();
}
export function ground(c, map, paths) {
  const th = THEMES[map.theme] || THEMES.clay, g = c.createLinearGradient(0, 0, W * .4, H); g.addColorStop(0, th.g[0]); g.addColorStop(1, th.g[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  let s = [...(map.name || 'yard')].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7) >>> 0 || 9; const R = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  c.globalAlpha = .35; for (let i = 0; i < 26; i++) oval(c, R() * W, R() * H, 30 + R() * 80, 14 + R() * 36, th.blot); c.globalAlpha = .5;
  for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * H; if (R() > .5) dot(c, x, y, 1.5 + R() * 2, th.blot); else line(c, th.blot, 2, [x, y], [x + 5 + R() * 8, y - 2 + R() * 4]); } c.globalAlpha = 1;
  c.lineJoin = c.lineCap = 'round'; const tr = p => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); };
  for (const [w, col, dy] of [[BELT * 2 + 14, 'rgba(40,15,40,.25)', 7], [BELT * 2 + 8, INK, 0], [BELT * 2 + 3, th.rim, 0], [BELT * 2 - 5, th.belt, 0]]) { c.save(); c.translate(0, dy); c.strokeStyle = col; c.lineWidth = w; for (const p of paths) { tr(p); c.stroke(); } c.restore(); }
  for (const [k, x, y] of map.props || []) prop(c, k, x, y, th);
}
export function belt(c, map, paths, t) {
  const th = THEMES[map.theme] || THEMES.clay; c.strokeStyle = th.rim; c.globalAlpha = .55; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath();
  for (const p of paths) for (let d = t * 30 % 34; d < p.len; d += 34) { const [x, y, a] = at(p, d), u = Math.cos(a), v = Math.sin(a); c.moveTo(x - u * 4 - v * 8, y - v * 4 + u * 8); c.lineTo(x + u * 4, y + v * 4); c.lineTo(x - u * 4 + v * 8, y - v * 4 - u * 8); }
  c.stroke(); c.globalAlpha = 1;
}
// The workshop the machines are trying to reach.
export function shop(c, paths, hurt) {
  const done = []; for (const p of paths) { const [x, y] = p[p.length - 1]; if (done.some(q => Math.hypot(q[0] - x, q[1] - y) < 60)) continue; done.push([x, y]);
    c.save(); c.translate(x, y); if (hurt > 0) c.translate(Math.sin(hurt * 60) * 4, 0); oval(c, 8, 34, 58, 14, 'rgba(40,15,40,.28)');
    box(c, 20, -76, 15, 34, 3, '#8a4a5c'); box(c, -44, -36, 88, 70, 6, '#fff0d8'); c.fillStyle = '#2fa58c'; c.beginPath(); c.moveTo(-54, -32); c.lineTo(-34, -64); c.lineTo(34, -64); c.lineTo(54, -32); c.closePath(); c.fill(); out(c, 3); line(c, '#7fdcc0', 4, [-33, -58], [30, -58]);
    rr(c, -24, -18, 48, 52, [22, 22, 0, 0]); c.fillStyle = INK; c.fill(); rr(c, -18, -11, 36, 45, [17, 17, 0, 0]); c.fillStyle = hurt > 0 ? '#ff5a4d' : '#ffcf5c'; c.fill(); cog(c, 0, -47, 11, 8, '#ffd23f'); dot(c, 0, -47, 5, '#2fa58c'); c.restore(); }
}
export function mob(c, e, t, hid) {
  const f = Math.cos(e.a) < -.15 ? -1 : 1, b = Math.sin(t * 11 + e.id) * 1.6, R = e.M.r; c.save(); c.translate(e.x, e.y); oval(c, 2, R * .75, R * 1.05, R * .4, 'rgba(20,6,26,.4)'); if (hid) c.globalAlpha = .25; c.scale(f, 1); if (e.stun > 0) c.translate(Math.sin(t * 70) * 1.5, 0);
  const wheel = (x, y, r) => { dot(c, x, y, r + 1.5, INK); dot(c, x, y, r, '#8b7a92'); line(c, INK, 2, [x - Math.cos(t * 8) * r, y - Math.sin(t * 8) * r], [x + Math.cos(t * 8) * r, y + Math.sin(t * 8) * r]); }, leg = (x, p) => line(c, INK, 3, [x, 4], [x + Math.sin(t * 14 + p) * 4, R * .85]);
  switch (e.k) {
    case 'pip': leg(-5, 0); leg(1, 2); leg(6, 4); key(c, -8, -4 + b, t, .8); c.beginPath(); c.arc(0, 3 + b, 10, Math.PI, 0); c.closePath(); c.fillStyle = '#ff7b6b'; c.fill(); out(c); line(c, '#ffc2b2', 2.5, [-5, -2 + b], [-1, -5 + b]); eye(c, 5, -1 + b, 3.4); break;
    case 'zip': wheel(0, 3, 9); line(c, '#ffd23f', 3, [-12, 0], [-19 - b * 2, 1]); line(c, '#ffd23f', 2, [-11, 6], [-16 - b * 2, 7]); box(c, -6, -13, 14, 11, 5, '#ffd23f'); eye(c, 4, -8, 3.6, 1); break;
    case 'roller': leg(-6, 0); leg(6, 3); key(c, -13, -2, t); box(c, -13, -12 + b, 26, 23, 6, '#4aa3d8'); line(c, INK, 2, [-12, 4 + b], [12, 4 + b]); eye(c, 2, -4 + b, 3.6); eye(c, 9, -4 + b, 3.2); break;
    case 'hauler': wheel(-11, 12, 6); wheel(10, 12, 6); box(c, -20, -16 + b, 25, 26, 4, '#b98be0'); line(c, INK, 2, [-12, -14 + b], [-12, 8 + b]); line(c, INK, 2, [-4, -14 + b], [-4, 8 + b]); box(c, 4, -9 + b, 17, 19, 5, '#f7a13d'); eye(c, 14, -2 + b, 4, 1); break;
    case 'phaser': key(c, -11, 0, t); box(c, -12, -14 + b, 24, 25, 9, '#54dcc4', 'rgba(255,255,255,.55)'); dot(c, 0, 0 + b, 9, '#e8fff8'); eye(c, 3, -1 + b, 5); line(c, INK, 2.5, [0, -14 + b], [0, -20 + b]); dot(c, 0, -21 + b, 3, '#ffd23f'); break;
    case 'ironback': leg(-10, 0); leg(0, 2); leg(9, 4); box(c, 9, -6 + b, 14, 13, 5, '#ffb37a'); eye(c, 18, -1 + b, 3.4, 1); c.beginPath(); c.arc(-1, 7 + b, 19, Math.PI, 0); c.closePath(); c.fillStyle = e.strip ? '#a06b74' : '#8494a8'; c.fill(); out(c, 3); for (const x of [-12, -1, 9]) dot(c, x, -1 + b, 2.4, '#dfe8f0'); line(c, '#cdd8e4', 3, [-11, -7 + b], [-3, -10 + b]); break;
    case 'mender': wheel(-8, 11, 5); wheel(8, 11, 5); box(c, -15, -10 + b, 30, 20, 4, '#7bd36a'); rr(c, -7, -17 + b, 14, 8, 3); out(c, 3); line(c, '#fff', 4, [-7, 0 + b], [1, 0 + b]); line(c, '#fff', 4, [-3, -4 + b], [-3, 4 + b]); eye(c, 9, -2 + b, 3.6); break;
    case 'foreman': leg(-14, 0); leg(12, 3); line(c, INK, 8, [-24, 0], [-33, 14 + b * 2]); line(c, INK, 8, [24, 0], [34, 12 - b * 2]); dot(c, 35, 13 - b * 2, 6, '#ffd23f'); box(c, -26, -30 + b, 52, 54, 16, '#e2574c'); box(c, -15, -44 + b, 30, 15, 5, '#ffd23f'); rr(c, -14, 5 + b, 28, 12, 4); c.fillStyle = '#ffb13d'; c.fill(); out(c, 3); for (const x of [-5, 4]) line(c, INK, 2.5, [x, 5 + b], [x, 17 + b]); eye(c, -5, -10 + b, 7, 1); eye(c, 13, -10 + b, 7, 1); break;
    case 'colossus': leg(-22, 0); leg(-6, 2); leg(18, 4); line(c, INK, 13, [-34, -8], [-52, 22 + b * 3]); cog(c, -52, 24 + b * 3, 13, 7, '#c9b2d8', t); line(c, INK, 13, [34, -8], [54, 18 - b * 3]); cog(c, 54, 20 - b * 3, 13, 7, '#c9b2d8', -t); box(c, -38, -46 + b, 76, 84, 14, '#6f5a99'); box(c, -26, -64 + b, 18, 20, 3, '#8a4a5c'); box(c, 8, -70 + b, 18, 26, 3, '#8a4a5c'); cog(c, 0, 18 + b, 16, 8, '#ffd23f', t * 2); dot(c, 0, 18 + b, 8, '#ff5a4d'); eye(c, -10, -16 + b, 10, 1); eye(c, 18, -16 + b, 10, 1); break;
  }
  if (e.hit > 0) { c.globalAlpha = .4; oval(c, 0, 0, R * 1.05, R, '#fff'); }
  c.restore();
  if (e.bt > 0) for (let i = 0; i < 2; i++) dot(c, e.x - 5 + i * 9, e.y - R * .6 - (t * 20 + i * 5) % 9, 3, i ? '#ffd23f' : '#ff8f3f');
  if (e.hp < e.max && e.max > 9) { const w = R * 1.8; c.fillStyle = INK; c.fillRect(e.x - w / 2 - 1, e.y - R - 13, w + 2, 6); c.fillStyle = e.M.boss ? '#ff5a4d' : '#7bd36a'; c.fillRect(e.x - w / 2, e.y - R - 12, w * Math.max(0, e.hp / e.max), 4); }
}
export function tower(c, k, x, y, o = {}) {
  const T = TOWERS[k], { ang = -Math.PI / 2, lv = 0, fork = '', kick = 0, t = 0 } = o, col = T.col, trim = lv > 2 ? (fork === 'a' ? '#6ef0c8' : '#ff8fbf') : '#fff0d8', big = lv > 3;
  c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round'; oval(c, 4, 11, 22, 13, 'rgba(40,15,40,.3)');
  c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; c.lineTo(Math.cos(a) * 21, Math.sin(a) * 19 + 2); } c.closePath(); c.fillStyle = big ? trim : '#5b4766'; c.fill(); out(c, 3); oval(c, 0, 0, 15, 13, big ? '#5b4766' : '#7d6789');
  for (let i = 0; i < Math.min(lv, 4); i++) dot(c, -9 + i * 6, 16, 2.2, i < 2 ? '#ffd23f' : trim);
  const gun = fn => { c.save(); c.rotate(ang); c.translate(-kick * 4, 0); fn(); c.restore(); }, body = (r, f = col) => { dot(c, 0, 0, r, f); c.beginPath(); c.arc(0, 0, r, 0, TAU); out(c); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r - 3.5, 3.4, 4.9); c.stroke(); }, face = (y0 = -1) => { const dx = Math.cos(ang) * 2, dy = Math.sin(ang) * 1.5; for (const s of [-4.2, 4.2]) { dot(c, s + dx, y0 + dy, 3.4, '#fff8e8'); dot(c, s + dx * 1.7, y0 + dy * 1.7, 1.7, INK); } };
  if (k === 'bolt') { gun(() => { const n = lv > 2 && fork === 'a' ? (big ? 3 : 2) : 1; for (let i = 0; i < n; i++) box(c, 4, (i - (n - 1) / 2) * 7 - 3.5, fork === 'b' ? 24 : 19, 7, 2, fork === 'b' ? '#c9d4de' : '#8fa0b0'); line(c, trim, 4, [9, -11], [9, 11]); }); body(12); face(); }
  if (k === 'arc') { c.translate(0, -4); box(c, -5, -9, 10, 20, 3, '#c97a4a'); for (const q of [-4, 1, 6]) line(c, trim, 3, [-8, q], [8, q]); dot(c, 0, -14, 9 + kick * 2, INK); dot(c, 0, -14, 7 + kick * 2, col); dot(c, -2, -16, 2.5, '#fff'); c.translate(0, 4); if (big) for (const s of [-13, 13]) dot(c, s, -4, 4, col); face(5); }
  if (k === 'boiler') { box(c, -14, -15 - kick * 2, 28, 28 + kick * 2, 9, col); box(c, 5, -25, 8, 12, 2, '#5b4766'); if (lv > 1) box(c, -13, -23, 8, 10, 2, '#5b4766'); rr(c, -8, 4, 16, 6, 2); c.fillStyle = fork === 'b' ? '#ffd23f' : '#ffb37a'; c.fill(); out(c, 2); face(-5); }
  if (k === 'magnet') { c.save(); c.rotate(Math.sin(t * .8 + x) * .5); line(c, INK, 7, [0, 2], [0, -13]); line(c, trim, 3, [0, 2], [0, -13]); c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.arc(0, -15, 9, 0, Math.PI, true); c.stroke(); c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(0, -15, 9, 0, Math.PI, true); c.stroke(); dot(c, -9, -13, 3.8, '#fff'); dot(c, 9, -13, 3.8, '#fff'); c.restore(); body(10); face(1); }
  if (k === 'saw') { gun(() => { box(c, 0, -9, 13, 18, 3, '#5b4766'); if (kick < .5) { cog(c, 15, 0, 11, 10, INK, t * 3); cog(c, 15, 0, 9.5, 10, fork === 'b' ? '#bdf3ff' : '#dbe3ea', t * 3); dot(c, 15, 0, 3, trim); } }); body(11); face(); }
  if (k === 'mortar') { gun(() => { box(c, -4, -10, 24, 20, 5, col); rr(c, 15, -11, 6, 22, 2); c.fillStyle = trim; c.fill(); out(c); if (big) line(c, trim, 4, [6, -9], [6, 9]); }); body(10, '#7f64b4'); face(); }
  if (k === 'lance') { gun(() => { for (const s of [-6, 6]) box(c, -8, s - 2.5, 36, 5, 2, '#c9d4de'); line(c, kick > .1 ? '#fff' : trim, 3.5, [0, 0], [25, 0]); }); body(11); face(); }
  if (k === 'dynamo') { cog(c, 0, -1, 18, 9, INK, t * 1.5); cog(c, 0, -1, 16, 9, col, t * 1.5); dot(c, 0, -1, 10, trim); dot(c, 0, -1, 8, fork === 'a' ? '#ffd23f' : '#c97a4a'); face(-1); }
  c.restore();
}
export function thumb(cv, map, paths, towers) {
  const w = 500, c = cv.getContext('2d'); cv.width = w; cv.height = w * .64; c.scale(w / W, w / W); ground(c, map, paths); belt(c, map, paths, 0); shop(c, paths, 0);
  for (const [k, x, y, lv, fork] of towers || []) if (TOWERS[k]) tower(c, k, +x, +y, { lv: +lv, fork, ang: -1.2 });
}
