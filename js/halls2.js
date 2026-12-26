// 停摆钟楼的远景。只往场景树放东西，钟、挂环、平台和存档仍由各章自己管。
import * as THREE from './vendor/three.js';
import { M, geo, halo, rng, starGeo } from './art.js';
import { LITE } from './lite.js';
import { Fast, paint, spin, at, petal, shafts, motes, under, floss, BRASS, CREAM } from './halls.js';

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
