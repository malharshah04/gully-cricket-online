// Saved on this device only: your player, settings, rules and progress.
const KEY = 'gully-cricket-v1';
const base = { me: { name: 'Malhar', shirt: '#1f6fd6', trim: '#ffd23f', num: 7, bat: 'tape', dance: 1, skin: 0 }, set: { sound: true, voice: true, lang: 'hi', replay: 'big', guests: true, argue: true, mood: true, sledge: true, openAll: true, quality: 1 }, off: {}, custom: [], wins: 0, played: 0, cup: 0, cups: 0, done: {}, best: 0, seen: {}, last: { place: 'lane', level: 'easy', rogue: false, overs: 2, wkts: 3, size: 1, ball: '', time: 'day', weather: 'clear', fest: 'none' } };
const merge = (a, b) => { const o = { ...a }; for (const k in b || {}) o[k] = a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? merge(a[k], b[k]) : b[k]; return o; };
let d; try { d = merge(base, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { d = merge(base, {}); }
export const S = d;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: play without saving */ } };
