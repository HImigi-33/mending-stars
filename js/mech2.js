// 第二、三关的机关与角色：会动的环、滑车、飞椅、钟绳、皮筋环、踩拍子的抽板，发条鼠；
// 潮汐、翻页垫、只在一面醒着的灰、追来的灰浪，双面布鱼。约定和 mech.js 一样：this.game 是主程序，会永久改变的东西登记到 this.mech。
import * as THREE from './vendor/three.js';
import { Collider } from './physics.js';
import { Level } from './level.js';
import { Kit, M, mat, toon, tex, geo, rrect, halo, furry, starGeo, BEAR, TIME } from './art.js';
import { tube, lathe, softBox, weld, nf, tint } from './props.js';

const TAU = Math.PI * 2, PI = Math.PI, v = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = x => { x = clamp(x); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const WOOD = '#b07c4e', BRASS = '#d9b25e', CREAM = '#efe2c6', T307 = [(3 + 7 / 60) / 12 * TAU, 7 / 60 * TAU];
/** 一拍：先「嘀」后「嗒」 */
export const BEAT = 1.5;
/** 玩具的碰撞，每块的写法见 level.js 的 bulk */
const TOY = {
  soldier: [[0, 0, 0.5, 0.42, 0, 2.76]],
  duck: [[0, -0.05, 0.5, 0.68, 0, 1.32], [0, 0.44, 0.32, 0.36, 1, 1.82]],
  horse: [[0, 0, 0.44, 0.92, 0, 1.76, 0.3], [0, 0.78, 0.26, 0.34, 1.3, 2.3], [0, 1.16, 0.22, 0.42, 2.05, 2.55]],
  train: [[0, 0, 0.6, 2.66, 0, 1.1, 0.12], [0, 1.45, 0.5, 0.3, 1, 2, 0.1], [0, 2.2, 0.42, 0.46, 1, 1.52, 0.1], [0, 0, 0.4, 0.4, 1, 1.7], [0, -1.9, 0.4, 0.4, 1, 1.7]],
};
const near = (x, z, r) => Math.hypot(BEAR.value.x - x, BEAR.value.z - z) < r;

Object.assign(Level.prototype, {
  // ---------- 会动的环 ----------
  /** pos(t, dt) 给出环的位置。挂着的人跟着走，像坐在车里一样会晃；松手时带着环的速度飞出去 */
  ring2(x, y, z, pos, o = {}) {
    const h = this.hook(x, y, z, o.top ?? 0), S = { x: 0, y: 0, z: 0, held: false }; h.at = S; this.drive((t, dt) => {
      const q = pos(t, dt, h), p = this.p, on = p?.hook === h; let dx = q[0] - h.x, dy = q[1] - h.y, dz = q[2] - h.z; if (dx * dx + dy * dy + dz * dz > 1) dx = dy = dz = 0; const X = dx / dt, Y = dy / dt, Z = dz / dt;
      if (on) { p.x += dx; p.y += dy; p.z += dz; const f = S.held ? [S.x, S.y, S.z] : [0, 0, 0]; p.vx -= X - f[0]; p.vy -= Y - f[1]; p.vz -= Z - f[2]; S.held = true; } else if (S.held) { S.held = false; if (p && !p.ground && !p.ledge) { p.vx += S.x; p.vy += Math.max(0, S.y); p.vz += S.z; } }
      h.x = q[0]; h.y = q[1]; h.z = q[2]; S.x = X; S.y = Y; S.z = Z;
    }); this.ents.push({ tick: () => { h.g.position.set(h.x, h.y, h.z); } }); return h;
  },
  /** 先收起来的环：放下来才挂得上 */
  folded(x, y, z, up = 7, o = {}) { const h = this.hook(x, y, z, o.top ?? 30), S = { h, k: 0, on: false }; this.arm(h, false); S.open = q => { if (S.on) return; S.on = true; if (q) S.k = 1; else this.emit?.('creak'); this.arm(h, true); }; this.ents.push({ tick: dt => { if (S.on) S.k = Math.min(1, S.k + dt * 0.9); h.g.position.y = y + (1 - ss(S.k)) * up; } }); return S; },
  /** 让一只环能挂 / 不能挂 */
  arm(h, on) { const H = this.world.hooks, i = H.indexOf(h); if (on && i < 0) H.push(h); else if (!on && i >= 0) { H.splice(i, 1); h.hot = false; if (this.p?.hook === h) this.p.release(false); } },
  /** 滑车：环挂在绳上，有人挂上去就沿着绳子跑，到头一顿，人就甩出去了；没人了自己溜回来 */
  cart(a, b, o = {}) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), S = { s: o.s || 0, v: 0, idle: 9, len }, sag = o.sag ?? Math.min(1.6, len * 0.03), at = s => [lerp(a[0], b[0], s), lerp(a[1], b[1], s) - Math.sin(s * PI) * sag, lerp(a[2], b[2], s)], hz = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, ux = (b[0] - a[0]) / hz, uz = (b[2] - a[2]) / hz, c = o.c || '#a8323e';
    const h = S.h = this.ring2(...a, (t, dt) => { const on = this.p?.hook === S.h && S.live !== false; S.idle = on ? 0 : S.idle + dt; const want = on ? (o.v || 9.5) : S.idle > (o.wait ?? 0.9) ? -(o.back || 9) : 0; S.v += clamp(want - S.v, -dt * 16, dt * (o.acc || 9)); S.s = clamp(S.s + S.v * dt / len); if (S.s <= 0 && S.v < 0 || S.s >= 1 && S.v > 0) { if (S.v > 3) this.emit?.('clack'); S.v = 0; } if (on && S.v > 1) { if ((S.cl = (S.cl || 0) - dt * S.v) < 0) { S.cl = 2.2; this.emit?.('roll'); } } return at(S.s); }, { top: 0 });
    const k = new Kit(); for (const s of [-1, 1]) { k.add(this.disc(0.3, 0.16, 0.05), 'metal', BRASS, M(ux * s * 0.42, 1.12, uz * s * 0.42, PI / 2, 0, Math.atan2(uz, ux))); k.add(geo.cyl(8), 'plain', '#6a4634', M(ux * s * 0.42, 1.12, uz * s * 0.42, PI / 2, 0, Math.atan2(uz, ux), 0.09, 0.3, 0.09)); } k.add(geo.rbox(1.2, 0.18, 0.1, 0.05, 1), 'wood', WOOD, M(0, 0.92, 0, 0, -Math.atan2(uz, ux), 0)); const body = k.build(); this.root.add(body); this.ents.push({ tick: () => body.position.set(h.x, h.y, h.z), reset: () => { S.s = o.s || 0; S.v = 0; S.idle = 9; } });
    this.cord([a[0] - ux * 1.6, a[1] + 1.42, a[2] - uz * 1.6], [b[0] + ux * 1.6, b[1] + 1.42, b[2] + uz * 1.6], o.rope || '#e0c890', 0.07, sag, Math.max(28, len | 0));
    // 终点的横梁放在车头完全停稳的位置以外；承重绳的弧线和滑车行程不变。
    if (o.overrun) this.cord([b[0] + ux * 1.6, b[1] + 1.42, b[2] + uz * 1.6], [b[0] + ux * o.overrun, b[1] + 1.42, b[2] + uz * o.overrun], o.rope || '#e0c890', 0.07, 0, 4);
    for (const [q, e] of [[a, -1.8], [b, o.overrun || 1.8]]) if (o.poles !== false && !(o.poles === 'a' && e > 0) && !(o.poles === 'b' && e < 0)) this.gallows(q[0] + ux * e, q[1] + 1.42, q[2] + uz * e, Math.atan2(ux, uz), c, o.w || 2.3); return S;
  },
  /** 末班缆车。空车在屋檐旁等，最后一程把滑车的活动挂环接在车尾 */
  tram(pts, o) {
    // 车顶半宽 3.05 米，斜着进站时车头比车尾早 4.48 米经过门架。
    const tail = this.cart(pts.at(-1), o.to, { c: '#a8323e', v: 15, acc: 7, sag: 3, w: 6.7, overrun: 5.2 });
    const S = { tail, h: tail.h, s: 0, v: 0, dock: false }, k = new Kit(), red = '#b8303d', dist = [0], h = tail.h;
    this.arm(h, false);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]; dist.push(dist[i - 1] + Math.hypot(...a.map((v, j) => v - b[j])));
      this.cord([a[0], a[1] + 1.42, a[2]], [b[0], b[1] + 1.42, b[2]], '#e0c890', 0.065, 0, 20);
    }
    const box = (x, y, z, w, d, l, pat, c) => k.add(geo.rbox(w, d, l, 0.08, 2), pat, c, M(x, y, z));
    box(0, -1.65, -2.4, 5.7, 1.22, 3.8, 'wood', red); box(0, -2.18, -2.4, 5.8, 0.15, 3.9, 'metal', BRASS);
    box(0, 0.87, -2.4, 6.1, 0.36, 4.16, 'stripe', red); box(0, 0.66, -2.4, 6, 0.16, 4.08, 'wood', CREAM);
    box(0, 0, -4.18, 5.6, 2, 0.16, 'glow', '#ffbb62');
    for (const i of [-1.5, -0.5, 0.5, 1.5]) box(i * 1.82, -0.22, -0.62, 0.2, 1.82, 0.2, 'wood', WOOD);
    for (const j of [-1, 1]) {
      box(j * 2.7, -0.2, -4.1, 0.22, 1.8, 0.22, 'wood', WOOD);
      k.add(geo.sphere(1), 'glow', '#ffdb78', M(j * 2.3, -1.64, -0.45, 0, 0, 0, 0.21));
    }
    for (let i = -1; i <= 1; i++) {
      const toy = new Kit(); this.drawToy(toy, 'soldier', ['#c83948', '#286282', '#31806b'][i + 1]);
      const m = M(1.82 * i, -2.12, -1.36, 0.13, -i * 0.12, 0, 0.91);
      for (const [name, list] of toy.b) for (const shape of list) { shape.applyMatrix4(m); (k.b.get(name) || k.b.set(name, []).get(name)).push(shape); }
      box(1.82 * i, -0.2, -2.12, 1.75, 1.75, 0.12, 'glow', '#ffcf88');
    }
    const car = k.build(); this.root.add(car); S.car = car;
    // 小兵从窗台上伸出手，一路给小熊打气
    const arms = [-1, 0, 1].map(i => {
      const kit = new Kit(); kit.add(geo.cyl(8), 'felt', red, M(0, 0.33, 0, 0, 0, 0, 0.1, 0.66, 0.1)); kit.add(geo.sphere(1), 'felt', CREAM, M(0, 0.72, 0, 0, 0, 0, 0.15));
      const arm = kit.build(); arm.position.set(i * 1.82 + 0.36, -0.86, -0.75); car.add(arm); return arm;
    });
    this.ents.push({ tick: () => arms.forEach((arm, i) => { arm.rotation.z = -0.42 + Math.sin(7 * this.t + i) * 0.48; }) });
    const end = dist.at(-1), target = p => {
      if (p.z < -248 && p.y > 22) return end;
      const z = Math.max(-263, Math.min(-30, p.z - 30));
      const j = pts.findIndex(q => q[2] <= z); if (j < 1) return 0;
      return lerp(dist[j - 1], dist[j], (z - pts[j - 1][2]) / (pts[j][2] - pts[j - 1][2]));
    };
    const locate = () => {
      if (S.dock) { car.position.set(h.x, h.y, h.z); return; }
      const j = Math.max(1, dist.findIndex(d => d >= S.s)), f = (S.s - dist[j - 1]) / (dist[j] - dist[j - 1]);
      car.position.set(...pts[j].map((v, i) => lerp(pts[j - 1][i], v, f)));
    };
    const reset = () => {
      const cp = this.game.cp; S.s = target(cp); S.v = 0; S.dock = cp.z < -248 && cp.y > 22;
      if (cp.z < -370) { S.dock = true; tail.s = 1; tail.idle = -1e6; h.x = o.to[0]; h.y = o.to[1]; h.z = o.to[2]; }
      this.arm(h, S.dock); locate(); o.rest(cp);
    };
    locate(); this.ents.push({ reset }); this.mem(() => 1, reset);
    this.drive((t, dt) => {
      const p = this.p; if (!p) return;
      if (!S.dock) {
        const left = Math.max(0, target(p) - S.s);
        S.v += clamp(Math.min(10, left * 3) - S.v, -dt * 15, dt * 12);
        S.s = Math.min(end, S.s + Math.min(left, S.v * dt)); if (end - S.s < 0.05) S.s = end;
        if (p.z < -247 && p.y > 22 && (S.s === end || p.ground && p.y >= 26)) { S.s = end; S.dock = true; this.arm(h, true); }
      }
      locate();
      if (!S.rang && Math.hypot(car.position.x - p.x, car.position.z - p.z) < 27) { S.rang = true; this.emit?.('bell3'); this.after(0.26, () => this.emit?.('bell3')); if (!S.dock) o.near(); }
      if (p.hook === h && !S.held) { o.board(S.caught); S.caught = true; } S.held = p.hook === h;
    });
    this.mem(() => (S.rang ? 1 : 0) + (S.caught ? 2 : 0), n => { S.rang = n & 1; S.caught = n & 2; if (S.caught) { this.game.wind0 = this.game.snd.layer = 1; this.game.setSky('sky2'); } });
    return S;
  },
  /** 立在谷底的木门架，横梁上拴绳子 */
  gallows(x, y, z, yaw, c = '#a8323e', w = 2.3) { const cx = Math.cos(yaw), sx = Math.sin(yaw); for (const s of [-1, 1]) this.stem(x + cx * s * w, y + 0.4, z - sx * s * w, 0.17, '#b98d5a'); this.deco(x, y, z, k => { k.add(geo.cyl(12), 'wood', '#b98d5a', M(0, 0, 0, 0, 0, PI / 2, 0.14, w * 2 + 0.7, 0.14)); for (const s of [-1, 1]) { k.add(geo.torus(1, 0.05, 20, 8), 'thread', c, M(s * w, 0, 0, 0, PI / 2, 0, 0.21), { size: 0.3 }); k.add(geo.sphere(2), 'button', c, M(s * w, 0.55, 0, 0, 0, 0, 0.24)); } }, yaw); },
  /** 飞椅：柱子顶上伸出几条臂，臂梢挂着环，绕着转。w() 是转速，正数逆时针（从上面看） */
  whirl(x, y, z, r, n, w, o = {}) {
    const S = { a: o.off || 0, v: 0, hs: [] }, c = o.c || this.pick(), H = o.H ?? 2.6, bob = o.bob || (() => 0); this.drive((t, dt) => { const q = typeof w === 'function' ? w() : w; S.v += clamp(q - S.v, -dt * 0.7, dt * 0.9); S.a += S.v * dt; S.y = bob(t); });
    for (let i = 0; i < n; i++) S.hs.push(this.ring2(x + Math.sin(S.a + i / n * TAU) * r, y, z + Math.cos(S.a + i / n * TAU) * r, () => { const a = S.a + i / n * TAU; return [x + Math.sin(a) * r, y + (S.y || 0), z + Math.cos(a) * r]; }, { top: H - 0.7 }));
    const k = new Kit(), P = this.pal.colors; k.add(lathe([[0, 1.5], [r * 0.16, 1.2], [r * 0.52, 0.42], [r * 0.56, 0.1], [r * 0.5, 0.04], [0, 0.1]], 36), 'stripe', c, M(0, H, 0), { ao: 0.2, size: 0.8 }); k.add(geo.sphere(2), 'button', BRASS, M(0, H + 1.7, 0, 0, 0, 0, 0.3)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add(geo.sphere(1), 'glow', ['#ffcf86', '#ff9a8a', '#ffe9b0'][i % 3], M(Math.sin(a) * r * 0.55, H + 0.06, Math.cos(a) * r * 0.55, 0, 0, 0, 0.13)); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU; k.add(geo.rbox(0.2, 0.2, r, 0.06, 1), 'wood', WOOD, M(Math.sin(a) * r / 2, H, Math.cos(a) * r / 2, 0, a, 0)); k.add(tube([[Math.sin(a) * r * 0.1, H + 1.3, Math.cos(a) * r * 0.1], [Math.sin(a) * r * 0.55, H + 0.75, Math.cos(a) * r * 0.55], [Math.sin(a) * r, H + 0.1, Math.cos(a) * r]], 0.035, 10, 5), 'thread', '#e0c890', null, { size: 0.3 }); k.add(this.btnGeo(), 'button', P[i % P.length], M(Math.sin(a) * r, H + 0.12, Math.cos(a) * r, 0, 0, 0, 0.28)); } const g = k.build(); g.position.set(x, y, z); this.root.add(g); this.ents.push({ tick: () => { g.rotation.y = S.a; g.position.y = y + (S.y || 0); } });
    this.world.colliders.push(new Collider({ x, y: y + H, z, hx: 0.42, hz: 0.42, r: 0.42, h: y + H + 34, noGrab: true })); this.stem(x, y + H, z, 0.4, o.pole || '#b98d5a'); if (o.pole !== false) this.deco(x, 0, z, q => { for (let i = 0; i < 8; i++) q.add(geo.torus(1, 0.08, 24, 8), 'thread', i % 2 ? CREAM : c, M(0, y + H - 0.8 - i * 0.7, 0, PI / 2 + 0.2, 0, 0, 0.42), { size: 0.3 }); }); return S;
  },
  /** 钟声扫过的地方亮六秒，再用两秒暗下去。只画针脚，不给每块板子加灯 */
  echo(x, y, z, o = {}) {
    const S = this.R.sound, waves = S.waves;
    let w = waves.find(q => !q.mesh.visible);
    if (!w) {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.977, 1, 80), new THREE.MeshBasicMaterial({ color: '#ffda81', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      mesh.rotation.x = -PI / 2; this.root.add(mesh); waves.push(w = { mesh });
    }
    Object.assign(w, { x, y, z, r: 0, speed: o.speed || 10, reach: o.reach || 30 });
    w.mesh.position.set(x, y, z); w.mesh.visible = true; w.mesh.scale.setScalar(0.01);
    this.game.puff(x, y, z, 16, { c: ['#ffda79', '#fff2c1'], v: 6, up: 1.5, life: 1, s: 0.16 });
  },
  chimes() {
    const S = this.R.sound = { points: [], waves: [], caps: [] }, points = S.points;
    const add = (x, y, z, yaw, roll = 0, floor = null) => points.push({ x, y, z, yaw, roll, floor, left: 0 });
    S.gear = (x, y, z, r) => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; add(x - Math.sign(x) * 0.54, y + Math.sin(a) * r, z + Math.cos(a) * r, PI / 2, a + PI / 2); } };
    S.cap = (x, z, s, halo) => {
      S.caps.push({ x, z, halo, left: 0 });
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10; add(x + Math.sin(a) * 0.6 * s, 0.84 * s, z + Math.cos(a) * 0.6 * s, a); }
    };
    S.finish = () => {
      for (const c of this.world.colliders) {
        if (c.y >= 32 || c.hx < 1.2 || c.hz < 1.2 || c.h > 3.1) continue;
        const edge = this.R.lift === c ? c : null;
        for (const [x, z, nx, nz] of rrect(c.hx - 0.13, c.hz - 0.13, Math.max(0.05, c.r - 0.13), 0.72))
          add(c.x + x, edge ? 0.075 : c.y + 0.075, c.z + z, Math.atan2(nx, nz), 0, edge);
      }
      // 门洞两边和地板中央也缝一串，铃声走过时能看见方向
      for (let z = 2; z >= -43; z -= 0.78) for (const x of [-2.8, 2.8]) add(x, 0.06, z, PI / 2);
      const dots = new THREE.InstancedMesh(geo.stitch().clone(), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), points.length);
      dots.frustumCulled = false; dots.count = 0; this.root.add(dots);
      const hue = new THREE.Color(), warm = new THREE.Color('#ffce76'), faint = new THREE.Color('#82cdff'), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = v(), scale = v(1.9, 1.8, 1.8);
      const clear = () => { for (const w of S.waves) w.mesh.visible = false; for (const a of [...points, ...S.caps]) a.left = 0; };
      this.ents.push({ reset: clear, tick: dt => {
        const p = this.p; if (!p) return;
        for (const w of S.waves) if (w.mesh.visible) {
          const prev = w.r; w.r = Math.min(w.reach, w.r + dt * w.speed); w.mesh.scale.setScalar(Math.max(0.01, w.r)); w.mesh.material.opacity = Math.min(0.86, (w.reach - w.r) / 5);
          const hit = (a, y) => { const d = Math.hypot(a.x - w.x, y - w.y, a.z - w.z); if (d <= w.r && d >= prev - 0.06) a.left = 8; };
          for (const a of points) hit(a, a.y + (a.floor?.y || 0));
          for (const a of S.caps) hit(a, 1);
          if (w.r >= w.reach) w.mesh.visible = false;
        }
        let n = 0;
        for (const a of points) {
          const y = a.y + (a.floor?.y || 0), k = this.R.litAll ? 1 : clamp((a.left -= dt) / 2);
          if (!k && (a.x - p.x) ** 2 + (a.z - p.z) ** 2 + (y - p.y) ** 2 > 16) continue;
          hue.copy(faint).multiplyScalar(0.18).lerp(warm, k).multiplyScalar(1 + 2 * k);
          dots.setColorAt(n, hue); dots.setMatrixAt(n++, m.compose(pos.set(a.x, y, a.z), q.setFromEuler(e.set(0, a.yaw, a.roll)), scale));
        }
        dots.count = n; if (n) dots.instanceColor.needsUpdate = dots.instanceMatrix.needsUpdate = true;
        for (const a of S.caps) a.halo.material.opacity = 0.05 + 0.72 * (this.R.litAll ? 1 : clamp((a.left -= dt) / 2));
      } });
    };
    return S;
  },
  /** 钟绳：挂上去，绳子被身子坠下来，到底就「当——」。fn(n) 每响一次叫一次 */
  pull(x, y, z, drop, fn, o = {}) {
    const S = { s: 0, n: 0, hit: false, left: 0, k: 0 }; let ring = 0; S.h = this.ring2(x, y, z, (t, dt) => { const on = this.p?.hook === S.h; S.v = (S.v || 0) + ((on ? drop * 1.15 : -drop * 0.7) - (S.v || 0)) * Math.min(1, dt * 5); S.s = clamp(S.s + S.v * dt / drop); if (S.s >= 1 && on && !S.hit) { S.hit = true; S.n++; S.left = o.dur || 0; ring = 1; this.emit?.(o.note || 'bell'); if (o.bell) this.game?.puff(o.bell[0], o.bell[1] - 1, o.bell[2], 14, { c: ['#ffe9a8', '#fff3c4'], v: 5, up: 1, s: 0.12, life: 0.9 }); fn?.(S.n); } if (!on) { S.hit = false; if (S.left > 0) S.left -= dt; } S.k = S.left > 0 ? 1 : 0; return [x, y - S.s * drop, z]; }, { top: o.top ?? 14 });
    const k = new Kit(); for (let i = 0; i < 4; i++) k.add(geo.sphere(1), 'thread', o.c || '#a8323e', M(0, 0.95 + i * 0.16, 0, 0, 0, 0, 0.2 - i * 0.025, 0.14, 0.2 - i * 0.025), { size: 0.25 }); k.add(lathe([[0.02, 0], [0.16, -0.1], [0.24, -0.62], [0.02, -0.6]], 12), 'thread', o.c || '#a8323e', M(0, -0.55, 0), { size: 0.3 }); const tas = k.build(); this.root.add(tas); this.ents.push({ tick: () => tas.position.set(S.h.x, S.h.y, S.h.z), reset: () => { S.s = 0; S.v = 0; } });
    if (o.bell) { const b = new Kit(), [bx, by, bz, bs = 1] = o.bell; b.add(lathe([[0, 0], [0.34, -0.04], [0.62, -0.3], [0.78, -0.95], [0.96, -1.5], [1.24, -1.78], [1.2, -1.9], [1.02, -1.84], [0.7, -1.2], [0, -0.3]], 40), 'metal', BRASS, null, { ao: 0.15 }); b.add(geo.torus(1, 0.035, 48, 8), 'thread', o.c || '#a8323e', M(0, -1.32, 0, PI / 2, 0, 0, 0.92), { size: 0.4 }); b.add(geo.torus(0.24, 0.07, 20, 8), 'metal', BRASS, M(0, 0.18, 0)); b.add(geo.sphere(2), 'metal', '#8a6238', M(0, -1.86, 0, 0, 0, 0, 0.26)); const G = b.build(); G.position.set(bx, by, bz); G.scale.setScalar(bs); this.root.add(G); let a = 0, w = 0; const hl = halo('#ffd58a', 9 * bs, 0); hl.position.set(bx, by - bs, bz); this.root.add(hl); this.ents.push({ tick: dt => { if (ring === 1) { w = 5; ring = 0.99; } ring *= Math.exp(-dt * 0.8); w += (-26 * a - 0.9 * w) * dt; a += w * dt; G.rotation.x = a * 0.4; hl.material.opacity = ring > 0.02 ? ring * 0.7 : 0; } }); } return S;
  },
  /** 皮筋环：先把人拽到跟前，再「嘣」地弹到 to 去，路上走 T 秒 */
  sling(x, y, z, to, T, o = {}) {
    const S = { t: 0, n: 0, st: 0 }, c = o.c || '#d0607a', dx = to[0] - x, dz = to[2] - z, l = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz), h = S.h = this.hook(x, y, z, 0); let sx, sy, sz, l1 = l;
    this.drive((t, dt) => { const p = this.p; if (p?.hook === h) { if (!S.on) { S.on = true; S.t = 0; sx = p.x; sy = p.y; sz = p.z; } S.t += dt; const k = ss(S.t / 0.3), bx = x - dx / l * 1.5 * k, bz = z - dz / l * 1.5 * k; S.st = k; p.x = lerp(sx, bx, k); p.y = lerp(sy, y - 1.9, k); p.z = lerp(sz, bz, k); p.vx = p.vy = p.vz = 0; p.yaw = yaw; if (S.t > 0.46) { S.on = false; S.n++; p.hook = null; p.refresh(); p.rising = false; p.dive = false; p.vx = (to[0] - p.x) / T; p.vz = (to[2] - p.z) / T; p.vy = (to[1] - p.y) / T + 15 * T; p.cx = p.vx; p.cz = p.vz; p.lock = 0.25; S.fly = T + 0.3; l1 = Math.hypot(p.vx, p.vz) * T; p.emit('unhook'); this.emit?.('sling'); this.game?.puff(p.x, p.y + 0.6, p.z, 12, { v: 4, vx: -p.vx * 0.2, vz: -p.vz * 0.2, up: 1, s: 0.16 }); } } else { S.on = false; S.st *= Math.exp(-dt * 14); } if (S.fly > 0) { S.fly -= dt; if (!p || p.ground || p.ledge || p.hook) S.fly = 0; else { const e = p.vx * dx / l + p.vz * dz / l - l1 / T; if (e > 0) { p.vx -= e * dx / l; p.vz -= e * dz / l; } } } });
    // 两根桩子绷着一条皮筋，环拴在中间：一看就知道往哪边弹
    const cx = Math.cos(yaw), sn = Math.sin(yaw), w = 1.9; for (const s of [-1, 1]) this.stem(x + cx * s * w, y + 1.3, z - sn * s * w, 0.15, '#b98d5a'); this.deco(x, y, z, k => { for (const s of [-1, 1]) { k.add(geo.sphere(2), 'button', c, M(s * w, 1.45, 0, 0, 0, 0, 0.27)); k.add(geo.torus(1, 0.12, 20, 8), 'plain', c, M(s * w, 0.72, 0, PI / 2, 0, 0, 0.2)); } }, yaw);
    const bm = toon({ color: c, roughness: 0.5 }, 0.3), B = [-1, 1].map(() => { const m = new THREE.Mesh(geo.cyl(8), bm); m.castShadow = true; this.root.add(m); return m; }), up = v(0, 1, 0), A = v(), C = v(); this.ents.push({ tick: () => { const st = S.st * 1.5 + Math.sin(this.t * 30) * 0.12 * (S.st > 0.02 && !S.on ? S.st : 0); h.g.position.set(x - dx / l * st, y - S.st * 0.8, z - dz / l * st); B.forEach((m, i) => { const s = i * 2 - 1; A.set(x + cx * s * w, y + 0.72, z - sn * s * w); C.copy(h.g.position); C.y += 0.72 * (1 - S.st * 0.5); const L = A.distanceTo(C); m.position.copy(A).add(C).multiplyScalar(0.5); m.scale.set(0.09, L, 0.09); m.quaternion.setFromUnitVectors(up, C.sub(A).normalize()); }); } }); return S;
  },
  /** 气球上吊着一只环：有人挂着就慢慢往上飘，没人了再落回来 */
  floatRing(x, y, z, up, s, c, o = {}) {
    const S = { s: 0, v: 0 }; S.h = this.ring2(x, y, z, (t, dt) => { const on = this.p?.hook === S.h; S.v += clamp((on ? (o.v || 3.2) : -1.8) - S.v, -dt * 5, dt * 3.4); S.s = clamp(S.s + S.v * dt, 0, up); if (S.s <= 0 && S.v < 0 || S.s >= up && S.v > 0) S.v = 0; return [x + Math.sin(t * 0.7 + z) * 0.25 + (o.dx || 0) * S.s / (up || 1), y + S.s, z + (o.dz || 0) * S.s / (up || 1)]; }, { top: 0 });
    const k = new Kit(), K0 = this.chunks; this.chunks = new Map(); this.balloon(0, 0, 0, s, c); for (const q of this.chunks.values()) for (const [m, l] of q.b) for (const g of l) { (k.b.get(m) || k.b.set(m, []).get(m)).push(g); } this.chunks = K0; const g = k.build(), yb = s * 1.6 + 1.2; this.root.add(g); for (const e of [-1, 1]) k.add(tube([[e * 0.15 * s, yb - 1.9 * s, 0], [0, 0.7, 0]], 0.03, 4, 4), 'thread', '#e0c890'); const g2 = k.build(); this.root.add(g2); this.ents.push({ tick: () => { g.position.set(S.h.x, S.h.y + yb, S.h.z); g2.position.set(S.h.x, S.h.y, S.h.z); g.rotation.y = this.t * 0.1; }, reset: () => { S.s = S.v = 0; } }); return S;
  },

  // ---------- 踩拍子 ----------
  /** 停住的大钟里，秒针还在原地一抽一抽：每一拍响一声 */
  ticking(x, y, z, r) { let n = -1; this.drive(t => { const q = Math.floor(t / BEAT); if (q !== n) { n = q; const p = this.p; if (p && Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.abs(p.y - y) < r) this.emit?.(q % 2 ? 'tock' : 'tick2'); } }); },
  /** 一格一格走的齿轮 */
  stepGear(x, y, z, r, per, o = {}) { return this.gear(x, y, z, r, 0, { ...o, move: t => [0, 0, 0, (Math.floor(t / BEAT) + ss((t % BEAT) / 0.24)) * per + (o.a0 || 0)] }); },
  /** 抽板：嘀的时候这一排伸出来，嗒的时候那一排伸出来。(x,y,z) 是伸出来以后的位置，(ix,iz) 指回墙里 */
  tock(x, y, z, w, d, par, ix, iz, o = {}) {
    const len = o.len || (ix ? w : d) + 0.55, c = o.c || (par ? '#1f6e70' : '#a8323e'), out = t => { const u = (t % BEAT) / 0.2, n = Math.floor(t / BEAT) % 2; return n === par ? ss(u) : 1 - ss((t % BEAT - 0.02) / 0.2); };
    const q = this.place(x, y, z, { hx: w / 2, hz: d / 2, h: 0.7, r: 0.12 }, k => { k.add(geo.rbox(w, 0.7, d, 0.14, 2), 'wood', c, M(0, -0.35, 0), { ao: 0.2 }); k.add(geo.rbox(w - 0.5, 0.06, d - 0.5, 0.02, 1), 'felt', par ? '#cfe3dc' : '#f0d8c4', M(0, 0.0, 0)); k.add(geo.torus(1, 0.05, 28, 8), 'metal', BRASS, M(0, 0.02, 0, PI / 2, 0, 0, Math.min(w, d) * 0.28)); if (par) k.add(geo.rbox(0.16, 0.05, Math.min(w, d) * 0.34, 0.02, 1), 'metal', BRASS, M(0, 0.03, 0)); else k.add(geo.sphere(1), 'metal', BRASS, M(0, 0.02, 0, 0, 0, 0, 0.16, 0.05, 0.16)); }, { move: t => { const k = 1 - out(t); return [ix * len * k, 0, iz * len * k]; } }); q.out = () => out(this.game?.clock ?? 0); let was = false; this.drive(() => { const p = this.p, on = p?.ground === q; if (was && !on && !p.ground) { p.vx -= p.cx; p.vz -= p.cz; p.cx = p.cz = 0; } was = on; }); return q; // 起跳时不带着板子抽动的那一下，免得被甩出去
  },

  // ---------- 钟 ----------
  /** 钟面。停在三点零七分；C.go() 走一圈，又缩回三点零七分；C.free=true 以后才真的往前走 */
  dial(x, y, z, r, o = {}) {
    const yaw = o.yaw || 0, C = { t: -1, free: false, m: T307[1], h: T307[0], x, y, z }, flat = o.flat ? -PI / 2 : 0, hc = o.hand || '#6a4a3a'; const g = new THREE.Group(), k = new Kit(); k.add(this.disc(r, 0.5, 0.12), 'felt', '#fff1d4', M(0, 0, -0.1, PI / 2)); k.add(geo.torus(1, 0.07, 60, 10), 'metal', BRASS, M(0, 0, 0.12, 0, 0, 0, r)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = i % 3 === 0; k.add(this.btnGeo(), 'button', b ? '#1f6e70' : '#a8323e', M(Math.sin(a) * r * 0.8, Math.cos(a) * r * 0.8, 0.2, PI / 2, 0, 0, r * (b ? 0.085 : 0.05))); } g.add(k.build());
    const hand = (l, w, zz) => { const q = new Kit(); q.add(geo.rbox(w, l, 0.12, 0.04, 1), 'wood', hc, M(0, l * 0.42, zz)); q.add(geo.cone(12), 'wood', hc, M(0, l * 0.96, zz, 0, 0, 0, w * 1.1, l * 0.16, 0.08)); const G = q.build(); g.add(G); return G; }, mh = hand(r * 0.74, r * 0.05, 0.36), hh = hand(r * 0.5, r * 0.075, 0.28), cp = new Kit(); cp.add(geo.cyl(20), 'metal', BRASS, M(0, 0, 0.4, PI / 2, 0, 0, r * 0.07, 0.24, r * 0.07)); g.add(cp.build()); g.position.set(x, y, z); g.rotation.set(flat, yaw, 0); this.root.add(g);
    C.go = quiet => { C.t = quiet ? 9 : 0; }; this.ents.push({ tick: dt => { if (C.free) { C.v = Math.min(C.top || 1.2, (C.v || 0) + dt * 0.8); C.m += C.v * dt; C.h += C.v * dt / 12; } else if (C.t >= 0) { C.t += dt; const u = C.t < 2.6 ? ss(C.t / 2.4) : 1, back = C.t > 3.1 ? ss((C.t - 3.1) / 0.25) : 0; C.m = T307[1] + u * TAU; C.h = T307[0] + u * TAU / 12 * (1 - back) + (back > 0 && back < 1 ? Math.sin(back * PI) * -0.1 : 0); if (C.t > 3.1 && !C.fl) { C.fl = 1; this.emit?.('tock'); } if (C.t > 3.6) { C.t = -1; C.fl = 0; } } else { const u = this.t % BEAT; C.m = T307[1] + (u < 0.16 ? Math.sin(u / 0.16 * PI) * 0.05 : 0); } mh.rotation.z = -C.m; hh.rotation.z = -C.h; } }); C.g = g; return C;
  },
  /** 街灯钟：木柱子顶着一只圆钟 */
  streetClock(x, y, z, yaw = 0, o = {}) { const H = o.H || 6.4, r = o.r || 1.7; this.deco(x, y, z, k => { k.add(lathe([[0, 0], [0.9, 0], [0.95, 0.2], [0.7, 0.5], [0.36, 0.9], [0.24, 1.4], [0.22, H - r], [0.4, H - r + 0.1]], 24), 'wood', '#8a4a34', null, { ao: 0.2 }); for (let i = 0; i < 5; i++) k.add(geo.torus(1, 0.09, 22, 8), 'thread', '#d3922c', M(0, 1.4 + i * 0.12, 0, PI / 2, 0, 0, 0.26), { size: 0.3 }); k.add(this.disc(r * 1.12, 0.8, 0.2), 'wood', '#8a4a34', M(0, H, -0.35, PI / 2)); k.add(lathe([[r * 0.7, 0], [r * 0.5, 0.28], [0.16, 0.5], [0, 0.9]], 24), 'shingle', '#a8323e', M(0, H + r * 1.02, -0.35)); }, yaw); this.world.colliders.push(new Collider({ x, y: y + H + r, z, hx: 0.5, hz: 0.5, r: 0.5, h: H + r, noGrab: true })); return this.dial(x + Math.sin(yaw) * 0.12, y + H, z + Math.cos(yaw) * 0.12, r, { yaw }); },
  /** 发条钥匙：扑三下拧到头。拧紧了就不再动，fn(quiet) */
  key(x, y, z, fn, o = {}) {
    const N = o.n || 2, K = { x, y, z, n: 0, done: false, cool: 0, a: 0, to: 0 }, c = o.c || '#d3922c', col = new Collider({ x, y: y + 1.9, z, hx: 0.66, hz: 0.66, r: 0.66, h: 1.9, noGrab: true }); this.world.colliders.push(col); const k = new Kit(), w = new Kit(); k.add(this.disc(0.95, 0.24, 0.08), 'wood', '#8a4a34', M(0, 0.12, 0)); k.add(lathe([[0.62, 0.2], [0.5, 0.42], [0.42, 0.9], [0.5, 1.0], [0, 1.02]], 24), 'metal', BRASS); w.add(geo.cyl(16), 'metal', BRASS, M(0, 1.3, 0, 0, 0, 0, 0.14, 0.7, 0.14)); for (const s of [-1, 1]) w.add(geo.torus(1, 0.2, 28, 10), 'metal', c === '#d3922c' ? '#e3b866' : BRASS, M(s * 0.5, 2.0, 0, 0, 0, 0, 0.44, 0.5, 0.5)); w.add(geo.rbox(0.5, 0.34, 0.2, 0.08, 2), 'metal', BRASS, M(0, 1.84, 0)); const g = k.build(), wg = w.build(); g.add(wg); const hl = halo('#ffd58a', 5, 0.4); hl.position.y = 1.7; g.add(hl); g.position.set(x, y, z); this.root.add(g);
    // 广场的大钥匙拧好后收进底座，让出上木马的台阶
    if (o.stow) { g.scale.setScalar(1.2); col.h = 2.28; col.y = y + col.h; col.begin(); }
    const fin = quiet => { K.done = true; K.n = N; hl.visible = false; if (o.stow) { col.on = false; g.visible = false; } fn?.(quiet); }; col.hit = () => { if (K.done || K.cool > 0) return 'bounce'; K.cool = 0.4; K.n++; K.to += PI * 1.25; this.emit?.('wind'); this.game?.puff(x, y + 1.6, z, 8, { v: 3, up: 1, s: 0.12, c: ['#ffe9a8', '#fff3c4'] }); if (K.n >= N) { this.emit?.('check'); fin(false); } return 'bounce'; }; this.drive((t, dt) => { K.cool -= dt; });
    this.ents.push({ tick: dt => { K.a += (K.to - K.a) * Math.min(1, dt * 7); wg.rotation.y = K.a + (!K.done && near(x, z, 5) ? Math.sin(this.t * 9) * 0.08 : 0); hl.material.opacity = 0.2 + Math.max(0, Math.sin(this.t * 2.2)) * 0.2; } }); if (o.stow) this.mem(() => K.n, n => { K.n = n; K.a = K.to = n * PI * 1.25; if (n >= N) fin(true); }); else this.mem(() => K.done ? 1 : 0, q => { if (q) fin(true); }); return K;
  },

  // ---------- 书塔、玩具屋、玩具 ----------
  /** 一摞从谷底垒上来的书，最上面那本能站 */
  tower(x, y, z, w, d, o = {}) {
    const R = this.rand, P = this.pal.colors, c = this.book(x, y, z, w, d, 1.4, { c: o.c, yaw: o.yaw }), D = o.D ?? y + 34; this.place(x, y - 1.4, z, { hx: w / 2 - 0.3, hz: d / 2 - 0.3, h: D, r: 0.2, noGrab: true }, k => { let q = 0, i = R() * 6 | 0; while (q > -D) { const h = q < -14 ? 3 : 1.05 + R() * 0.8, W = w - 0.2 + R() * 0.9, E = d - 0.2 + R() * 0.8, B = M((R() - 0.5) * 0.6, q, (R() - 0.5) * 0.6, 0, (R() - 0.5) * 0.12, 0), cc = P[i++ % P.length], add = (g, m, cl, mm) => k.add(g, m, cl, mm.premultiply(B)); for (const s of [-0.07, -h + 0.07]) add(geo.rbox(W, 0.16, E, 0.06, 1), 'leather', cc, M(0, s, 0)); add(geo.rbox(0.34, h, E, 0.14, 1), 'leather', tint(cc, 0.94), M(-W / 2 + 0.06, -h / 2, 0)); add(geo.box(), 'paper', '#e8d9ba', M(0.1, -h / 2, 0, 0, 0, 0, W - 0.4, h - 0.3, E - 0.35)); for (const s of [-0.3, 0.3]) add(geo.box(), 'metal', BRASS, M(-W / 2 - 0.1, -h / 2, s * E, 0, 0, 0, 0.08, h * 0.8, 0.14)); q -= h; } }, { cam: true, yaw: o.yaw }); return c;
  },
  /** 玩具屋：平屋顶能走。y 是屋顶，h 是墙高 */
  house(x, y, z, w, d, h, o = {}) {
    const R = this.rand, P = this.pal.colors, c = o.c || this.pick(), pat = o.pat || ['stripe', 'dots', 'plaid', 'knit'][R() * 4 | 0], roof = o.roof || this.pick(), lit = o.lit ?? 0.6; return this.place(x, y, z, { hx: w / 2, hz: d / 2, h, r: 0.15 }, k => {
      k.add(geo.rbox(w - 1, h, d - 1, 0.2, 1), pat, c, M(0, -h / 2, 0), { ao: 0.35, off: R() }); k.add(geo.rbox(w, 0.42, d, 0.12, 2), 'wood', '#8a5a3e', M(0, -0.21, 0)); k.add(geo.rbox(w - 0.7, 0.1, d - 0.7, 0.04, 1), 'shingle', roof, M(0, 0.0, 0)); const sk = lathe([[1, 0], [1.08, -0.9], [1.0, -0.95], [0.96, -0.1]], 4).rotateY(PI / 4); k.add(sk, 'shingle', roof, M(0, -0.34, 0, 0, 0, 0, w / 2 / 0.7071 * 1.0, 1, d / 2 / 0.7071 * 1.0), { size: 0.8 });
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.add(geo.rbox(0.42, h, 0.42, 0.08, 1), 'wood', '#9a6440', M(a * (w / 2 - 0.55), -h / 2, b * (d / 2 - 0.55)));
      for (const [ax, L, D] of [[0, w, d], [1, d, w]]) for (const s of [-1, 1]) { const n = Math.max(1, Math.round((L - 1.6) / 3)); for (let fl = 0; fl < Math.min(3, Math.floor((h - 1.6) / 3.4)); fl++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * (L - 1.4) - (L - 1.4) / 2, yy = -2.9 - fl * 3.4, on = R() < lit, B = ax ? M(s * (D / 2 - 0.46), yy, u, 0, s * PI / 2, 0) : M(u, yy, s * (D / 2 - 0.46), 0, s > 0 ? 0 : PI, 0), add = (g, m, cl, mm) => k.add(g, m, cl, mm.premultiply(B)); add(geo.rbox(1.5, 1.9, 0.16, 0.05, 1), 'wood', '#efe0c0', M(0, 0, 0)); add(geo.box(), on ? 'glow' : 'plain', on ? '#c98a3e' : '#4a3a4c', M(0, 0, 0.07, 0, 0, 0, 1.14, 1.5, 0.06)); add(geo.box(), 'wood', '#efe0c0', M(0, 0, 0.12, 0, 0, 0, 0.09, 1.5, 0.05)); add(geo.box(), 'wood', '#efe0c0', M(0, 0, 0.12, 0, 0, 0, 1.14, 0.09, 0.05)); add(geo.rbox(1.7, 0.16, 0.42, 0.05, 1), 'wood', '#8a5a3e', M(0, -1.02, 0.14)); } }
    }, { cam: true });
  },
  /** 烟囱：屋顶上的小台阶 */
  chimney(x, y, z, h, o = {}) { const c = o.c || '#a05a48'; return this.place(x, y + h, z, { hx: 0.95, hz: 0.95, h, r: 0.15 }, k => { k.add(geo.rbox(1.6, h, 1.6, 0.1, 1), 'felt', c, M(0, -h / 2 - 0.05, 0), { ao: 0.2 }); k.add(geo.rbox(1.95, 0.34, 1.95, 0.1, 2), 'wood', '#c98f58', M(0, -0.17, 0)); k.add(geo.rbox(1.1, 0.06, 1.1, 0.02, 1), 'plain', '#4a3038', M(0, 0.0, 0)); }); },
  /** 停住的玩具：小兵、木马、拖轮鸭子。动不了，只是待在那里 */
  toy(kind, x, y, z, yaw = 0, s = 1, c) { this.deco(x, y, z, k => this.drawToy(k, kind, c || this.pick()), yaw, s); this.bulk(x, y, z, yaw, s, TOY[kind]); },
  drawToy(k, kind, c) {
      if (kind === 'soldier') { k.add(this.disc(0.55, 0.16, 0.05), 'wood', '#6a8a5a', M(0, 0.08, 0)); for (const q of [-1, 1]) { k.add(geo.cyl(12), 'plain', '#2f3450', M(q * 0.17, 0.5, 0, q * 0.3, 0, 0, 0.14, 0.8, 0.14)); k.add(geo.cyl(10), 'felt', c, M(q * 0.43, 1.25, 0.05, -q * 0.5, 0, q * 0.12, 0.1, 0.74, 0.1)); } k.add(geo.cyl(20), 'felt', c, M(0, 1.28, 0, 0, 0, 0, 0.34, 0.9, 0.28), { ao: 0.15 }); for (let i = 0; i < 3; i++) k.add(geo.sphere(1), 'metal', BRASS, M(0, 1.02 + i * 0.22, 0.29, 0, 0, 0, 0.05)); k.add(geo.sphere(2), 'felt', '#f0c8a0', M(0, 1.98, 0, 0, 0, 0, 0.29)); for (const q of [-1, 1]) k.add(geo.sphere(1), 'plain', '#2a1c24', M(q * 0.1, 2.02, 0.26, 0, 0, 0, 0.035)); k.add(geo.cyl(20), 'plain', '#2f2a3c', M(0, 2.46, 0, 0, 0, 0, 0.27, 0.6, 0.27)); k.add(geo.sphere(1), 'felt', '#d3922c', M(0, 2.84, 0.06, 0, 0, 0, 0.11, 0.18, 0.11)); }
      else if (kind === 'duck') { for (const a of [-1, 1]) for (const b of [-1, 1]) k.add(this.disc(0.22, 0.12, 0.04), 'wood', '#a8323e', M(a * 0.4, 0.22, b * 0.42, 0, 0, PI / 2)); k.add(geo.rbox(0.72, 0.14, 1.3, 0.05, 1), 'wood', WOOD, M(0, 0.34, 0)); k.add(geo.sphere(2), 'felt', '#e8bc4c', M(0, 0.86, -0.08, 0, 0, 0, 0.5, 0.48, 0.68)); k.add(geo.sphere(2), 'felt', '#e8bc4c', M(0, 1.5, 0.42, 0, 0, 0, 0.33)); k.add(geo.rbox(0.3, 0.1, 0.34, 0.05, 2), 'felt', '#d9743a', M(0, 1.44, 0.78)); for (const q of [-1, 1]) { k.add(geo.sphere(1), 'plain', '#2a1c24', M(q * 0.2, 1.6, 0.64, 0, 0, 0, 0.045)); k.add(geo.sphere(2), 'dots', c, M(q * 0.46, 0.94, -0.12, 0.2, 0, 0, 0.1, 0.27, 0.42), { size: 0.4 }); } k.add(tube([[0, 0.34, 0.65], [0.2, 0.06, 1.2], [0.7, 0.04, 1.7], [0.4, 0.04, 2.3]], 0.03, 18, 5), 'thread', '#a8323e', null, { size: 0.3 }); }
      else if (kind === 'horse') { for (const a of [-1, 1]) { k.add(tube([[a * 0.36, 0.34, -1.2], [a * 0.36, 0.04, -0.5], [a * 0.36, 0.0, 0.2], [a * 0.36, 0.1, 0.8], [a * 0.36, 0.42, 1.3]], 0.08, 18, 8), 'wood', '#8a4a34'); for (const b of [-0.55, 0.55]) k.add(geo.cyl(10), 'felt', CREAM, M(a * 0.28, 0.6, b, -b * 0.3, 0, a * 0.1, 0.13, 1.1, 0.13)); } k.add(geo.sphere(2), 'felt', CREAM, M(0, 1.3, 0, 0, 0, 0, 0.42, 0.42, 0.82), { ao: 0.15 }); k.add(tube([[0, 1.4, 0.55], [0, 1.95, 0.82], [0, 2.3, 1.0]], 0.24, 10, 12, t => 1.15 - t * 0.3), 'felt', CREAM); k.add(geo.sphere(2), 'felt', CREAM, M(0, 2.34, 1.18, 0.5, 0, 0, 0.2, 0.22, 0.42)); for (let i = 0; i < 6; i++) k.add(geo.sphere(1), 'knit', c, M(0, 1.6 + i * 0.16, 0.42 + i * 0.09, 0, 0, 0, 0.09, 0.14, 0.17), { size: 0.3 }); for (const q of [-1, 1]) { k.add(geo.sphere(1), 'plain', '#2a1c24', M(q * 0.17, 2.42, 1.2, 0, 0, 0, 0.045)); k.add(geo.cone(8), 'felt', CREAM, M(q * 0.12, 2.6, 0.98, 0, 0, -q * 0.2, 0.07, 0.24, 0.07)); } k.add(softBox(0.92, 0.12, 0.66, 0.05, 0.12), 'plaid', c, M(0, 1.7, -0.05), { size: 0.4 }); k.add(tube([[0, 1.3, -0.78], [0, 1.2, -1.08], [0, 0.8, -1.12]], 0.1, 8, 8, t => 1 - t * 0.5), 'knit', c, null, { size: 0.3 }); }
      else if (kind === 'train') { const box = (z, cc, hh) => { k.add(geo.rbox(1, hh, 1.5, 0.12, 2), 'wood', cc, M(0, 0.4 + hh / 2, z), { ao: 0.15 }); for (const a of [-1, 1]) for (const b of [-0.45, 0.45]) k.add(this.disc(0.26, 0.14, 0.04), 'wood', '#3a3048', M(a * 0.55, 0.28, z + b, 0, 0, PI / 2)); }; box(1.9, c, 0.6); k.add(geo.cyl(20), 'wood', c, M(0, 1.1, 2.1, PI / 2, 0, 0, 0.42, 1.1, 0.42)); k.add(geo.cyl(14), 'metal', BRASS, M(0, 1.7, 2.4, 0, 0, 0, 0.16, 0.5, 0.16)); k.add(geo.rbox(1, 1, 0.6, 0.1, 2), 'wood', '#1f6e70', M(0, 1.5, 1.45)); box(0, '#d3922c', 0.7); box(-1.9, '#633c86', 0.7); for (const q of [0, -1.9]) k.add(geo.sphere(2), 'thread', this.pick(), M(0, 1.3, q, 0, 0, 0, 0.42), { size: 0.4 }); }
  },
  /** 条纹帐篷顶 */
  tent(x, y, z, r, h, c, o = {}) { this.deco(x, y, z, k => { const n = 12; for (let i = 0; i < n; i++) { const g = lathe([[0.04, h], [r * 0.3, h * 0.62], [r * 0.7, h * 0.3], [r, h * 0.06], [r * 1.02, 0]], 3), a = i / n * TAU; const q = new THREE.LatheGeometry([[0.04, h], [r * 0.3, h * 0.62], [r * 0.7, h * 0.3], [r, h * 0.06], [r * 1.02, -0.5]].map(p => new THREE.Vector2(...p)), 3, a, TAU / n); g.dispose(); k.add(q, 'felt', i % 2 ? CREAM : c); } k.add(geo.sphere(2), 'button', BRASS, M(0, h + 0.2, 0, 0, 0, 0, 0.32)); if (o.wall) { const w = o.wall; for (let i = 0; i < n; i++) k.add(new THREE.CylinderGeometry(r * 0.94, r * 0.94, w, 3, 1, true, i / n * TAU, TAU / n), 'stripe', i % 2 ? '#e8d6b4' : c, M(0, -w / 2, 0)); } }); if (o.wall) this.world.colliders.push(new Collider({ x, y: y + h * 0.4, z, hx: r * 0.95, hz: r * 0.95, r: r * 0.95, h: h * 0.4 + o.wall, noGrab: true, cam: true })); },

  /** 旋转木马。马、杆子和镜面鼓随底盘走，最外面一圈蓝布留给小熊 */
  carousel(x, y, z, r, H, w, o = {}) {
    const S = { a: 0, v: 0, seats: [], guns: [], bob: 0 }, n = o.n || 6, Y = y + 0.7, c = o.c || '#a8323e', rail = r * 0.69;
    this.drive((t, dt) => { S.v += clamp(w() - S.v, -dt * 0.85, dt * 0.6); S.a += S.v * dt; });
    const mv = { move: () => [0, 0, 0, S.a] };
    S.base = this.place(x, Y, z, { hx: r, hz: r, r, h: 0.7 }, k => {
      k.add(this.disc(r, 0.7, 0.16), 'wood', '#b0744e', M(0, -0.35, 0), { ao: 0.2 });
      k.add(this.disc(r - 0.1, 0.04, 0.01), 'felt', '#298684', M(0, 0.01, 0));
      for (let i = 0; i < 84; i++) { const a = i / 84 * TAU; k.add(geo.stitch(), 'thread', CREAM, M(Math.sin(a) * 8.62, 0.04, Math.cos(a) * 8.62, 0, a, 0, 1.6)); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add(starGeo(1, 0.52, 0.08, 0.05), 'felt', '#ffcf77', M(Math.sin(a) * 7.94, 0.04, Math.cos(a) * 7.94, -PI / 2, 0, a, 0.37, 0.37, 0.1)); }
      for (let i = 0; i < n; i++) { const a = i * TAU / n - 0.116; k.add(geo.cyl(10), 'metal', BRASS, M(Math.sin(a) * rail, H / 2, Math.cos(a) * rail, 0, 0, 0, 0.082, H, 0.082)); }
    }, mv);
    // 马脚下的红台阶不计圈，不能躲进马群里绕过长枪
    S.inner = this.place(x, Y + 0.4, z, { hx: 6.94, hz: 6.94, r: 6.94, h: 0.4, noGrab: true }, k => {
      k.add(this.disc(6.94, 0.4, 0.09), 'stripe', c, M(0, -0.2, 0));
      k.add(geo.torus(1, 0.011, 72, 6), 'metal', BRASS, M(0, -0.05, 0, PI / 2, 0, 0, 6.94));
    }, mv);
    S.mirror = this.place(x, Y + 2.4, z, { hx: 5.2, hz: 5.2, r: 5.2, h: 2.4, noGrab: true, cam: true }, k => {
      k.add(this.disc(5.2, 2.4, 0.12), 'metal', '#b2cddc', M(0, -1.2, 0));
      for (const h of [-1.92, -0.05]) k.add(geo.torus(1, 0.026, 72, 8), 'metal', BRASS, M(0, h, 0, PI / 2, 0, 0, 5.16));
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24; k.add(geo.cyl(8), 'metal', BRASS, M(Math.sin(a) * 5.19, -1, Math.cos(a) * 5.19, 0, 0, 0, 0.06, 1.88, 0.06)); }
    }, mv);
    S.pole = this.place(x, y + H + 0.7, z, { hx: 1.8, hz: 1.8, r: 1.8, h: H - 2.4, noGrab: true, cam: true }, k => k.add(geo.cyl(24), 'quilt_toy', '#ffffff', M(0, -(H - 2.4) / 2, 0, 0, 0, 0, 1.8, H - 2.4, 1.8)), mv);
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, k = new Kit(), s = 0.9; this.drawToy(k, 'horse', this.pal.colors[i % 6]);
      const horse = k.build(); horse.scale.setScalar(s); horse.rotation.y = a + PI / 2; S.base.ent.holder.add(horse);
      const cs = this.bulk(x, Y, z, 0, s, TOY.horse), post = this.bulk(x, Y, z, 0, 1, [[0, 0, 0.08, 0.08, 0, H]])[0];
      for (const q of [...cs, post]) q.ent = {};
      const seat = { a, horse }; S.seats.push(seat);
      const move = () => {
        const u = S.a + a, sn = Math.sin(u), co = Math.cos(u), h = 0.48 + S.bob * (0.36 + 0.34 * Math.sin(4 * S.a + i * PI));
        horse.position.set(Math.sin(a) * rail, h, Math.cos(a) * rail);
        seat.x = x + sn * rail; seat.z = z + co * rail; seat.y = Y + h + 1.72 * s; seat.yaw = u + PI / 2;
        cs.forEach((q, j) => { const dz = TOY.horse[j][1] * s; q.set(seat.x + co * dz, Y + h + TOY.horse[j][5] * s, seat.z - sn * dz, seat.yaw); });
        post.set(x + Math.sin(u - 0.116) * rail, Y + H, z + Math.cos(u - 0.116) * rail);
      };
      move(); this.drive(move);
    }
    S.top = this.place(x, y + H + 1.5, z, { hx: r * 1.02, hz: r * 1.02, r: r * 1.02, h: 0.9 }, k => {
      k.add(this.disc(r * 1.02, 0.5, 0.14), 'felt', c, M(0, -0.25, 0));
      for (let i = 0; i < 16; i++) {
        k.add(new THREE.CylinderGeometry(r * 1.03, r, 1, 3, 1, true, i / 16 * TAU, TAU / 16), 'felt', i % 2 ? CREAM : c, M(0, -0.72, 0));
        if (!(i % 2)) k.add(new THREE.CylinderGeometry(r * 0.96, 0.4, 0.03, 3, 1, false, i / 16 * TAU, TAU / 16), 'felt', CREAM, M(0, 0, 0));
      }
    }, mv);
    // 每两盏一组，上下交错熄灭。只用一个发光材质
    const bulb = new Kit(); bulb.add(geo.sphere(1), 'glow', '#ffdd98');
    const lights = S.lights = new THREE.InstancedMesh(bulb.b.get('glow')[0], mat('glow'), 44);
    for (let i = 0; i < 44; i++) { const a = Math.floor(i / 2) / 22 * TAU, d = i % 2 ? r * 1.04 : r + 0.03; lights.setMatrixAt(i, M(Math.sin(a) * d, i % 2 ? H - 0.46 : -0.34, Math.cos(a) * d, 0, 0, 0, 0.16)); }
    lights.count = 0; lights.frustumCulled = false; S.base.ent.holder.add(lights);
    return S;
  },
  /** 玩具兵站在台下。低枪跳过去，高枪底下能蹲着过 */
  lance(x, y, z, a, high) {
    const sn = Math.sin(a), co = Math.cos(a), col = high ? '#276b9e' : '#cc4f3f', r = 8.96, h = high ? 3.12 : 0.24;
    this.toy('soldier', x + sn * 11.4 + co * 0.55, y - 0.7, z + co * 11.4 - sn * 0.55, a + PI, 1.12, col);
    const bar = this.place(x + sn * r, y + (high ? 1.2 + h : 0.55), z + co * r, { hx: 0.125, hz: 2.08, h, r: 0.1, noGrab: true }, k => {
      const b = 0.12 - h;
      k.add(geo.rbox(0.24, 0.24, 4.16, 0.11, 2), 'felt', col, M(0, b, 0));
      for (let j = 0; j < 7; j++) k.add(geo.cyl(10), 'thread', '#fff2c8', M(0, b, -1.78 + j * 0.56, PI / 2, 0, 0, 0.127, 0.16, 0.127));
      k.add(geo.sphere(1), 'glow', high ? '#82e6ff' : '#ffd05a', M(0, b, -1.97, 0, 0, 0, 0.14));
      // 红枪绣向上的箭头，蓝旗底下留一条能蹲着过去的缝
      if (!high) for (const dz of [-1.55, -0.62, 0.31, 1.24]) for (const s of [-1, 1]) k.add(geo.rbox(0.075, 0.085, 0.29, 0.03, 1), 'glow', '#ffe39a', M(-0.116, -0.115, dz + s * 0.114, s * 0.52));
      if (high) {
        k.add(geo.rbox(0.09, 2.9, 4.08, 0.04, 1), 'felt', col, M(0, -1.45, 0));
        for (const dz of [-1.97, 1.97]) k.add(geo.rbox(0.1, 2.9, 0.08, 0.035, 1), 'thread', '#ffcb63', M(0, -1.45, dz));
        for (const dz of [-1.4, 0.52]) for (const s of [-1, 1]) k.add(geo.rbox(0.1, 0.09, 0.42, 0.04, 1), 'glow', '#ffdf70', M(-0.02, -2.32, dz + s * 0.15, -s * 0.64));
        k.add(geo.plane(), 'ch:蹲', CREAM, M(-0.053, -1.58, -0.53, 0, -PI / 2, 0, 1.5), { uv: true });
        for (const dz of [-1.55, 0.65, 1.46]) k.add(starGeo(1, 0.52, 0.08, 0.05), 'glow', '#ffda7a', M(-0.06, -0.56, dz, 0, -PI / 2, 0, 0.23, 0.23, 0.11));
      }
    }, { yaw: a, dyn: true });
    const m = bar.ent.g, S = { a, high, bar, k: 0 }; bar.on = m.visible = false;
    S.extend = (up, dt) => {
      S.k = clamp(S.k + dt * (up ? 2.8 : -4)); const f = ss(S.k); bar.on = S.k === 1; m.visible = f > 0; m.scale.z = f; m.position.z = bar.hz * (1 - f);
    };
    return S;
  },
  /** 钉在墙上的木架子：side 是墙在哪边（-1 左，1 右，0 不画撑脚） */
  ledge(x, y, z, w, d, side, c, pat = 'dots') { return this.place(x, y, z, { hx: w / 2, hz: d / 2, h: 0.6, r: 0.15 }, k => { k.add(geo.rbox(w, 0.6, d, 0.14, 2), 'wood', '#9a6444', M(0, -0.32, 0), { ao: 0.12 }); k.add(geo.rbox(w - 1, 0.07, d - 1, 0.03, 1), pat, c || this.pick(), M(0, 0, 0)); if (side) for (const q of [-1, 1]) k.add(geo.rbox(w * 0.9, 0.36, 0.36, 0.08, 1), 'wood', '#7a4a34', M(side * 0.8, -2.4, q * d * 0.36, 0, 0, -side * 0.5)); }); },
  /** 被钟绳牵着的东西：up() 为真时移到 to，否则回到原处 */
  tug(x, y, z, col, draw, to, on, o = {}) { let k = 0; const sp = o.sp || 1, bk = o.back || 0.4; const c = this.place(x, y, z, col, draw, { ...o, move: () => { const q = ss(k); return [to[0] * q, to[1] * q, to[2] * q]; } }); this.drive((t, dt) => { k = clamp(k + (on() ? dt * sp : -dt * bk)); }); c.k = () => k; c.snap = value => { k = value; c.ent.fixed(0); c.begin(); }; return c; },

  // ---------- 伙伴 ----------
  /** 伙伴的公共部分：沿着点飞过去、放到某处、说话时点头。anim(E, dt, S) 摆姿势 */
  pal2(G, x, y, z, yaw, s, anim) {
    G.scale.setScalar(s); G.position.set(x, y, z); G.rotation.y = yaw; this.root.add(G); const E = this.birdE = { x, y, z, yaw, g: G, path: null, chat: 0, sp: 9, fl: 0, look: true }, a = v(), b = v();
    E.go = (pts, end, sp = 9) => { E.path = new THREE.CatmullRomCurve3([v(E.x, E.y, E.z), ...pts.map(q => v(...q))], false, 'centripetal'); E.len = E.path.getLength(); E.d = 0; E.sp = sp; E.end = end; }; E.put = (q, w, e, r = E.yaw) => { E.path = null; E.x = q; E.y = w; E.z = e; E.yaw = r; };
    this.ents.push({ tick: dt => {
      if (E.path) { E.d += E.sp * dt * Math.min(1, 0.35 + E.fl); const u = Math.min(1, E.d / E.len); E.path.getPointAt(u, a); E.path.getPointAt(Math.min(1, u + 0.01), b); const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 1e-6) E.yaw += wrap(Math.atan2(dx, dz) - E.yaw) * Math.min(1, dt * 5); E.x = a.x; E.y = a.y; E.z = a.z; E.fl = Math.min(1, E.fl + dt * 3); if (u >= 1) { E.path = null; const f = E.end; E.end = null; f?.(E); } } else E.fl = Math.max(0, E.fl - dt * 3);
      const d = Math.hypot(BEAR.value.x - E.x, BEAR.value.z - E.z); if (!E.path) { if (E.look && d < 26) E.yaw += wrap(Math.atan2(BEAR.value.x - E.x, BEAR.value.z - E.z) - E.yaw) * Math.min(1, dt * 4); else if (E.face != null) E.yaw += wrap(E.face - E.yaw) * Math.min(1, dt * 3); } E.chat = Math.max(0, E.chat - dt); G.rotation.y = E.yaw; anim(E, dt);
    } }); return E;
  },
  /** 发条鼠「嘀嗒」：守夜的。背上的钥匙转起来能当螺旋桨，拧一次飞一段 */
  mouse(x, y, z, yaw = 0, o = {}) {
    const G = new THREE.Group(), B = new THREE.Group(), k = new Kit(); G.add(B); const FUR = '#8d8496', body = new THREE.SphereGeometry(0.5, 32, 22), p = body.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), t = Z + 0.5, w = 1.08 - Math.pow(Math.max(0, t - 0.4), 1.5) * 1.1; p.setXYZ(i, X * w, Y * w * 0.94 + (t > 0.6 ? (t - 0.6) * 0.1 : 0), Z * 1.36); } k.add(weld(body), 'felt', FUR, M(0, 0.6, 0), { size: 0.6, ao: 0.1 });
    k.add(geo.sphere(2), 'felt', '#e8d8c4', M(0, 0.44, 0.1, 0.1, 0, 0, 0.36, 0.3, 0.5)); for (let i = 0; i < 12; i++) k.add(geo.stitch(), 'thread', '#e8d8c4', M(0, 1.02 - Math.pow(Math.abs(i - 5) / 6, 2.4) * 0.24, 0.5 - i * 0.092, 0, PI / 2, 0, 0.36), { size: 0.3 });
    for (const s of [-1, 1]) { k.add(this.disc(0.25, 0.08, 0.03), 'felt', FUR, M(s * 0.32, 1.08, 0.16, PI / 2 - 0.15, 0, -s * 0.5)); k.add(this.disc(0.17, 0.09, 0.03), 'felt', '#d89a9a', M(s * 0.325, 1.085, 0.175, PI / 2 - 0.15, 0, -s * 0.5)); k.add(this.disc(0.085, 0.05, 0.022), 'plain', '#2a1c24', M(s * 0.19, 0.76, 0.545, PI / 2 - 0.4, 0, -s * 0.55)); k.add(geo.sphere(1), 'glow', '#ffffff', M(s * 0.2 + 0.02, 0.8, 0.575, 0, 0, 0, 0.018)); for (const q of [-0.05, 0.05]) k.add(tube([[s * 0.09, 0.6 + q * 0.4, 0.7], [s * 0.3, 0.62 + q, 0.7], [s * 0.42, 0.6 + q * 2, 0.64]], 0.009, 5, 4), 'thread', '#4a4450', null, { size: 0.2 }); k.add(this.disc(0.16, 0.1, 0.04), 'metal', BRASS, M(s * 0.3, 0.16, 0.2, 0, 0, PI / 2)); k.add(this.disc(0.16, 0.1, 0.04), 'metal', BRASS, M(s * 0.3, 0.16, -0.32, 0, 0, PI / 2)); }
    k.add(geo.sphere(1), 'button', '#c45a5a', M(0, 0.66, 0.735, 0, 0, 0, 0.065)); k.add(tube([[0, 0.5, -0.62], [0.12, 0.42, -0.9], [-0.1, 0.5, -1.14], [0.1, 0.72, -1.3]], 0.04, 20, 6, t => 1.15 - t * 0.6), 'thread', '#d89a9a', null, { size: 0.25 }); // 守夜人的小帽子和围巾
    k.add(lathe([[0.3, 0], [0.31, 0.05], [0.21, 0.07], [0.2, 0.24], [0.17, 0.28], [0, 0.29]], 24), 'felt', '#2f3f6a', M(0, 1.06, 0.3, 0.22, 0, 0.1)); k.add(geo.torus(1, 0.09, 26, 6), 'metal', BRASS, M(0, 1.115, 0.31, PI / 2 + 0.22, 0.1, 0, 0.205)); k.add(geo.torus(1, 0.16, 30, 10), 'knit', '#a8323e', M(0, 0.62, 0.32, 0.12, 0, 0, 0.36, 0.38, 0.42), { size: 0.4 }); k.add(softBox(0.16, 0.34, 0.05, 0.02, 0.08), 'knit', '#a8323e', M(0.2, 0.42, 0.52, -0.25, 0.3, 0.12), { size: 0.35 }); B.add(k.build());
    // 钟楼顶上，用两只前爪抱住红针
    const paws = []; if (o.paws) for (const s of [-1, 1]) { const p = new Kit(); p.add(geo.sphere(2), 'felt', FUR, M(0, 0, 0, 0, 0, 0, 0.13, 0.14, 0.27)); p.add(geo.sphere(2), 'felt', '#e8d8c4', M(0, 0, 0.21, 0, 0, 0, 0.13, 0.13, 0.14)); const paw = p.build(); paw.position.set(s * 0.34, 0.39, 0.34); B.add(paw); paws.push(paw); }
    const w = new Kit(); w.add(geo.cyl(12), 'metal', BRASS, M(0, 0.12, 0, 0, 0, 0, 0.05, 0.26, 0.05)); for (const s of [-1, 1]) w.add(geo.torus(1, 0.2, 22, 8), 'metal', BRASS, M(s * 0.17, 0.3, 0, 0, 0, 0, 0.145, 0.16, 0.2)); w.add(geo.rbox(0.18, 0.1, 0.07, 0.03, 1), 'metal', BRASS, M(0, 0.24, 0)); const key = w.build(); key.position.set(0, 1.0, -0.2); B.add(key); let ka = 0, sq = 0;
    const E = this.pal2(G, x, y, z, yaw, o.s || 1, (E, dt) => { const live = E.off ? 0 : 1; ka += dt * (E.path ? 24 : live * 1.4) * Math.min(1, 0.3 + E.fl + live); key.rotation.y = ka; key.scale.setScalar(1 + E.fl * 0.5); const c = E.chat > 0 ? Math.sin(E.chat * 26) : 0, id = this.t * 2.6; sq += ((E.off ? 1 : 0) - sq) * Math.min(1, dt * 6); G.position.set(E.x, E.y + E.fl * (0.12 + Math.sin(this.t * 9) * 0.08), E.z); B.rotation.x = E.fl * 0.28 + c * 0.1 + sq * 0.2; B.rotation.z = live * Math.sin(id * 0.5) * 0.025 + E.shake * Math.sin(this.t * 40) * 0.05; if (o.paws) { const h = E.hug || 0; B.rotation.x += h * 0.32; B.position.y = -h * 0.06; for (const paw of paws) { paw.rotation.x = 0.52 * h; paw.position.z = 0.34 + 0.19 * h; } } B.scale.y = 1 + c * 0.05 + live * Math.abs(Math.sin(id)) * 0.02 - sq * 0.06; }); E.shake = 0; E.off = !!o.off; return E;
  },
});
