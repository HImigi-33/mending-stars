// 翻面海的六种布景。橙色和蓝色仍留给能落脚的布，远景只读昼夜和各章机关。
import * as THREE from './vendor/three.js';
import { M, geo, rng, starGeo } from './art.js';
import { LITE } from './lite.js';
import { Fast, paint, petal, spin, at, shafts, motes, bubbles, lace, drape, under, BRASS, CREAM } from './halls.js';

const PI = Math.PI, TAU = 2 * PI, honey = '#ffd58b', plum = '#593852';
const cube = new THREE.BoxGeometry(), bead = new THREE.SphereGeometry(1, 8, 6);
const bar = (k, c, x, y, z, w, h, d, mt = 'wood', a = 0) => k.add(cube, mt, c, M(x, y, z, 0, 0, a, w, h, d));
const gem = (k, x, y, z, r, c = honey) => k.add(bead, 'glow', c, M(x, y, z, 0, 0, 0, r));
function mount(L, k, x = 0, y = 0, z = 0) {
  const q = k.build(false); q.position.set(x, y, z); L.root.add(q); return q;
}
function circle(g, x, y, r, c) {
  g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function star(g, x, y, r, c) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 0.47 * r : r; g.lineTo(x + s * Math.sin(i * PI / 5), y - s * Math.cos(i * PI / 5)); }
  g.closePath(); g.fillStyle = c; g.fill();
}
function stitch(g, x, y, w, h, c) {
  g.strokeStyle = c; g.lineWidth = 3; g.setLineDash([10, 8]); g.strokeRect(x, y, w, h); g.setLineDash([]);
}
function grid(nx, ny, position) {
  const shape = new THREE.PlaneGeometry(1, 1, nx, ny), { position: p, uv } = shape.attributes;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...position(uv.getX(i), uv.getY(i)));
  shape.computeVertexNormals(); return shape;
}
// 每个房间独立调色。复用纹样的两间房也不会互相染色，翻面时用相同的物理相位。
function room(L, day, night, far = 436) {
  const d = L.def, dye = [];
  d.sky = { ...d.sky, fog: day, near: 58, far }; d.sky2 = { ...d.sky2, fog: night, near: 58, far };
  let u = 0;
  L.ents.push({ tick: dt => {
    u += (L.world.phase - u) * Math.min(1, dt * 5.6);
    for (const [m, a, b] of dye) m.color.copy(a).lerp(b, u);
  } });
  return (shape, map, x, y, z, tint = '#7266af', opts = {}) => {
    const m = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, ...opts });
    const q = new THREE.Mesh(shape, m); q.position.set(x, y, z); L.root.add(q);
    dye.push([m, m.color.clone(), new THREE.Color(tint)]); return q;
  };
}
function seal(L, fabric, face, x, y, z, r, tint = '#cabffc') {
  const k = new Fast();
  for (const [a, w, c] of [[1, 0.058, BRASS], [0.93, 0.019, CREAM]]) k.add(geo.torus(a, w, 76, 7), 'metal', c, M(0, 0, 0, 0, 0, 0, r));
  for (let i = 0; i < 36; i++) gem(k, r * Math.cos(i * TAU / 36), r * Math.sin(i * TAU / 36), r * 0.058, r * (i % 3 ? 0.012 : 0.025));
  mount(L, k, x, y, z); return fabric(new THREE.CircleGeometry(r, 72), face, x, y, z + 0.08, tint);
}
// 缝在墙纸、布帘和被角上的两条鱼
function fish(g, x, y, ang, color, scale = 1) {
  at(g, x, y, () => {
    g.fillStyle = color; g.beginPath(); g.moveTo(-58, 0); g.lineTo(-116, -46); g.quadraticCurveTo(-95, 0, -116, 46); g.fill();
    g.beginPath(); g.ellipse(0, 0, 83, 52, 0, 0, TAU); g.fill();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      g.strokeStyle = '#fff2b996'; g.lineWidth = 4; g.beginPath(); g.arc(i * 22 - 18, j * 22, 11, PI / 2, PI * 1.5); g.stroke();
    }
    circle(g, 47, -7, 12, CREAM); circle(g, 50, -7, 6, plum);
  }, ang, scale);
}

// 二 · 回廊里，橙色与蓝色的卷叶交替贴到最小的房间。尽头是一封拆开的信。
function wallpaper() {
  return paint('swim-wall', 512, 512, g => {
    g.fillStyle = '#803e55'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#e18d6d2a' : '#58294835'; g.fillRect(i * 32, 0, 14, 512); }
    for (const [x, y] of [[0, 0], [512, 0], [256, 256], [0, 512], [512, 512]]) {
      at(g, x, y, () => {
        spin(g, 4, () => {
          petal(g, 164, 71); g.fillStyle = '#be715e'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffd8a0'; g.stroke();
          petal(g, 119, 44); g.fillStyle = '#693657'; g.fill();
          for (let j = 1; j < 5; j++) circle(g, 0, -j * 21, j + 2, honey);
        }, PI / 4);
        circle(g, 0, 0, 32, '#f4b371'); circle(g, 0, 0, 22, '#487e88');
      });
    }
    for (const x of [0, 256, 512]) for (const y of [0, 256, 512]) if ((x + y) % 512) fish(g, x, y, 0.4, '#dc9876', 0.7);
  });
}
function letter() {
  return paint('letters', 1024, 1024, g => {
    g.translate(512, 512); circle(g, 0, 0, 512, '#f2b369'); circle(g, 0, 0, 440, '#6d3859');
    spin(g, 28, j => star(g, 0, -403, j % 2 ? 12 : 25, '#ffcf86'));
    g.fillStyle = '#a54843'; g.fill(new Path2D('M-274 -80 L0 -300 274 -80 274 184 -274 184Z'));
    g.fillStyle = '#ffe6be'; g.fillRect(-223, -211, 446, 334); stitch(g, -207, -195, 414, 293, '#df8765');
    fish(g, -95, -106, 0, '#d7773d', 0.9); fish(g, 95, -106, PI, '#577bab', 0.9);
    g.fillStyle = '#ed9868'; g.fill(new Path2D('M-274 -82 L0 66 274 -82 274 184 -274 184Z'));
    g.fillStyle = '#f8ba72'; g.fill(new Path2D('M-274 184 L0 -4 274 184Z'));
    circle(g, 0, 30, 52, '#b43850'); star(g, 0, 30, 30, CREAM);
    star(g, 0, 275, 46, honey);
  }, false);
}
export function paperGallery(L) {
  if (LITE) L.skipRand(2542); // 补回原山谷叶片在 flushInst 中的洗牌次数
  const fabric = room(L, '#dc907c', '#5b5896'), z0 = 40, z1 = -248, W = 65, wall = wallpaper();
  wall.repeat.set(4, 5);
  L.span(z0, z1, 72, (k, a, b, i) => {
    const z = (a + b) / 2;
    bar(k, '#4e2646', 0, 91, z, 136, 4, 73);
    for (const s of [-1, 1]) {
      const pane = fabric(new THREE.PlaneGeometry(72, 90), wall, s * W, 44, z, '#769fed');
      pane.rotation.y = -s * PI / 2;
      bar(k, '#416179', s * 64.5, -4, z, 3, 52, 72);
      for (const h of [12, 18, 21, 83, 88]) bar(k, BRASS, s * 62, h, z, 3, 1.5, 72, 'metal');
      for (let j = 0; j < 3; j++) {
        const x = s * 60, zz = a - j * 24 - 12;
        k.base = M(x, 48, zz, 0, -s * PI / 2, 0);
        bar(k, '#542f4b', 0, 0, 0, 11, 26, 3);
        bar(k, i % 2 ? '#f6ae75' : '#a7d1df', 0, 0, 1.7, 9.4, 24.4, 0.4, 'lum');
        bar(k, plum, 0, 0, 2, 0.76, 24.5, 0.5); bar(k, plum, 0, 3, 2, 10, 1, 0.5);
        k.base = null;
      }
    }
  });
  // 逐层收窄门框，立柱始终留在庭院和两侧过道之外。
  for (let j = 0; j < 6; j++) {
    const z = 12 - j * 46, w = 64 - 0.6 * j, h = 79 - 2.2 * j, k = new Fast(), c = j % 2 ? '#3b637d' : '#99394f';
    for (const s of [-1, 1]) {
      bar(k, c, s * w, 28, 0, 8, 115, 6);
      for (const v of [-3, 3]) bar(k, BRASS, s * w + v, 28, 3.1, 0.66, 115, 0.45, 'metal');
      bar(k, c, (w - 8) * s, h - 8, 0, 28, 7, 6, 'wood', s * PI / 4);
      gem(k, (w - 8) * s, h - 8, 4, 2);
    }
    bar(k, c, 0, h, 0, w * 2 + 8, 7, 6);
    bar(k, BRASS, 0, h - 3, 3.1, w * 2 + 8, 0.75, 0.6, 'metal');
    mount(L, k, 0, 0, z);
  }
  for (const [z, dir] of [[z1, 1], [z0, -1]]) fabric(new THREE.PlaneGeometry(139, 124), wall, 0, 30, z, '#857fef').rotation.y = dir > 0 ? 0 : PI;
  for (const s of [-1, 1]) drape(L, s * 42, 78, -239, 28, 94, s, s > 0 ? '#52628e' : '#b35344');
  seal(L, fabric, letter(), 0, 40, -238, 27);
  shafts(L, [[59, 50, -14, -107, -67, -12, 10, 34], [-59, 51, -71, 100, -61, -19, 12, 39], [59, 52, -148, -110, -57, 0, 17, 43]], '#f6b98f', 0.32);
  motes(L, 'petal', 110, [82, 48, 80], 0.2, '#ffd2b1', [0.38, -0.62, 0], 0.58);
}

// 四 · 巨型菲涅耳透镜。每一圈棱镜都有自己的高光，旋转光斑始终和能站的光同向。
function prismGlass() {
  return paint('fresnel', 1024, 1024, g => {
    const a = g.createLinearGradient(0, 0, 0, 1024);
    ['#36406b', '#588ba8', '#f8c6a4', '#6caaaf', '#315c85'].forEach((c, i) => a.addColorStop(i / 4, c));
    g.fillStyle = a; g.fillRect(0, 0, 1024, 1024);
    for (let i = -12; i <= 12; i++) {
      const y = 512 + (i < 0 ? -1 : 1) * 56 * Math.pow(Math.abs(i), 0.9);
      const s = g.createLinearGradient(0, y, 0, y + 45);
      s.addColorStop(0, '#1629489e'); s.addColorStop(0.14, '#fcffed99'); s.addColorStop(0.31, '#a9f6ff59'); s.addColorStop(1, '#43859400');
      g.fillStyle = s; g.fillRect(0, y, 1024, 45);
    }
    for (const x of [76, 432, 706, 753]) {
      const s = g.createLinearGradient(x, 0, x + 132, 0); s.addColorStop(0, '#ffffff00'); s.addColorStop(0.38, '#fffcd36b'); s.addColorStop(0.42, '#ffffff22'); s.addColorStop(1, '#ffffff00');
      g.fillStyle = s; g.fillRect(x, 0, 132, 1024);
    }
    g.translate(512, 512);
    for (let i = 1; i <= 13; i++) {
      g.beginPath(); g.ellipse(0, 0, 34 * i, 31 * i, 0, 0, TAU);
      g.lineWidth = 13; g.strokeStyle = '#3d4c7470'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#fff5ccac'; g.stroke();
    }
  });
}
export function lensRoom(L) {
  if (LITE) L.skipRand(1745); // 补回原山谷叶片在 flushInst 中的洗牌次数
  const fabric = room(L, '#b5b8bc', '#33478f'), z = -31, W = 104, glass = prismGlass();
  glass.repeat.x = 8;
  const rings = grid(96, 64, (u, v) => {
    const a = (u - 0.0625) * TAU, r = W + (Math.round(v * 64) % 2 ? 2.3 : -0.5);
    return [r * Math.sin(a), v * 138 - 23, z + r * Math.cos(a)];
  });
  fabric(rings, glass, 0, 0, 0, '#394b9d');
  const metal = new Fast();
  for (let i = 0; i < 16; i++) {
    const a = (i - 1) * PI / 8;
    metal.base = M(0, 0, z, 0, a, 0);
    bar(metal, '#3a465d', 0, 45, 101, 2.8, 140, 3.6, 'metal');
    for (const s of [-1, 1]) bar(metal, BRASS, s * 1.5, 45, 99, 0.52, 140, 0.6, 'metal');
    bar(metal, '#70474f', 0, 105, 53, 2.6, 3, 103);
    for (const y of [-7, 25, 67, 96]) gem(metal, 0, y, 98, 1.2);
  }
  metal.base = null;
  for (const y of [-8, 24, 68, 97]) {
    metal.add(geo.torus(101, 1.5, 112, 5), 'metal', '#72505a', M(0, y, z, PI / 2));
    metal.add(geo.torus(99, 0.38, 112, 5), 'metal', BRASS, M(0, y + 1.5, z, PI / 2));
  }
  mount(L, metal);
  fabric(new THREE.CircleGeometry(108, 64), glass, 0, 112, z).rotation.x = PI / 2;
  under(L, 0, -16, 81, -146, 111, '#508898');
  // 只画玻璃里反射的亮纹，不另加光源，也不改变光束的碰撞。
  const glint = paint('lens-flare', 512, 512, g => {
    const r = g.createRadialGradient(256, 256, 6, 256, 256, 249);
    ['#ffffd6', '#ffd882af', '#ffb4564a', '#ff874600'].forEach((c, i) => r.addColorStop([0, 0.14, 0.46, 1][i], c));
    g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  }, false);
  const stripe = grid(32, 1, (u, v) => [96 * Math.sin(u - 0.5), 81 * (v - 0.5), 96 * Math.cos(u - 0.5)]);
  const glimmer = fabric(stripe, glint, 0, 45, z, '#ffe4bd', { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  L.ents.push({ tick: () => {
    glimmer.visible = !!L.R.lit; glimmer.rotation.y = L.R.beam.a;
    glimmer.material.opacity = L.world.phase ? 0.93 : 0.38;
  } });
  shafts(L, [[70, 89, -63, -126, -110, 63, 13, 32], [-74, 82, -77, 135, -101, 36, 7, 23]], '#fff6c3', 0.24);
  motes(L, 'dust', 430, [92, 57, 92], 0.06, '#dcefff', [0.26, 0.22, 0.11], 0.8);
}

// 三 · 横放的玻璃瓶。瓶肩收向一枚软木塞，水光贴着弯曲的瓶壁走。
function bottleGlass() {
  return paint('sea-glass', 1024, 1024, g => {
    const a = g.createLinearGradient(0, 0, 1024, 0);
    for (const [p, c] of [[0, '#255d79'], [0.24, '#58acae'], [0.35, '#b1d4af'], [0.5, '#ffedc0'], [0.65, '#b1d4af'], [0.76, '#58acae'], [1, '#255d79']]) a.addColorStop(p, c);
    g.fillStyle = a; g.fillRect(0, 0, 1024, 1024);
    const r = rng(34);
    for (const x of [202, 274, 298, 664, 740, 806]) {
      const w = r() * 45 + 3;
      const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, '#ffffff00'); l.addColorStop(0.65, '#ffffff60'); l.addColorStop(1, '#deffff00');
      g.fillStyle = l; g.fillRect(x, 0, w, 1024);
    }
    for (let i = 0; i < 176; i++) {
      const x = r() * 1024, y = r() * 1024, radius = r() ** 3 * 18 + 2;
      g.beginPath(); g.arc(x, y, radius, 0, TAU); g.strokeStyle = '#22778066'; g.lineWidth = radius * 0.22; g.stroke();
      circle(g, x - radius * 0.35, y - radius * 0.48, radius * 0.24, '#ffffff9c');
    }
  });
}
function caustics() {
  return paint('sea-caustics', 1024, 1024, g => {
    // 两组相交的波纹，边缘在纹理的首尾衔接。
    for (const tilt of [-1, 1]) for (let i = -1; i <= 10; i++) {
      const phase = i * TAU / 10;
      g.beginPath();
      for (let j = 0; j <= 150; j++) {
        const a = j * TAU / 150;
        const wave = 28 * Math.sin(3 * a + phase) + 19 * Math.sin(a * 5 - phase * 2) + 7 * Math.cos(8 * a + phase);
        g.lineTo(1024 * j / 150, 1024 * i / 10 + wave * tilt);
      }
      g.strokeStyle = '#b7ffe660'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#d7fff62c'; g.lineWidth = 15; g.stroke();
    }
  });
}
function cork() {
  return paint('cork-anchor', 768, 768, g => {
    const r = rng(65); g.translate(384, 384); circle(g, 0, 0, 384, '#dc9564');
    for (let i = 0; i < 2600; i++) circle(g, r() * 768 - 384, r() * 768 - 384, r() * 5, '#783d3331');
    circle(g, 0, 0, 309, '#f3d3a2'); circle(g, 0, 0, 286, '#235469');
    g.strokeStyle = '#fff0c2'; g.lineWidth = 26; g.beginPath(); g.arc(0, -144, 46, 0, TAU); g.stroke();
    g.lineCap = 'round'; g.lineWidth = 34; g.beginPath(); g.moveTo(0, -98); g.lineTo(0, 172); g.moveTo(-80, -50); g.lineTo(80, -50);
    g.moveTo(-170, 41); g.quadraticCurveTo(-132, 168, 0, 177); g.quadraticCurveTo(132, 168, 170, 41); g.stroke();
    for (const s of [-1, 1]) star(g, s * 167, 45, 53, honey);
    spin(g, 40, () => circle(g, 0, -341, 6, '#ffe3ad'));
  }, false);
}
export function bottleSea(L) {
  if (LITE) L.skipRand(2624); // 补回原山谷叶片在 flushInst 中的洗牌次数
  const fabric = room(L, '#91c9c1', '#3a6493'), y = 24, W = 93, skin = bottleGlass(), shimmer = caustics();
  skin.repeat.y = 2; shimmer.repeat.set(6, 3);
  // 瓶身、瓶肩和颈圈都绕同一根长轴。
  const shell = (r, neck = false) => grid(72, neck ? 14 : 6, (u, v) => {
    const a = TAU * u, x = neck ? r - 59 * (1 - Math.cos(v * PI)) / 2 : r;
    return [x * Math.sin(a), -x * Math.cos(a), neck ? -231 - 47 * v : 55 - 286 * v];
  });
  fabric(shell(W), skin, 0, y, 0, '#4877bc');
  fabric(shell(W, true), skin, 0, y, 0, '#4877bc');
  const light = fabric(shell(W - 2), shimmer, 0, y, 0, '#82bdfd', { transparent: true, opacity: 0.56, depthWrite: false, blending: THREE.AdditiveBlending });
  L.ents.push({ tick: () => { light.rotation.z = Math.sin(L.t * 0.48) * 0.05; shimmer.offset.y = Math.sin(L.t * 0.56) * 0.026; } });
  const k = new Fast();
  for (const z of [52, 45, -224, -230]) {
    k.add(geo.torus(90, 1.9, 88, 6), 'metal', '#559c99', M(0, y, z));
    k.add(geo.torus(88, 0.41, 88, 5), 'lum', '#9cf4dd', M(0, y, z + 2));
  }
  for (let j = 0; j < 7; j++) k.add(geo.torus(35, 2.3, 64, 6), 'thread', j % 2 ? '#a76b43' : '#e6b779', M(0, y, -278 - 2.6 * j));
  mount(L, k); seal(L, fabric, cork(), 0, y, -284, 34, '#e5bcac');
  fabric(new THREE.CircleGeometry(95, 72), skin, 0, y, 54);
  for (const s of [-1, 1]) bubbles(L, LITE ? 10 : 21, [s * 46, s * 74, -7, 44, 17, -210]);
  shafts(L, Array.from({ length: 8 }, (_, i) => [58, 88, 23 - i * 32, -106, -112, -24, 6 + i % 3 * 4, 34]), '#adf3de', 0.32);
  motes(L, 'bubble', 210, [73, 40, 76], 0.23, '#c3ffff', [0.41, 0.61, 0.15], 0.5);
}

// 一 · 被子被掀起，最下面两排拼布在布浪里折成了波峰。
function quiltPatch() {
  return paint('tidal-patch', 1536, 1536, g => {
    const c = ['#cf7b79', '#f4c496', '#bf8292', '#80b1ad', '#bf626e', '#957caa'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const x = 256 * i, y = j * 256, n = (i * 5 + j * 3 + (i % 2) * 2) % 6;
      g.fillStyle = c[n]; g.fillRect(x, y, 256, 256);
      const p = g.createRadialGradient(x + 107, y + 100, 25, x + 128, y + 128, 175);
      p.addColorStop(0, '#ffe4c826'); p.addColorStop(1, '#5f304b65');
      g.fillStyle = p; g.fillRect(x, y, 256, 256);
      stitch(g, x + 8, y + 8, 240, 240, '#ffebcb85');
      if ((i + j) % 4 === 0) fish(g, x + 138, y + 127, j % 2 ? PI : 0, '#ffcf93');
      else if (n % 2) at(g, x + 128, y + 128, () => spin(g, 6, () => { petal(g, 76, 44); g.fillStyle = '#fff3d673'; g.fill(); }));
      else for (let t = 0; t < 5; t++) for (let a = 0; a < 5; a++) circle(g, x + 40 + t * 44, y + 40 + a * 44, 6, '#ffe9b64a');
    }
  });
}
function tideButton() {
  return paint('two-fish', 768, 768, g => {
    g.translate(384, 384); circle(g, 0, 0, 384, '#ffcf8b'); circle(g, 0, 0, 335, '#2c647e');
    g.beginPath(); g.arc(0, 0, 335, 0, PI); g.fillStyle = '#c86760'; g.fill();
    for (const s of [-1, 1]) {
      fish(g, 0, 158 * s, s > 0 ? PI : 0, s > 0 ? '#8fdce2' : '#ffd18b', 1.85);
      for (const u of [-1, 1]) circle(g, u * 42, s * 42, 18, plum);
    }
    spin(g, 40, () => circle(g, 0, -308, 6, '#fff3d1'));
  }, false);
}
export function quiltSea(L) {
  if (LITE) L.skipRand(2124); // 补回原山谷叶片在 flushInst 中的洗牌次数
  const fabric = room(L, '#e5a2a4', '#635099'), cloth = quiltPatch();
  cloth.repeat.set(2, 2);
  const arch = grid(96, 84, (u, v) => {
    const a = u * PI, puff = Math.abs(Math.sin(12 * PI * u) * Math.sin(12 * PI * v));
    const w = 92 - 3.4 * puff + 4 * Math.sin(4 * PI * v);
    return [w * Math.cos(a), (95 - puff * 4.2) * Math.sin(a) - 18, 48 - 234 * v];
  });
  fabric(arch, cloth, 0, 0, 0, '#6979bb');
  for (const z of [47, -185]) fabric(new THREE.PlaneGeometry(194, 107), cloth, 0, 27, z, '#6478b8');
  for (const s of [-1, 1]) {
    lace(L, s * 76, 25, -69, 230, 11, -s * PI / 2);
    for (let j = 0; j < 2; j++) {
      const wave = grid(94, 6, (u, v) => {
        const a = TAU * (11 * u + j * 0.31);
        return [s * (74 + 6 * j + Math.sin(a + v * 1.8)), -16 + (16 + 6 * j + Math.sin(a) * 3) * v, 46 - u * 230];
      });
      const k = new Fast(); k.add(wave, 'knit', j ? '#8abdb2' : '#559ca3', null, { size: 2 });
      const q = mount(L, k);
      q.children.forEach(m => { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; });
      L.ents.push({ tick: () => { q.position.y = Math.sin(L.t + s + j) * 0.4; } });
    }
  }
  seal(L, fabric, tideButton(), -12, 22, -176, 25);
  shafts(L, [[44, 52, 13, -61, -67, -47, 12, 32], [-55, 55, -58, 82, -82, -24, 14, 43]], '#ffecb2', 0.29);
  motes(L, 'petal', 135, [66, 42, 65], 0.21, '#fedba3', [0.47, -0.62, -0.16], 0.74);
}

// 五 · 晾起来的薄纱。两层布之间有影子一路追，等阿眠回头，它们便停在了光里。
function gauze() {
  return paint('muslin', 1024, 512, g => {
    for (let x = 0; x < 1024; x++) {
      const a = x * TAU / 1024;
      const l = 68 + 14 * Math.sin(a * 9) + 6 * Math.cos(a * 17) + 6 * Math.sin(a * 3);
      g.fillStyle = 'hsl(338, 35%, ' + l + '%)'; g.fillRect(x, 0, 1, 512);
    }
    for (let y = 2; y < 512; y += 8) { g.fillStyle = '#f3ecff22'; g.fillRect(0, y, 1024, 2); }
    stitch(g, 4, 8, 1016, 486, '#f6eacc');
    for (let x = 32; x < 1024; x += 64) circle(g, x, 471, 5, '#fff3ce');
  });
}
function shadowPuppets() {
  return paint('dust-puppets', 1024, 512, g => {
    const r = rng(540);
    for (const [x, y, s] of [[225, 294, 134], [469, 331, 86], [865, 315, 114]]) {
      for (let j = 0; j < 56; j++) {
        const a = TAU * j / 56;
        circle(g, x + s * Math.cos(a), y + s * Math.sin(a), s * (0.04 + r() * 0.12), '#302346');
      }
      circle(g, x, y, s * 1.06, '#302346');
      for (const u of [-1, 1]) {
        circle(g, x + s * u * 0.26, y - s * 0.21, s * 0.118, '#ffd693');
        circle(g, x + s * (u * 0.26 - 0.03), y - s * 0.22, s * 0.069, '#342949');
      }
    }
  }, false);
}
export function silkTheatre(L) {
  if (LITE) L.skipRand(3127); // 补回原山谷叶片在 flushInst 中的洗牌次数
  const fabric = room(L, '#af889e', '#39316e'), sheet = gauze(), puppets = [], rails = new Fast();
  const scrim = grid(64, 6, (u, v) => [(u - 0.5) * 76, 94 * (v - 0.5) + (1 - v) * Math.cos(u * 6 * PI) * 3, Math.sin(18 * PI * u + v) * 1.7]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = 45 - 76 * (i + 0.5), side = -s * PI / 2;
    fabric(scrim, sheet, s * 79, 25, z, '#584d94', { color: '#957e9e' }).rotation.y = side;
    const veil = fabric(scrim, sheet, s * 53, 25, z, '#867abe', { transparent: true, opacity: 0.47, depthWrite: false });
    veil.rotation.y = side; veil.renderOrder = 2;
    const shade = fabric(new THREE.PlaneGeometry(62, 32), shadowPuppets(), s * 65, 9 + i * 3.3, z, '#d7c5ff', { transparent: true, depthWrite: false });
    shade.rotation.y = side; shade.renderOrder = 1; puppets.push([shade, z, i + s]);
    bar(rails, plum, s * 58, 30, z + 37, 2, 98, 2);
    bar(rails, BRASS, s * 54, 71, z, 1, 1, 77, 'metal');
  }
  for (let i = 0; i < 8; i++) {
    const z = 31 - i * 50;
    const valance = grid(44, 4, (u, v) => [168 * u - 84, 73 - (1 - v) * (12 + Math.cos(u * TAU * 3) * 6), Math.sin(u * 32 * PI) * 1.5]);
    fabric(valance, sheet, 0, 0, z, '#57548a'); bar(rails, BRASS, 0, 73, z, 170, 1.6, 2, 'metal');
    for (const s of [-1, 1]) {
      bar(rails, BRASS, s * 51, 58, z, 0.13, 24, 0.13, 'thread');
      gem(rails, s * 51, 46, z, 1.8);
    }
  }
  bar(rails, plum, 0, 79, -145, 169, 3, 387);
  mount(L, rails);
  for (const z of [43, -334]) fabric(new THREE.PlaneGeometry(162, 110), sheet, 0, 26, z, '#645593');
  const wings = [-1, 1].map(s => {
    const q = fabric(scrim, sheet, s * 39, 25, -322, '#7a639e');
    lace(L, s * 43, 65, -318, 73, 12, 0); return q;
  });
  const lamp = paint('wind-through-silk', 512, 512, g => {
    const a = g.createRadialGradient(256, 256, 15, 256, 256, 248);
    a.addColorStop(0, '#fff7c5'); a.addColorStop(0.45, '#ffc579'); a.addColorStop(1, '#bb6b9100'); g.fillStyle = a; g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 14; j++) star(g, 256 + Math.sin(j * 2.4) * (30 + 9 * j), 256 + Math.cos(j * 2.4) * (30 + 9 * j), 5 + j, '#fff8de');
  }, false);
  fabric(new THREE.PlaneGeometry(141, 100), lamp, 0, 29, -329, '#ffdcb6', { transparent: true, depthWrite: false });
  let travel = 0, open = 0;
  L.ents.push({ tick: dt => {
    if (L.world.phase && !L.R.tame) travel += dt * 1.1;
    if (L.R.tame) open = L.R.br.a > 90 ? 1 : Math.min(1, open + dt * 0.32);
    for (const [p, z, t] of puppets) {
      p.position.z = z + 5 * Math.sin(travel + t);
      p.rotation.z = 0.07 * Math.sin(travel * 3 + t);
      p.material.opacity = L.world.phase ? 0.95 : 0.42;
    }
    wings.forEach((q, i) => { q.position.x = (i ? 1 : -1) * (39 + 27 * open); });
  } });
  shafts(L, [[-28, 59, -316, 70, -83, 74, 12, 35], [2, 60, -328, -10, -69, 120, 6, 26]], '#ffd395', 0.26);
  motes(L, 'dust', 500, [70, 43, 78], 0.075, '#e6cfea', [-0.3, 0.22, -0.36], 0.51);
}

// 六 · 小满的床单帐篷。两侧挂的是小夜灯，正中的大星星仍是唯一的路。
function bedLinen() {
  return paint('linen-sky', 1536, 1024, (g, w, h) => {
    const r = rng(771);
    for (let j = 0; j < w; j++) {
      const a = TAU * j / w;
      g.fillStyle = 'hsl(223, 35%, ' + (58 + Math.sin(7 * a) * 6 + Math.cos(13 * a) * 4) + '%)';
      g.fillRect(j, 0, 1, h);
    }
    for (let i = 0; i < 120; i++) {
      const x = r() * w, y = r() * h;
      if (i % 4) circle(g, x, y, r() * 4 + 1, '#fff1c1b3');
      else star(g, x, y, r() * 18 + 12, '#f5d8998a');
    }
    for (let j = 0; j < 6; j++) {
      const y = 40 + r() * 900;
      for (let x = 0; x < w; x += 12) {
        g.fillStyle = '#eee5ff5a'; g.fillRect(x, y + 47 * Math.sin(j + TAU * x / w), 7, 2);
      }
    }
  });
}
function bedroomWindow() {
  return paint('night-window', 1024, 1024, g => {
    g.translate(512, 512); circle(g, 0, 0, 500, '#edb676'); circle(g, 0, 0, 433, '#303973');
    const r = rng(123);
    for (let j = 0; j < 62; j++) {
      const a = TAU * r(), d = r() * 406;
      star(g, d * Math.cos(a), d * Math.sin(a), 4 + r() * 13, '#ffeeaf');
    }
    circle(g, -82, -96, 222, '#fff0be'); circle(g, 7, -158, 209, '#303973');
    star(g, 97, -87, 81, honey);
    for (let j = -3; j <= 3; j++) {
      const x = j * 92, y = 190 + Math.abs(j) * 7 + r() * 30;
      circle(g, x, y, 90, '#aba1cb'); circle(g, x, y + 84, 84, '#e6c1c7');
    }
    spin(g, 36, () => circle(g, 0, -454, 9, '#fcf3c2'));
  }, false);
}
export function pillowFort(L) {
  if (LITE) L.skipRand(3982); // 补回原山谷叶片在 flushInst 中的洗牌次数
  const fabric = room(L, '#c49eae', '#423f82', 486), sheet = bedLinen(), cords = [];
  sheet.repeat.set(2, 1);
  const w = 86, start = 120, end = -300;
  const height = z => 79 + Math.min(1, Math.max(0, (40 - z) / 237)) * 42;
  const rand = rng(1637);
  L.span(start, end, 70, (k, a, b, i) => {
    const m = (a + b) / 2, lamps = new Fast();
    for (const s of [-1, 1]) {
      const roof = grid(42, 19, (u, v) => {
        const z = a + (b - a) * u, fold = Math.sin(u * TAU * 6) * 2.3 + Math.sin(u * PI) * 5;
        return [s * (v * w + 0.1 * fold), height(z) - (height(z) + 29) * v - fold * (0.48 + v) - 10 * Math.sin(v * PI), z];
      });
      fabric(roof, sheet, 0, 0, 0, '#504997', { color: s > 0 ? '#fad8d0' : '#bcd5ff' });
      // 侧面枕头压住被角，绣带与布檐都留在主路外。
      for (let j = 0; j < 4; j++) {
        const z = a - 8.75 - 17.5 * j;
        k.add(geo.rbox(21, 25, 18, 3.7, 1), 'knit', j % 2 ? '#845a96' : '#b16d85', M(s * 62, -9 + 2 * rand(), z, 0, 0, s * 0.15), { size: 2.5 });
        bar(k, CREAM, s * 51.5, 1, z, 1, 1.2, 17.8, 'thread', s * 0.2);
      }
      for (const row of [0, 1]) {
        const pts = [], n = row ? 13 : 17;
        for (let j = 0; j <= n; j++) {
          const f = j / n, z = a - f * 70, x = s * (row ? 41 : 29);
          const y = height(z) - (height(z) + 29) * Math.abs(x) / w - 15 - (row ? 10 : 13) * Math.sin(PI * f);
          pts.push(new THREE.Vector3(x, y, z));
          if (j === n) break;
          const l = 0.7 + rand() * 2.4;
          bar(lamps, '#915953', x, y - l / 2, z, 0.11, l, 0.11, 'thread');
          gem(lamps, x, y - l, z, 0.48 + rand() * 0.3, [honey, '#ffdfa8', '#ffc98b', '#ffae8b'][j % 4]);
        }
        lamps.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n + 4, 0.1, 4), 'thread', plum);
      }
      bar(k, '#a26956', s * 39, (height(a) - 21) / 2, a, 2.2, Math.hypot(78, height(a) + 21), 1.6, 'wood', s * Math.atan2(78, height(a) + 21));
    }
    bar(k, '#814b52', 0, height(m) + 1, m, 2.6, 2.6, 72);
    cords.push(mount(L, lamps));
  });
  for (const z of [start, end]) fabric(new THREE.PlaneGeometry(174, 157), sheet, 0, 46, z, '#5b4e90');
  for (const s of [-1, 1]) drape(L, s * 45, 94, -284, 32, 106, s, s < 0 ? '#995260' : '#875288');
  const moon = seal(L, fabric, bedroomWindow(), 0, 63, -288, 30, '#ffeacb');
  L.ents.push({ tick: () => {
    const age = L.road[0].a;
    // 翻出星路时，灯火从岛边接力到枕边。续档直接恢复。
    for (let j = 3; j < cords.length; j++) cords[j].visible = L.R.open && age >= (j - 3) * 0.8;
    moon.visible = !!L.R.open;
  } });
  shafts(L, [[-32, 78, -268, 56, -73, 78, 10, 42], [37, 61, -54, -76, -78, 0, 14, 29]], '#ffe8c5', 0.23);
  motes(L, 'dust', 535, [72, 52, 74], 0.057, '#fff3bc', [-0.12, 0.16, -0.08], 0.7);
}
