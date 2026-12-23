'use strict';
/* NIGHT GLASS — core. One namespace, seatbelted storage, small maths.
   Nothing in 10/20/30 touches the DOM, so the whole simulation also runs
   under plain node (tests/verify-sim.js plays it thousands of times faster). */
const NG = globalThis.NG = globalThis.NG || {};

NG.store = {
  get(k, d) { try { const v = localStorage.getItem('ng-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ng-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
NG.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
NG.lerp = (a, b, t) => a + (b - a) * t;
NG.TAU = Math.PI * 2;
NG.wrap = (a) => { a = (a + Math.PI) % NG.TAU; if (a < 0) a += NG.TAU; return a - Math.PI; };
NG.turn = (a, b, max) => { const d = NG.wrap(b - a); return a + NG.clamp(d, -max, max); };
NG.rng = (seed) => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
NG.hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
NG.time = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
