// 主角：布偶小熊 himigi。朝向 +Z，脚底在 y=0，身高约 1.6。
import * as THREE from './vendor/three.js';
import { toon, tex, geo, Kit, M, plush, halo, starGeo } from './art.js';
import { seedGeo, seedMat } from './props.js';
import { LITE } from './lite.js';

const FUR = '#bd8750', CREAM = '#fff0d2', YELLOW = '#ffc949', DARK = '#33190f';
/** 软乎乎的超椭球：半径 x/y/z，e 越大越方，w(y) 控制上下胖瘦，eb 是下半部分的竖向方度（越大底越平） */
const blob = (x, y, z, e = 2, w = () => 1, d = 3, eb = e) => { if (LITE) d *= 0.5; /* 手机上少分几段 */ const g = new THREE.SphereGeometry(1, 18 * d, 13 * d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), v = b < 0 ? eb : e, Y = Math.sign(b) * Math.abs(b) ** (2 / v), R = Math.max(0, 1 - Math.abs(Y) ** v) ** (1 / v), k = R / Math.max(1e-6, (Math.abs(a) ** e + Math.abs(c) ** e) ** (1 / e)), f = w(Y); p.setXYZ(i, a * k * x * f, Y * y, c * k * z * f); } g.computeVertexNormals(); return g; };
/** 上面那种形状在 (px,py) 处的表面深度 */
const surf = ([x, y, z, e, w = () => 1, , eb = e], px, py) => { const b = py / y, f = w(b), v = b < 0 ? eb : e, r = Math.max(0, 1 - Math.abs(b) ** v) ** (e / v) - Math.abs(px / (x * f)) ** e; return r > 0 ? z * f * r ** (1 / e) : 0; };
const rb = (w, h, d, r, s = 2) => new THREE.RoundedBoxGeometry(w, h, d, s, Math.min(r, w * 0.49, h * 0.49, d * 0.49));
const lerp = (a, b, k) => a + (b - a) * k;
const tube = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; return k; };

export class Bear {
  constructor() {
    const root = this.root = new THREE.Group();        // 位置与朝向
    const sq = this.squash = new THREE.Group();        // 挤压拉伸
    const spin = this.spin = new THREE.Group();        // 翻滚/飞扑俯仰，绕重心
    spin.position.y = 0.72; root.add(sq); sq.add(spin);
    const body = this.body = new THREE.Group(); body.position.y = -0.72; spin.add(body);
    const soft = (g, o) => plush(g, FUR, o), pad = toon({ color: DARK, ...tex('felt'), roughness: 1 }, 0.3);

    // —— 躯干：梨形，正面一块奶油色圆肚皮 ——
    const torso = this.torso = new THREE.Group(); torso.position.y = 0.5; body.add(torso);
    const TS = [0.352, 0.42, 0.315, 2.6, y => 1 - 0.13 * y - 0.05 * y * y];
    torso.add(soft(blob(...TS), { mark: { glsl: 'p.z>0.&&length((p.xy-vec2(0.,-.05))/vec2(.262,.246))<1.', color: CREAM } }));
    const tail = soft(blob(0.085, 0.085, 0.08, 2)); tail.position.set(0, -0.255, -0.31); torso.add(tail);
    // —— 背后的拉链 ——
    const zip = new Kit(), top = 0.205, end = -0.17, back = y => -surf(TS, 0, y) - 0.012, N = 26, slope = y => Math.atan2(back(y + 0.01) - back(y - 0.01), 0.02);
    for (const [w, z, m, c] of [[0.036, 0, 'felt', '#8a5730'], [0.0085, -0.007, 'plain', '#4a2f20']]) { const pos = [], idx = []; for (let i = 0; i <= N; i++) { const y = top + 0.02 + (end - 0.03 - top) * i / N; pos.push(-w, y, back(y) + z, w, y, back(y) + z); if (i < N) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); zip.add(g, m, c, M(0, 0, 0), { size: 0.3 }); }
    const tooth = rb(0.019, 0.0072, 0.012, 0.003, 1); for (let i = 0; i < 36; i++) { const y = top - (top - end) * i / 35; zip.add(tooth, 'metal', '#e9c878', M((i % 2 ? 1 : -1) * 0.0068, y, back(y) - 0.011, slope(y), 0, 0)); }
    zip.add(rb(0.044, 0.018, 0.02, 0.006, 1), 'metal', '#e9c878', M(0, end - 0.012, back(end) - 0.01, slope(end), 0, 0)); torso.add(zip.build());
    const st = new THREE.CapsuleGeometry(0.0028, 0.012, 2, 5), zs = new Kit(); for (let i = 0; i < 17; i++) for (const q of [-1, 1]) { const y = top - (top - end) * i / 16; zs.add(st, 'plain', '#d9a066', M(q * 0.029, y, back(y) - 0.003, slope(y), 0, 0)); } torso.add(zs.build(false));
    const sl = new Kit(); sl.add(rb(0.056, 0.062, 0.03, 0.012, 2), 'metal', '#f0cf80', M(0, 0, 0)); sl.add(rb(0.018, 0.044, 0.02, 0.007, 2), 'metal', '#d8b05c', M(0, 0, -0.018)); const slider = sl.build(); slider.position.set(0, top - 0.03, back(top - 0.03) - 0.014); slider.rotation.x = slope(top - 0.03); torso.add(slider);
    const pk = new Kit(); pk.add(geo.torus(0.017, 0.005, 16, 6), 'metal', '#e9c878', M(0, -0.014, 0)); pk.add(rb(0.036, 0.088, 0.011, 0.005, 2), 'metal', '#f0cf80', M(0, -0.07, 0)); pk.add(rb(0.017, 0.044, 0.014, 0.005, 1), 'metal', '#b98f45', M(0, -0.074, 0)); this.pull = pk.build(); this.pull.position.set(0, -0.004, -0.032); slider.add(this.pull); this.pa = 0; this.pv = 0; this.pr = 0; this.prv = 0;
    // 剧情：第三关最后，拉链缝里透出星光
    this.zipGlow = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, top - end, 4, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.3, 0.8), transparent: true, opacity: 0 })); this.zipGlow.position.set(0, (top + end) / 2, back(0.02) - 0.002); this.zipGlow.visible = false; this.zipHalo = halo('#ffc56b', 1.7, 0); this.zipHalo.position.set(0, 0.04, -0.4); torso.add(this.zipGlow, this.zipHalo); this.zg = 0;

    // —— 头：又大又扁的圆饼脸 ——
    const head = this.head = new THREE.Group(); head.position.set(0, 0.76, 0); body.add(head);
    const HS = [0.532, 0.39, 0.455, 2.3, y => 1 - 0.055 * y, 4, 2.9], HY = 0.366; const skull = soft(blob(...HS)); skull.position.y = HY; head.add(skull);
    const MS = [0.17, 0.123, 0.115, 2.1, () => 1], MP = [0, 0.2, 0.375]; const muz = plush(blob(...MS), CREAM); muz.position.set(...MP); head.add(muz);
    const mp = (x, y, o = 0.012) => [x, y, MP[2] + surf(MS, x, y - MP[1]) + o];
    const nose = mesh(blob(0.037, 0.036, 0.02, 2), pad); nose.position.set(...mp(0, 0.24)); nose.rotation.x = -0.3; head.add(nose);
    for (const q of [-1, 1]) { const g = tube([mp(0, 0.225), mp(0, 0.2), mp(0.018 * q, 0.176), mp(0.04 * q, 0.164), mp(0.061 * q, 0.17)], 0.0125); head.add(mesh(g, pad)); const e = mesh(new THREE.SphereGeometry(0.0125, 10, 8), pad); e.position.set(...mp(0.061 * q, 0.17)); head.add(e); }
    this.eyes = [];
    for (const s of [-1, 1]) {
      // 圆眼睛：两片贴在脸上的黑色圆片（贴在侧弯的脸上，正面看会窄一点，所以宽度略大于高度）
      const e = new THREE.Group(), ex = 0.262 * s, ey = 0.285, z = surf(HS, ex, ey - HY), dx = (surf(HS, ex + 0.02, ey - HY) - surf(HS, ex - 0.02, ey - HY)) / 0.04, dy = (surf(HS, ex, ey - HY + 0.02) - surf(HS, ex, ey - HY - 0.02)) / 0.04;
      e.position.set(ex, ey, z + 0.008); e.rotation.set(Math.atan(dy), -Math.atan(dx), 0, 'YXZ'); e.add(mesh(blob(0.059, 0.049, 0.015, 2), new THREE.MeshStandardMaterial({ color: '#15161a', roughness: 0.55 }))); head.add(e); this.eyes.push(e);
      const ear = new THREE.Group(); ear.position.set(0.35 * s, 0.575, -0.02); const ef = soft(blob(0.188, 0.188, 0.1, 2.15), { mark: { glsl: `p.z>0.&&length(p.xy-vec2(${(0.026 * s).toFixed(3)},-.036))<.116`, color: YELLOW } }); ef.position.set(0.09 * s, 0.1, 0); ear.add(ef); head.add(ear); (this.ears ??= []).push(ear);
    }

    // —— 四肢：短短的，手心和脚底是黄色 ——
    this.arms = []; this.legs = [];
    for (const s of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(0.27 * s, 0.69, 0.0);
      const ag = new THREE.CapsuleGeometry(0.1, 0.24, 12, 28, 10); ag.translate(0, -0.18, 0); { const p = ag.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.min(1, Math.max(0, -p.getY(i) / 0.4)), f = 0.86 + 0.34 * Math.sin(q * 2.1); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } ag.computeVertexNormals(); }
      a.add(soft(ag, { mark: { glsl: `length(p-vec3(${(-0.075 * s).toFixed(3)},-.375,.035))<.092`, color: YELLOW } }));
      const hand = new THREE.Object3D(); hand.position.set(0, -0.37, 0.03); a.add(hand); a.hand = hand; body.add(a); this.arms.push(a);
      const l = new THREE.Group(); l.position.set(0.185 * s, 0.335, 0); const lg = blob(0.163, 0.19, 0.17, 2.9, y => 1 - 0.05 * y); lg.translate(0, -0.145, 0.012); l.add(soft(lg, { mark: { glsl: 'p.y<-.272+.012*sin(p.x*20.)', color: YELLOW } })); body.add(l); this.legs.push(l);
    }
    this.world = new THREE.Group();  // 毛线在世界坐标里
    // —— 蒲公英伞 ——
    const d = this.dandy = new THREE.Group(), dk = new Kit(); dk.add(geo.cyl(8), 'plain', '#8fbf5a', M(0, 0.55, 0, 0, 0, 0, 0.022, 1.15, 0.022)); dk.add(geo.sphere(1), 'plain', '#c9a86a', M(0, 1.12, 0, 0, 0, 0, 0.075));
    const sd = new THREE.InstancedMesh(seedGeo(), seedMat(), 54); sd.frustumCulled = false;
    for (let i = 0; i < 54; i++) { const a = i * 2.39996, y = 1 - i / 53 * 0.98, r = Math.sqrt(1 - y * y), dir = new THREE.Vector3(Math.cos(a) * r, y * 0.75 + 0.06, Math.sin(a) * r), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); const m4 = new THREE.Matrix4().compose(dir.clone().multiplyScalar(0.36).add(new THREE.Vector3(0, 1.12, 0)), q, new THREE.Vector3(0.008, 0.7, 0.008)); dk.add(geo.cyl(5), 'plain', '#f6f1e4', m4); sd.setMatrixAt(i, m4.compose(new THREE.Vector3(dir.x * 0.7, 1.12 + dir.y * 0.7, dir.z * 0.7), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a * 3)), new THREE.Vector3(0.46, 0.4, 0.46))); }
    d.add(sd);
    d.add(dk.build()); d.scale.setScalar(0.001); d.visible = false; this.arms[1].hand.add(d);
    // —— 毛线（钩索） ——
    const yk = new Kit(); yk.add(geo.cyl(8), 'thread', '#ff7a59', M(0, 0.5, 0), { uv: true }); this.yarn = yk.build(); this.yarn.visible = false; this.world.add(this.yarn);
    const bk = new Kit(); bk.add(geo.sphere(2), 'thread', '#ff7a59', M(0, 0, 0, 0, 0, 0, 0.12), { size: 0.4 }); this.ball = bk.build(); this.ball.visible = false; this.arms[1].hand.add(this.ball);
    // 手里捧的星光碎片
    this.shard = new THREE.Group(); const sg = new THREE.Mesh(starGeo(), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); sg.scale.setScalar(0.34); this.shard.add(sg, halo('#ffd76a', 3.2, 0.7)); this.shard.position.y = 2.15; this.shard.visible = false; root.add(this.shard);

    this.p = { pitch: 0, roll: 0, bob: 0, hx: 0, hy: 0, hz: 0, a0x: 0, a0z: 0, a1x: 0, a1z: 0, l0: 0, l1: 0, lz: 0, ty: 0, hd: 0, q: 1 };
    this.t = 0; this.run = 0; this.sv = 0; this.s = 1; this.flip = 0; this.flipT = 9; this.flipD = 0.42; this.idle = 0; this.blink = 2; this.mode = 'play'; this.eyeS = 1; this.lookX = 0; this.pos = new THREE.Vector3(); this.first = true;
  }

  kick(v) { this.sv += v; }          // 给挤压弹簧一个冲量
  event(type, d) {
    if (type === 'jump') this.kick(5.5); else if (type === 'jump2') { this.kick(4); this.flipT = 0; this.flipD = 0.42; } else if (type === 'dash') this.kick(3); else if (type === 'grab') this.kick(2.4); else if (type === 'climb') this.kick(2); else if (type === 'up') this.kick(-3);
    else if (type === 'land') this.kick(-Math.min(9, 1.5 + d.impact * 0.42)); else if (type === 'bounce') this.kick(9);
    else if (type === 'crouch') this.kick(-3); else if (type === 'stand') this.kick(3.2); else if (type === 'curl') { this.kick(-2.5); this.flipT = 0; this.flipD = 0.22; } else if (type === 'drop') this.kick(4.5); else if (type === 'plop') this.kick(-9 - Math.min(4, d.h * 0.6));
  }

  /** s: { x,y,z,yaw, vx,vy,vz, ground,glide,dive,slide,crouch,plop,arm,rest,hook,inWind, floor } */
  update(dt, s) {
    this.t += dt; const t = this.t, p = this.p, sp = Math.hypot(s.vx, s.vz), g = { pitch: 0, roll: 0, bob: 0, hx: 0, hy: 0, hz: 0, a0x: 0, a0z: 0.28, a1x: 0, a1z: 0.28, l0: 0, l1: 0, lz: 0, ty: 0, hd: 0, q: 1 };
    this.pos.set(s.x, s.y, s.z); this.floorY = s.floor ?? -1e9; this.root.position.copy(this.pos); this.root.rotation.y = s.yaw; let rate = 14; this.lying = false;
    let ey = 1; this.idle = s.ground && sp < 0.3 && this.mode === 'play' && !s.crouch && !(s.rest > 0) ? this.idle + dt : 0;
    if (this.mode === 'sit') { g.bob = -0.17; g.l0 = g.l1 = -1.5; g.lz = 0.22; g.a0x = -0.5 + Math.sin(t * 1.3) * 0.05; g.a1x = -0.5; g.a0z = 0.3; g.a1z = 0.3; g.hx = -0.12 + Math.sin(t * 0.7) * 0.06; g.hy = Math.sin(t * 0.43) * 0.35; g.hz = Math.sin(t * 0.6) * 0.06; }
    else if (this.mode === 'cheer') { const j = Math.abs(Math.sin(t * 5)); g.bob = j * 0.28; g.a0x = g.a1x = -2.9; g.a0z = 0.35; g.a1z = 0.35; g.hx = -0.28; g.l0 = -0.25 * j; g.l1 = 0.25 * j; this.root.rotation.y += 0; rate = 18; }
    else if (s.hook) { const k = Math.max(-0.9, Math.min(0.9, s.swing || 0)); g.pitch = k; g.a1x = -3.05; g.a1z = 0.12; g.a0x = 0.35; g.a0z = 0.75; g.l0 = 0.35 + Math.sin(t * 6) * 0.12; g.l1 = -0.25 + Math.sin(t * 6 + 1) * 0.12; g.hx = -0.3; rate = 10; }
    else if (s.ledge) { // 抓边：两手扒着、脚蹬墙；翻上去：手往下撑，先跨一条腿
      const u = s.ledge.up ? s.ledge.u : 0, w = Math.sin(t * 5) * 0.12; rate = 20;
      if (!s.ledge.up) { g.pitch = 0.16; g.a0x = g.a1x = -2.55; g.a0z = g.a1z = 0.35; g.l0 = -0.35 + w; g.l1 = -0.15 - w; g.hx = -0.34; }
      else if (u < 0.5) { const k = u / 0.5; g.pitch = 0.2 + k * 0.42; g.a0x = g.a1x = -2.2 + k * 1.7; g.a0z = g.a1z = 0.25 + k * 0.3; g.l0 = -0.4 - k * 1.1; g.l1 = 0.35 * k; g.hx = -0.3; g.roll = k * 0.1; }
      else { const k = (u - 0.5) / 0.5; g.pitch = 0.6 * (1 - k); g.a0x = g.a1x = -0.5 + k * 0.3; g.a0z = g.a1z = 0.5; g.l0 = -1.4 * (1 - k); g.l1 = 0.7 * (1 - k); g.hx = -0.25 * (1 - k); g.roll = 0.1 * (1 - k); }
    }
    else if (s.dive || s.slide > 0) { this.lying = true; const f = s.dive ? Math.max(-0.25, Math.min(0.45, -s.vy * 0.045)) : 0.08; g.pitch = 1.32 + f; g.a0x = g.a1x = -2.85; g.a0z = g.a1z = 0.32; g.l0 = 0.25 + Math.sin(t * 26) * 0.12; g.l1 = 0.25 - Math.sin(t * 26) * 0.12; g.lz = 0.14; g.hx = -0.75; g.bob = s.slide > 0 ? -0.24 : -0.06; rate = 24; }
    else if (s.plop === 1) { g.bob = 0.2; g.l0 = g.l1 = -1.5; g.lz = 0.12; g.a0x = g.a1x = -1.15; g.a0z = g.a1z = 0; g.hx = 0.34; g.q = 0.9; ey = 0.12; rate = 30; } // 抱成一团，原地翻一圈
    else if (s.plop === 2) { const w = Math.sin(t * 34) * 0.1; g.pitch = -0.16; g.bob = -0.04; g.l0 = -1.42 + w; g.l1 = -1.42 - w; g.lz = 0.34; g.a0x = -2.5 + w; g.a1x = -2.5 - w; g.a0z = g.a1z = 0.8; g.hx = 0.12; g.q = 1.08; ey = 0.12; rate = 32; } // 屁股朝下，手脚被风吹得往上翘
    else if (s.rest > 0) { g.bob = -0.17; g.pitch = 0.06; g.l0 = g.l1 = -1.5; g.lz = 0.36; g.a0x = g.a1x = -0.35; g.a0z = g.a1z = 0.85; g.hx = 0.16; g.hd = 0.05; ey = 0.12; rate = 40; } // 一屁股坐稳
    else if (s.glide) { g.a1x = -3.05; g.a1z = 0.1; g.a0x = -0.5; g.a0z = 0.95; g.l0 = 0.3 + Math.sin(t * 3) * 0.2; g.l1 = 0.15 - Math.sin(t * 3) * 0.2; g.pitch = 0.1 + sp * 0.018; g.roll = Math.sin(t * 2.2) * 0.09; g.hx = -0.2; rate = 9; }
    else if (s.crouch) { // 蹲着：屁股往下坐、膝盖分开、两手搭在膝上；挪步时左右一摇一摆
      const k = Math.min(1, sp / 2.6); this.run += dt * (sp > 0.2 ? 5 + sp * 3 : 0); const a = Math.sin(this.run) * k, b = Math.sin(t * 2.6) * (1 - k);
      g.bob = -0.17 + Math.abs(Math.cos(this.run)) * 0.03 * k + b * 0.006; g.pitch = 0.28; g.l0 = -0.95 + a * 0.4; g.l1 = -0.95 - a * 0.4; g.lz = 0.52; g.a0x = -0.8 - a * 0.2; g.a1x = -0.8 + a * 0.2; g.a0z = g.a1z = 0.5; g.hx = -0.27 + b * 0.02; g.hd = 0.1; g.q = 0.83; g.roll = a * 0.09; g.hz = -a * 0.06; rate = 20;
    }
    else if (!s.ground) {
      const up = Math.max(-1, Math.min(1, s.vy / 9)); g.pitch = sp * 0.018 * (up > 0 ? 1 : 0.3);
      if (up > 0) { g.a0x = -1.2 - up * 1.5; g.a1x = -0.5 - up * 1.6; g.a0z = g.a1z = 0.5; g.l0 = -0.95 * up - 0.1; g.l1 = 0.65 * up; g.hx = -0.2; }
      else { const w = Math.sin(t * 22) * 0.18 * -up; g.a0x = -2.2 + w; g.a1x = -2.2 - w; g.a0z = g.a1z = 0.85; g.l0 = -0.35 + w; g.l1 = 0.1 - w; g.hx = 0.18; }
      if (s.arm >= 0) { g.l0 = g.l1 = -1.2; g.a0x = g.a1x = -0.9; g.a0z = g.a1z = 0.2; g.hx = 0.25; rate = 22; } // 刚按下蹲键：先把腿收起来
      if (this.flipT < this.flipD) { g.l0 = g.l1 = -1.3; g.a0x = g.a1x = -1.1; g.hx = 0.4; rate = 26; }
    } else if (sp > 0.4) {
      const k = Math.min(1, sp / 7.6); this.run += dt * (3.5 + sp * 1.9); const a = Math.sin(this.run), b = Math.abs(Math.cos(this.run));
      g.l0 = a * (0.45 + 0.6 * k); g.l1 = -a * (0.45 + 0.6 * k); g.a0x = -a * (0.35 + 0.65 * k); g.a1x = a * (0.35 + 0.65 * k); g.a0z = g.a1z = 0.3 + 0.18 * k; g.bob = b * 0.085 * k; g.pitch = 0.2 * k; g.roll = a * 0.055; g.hx = -0.13 * k; g.hz = -a * 0.05; g.ty = a * 0.14 * k; rate = 22;
      g.roll += Math.max(-0.22, Math.min(0.22, -(s.turn || 0) * 0.05));
      this.stepped = Math.sign(a) !== this.lastA; this.lastA = Math.sign(a);
    } else {
      const b = Math.sin(t * 2.4); g.bob = b * 0.007; g.a0z = g.a1z = 0.26 + b * 0.03; g.hz = Math.sin(t * 1.1) * 0.03;
      if (this.idle > 4) { const q = (this.idle - 4) % 9; if (q < 3) { g.hy = Math.sin(q * 2.1) * 0.65; } else if (q > 5 && q < 6.8) { g.a1x = -2.7; g.a1z = 0.15 + Math.sin(t * 13) * 0.3; g.hz = 0.14; } }
      if (this.idle > 16) { g.bob = -0.17; g.l0 = g.l1 = -1.5; g.lz = 0.2; g.hx = 0.18; ey = 0.15; }
    }
    if (sp <= 0.4 || !s.ground) this.stepped = false;
    const k = 1 - Math.exp(-rate * dt); for (const q in p) p[q] = lerp(p[q], g[q], k);
    // 空翻
    this.flipT += dt; const f = Math.min(1, this.flipT / this.flipD), fl = this.flipT < this.flipD ? (1 - (1 - f) ** 2.2) * Math.PI * 2 : 0;
    this.spin.rotation.set(p.pitch + fl, 0, p.roll); this.spin.position.y = 0.72 + p.bob;
    // 挤压弹簧
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { this.sv += (-320 * (this.s - p.q) - 17 * this.sv) * h; this.s += this.sv * h; }
    this.s = Math.max(0.6, Math.min(1.35, this.s)); const w = 1 / Math.sqrt(this.s); this.squash.scale.set(w, this.s, w);
    this.head.rotation.set(p.hx, p.hy, p.hz); this.head.position.y = 0.76 - p.hd; this.torso.rotation.y = p.ty;
    const [A, B] = this.arms, [C, D] = this.legs; const sp2 = (x, z) => { const q = Math.max(0, Math.min(1, (-x - 0.9) / 1.3)); return Math.max(z + 0.12, 0.98 * q * q * (3 - 2 * q)); }; /* 头很大，抬手时往两边张开，别插进脸里 */ A.rotation.set(p.a0x, 0, -sp2(p.a0x, p.a0z)); B.rotation.set(p.a1x, 0, sp2(p.a1x, p.a1z)); C.rotation.set(p.l0, 0, -p.lz); D.rotation.set(p.l1, 0, p.lz);
    const earLag = Math.max(-0.5, Math.min(0.5, s.vy * 0.03)); this.ears.forEach((e, i) => { e.rotation.x = lerp(e.rotation.x, -earLag, k); });
    this.blink -= dt; if (this.blink < 0) this.blink = 2 + Math.random() * 3; if (this.blink < 0.12) ey = 0.12; this.eyeS = lerp(this.eyeS, ey, 1 - Math.exp(-40 * dt)); this.eyes.forEach(e => e.scale.y = this.eyeS);
    // 道具
    const gs = s.glide ? 1 : 0, cs = this.dandy.scale.x, ns = lerp(cs, gs, 1 - Math.exp(-16 * dt)); this.dandy.visible = ns > 0.03; this.dandy.scale.setScalar(Math.max(0.001, ns)); this.dandy.quaternion.copy(B.quaternion).invert().multiply((this._q ??= new THREE.Quaternion()).setFromEuler((this._e ??= new THREE.Euler()).set(0, 0, 0.34)));
    this.zg = lerp(this.zg, this.heartOn ? 1 : 0, 0.06); this.zipGlow.visible = this.zg > 0.02; this.zipGlow.material.opacity = this.zg; this.zipGlow.scale.x = this.zg * (1 + Math.sin(t * 4) * 0.2); this.zipHalo.material.opacity = this.zg * (0.5 + Math.sin(t * 4) * 0.14);
    // 拉头：一个小单摆，跟着跑跳甩动
    { const ax = Math.max(-40, Math.min(40, (s.vy - (this.lvy ?? s.vy)) / Math.max(dt, 0.004))) * 0.05, tx = Math.max(0.12, 0.12 + sp * 0.03 - s.vy * 0.045 - p.pitch * 0.9), n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; this.lvy = s.vy; this.pv += Math.abs(ax) * 0.35; for (let i = 0; i < n; i++) { this.pv += (-150 * (this.pa - tx) - 6 * this.pv) * h; this.pa += this.pv * h; const tr = -p.roll - p.ty * 2; this.prv += (-120 * (this.pr - tr) - 5 * this.prv) * h; this.pr += this.prv * h; } if (this.pa < 0.05) { this.pa = 0.05; this.pv = Math.abs(this.pv) * 0.3; } this.pa = Math.min(this.pa, 2.4); this.pull.rotation.set(this.pa, 0, Math.max(-0.9, Math.min(0.9, this.pr))); }
    if (this.shard.visible) { this.shard.rotation.y = t * 2; this.shard.position.y = 2.15 + Math.sin(t * 3) * 0.06; }
    this.root.updateMatrixWorld(true);
    if (s.hook) { const a = this._h ??= new THREE.Vector3(), b = this._g ??= new THREE.Vector3(), up = this._u ??= new THREE.Vector3(0, 1, 0); this.arms[1].hand.getWorldPosition(a); b.set(s.hook.x, s.hook.y, s.hook.z).sub(a); const L = b.length(), e = Math.min(1, (s.hookT || 0) / 0.09); this.yarn.position.copy(a); this.yarn.scale.set(0.045, L * e, 0.045); this.yarn.quaternion.setFromUnitVectors(up, b.divideScalar(L)); }
    this.yarn.visible = this.ball.visible = !!s.hook;
  }
}
