// 三个关卡 + 剧情文本。前进方向是 -Z。
// 每一关的结构：学会专属能力 → 组合练习 → 「路断了」 → 豁然开朗 → 尽情发挥。
import * as THREE from './vendor/three.js';
import { M, geo, halo, starGeo } from './art.js';
import './props.js';
import { L1 } from './level1.js';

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

const L2 = {
  id: 1, name: '停摆钟楼', sub: '灯碎的那一刻，钟停在了三点零七分', skill: 'hook', skillName: '毛线钩索', skillKey: 'E 或 鼠标右键',
  skillText: '靠近金色的圆环，按 E 甩出毛线荡过去。\n荡到高处按空格，松手飞出去。', seed: 23,
  sky: { top: '#3b3f86', mid: '#c9707a', low: '#ffb566', sun: [-0.4, 0.2, -0.85], sunCol: '#ffb868', stars: 0.2, moon: 0, fog: '#c98a78', near: 30, far: 300, hemi: ['#e0b0d0', '#7a4a50', 0.55], dir: ['#ffb877', 4.6], rim: '#ffcf96', light: [-25, 27, 9], env: 1.0, expo: 2.0, rays: 0.6 },
  sky2: { top: '#0e1444', mid: '#2c3f8c', low: '#8f78b8', sun: [0.12, 0.36, -0.9], sunCol: '#fff0c4', stars: 1, moon: 1, fog: '#54589a', near: 34, far: 320, hemi: ['#94a8f0', '#4a4070', 0.8], dir: ['#cdd8ff', 3.0], rim: '#cfdcff', light: [16, 32, 8], env: 1.5, expo: 1.75, rays: 0.25 },
  pal: { grass: '#b9853c', soil: '#7d4c3c', quilt: 'quilt_toy', hill: '#f0d8c8', colors: ['#a8323e', '#1f6e70', '#d3922c', '#633c86', '#c25a30', '#2f5b92'], hills: ['#c9705f', '#9a5a90', '#6d5aa6'], trees: ['#a83c2e', '#c9752a', '#7c3860'], cloud: '#f3cbbd', tuft: 0.7 },
  music: { root: 57, bpm: 104, mode: 1 },
  hints: [[0, 0, -4.5, 4, 'hook', '跳起来按 <b>E</b>'], [0, 0, -31, 6, 'unhook', '荡起来按 <b>空格</b> 松手']],
  build(L) {
    L.spawn = { x: 0, y: 0, z: 3.5, yaw: Math.PI }; L.scenery(20, -290);
    const book = (x, y, z, w, d, o) => { L.book(x, y, z, w, d, 1.6, o); L.book(x + 0.5, y - 1.6, z - 0.3, w + 0.8, d + 0.6, 1.3, { yaw: 0.06 }); L.book(x - 0.4, y - 2.9, z + 0.4, w - 0.6, d, 1.5, { yaw: -0.08 }); };
    book(0, 0, 0, 13, 13, { c: '#1f6e70' }); L.gift(0, 0, -2, 'hook'); L.block(-4.6, 2, 3.6, 2, { ch: '棉' }); L.block(-4.4, 1.6, 1.4, 1.6, { ch: '跳' }); L.yarn(4.6, 0, 3.4, 1.1, '#a8323e'); L.post(5.6, 0, -5.4, 4.2); L.post(-5.6, 0, -5.4, 4.2); L.bunting([-5.6, 4.1, -5.4], [5.6, 4.1, -5.4], 9);
    L.hook(0, 9, -14.6); L.btn(-5.5, 0, -0.6); L.btn(5.6, 0, 5.4);
    book(0, 0, -29.5, 11, 10, { c: '#a8323e' }); L.check(-3.8, 0, -27); L.block(3.9, 1.8, -32.4, 1.8, { ch: '线' }); L.bunny(-3, -31.4, 3, -28, 0);
    L.hook(0, 10, -42.6); L.hook(0, 12.4, -55); L.btn(4.7, 0, -26); L.btn(-4.6, 0, -33.6);
    L.button(10, 7, -48, 1.7, { c: '#d3922c' }); L.star(10, 7, -48);
    book(0, 3, -66.5, 11, 10, { c: '#633c86' }); L.check(-3.8, 3, -64); L.yarn(3.6, 3, -69, 0.9, '#d3922c');
    // 齿轮段
    L.gear(0, 3.6, -77.6, 4.5, 0.55, { c: '#d3922c' }); L.gear(6.4, 5.2, -84.8, 4, -0.7, { c: '#a8323e' }); L.gear(0, 7, -91.6, 4.2, 0.8, { c: '#1f6e70' }); L.ring(0, 3.6, -77.6, 3.1, 2); L.ring(6.4, 5.2, -84.8, 2.7, 2); L.btn(4.6, 3, -70.6); L.btn(0, 7, -91.6);
    L.block(-1, 9.4, -99.4, 3.4, { ch: '上', cam: false, h: 1.4, c: '#c25a30', move: t => [0, Math.sin(t * 1.15) * 2.2, 0] }); L.block(-7.6, 9.6, -95.4, 2.6, { ch: '星', cam: false }); L.star(-7.6, 9.6, -95.4);
    // 钟楼屋顶
    const roof = (x, z, w, d) => L.wall(x, 12, z, w, d, 1.6, { c: '#a06a50', pat: 'plank', r: 0.15, cam: true, ao: 0 });
    roof(0, -108.6, 22, 6.8); roof(-7.4, -115.5, 7.2, 7); roof(7.4, -115.5, 7.2, 7); roof(0, -130.2, 22, 22.4); roof(-7.4, -145.4, 7.2, 8); roof(7.4, -145.4, 7.2, 8); roof(0, -151.2, 22, 3.6);
    L.check(-5, 12, -108); L.btn(9.6, 12, -106.8); L.btn(-9.6, 12, -118.2);
    L.book(0, 12, -115.5, 7, 6.6, 0.8, { c: '#d3922c', crumble: 0.85, onFall: () => { L.fell = true; } });
    const bait = new THREE.Group(); bait.add(halo('#ffcf5a', 6, 0.8), (() => { const s = new THREE.Mesh(starGeo(1, 0.5, 0.28, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 0.9) })); s.scale.setScalar(0.7); return s; })()); bait.position.set(0, 14, -117); L.root.add(bait); L.ents.push({ tick: dt => { bait.children[1].rotation.y += dt * 1.5; bait.visible = !L.fell; } });
    // 钟面墙
    L.wall(0, 34, -120.4, 24, 2.2, 22, { pat: 'quilt_toy', beam: 1 }); L.deco(0, 23, -119.1, k => {
      const R = 8.4; k.add(L.disc(R, 0.7), 'felt', '#fff1d4', M(0, 0, 0, Math.PI / 2)); k.add(geo.torus(1, 0.075, 60, 10), 'metal', '#d9a94e', M(0, 0, 0.3, 0, 0, 0, R)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.add(geo.cyl(16), 'plain', i % 3 ? '#a8323e' : '#1f6e70', M(Math.sin(a) * R * 0.8, Math.cos(a) * R * 0.8, 0.42, Math.PI / 2, 0, 0, i % 3 ? 0.32 : 0.6, 0.2, i % 3 ? 0.32 : 0.6)); }
      const hand = (a, l, w, c) => k.add(geo.rbox(w, l, 0.18, 0.08, 2), 'metal', c, M(Math.sin(a) * l * 0.42, Math.cos(a) * l * 0.42, 0.55 + w * 0.2, 0, 0, -a)); hand((3 + 7 / 60) / 12 * 6.283, 4.6, 0.55, '#6a4a3a'); hand(7 / 60 * 6.283, 6.8, 0.38, '#6a4a3a'); k.add(geo.cyl(24), 'plain', '#d3922c', M(0, 0, 0.7, Math.PI / 2, 0, 0, 0.55, 0.3, 0.55)); }); L.wall(0, 36, -120.4, 27, 3.4, 2, { pat: 'wood', c: '#8a4a34', cam: false });
    // 塔身与内部密室
    L.wall(-10.6, 10.4, -129, 1.6, 48, 26, { pat: 'quilt_toy', beam: 1 }); L.wall(10.6, 10.4, -129, 1.6, 48, 26, { pat: 'quilt_toy', beam: 1 }); L.wall(0, 10.4, -105.8, 21, 1.6, 26, { pat: 'quilt_toy', beam: 1 }); L.wall(0, 10.4, -152.4, 21, 1.6, 26, { pat: 'quilt_toy', beam: 1 });
    L.wall(0, -12, -129, 21, 48, 2.4, { pat: 'plank', c: '#8f6a50', cam: false, ao: 0 }); L.zone(0, -2, -129, 10, 12, 23, null); L.zones.at(-1).cave = true;
    L.zone(0, -10.5, -116, 9, 1.8, 8, g => { g.checkpoint({ x: 0, y: -12, z: -112, yaw: Math.PI }); });
    for (const [s, y, z, r, c, v] of [[-1, -3, -116, 3.6, '#d3922c', 0.4], [-1, 1.5, -123, 4.4, '#a8323e', -0.32], [1, -4, -122, 4.2, '#1f6e70', 0.35], [1, 2.4, -129.5, 3.8, '#d3922c', -0.4], [-1, -4.6, -133, 3.6, '#633c86', 0.42], [1, -3.2, -140, 4, '#c25a30', -0.36], [-1, 1.8, -141.6, 4.6, '#d3922c', 0.3]]) { const K = new L.KitClass(); L.drawGear(K, r, c); const g = K.build(), h = new THREE.Group(); g.rotation.z = -s * Math.PI / 2; h.add(g); h.position.set(s * 9.3, y, z); L.root.add(h); L.ents.push({ tick: dt => { h.rotation.x += v * dt; } }); }
    for (const [x, z, c] of [[-7, -110, '#ffcf5a'], [7, -113, '#ff9ec4'], [-8, -124, '#5fd8d0'], [8, -128, '#ffcf5a'], [-8, -138, '#ff9ec4'], [7.6, -148, '#5fd8d0'], [-7, -149, '#ffcf5a']]) L.mushroom(x, -12, z, 1.3, c);
    for (const s of [-1, 1]) L.bulbs([s * 9.4, 3, -108], [s * 9.4, 3, -150], 34, 2.6); L.bulbs([-9.4, 6, -120], [9.4, 6, -124], 16, 2.4); L.bulbs([-9.4, 6, -136], [9.4, 6, -132], 16, 2.4);
    L.block(-3, -10.4, -123, 1.6, { ch: '梦', c: '#2f5b92' }); L.block(3.4, -9.8, -126.6, 2.2, { ch: '光', c: '#633c86' }); L.block(-1.4, -10.2, -130, 1.8, { ch: '星', c: '#c25a30' }); L.btn(-8.5, -12, -113); L.btn(8.6, -12, -121); L.btn(-1.4, -10.2, -130); L.btn(-8.6, -12, -141.6); L.btn(8.4, -12, -151); L.hook(5.4, -1, -133, 9); L.button(7.4, -4.6, -139.5, 1.5, { c: '#d99a34' }); L.star(7.4, -4.6, -139.5);
    L.drum(0, -11.2, -145.4, 3, 45, { tube: 0.66 });
    // 破顶而出：月夜
    L.zone(0, 22, -146, 9, 8, 9, g => { g.setSky('sky2', 2.5); g.slow(0.32, 1.7); g.vista({ air: true, time: 3 }); });
    L.cushion(0, 13, -158, 11, 9, { c: '#7f8aa0', h: 1.8, pat: 'knit' }); L.check(-3.8, 13, -156); L.btn(4.5, 13, -161.4); L.btn(-4.7, 13, -161);
    const bal = (x, y, z, s, c) => L.balloon(x, y + s * 1.6 + 1.2, z, s, c); L.hook(0, 22.4, -170.4, 1.6); bal(0, 22.4, -170.4, 3.2, '#a8323e'); L.hook(5.5, 24.6, -183, 1.6); bal(5.5, 24.6, -183, 3, '#d3922c');
    L.spool(8, 17.4, -196, 3.2, 3, { c: '#1f6e70' }); L.check(9.6, 17.4, -197.4); L.hook(3.6, 27.4, -207.6, 1.6); bal(3.6, 27.4, -207.6, 3.2, '#633c86'); L.hook(-4, 29.6, -220, 1.6); bal(-4, 29.6, -220, 3, '#c25a30'); L.btn(6.2, 17.4, -194.4);
    L.spool(-7, 21.6, -234, 3.4, 3, { c: '#a8323e' }); L.check(-8.8, 21.6, -235.2); L.btn(-9.2, 21.6, -232.4);
    // 会走的钟：站上指针转过去
    L.gear(0, 21.6, -249, 2.6, 0.4, { c: '#d3922c' }); const arm = (len, off, c, y) => L.place(0, y, -249, { hx: 1.0, hz: len / 2, r: 0.5, h: 0.5 }, k => { k.add(geo.rbox(2, 0.5, len, 0.2, 3), 'wood', c, M(0, -0.25, 0), { ao: 0.2 }); k.add(starGeo(1, 0.5, 0.1, 0.05), 'plain', '#fff1d4', M(0, 0.0, len / 2 - 1, -Math.PI / 2, 0, 0, 0.6, 0.6, 0.15)); }, { move: t => { const a = t * 0.42 + off, R = len / 2 + 1.6; return [Math.sin(a) * R, 0, Math.cos(a) * R, a]; } }); arm(8.4, 0, '#a8323e', 21.7); arm(8.4, Math.PI, '#1f6e70', 21.7); arm(6, Math.PI / 2, '#633c86', 21.7); arm(6, -Math.PI / 2, '#2f5b92', 21.7); L.btn(0, 21.8, -249);
    L.place(0, 22.6, -268.6, { hx: 7, hz: 7, r: 7, h: 1.4 }, k => { k.add(L.disc(7, 1.4, 0.5), 'felt', '#ffeaa8', M(0, -0.7, 0), { ao: 0.15 }); for (let i = 0; i < 9; i++) k.add(geo.cyl(20), 'felt', '#f7d57e', M(Math.cos(i * 2.4) * (1.6 + i * 0.5), 0.0, Math.sin(i * 2.4) * (1.6 + i * 0.5), 0, 0, 0, 0.4 + (i % 3) * 0.2, 0.05, 0.4 + (i % 3) * 0.2)); stitches12(k, L, 7); }); L.goal(0, 22.6, -270); L.btn(5, 22.6, -271.4); L.btn(-5.2, 22.6, -266);
    for (const [x, y, z, k, s, c] of [[-22, 22, -30, 'star', 1.6, '#d99a34'], [26, 26, -64, 'cloud', 2.6, '#ffe2d6'], [-26, 30, -80, 'cloud', 3, '#ffe2d6'], [24, 36, -170, 'cloud', 3, '#c8cdf5'], [-26, 38, -190, 'star', 2, '#e6b451'], [-24, 34, -160, 'cloud', 2.6, '#c8cdf5'], [26, 40, -230, 'star', 1.8, '#e6b451'], [-26, 44, -262, 'cloud', 3.2, '#c8cdf5'], [22, 40, -290, 'star', 2.2, '#e6b451']]) L.hang(x, y, z, k, s, c);
    for (const [x, y, z, s, c] of [[-24, 14, -46, 3.4, '#1f6e70'], [26, 12, -20, 3, '#d3922c'], [24, 26, -200, 3.4, '#a8323e'], [-28, 24, -212, 3, '#2f5b92'], [22, 30, -256, 3.6, '#633c86']]) L.balloon(x, y, z, s, c);
    L.killY = z => z < -104 && z > -153 ? -24 : z < -153 ? -2 : -14;
  },
};
function stitches12(k, L, r) { for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283; k.add(geo.stitch(), 'thread', '#f4ead2', M(Math.cos(a) * (r - 0.6), 0.02, Math.sin(a) * (r - 0.6), 0, -a + Math.PI / 2, 0, 1.6)); } }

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
