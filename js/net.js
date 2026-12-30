const A = window.RR_API || {}; let me = null; try { me = JSON.parse(localStorage.getItem('rr.me')); } catch {}
async function call(fn, body = {}) {
  let r; try { r = await fetch(`${A.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: A.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) }); } catch { throw new Error("Can't reach the online yard. Check your connection and try again."); }
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
  if (!r.ok) throw new Error(j?.code === 'P0001' && j.message ? j.message : 'The online yard had a problem. Try again in a moment.'); return j;
}
const mine = (fn, o) => call(fn, { p_id: me?.id, p_secret: me?.secret, ...o });
const keep = v => { me = v; try { v ? localStorage.setItem('rr.me', JSON.stringify(v)) : localStorage.removeItem('rr.me'); } catch {} };
export const net = {
  get me() { return me; },
  async join(name) { keep(await call('rr_join', { p_name: name })); return me; },
  async leave() { await mine('rr_leave'); keep(null); },
  maps: (sort, off = 0) => call('rr_maps', { p_sort: sort, p_off: off }), map: id => call('rr_maps', { p_only: id }).then(r => r[0]),
  bases: (sort, off = 0) => call('rr_bases', { p_sort: sort, p_off: off }), base: id => call('rr_bases', { p_only: id }).then(r => r[0]),
  board: (map, diff) => call('rr_board', { p_map: map, p_diff: diff }), likes: () => me ? mine('rr_mine').then(r => r.likes) : Promise.resolve([]),
  run: o => mine('rr_run', o), shareBase: o => mine('rr_share_base', o), shareMap: (name, data) => mine('rr_share_map', { p_name: name, p_data: data }),
  like: (kind, id) => mine('rr_like', { p_kind: kind, p_target: id }), report: (kind, id) => mine('rr_report', { p_kind: kind, p_target: id }), remove: (kind, id) => mine('rr_remove', { p_kind: kind, p_target: id }), played: id => me ? mine('rr_played', { p_map: id }).catch(() => {}) : 0,
};
