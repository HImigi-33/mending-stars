// 停摆钟楼的远景。只往场景树放东西，钟、挂环、平台和存档仍由各章自己管。
import * as THREE from './vendor/three.js';
import { M, geo, halo, rng, starGeo } from './art.js';
import { LITE } from './lite.js';
import { BEAT } from './mech2.js';
import { Fast, paint, spin, at, shafts, motes, under, floss, BRASS, CREAM } from './halls.js';

const PI = Math.PI, TAU = 2 * PI, gold = '#ffcf79', ink = '#28325c';
const block = new THREE.BoxGeometry(), bead = new THREE.SphereGeometry(1, LITE ? 8 : 12, LITE ? 5 : 8);
const box = (k, c, x, y, z, w, h, d, mt = 'wood', rz = 0) => k.add(block, mt, c, M(x, y, z, 0, 0, rz, w, h, d));
const dot = (k, c, x, y, z, s, mt = 'glow') => k.add(bead, mt, c, M(x, y, z, 0, 0, 0, s));
const rim = (k, r, w, c = BRASS, z = 0, mt = 'metal') => k.add(geo.torus(r, w, 80, 6), mt, c, M(0, 0, z));
const mount = (L, k, x = 0, y = 0, z = 0) => {
  const g = k.build(false); g.position.set(x, y, z); L.root.add(g); return g;
};
// 远处的织画和玻璃只做一张贴图，重新进关复用。曲面以本地坐标绘制。
function print(L, shape, map, x, y, z, opts = {}) {
  const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, ...opts }));
  m.position.set(x, y, z); L.root.add(m); return m;
}
function mist(L, fog, after, k = 56, far = 435) {
  const d = L.def;
  d.sky = { ...d.sky, near: k, far, fog };
  d.sky2 = { ...d.sky2, near: k, far, fog: after || fog };
}
function dust(L, color, power = 0.68) {
  motes(L, 'dust', 360, [63, 38, 72], 0.045, color, [0.14, 0.12, -0.08], power);
}
// 用一根管线串起灯珠，按弧长取样，灯串本身不参与挂环瞄准。
function string(k, a, b, sag, n, colors, radius = 0.36) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u), z = a[2] + (b[2] - a[2]) * u;
    pts.push(new THREE.Vector3(x, y, z));
    if (i && colors) dot(k, colors[i % colors.length], x, y - radius, z, radius);
  }
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.085, 4), 'metal', '#684931');
}
function medallion(L, x, y, z, r, face, trim = BRASS) {
  const k = new Fast();
  rim(k, r, r * 0.062, trim); rim(k, r * 0.929, r * 0.015, gold, 0.3, 'glow');
  for (let j = 0; j < 48; j++) { const a = TAU * j / 48; dot(k, j % 4 ? trim : gold, r * Math.sin(a), r * Math.cos(a), r * 0.061, r * (j % 4 ? 0.014 : 0.027), j % 4 ? 'metal' : 'glow'); }
  mount(L, k, x, y, z);
  return print(L, new THREE.CircleGeometry(r, 64), face, x, y, z);
}
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function braid(g, r, c, w, dash = []) {
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]);
}
function sparkle(g, x, y, s, c) {
  at(g, x, y, () => { g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * PI / 4, r = j % 2 ? s * 0.25 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = c; g.fill(); });
}

// 六 · 天象仪。穹顶上的星图是固定的，铜轨和行星随秒针一起进动。
function skyAtlas() {
  return paint('orrery-atlas', 2048, 1024, (g, w, h) => {
    const r = rng(211), sky = g.createLinearGradient(0, 0, 0, h);
    ['#121c48', '#292656', '#524474', '#a86e8b'].forEach((c, i) => sky.addColorStop(i / 3, c));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 45; i++) {
      g.beginPath(); g.ellipse(w / 2, h / 2, 1200, 185 + i * 29, i * 0.085, 0, TAU);
      g.strokeStyle = '#edcb892f'; g.lineWidth = 1.8; g.stroke();
    }
    for (let j = 0; j < 1750; j++) disc(g, r() * w, r() * h, 0.45 + 2.15 * r(), j % 3 ? '#fff2c9ad' : '#a4caff');
    for (let i = 0; i < 23; i++) {
      let x = r() * w, y = r() * h; g.beginPath();
      const pts = [];
      for (let j = 0; j < 6; j++) { x += 30 + r() * 70; y += r() * 150 - 75; pts.push([x, y]); g.lineTo(x, y); }
      g.lineWidth = 2; g.strokeStyle = '#b4caff82'; g.stroke();
      for (const [u, v] of pts) sparkle(g, u, v, 5 + r() * 12, '#ffe3a2');
    }
  });
}
function moonFace() {
  return paint('orrery-moon', 1024, 1024, g => {
    g.translate(512, 512); disc(g, 0, 0, 512, '#342d59');
    for (const r of [450, 422, 314]) braid(g, r, '#e8b770', 4);
    braid(g, 436, '#ffd889', 12, [5, 14]);
    spin(g, 32, i => { g.fillStyle = i % 2 ? '#e3a660' : '#ffe9b4'; g.beginPath(); g.moveTo(-22, -302); g.lineTo(0, i % 2 ? -370 : -408); g.lineTo(22, -302); g.fill(); });
    disc(g, 0, 0, 306, '#483f80'); disc(g, 0, 0, 265, '#ffe4a5'); disc(g, 87, -42, 246, '#483f80');
    sparkle(g, 87, -21, 131, '#fff8cf'); sparkle(g, 0, 149, 40, gold); sparkle(g, -50, -164, 38, '#fff4dc');
  }, false);
}
export function planetarium(L) {
  if (LITE) L.skipRand(3309); // 补回原山谷叶片在 flushInst 中的洗牌次数
  mist(L, '#4c457f', '#d99296', 61, 448);
  const dome = print(L, new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), skyAtlas(), 0, 39, -131);
  dome.scale.set(84, 165, 211);
  const roof = print(L, new THREE.SphereGeometry(1, 52, 12, 0, TAU, 0, PI / 2), skyAtlas(), 0, 120, -131);
  roof.scale.set(84, 42, 211);
  const chart = print(L, new THREE.CircleGeometry(1, 64), skyAtlas(), 0, -27, -131);
  chart.scale.set(85, 214, 1); chart.rotation.x = -PI / 2;
  const cage = new Fast();
  for (const y of [-23, -18, 52, 94, 113]) cage.add(geo.torus(1, y === -18 ? 0.014 : 0.005, 104, 6), 'metal', BRASS, M(0, y, -131, PI / 2, 0, 0, 82, 208, 95));
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * TAU, x = 81 * Math.cos(a), z = -131 + 205 * Math.sin(a);
    box(cage, '#936546', x, 45, z, 1.3, 146, 1.3, 'metal');
    for (const y of [0, 53, 92]) dot(cage, gold, x, y, z, 1.2);
  }
  mount(L, cage);
  const window = medallion(L, 0, 46, -310, 27.5, moonFace());
  const r = rng(306);
  // 斜挂的黄道带，中央给钩索留足空间。
  L.span(10, -290, 74, (k, a, b, i) => {
    const z = (a + b) / 2, w = i === 3 ? 56 : 70;
    k.base = M(0, 21 + i * 6, z, 0, 0.25 * (i % 2 ? -1 : 1), 0);
    rim(k, w, 0.78); rim(k, w - 2.5, 0.14, '#ffbd75', 0, 'glow');
    for (let j = 0; j < 60; j++) {
      const ang = TAU * j / 60;
      box(k, gold, (w - 1.3) * Math.sin(ang), (w - 1.3) * Math.cos(ang), 0, 0.27, j % 5 ? 1.8 : 3.6, 0.36, 'metal', -ang);
    }
    k.base = null;
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
      const x = s * (39 + 13 * r()), q = b + j * 24, y = 4 + 45 * r(), size = 1.1 + 1.65 * r();
      box(k, gold, x, (120 + y) / 2, q, 0.08, 120 - y, 0.08);
      k.add(starGeo(), 'lum', j % 2 ? '#ffcc74' : '#99c5ff', M(x, y, q, 0.3, -s * 0.7, r(), size));
    }
  });
  const mobiles = [];
  for (const [i, radius, tilt, y] of [[0, 45, 0.16, 26], [1, 57, -0.43, 32], [2, 70, 0.34, 38]]) {
    const k = new Fast(); rim(k, radius, 0.48);
    for (let j = 0; j < 52; j++) {
      const a = j / 52 * TAU; dot(k, gold, radius * Math.cos(a), radius * Math.sin(a), 0, j % 4 ? 0.18 : 0.52);
    }
    const pivot = mount(L, k, 0, y, -176); pivot.rotation.x = PI / 2 + tilt;
    const orbs = new Fast();
    for (const s of [-1, 1]) {
      orbs.base = M(s * radius, 0, 0, 0, 0.5, 0.32 * s);
      const size = [4.4, 7.5, 5.4][i];
      orbs.add(geo.sphere(2), 'stripe', ['#72bebc', '#ef9562', '#a798ea'][i], M(0, 0, 0, 0, 0, 0.5, size), { size: 0.42 });
      rim(orbs, size * 1.38, 0.36, gold); rim(orbs, size * 1.61, 0.15, '#ffd57e', 0, 'glow');
    }
    const model = orbs.build(false); pivot.add(model); mobiles.push(model);
  }
  L.ents.push({ tick: () => {
    const u = (L.R.elapsed || 0) / 30;
    for (const [i, model] of mobiles.entries()) model.rotation.z = [0.25, -0.31, 0.48][i] + (i === 1 ? -1 : 1) * u * (0.52 + i * 0.076);
    window.material.color.setRGB(0.92 + u * 0.5, 0.9 + u * 0.26, 1.15 - u * 0.28);
    dome.material.color.setRGB(0.9 + u * 1.15, 0.92 + u * 0.44, 1.24 - u * 0.1);
  } });
  for (const z of [-58, -224]) {
    const sun = halo('#ffca7b', 32, 0.82); sun.position.set(33, z === -58 ? 21 : 49, z); L.root.add(sun);
  }
  shafts(L, [[-45, 85, -55, 72, -108, -22, 13, 30], [51, 93, -198, -80, -100, 50, 9, 26], [-18, 89, -285, 20, -100, 55, 16, 50]], '#eabaff', 0.19);
  dust(L, '#fff1ab');
}

const blackout = new THREE.MeshBasicMaterial({ visible: false });
const dimCloth = new THREE.MeshBasicMaterial({ color: '#312947', vertexColors: true, fog: false, side: THREE.DoubleSide });
const dimWall = new THREE.MeshBasicMaterial({ color: '#0f0d24', fog: false, side: THREE.DoubleSide });

// 三 · 条纹马戏篷。帐布顺着椭圆形的看台下垂，灯从篷顶一直牵到场边。
function circusCloth() {
  return paint('big-top', 1024, 1024, g => {
    for (let j = 0; j < 4; j++) {
      const x = j * 256, c = g.createLinearGradient(x, 0, x + 256, 0);
      const colors = j % 2 ? ['#805655', '#edb577', '#ffdd99', '#a57764'] : ['#511639', '#9e2642', '#cd494e', '#691738'];
      colors.forEach((v, i) => c.addColorStop([0, 0.29, 0.6, 1][i], v));
      g.fillStyle = c; g.fillRect(x, 0, 256, 1024);
      for (const off of [9, 248]) for (let y = 0; y < 1024; y += 32) {
        g.fillStyle = '#ffdb9477'; g.fillRect(x + off, y, 3, 15);
      }
      for (const y of [390, 807]) sparkle(g, x + 128, y, 54, j % 2 ? '#922845' : '#ffd981');
      g.fillStyle = '#40234c'; g.fillRect(x, 0, 256, 135);
      g.fillStyle = gold; g.fillRect(x, 117, 256, 7);
      disc(g, x + 128, 53, 19, '#edc683');
    }
    g.fillStyle = '#49223e'; g.fillRect(0, 853, 1024, 171);
    for (let j = 0; j < 8; j++) {
      const x = j * 128 + 64;
      g.beginPath(); g.moveTo(x - 64, 852); g.lineTo(x + 64, 852); g.lineTo(x, 981); g.fillStyle = j % 2 ? '#ad2949' : '#1d6679'; g.fill();
      disc(g, x, 980, 12, '#ffd879');
    }
  });
}
function ponySign() {
  return paint('pony', 1024, 1024, g => {
    g.translate(512, 512); disc(g, 0, 0, 512, '#72213e');
    braid(g, 403, '#ffbe65', 15); braid(g, 430, '#fff0a8', 20, [12, 32]);
    disc(g, 0, 0, 390, '#144761');
    spin(g, 11, () => sparkle(g, 0, -336, 30, '#ffc76a'));
    // 摇马、红色马鞍和一弯月牙底座
    g.fillStyle = '#ffdc93'; g.fill(new Path2D('M-241 38 Q-220 -162 -86 -64 L67 -65 L119 -167 Q145 -217 204 -210 L242 -258 L235 -197 L301 -115 Q283 -79 203 -101 L163 19 L240 142 L180 156 L83 55 Q0 102 -87 46 L-151 158 L-208 139 L-151 14 Q-172 -12 -165 -49 Q-223 35 -262 98 Z'));
    disc(g, 207, -157, 12, '#34234c'); g.fillStyle = '#c8334e'; g.fillRect(-99, -87, 138, 90); sparkle(g, -32, -42, 32, '#ffe4a9');
    g.lineWidth = 29; g.lineCap = 'round'; g.strokeStyle = '#ffb25a'; g.beginPath(); g.moveTo(-259, 104); g.quadraticCurveTo(0, 276, 267, 106); g.stroke();
  }, false);
}
export function bigTop(L) {
  if (LITE) L.skipRand(2805); // 补回原山谷叶片在 flushInst 中的洗牌次数
  mist(L, '#9c6272', '#d99175', 54, 423);
  const w = 76, d = 174, cz = -112, apex = -145, bulbs = ['#ffcca3', '#ff9370', '#ffe895', '#84dddc'];
  const point = (a, u = 1) => [u * w * Math.sin(a), cz + u * d * Math.cos(a)];
  for (const roof of [false, true]) {
    const cloth = new THREE.PlaneGeometry(1, 1, LITE ? 128 : 256, 12), p = cloth.attributes.position, uv = cloth.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i), v = uv.getY(i), a = u * TAU, k = 1 - v, wave = Math.sin(16 * a) ** 2, [x, z] = point(a, 1 - 0.032 * wave);
      if (roof) p.setXYZ(i, x * k, 48 + v * (38 + 32 * v) - wave * k * 5, apex + (z - apex) * k);
      else p.setXYZ(i, x, -32 + v * 80 - wave * v * 5, z);
      uv.setX(i, 8 * u);
    }
    print(L, cloth, circusCloth(), 0, 0, 0, { color: roof ? '#fff6ea' : '#daabb3' });
  }
  const k = new Fast(), festoons = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU, [x, z] = point(a, 0.96), [x1, z1] = point(a + TAU / 16, 0.96);
    box(k, '#64333e', x, 9, z, 1.6, 83, 1.6);
    for (const y of [4, 32, 46]) dot(k, BRASS, x, y, z, 1.65, 'metal');
    const f = new Fast();
    string(f, [0, 112, apex], [x, 45, z], 15, 25, bulbs, 0.56);
    for (const h of [33, 37]) string(f, [x, h, z], [x1, h, z1], 9, 12, bulbs, 0.58);
    festoons.push(mount(L, f));
  }
  mount(L, k);
  medallion(L, 0, 33, -262, 26, ponySign());
  const curtain = new Fast();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (33 + 2.35 * i);
      curtain.add(geo.cyl(12), 'felt', i % 2 ? '#882443' : '#b42c4a', M(x, 17, -254 + i * 2.4, 0, 0, 0, 2.5, 84, 3.2));
      dot(curtain, gold, x, 10, -250 + i * 2.4, 1.42);
    }
  }
  mount(L, curtain);
  // 第十一圈全场熄灯。保留木马、小熊、嘀嗒，暗处仍看得见台沿，失足后能走回来。
  const car = L.R.car, lit = new Set([car.base, car.inner, car.mirror, car.top, car.pole].map(c => c.ent.holder));
  lit.add(L.birdE.g);
  const pool = print(L, new THREE.PlaneGeometry(25, 25), paint('last-lap', 256, 256, g => {
    const gradient = g.createRadialGradient(128, 128, 74, 128, 128, 127);
    gradient.addColorStop(0, '#ffbb68a8'); gradient.addColorStop(0.65, '#f2753b33'); gradient.addColorStop(1, '#ea7e3600');
    g.fillStyle = gradient; g.fillRect(0, 0, 256, 256);
  }, false), 0, 8.12, -150, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  pool.rotation.x = -PI / 2; pool.visible = false; lit.add(pool);
  const normal = new Map();
  function midnight(obj) {
    if (lit.has(obj)) return;
    if (obj.material) {
      normal.set(obj, obj.material);
      obj.material = obj.isInstancedMesh || obj.material.transparent || !obj.isMesh ? blackout : obj.geometry.attributes.color ? dimCloth : dimWall;
    }
    for (const child of obj.children) midnight(child);
  }
  L.ents.push({ tick: () => {
    const hush = L.R.laps === 10;
    if (hush === pool.visible) return;
    pool.visible = hush;
    for (const lights of festoons) lights.visible = !hush;
    if (hush) midnight(L.root);
    else {
      for (const [obj, material] of normal) obj.material = material;
      normal.clear();
    }
  } });
  under(L, 0, -28, 65, -291, 80, '#632545');
  floss(L, 45, -282, 70, -26, 160, ['#8f5360', '#d99882', '#713652', '#d4766e'], 7.4, 44);
  shafts(L, [[0, 99, apex, 45, -116, 22, 5, 33], [0, 99, apex, -38, -116, -26, 6, 29], [0, 99, apex, 5, -108, 92, 4, 27]], '#ffcd79', 0.32);
  dust(L, '#ffe39a');
}

// 二 · 从剖开的娃娃屋之间追车。墙纸上印着窗、画框和家具，灯罩、书脊、隔板有真实纵深。
function rooms() {
  return paint('lit-rooms', 1536, 1024, g => {
    const r = rng(402), colors = ['#b85452', '#29676f', '#664471', '#ad6563', '#637792', '#a2493a'];
    for (let j = 0; j < 6; j++) {
      g.save(); g.translate(j % 3 * 512, Math.floor(j / 3) * 512);
      g.fillStyle = colors[j]; g.fillRect(0, 0, 512, 512);
      for (let x = 0; x < 512; x += 32) { g.fillStyle = '#ffdfbf1a'; g.fillRect(x, 0, 12, 512); }
      g.fillStyle = '#472639'; g.fillRect(0, 407, 512, 105);
      for (let x = 20; x < 500; x += 90) { g.strokeStyle = '#dfa47a'; g.lineWidth = 4; g.strokeRect(x, 426, 75, 70); }
      if (j % 3 === 0) {
        g.fillStyle = '#532c44'; g.fillRect(234, 40, 255, 362);
        for (let t = 0; t < 4; t++) for (let x = 249; x < 468;) {
          const w = 12 + 22 * r(), h = 34 + 42 * r(), y = 131 + t * 83;
          g.fillStyle = [gold, '#49a592', '#dc5442', '#ede0bc'][r() * 4 | 0]; g.fillRect(x, y - h, w, h);
          g.fillStyle = '#683253'; g.fillRect(x, y - 14, w, 5); x += w + 4;
        }
      } else if (j % 3 === 1) {
        g.fillStyle = '#ffc676'; g.fillRect(188, 48, 264, 310);
        g.fillStyle = '#263762'; g.fillRect(202, 61, 236, 286);
        disc(g, 367, 112, 34, '#ffeca6'); sparkle(g, 249, 169, 19, CREAM);
        for (let t = 0; t < 5; t++) { g.fillStyle = '#523450'; g.fillRect(211 + t * 45, 235 - 40 * r(), 41, 114); }
        g.fillStyle = '#f5b365'; g.fillRect(313, 50, 12, 304); g.fillRect(197, 200, 244, 13);
        g.fillStyle = '#862c43'; for (const x of [175, 430]) g.fillRect(x, 0, 32, 389);
      } else {
        disc(g, 324, 177, 125, gold); disc(g, 324, 177, 112, '#204453');
        for (const x of [275, 373]) disc(g, x, 134, 29, '#d9935d');
        disc(g, 324, 186, 70, '#ce8958'); disc(g, 324, 207, 32, CREAM);
        for (const x of [292, 356]) disc(g, x, 171, 8, ink);
        disc(g, 324, 194, 13, ink);
        g.fillStyle = '#f0956d'; g.fillRect(196, 351, 247, 71);
      }
      const lamp = g.createRadialGradient(115, 177, 13, 115, 177, 235);
      lamp.addColorStop(0, '#fff1a8'); lamp.addColorStop(0.37, '#ffb25797'); lamp.addColorStop(1, '#f04d1100');
      g.fillStyle = lamp; g.fillRect(0, 0, 512, 512); g.restore();
    }
  });
}
function clockFace() {
  return paint('stopped-dial', 1024, 1024, g => {
    g.translate(512, 512); disc(g, 0, 0, 512, '#fac675'); disc(g, 0, 0, 407, '#ffebbe');
    for (const r of [440, 395, 267]) braid(g, r, '#913e35', 6);
    spin(g, 60, j => { g.fillStyle = '#562440'; g.fillRect(-4, -428, 8, j % 5 ? 12 : 27); });
    g.fillStyle = '#46223b'; g.font = 'bold 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) g.fillText(i, 330 * Math.sin(i * PI / 6), -330 * Math.cos(i * PI / 6));
    for (const [a, len] of [[TAU * 7 / 60, 269], [TAU * (3 + 7 / 60) / 12, 194]]) {
      g.save(); g.rotate(a); g.beginPath(); g.moveTo(-21, 58); g.lineTo(0, -len); g.lineTo(21, 58); g.closePath(); g.fill(); g.restore();
    }
    disc(g, 0, 0, 37, '#cb4a37'); disc(g, 0, 0, 17, gold);
  }, false);
}
function station(L, z, y, r) {
  const k = new Fast();
  box(k, '#472d4e', 0, 38, z - 8, 176, 150, 3);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * (r + 8 + 15 * i), h = y + 21 - i * 7;
    box(k, '#2a6470', x, h / 2 - 16, z - 4, 14.5, h + 32, 7);
    for (let t = 0; t < 3; t++) box(k, t % 2 ? '#ffc875' : '#ffdfa2', x + (t - 1) * 3.8, h / 2 - 2, z, 2.5, h - 8, 0.5, 'lum');
    box(k, BRASS, x, h, z - 2, 15, 1.2, 9, 'metal');
  }
  mount(L, k); return medallion(L, 0, y, z + 2, r, clockFace());
}
export function dollhouses(L) {
  if (LITE) L.skipRand(4775); // 补回原山谷叶片在 flushInst 中的洗牌次数
  mist(L, '#cd8580', '#e5a47d', 66, 486);
  const w = 78, z0 = 51, z1 = -453, color = ['#783c44', '#50334c', '#633f4b'];
  const shade = new THREE.CylinderGeometry(1.4, 3, 3.1, 9), sheet = rooms(); sheet.repeat.set(1, 2);
  L.span(z0, z1, 72, (k, a, b, i) => {
    const z = (a + b) / 2;
    for (const s of [-1, 1]) {
      const wall = print(L, new THREE.PlaneGeometry(72, 96), sheet, w * s, 22, z);
      wall.rotation.y = -s * PI / 2;
      k.base = M(w * s, 0, z, 0, -s * PI / 2, 0);
      for (let t = 0; t <= 4; t++) {
        const y = 70 - 24 * t;
        box(k, color[(i + t) % 3], 0, y, 4, 72, 2, 10);
        box(k, '#c37a4f', 0, y + 0.67, 9.1, 72, 0.5, 0.6);
        if (t === 4) break;
        for (let j = 0; j < 3; j++) {
          const x = j * 24 - 24, u = x - 6.5;
          box(k, '#593241', x - 12, y - 12, 4, 1.3, 24, 10);
          box(k, '#60364e', u, y - 4, 4, 0.2, 8, 0.2);
          k.add(shade, 'lum', '#ffa546', M(u, y - 7, 4));
          dot(k, '#ffde93', u, y - 8.6, 4, 1.3);
          box(k, '#573042', u, y - 21, 4, 6, 6, 5);
          box(k, '#d08b5f', u, y - 18, 4, 7, 0.65, 5.5);
          if (j === 2) {
            box(k, '#db7e76', x + 3, y - 21, 4, 12, 4, 8, 'stripe');
            box(k, CREAM, x + 7, y - 18, 4, 4, 2.3, 6, 'felt', 0.12);
          }
        }
      }
      k.base = null;
      box(k, '#763a47', s * 38, 84, z, 87, 3, 73, 'wood', -s * 0.38);
    }
    box(k, '#5c3846', 0, 65, z, 140, 2.6, 4);
    string(k, [-68, 64, z], [68, 64, z], 12, 25, [gold, '#ffc382'], 0.45);
  });
  station(L, -442, 28, 23);
  const end = new Fast(); box(end, '#58304a', 0, 36, z0, 158, 148, 3); mount(L, end);
  under(L, 0, -29, z0, z1, w, '#623951');
  floss(L, z0, z1, w, -26, 245, ['#c37c7d', '#855872', '#de9780', '#b66863'], 8, 52);
  shafts(L, Array.from({ length: 10 }, (_, i) => { const s = i % 2 ? 1 : -1; return [s * 65, 67, -44 * i, -s * 105, -94, 19, 10, 31]; }), '#ffc687', 0.22);
  dust(L, '#ffdf97');
}

// 五 · 黄铜机芯。数字透光的薄盘贴在旧墙内侧，不改木架、闸门或钟绳的轮廓。
function movementFace() {
  return paint('pierced-numbers', 1024, 1024, g => {
    g.translate(512, 512);
    const metal = g.createLinearGradient(-280, -430, 210, 411);
    ['#412032', '#ad6e36', '#572938', '#c78138', '#53253a'].forEach((c, i) => metal.addColorStop(i / 4, c));
    disc(g, 0, 0, 510, metal); disc(g, 0, 0, 457, '#312339');
    for (const r of [486, 459, 322, 297, 138]) braid(g, r, '#efa354', 6);
    braid(g, 308, '#e58736', 11, [6, 16]); braid(g, 475, '#ffe195', 9, [8, 41]);
    spin(g, 12, i => {
      g.fillStyle = metal; g.fillRect(-19, -292, 38, 175); disc(g, 0, -244, 9, gold);
      g.save(); g.fillStyle = '#fff2c3'; g.shadowColor = '#ffa224'; g.shadowBlur = 19;
      g.font = 'bold 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i], 0, -384, 162); g.restore();
    });
    disc(g, 0, 0, 120, metal); disc(g, 0, 0, 61, '#442132'); sparkle(g, 0, 0, 50, '#fff4bc');
  }, false);
}
export function clockChamber(L) {
  if (LITE) L.skipRand(1858); // 补回原山谷叶片在 flushInst 中的洗牌次数
  L.def.sky2 = { ...L.def.sky2, near: 59, far: 426 };
  const face = movementFace(), plates = [], rays = [];
  for (const [x, y, z, r, yaw] of [[-10, 6, -16.13, 4.6, 0], [10, 6, -16.13, 4.6, 0], [0, 16, -57.49, 14.6, 0],
    [-17.11, 19, -27, 10.8, PI / 2], [17.11, 19, -27, 10.8, -PI / 2], [0, 17, 13.52, 12.5, PI]]) {
    const dial = print(L, new THREE.CircleGeometry(r, 48), face, x, y, z);
    dial.rotation.y = yaw; plates.push(dial);
    for (const a of [-0.52, 0, 0.52]) {
      const u = Math.sin(a) * r * 0.75;
      rays.push([x + u * Math.cos(yaw), y + Math.cos(a) * r * 0.75, z - u * Math.sin(yaw), Math.sin(yaw) * r, -r * 1.65, Math.cos(yaw) * r, 0.35, 1 + r * 0.36]);
    }
  }
  const k = new Fast();
  for (const s of [-1, 1]) {
    // 两条铆钉压边贴着原来的门洞，正中的两道细金边一直引到鼓上方。
    for (const x of [4.43, 15.5]) {
      box(k, BRASS, s * x, 7.5, -16.12, 0.55, 14.7, 0.1, 'metal');
      for (let j = 0; j < 7; j++) dot(k, gold, s * x, 1.2 + j * 2, -16.04, 0.105, 'metal');
    }
    for (const z of [5, -13.6, -40.6, -55.5]) for (const dx of [-0.4, 0.4]) {
      k.add(geo.cyl(12), 'metal', BRASS, M(s * 17.17, 16, z + dx, 0, 0, 0, 0.16, 32, 0.16));
    }
    box(k, '#b87432', s * 3.5, 31.72, -13.2, 0.42, 0.12, 53, 'metal');
  }
  mount(L, k);
  const light = shafts(L, rays, '#ffbb64', 0.12);
  L.ents.push({ tick: () => {
    const u = L.R.litAll ? 1 : 0;
    for (const q of plates) q.material.color.setScalar(0.24 + u * 0.87);
    light.value = 0.14 + u * 0.34;
  } });
  // 冲破鼓盖才看见机芯外壳上完整的数字。
  const casework = new Fast();
  for (const s of [-1, 1]) {
    box(casework, '#5b3041', s * 61, 39, -37, 6, 144, 198);
    for (let i = 0; i < 11; i++) {
      const z = 52 - 18 * i;
      casework.add(geo.cyl(12), 'metal', i % 2 ? '#a96639' : '#d59e51', M(s * 52, 37, z, 0, 0, 0, 5.5, 140, 5.5));
      for (const y of [36, 39, 65]) casework.add(geo.torus(5.6, 0.5, 18, 5), 'metal', gold, M(s * 52, y, z, PI / 2));
    }
    box(casework, '#442039', 0, 39, -37 + s * 88, 124, 144, 4);
  }
  box(casework, '#332348', 0, 107, -37, 120, 2, 180);
  mount(L, casework); medallion(L, 0, 55, -117, 32, face); dust(L, '#ffc873', 0.4);
  under(L, 0, -26, 54, -134, 68, '#351f3c');
}

// 四 · 塔心。只读取抽板的节拍，不给远处的齿轮加碰撞或第二套计时器。
function wheelModel(c) {
  const k = new Fast();
  rim(k, 16.35, 1.95, c); rim(k, 15.3, 0.25, gold, 1.6);
  k.add(geo.cyl(20), 'metal', c, M(0, 0, 0, PI / 2, 0, 0, 4.8, 3.7, 4.8));
  k.add(geo.cyl(12), 'metal', '#784032', M(0, 0, 2.2, PI / 2, 0, 0, 2.3, 1.8, 2.3));
  rim(k, 3.9, 0.28, '#ffa44a', 2.03, 'lum');
  for (let j = 0; j < 24; j++) {
    const a = j * TAU / 24;
    k.base = M(0, 0, 0, 0, 0, a);
    box(k, c, 0, 18.55, 0, 2.2, 3.15, 2.7, 'metal');
    dot(k, '#face76', 0, 16.2, 1.9, 0.42, j % 3 ? 'metal' : 'lum');
    if (j % 3 === 0) {
      box(k, c, 0, 9, 0, 2.55, 13, 2.5, 'metal');
      box(k, '#834a35', 0, 9.3, 1.28, 0.84, 9, 0.13, 'metal');
    }
  }
  return k.build(false);
}
export function gearTower(L) {
  if (LITE) L.skipRand(3041); // 补回原山谷叶片在 flushInst 中的洗牌次数
  mist(L, '#a86850', '#c67d52', 55, 415);
  const models = [wheelModel('#c58543'), wheelModel('#40958b')], gears = [];
  function cog(x, y, z, yaw, i, scale = 1) {
    const frame = new THREE.Group(), q = models[i % 2].clone();
    frame.position.set(x, y, z); frame.rotation.y = yaw; frame.scale.setScalar(scale);
    frame.add(q); L.root.add(frame); gears.push([q, i % 2 ? -1 : 1]);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const z = 57 - j * 37.6, y = -3 + j * 4;
      cog(s * 52, y, z, -s * PI / 2, j);
      if (!(j % 2)) cog(s * 54, y + 36, z - 2, -s * PI / 2, j + 1, 0.89);
    }
    for (let j = -1; j <= 1; j++) cog(37.6 * j, s < 0 ? 32 : 8, s < 0 ? -184 : 94, s < 0 ? 0 : PI, j + 1);
  }
  L.span(101, -195, 74, (k, a, b) => {
    for (const s of [-1, 1]) {
      box(k, '#492846', s * 62, 21, (a + b) / 2, 4, 132, a - b);
      for (let j = 0; j < 6; j++) {
        const z = b + (j + 0.5) * (a - b) / 6;
        box(k, j % 2 ? '#84604d' : '#784645', s * 59, 18, z, 1.5, 134, 8);
        box(k, '#ffa351', s * 58, 18, z, 0.6, 136, 0.5, 'lum');
      }
      for (const z of [a, a - 3]) {
        k.add(geo.cyl(10), 'metal', '#9f6445', M(41 * s, 26, z, 0, 0, 0, 0.48, 128, 0.48));
        for (let j = 0; j < 13; j++) k.add(geo.torus(1, 0.22, 10, 4), 'metal', BRASS, M(41 * s, -28 + j * 9, z, 0, j * PI / 2, 0, 1.3, 4.9, 1.3));
      }
    }
    box(k, '#412741', 0, 87, (a + b) / 2, 126, 4, a - b);
    box(k, '#95553c', 0, 72, a, 122, 5, 5);
  });
  const frame = new Fast();
  for (const z of [100, -192]) box(frame, '#623a43', 0, 25, z, 127, 128, 3);
  mount(L, frame);
  const k = new Fast();
  box(k, BRASS, 0, -24, 0, 1.92, 48, 1.8, 'metal');
  k.base = M(0, -49, 0);
  rim(k, 11.8, 1.24); rim(k, 10.4, 0.45, gold, 0, 'glow');
  k.add(geo.cyl(32), 'metal', '#b55236', M(0, 0, -0.4, PI / 2, 0, 0, 10.7, 1.8, 10.7));
  k.add(starGeo(), 'lum', gold, M(0, 0, 0.72, 0, 0, 0, 8.2));
  const bob = mount(L, k, 0, 79, -174);
  L.ents.push({ tick: () => {
    const t = L.t / BEAT, f = Math.min(1, (L.t % BEAT) / 0.24);
    const step = Math.floor(t) + f * f * (3 - 2 * f);
    for (const [wheel, dir] of gears) wheel.rotation.z = (dir * step + (dir < 0 ? 0.5 : 0)) * TAU / 24;
    bob.rotation.z = Math.cos(t * PI) * 0.29;
  } });
  under(L, 0, -30, 101, -195, 67, '#592f39');
  floss(L, 100, -192, 59, -28, 147, ['#582d36', '#935345', '#b76834'], 7, 235);
  shafts(L, Array.from({ length: 7 }, (_, i) => [57, 62, 70 - i * 38, -115, -88, -12, 7, 24]), '#fec275', 0.3);
  dust(L, '#ffbf59');
}

// 一 · 玩具街在一只玻璃罩里。内壁有两道弧形窗光，月亮和四芒星是罩面上的倒影。
function reflectedSky() {
  return paint('toy-cloche', 2048, 1024, (g, w, h) => {
    const r = rng(807), wash = g.createLinearGradient(0, 0, 0, h);
    ['#29294f', '#51487a', '#ad7287', '#ffc687', '#ce646a'].forEach((c, i) => wash.addColorStop([0, 0.25, 0.58, 0.79, 1][i], c));
    g.fillStyle = wash; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 385; i++) sparkle(g, r() * w, 140 + 633 * r(), i % 7 ? 3 + r() * 3 : 9 + r() * 10, '#ffe6aba8');
    for (const x of [88, 610, 1184, 1622]) {
      g.save(); g.translate(x, 0); g.rotate(0.14);
      for (const [i, a] of [[0, 0.13], [104, 0.21], [127, 0.34]]) {
        const c = g.createLinearGradient(0, 85, 0, 768); c.addColorStop(0, '#ffeff100'); c.addColorStop(0.42, 'rgba(248,226,245,' + a + ')'); c.addColorStop(1, '#ffeff100');
        g.fillStyle = c; g.fillRect(i, 0, i ? 11 : 88, 920);
      }
      g.restore();
    }
    disc(g, 790, 533, 94, '#ffedb0'); disc(g, 817, 495, 86, '#926479');
    sparkle(g, 811, 503, 26, '#fff4d7');
  });
}
export function toyCloche(L) {
  if (LITE) L.skipRand(2399); // 补回原山谷叶片在 flushInst 中的洗牌次数
  mist(L, '#bc777d', '#f6997e', 61, 426);
  const rand = rng(37), z = -85, w = 103, d = 201, wood = '#603748';
  const cap = new THREE.SphereGeometry(1, 68, 19, 0, TAU, 0, PI * 0.61);
  const glass = print(L, cap, reflectedSky(), 0, 3, z);
  glass.scale.set(w, 145, d);
  const rimKit = new Fast();
  for (const [y, rad, c] of [[-19, 0.056, wood], [-14, 0.019, BRASS], [-11, 0.007, gold], [1, 0.01, BRASS]]) {
    rimKit.add(geo.torus(1, rad, 112, 6), 'metal', c, M(0, y, z, PI / 2, 0, 0, 96, 174, 120));
  }
  mount(L, rimKit);
  const walls = ['#904657', '#388080', '#ce7247', '#906190', '#476b91'], roofs = ['#365170', '#793346', '#3a7378'];
  // 小阁楼屋顶上的山花、烟囱和一扇扇奶油色的窗。
  L.span(43, -213, 64, (k, a, b, part) => {
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
      const q = a - j * 16 - 8, x = s * (83 * Math.sqrt(1 - ((q - z) / d) ** 2) + rand() * 2);
      const h = 10 + (j + part * 3 + (s > 0 ? 2 : 0)) % 4 * 4.5, c = walls[rand() * 5 | 0], roof = roofs[(part + j) % 3];
      k.base = M(x, 0, q, 0, -s * PI / 2, 0);
      box(k, c, 0, (h - 23) / 2, 0, 15.7, h + 23, 12, 'felt');
      box(k, roof, 4, h + 6, -1, 2.6, 11, 2.5);
      for (const u of [-1, 1]) {
        box(k, roof, u * 3.8, h + 3, 0, 12, 1.5, 14.6, 'felt', -u * 0.73);
        box(k, '#efb777', u * 3.8, h + 3.4, 7.4, 11.6, 0.7, 0.65, 'wood', -u * 0.73);
      }
      box(k, c, 0, h + 1.3, 5.5, 8, 8, 1, 'felt', PI / 4);
      k.add(geo.torus(1.65, 0.26, 14, 5), 'metal', BRASS, M(0, h + 1.6, 6.24));
      k.add(geo.cyl(16), 'glow', '#ffd37b', M(0, h + 1.6, 6.23, PI / 2, 0, 0, 1.52, 0.12, 1.52));
      for (let y = h - 5; y > -15; y -= 8) {
        for (const u of [-4, 4]) {
          box(k, wood, u, y, 6.15, 4.9, 5.7, 0.5);
          box(k, rand() > 0.17 ? '#ffcb77' : '#80506a', u, y, 6.48, 4.1, 4.9, 0.24, 'lum');
          box(k, wood, u, y, 6.7, 0.28, 5, 0.3); box(k, wood, u, y + 0.44, 6.7, 4.6, 0.3, 0.3);
        }
        box(k, '#f1cb98', 0, y - 3.1, 6.4, 15.8, 0.5, 1.6);
      }
    }
    k.base = null;
  });
  // 从出生点看，亮表盘偏在第一只金环左侧，避免金环和表盘叠成一片。
  const tower = new Fast(), tx = -25;
  box(tower, '#783348', 0, 13, -234, 52, 76, 11);
  for (const s of [-1, 1]) {
    box(tower, '#224869', s * 14, 64, -232, 41, 3, 18, 'felt', -s * 0.82);
    box(tower, gold, s * 14, 64, -222.8, 41, 0.84, 1.5, 'metal', -s * 0.82);
    string(tower, [s * 24, 51, -224], [s * 58 - tx, 39, -160], 16, 16, [gold, CREAM]);
  }
  box(tower, '#964359', 0, 47, -234, 38, 38, 12, 'wood', PI / 4);
  mount(L, tower, tx); medallion(L, tx, 28, -221, 19, clockFace());
  under(L, 0, -28, 117, -287, 104, '#cf8994');
  floss(L, 62, -249, 83, -26, 224, ['#efb0a4', '#f7d8b8', '#d098a3'], 8.2, 56);
  shafts(L, [[61, 83, -26, -115, -106, -39, 16, 42], [51, 89, -126, -91, -110, -35, 9, 24]], '#ffe4aa', 0.31);
  motes(L, 'dust', 460, [68, 45, 68], 0.078, '#fff8e1', [0.08, -0.26, -0.06], 0.84);
}
