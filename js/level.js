// 关卡搭建器：每个构件同时生成碰撞体和模型。坐标 y 一律指「能站的顶面」。
import * as THREE from './vendor/three.js';
import { Collider, World } from './physics.js';
import { Kit, M, mat, tex, toon, geo, rrect, loft, stitches, rng, halo, starGeo, furry, TIME, glowTex, glintTex, BEAR, few } from './art.js';
import { LITE } from './lite.js';

const WHITE = '#fff8ea', TAU = Math.PI * 2;
export class Level {
  constructor(def, scene, game) {
    this.def = def; this.scene = scene; this.game = game; this.mech = []; this.root = new THREE.Group(); scene.add(this.root);
    this.world = new World(); this.chunks = new Map(); this.ents = []; this.zones = []; this.pickups = []; 
    this.spawn = { x: 0, y: 0, z: 0, yaw: Math.PI }; this.checks = []; this.rand = rng(def.seed || 7); this.stars = 0; this.totalButtons = 0; this.killY = () => -22; this.t = 0; this.pal = def.pal;
    this.KitClass = Kit; def.build(this); this.finish();
  }
  // ---------- 放置 ----------
  chunk(x, z) { const k = Math.round(z / 36) + '|' + Math.round(x / 50); if (!this.chunks.has(k)) this.chunks.set(k, new Kit()); return this.chunks.get(k); }
  /** draw(kit) 以顶面中心为原点画模型 */
  place(x, y, z, col, draw, o = {}) {
    const yaw = o.yaw || 0; let c = null;
    if (col) { c = new Collider({ x, y, z, yaw, phase: o.phase ?? -1, cam: !!o.cam, bounce: o.bounce || 0, tube: o.tube || 0, ...col }); this.world.colliders.push(c); }
    const dyn = o.move || o.crumble || o.phase != null || o.bounce || o.dyn;
    if (!dyn) { const k = this.chunk(x, z); k.base = M(x, y, z, 0, yaw, 0); draw(k); k.base = null; return c; }
    const k = new Kit(); draw(k); const g = k.build(), holder = new THREE.Group(); holder.add(g); holder.position.set(x, y, z); holder.rotation.y = yaw; this.root.add(holder);
    const e = { c, g, holder, x, y, z, yaw, move: o.move, off: o.off || 0 }; this.ents.push(e); if (c) c.ent = e;
    if (o.move) e.fixed = t => { const m = o.move(t); c.set(x + m[0], y + m[1], z + m[2], yaw + (m[3] || 0)); };
    if (o.phase != null) this.ghost(e, col, o.phase);
    if (o.crumble) { e.regrow = o.regrow || 0; this.crumble(e, o.crumble, o.onFall); }
    if (o.bounce) { e.sq = 0; e.sv = 0; c.onLand = () => { e.sv = -9; }; e.tick = dt => { e.sv += (-260 * e.sq - 11 * e.sv) * dt; e.sq += e.sv * dt; g.scale.set(1 - e.sq * 0.3, 1 + e.sq, 1 - e.sq * 0.3); }; }
    e.sync = a => { if (!c) return; if (o.move) { holder.position.set(c.px + (c.x - c.px) * a, c.py + (c.y - c.py) * a, c.pz + (c.z - c.pz) * a); holder.rotation.y = c.pyaw + (c.yaw - c.pyaw) * a; } else if (e.shake || e.fallen) holder.position.set(x + (e.shake ? Math.sin(this.t * 70) * 0.05 : 0), c.y, z); };
    return c;
  }
  /** 给只画了模型的摆件补上碰撞。parts 每块是 [左右, 前后, 半宽, 半深, 底, 顶, 圆角]，用模型自己的坐标；圆角不写就是圆的 */
  bulk(x, y, z, yaw, s, parts, o = {}) {
    const c = Math.cos(yaw), n = Math.sin(yaw);
    return parts.map(([a, b, hx, hz, lo, hi, r = 9]) => { const q = new Collider({ x: x + (c * a + n * b) * s, y: y + hi * s, z: z + (c * b - n * a) * s, yaw, hx: hx * s, hz: hz * s, r: r * s, h: (hi - lo) * s, noGrab: true, ...o }); this.world.colliders.push(q); return q; });
  }
  ghost(e, col, phase) { // 正面=阳光布，反面=月光布；不在这一面时只剩一圈针脚
    const hx = col.hx, hz = col.hz, h = Math.min(col.h, 8), pts = rrect(hx, hz, col.r ?? 0.3, 0.5), k = new Kit(), cc = phase ? '#8fb2ff' : '#ffb35c', st = geo.stitch();
    for (const y of (h > 2 ? [0, -h * 0.25, -h * 0.5, -h * 0.75, -h] : [0, -h])) pts.forEach(([x, z, nx, nz]) => k.add(st, 'glow', cc, M(x, y, z, 0, Math.atan2(nx, nz), 0, 1, 0.8, 0.8)));
    e.ghostG = k.build(false); e.holder.add(e.ghostG); e.phase = phase; e.k = phase === 0 ? 1 : 0; e.wait = 0; e.g.visible = e.k > 0; e.ghostG.visible = e.k < 1;
    e.tick = dt => { const on = this.world.phase === phase; if (e.wait > 0) { e.wait -= dt; return; } const goal = on ? 1 : 0; if (e.k !== goal) { e.k += Math.sign(goal - e.k) * dt * 6; if (Math.abs(goal - e.k) < 0.08) e.k = goal; const s = on ? 1 + Math.sin(Math.min(1, e.k) * Math.PI) * 0.12 : 0.75 + e.k * 0.25; e.g.scale.setScalar(Math.max(0.01, s * (on ? Math.min(1, e.k * 1.6) : 1))); e.g.visible = e.k > 0.05; e.ghostG.visible = e.k < 0.95; } };
  }
  crumble(e, delay, onFall) {
    const { c, y } = e; e.timer = -1; c.onLand = () => { if (e.timer < 0 && !e.fallen) { e.timer = delay; e.shake = true; this.emit?.('crack', c); } };
    e.fixed = (t, dt) => { if (e.timer > 0) { e.timer -= dt; if (e.timer <= 0) { e.shake = false; e.fallen = true; e.v = 0; onFall?.(); } } if (e.fallen) { e.v = Math.min(26, e.v + 24 * dt); c.y -= e.v * dt; if (c.y < y - 40) { c.on = false; e.holder.visible = false; } if (e.regrow && (e.gone = (e.gone || 0) + dt) > e.regrow) { e.gone = 0; e.reset(); } } };
    e.reset = () => { if (!e.fallen) return; e.fallen = false; e.shake = false; e.timer = -1; c.on = true; c.y = y; c.begin(); e.holder.visible = true; e.holder.position.y = y; };
  }

  // ---------- 平台构件 ----------
  /** 线轴 */
  spool(x, y, z, r, h, o = {}) {
    const c = o.c || this.pick(), t = Math.min(0.45, h * 0.18);
    return this.place(x, y, z, { hx: r, hz: r, r, h }, k => {
      const wood = '#e9b981'; k.add(this.disc(r, t), 'wood', wood, M(0, -t / 2, 0)); k.add(this.disc(r, t), 'wood', wood, M(0, -h + t / 2, 0), { ao: 0.2 });
      k.add(new THREE.CylinderGeometry(r * 0.83, r * 0.83, h - t * 2, 40, 1), 'thread', c, M(0, -h / 2, 0), { ao: 0.28, size: Math.max(1, r * 0.5) });
      k.add(geo.cyl(24), 'plain', '#8a5a3c', M(0, 0.008, 0, 0, 0, 0, r * 0.2, 0.02, r * 0.2)); k.add(geo.torus(0.62, 0.02, 40, 5), 'plain', '#c98f58', M(0, 0.005, 0, Math.PI / 2, 0, 0, r));
      const a = this.rand() * 6; k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.83, -h * 0.55], [0.95, -h * 0.62], [1.02, -h * 0.8], [0.98, -h * 1.02]].map(([q, y], i) => new THREE.Vector3(Math.cos(a + i * 0.12) * r * q, y, Math.sin(a + i * 0.12) * r * q))), 14, 0.045, 5), 'plain', c);
    }, { cam: h > 6, ...o });
  }
  disc(r, h, b = 0.09) { b = Math.min(b, h / 2); return new THREE.LatheGeometry([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]].map(p => new THREE.Vector2(...p)), few(40)); }
  /** 大纽扣 */
  button(x, y, z, r, o = {}) {
    const c = o.c || this.pick(); return this.place(x, y, z, { hx: r, hz: r, r, h: 0.45 }, k => {
      k.add(new THREE.LatheGeometry([[0, -0.42], [r * 0.8, -0.42], [r, -0.2], [r, -0.08], [r * 0.95, 0], [r * 0.82, 0], [r * 0.76, -0.09], [0, -0.09]].map(p => new THREE.Vector2(...p)), 44), 'button', c, null, { ao: 0.25 });
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.add(geo.cyl(14), 'plain', '#4a2a3a', M(a * r * 0.2, -0.082, b * r * 0.2, 0, 0, 0, r * 0.1, 0.02, r * 0.1));
      for (const q of [1, -1]) k.add(geo.cyl(8), 'thread', '#d8574a', M(0, -0.05, 0, Math.PI / 2, 0, q * Math.PI / 4, r * 0.035, r * 0.58, r * 0.035));
    }, o);
  }
  /** 积木 */
  block(x, y, z, s, o = {}) {
    const c = o.c || this.pick(), h = o.h || s; return this.place(x, y, z, { hx: s / 2, hz: s / 2, r: 0.12, h }, k => {
      k.add(geo.rbox(s, h, s, 0.14, 3), 'wood', c, M(0, -h / 2, 0), { ao: 0.18 }); if (h > s * 0.7) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.add(geo.rbox(s * 0.78, s * 0.78, 0.05, 0.1, 2), 'wood', WHITE, M(Math.sin(a) * s / 2, -h / 2, Math.cos(a) * s / 2, 0, a, 0)); k.add(geo.plane(), 'ch:' + (o.ch || '棉梦星跳布线光熊'[(this.rand() * 8) | 0]), c, M(Math.sin(a) * (s / 2 + 0.034), -h / 2, Math.cos(a) * (s / 2 + 0.034), 0, a, 0, s * 0.66), { uv: true }); }
    }, { cam: s > 3.5, ...o });
  }
  /** 尺子桥 */
  ruler(x, y, z, w, len, o = {}) { const c = o.c || '#f7c95c'; return this.place(x, y, z, { hx: w / 2, hz: len / 2, r: 0.1, h: 0.4 }, k => { const g = geo.rbox(w, 0.4, len, 0.08, 2); k.add(g, 'wood', c, M(0, -0.2, 0), { ao: 0.2 }); const p = geo.plane().clone().rotateX(-Math.PI / 2).scale(w * 0.96, 1, len * 0.985); const u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i), u.getY(i) * len / 4); k.add(p, 'ruler', c, M(0, 0.006, 0), { uv: true }); }, o); }
  /** 鼓：弹跳 */
  drum(x, y, z, r, v, o = {}) {
    return this.place(x, y, z, { hx: r, hz: r, r, h: 1.3 }, k => {
      k.add(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 1.1, 40), 'felt', o.c || '#e2493f', M(0, -0.65, 0), { ao: 0.25 }); k.add(geo.cyl(40), 'felt', '#fff3dc', M(0, -0.06, 0, 0, 0, 0, r * 0.95, 0.12, r * 0.95)); for (const y of [-0.1, -1.2]) k.add(geo.torus(1, 0.055, 44, 8), 'metal', '#e0b050', M(0, y, 0, Math.PI / 2, 0, 0, r, r, 2.2));
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; for (const q of [-1, 1]) k.add(geo.cyl(6), 'plain', WHITE, M(Math.cos(a) * r * 0.96, -0.65, Math.sin(a) * r * 0.96, 0, -a + Math.PI / 2, q * 0.42, 0.035, 1.05, 0.035)); } k.add(starGeo(1, 0.5, 0.1, 0.05), 'plain', '#f79a4b', M(0, 0.0, 0, -Math.PI / 2, 0, 0, r * 0.4, r * 0.4, 0.15));
    }, { bounce: v, ...o });
  }
  gearGeo(r, h, n = 14) { return (Level.gears ??= {})[`${r}|${h}|${n}`] ??= (() => { const s = new THREE.Shape(), N = n * 4; for (let i = 0; i <= N; i++) { const a = i / N * TAU, q = (i % 4 === 1 || i % 4 === 2) ? r * 1.0 : r * 0.86; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const g = new THREE.ExtrudeGeometry(s, { depth: h - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); g.translate(0, 0, -(h - 0.12) / 2); g.rotateX(-Math.PI / 2); return g; })(); }
  gear(x, y, z, r, spin, o = {}) { return this.place(x, y, z, { hx: r * 0.95, hz: r * 0.95, r: r * 0.95, h: 0.7 }, k => { this.drawGear(k, r, o.c || this.pick()); k.add(geo.cyl(16), 'wood', '#c98f58', M(0, -3.4, 0, 0, 0, 0, 0.34, 6, 0.34), { ao: 0.6 }); }, { move: t => [0, 0, 0, t * spin], ...o }); }
  /** 布帘瀑布：小熊靠近时会被拨开 */
  ribbons(x, y, z, w, h) {
    const n = 11, u = this.ribbonU = { value: new THREE.Vector3(0, -99, 0) }, cs = ['#3f8ca6', '#7ab5bd', '#eadfc4', '#2c6f90'];
    const ex = s => { s.uniforms.uBear = u; s.vertexShader = 'uniform float uTime; uniform vec3 uBear;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; { float k=clamp((${(y).toFixed(1)}-(modelMatrix*vec4(position,1.)).y)/${h.toFixed(1)},0.,1.); vec3 w=(modelMatrix*vec4(position,1.)).xyz; transformed.z+=(sin(uTime*2.+w.x*2.3+w.y*.9)*.2+.34+.22*sin(uTime*.7+w.x*.4))*k; vec2 d=vec2((modelMatrix*vec4(0.,0.,0.,1.)).x-uBear.x, w.z-uBear.z); float f=smoothstep(2.6,.3,length(d))*k; transformed.x+=(d.x>=0.?1.:-1.)*f*1.15; transformed.z-=f*.7; }`); }; ex.key = 'rib';
    for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(w / n * 1.25, h, 2, 16), m = new THREE.Mesh(g, toon({ color: cs[i % 4], ...tex('stripe'), roughness: 1, side: THREE.DoubleSide }, 0.4, ex)); m.position.set(x - w / 2 + (i + 0.5) * w / n, y - h / 2, z + (i % 2) * 0.12); m.castShadow = true; m.receiveShadow = true; this.root.add(m); }
  }
  // ---------- 互动物 ----------
  btn(x, y, z) { this.pickups.push({ kind: 'btn', x, y: y + 0.75, z, on: true, k: 0, i: this.totalButtons++ }); }
  /** 被上升气流卷着转的纽扣：不用说明，看一眼就知道风能托起东西 */
  windBtn(x, z, r, y0, y1, n = 3) { for (let i = 0; i < n; i++) { this.btn(x, y0, z); this.pickups.at(-1).w = { x, z, r: r * 0.55, y0, h: y1 - y0, o: i / n }; } }
  line(x0, y0, z0, x1, y1, z1, n, arc = 0) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; this.btn(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * arc, z0 + (z1 - z0) * k); } }
  ring(x, y, z, r, n) { for (let i = 0; i < n; i++) this.btn(x + Math.cos(i / n * TAU) * r, y, z + Math.sin(i / n * TAU) * r); }
  star(x, y, z, id) { const g = new THREE.Group(), m = new THREE.Mesh(starGeo(), toon({ color: '#ffc531', emissive: '#ff9a1f', emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.25 }, 0.8)); m.scale.setScalar(0.48); m.castShadow = true; g.add(m, halo('#ffd76a', 3, 0.55)); g.position.set(x, y + 1.1, z); this.root.add(g); this.pickups.push({ kind: 'star', x, y: y + 1.1, z, on: true, g, i: id ?? this.stars++ }); }
  goal(x, y, z, o = {}) {
    this.goalPos = { x, y, z }; this.place(x, y, z, { hx: 1.1, hz: 1.1, r: 1.1, h: 0.4 }, k => { const u = o.lift || 0; k.add(this.disc(1.5, 0.3), 'felt', '#fff1cf', M(0, u - 0.2, 0)); k.add(this.disc(1.15, 0.3), 'felt', '#f7b84a', M(0, u - 0.12, 0)); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.add(geo.stitch(), 'plain', '#fff', M(Math.cos(a) * 0.95, u + 0.035, Math.sin(a) * 0.95, 0, -a + Math.PI / 2, 0)); } });
    const g = new THREE.Group(), s = new THREE.Mesh(starGeo(1, 0.5, 0.28, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 0.9) })); s.scale.setScalar(0.85); g.add(s, halo('#ffcf5a', 8, 0.75), halo('#fff3c4', 3.4, 0.9)); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.5, 42, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe59a', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); beam.position.y = 19; g.add(beam); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex(), color: new THREE.Color(4.2, 3.3, 1.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.add(gl); this.glint = gl; g.position.set(x, y + 2, z); this.root.add(g); this.goalG = g; this.goalOn = true;
    this.ents.push({ tick: () => { s.rotation.y = this.t * 1.4; g.position.y = y + 2 + Math.sin(this.t * 2) * 0.15; g.visible = this.goalOn; const d = Math.hypot(BEAR.value.x - x, BEAR.value.z - z), k = Math.min(1, Math.max(0, (d - 14) / 50)); gl.scale.setScalar((2 + Math.min(d, 260) * 0.17) * k * (1 + Math.sin(this.t * 1.7) * 0.07 + Math.sin(this.t * 4.3) * 0.04)); gl.material.opacity = 0.95 * k; beam.material.opacity = 0.2 + 0.16 * k; beam.scale.x = beam.scale.z = 1 + k * 0.8; } });
  }
  /** 小夜灯存档点 */
  check(x, y, z, yaw = Math.PI) {
    const k = new Kit(); k.add(this.disc(0.62, 0.22), 'wood', '#b87b4d', M(0, 0.11, 0)); k.add(geo.cyl(14), 'wood', '#e9b981', M(0, 0.8, 0, 0, 0, 0, 0.085, 1.3, 0.085)); k.add(geo.sphere(1), 'plain', '#f5c04a', M(0, 1.46, 0, 0, 0, 0, 0.13)); const shade = new THREE.CylinderGeometry(0.3, 0.62, 0.62, 20, 1, true); k.add(geo.torus(1, 0.05, 28, 6), 'plain', '#fff4dc', M(0, 1.42, 0, Math.PI / 2, 0, 0, 0.62)); k.add(geo.torus(1, 0.08, 28, 6), 'plain', '#fff4dc', M(0, 2.02, 0, Math.PI / 2, 0, 0, 0.3)); const g = k.build(); const sm = toon({ ...tex('burlap'), roughness: 1, color: '#9fb4d8', side: THREE.DoubleSide, emissive: '#ff9d3c', emissiveIntensity: 0 }, 0.3), sh = new THREE.Mesh(shade, sm); sh.position.y = 1.72; sh.castShadow = true; const h = halo('#ffb84d', 5, 0); h.position.y = 1.6; g.add(sh, h); g.position.set(x, y, z); this.root.add(g); this.bulk(x, y, z, 0, 1, [[0, 0, 0.6, 0.6, 0, 0.22], [0, 0, 0.42, 0.42, 0, 2.04]]);
    const c = { x, y, z, yaw, on: false, i: this.checks.length }; c.light = v => { c.on = v; sm.color.set(v ? '#ffd98a' : '#9fb4d8'); sm.emissiveIntensity = v ? 0.55 : 0; h.material.opacity = v ? 0.6 : 0; }; this.checks.push(c); return c;
  }
  /** 开局礼物盒：给出本关专属能力 */
  gift(x, y, z, skill) {
    const k = new Kit(); k.add(geo.rbox(1.5, 1.05, 1.5, 0.12), 'dots', '#c9443c', M(0, 0.53, 0), { ao: 0.2 }); for (const a of [0, Math.PI / 2]) k.add(geo.rbox(0.32, 1.08, 1.54, 0.04, 1), 'felt', '#d9a848', M(0, 0.53, 0, 0, a, 0)); const g = k.build(), L = new Kit(); L.add(geo.rbox(1.68, 0.34, 1.68, 0.1), 'dots', '#c9443c', M(0, 0.12, 0)); for (const a of [0, Math.PI / 2]) L.add(geo.rbox(0.34, 0.37, 1.72, 0.05, 1), 'felt', '#d9a848', M(0, 0.12, 0, 0, a, 0)); for (const s of [-1, 1]) { L.add(this.band([[0, 0.34, 0], [s * 0.22, 0.56, 0], [s * 0.56, 0.72, 0.03], [s * 0.72, 0.56, 0.05], [s * 0.5, 0.4, 0.04], [s * 0.2, 0.35, 0.02], [0, 0.33, 0]], 0.3), 'felt', '#d9a848', M(0, 0, 0, 0, s * 0.18, 0)); L.add(this.band([[0, 0.33, 0], [s * 0.26, 0.36, 0.1], [s * 0.5, 0.32, 0.2], [s * 0.78, 0.33, 0.3]], 0.26), 'felt', '#c99a3e', M(0, 0, 0, 0, -s * 0.5, 0)); } L.add(geo.rbox(0.26, 0.2, 0.32, 0.08, 3), 'felt', '#d9a848', M(0, 0.37, 0)); const lid = L.build(); lid.position.y = 1.02; g.add(lid); const h = halo('#ffe08a', 4, 0.5); h.position.y = 1.4; g.add(h); g.position.set(x, y, z); this.root.add(g);
    const c = new Collider({ x, y: y + 1.1, z, hx: 0.75, hz: 0.75, h: 1.1, r: 0.15 }); this.world.colliders.push(c); const e = { x, y, z, skill, open: false, tick: dt => { if (!e.open) { lid.position.y = 1.02 + Math.abs(Math.sin(this.t * 4)) * 0.07; lid.rotation.z = Math.sin(this.t * 8) * 0.03; } else { e.a = (e.a || 0) + dt; lid.position.y += (6 - e.a * 16) * dt; lid.position.x += 1.8 * dt; lid.rotation.z -= 5 * dt; h.material.opacity = Math.max(0, 0.9 - e.a); if (e.a > 1.4) { g.visible = false; } } } };
    e.pop = () => { e.open = true; c.on = false; }; this.ents.push(e); this.giftE = e;
  }
  hook(x, y, z, top = 30) {
    const k = new Kit(); k.add(geo.torus(0.55, 0.13, 30, 10), 'metal', '#ffc94f', M(0, 0, 0)); k.add(geo.torus(0.2, 0.08, 18, 8), 'plain', '#e2493f', M(0, 0.7, 0)); if (top) k.add(geo.cyl(6), 'plain', '#fff0d0', M(0, 0.85 + top / 2, 0, 0, 0, 0, 0.045, top, 0.045)); const g = k.build(false), h = halo('#ffd05a', 3.4, 0.5); g.add(h); g.position.set(x, y, z); this.root.add(g); const e = { x, y, z, g, tick: () => { g.rotation.y = this.t * 0.8; const s = e.hot ? 1.3 + Math.sin(this.t * 9) * 0.1 : 1; g.children.forEach(q => { if (q !== h) q.scale.set(1, 1, 1); }); h.scale.setScalar(3.4 * s); h.material.opacity = e.hot ? 1 : 0.45; } }; this.ents.push(e); this.world.hooks.push(e); return e;
  }
  /** 上升气流 */
  wind(x, z, r, y0, y1, v = 9.5) {
    const W = { x, z, r, y0, y1, v, k: 1 }; this.world.winds.push(W); const h = y1 - y0, uK = { value: 1 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: TIME, uK }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u; uniform float uTime,uK; void main(){ float s=sin((u.x*3.+u.y*${(h / 9).toFixed(2)}-uTime*.55)*6.283); float a=smoothstep(.86,1.,s)*.55+.07; a*=smoothstep(0.,.12,u.y)*(1.-smoothstep(.75,1.,u.y)); gl_FragColor=vec4(1.,1.,.94,a*uK);
      #include <colorspace_fragment>
      }` });
    const cy = []; for (const q of [1, 0.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * q * 1.15, r * q * 0.85, h, 28, 1, true), m); cy.push(c); c.position.set(x, (y0 + y1) / 2, z); c.renderOrder = 3; this.root.add(c); }
    const n = 26, sd = new THREE.InstancedMesh(this.seedGeo(), this.seedMat(), n), mm = new THREE.Matrix4(), ee = new THREE.Euler(), eq = new THREE.Quaternion(), ep = new THREE.Vector3(), es = new THREE.Vector3(0.55, 0.55, 0.55); sd.frustumCulled = false; this.root.add(sd); this.ents.push({ tick: () => { const on = W.k > 0.03 && Math.hypot(BEAR.value.x - x, BEAR.value.z - z) < 150; sd.visible = cy[0].visible = cy[1].visible = on; uK.value = W.k; if (!on) return; es.setScalar(0.55 * Math.min(1, W.k * 1.5)); for (let i = 0; i < n; i++) { const k = (i / n + this.t * 0.13) % 1, a = i * 2.4 + this.t * 1.3, q = r * (0.35 + 0.6 * ((i * 0.37) % 1)); mm.compose(ep.set(x + Math.cos(a) * q, y0 + k * h, z + Math.sin(a) * q), eq.setFromEuler(ee.set(Math.sin(this.t * 1.1 + i) * 0.45, a, Math.cos(this.t * 0.9 + i * 2) * 0.45)), es); sd.setMatrixAt(i, mm); } sd.instanceMatrix.needsUpdate = true; } }); return W;
  }
  /** 灰毛球：踩扁它，或者被它撞开 */
  bunny(x0, z0, x1, z1, y, sp = 2.2) {
    const g = new THREE.Group(), b = furry(new THREE.SphereGeometry(0.5, 24, 16), '#8b86a3', { len: 0.16, den: 13, n: 11 }); g.add(b); for (const s of [-1, 1]) { const e = new THREE.Mesh(geo.sphere(1), new THREE.MeshBasicMaterial({ color: '#fff7e0' })); e.scale.set(0.11, 0.13, 0.05); e.position.set(0.17 * s, 0.1, 0.54); const p = new THREE.Mesh(geo.sphere(1), new THREE.MeshBasicMaterial({ color: '#2a2036' })); p.scale.set(0.055, 0.07, 0.03); p.position.set(0.16 * s, 0.09, 0.585); const w = new THREE.Mesh(geo.box(), new THREE.MeshBasicMaterial({ color: '#4a4560' })); w.scale.set(0.2, 0.045, 0.04); w.position.set(0.17 * s, 0.26, 0.55); w.rotation.z = -0.35 * s; g.add(e, p, w); }
    this.root.add(g); const L = Math.hypot(x1 - x0, z1 - z0), e = { bunny: true, alive: true, x: x0, y, z: z0, g, sq: 1 }; e.tick = dt => { if (!e.alive) { e.sq = Math.max(0, e.sq - dt * 5); g.scale.set(1 + (1 - e.sq) * 0.7, Math.max(0.02, e.sq), 1 + (1 - e.sq) * 0.7); if (e.sq <= 0) g.visible = false; return; } const u = (this.t * sp / L) % 2, k = u < 1 ? u : 2 - u; e.x = x0 + (x1 - x0) * k; e.z = z0 + (z1 - z0) * k; const hop = Math.abs(Math.sin(this.t * 6 + x0)); g.position.set(e.x, y + 0.42 + hop * 0.28, e.z); g.rotation.y = Math.atan2((x1 - x0) * (u < 1 ? 1 : -1), (z1 - z0) * (u < 1 ? 1 : -1)); g.scale.set(1.08 - hop * 0.12, 0.88 + hop * 0.18, 1.08 - hop * 0.12); }; e.reset = () => { e.alive = true; e.sq = 1; g.visible = true; }; this.ents.push(e);
  }
  zone(x, y, z, hx, hy, hz, fn, o = {}) { this.zones.push({ x, y, z, hx, hy, hz, fn, once: o.once ?? true, done: false }); }

  // ---------- 布景 ----------
  pick() { const p = this.pal.colors; this._pi = ((this._pi ?? -1) + 1) % p.length; return p[this._pi]; }
  pickPat() { const p = ['dots', 'plaid', 'stripe', 'knit']; this._pp = ((this._pp ?? -1) + 1) % 4; return p[this._pp]; }
  deco(x, y, z, f, yaw = 0, s = 1) { const k = this.chunk(x, z); k.base = M(x, y, z, 0, yaw, 0, s); f(k); k.base = null; }
  bunting(a, b, n = 9, sag = 1.6) { const p = i => { const k = i / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k]; }; const k = this.chunk(a[0], a[2]); k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(...p(i)))), n * 4, 0.04, 5), 'plain', WHITE); const s = new THREE.Shape([[-.42, 0], [.42, 0], [0, -.85]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]); for (let i = 0; i < n; i++) { const q = p(i + 0.5); k.add(g, ['dots', 'plaid', 'felt'][i % 3], this.pal.colors[i % this.pal.colors.length], M(q[0], q[1], q[2], 0.1, yaw, 0)); } }
  post(x, y, z, h = 3) { this.deco(x, y, z, k => { k.add(geo.cyl(10), 'wood', '#e9b981', M(0, h / 2, 0, 0, 0, 0, 0.1, h, 0.1)); k.add(geo.sphere(1), 'plain', '#ef6a5b', M(0, h, 0, 0, 0, 0, 0.2)); }); }
  sign(x, y, z, yaw, ch) { this.deco(x, y, z, k => { k.add(geo.cyl(8), 'wood', '#b87b4d', M(0, 0.6, 0, 0, 0, 0, 0.08, 1.3, 0.08)); k.add(geo.rbox(1.5, 0.95, 0.14, 0.12), 'wood', '#f3c98e', M(0, 1.45, 0, 0, 0, 0.04)); k.add(geo.plane(), 'ch:' + ch, '#8a3f3a', M(0, 1.45, 0.085, 0, 0, 0.04, 0.95), { uv: true }); }, yaw); }

  finish() {
    for (const k of this.chunks.values()) { const g = k.build(); this.root.add(g); g.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = false; } }); }
    this.flushInst();
    // 小纽扣
    const bk = new Kit(); bk.add(new THREE.LatheGeometry([[0, -0.045], [0.27, -0.045], [0.325, -0.03], [0.35, 0], [0.34, 0.035], [0.31, 0.055], [0.275, 0.05], [0.25, 0.028], [0.2, 0.016], [0, 0.012]].filter((_, i) => !LITE || [0, 1, 3, 5, 7, 9].includes(i)).map(p => new THREE.Vector2(...p)), LITE ? 14 : 32).rotateX(Math.PI / 2), 'plain', '#ffffff'); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bk.add(geo.cyl(8), 'plain', '#5a3a4a', M(a * 0.09, b * 0.09, 0, Math.PI / 2, 0, 0, 0.042, 0.1, 0.042));
    const bg2 = THREE.mergeGeometries(bk.b.get('plain')); const list = this.pickups.filter(p => p.kind === 'btn'); this.btnMesh = new THREE.InstancedMesh(bg2, toon({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.7 }, 0.35), Math.max(1, list.length)); const c = new THREE.Color(), pc = ['#bf5a48', '#cf9f45', '#4f8f9e', '#8a9f5a', '#c08690']; list.forEach((p, i) => { p.i = i; this.btnMesh.setColorAt(i, c.set(pc[i % 5])); }); this.btnMesh.frustumCulled = false; this.btnMesh.castShadow = !LITE; this.root.add(this.btnMesh); this.btns = list;
    // 找到每颗纽扣躺着的那块布；布动它也跟着动
    for (const b of list) { if (b.w) continue; let best = null, bt = -1e9; const y = b.y - 0.75; for (const q of this.world.colliders) { const lx = q.lx(b.x, b.z), lz = q.lz(b.x, b.z); if (q.sdf(lx, lz) > 0) continue; const t = q.top(lx, lz); if (t < y + 0.5 && t > y - 1.3 && t > bt) { bt = t; best = q; } } if (best) { b.fy = bt; b.y = bt + 0.75; if (best.ent?.move) { b.c = best; b.lx = best.lx(b.x, b.z); b.lz = best.lz(b.x, b.z); b.dy = bt - best.y; } } }
  }

  // ---------- 更新 ----------
  begin() { for (const c of this.world.colliders) if (c.ent) c.begin(); }
  fixed(t, dt) { for (const e of this.ents) e.fixed?.(t + (e.off || 0), dt); }
  update(dt, t, alpha) {
    this.t = t; for (const e of this.ents) { e.sync?.(alpha); e.tick?.(dt); }
    const m = this._m ??= new THREE.Matrix4(), q = this._q ??= new THREE.Quaternion(), u = this._u ??= new THREE.Vector3(0, 1, 0), p = this._p ??= new THREE.Vector3(), s = this._s ??= new THREE.Vector3();
    const B = BEAR.value, qf = this._qf ??= new THREE.Quaternion(), qx = this._qx ??= new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.12);
    for (const b of this.btns) { // 平时安静地躺着，熊走近了才弹起来打转
      if (b.w) { const h = (t * 0.085 + b.w.o) % 1, a = t * 1.5 + b.w.o * 9; b.x = b.w.x + Math.cos(a) * b.w.r; b.z = b.w.z + Math.sin(a) * b.w.r; b.y = b.w.y0 + h * b.w.h; b.k = 1; }
      else if (b.c) { const c = b.c; b.x = c.x + c.c * b.lx + c.s * b.lz; b.z = c.z - c.s * b.lx + c.c * b.lz; b.fy = c.y + b.dy; b.y = b.fy + 0.75; }
      if (b.fy != null) { const dx = B.x - b.x, dz = B.z - b.z, near = b.on && dx * dx + dz * dz < 17 && Math.abs(B.y - b.fy) < 3; b.k += ((near ? 1 : 0) - b.k) * Math.min(1, dt * (near ? 8 : 2.5)); } else b.k = 1;
      const k = b.k; q.setFromAxisAngle(u, t * 2.4 * k + b.i * 2.4); if (k < 0.99) { qf.setFromAxisAngle(u, b.i * 2.4).multiply(qx); q.slerp(qf, 1 - k); } s.setScalar(b.on ? 0.92 : 0); m.compose(p.set(b.x, (b.fy != null ? b.fy + 0.2 + k * 0.55 : b.y) + Math.sin(t * 2.6 + b.i * 0.5) * 0.07 * k, b.z), q, s); this.btnMesh.setMatrixAt(b.i, m); } this.btnMesh.instanceMatrix.needsUpdate = true;
    for (const b of this.pickups) if (b.g) { b.g.visible = b.on; b.g.children[0].rotation.y = t * 1.8; b.g.position.y = b.y + Math.sin(t * 2) * 0.12; }
  }
  /** 翻面：平台按离玩家的距离依次变化，像一圈波纹 */
  setPhase(ph, x, z) { this.world.phase = ph; for (const e of this.ents) if (e.phase != null) e.wait = x == null ? 0 : Math.min(0.5, Math.hypot(e.x - x, e.z - z) / 90); }
  /** 机关状态：扑散的灰团、转过的风扇……存档用 */
  snapshot() { return this.mech.map(m => m.get()); }
  restore(a) { a?.forEach((q, i) => { if (q) this.mech[i]?.set(q); }); }
  respawned() { for (const e of this.ents) e.reset?.(); }
  dispose() { this.scene.remove(this.root); this.root.traverse(o => { if ((o.isMesh || o.isPoints) && o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); }
}
