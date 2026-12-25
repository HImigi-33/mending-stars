// 三个关卡 + 剧情文本。前进方向是 -Z。
// 每一关的结构：学会专属能力 → 组合练习 → 「路断了」 → 豁然开朗 → 尽情发挥。
import * as THREE from './vendor/three.js';
import { M, geo, halo, starGeo } from './art.js';
import './props.js';
import { L1 } from './level1.js';
import { L2 } from './level2.js';

export const INTRO = [
  '每天夜里，小满床头的星星灯都会亮起来，\n把噩梦挡在门外。',
  '可是今晚，灯碎了。\n三片星光掉进了被子底下的世界：枕中国。',
  '床角那只缝过七次的布偶熊，\n慢慢抬起了眯着的眼睛。',
  '它叫 himigi。它答应过小满：\n只要有它在，就不用怕黑。',
];
export const ENDING = [
  '三片星光终于拼到了一起。\n最后一片，原来一直藏在 himigi 背后的拉链里。',
  '原来第七次缝补的那天，\n小满把自己最亮的一颗愿望放了进去，轻轻拉上了拉链。',
  '灯重新亮了。\n可小满翻了个身，伸手把它关掉了。',
  '「没关系呀。」小满抱紧 himigi，\n「天黑了，才看得见星星。」',
];

const L3 = {
  id: 2, name: '翻面海', sub: '每一块布，都有另一面', skill: 'flip', skillName: '翻面', skillKey: 'E 或 鼠标右键',
  skillText: '按 E 把整个梦翻到另一面。\n橙色的布只在白天结实，蓝色的布只在夜里结实。', seed: 37,
  sky: { top: '#5a9fce', mid: '#f3bfae', low: '#ffe6bc', sun: [0.42, 0.36, -0.82], sunCol: '#ffe2ac', stars: 0, moon: 0, fog: '#efc8b4', near: 32, far: 300, hemi: ['#ffe0ea', '#a87068', 0.55], dir: ['#ffdfb0', 4.0], rim: '#ffe6c8', light: [24, 30, 9], env: 1.0, expo: 1.8, rays: 0.5 },
  sky2: { top: '#0b103c', mid: '#2b3486', low: '#6a5fb4', sun: [-0.3, 0.42, -0.85], sunCol: '#e6eeff', stars: 1, moon: 1, fog: '#3d4186', near: 32, far: 300, hemi: ['#90a4f8', '#3e3870', 0.8], dir: ['#bcd0ff', 3.0], rim: '#bcd2ff', light: [-18, 32, 8], env: 1.6, expo: 1.75, rays: 0.25 },
  pal: { grass: '#dd9cc6', soil: '#9a7488', quilt: 'quilt_dream', hill: '#ffffff', colors: ['#dc8a34', '#4f9c94', '#d0728c', '#ead9b4', '#8874c4', '#d4664e'], hills: ['#fbc7b4', '#e3b6d6', '#bdb9e8'], trees: ['#e08fa8', '#86b8a4', '#e8b060'], cloud: '#fff0ea', tuft: 0.8 },
  music: { root: 62, bpm: 84, mode: 2 },
  hints: [[0, 0, -4.5, 4, 'flip', '<b>E</b> 翻面']],
  build(L) {
    const S = 0, N = 1; L.spawn = { x: 0, y: 0, z: 3.5, yaw: Math.PI }; L.scenery(20, -240);
    const sun = (x, y, z, w, d = w, o) => L.cushion(x, y, z, w, d, { c: '#cf8a48', pat: 'plaid', phase: S, ...o }), moon = (x, y, z, w, d = w, o) => L.cushion(x, y, z, w, d, { c: '#6d84b8', pat: 'dots', phase: N, ...o });
    L.island(0, 0, 0, 14, 14); L.gift(0, 0, -2, 'flip'); L.tree(-4.8, 0, -3.6, 1.1); L.tree(5, 0, 3.2, 0.95); L.yarn(4.6, 0, -4, 0.8, '#8874c4'); for (let i = 0; i < 8; i++) L.flower(-5 + L.rand() * 10, 0, 3.4 + L.rand() * 2.4, 0.9);
    moon(0, 0.4, -11.4, 4); L.btn(-5.8, 0, -4.8); L.btn(5.9, 0, 5.2); L.island(0, 1, -18.6, 5.4, 5, { tufts: 0.3 });
    sun(0, 1.5, -25.4, 3.8); moon(0, 2, -31.6, 3.8); sun(0, 2.5, -37.8, 3.8); L.btn(1.2, 2, -32.6);
    moon(-8, 3.6, -34.6, 3); L.star(-8, 3.6, -34.6);
    // 布墙
    L.island(0, 3, -48.5, 13, 11); L.check(-4, 3, -45.4); L.tree(5, 3, -46, 0.9); L.bunny(-3, -48, 3, -48, 3); const wl = (z, ph) => L.wall(0, 9.4, z, 13.4, 0.9, 6.6, { phase: ph, pat: ph ? 'dots' : 'plaid', c: ph ? '#6d84b8' : '#cf8a48', cam: true, cloth: 1 });
    wl(-51.4, S); L.ruler(0, 3, -60, 3.4, 11.6, { phase: S, c: '#e8a244' }); L.btn(-5.4, 3, -52.8); L.btn(5.6, 3, -45); L.btn(-4.8, 3, -75.4); L.island(0, 3, -71, 12, 11); wl(-67.6, N); L.check(-3.8, 3, -70); L.tree(4.6, 3, -73.6, 1);
    // 线轴螺旋
    const cx = 0, cz = -86, R = 6.3; L.spool(cx, 21.6, cz, 3.4, 60, { c: '#c9728a' }); for (let i = 0; i < 8; i++) { const a = 0.35 + i * 0.86, y = 4.8 + i * 2.05; (i % 2 ? moon : sun)(cx + Math.sin(a) * R, y, cz + Math.cos(a) * R, 3, 3, { yaw: a }); if (i % 3 === 1) L.btn(cx + Math.sin(a) * (R + 0.9), y, cz + Math.cos(a) * (R + 0.9)); }
    L.check(-1.6, 21.6, -85.4); L.btn(2.3, 21.6, -87.6); L.star(0, 25.2, -86);
    // 交错的移动布
    const mv = (s, w) => t => [Math.sin(t * w) * s, 0, 0]; sun(0, 21.6, -94.4, 3.8, 3.4, { move: mv(3, 0.9) }); moon(0, 22, -100.6, 3.8, 3.4, { move: mv(-3, 0.9) }); sun(0, 22.4, -106.8, 3.8, 3.4, { move: mv(3, 1.05) }); moon(0, 22.8, -113, 3.8, 3.4, { move: mv(-3, 1.05) }); L.btn(1.1, 22, -100.2); L.btn(-1.1, 22.4, -107.4);
    moon(10, 23.4, -105, 3); L.star(10, 23.4, -105);
    // 世界尽头的小岛
    L.island(0, 23, -122.6, 11, 11); L.check(-3.4, 23, -120); L.btn(4.4, 23, -126.8); L.btn(-4.6, 23, -126.4); L.tree(3.8, 23, -120.4, 0.9); L.deco(0, 23, -125, k => { k.add(L.disc(1, 0.4), 'wood', '#c9a0b8', M(0, 0.2, 0)); k.add(geo.cyl(16), 'wood', '#e0bfd0', M(0, 0.8, 0, 0, 0, 0, 0.35, 0.9, 0.35)); k.add(L.disc(0.8, 0.25), 'wood', '#c9a0b8', M(0, 1.3, 0)); });
    L.zone(0, 25, -122.6, 5, 3, 4.4, g => g.lastIsland());
    // 星路
    const road = L.road = []; let x = 0, y = 23.6, z = -130.6; const n = 15; for (let i = 0; i < n; i++) { const w = i % 5 === 4 ? 5 : 3.6; const px = Math.sin(i * 0.62) * 7, py = y + i * 1.35, pz = z - i * 5.6; const c = L.place(px, py, pz, { hx: w / 2, hz: w / 2, r: w / 2, h: 0.7 }, k => { k.add(starGeo(1, 0.62, 0.2, 0.12), 'felt', ['#e6b451', '#ffc4d4', '#bfe3ff', '#d9c6ff'][i % 4], M(0, -0.3, 0, -Math.PI / 2, 0, i * 0.7, w * 0.56, w * 0.56, 1.1)); k.add(L.disc(w * 0.36, 0.1), 'felt', '#fffbe8', M(0, -0.03, 0)); }, { dyn: true }); c.on = false; c.ent.holder.visible = false; const h = halo('#ffe9a8', w * 2.2, 0.4); c.ent.holder.add(h); road.push({ c, i, x: px, y: py, z: pz, a: -1 }); if (w === 5) { L.btn(px + 1.3, py, pz + 0.6); const b = L.pickups.at(-1); b.on = false; road.at(-1).b = b; } }
    L.ents.push({ tick: dt => { for (const r of road) if (r.a >= 0) { r.a += dt; const k = Math.max(0, r.a - r.i * 0.16); if (k > 0) { if (!r.c.on) { r.c.on = true; if (r.b) r.b.on = true; } const h = r.c.ent.holder; h.visible = true; const s = Math.min(1, k * 3.2); h.scale.setScalar(Math.max(0.01, s < 1 ? s * (1 + Math.sin(s * Math.PI) * 0.5) : 1)); h.position.y = r.y - Math.max(0, 1 - k * 2.4) * 3; } } } });
    // 终点：小满的床
    const ex = Math.sin(n * 0.62) * 7 * 0.4, ey = y + n * 1.35, ez = z - n * 5.6 - 8; L.end = { x: ex, y: ey, z: ez };
    L.cushion(ex, ey, ez, 17, 17, { c: '#8fa8f2', pat: 'plaid', h: 2.4, plain: true }); L.cushion(ex, ey + 1.5, ez - 6.2, 9, 3.4, { c: '#fff6ea', pat: 'dots', h: 1.6 }); L.wall(ex, ey + 6.4, ez - 9.2, 17, 0.9, 9, { pat: 'wood', c: '#e0a072', cam: false }); for (const s of [-1, 1]) L.spool(ex + s * 8.4, ey + 8, ez - 9.2, 0.85, 12, { c: '#e0a072' }); for (const s of [-1, 1]) L.spool(ex + s * 8.2, ey + 2.4, ez + 8, 0.7, 6, { c: '#e0a072' }); L.goal(ex, ey, ez - 0.5); L.goalOn = false;
    for (const [x, y, z, k, s, c] of [[-22, 22, -30, 'star', 1.6, '#ffd98a'], [24, 26, -56, 'cloud', 2.6], [-24, 34, -84, 'cloud', 3], [24, 40, -110, 'star', 1.8, '#ffc4d4'], [-24, 48, -150, 'star', 2.2, '#e6b451'], [24, 54, -170, 'star', 2, '#bfe3ff'], [-22, 60, -190, 'cloud', 3], [26, 62, -214, 'star', 2.4, '#e6b451'], [-20, 66, -232, 'star', 2, '#d9c6ff']]) L.hang(x, y, z, k, s, c);
    L.killY = (z, y) => z < -128 ? 8 + (-128 - z) * 0.2 : z < -88 ? 6 : -12;
  },
};
export const LEVELS = [L1, L2, L3];
