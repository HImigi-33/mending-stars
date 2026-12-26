// 第三关「翻面海」的机关与角色：一排排布浪做的海、涨潮落潮、浮圈、纸船、翻页垫、线头、追来的灰、双面布鱼。
// 约定和 mech.js 一样：this.game 是主程序，会永久改变的东西登记到 this.mech。白天是 phase 0，夜里是 phase 1。
import * as THREE from './vendor/three.js';
import { Collider } from './physics.js';
import { Level } from './level.js';
import { Kit, M, geo, halo, furry, starGeo, BEAR } from './art.js';
import { tube, softBox, weld, nf, tint } from './props.js';

const TAU = Math.PI * 2, PI = Math.PI, v = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = x => { x = clamp(x); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const CREAM = '#fff1dc', DAY = '#cf8a48', NIGHT = '#6d84b8', DUST = ['#a5a0bb', '#c9c5da', '#8a859c'];
const dark = new THREE.MeshBasicMaterial({ color: '#2a2036' }), white = new THREE.MeshBasicMaterial({ color: '#fff7e0' });

Object.assign(Level.prototype, {
  // ---------- 海 ----------
  /** 舞台布景那样的海：一排排剪成波浪的布，单双排错着左右晃 */
  sea(y, z0, z1, o = {}) {
    const W = o.w || 210, lam = 5.6, dz = 5.4, n = Math.round(W / lam) * 5, cols = o.c || ['#4c98a4', '#5aa8ae', '#3f8798', '#69b3b4'], K = [new Kit(), new Kit()], S = { y, g: [] }; let i = 0;
    for (let z = z0; z > z1; z -= dz, i++) {
      const p = [], ix = [], ln = [], li = [], off = i * 1.9, amp = 0.85 + Math.sin(i * 2.3) * 0.18; for (let a = 0; a <= n; a++) { const x = (a / n - 0.5) * W, h = Math.abs(Math.sin((x + off) / lam * PI)) * amp + nf(x * 0.05, i, 3) * 0.5; p.push(x, -1.6, 1.0, x, h - 0.34, 0.34, x, h, 0, x, h * 0.45 - 0.2, -2.4, x, -1.3, -dz - 0.8); ln.push(x, h - 0.06, 0.2, x, h + 0.045, 0.02); if (a < n) { const b = a * 5; for (let q = 0; q < 4; q++) ix.push(b + q, b + q + 5, b + q + 1, b + q + 1, b + q + 5, b + q + 6); const c = a * 2; li.push(c, c + 2, c + 1, c + 1, c + 2, c + 3); } }
      const mk = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }; const k = K[i % 2]; k.add(mk(p, ix), 'felt', cols[i % cols.length], M(0, 0, z), { size: 1.6 }); k.add(mk(ln, li), 'thread', '#f4ead8', M(0, 0, z), { size: 0.5 });
    }
    K.forEach((k, j) => { const g = k.build(false); g.position.y = y; this.root.add(g); S.g.push(g); g.children.forEach(m => { m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; }); }); this.ents.push({ tick: () => S.g.forEach((g, j) => { g.position.x = Math.sin(this.t * 0.75 + j * PI) * 1.5; g.position.y = S.y + Math.sin(this.t * 1.0 + j * 2.4) * 0.13; }) }); return S;
  },
  /** 潮汐：白天涨到 hi，夜里退到 lo。海面托得住小熊一小会儿，站久了会沉下去；从海底被潮水顶上来也行 */
  tide(lo, hi, z0, z1, o = {}) {
    const T = this.T = { y: hi, v: 0, sink: 0, lo, hi, sea: this.sea(hi, z0, z1, o) }, zc = (z0 + z1) / 2, c = T.c = new Collider({ x: 0, y: hi - 0.35, z: zc, hx: 95, hz: (z0 - z1) / 2, h: 2.6, r: 0.1, noGrab: true }); c.ent = {}; this.world.colliders.push(c); let last = -1;
    this.drive((t, dt) => { const ph = this.world.phase, g = ph ? lo : T.hi; if (last !== -1 && ph !== last) this.emit?.('tide'); last = ph; T.v += clamp(clamp((g - T.y) * 6, -9.5, 11) - T.v, -dt * 44, dt * 44); T.y += T.v * dt; const p = this.p, on = p?.ground === c; if (on) { if (!T.on) { this.emit?.('splash'); this.game?.puff(p.x, T.y + 0.2, p.z, 14, { c: ['#e8f6f4', '#bfe0e0'], v: 3.4, up: 2.4, s: 0.16, life: 0.5 }); } T.sink += dt; } else if (p?.ground || p?.ledge) T.sink = 0; T.on = on; c.on = T.sink < 1.25; const y = T.y - 0.35 - T.sink * 0.42; c.set(0, y, zc); T.sea.y = T.y;
      if (p && c.on && !p.hook && !p.ledge && p.y < y && p.y > y - 3) { const lid = this.world.colliders.some(q => { if (q === c || !this.world.solid(q)) return false; const bot = q.y - q.h; return bot > p.y + 0.6 && bot < y + 1.55 && q.y > y && q.sdf(q.lx(p.x, p.z), q.lz(p.x, p.z)) < 0.1; }); if (lid) c.on = false; else { p.y = y; p.vy = Math.max(p.vy, T.v); } } // 潮水从脚下漫上来，把人托起来；头顶有东西就托不起来了
    });
    this.ents.push({ reset: () => { T.sink = 0; c.on = true; } }); return T;
  },
  /** 救生圈：跟着潮水上上下下 */
  buoy(x, z, r = 1.9, o = {}) {
    const T = this.T, bed = o.bed ?? -99, A = o.c || '#c9503f'; const c = this.place(x, 0, z, { hx: r, hz: r, r, h: 0.8 }, k => { for (let i = 0; i < 8; i++) k.add(new THREE.TorusGeometry(r * 0.8, r * 0.24, 14, 10, TAU / 8), 'felt', i % 2 ? CREAM : A, M(0, -0.3, 0, PI / 2, 0, i / 8 * TAU)); k.add(this.disc(r * 0.86, 0.2, 0.06), 'stripe', '#e8d6b4', M(0, -0.08, 0)); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 8; k.add(geo.torus(1, 0.06, 16, 6), 'thread', '#d8b98a', M(Math.cos(a) * r * 0.8, -0.3, Math.sin(a) * r * 0.8, 0, -a, 0, r * 0.26), { size: 0.3 }); } }, { move: t => [0, Math.max(bed + 0.7, T.y + 0.45) + Math.sin(t * 1.4 + x) * 0.05, 0] }); if (o.pole !== false) { this.stem(x + r + 0.6, 10, z, 0.1, '#b98d5a'); this.deco(x + r + 0.6, 10, z, k => { k.add(geo.sphere(2), 'button', A, M(0, 0.2, 0, 0, 0, 0, 0.26)); k.add(softBox(1.3, 0.8, 0.08, 0.03, 0.12), 'felt', A, M(0.7, -0.5, 0)); }); } return c;
  },
  /** 和发条共用扑击、冷却和存档，把顶端的金属把手换成两股缠住锚的线。 */
  anchorKnot(x, y, z, fn) {
    const key = this.key(x, y, z, fn, { n: 2 });
    // key 的底座里最后两件是转柄、光晕。留下光晕和底座，转柄带动绳结。
    const base = this.root.children.at(-1), handle = base.children.at(-2);
    base.rotation.y = 1.36;
    handle.clear();
    const loops = [-1, 1].map(s => {
      const k = new Kit();
      k.add(geo.torus(0.45, 0.15, 26, 10), 'thread', '#e05e47', M(0.32 * s, 1.68, 0, 0, s * 0.66, s * 0.45));
      k.add(tube([[0, 1.6, 0], [0.24 * s, 1.28, 0.24], [0.74 * s, 0.72, 0.12]], 0.11, 12, 7), 'thread', '#ffc15a');
      const g = k.build(); handle.add(g); return g;
    });
    const iron = new Kit();
    iron.add(geo.cyl(12), 'metal', '#70809a', M(0, 0.94, 0, 0, 0, 0, 0.18, 1.8, 0.18));
    iron.add(geo.torus(0.29, 0.1, 20, 8), 'metal', '#70809a', M(0, 1.97, 0));
    iron.add(tube([[-1, 0.76, 0], [-0.75, 0.38, 0], [0, 0.2, 0], [0.75, 0.38, 0], [1, 0.76, 0]], 0.14, 18, 8), 'metal', '#70809a');
    base.add(iron.build());
    this.ents.push({ tick: () => loops.forEach((q, i) => { q.visible = key.n <= i; }) });
    this.mem(() => key.n === 1 ? 1 : 0, () => { key.n = 1; key.a = key.to = PI * 1.25; });
    return key;
  },
  /** 报纸折的船：站上去它就往前开，白天浮得高，夜里贴着海底滑；rocks 是夜里过不去的礁石 [z, 半长] */
  boat(x, z0, z1, rocks = [], o = {}) {
    const T = this.T, S = { z: z0, v: 0, idle: 0, free: o.bed == null, go: o.bed == null }; const c = S.c = this.place(x, 0, z0, { hx: 2.1, hz: 3.3, h: 1.1, r: 0.5 }, k => {
      const pp = '#f1e6cf'; k.add(geo.rbox(3.9, 0.24, 6.4, 0.08, 1), 'paper', pp, M(0, -0.12, 0)); for (const s of [-1, 1]) { k.add(geo.rbox(0.12, 1.7, 6.2, 0.04, 1), 'paper', pp, M(s * 2.05, -0.25, 0, 0, 0, -s * 0.32)); for (const e of [-1, 1]) k.add(geo.rbox(0.12, 1.9, 2.9, 0.04, 1), 'paper', '#e6d8bc', M(s * 1.05, -0.05, e * 4.05, 0, s * e * -0.82, -s * 0.2)); } for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.add(geo.rbox(0.03, 0.07, 0.5 + (i * 7 % 5) * 0.14, 0.01, 1), 'plain', '#8a7a74', M(s * 2.2, -0.12 - (i % 3) * 0.24, -2.4 + (i / 3 | 0) * 1.9, 0, 0, -s * 0.32));
      k.add(new THREE.ConeGeometry(1.5, 2.9, 4, 1).rotateY(PI / 4).scale(0.16, 1, 1.25), 'paper', pp, M(0, 1.5, -3.6));
    }, { move: t => {
      const sea = T.y + 0.45 + Math.sin(t * 1.3) * 0.06;
      const y = !S.free ? o.bed + 0.6 : o.bed != null && S.z > z0 - 8 ? Math.max(o.bed + 0.6, sea) : sea;
      return [0, y, S.z - z0];
    } });
    // 搁浅时只让旗尖冒出水面，升起时把长桅杆收短，才钻得过被单。
    const mast = new Kit();
    mast.add(geo.cyl(8), 'wood', '#b98d5a', M(0, 2.2, -3.6, 0, 0, 0, 0.06, 4.2, 0.06));
    mast.add(softBox(1.45, 0.68, 0.08, 0.035, 0.1), 'felt', '#ffbe3d', M(0.74, 3.96, -3.6));
    mast.add(starGeo(0.27, 0.15, 0.06, 0.02), 'felt', '#bf4145', M(0.72, 3.96, -3.52));
    const flag = mast.build(); c.ent.holder.add(flag);
    this.ents.push({ tick: () => { flag.scale.y = S.go ? 1 : 1 + clamp((-c.y + 1) / 5.6); } });
    c.ent.fixed(0); c.begin();
    this.ents.push({ fixed: (t, dt) => { if (!S.go) return; const on = this.p?.ground === c; S.idle = on ? 0 : S.idle + dt; let w = on ? -(o.v || 6.6) : S.idle > 2.2 && S.z < z0 - 0.1 ? 13 : 0; const low = T.y < lerp(T.lo, T.hi, 0.72), nz = S.z + (w < 0 ? -3.6 : 0); if (w < 0 && low && rocks.some(([r, h]) => nz - r < h && nz - r > -h - 7)) w = 0; if (S.z <= z1 && w < 0) w = 0; S.v += clamp(w - S.v, -dt * 9, dt * (w === 0 ? 40 : 12)); S.z = clamp(S.z + S.v * dt, z1, z0); }, reset: () => { S.z = z0; S.v = 0; } }); return S;
  },

  // ---------- 翻面 ----------
  /** 翻页垫：白天在 a，夜里在 b。每翻一次面，它就跨到对岸去，站在上面的也一起过去 */
  ferry(a, b, w = 3.8, d = w, o = {}) {
    const S = { k: 0 }, arc = o.arc ?? 1.6, at = k => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + Math.sin(k * PI) * arc, lerp(a[2], b[2], k)], tm = o.T || 0.95; this.drive((t, dt) => { S.k = clamp(S.k + (this.world.phase ? dt : -dt) / tm); }); const c = S.c = this.place(a[0], a[1], a[2], { hx: w / 2, hz: d / 2, h: 0.8, r: 0.5 }, k => { k.add(softBox(w, 0.42, d, 0.18, 0.2), 'plaid', DAY, M(0, -0.21, 0), { ao: 0.2 }); k.add(softBox(w * 0.98, 0.42, d * 0.98, 0.18, 0.2), 'dots', NIGHT, M(0, -0.6, 0), { ao: 0.2 }); for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.add(geo.sphere(1), 'button', '#e6b451', M(p * (w / 2 - 0.3), 0.02, q * (d / 2 - 0.3), 0, 0, 0, 0.17, 0.09, 0.17)); k.add(starGeo(1, 0.5, 0.1, 0.05), 'felt', CREAM, M(0, -0.01, 0, -PI / 2, 0, 0, w * 0.17, w * 0.17, 0.2)); }, { move: () => { const q = at(ss(S.k)); return [q[0] - a[0], q[1] - a[1], q[2] - a[2]]; } });
    // 虚线画出它要走的弧，对岸留一圈针脚
    const k = new Kit(), n = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.5)); for (let i = 1; i < n; i++) { const p = at(i / n), q = at((i + 0.1) / n), dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2]; k.add(geo.stitch(), 'glow', i % 2 ? '#ffb35c' : '#8fb2ff', M(p[0], p[1] - 0.3, p[2], Math.atan2(-dy, Math.hypot(dx, dz)), Math.atan2(dx, dz) + PI / 2, 0, 1.2, 0.8, 0.8)); } for (const [p, cc] of [[a, '#ffb35c'], [b, '#8fb2ff']]) for (let i = 0; i < 20; i++) { const u = i / 20 * TAU, X = clamp(Math.cos(u) * 1.35, -1, 1) * (w / 2 + 0.1), Z = clamp(Math.sin(u) * 1.35, -1, 1) * (d / 2 + 0.1); k.add(geo.stitch(), 'glow', cc, M(p[0] + X, p[1] - 0.5, p[2] + Z, 0, Math.abs(X) > w / 2 ? PI / 2 : 0, 0, 0.9, 0.7, 0.7)); } this.root.add(k.build(false)); return S;
  },
  /** 线头：露在某一面的一小团彩线，在那一面碰到它才捡得起来 */
  thread(x, y, z, ph, fn, o = {}) {
    const S = { x, y, z, ph, done: false }, g = new THREE.Group(), k = new Kit(), gk = new Kit(), c = ph ? '#7f9be8' : '#f0913c'; for (let i = 0; i < 9; i++) k.add(geo.torus(1, 0.13, 26, 8), 'thread', i % 3 === 1 ? CREAM : c, M(0, 0, 0, i * 0.9, i * 1.7, i * 0.5, 0.4 + (i % 2) * 0.05), { size: 0.3 }); k.add(tube([[0.3, -0.3, 0], [0.6, -0.7, 0.1], [0.3, -1.0, 0.2], [0.5, -1.25, 0]], 0.05, 16, 6), 'thread', c, null, { size: 0.3 }); k.add(geo.cyl(8), 'metal', '#e8e4ec', M(0.18, 0.2, 0, 0, 0, -0.7, 0.045, 1.7, 0.045)); k.add(geo.torus(0.09, 0.03, 12, 6), 'metal', '#e8e4ec', M(0.75, 0.87, 0, 0, 0, 0.6)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; gk.add(geo.stitch(), 'glow', ph ? '#8fb2ff' : '#ffb35c', M(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0, 0, 0, a + PI / 2, 0.7)); } const sol = k.build(), gh = gk.build(false), h = halo(ph ? '#9fbcff' : '#ffc06a', 4.6, 0.6); g.add(sol, gh, h); g.position.set(x, y + 1.3, z); this.root.add(g); let q = 0;
    const got = quiet => { if (S.done) return; S.done = true; g.visible = false; if (!quiet) { this.emit?.('star'); this.game?.puff(x, y + 1.3, z, 22, { c: ph ? ['#a9c0ff', '#e6ecff'] : ['#ffc36a', '#fff0c8'], v: 5, up: 2, s: 0.14, life: 0.8 }); } fn?.(!!quiet); };
    this.drive(() => { const p = this.p; if (S.done || !p || this.world.phase !== ph) return; const dx = p.x - x, dy = p.y + 0.75 - y - 1.3, dz = p.z - z; if (dx * dx + dy * dy * 0.6 + dz * dz < 2.4) got(); });
    this.ents.push({ tick: dt => { if (S.done) return; const on = this.world.phase === ph; q += ((on ? 1 : 0) - q) * Math.min(1, dt * 8); sol.visible = q > 0.05; sol.scale.setScalar(Math.max(0.01, q)); gh.visible = q < 0.95; gh.rotation.y = Math.atan2(BEAR.value.x - x, BEAR.value.z - z); h.material.opacity = (0.12 + q * 0.4) * (0.8 + Math.sin(this.t * 2.6) * 0.2); sol.rotation.y = this.t * 1.1; g.position.y = y + 1.3 + Math.sin(this.t * 1.8 + x) * 0.14; } }); this.mem(() => S.done ? 1 : 0, () => got(true)); return S;
  },
  /** 门口、云、礁石、远岸。每站等两秒半，四秒扫过四分之一圈。 */
  beamRide(x, y, z) {
    const S = { t: 0, a: PI / 2, lit: false }, span = 6.5, end = span * 3;
    const c = S.c = this.place(x, y, z, { hx: 1.8, hz: 18, h: 0.4, r: 0.16 }, k => {
      k.add(geo.rbox(3.6, 0.4, 36, 0.14, 2), 'lum', '#fff0bc', M(0, -0.2, 0));
      for (const s of [-1, 1]) {
        for (let j = 0; j < 53; j++) k.add(geo.stitch(), 'glow', '#ffb53e', M(1.62 * s, 0.02, -17.5 + j * 0.67, 0, PI / 2, 0, 1));
        // 同一道光里，一边是晴晴的影子，另一边是阿眠。
        const ink = s < 0 ? '#c7693b' : '#5365aa', u = s * 0.82;
        k.add(geo.sphere(2), 'felt', ink, M(u, 0.02, -11, 0, 0, 0, 0.45, 0.025, 0.86));
        for (const j of [-1, 1]) k.add(geo.sphere(1), 'felt', ink, M(u + j * 0.14, 0.02, -12, 0, -j * 0.55, 0, 0.17, 0.025, 0.48));
        k.add(geo.cyl(10), 'plain', '#fff6db', M(u - s * 0.19, 0.055, -10.56, 0, 0, 0, 0.09, 0.018, 0.09));
      }
    }, { phase: 1, move: () => [Math.sin(S.a) * 26, 0, Math.cos(S.a) * 26, S.a] });
    c.ent.ghostG.visible = false;
    c.ent.tick = () => { c.ent.g.visible = this.world.phase === 1; };
    const stars = [PI / 4, -3 * PI / 4].map(a => {
      // 星星下面缀了一串小珠子，站在光的外沿也得跳。
      const X = x + Math.sin(a) * 26, Z = z + Math.cos(a) * 26;
      return this.place(X, y + 1.05, Z, { hx: 0.34, hz: 17.8, r: 0.2, h: 1.05, noGrab: true }, k => {
        k.add(starGeo(0.86, 0.46, 0.4), 'lum', '#ff9652', M(0, -0.3, -12, 0, PI / 2, 0.24));
        k.add(geo.cyl(6), 'thread', '#ffe7ab', M(0, 8.5, -12, 0, 0, 0, 0.022, 16, 0.022));
        k.add(geo.cyl(8), 'thread', '#db654c', M(0, -0.55, 0, PI / 2, 0, 0, 0.11, 35.6, 0.11));
        for (let j = -17; j <= 17; j++) if (j !== -12) k.add(geo.sphere(1), 'button', j % 2 ? '#f5a04c' : '#d64e5c', M(0, -0.54, j, 0, 0, 0, 0.3));
      }, { yaw: a, dyn: true });
    });
    function show() {
      c.on = c.ent.holder.visible = S.lit;
      for (const star of stars) star.on = star.ent.holder.visible = S.lit;
    }
    S.reset = () => {
      const ashore = S.lit && this.game.cp.z < -75;
      S.a = ashore ? -PI : PI / 2; S.t = ashore ? end : 0;
      S.riding = false; c.ent.fixed(0); c.begin(); show();
    };
    S.reset(); this.ents.push({ reset: S.reset });
    const d = {};
    this.drive((t, dt) => {
      const p = this.p;
      if (!S.lit) return;
      if (p.ground) S.riding = p.ground === c;
      if (!S.riding || this.world.phase !== 1 || p.y < y - 0.6) return;
      S.t = Math.min(end, S.t + dt);
      const i = Math.floor(S.t / span), f = ss((S.t - span * i - 2.5) / 4);
      S.a = (1 - i - f) * PI / 2; c.ent.fixed(t);
      // 离地后保留玩家自己的速度，只把平台带来的那一部分沿圆弧转过去。
      if (!p.ground && p.cx * p.cx + p.cz * p.cz > 0.001) {
        c.delta(p.x, p.z, d);
        p.vx += d.x / dt - p.cx; p.vz += d.z / dt - p.cz; p.cx = d.x / dt; p.cz = d.z / dt;
      }
    });
    return S;
  },
  /** 布墙的原点在顶端。把布挂到墙脚的铰链上，从最里面一圈开始放平。 */
  petals(rooms) {
    const S = { open: false, t: 0 }, layers = rooms.slice().reverse().map(room => room.map(([c, side]) => {
      const e = c.ent, foot = new THREE.Group(); foot.position.y = -c.h; e.holder.add(foot);
      foot.add(e.g); e.g.position.y = c.h; c.noGrab = true;
      return { c, e, foot, side };
    }));
    const fold = () => layers.forEach((row, i) => {
      const a = ss((S.t - i * 0.48) / 0.92);
      for (const { c, e, foot, side } of row) {
        foot.rotation.x = side * a * PI / 2;
        // 落地后将厚布压平，错开每一层的包边，避免褶皱彼此穿透。
        e.g.scale.z = 1 - 0.925 * a;
        foot.position.y = -c.h + a * (0.034 + i * 0.032);
      }
    });
    S.start = quiet => {
      S.open = true; S.t = quiet ? 3 : 0;
      for (const row of layers) for (const { c, e } of row) {
        c.on = false; e.tick = null; e.g.visible = true; e.g.scale.setScalar(1); e.ghostG.visible = false;
      }
      fold();
    };
    this.drive((t, dt) => { if (S.open && S.t < 3) { S.t += dt; fold(); } });
    this.mem(() => +S.open, () => S.start(true)); return S;
  },
  /** 缝出来的路：先藏着，open() 以后一块一块冒出来。pts 是 [x,y,z,宽,长] */
  sewn(pts, o = {}) {
    const S = { on: false, a: -1, list: pts.map(([x, y, z, w = 3.6, d = w], i) => { const c = this.place(x, y, z, { hx: w / 2, hz: d / 2, r: o.star ? w / 2 : 0.5, h: 0.6 }, k => { if (o.draw) return o.draw(k, i, w, d); k.add(softBox(w, 0.6, d, 0.24, 0.2), ['plaid', 'dots', 'stripe'][i % 3], o.c?.[i % o.c.length] || this.pal.colors[i % this.pal.colors.length], M(0, -0.3, 0), { ao: 0.2 }); for (const e of [-1, 1]) for (let j = 0; j < Math.round(w / 0.55); j++) k.add(geo.stitch(), 'thread', CREAM, M(-w / 2 + 0.4 + j * 0.55, 0.03, e * (d / 2 - 0.05), 0, PI / 2, 0, 0.9), { size: 0.3 }); }, { dyn: true }); c.on = false; c.ent.holder.visible = false; return { c, y }; }) };
    S.open = quiet => { if (S.on) return; S.on = true; S.a = quiet ? 99 : 0; }; this.drive((t, dt) => { if (!S.on) return; S.a += dt; S.list.forEach((q, i) => { if (!q.c.on && S.a > i * 0.2 + 0.1) { q.c.on = true; if (S.a < 90) this.emit?.('btn'); } }); }); this.ents.push({ tick: () => { if (!S.on || S.set) return; let all = true; S.list.forEach((q, i) => { const k = S.a - i * 0.2, h = q.c.ent.holder; if (k <= 0) { all = false; return; } const s = Math.min(1, k * 3); if (s < 1) all = false; h.visible = true; h.scale.setScalar(Math.max(0.01, s < 1 ? s * (1 + Math.sin(s * PI) * 0.35) : 1)); h.position.y = q.y - Math.max(0, 1 - k * 2.6) * 2.4; }); if (all) S.set = true; } }); return S;
  },

  // ---------- 灰 ----------
  /** 一只小灰团：陪着的那种，不咬人。o.hop 会蹦 */
  dustling(x, y, z, s = 0.6, o = {}) {
    const g = new THREE.Group(), b = furry(new THREE.SphereGeometry(0.6, 20, 14), '#8b86a3', { len: 0.17, den: 12, n: 8 }); g.add(b); const E = { x, y, z, s, g }; for (const q of [-1, 1]) { const e = new THREE.Mesh(geo.sphere(1), white), p = new THREE.Mesh(geo.sphere(1), dark); e.scale.set(0.13, 0.15, 0.06); e.position.set(0.2 * q, 0.12, 0.6); p.scale.set(0.065, 0.085, 0.035); p.position.set(0.19 * q, 0.11, 0.655); g.add(e, p); } this.root.add(g); const sd = x * 3.1 + z; this.ents.push({ tick: () => { const hop = Math.max(0, Math.sin(this.t * 3.2 + sd)) * (o.hop ?? 0.18), br = Math.sin(this.t * 2 + sd) * 0.04; g.position.set(E.x, E.y + 0.55 * E.s + hop, E.z); g.scale.set(E.s * (1 - br), E.s * (1 + br), E.s * (1 - br)); g.rotation.y = o.yaw ?? Math.atan2(BEAR.value.x - E.x, BEAR.value.z - E.z); } }); return E;
  },
  /** 追来的灰：只在夜里往前涌，天一亮就睡着不动。追上了就得重来。tame() 以后停下来，谁也不咬 */
  gloom(z0, o = {}) {
    const S = { z: z0, v: 0, tame: false, w: o.w || 34, x: 0, y: 0 }, N = 3, G = [], ey = new THREE.Group(), lid = new THREE.Group(), R = this.rand; for (let j = 0; j < N; j++) { const k = new Kit(); for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * S.w, y = -7 + R() * 15 * (1 - Math.abs(x) / S.w * 0.7), r = 1.3 + R() * 1.7; k.add(geo.sphere(2), 'cotton', tint(['#6d6886', '#847e9c', '#5c5778'][(i + j) % 3], 0.85 + R() * 0.3), M(x, y, 1.5 + j * 1.6 + R() * 3, R() * 6, R() * 6, 0, r, r * 0.92, r), { ao: 0.2 }); } const g = k.build(false); G.push(g); this.root.add(g); }
    const fr = []; for (let i = 0; i < 9; i++) { const x = (i - 4) * S.w / 9.6 + (R() - 0.5) * 1.4, y = -1 + (i % 3) * 2.7 + R(), r = 1.25 + R() * 0.8, b = furry(new THREE.SphereGeometry(1, 18, 12), '#837d9b', { len: 0.16, den: 14, n: 7 }); b.scale.setScalar(r); b.position.set(x, y, 0.8); G[i % N].add(b); fr.push([x, y, r]); } for (const [x, y, r] of fr) for (const s of [-1, 1]) { const e = new THREE.Mesh(geo.sphere(1), white), p = new THREE.Mesh(geo.sphere(1), dark), l = new THREE.Mesh(new THREE.TorusGeometry(0.2 * r, 0.04 * r, 6, 10, PI), dark); e.scale.set(0.2 * r, 0.24 * r, 0.08); e.position.set(x + s * 0.36 * r, y + 0.16 * r, 0.8 - r * 1.03); p.scale.set(0.1 * r, 0.13 * r, 0.05); p.position.set(x + s * 0.35 * r, y + 0.13 * r, 0.8 - r * 1.1); l.position.set(x + s * 0.36 * r, y + 0.2 * r, 0.8 - r * 1.04); l.rotation.z = PI; ey.add(e, p); lid.add(l); } this.root.add(ey, lid); let snd = 0, k = 0;
    this.drive((t, dt) => { const p = this.p, night = this.world.phase === 1; if (!p) return; const live = !S.tame && night && !S.hold, w = live ? (o.v || 6.3) : 0; S.v += clamp(w - S.v, -dt * 14, dt * 7); S.z -= S.v * dt; if (!S.tame) { S.z = Math.min(S.z, p.z + 30); S.x += clamp(p.x - S.x, -dt * 3, dt * 3); S.y += clamp(p.y - S.y, -dt * 2.4, dt * 2.4); } if (live && (snd -= dt) < 0) { snd = 1.5; this.emit?.('gloom'); } if (!S.tame && p.z > S.z - 0.6 && this.game && !this.game.dead && !this.game.dev?.immune) { this.game.puff(p.x, p.y + 0.7, p.z, 24, { c: DUST, v: 4, up: 2, s: 0.34 }); this.game.die(); } });
    this.ents.push({ tick: dt => { k += ((this.world.phase === 1 ? 1 : 0) - k) * Math.min(1, dt * 5); const q = S.tame ? 0.35 : 1; G.forEach((g, j) => { g.position.set(S.x + Math.sin(this.t * 0.9 + j * 2) * 0.5, S.y + Math.sin(this.t * (S.tame ? 1 : 2.6 + k * 2) + j * 2.1) * 0.35 * (0.3 + k), S.z + j * 0.4); g.rotation.z = Math.sin(this.t * 0.8 + j) * 0.03; }); for (const g of [ey, lid]) { g.position.set(G[0].position.x, G[0].position.y, S.z); } ey.visible = k > 0.4; ey.scale.y = 1; lid.visible = !ey.visible; for (const g of [...G, ey, lid]) g.visible = g.visible !== false && !S.off; G.forEach(g => { g.visible = !S.off; }); if (S.off) ey.visible = lid.visible = false; } , reset: () => { if (!S.tame) { S.z = (this.game?.cp?.z ?? 0) + (o.back || 17); S.v = 0; } } }); return S;
  },

  // ---------- 双面布鱼 ----------
  /** 一块布，两条鱼：白天是话多的晴晴，夜里是话少的阿眠 */
  fish(x, y, z, yaw = 0, o = {}) {
    const G = new THREE.Group(), B = new THREE.Group(), side = [0, 1].map(n => { const g = new THREE.Group(), k = new Kit(), c = n ? '#51639f' : '#e2873a', c2 = n ? '#8fa2dc' : '#f6c56c', pat = n ? 'dots' : 'plaid', b = new THREE.SphereGeometry(0.5, 34, 22), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), t = clamp(0.5 - Z), q = 1 - Math.pow(t, 2.1) * 0.74; p.setXYZ(i, X * 0.78 * q, Y * 1.06 * q, Z * 1.55); } k.add(weld(b), pat, c, null, { size: 0.45, ao: 0.1 });
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, Z = Math.cos(a) * 0.74, t = clamp(0.5 - Z / 1.55), q = 1 - Math.pow(t, 2.1) * 0.74; k.add(geo.stitch(), 'thread', CREAM, M(0, Math.sin(a) * 0.545 * q, Z, a - PI / 2 + PI / 2, 0, 0, 0.5), { size: 0.3 }); }
      for (const s of [-1, 1]) { k.add(this.disc(0.125, 0.07, 0.025), 'button', n ? '#e8e0f0' : '#fff4dc', M(s * 0.315, 0.13, 0.4, 0, 0, PI / 2)); if (n) { k.add(geo.sphere(1), 'plain', '#2a2140', M(s * 0.345, 0.1, 0.41, 0, 0, 0, 0.035, 0.05, 0.05)); k.add(geo.rbox(0.05, 0.13, 0.27, 0.02, 1), 'felt', c, M(s * 0.345, 0.2, 0.4, -0.16, 0, 0)); } else { k.add(geo.sphere(1), 'plain', '#2a1c24', M(s * 0.352, 0.14, 0.415, 0, 0, 0, 0.03, 0.065, 0.065)); k.add(geo.sphere(1), 'glow', '#ffffff', M(s * 0.375, 0.165, 0.44, 0, 0, 0, 0.018)); } k.add(geo.sphere(1), 'felt', n ? '#a98fc8' : '#f28f7c', M(s * 0.31, -0.06, 0.45, 0, 0, 0, 0.025, 0.06, 0.08)); k.add(softBox(0.06, 0.34, 0.42, 0.025, 0.09), n ? 'stripe' : 'dots', c2, M(s * 0.42, -0.14, -0.02, 0.5, s * 0.5, s * 0.5), { size: 0.4 }); if (n) k.add(starGeo(1, 0.5, 0.2, 0.08), 'felt', '#f3e6b0', M(s * 0.325, -0.02, 0.02, 0, s * PI / 2, 0, 0.13, 0.13, 0.1)); else { k.add(this.disc(0.13, 0.05, 0.02), 'felt', '#fbe3a4', M(s * 0.335, -0.02, 0.02, 0, 0, PI / 2)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.add(geo.stitch(), 'thread', '#fbe3a4', M(s * 0.34, -0.02 + Math.sin(a) * 0.19, 0.02 + Math.cos(a) * 0.19, -a, 0, 0, 0.34), { size: 0.3 }); } } }
      k.add(softBox(0.07, 0.42, 0.62, 0.03, 0.12), n ? 'stripe' : 'dots', c2, M(0, 0.54, -0.04, -0.35, 0, 0), { size: 0.4 }); k.add(tube([[-0.07, -0.1, 0.735], [0, n ? -0.1 : -0.13, 0.76], [0.07, -0.1, 0.735]], 0.014, 8, 5), 'thread', '#5a2f34', null, { size: 0.2 }); g.add(k.build()); const T = new THREE.Group(), tk = new Kit(); for (const s of [-1, 1]) tk.add(softBox(0.1, 0.36, 0.66, 0.04, 0.12), n ? 'stripe' : 'dots', c2, M(0, s * 0.2, -0.28, s * 0.62, 0, 0), { size: 0.4 }); tk.add(geo.torus(1, 0.28, 16, 8), 'thread', CREAM, M(0, 0, 0, 0, 0, 0, 0.1, 0.12, 0.12), { size: 0.3 }); T.add(tk.build()); T.position.z = -0.7; g.add(T); g.tail = T; B.add(g); return g; }); side[1].rotation.z = 0; G.add(B); const hl = halo('#bcd0ff', 3.2, 0); G.add(hl); let turn = 0, ph = 0, face = 0;
    return this.pal2(G, x, y, z, yaw, o.s || 1.12, (E, dt) => { const w = this.world.phase; if (w !== ph) { ph = w; turn = 1; } if (turn > 0) turn = Math.max(0, turn - dt * 2.4); if (turn < 0.5) face = ph; side[0].visible = face === 0; side[1].visible = face === 1; const t = this.t, sp = E.path ? 11 : face ? 2.4 : 4.6, c = E.chat > 0 ? Math.sin(E.chat * 24) : 0; B.rotation.z = Math.sin(turn * PI) * PI * 0.5 * (turn > 0.5 ? 1 : -1); B.rotation.y = Math.sin(t * sp) * (E.path ? 0.16 : 0.07); B.rotation.x = c * 0.12 - E.fl * 0.05 + (face ? 0.06 : 0); for (const s of side) s.tail.rotation.y = Math.sin(t * sp - 1) * (0.32 + E.fl * 0.2); G.position.set(E.x, E.y + 1.15 + Math.sin(t * (face ? 1 : 1.7)) * 0.14, E.z); hl.material.opacity += ((face ? 0.3 : 0) - hl.material.opacity) * Math.min(1, dt * 4); });
  },
});
