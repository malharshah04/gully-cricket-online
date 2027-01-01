// Saved on this device only: your player, settings, rules and progress.
import { PLACES, RESULTS, hitRules } from './places.js';
import { LEVELS, BALLS } from './sim.js';

const KEY = 'gully-cricket-v1';
const base = { me: { name: 'Malhar', shirt: '#1f6fd6', trim: '#ffd23f', num: 7, bat: 'tape', dance: 1, skin: 0 }, set: { sound: true, voice: true, lang: 'hi', replay: 'big', guests: true, argue: true, mood: true, sledge: true, openAll: true, quality: 1 }, off: {}, custom: [], wins: 0, played: 0, cup: 0, cups: 0, done: {}, best: 0, seen: {}, last: { place: 'lane', level: 'easy', rogue: false, overs: 2, wkts: 3, size: 1, ball: '', time: 'day', weather: 'clear', fest: 'none' } };
const plain = v => v && typeof v === 'object' && !Array.isArray(v);
// Keep a saved value only when it is the same kind of thing as the default, so a damaged save can't break the game.
const merge = (a, b) => { const o = { ...a }; if (!plain(b)) return o; for (const k in b) { if (!(k in a)) { o[k] = b[k]; continue; } if (plain(a[k])) { if (plain(b[k])) o[k] = merge(a[k], b[k]); } else if (Array.isArray(a[k]) === Array.isArray(b[k]) && b[k] != null && typeof b[k] !== 'object') o[k] = b[k]; else if (Array.isArray(a[k]) && Array.isArray(b[k])) o[k] = b[k]; } return o; };
const pick = (o, k, list, d) => { if (!list.includes(String(o[k]))) o[k] = d; };
function check(d) {
  const l = d.last, m = d.me; pick(l, 'place', Object.keys(PLACES), 'lane'); pick(l, 'level', Object.keys(LEVELS), 'easy'); pick(l, 'overs', ['1', '2', '5'], 2); pick(l, 'wkts', ['1', '3', '5'], 3); pick(l, 'size', ['1', '2'], 1); pick(l, 'ball', ['', ...Object.keys(BALLS)], ''); pick(l, 'time', ['day', 'evening', 'night'], 'day'); pick(l, 'weather', ['clear', 'monsoon'], 'clear'); pick(l, 'fest', ['none', 'diwali', 'holi', 'ganpati'], 'none');
  pick(m, 'bat', ['tape', 'plank', 'paddle', 'willow', 'gold'], 'tape'); pick(m, 'dance', ['0', '1', '2', '3', '4'], 1); m.dance = +m.dance; for (const k of ['shirt', 'trim']) if (!/^#[0-9a-f]{6}$/i.test(m[k])) m[k] = base.me[k]; m.name = String(m.name).slice(0, 12);
  pick(d.set, 'lang', ['hi', 'roman', 'off'], 'hi'); pick(d.set, 'replay', ['big', 'out', 'off'], 'big'); for (const k of ['wins', 'played', 'cups', 'best', 'cup']) d[k] = Math.max(0, d[k] | 0); if (d.cup > 6) d.cup = 0;
  d.custom = d.custom.filter(c => plain(c) && PLACES[c.place] && RESULTS[c.res] && hitRules(c.place).some(r => r.id === c.spot)); return d;
}
let d; try { d = check(merge(base, JSON.parse(localStorage.getItem(KEY) || '{}'))); } catch { d = merge(base, {}); }
export const S = d;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: play without saving */ } };
