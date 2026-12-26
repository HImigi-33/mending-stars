// 翻面海的六种布景。橙色和蓝色仍留给能落脚的布，远景只读昼夜和各章机关。
import * as THREE from './vendor/three.js';
import { M, geo, rng, starGeo } from './art.js';
import { LITE } from './lite.js';
import { Fast, paint, petal, spin, at, shafts, motes, lace, drape, under, BRASS, CREAM } from './halls.js';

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
