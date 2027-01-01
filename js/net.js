// Live play. The host's browser is the meeting point and everyone else connects straight to it.
// Nothing about a match is stored anywhere. Options can point to your own PeerJS server.
const PRE = 'gully-cricket-mumbai-';
export const net = { on: false, host: false, me: 0, people: [], code: '', waits: new Map(), got: new Map(), handlers: {}, conns: [] };
const opts = () => { const q = new URLSearchParams(location.search).get('peer'); if (!q) return { debug: 0 }; const [host, port] = q.split(':'); return { host, port: +port, path: '/', secure: false, debug: 0 }; };
const code = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
async function lib() { if (window.Peer) return; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); }); }
const open = p => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), 12000); p.on('open', () => { clearTimeout(t); ok(); }); p.on('error', e => { clearTimeout(t); no(e); }); });

export async function host(me) { await lib(); leave(); net.code = code(); net.peer = new window.Peer(PRE + net.code, opts()); await open(net.peer); Object.assign(net, { on: true, host: true, me: 0, people: [me] });
  net.peer.on('connection', c => { c.on('data', m => take(m, c)); c.on('close', () => gone(c)); c.on('open', () => { if (net.people.length >= 4 || net.playing) { c.send({ k: 'full' }); setTimeout(() => c.close(), 300); } }); }); return net.code; }
export async function join(c, me) { await lib(); leave(); net.code = c.toUpperCase().trim(); net.peer = new window.Peer(opts()); await open(net.peer); const conn = net.peer.connect(PRE + net.code, { reliable: true }); await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('No match found with that code')), 9000); conn.on('open', () => { clearTimeout(t); ok(); }); net.peer.on('error', e => { clearTimeout(t); no(e); }); }); Object.assign(net, { on: true, host: false }); net.conns = [conn]; conn.on('data', m => take(m, conn)); conn.on('close', () => { if (net.on) { net.on = false; net.handlers.lost?.(); } }); conn.send({ k: 'hi', me }); }
function clean(me) { const hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#1f6fd6'; return { name: String(me?.name || 'Friend').slice(0, 12), shirt: hex(me?.shirt), trim: hex(me?.trim), bat: String(me?.bat || 'tape').replace(/\W/g, ''), dance: Math.abs(me?.dance | 0) % 5 }; }
function take(m, c) {
  c.seen = Date.now(); if (!m || typeof m !== 'object' || m.k === 'hb') return;
  if (net.host) { if (m.k === 'hi') { if (net.people.length >= 4 || net.playing) return; c.seat = net.people.length; net.conns.push(c); net.people.push(clean(m.me)); sync(); return; } if (m.k === 'in') { if (c.seat == null) return; net.conns.forEach(x => x !== c && x.send(m)); } }
  if (m.k === 'room') { net.people = m.people.map(clean); net.me = m.you; net.handlers.room?.(m); } else if (m.k === 'in') { const w = net.waits.get(m.id); if (w) { net.waits.delete(m.id); w(m.v); } else net.got.set(m.id, m.v); } else net.handlers[m.k]?.(m);
}
// After a match, close up the seats of anyone who left during it.
export function reseat() { net.people = [net.people[0], ...net.conns.map(c => net.people[c.seat])]; net.conns.forEach((c, i) => { c.seat = i + 1; }); }
export function sync(extra = {}) { net.conns.forEach(c => c.send({ k: 'room', people: net.people, you: c.seat, ...extra })); net.handlers.room?.({}); }
function gone(c) { if (c.seat == null || !net.on || !net.conns.includes(c)) return; const n = c.seat; net.conns = net.conns.filter(x => x !== c); if (net.playing) { net.handlers.left?.({ n }); net.conns.forEach(x => x.send({ k: 'left', n })); } else { net.people.splice(n, 1); net.conns.forEach(x => { if (x.seat > n) x.seat--; }); sync(); } }
export const send = m => net.conns.forEach(c => { try { c.send(m); } catch { /* closing */ } });
export const give = (id, v) => { if (net.on) send({ k: 'in', id, v }); return v; };
export const wait = id => { if (net.got.has(id)) { const v = net.got.get(id); net.got.delete(id); return Promise.resolve(v); } return new Promise(r => net.waits.set(id, r)); };
export function leave() { net.on = false; net.playing = false; net.host = false; net.waits.clear(); net.got.clear(); net.conns.forEach(c => { try { c.close(); } catch { /* ignore */ } }); net.conns = []; try { net.peer?.destroy(); } catch { /* ignore */ } net.peer = null; net.people = []; net.me = 0; }
export const link = () => { const u = new URL(location.href); u.searchParams.set('join', net.code); u.hash = ''; return u.href; };
// A closed tab or a dead connection goes quiet. After 12 seconds of silence that player counts as gone.
setInterval(() => { if (!net.on) return; for (const c of [...net.conns]) { c.seen ||= Date.now(); try { c.send({ k: 'hb' }); } catch { /* closing */ } if (Date.now() - c.seen > 12000) { if (net.host) { gone(c); try { c.close(); } catch { /* ignore */ } } else { leave(); net.handlers.lost?.(); } } } }, 2000);
addEventListener('pagehide', () => net.conns.forEach(c => { try { c.close(); } catch { /* ignore */ } }));
