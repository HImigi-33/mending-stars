// 第二关「停摆钟楼」：灯碎的那一刻，钟停在了三点零七分。陪守夜的发条鼠嘀嗒，把钟一座一座拧到大钟跟前。
// 六章：三点零七分（学会甩钩索）→ 追末班缆车（滑车）→ 陪它坐完十一圈（旋转木马）→ 踩着拍子（嘀嗒伸缩的抽板）→ 用钟声照路（黑，钟绳）→ 走完最后半分钟（气球、皮筋环、骑秒针）。
// 每一章单独加载；前进方向基本是 -Z。落脚的地方都是从谷底垒上来的书、屋子和线轴。
import * as THREE from './vendor/three.js';
import './props.js';
import './mech.js';
import './mech2.js';
import './mech3.js';
import { L3 } from './level3.js';
import { M, geo, mat, halo, starGeo } from './art.js';
import { parts } from './level1.js';
import { planetarium, bigTop, dollhouses, clockChamber, gearTower, toyCloche } from './halls2.js';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const DUSK = { top: '#3b3f86', mid: '#c9707a', low: '#ffb566', sun: [-0.4, 0.2, -0.85], sunCol: '#ffb868', stars: 0.2, moon: 0, fog: '#c98a78', near: 30, far: 300, hemi: ['#e0b0d0', '#7a4a50', 0.55], dir: ['#ffb877', 4.6], rim: '#ffcf96', light: [-25, 27, 9], env: 1.0, expo: 2.0, rays: 0.6 };
const STUCK = { ...DUSK, top: '#4a4c80', mid: '#b98088', low: '#e8b088', fog: '#b98f88', far: 260, hemi: ['#d8b8cc', '#74505a', 0.7], dir: ['#f2b890', 3.9], rays: 0.3 };
const ROSE = { ...DUSK, top: '#4a3f8c', mid: '#d0748c', low: '#ffbd84', fog: '#cc8a88', dir: ['#ffbd90', 4.4] };
const FAIR = { ...DUSK, top: '#2e2f78', mid: '#9a5a94', low: '#f79a78', sunCol: '#ffa878', stars: 0.5, fog: '#a8708e', hemi: ['#c8a8e4', '#6a4468', 0.75], dir: ['#ffb08a', 4.0], rim: '#ffc8b4' };
const AMBER = { ...DUSK, top: '#44407e', mid: '#d47a62', low: '#ffc070', fog: '#d09070', dir: ['#ffb468', 5.0], rays: 0.75 };
const NIGHT = { top: '#0e1444', mid: '#2c3f8c', low: '#8f78b8', sun: [0.12, 0.36, -0.9], sunCol: '#fff0c4', stars: 1, moon: 1, fog: '#54589a', near: 34, far: 320, hemi: ['#94a8f0', '#4a4070', 0.8], dir: ['#cdd8ff', 3.0], rim: '#cfdcff', light: [16, 32, 8], env: 1.5, expo: 1.75, rays: 0.25 };
const DAWN = { ...NIGHT, top: '#26408c', mid: '#8f86c4', low: '#ffd0a0', sun: [0.1, 0.1, -0.95], sunCol: '#ffd8a0', stars: 0.5, moon: 0, fog: '#a898c0', hemi: ['#c0c4f4', '#6a5878', 0.85], dir: ['#ffe0c0', 3.6], rim: '#ffe4c8', env: 1.2, expo: 1.9, rays: 0.5 };
const C = { red: '#a8323e', teal: '#1f6e70', gold: '#d3922c', plum: '#633c86', rust: '#c25a30', blue: '#2f5b92' };

/** 三把钥匙都拧紧，钟才肯走 */
const job = (L, n, o) => { let left = n; return q => { left--; const g = L.game; if (left > 0) { if (!q) { g?.mill(L.def.ch, 1 - left / n); o.part?.(n - left); } return; } g?.mill(L.def.ch, 1); if (!q && o.cut) g?.cine(typeof o.cut === 'function' ? o.cut() : o.cut); o.done?.(q); }; };
const far = (L, l) => { for (const [x, y, z, k, s, c] of l) L.hang(x, y, z, k, s, c); };

// ------------------------------------------------------------------ 第一章
const C1 = {
  name: '三点零七分', chSub: '街上的钟全停了', seed: 23, sky: STUCK, sky2: DUSK, calm: 0.2,
  debugInfo: L => L.R.h1.on ? '' : '首环未放下 · 发条 ' + L.R.nap.n + '/2',
  hints: [[1.6, 0, -4.2, 5, 'wake', '<b>Shift</b> 扑过去'], [0, 0, -5.4, 4, 'hook', '跳起来按 <b>E</b>'], [0, 0, -31, 6, 'unhook', '荡起来按 <b>空格</b> 松手'], [24, 13, -124, 6, 'key', '<b>Shift</b> 扑过去']],
  build(L) {
    const { nook, near } = parts(L), R = L.R = {}; L.spawn = { x: 0, y: 0, z: 3.5, yaw: PI, pitch: 0.12, back: 3 }; L.skipRand(4950); const tw = (...a) => L.tower(...a);
    tw(0, 0, 0, 13, 14, { c: C.teal }); L.gift(0, 0, -1.4, 'hook'); L.block(-4.6, 2, 3.6, 2, { ch: '棉' }); L.block(-4.4, 1.6, 1.4, 1.6, { ch: '跳' }); L.yarn(4.6, 0, 3.4, 1.1, C.red); L.post(5.6, 0, -5.8, 4.2); L.post(-5.6, 0, -5.8, 4.2); L.bunting([-5.6, 4.1, -5.8], [5.6, 4.1, -5.8], 9); nook([-5.5, 0, -1.6], [5.6, 0, 6], [-4.6, 2, 3.6]);
    // 上一程毛绒飞完了，留下的那根光杆插在小熊身旁。
    L.deco(1.2, 0, 2.8, k => {
      k.add(geo.cyl(8), 'plain', '#8fbf5a', M(0, 0.62, 0, 0, 0, 0.12, 0.035, 1.25, 0.035));
      k.add(geo.sphere(2), 'plain', '#c9a86a', M(-0.075, 1.25, 0, 0, 0, 0, 0.11));
    });
    // 发条走完了的小老鼠。拧两下，它就醒了，替你把环放下来
    const b = L.mouse(2.2, 0, -4.2, PI * 0.9, { off: true }); R.h1 = L.folded(0, 9, -14.6, 8); b.look = false; let wound = 0, cool = 0; const wake = q => { if (!b.off) return; b.off = false; b.look = true; R.h1.open(q); L.game?.learn('wake'); if (q) return; L.game?.talk(['嘀、嗒、嘀、嗒——啊。谁把我拧醒了？', '风？这儿好久没有风了。风也停在三点零七分。', '现在是三点零七分。……我睡着之前，也是三点零七分。', '灯碎的那一下，大钟停了，街上就全停了。我是守夜的，我也停了。']); b.go([[1.6, 4, -8], [0.4, 9.6, -13.6], [-1.6, 5, -10], [-3.2, 0, -4.6]], null, 7); };
    R.nap = { x: 2.2, y: 0, z: -4.2, n: 0 }; { const c = L.block(2.2, -40, -4.2, 0.5, {}); c.h = c.y = 1.8; c.hx = c.hz = c.r = 0.55; c.br = 0.78; c.noGrab = true; c.begin(); L.drive((t, dt) => { cool -= dt; if (!b.off) c.on = false; }); c.hit = () => { if (cool > 0) return 'bounce'; cool = 0.35; b.shake = 1; L.after(0.3, () => { b.shake = 0; }); L.emit?.('wind'); R.nap.n = ++wound; L.game?.puff(2.2, 1.2, -4.2, 8, { v: 3, up: 1, s: 0.12, c: ['#ffe9a8', '#fff3c4'] }); if (wound >= 2) wake(false); else L.game?.talk('……嘀……', '？？'); return 'bounce'; }; L.mem(() => b.off ? 0 : 1, () => { wake(true); b.put(-3.2, 0, -4.6); }); }
    near(1.6, 0, -4, 3.4, g => { if (b.off) g.talk('……发……条……', '？？'); });
    // 荡过去：一只环，再两只环
    tw(0, 0, -29.5, 11, 10, { c: C.red }); L.check(-3.8, 0, -27); L.block(3.9, 1.8, -32.4, 1.8, { ch: '线' }); L.bunny(-3, -31.4, 3, -28, 0); nook([4.7, 0, -26], [-4.6, 0, -33.6]); near(0, 0, -28, 5, g => { b.go([[2, 6, -20], [3.4, 0, -29.6]], null, 11); g.talk(['星光？掉进钟楼里去了。你有毛线，那就好办。', '背上的发条拧一圈，能飞一段。你别等我，我追得上。']); });
    L.hook(0, 10, -42.6); L.hook(0, 12.4, -55); L.zone(0, 3, -33.4, 5, 5, 1.8, () => b.go([[1.4, 7, -40], [1.4, 9, -52], [3.6, 3, -64]], null, 11));
    L.button(10, 5.6, -48, 1.9, { c: C.gold }); L.stem(10, 5.4, -48); L.star(10, 5.6, -48, 0);
    tw(0, 3, -66.5, 11, 10, { c: C.plum }); L.check(-3.8, 3, -64); L.yarn(3.6, 3, -69.6, 0.9, C.gold); nook([4.6, 3, -62.6]);
    // 高处的书：环挂得高，荡起来往上甩
    L.hook(0, 17, -76.6); tw(0, 10, -87.6, 12, 11, { c: C.rust }); L.check(3.9, 10, -84); L.block(-3.8, 12.2, -90.4, 2.2, { ch: '星' }); nook([-3.8, 12.2, -90.4], [5, 10, -91.6]); L.zone(0, 5, -70, 5, 5, 2, () => b.go([[2, 12, -74], [2, 13, -80], [-4.4, 10, -85]], null, 10)); L.zone(0, 12, -87, 6, 4, 5, g => g.talk(['天也停了。卡在快亮不亮的地方，一直这个颜色。']));
    L.spool(13, 8, -88, 2.2, 42, { c: C.blue, cam: false }); L.hook(20, 17.4, -94, 26); L.spool(26, 7, -102, 2.2, 41, { c: C.red, cam: false }); nook([13, 8, -88], [26, 7, -102.6]);
    // 停住的街角广场：三把钥匙，三个高处
    L.hook(0, 19, -101); const Q = -130; L.pad(0, 8, Q, 36, 36, { pat: 'plank', c: '#a87858', r: 1.4 }); L.deco(0, 8, Q, k => { k.add(L.disc(9, 0.06, 0.02), 'quilt_toy', '#ffffff', M(0, 0.03, 0)); k.add(geo.torus(1, 0.014, 80, 8), 'thread', '#efe2c6', M(0, 0.07, 0, PI / 2, 0, 0, 8.6), { size: 0.4 }); });
    L.check(-5, 8, -115.6); R.clock = L.streetClock(0, 8, -134, 0, { H: 9.4, r: 2.5 }); const S = [['soldier', -4.6, -128, 0.4], ['soldier', -6.6, -128.6, 0.5], ['soldier', -8.6, -129.2, 0.6], ['duck', 5.4, -127, -0.6], ['train', 8.6, -138.6, 1.2], ['horse', -11, -140, 0.9]]; for (const [k, x, z, a] of S) L.toy(k, x, 8, z, a, k === 'horse' ? 1.1 : 0.95); L.tree(14.6, 8, -116, 1.1); L.tree(-14.6, 8, -137.4, 1.3); for (const [x, z] of [[-16, -114.4], [16, -114.4], [-16, -146], [16, -146]]) L.post(x, 8, z, z > -120 ? 7.4 : 5); L.bunting([-16, 15.3, -114.4], [16, 15.3, -114.4], 18, 2); L.bulbs([-16, 12.9, -146], [-0.4, 17, -134.6], 14, 1.4); L.bulbs([16, 12.9, -146], [0.4, 17, -134.6], 14, 1.4); L.bunny(4, -120, 11, -122, 8); L.bunny(-13, -134, -8, -124, 8); nook([15.8, 8, -131], [-15.8, 8, -118.4], [0, 8, -146], [8.4, 8, -116]);
    L.zone(0, 10, -115, 9, 6, 3, g => { b.put(-3, 8, -122, 0.3); g.cine([{ from: [-8, 13, -112], look: [0, 14, -134], time: 3.6, say: ['街钟。从前它一响，小兵就换岗。', '三把钥匙都松了，在高处。拧紧它试试？'] }]); });
    const turn = job(L, 3, { part: n => { R.clock.go(); L.game?.talk(n === 1 ? '嘀。紧了一把。' : '嗒。还差一把。'); }, cut: [{ from: [-5, 14, -122], look: [0, 17.4, -134], time: 3.7, say: ['走了！它走了！'], fn: () => { R.clock.go(); } }, { from: [-9, 14, -142], look: [0, 9, -156], time: 3.8, say: ['……又缩回去了。三点零七分。', '大钟不动，小钟走不远的。得去钟楼。'], fn: () => b.go([[0, 14, -140], [3, 12, -154], [3.6, 8, -167]], null, 11) }], done: q => { R.go = 1; if (q) b.put(3.6, 8, -167); } });
    //   东：荡一下就到
    L.hook(21.6, 20, -123); tw(30.6, 13, -124, 9, 9, { c: C.blue }); R.k1 = L.key(32.2, 13, -124, q => { L.game?.learn('key'); turn(q); }); nook([33.6, 13, -127.4]);
    //   西：两只环绕过去
    L.hook(-21.6, 19, -130); tw(-30, 11, -133, 8, 8, { c: C.gold }); L.hook(-31, 21, -144.4); tw(-30, 14, -156, 9, 8, { c: C.red }); R.k2 = L.key(-31.4, 14, -156.6, turn); nook([-32.8, 11, -130.4], [-27, 14, -158.8]); L.hook(-20.4, 23.6, -150);
    //   北：积木一层一层爬上去
    L.block(11.6, 11, -142.6, 3, { ch: '上', c: C.teal }); L.block(14.4, 14.2, -139, 3.2, { ch: '上', c: C.rust, h: 6.2 }); L.block(14.6, 17.6, -133.6, 3.4, { ch: '梦', c: C.plum, h: 9.6 }); R.k3 = L.key(14.6, 17.6, -133.6, turn, { n: 2 }); nook([14.4, 14.2, -139]);
    // 钟走了一圈，尺子桥伸出来
    { let k = 0; L.drive((t, dt) => { k = clamp(k + (R.go ? dt * 0.5 : 0)); }); L.ruler(0, 7.9, -154.6, 3.6, 18, { c: '#e8b24c', move: () => [0, 0, -16 * (1 - ss(k))] }); }
    tw(0, 8, -170, 14, 13, { c: C.teal }); L.check(5, 8, -166.4); L.toy('soldier', -5, 8, -173, 0.4); nook([-5.6, 8, -165.4]); L.portal(0, 8, -174.4, 0, { c: C.gold }); near(0, 8, -168, 4.6, g => g.talk('从屋顶上走最快。绳子上有滑车，挂上去就行，它认得路。'));
    far(L, [[-24, 24, -34, 'star', 1.6, '#d99a34'], [28, 28, -58, 'cloud', 2.6, '#ffe2d6'], [-28, 32, -84, 'cloud', 3, '#ffe2d6'], [36, 38, -170, 'cloud', 3, '#ffe2d6']]); for (const [x, y, z, s, c] of [[-24, 16, -56, 3.4, C.teal], [27, 14, -24, 3, C.gold], [-34, 34, -186, 3, C.plum]]) L.balloon(x, y, z, s, c);
    L.killY = z => z < -94 ? -4 : -13;
    toyCloche(L);
  },
};

// ------------------------------------------------------------------ 第二章
const C2 = {
  name: '追末班缆车', chSub: '三点零七分，末班车还在走', rev: 1, checkR: 8.5, seed: 41, sky: DUSK, sky2: ROSE, calm: 0.5,
  hints: [[0, 6, -4.6, 5, 'cart', '跳起来按 <b>E</b>']],
  build(L) {
    const { nook, near, door } = parts(L), R = L.R = {}, hs = (x, y, z, w, d, o) => L.house(x, y, z, w, d, y + 13, o); L.spawn = { x: 0, y: 6, z: 0.6, yaw: PI, pitch: 0.12, back: 0 }; L.skipRand(8940);
    // 街面：睡着的玩具镇
    L.deco(0, -13, -190, k => k.add(geo.rbox(84, 1.4, 430, 0.3, 1), 'plank', '#7d5a56', M(0, -0.7, 0), { size: 1.6 })); const lamp = (x, z) => { L.deco(x, -13, z, k => { k.add(geo.cyl(8), 'wood', '#6a4634', M(0, 2.4, 0, 0, 0, 0, 0.14, 4.8, 0.14)); k.add(geo.sphere(1), 'glow', '#ffcf86', M(0, 5, 0, 0, 0, 0, 0.42)); }); };
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) lamp(s * 9, -24 - i * 40);
    const back = (x, y, z, w, d) => L.deco(x, y, z, k => { const c = L.pick(), h = y + 13; k.add(geo.rbox(w, h, d, 0.2, 1), ['stripe', 'dots', 'plaid'][L.rand() * 3 | 0], c, M(0, -h / 2, 0), { ao: 0.4 }); const p = new THREE.CylinderGeometry(0.02, 1, 1, 4, 1).rotateY(PI / 4); k.add(p, 'shingle', L.pick(), M(0, w * 0.26, 0, 0, 0, 0, w * 0.8, w * 0.52, d * 0.8)); const s = x > 0 ? -1 : 1; for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) k.add(geo.box(), L.rand() < 0.5 ? 'glow' : 'plain', L.rand() < 0.5 ? '#c98a3e' : '#8a5a3e', M(s * (w / 2 + 0.03), -2.6 - j * 3.6, (i - 0.5) * d * 0.45, 0, 0, 0, 0.1, 1.5, 1.2)); });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (!(i === 5)) back(s * (31 + L.rand() * 6), -1 + L.rand() * 9, -16 - i * 41 - L.rand() * 8, 11 + L.rand() * 4, 14 + L.rand() * 6);
    hs(0, 6, 0, 16, 15, { c: '#c98f72', roof: C.teal, pat: 'dots' }); door(0, 6, 6); L.chimney(-5.6, 6, -4, 2.2); nook([-5.6, 8.2, -4], [6.4, 6, 4.6]); L.bulbs([-7.4, 9, -7], [7.4, 9, -7], 12, 0.8); for (const s of [-1, 1]) L.post(s * 7.4, 6, -7, 3.1);
    // 第一辆滑车：嘀嗒先滑过去给你看
    const b = L.mouse(3, 6, -2.6, 0); near(0, 6, -2.6, 4, g => { g.talk(['末班车！三点零七分的末班车。', '它居然还在走！']); b.go([[2, 12, -8], [1.2, 12.6, -12], [1.2, 12.6, -40], [3.4, 5, -49]], null, 11); });
    R.c1 = L.cart([0, 15.6, -10.4], [0, 15.6, -40], { c: C.red }); L.drive(() => { if (R.c1.s > 0.3) L.game?.learn('cart'); }); L.line(0, 8.4, -17, 0, 8.4, -35, 4);
    hs(0, 5, -51, 14, 13, { c: '#a8a07a', roof: C.red, pat: 'stripe' }); L.check(-5, 5, -47.4); L.chimney(4.6, 5, -54.4, 3); L.bunny(-4, -54, 1, -50, 5); nook([4.6, 8, -54.4], [-5.6, 5, -56]);
    // 往上的滑车，半路可以跳到烟囱上
    R.c2 = L.cart([0, 15, -62], [0, 20, -96], { c: C.gold }); hs(10.4, 7, -80, 6, 6, { c: '#8fa0a8', roof: C.plum, pat: 'plaid' }); L.chimney(11.4, 7, -81, 2.4); nook([11.4, 9.4, -81], [8.6, 7, -78]); L.hook(5.4, 18, -90.4, 26); L.zone(0, 7, -54, 6, 4, 4, () => b.go([[-2, 12, -62], [-2, 17, -94], [-4, 10, -103]], null, 12));
    hs(0, 10, -106, 14, 13, { c: '#b07a86', roof: C.blue, pat: 'plaid' }); L.check(5, 10, -102.4); nook([-5.6, 10, -111], [5.8, 10, -111]); near(0, 10, -105, 4.6, g => g.talk(['滑车到头会顿一下。', '顿的那一下松手，飞得最远。']));
    // 两辆接力：从这一辆的尽头，甩到下一辆上
    R.c3 = L.cart([0, 21, -116], [0, 21, -140], { c: C.teal }); R.c4 = L.cart([0, 22.5, -151], [0, 19.5, -178], { c: C.rust }); L.line(0, 14, -142, 0, 14, -148, 2); L.zone(0, 12, -110, 6, 4, 3, () => b.go([[2, 18, -118], [2, 18, -140], [2, 19, -152], [2, 14, -176], [4, 8, -186]], null, 13));
    hs(0, 8, -189, 15, 14, { c: '#c9a06a', roof: C.plum, pat: 'dots' }); L.check(-5.4, 8, -185); L.chimney(5.6, 8, -193, 2.4); nook([5.6, 10.4, -193], [-6, 8, -194]);
    L.hook(0, 18, -204);
    // 从站台追到西边屋顶，沿玩具兵和亮扣子指的方向走
    const Q = -232; L.pad(0, 4, Q, 38, 40, { pat: 'quilt_toy', r: 1.6, h: 17 }); L.check(-6, 4, -217);
    L.zone(0, 6, -215, 12, 6, 4, g => {
      b.put(-3, 4, -221, 0.2); if (R.station) return; R.station = true;
      g.cine({ from: [3, 15, -212], look: [-16, 12, -240], time: 3.1, say: ['小兵在朝我们挥手。走左边！'] });
    });
    L.mem(() => R.station ? 1 : 0, () => { R.station = true; }); L.line(-3, 4, -220, -12, 4, -235.4, 6);
    L.zone(-28, 14, -239, 7, 4, 6, () => b.go([[-19, 21, -243], [-10, 31, -251], [-3.6, 26, -254]], null, 14));
    R.clock = L.dial(0, 21.6, -249.4, 3, {}); hs(0, 26, -255, 14, 11, { c: '#a8605a', roof: C.gold, pat: 'stripe', lit: 0.8 }); for (const [k, x, z, a, s] of [['train', 6, -226, 0.5, 1.1], ['duck', -8, -230, 0.8, 1], ['soldier', 2.4, -238, 0, 1], ['soldier', -2.4, -238, 0, 1], ['horse', 12, -240, -0.8, 1.1]]) L.toy(k, x, 4, z, a, s); L.bunny(-12, -224, -4, -228, 4, 3); L.bunny(6, -232, 13, -234, 4, 3); nook([16, 4, -215], [-16.4, 4, -249], [16.6, 4, -249]); for (const s of [-1, 1]) L.bulbs([s * 18, 11, -214], [s * 5, 22, -249], 20, 2.4);
    L.btn(-14.6, 7, -238);
    //   西：烟囱一节一节跳上去，再荡过去
    L.block(-14.6, 7, -238, 3, { ch: '跳', c: C.gold }); L.block(-15, 10.2, -242.6, 3.2, { ch: '上', c: C.teal, h: 6.2 }); L.hook(-22, 20, -240); hs(-31, 12, -238, 10, 10, { c: '#88a08a', roof: C.red, pat: 'plaid' }); nook([-33.6, 12, -241.6], [-15, 10.2, -242.6]);
    //   从西边的屋顶，上最高的那一间
    R.c6 = L.cart([-25, 22.6, -244.6], [-9, 36, -254], { c: C.gold, sag: 0.4, poles: 'a' }); L.stem(-8, 38, -254.6, 0.17, '#b98d5a'); L.check(-5, 26, -251.4); nook([5.6, 26, -251.6]);
    // 长长的缆车，一路滑出镇子
    const rest = cp => {
      const pos = [[3, 6, -2.6], [3.4, 5, -49], [-4, 10, -103], [4, 8, -186], [-3, 4, -221], [-3.6, 26, -254], [4, 6, -383]];
      b.put(...pos[[-40, -90, -170, -210, -245, -370].filter(z => cp.z < z).length]);
    };
    R.tram = L.tram([[7, 16, -30], [8, 16.5, -64], [-7, 20, -111], [-8, 20, -150], [8, 18, -193], [9, 19, -220], [-10, 25, -239], [0, 36.6, -263]], {
      to: [0, 17, -372], rest, near: () => L.game.talk(['它看见你了！', '……它怎么更快了！']),
      board: again => {
        if (!again) { L.game.mill(1, 1); R.clock.go(); L.game.talk(['坐稳。', '这趟车，小满每次都坐到终点。']); }
        b.go([[3, 34, -264], [3, 26, -300], [3, 16, -350], [4, 6, -383]], null, 15);
      },
    });
    L.drive(() => {
      const p = L.p; if (!p) return;
      const roof = p.z < -248 && p.z > -268 && p.y > 24, tail = p.hook === R.tram.h;
      L.gaze = roof || tail ? { yaw: roof && !tail ? Math.atan2(p.x, Math.max(7, p.z + 263)) : 0, pitch: -0.055, k: 3.8 } : p.z > -190 && p.hook ? { yaw: 0, pitch: 0.05 } : null;
      if (roof || tail) L.game.c.wide = 0.6;
    });
    for (let i = 0; i < 4; i++) { const z = -284 - i * 22, y = 36.6 - 19.6 * ((-263 - z) / 109) - Math.sin((-263 - z) / 109 * PI) * 3; L.btn(0, y - 7.6, z); L.btn(0, y - 7.4, z - 5); L.deco(0, y - 1, z, k => { const pts = []; for (let j = 0; j <= 16; j++) { const a = j / 16 * PI; pts.push([Math.cos(a) * 6, Math.sin(a) * 6 - 2, 0]); } k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[6, -9, 0], ...pts, [-6, -9, 0]].map(p => new THREE.Vector3(...p))), 50, 0.32, 10), 'stripe', [C.red, C.gold, C.teal, C.plum][i], null, { size: 0.5 }); for (let j = 0; j < 12; j++) { const a = (j + 0.5) / 12 * PI; k.add(geo.sphere(1), 'glow', '#ffcf86', M(Math.cos(a) * 5.6, Math.sin(a) * 5.6 - 2, 0, 0, 0, 0, 0.16)); } }); for (const s of [-1, 1]) L.stem(s * 6, y - 9, z, 0.2, '#b98d5a'); }
    L.line(1.2, 26, -253, 1.2, 26, -259, 3);
    hs(0, 6, -385, 17, 15, { c: '#b58a6a', roof: C.teal, pat: 'stripe' }); L.check(6, 6, -381); nook([-6.6, 6, -379.6]); L.portal(0, 6, -389.4, 0, { c: C.plum }); near(0, 6, -384, 5, g => { b.put(4, 6, -383); g.talk(['闻到没有？棉花糖。', '小满三岁生日那天，那个旋转木马转了整整一个下午。']); });
    far(L, [[-30, 34, -60, 'cloud', 3, '#ffd8d0'], [34, 40, -140, 'cloud', 3, '#ffd8d0'], [-36, 42, -210, 'star', 2, '#e6b451'], [36, 46, -300, 'cloud', 3.4, '#ffd8d0']]); for (const [x, y, z, s, c] of [[-24, 26, -96, 3, C.gold], [24, 28, -164, 3.2, C.teal], [22, 30, -340, 3, C.red]]) L.balloon(x, y, z, s, c);
    L.killY = () => -9;
    dollhouses(L);
  },
};

// ------------------------------------------------------------------ 第三章
// 小满生日那天。底盘转了多少不算，只数小熊站在上面陪着嘀嗒转的那一段
function eleven(L, b, z) {
  const R = L.R, g = L.game, snd = g.snd, Y = 8.7, count = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  R.laps = R.arc = 0;
  const speed = () => {
    if (!R.key.done || R.go) return 0;
    if (R.laps < 3) return 0.7;
    if (R.laps < 7) return 1 - 0.3 * Math.pow(1 - (R.laps - 3 + R.arc / TAU) / 4, 3);
    if (R.laps < 10) return 1.2;
    return 1.2 - 0.9 * ss((R.arc / TAU - 0.72) / 0.28);
  };
  const S = R.car = L.carousel(0, 8, z, 9, 5.6, speed, { n: 6, c: C.red });
  S.guns = [L.lance(0, Y, z, 1.16, false), L.lance(0, Y, z, 3.28, true), L.lance(0, Y, z, 5.36, false)];
  // 两级小台阶，收起钥匙就能走到外圈
  for (const [dz, h, d] of [[10.18, 0.25, 1.08], [9.34, 0.5, 0.62]]) L.place(0, 8 + h, z + dz, { hx: 1.4, hz: d / 2, h, r: 0.09 }, k => {
    k.add(geo.rbox(2.8, h, d, 0.08, 2), 'wood', C.teal, M(0, -h / 2, 0));
    for (const x of [-1.12, 0, 1.12]) k.add(starGeo(1, 0.5, 0.1, 0.06), 'glow', '#ffd476', M(x, 0.01, 0, -PI / 2, 0, 0, 0.2, 0.2, 0.06));
  });
  // 停在半句上，拧紧才从同一个音接着唱。末圈只敲八音盒
  let note = 0, tones, last = -1;
  const hush = () => { if (snd.o) { note = snd.i; snd.song(null); } };
  const sing = () => { snd.song(L.def.music); snd.i = note; snd.layer = 1; };
  const quietLap = () => { S.lights.count = 0; if (g.sayT > 0) g.say('', 0); tones = [0, 2, 4, 7].map(q => snd.deg(q, 1)); hush(); };
  L.zone(0, 11, -130, 12, 8, 4, () => {
    if (R.key.done) return;
    b.put(-2.4, 8, -136.8, 0.3); hush();
    if (!R.seen) g.cine({ from: [-9, 14, -126], look: [0, 10, -143], time: 4.5, say: ['木马停了。曲子也断在半句上。', '再给它上一次发条吧。'] });
    R.seen = true;
  });
  L.mem(() => R.seen ? 1 : 0, () => { R.seen = true; b.put(-2.4, 8, -136.8, 0.3); hush(); });
  let seat = 0, riding = false, air = false, grace = 0, recover = 0;
  let innerTime = 0, duckHint = false;
  const sit = () => { const s = S.seats[seat]; b.look = false; b.put(s.x, s.y, s.z, s.yaw); };
  R.key = L.key(0, 8, -138, quiet => {
    S.lights.count = 44; sing(); sit();
    if (quiet) return;
    g.talk(['听，接上了！', '站到蓝布上，陪我坐一会儿吧。']); g.checkpoint({ x: 0, y: 8, z: -138, yaw: PI });
    g.puff(0, 9.2, -138, 18, { c: ['#ffe193', '#ffeed0'], v: 3, up: 1.6, s: 0.16 });
  }, { n: 3, stow: true });
  const finish = quiet => {
    R.go = true; S.lights.count = 44; b.look = true; R.w6.hs.forEach(h => { L.arm(h, true); h.g.visible = true; });
    if (quiet) { snd.layer = g.wind0 = 1; g.setSky('sky2'); if (g.cp.z < -200) b.put(7.4, 25, -209.6); else b.put(3.4, 8, -169.6); return; }
    sing(); g.mill(2, 1); L.emit('bell3'); g.checkpoint({ x: 0, y: 8, z: -169.6, yaw: PI });
    // 先在原来的机位看灯亮，再切到棚外的飞椅，镜头不穿过中柱
    const p = L.p, a = S.seats[seat].yaw - PI / 2;
    const fly = () => b.go([[Math.sin(a) * 11, 11.4, z + Math.cos(a) * 11], [11, 18, z - 3], [3.4, 8, -169.6]], null, 10);
    g.cine([{ from: g.cam.position.toArray(), look: [p.x, Y + 1, p.z], time: 1.8 },
      { from: [7, 13, -164], look: [-2, 16, -184], time: 3.7, cut: true, fn: fly, say: ['十一。……这回，有人陪我坐完了。'] }], true);
  };
  L.mem(() => R.laps, n => { R.laps = n; if (n === 10) quietLap(); if (n === 11) finish(true); });
  L.ents.push({ reset: () => {
    riding = air = false; innerTime = grace = recover = 0;
    for (const q of S.guns) q.extend(false, 1);
    if (R.go) { if (g.cp.z < -200) b.put(7.4, 25, -209.6); else b.put(3.4, 8, -169.6); }
    else if (R.key.done) sit();
    else if (R.seen) b.put(-2.4, 8, -136.8, 0.3);
  } });
  const d = {};
  L.drive((t, dt) => {
    const p = L.p; if (!p || !R.key.done || g.dead) return;
    const on = p.ground === S.base, a = Math.atan2(p.x, p.z - z), r = Math.hypot(p.x, p.z - z);
    // 红台阶也跟着转，但只有外圈的蓝布计圈。每次连续停留只提醒一次。
    if (!R.go && !g.vis && p.ground === S.inner) {
      if (innerTime < 4 && (innerTime += dt) >= 4 - 1e-6) {
        innerTime = 4; g.talk('站到蓝布上来，外圈才算');
      }
    } else innerTime = 0;
    // 在第三圈后半段先教蹲，避开报数。触屏由 keyText 把 C 换成实际的蹲下图标。
    if (!duckHint && on && !g.vis && R.laps < 10 && (R.laps > 2 || R.laps === 2 && R.arc >= TAU * 0.56)) {
      duckHint = true; g.say('蓝旗来了，按住 <b>C</b> 蹲下', 4.8);
    }
    // 摔下台后回头看台沿。坐完以后抬头看飞椅，读档也能看见第一只环
    recover = Math.max(0, recover - dt);
    if (g.state === 'play' && !g.vis && p.ground === R.floor && p.speed < 0.5 && performance.now() - g.input.look > 1400) {
      const exit = R.go && p.z < z - 14 && Math.abs(p.x) < 8;
      if (recover > 0 || exit) {
        const cam = g.c, turn = (exit ? Math.atan2(p.x + 2, p.z + 184.6) : a) - cam.yaw;
        cam.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * dt * 4; cam.pitch += ((exit ? -0.09 : 0.34) - cam.pitch) * dt * 4;
        if (exit || g.cam.aspect < 1) cam.wide = 0.6;
      }
    }
    if (on && !riding) {
      seat = (Math.round((a - S.a) * 6 / TAU) % 6 + 6) % 6; riding = true; grace = 0.55; recover = 0;
    }
    if (p.ground) air = on;
    else if (air && !p.hook && !p.ledge && !p.dive && p.y > Y) {
      // 起跳时继承的是转盘的圆弧，原地跳完还能回到脚下的星星
      S.base.delta(p.x, p.z, d); p.vx += d.x / dt - p.cx; p.vz += d.z / dt - p.cz; p.cx = d.x / dt; p.cz = d.z / dt;
    } else air = false;
    if (!on && !air) riding = false;
    if (!R.go) sit();
    if (on && !R.go && !g.vis) {
      R.arc += S.v * dt;
      if (R.arc >= TAU) {
        R.arc -= TAU; R.laps++;
        if (R.laps === 11) { R.arc = 0; finish(false); }
        else {
          if (R.laps === 10) { quietLap(); g.talk(['十。', '小满那天坐了十一圈。我数的。', '后来就不来了。……说自己长大了。']); }
          else g.talk(count[R.laps] + '。');
          g.keep();
        }
      }
    }
    if (R.laps === 10) {
      const k = Math.floor(11 * R.arc / TAU); S.lights.count = 0;
      if (k !== last) { last = k; if (snd.ctx?.state === 'running') snd.box(tones[[0, 1, 2, 3, 2, 1, 2, 1, 0, 1, 0][k]], snd.ctx.currentTime, 0.18); }
    }
    S.bob = clamp(S.bob + (R.laps >= 7 && R.laps < 10 ? dt : -dt) * 1.8);
    // 刚上台时有半秒站稳，枪也不会在脚下突然伸出来
    grace -= dt;
    for (let i = 0; i < S.guns.length; i++) {
      const q = S.guns[i], c = q.bar, ahead = Math.atan2(Math.sin(q.a - a), Math.cos(q.a - a));
      const passed = ahead < -0.105 && ahead > -1.4;
      q.extend(riding && R.laps >= (i === 2 ? 7 : 3) && R.laps < 10 && !passed && (q.k > 0 || grace <= 0 && Math.abs(ahead) > 1.1), dt);
      if (!c.on || !riding || r < 6.8 || r > 9.35 || Math.abs(c.lx(p.x, p.z)) > 0.6 || Math.abs(c.lz(p.x, p.z)) > c.hz + 0.36) continue;
      if (p.y >= c.y || p.y + (p.crouch ? 1.1 : 1.45) <= c.y - c.h) continue;
      // 只把人顺着半径推到广场上，保留已经陪它坐过的每一小段
      // 把推力当作离台惯性，靠内沿站着也能越过台边，不会落回转盘被带走
      p.leave(); p.cx = p.vx = Math.sin(a) * 7.5 - Math.cos(a) * 2; p.cz = p.vz = Math.cos(a) * 7.5 + Math.sin(a) * 2;
      p.vy = 4.6; p.gx = p.gz = 0; recover = 2.6; p.lock = 0.48; p.grabCd = 0.6; p.dive = p.rising = riding = air = false;
      L.emit('knock'); g.puff(p.x, p.y + 0.55, p.z, 10, { v: 3, up: 1, s: 0.12 }); g.talk(q.high ? '高的那根，低下头就好。' : '矮的那根，跳起来！');
      break;
    }
    // 在红台上停下时从外侧看，让小熊和嘀嗒说的蓝布一直同框。
    const inner = innerTime > 0.85 && p.speed < 0.4;
    if ((!riding && !inner) || R.go || g.vis || g.state !== 'play') return;
    // 顺着外圈看向前面的玩具兵，手动转镜头优先
    if (on && p.speed < 0.4) p.yaw += Math.atan2(Math.sin(a + PI / 2 - p.yaw), Math.cos(a + PI / 2 - p.yaw)) * dt * 5;
    if (performance.now() - g.input.look < 1600) return;
    const cam = g.c, turn = a + (inner ? S.v / 6 : -0.93) - cam.yaw;
    cam.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * dt * 6; cam.pitch += (0.4 - cam.pitch) * dt * 4;
    if (g.cam.aspect < 1) cam.wide = 0.4;
  });
}

const C3 = {
  name: '陪它坐完十一圈', chSub: '小满三岁那年，木马转了一下午', rev: 1, seed: 59, sky: FAIR, sky2: { ...FAIR, top: '#3a2f80', low: '#ffb080', dir: ['#ffc090', 4.8], hemi: ['#d8b0e8', '#7a4a68', 0.85], rays: 0.8 }, calm: 0.4,
  hints: [[4, 0, -4, 6, 'winder', '踩上去']],
  build(L) {
    const { nook, near, door, post } = parts(L), R = L.R = {}; L.spawn = { x: 0, y: 0, z: 1.4, yaw: PI, pitch: 0.16, back: 0 }; L.skipRand(5666);
    L.pad(0, 0, 0, 18, 17, { pat: 'quilt_toy' }); door(0, 0, 7); L.tent(-6.4, 3.4, 3.2, 2.7, 2.4, C.red, { wall: 3.4 }); L.toy('duck', 6.6, 0, 3.6, -0.7); nook([-6.8, 0, -5.8], [7.4, 0, 6]); L.bulbs([-8.4, 5, -7.6], [8.4, 5, -7.6], 14, 1.1); for (const s of [-1, 1]) L.post(s * 8.4, 0, -7.6, 5.1);
    // 飞椅：踩发条，它才转
    const b = L.mouse(-3, 0, -3.4, 0.3); near(0, 0, -1, 4.4, g => g.talk(['游乐场也停了。不过，这儿的机器认发条。', '踩上去，它就转一会儿。跟我一样。'])); R.w1 = L.winder(4.4, 0, -4.4, 13); L.drive(() => { if (R.w1.k) L.game?.learn('winder'); }); L.wire([[4.4, 0, -5.8], [3, 0, -7.6], [1.4, 0, -8.2]], C.gold); R.y1 = L.whirl(0, 10, -22.6, 7.4, 3, () => R.w1.k ? 0.95 : 0, { c: C.red }); L.windBtn(0, -22.6, 7.6, 6.4, 7.4, 3);
    L.pad(8, 0, -40, 14, 12, { pat: 'plank', c: '#a87858' }); L.check(3.6, 0, -36.6); L.bunny(5, -43, 12, -38, 0); nook([13.6, 0, -36]); L.zone(8, 2, -39, 7, 5, 6, () => b.go([[4, 9, -14], [8, 10, -24], [5.4, 0, -40.6]], null, 11));
    // 摩天轮：踩发条，坐上去
    R.w2 = L.winder(12, 0, -42.6, 15); L.wire([[11, 0, -43.4], [9, 0, -44.4], [8, 0, -45.4]], C.teal); R.wheel = L.wheel(8, 8, -56.6, 7.4, 6, () => R.w2.k ? -0.5 : 0, { plane: 1, off: 0.4 }); post(-2, 15, -57, 2, C.gold); L.star(-2, 15, -57, 1); L.pad(8, 10.4, -74, 13, 12, { pat: 'quilt_toy' }); L.check(12.6, 10.4, -70.4); L.tent(11.6, 13.4, -77.4, 2.3, 2.2, C.plum, { wall: 3 }); nook([3, 10.4, -78.4]);
    near(8, 0, -40, 4, g => g.talk(['小满最喜欢坐这个。到了最高那一下，就喊「看得见家」。'])); L.zone(8, 12, -73, 6, 4, 5, g => { b.put(5, 10.4, -76, 0.5); g.talk(['后面两台，我来拧！你只管飞。', '这一台往右转，那一台往左转。趁它们凑近的时候换手。']); });
    // 两台对着转的飞椅，空中换手
    R.w3 = L.whirl(3, 21, -91.6, 7.6, 3, 0.8, { c: C.gold }); R.w4 = L.whirl(-4, 22, -110.6, 7.6, 3, -0.8, { c: C.teal, off: 1 }); L.windBtn(3, -91.6, 7.6, 15, 16.4, 3); L.windBtn(-4, -110.6, 7.6, 16, 17.4, 3);
    // 游乐场正中间：停住的旋转木马
    const Q = -150; R.floor = L.pad(0, 8, Q, 46, 46, { pat: 'plank', c: '#a07058', r: 1.6 }); L.pad(-3, 8, -123, 13, 8, { pat: 'plank', c: '#b08068', r: 1.2 }); L.check(-6, 8, -130.4); L.deco(0, 8, Q, k => { k.add(L.disc(13, 0.05, 0.02), 'quilt_toy', '#ffffff', M(0, 0.03, 0)); k.add(geo.torus(1, 0.011, 90, 8), 'thread', '#efe2c6', M(0, 0.06, 0, PI / 2, 0, 0, 12.6), { size: 0.4 }); });
    for (const [x, z, r, c] of [[-18, -132.6, 2.8, C.teal], [18.4, -132, 2.8, C.gold], [-19, -168, 3, C.plum]]) L.tent(x, 11.4, z, r, 2.6, c, { wall: 3.4 }); for (const [x, z] of [[-21.6, -128.6], [21.6, -128.6], [-21.6, -171.6], [21.6, -171.6]]) { L.post(x, 8, z, 8); L.bulbs([x, 16, z], [Math.sign(x) * 6, 17, Q + Math.sign(z + 150) * 5], 16, 2.2); } L.toy('train', -13, 8, -136, 0.9, 1.1); L.toy('soldier', 5, 8, -134.6, 0.2); L.toy('soldier', 7.4, 8, -135.2, 0.1); L.bunny(-19, -146, -17, -160, 8); L.bunny(17, -160, 19, -152, 8); nook([-21, 8, -150], [20.6, 8, -169], [0, 8, -134.4]);
    eleven(L, b, Q);
    // 飞天椅：有人挂着就越转越高
    { let lift = 0; R.w6 = L.whirl(-2, 19, -184.6, 8.6, 4, () => R.go ? 0.9 : 0, { c: C.plum, H: 2.6, bob: () => lift }); L.drive((t, dt) => { const on = R.w6.hs.includes(L.p?.hook); lift = clamp(lift + (on ? 2.5 : -5) * dt, 0, 17); R.lift = lift; }); R.w6.hs.forEach(h => { L.arm(h, false); h.g.visible = false; }); L.stem(-2, 40, -184.6, 0.34, '#b98d5a'); L.windBtn(-2, -184.6, 8.6, 16, 27, 6); }
    L.pad(4, 25, -210, 15, 14, { pat: 'quilt_toy' }); L.check(9, 25, -206); L.tree(-1.6, 25, -214, 1.1); nook([10, 25, -215]); L.portal(4, 25, -214.6, 0, { c: C.teal }); near(4, 25, -208, 5, g => { b.put(7.4, 25, -209.6); g.talk(['……不说了。', '前面就是钟楼的外墙。墙上的板子一伸一缩的，得踩着拍子走。']); });
    far(L, [[-30, 34, -50, 'cloud', 3, '#e8c0d8'], [32, 38, -96, 'star', 2, '#e6b451'], [-38, 44, -130, 'cloud', 3.4, '#e8c0d8']]); for (const [x, y, z, s, c] of [[-22, 22, -30, 3, C.gold], [24, 24, -66, 3.2, C.red], [-26, 30, -92, 3, C.teal], [30, 40, -196, 3.4, C.blue]]) L.balloon(x, y, z, s, c);
    L.killY = z => z < -200 ? 12 : z < -84 ? -4 : -13;
    bigTop(L);
  },
};

// ------------------------------------------------------------------ 第四章
const C4 = {
  name: '踩着拍子', chSub: '嘀的时候红，嗒的时候绿', seed: 67, sky: AMBER, sky2: AMBER, calm: 0.8,
  hints: [],
  build(L) {
    const { nook, near, door } = parts(L), R = L.R = {}, wall = (x, y, z, w, d, h, o) => L.wall(x, y, z, w, d, h, { pat: 'quilt_toy', beam: 1, ...o }); L.spawn = { x: 0, y: -1.6, z: 47, yaw: PI, pitch: 0.16, back: 0 }; L.skipRand(6054); L.ticking(0, 12, -50, 150); L.exit = { x: 0, y: 12, z: -135.5 };
    // 先练一练：抽板，环，抽板
    L.tower(0, -1.6, 46, 14, 13, { c: C.teal }); door(0, -1.6, 51.4); L.toy('soldier', -5, -1.6, 48, 0.4); L.block(5, 0.2, 48.6, 1.8, { ch: '拍' }); nook([5, 0.2, 48.6], [-5.6, -1.6, 41.2]); wall(9, 12, 24, 6, 30, 46); for (const [z, y, r, cc] of [[33, 6, 2.8, '#c89a52'], [27.4, 8.4, 3.2, '#a86a4a'], [20.4, 6.4, 3.4, '#c89a52'], [14, 8, 2.6, '#b58a4e']]) L.cog(5.9, y, z, r, 'x', () => 0, cc);
    R.p = [L.tock(3.1, -1.2, 34.4, 5, 3.8, 0, 1, 0), L.tock(3.1, -0.8, 28.6, 5, 3.8, 1, 1, 0), L.tock(3.1, -0.4, 10.4, 5, 3.8, 0, 1, 0)]; L.hook(1.6, 9.4, 19.6, 24); L.btn(3.1, -0.8, 28.6); L.line(1.6, 3.4, 22, 1.6, 3.4, 16, 2);
    L.tower(0, 0, 0, 14, 13, { c: C.plum }); L.check(-4.8, 0, 3.4); L.block(5, 2, 3.4, 2, { ch: '线' }); nook([-5.6, 0, -4.8]); const b = L.mouse(3, -1.6, 43.4, 0); L.zone(0, 1, 2, 6, 4, 4, g => { b.go([[2, 4, 36], [-1, 6, 20], [3, 0, -2.6]], null, 14); g.talk('学得挺快。前面全是这个，一口气跳过去！'); }); near(0, -1.6, 44.4, 4.4, g => g.talk(['大钟停了，秒针还在原地抽。你听：嘀，嗒。', '嘀的时候，红板子伸出来。嗒的时候，绿板子伸出来。', '跟着我数。嘀——跳！嗒——跳！']));
    // 墙上的抽板：一嘀一嗒
    const cogs = (x, zs) => { for (const [z, y, r, c] of zs) L.cog(x, y, z, r, 'x', () => 0, c); }; wall(-9, 14, -24.6, 6, 38, 48); cogs(-5.9, [[-12, 8, 2.6, '#c89a52'], [-17.4, 10.6, 3.2, '#a86a4a'], [-24, 8.4, 3.6, '#c89a52'], [-31, 10.4, 2.8, '#b58a4e'], [-36.6, 8, 3, '#a86a4a']]); R.t = []; for (let i = 0; i < 6; i++) R.t.push(L.tock(-3.1, 0.4 + i * 0.5, -10.6 - i * 5.2, 5, 3.6, i % 2, -1, 0)); L.btn(-3.1, 1.4, -21); L.btn(-3.1, 2.9, -36.6);
    L.tower(-1, 3.4, -46.4, 11, 9, { c: C.gold }); L.check(-5, 3.4, -43.4); nook([3.4, 3.4, -49.6]); L.zone(0, 5, -45, 6, 5, 4, g => { b.go([[2, 5, -10], [2.4, 6, -30], [2.4, 3.4, -45]], null, 13); g.talk('跟上了！你的耳朵不错，就是绒毛多了点。'); });
    // 横着躺的大钟面：指针一格一格地跳
    { const per = TAU / 12, st = t => (Math.floor(t / 1.5) + ss((t % 1.5) / 0.24)) * per; L.stepGear(0, 4.4, -65.4, 2.8, per, { c: C.gold }); L.btn(0, 4.4, -65.4); R.arms = [0, 1, 2, 3].map(i => L.place(0, 4.5, -65.4, { hx: 1.5, hz: 4.2, r: 0.5, h: 0.5, noGrab: false }, k => { k.add(geo.rbox(3, 0.5, 8.4, 0.2, 3), 'wood', [C.red, C.teal, C.plum, C.blue][i], M(0, -0.25, 0), { ao: 0.2 }); k.add(starGeo(1, 0.5, 0.1, 0.05), 'plain', '#fff1d4', M(0, 0, 3.2, -PI / 2, 0, 0, 0.7, 0.7, 0.15)); }, { move: t => { const a = st(t) + i * PI / 2; return [Math.sin(a) * 5.8, 0, Math.cos(a) * 5.8, a]; } })); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; L.btnRing ??= 0; L.deco(Math.sin(a) * 11.9, 3.2, -65.4 + Math.cos(a) * 11.9, k => k.add(L.btnGeo(), 'button', i % 3 ? C.red : C.teal, M(0, 0, 0, 0, 0, 0, i % 3 ? 0.6 : 1))); L.stem(Math.sin(a) * 11.9, 3.1, -65.4 + Math.cos(a) * 11.9, 0.12); } }
    L.tower(0, 5, -84, 12, 11, { c: C.red }); L.check(-4.2, 5, -80.6); L.bunny(-3, -87, 4, -84, 5); L.block(4.4, 6.8, -87.4, 1.8, { ch: '跳' }); nook([4.4, 6.8, -87.4]); near(0, 5, -83, 4.6, g => { b.put(3, 5, -81, 0.3); g.talk(['我守了一辈子夜，数了一辈子拍子，从来没漏过。', '……就漏过一次。']); });
    // 三只大齿轮，也是一格一格走
    L.stepGear(0, 6, -95.6, 4.5, TAU / 16, { c: C.gold }); L.stepGear(6.6, 7.6, -102.6, 4.1, -TAU / 14, { c: C.red }); L.stepGear(0, 9.4, -109.4, 4.3, TAU / 16, { c: C.teal }); L.ring(0, 6, -95.6, 3.1, 2); L.ring(6.6, 7.6, -102.6, 2.8, 2); L.btn(0, 9.4, -109.4);
    // 钟楼脚下 → 外墙上的抽板 → 屋顶
    L.wall(0, 11, -120.6, 30, 12, 45, { pat: 'plank', c: '#8f5f4a', beam: 1 }); L.check(5.4, 11, -117); L.toy('soldier', -11, 11, -118, 0.3, 1.1); L.toy('soldier', 11, 11, -118, -0.3, 1.1); L.block(-12.6, 13, -123.6, 2, { ch: '星' }); nook([-12.6, 13, -123.6], [13, 11, -124.6]); L.zone(0, 13, -117, 13, 5, 4, g => { b.put(2.4, 11, -119.4, 0.2); g.cine([{ from: [-10, 13, -104], look: [0, 36, -140], time: 3.8, say: ['到了。这就是大钟。', '三点零七分。……它就停在我值班的那一下。'] }]); });
    wall(0, 28.4, -126, 23, 1.6, 20); wall(-10.8, 28.4, -150, 1.6, 48, 38); wall(10.8, 28.4, -150, 1.6, 48, 38); R.f = []; const B = (x, y, i) => R.f.push(L.tock(x, y, -123.1, 4.2, 3.9, i, 0, -1)); B(6.4, 13.4, 0); B(1.6, 15.5, 1); B(-3.2, 17.6, 0); B(-8, 19.7, 1);
    L.pad(-16, 21.4, -121.6, 7, 7.6, { pat: 'plaid', c: C.teal, r: 0.8 }); L.check(-18, 21.4, -123.4); nook([-18.4, 21.4, -119]); L.hook(-7.4, 32, -120.4, 24); L.hook(4.6, 33, -120.4, 24); L.pad(16, 23, -121.6, 7, 7.6, { pat: 'dots', c: C.gold, r: 0.8 }); nook([18.4, 23, -119]); B(8.4, 25.2, 0); B(3.4, 27.2, 1);
    const roof = (x, z, w, d) => L.wall(x, 30, z, w, d, 1.6, { c: '#a06a50', pat: 'plank', r: 0.15, cam: true, ao: 0 }); roof(0, -128.6, 24, 6.8); roof(-7.7, -135.5, 8, 7); roof(7.7, -135.5, 8, 7); roof(0, -144, 24, 10); L.check(-5, 30, -128); nook([10, 30, -126.6], [-10, 30, -137.6]);
    // 星光就挂在那儿，等着人扑过去
    L.book(0, 30, -135.5, 7.2, 6.8, 0.8, { c: C.gold, crumble: 0.85, onFall: () => { L.fell = true; L.game?.talk('那块板子——！'); } }); const bait = new THREE.Group(); bait.add(halo('#ffcf5a', 6, 0.8), (() => { const s = new THREE.Mesh(starGeo(1, 0.5, 0.28, 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 0.9) })); s.scale.setScalar(0.7); return s; })()); bait.position.set(0, 32, -136.8); L.root.add(bait); L.ents.push({ tick: dt => { bait.children[1].rotation.y += dt * 1.5; bait.visible = !L.fell; }, reset: () => { L.fell = false; } });
    L.zone(0, 32, -128, 12, 4, 3.4, g => { b.put(4.6, 30, -129, 0); g.talk(['星光！就在那儿！', '……等等。那块板子，我怎么没见过？']); }); L.zone(0, 14, -135.5, 9, 6, 9, g => g.nextChapter());
    wall(0, 52, -140.4, 24, 2.2, 22); L.dial(0, 41, -139.1, 8.6); L.wall(0, 54, -140.4, 27, 3.4, 2, { pat: 'wood', c: '#8a4a34', cam: false }); L.deco(0, 54, -141, k => { const p = new THREE.CylinderGeometry(0.02, 1, 1, 4, 1).rotateY(PI / 4); k.add(p, 'shingle', C.red, M(0, 5, 0, 0, 0, 0, 18, 10, 6)); });
    far(L, [[-30, 34, -40, 'cloud', 3, '#ffd8b8'], [32, 40, -80, 'cloud', 3, '#ffd8b8'], [-36, 50, -130, 'star', 2.2, '#e6b451'], [36, 56, -150, 'cloud', 3, '#ffd8b8']]); for (const [x, y, z, s, c] of [[24, 20, -28, 3, C.teal], [-28, 30, -92, 3.2, C.gold]]) L.balloon(x, y, z, s, c);
    L.ring(0, 11, -120, 3.6, 6); L.ring(0, 30, -128, 1.6, 4); L.killY = () => { const y = L.game?.cp?.y ?? 0; return y > 8 ? y - 13 : -13; };
    gearTower(L);
  },
};

// ------------------------------------------------------------------ 第五章
const DARK = { ...AMBER, fog: '#211b3e', near: 6, far: 46, dir: ['#ab9bd9', 0.36], hemi: ['#9480b7', '#4a3450', 0.5], env: 0.45, expo: 1.75, rays: 0 }, GLOW = { ...AMBER, near: 58, far: 440, hemi: ['#ffdcae', '#a8683c', 1.3], env: 1.8, expo: 2.1, rays: 0.1 };
const C5 = {
  name: '用钟声照路', chSub: '当——听，路亮起来了', rev: 1, checkR: 7, seed: 83, sky: DARK, sky2: NIGHT, skyKeep: true, calm: 0, music: { root: 50, bpm: 88, mode: 1 },
  hints: [[6, 0, -8, 6, 'rope', '跳起来按 <b>E</b>，挂住']],
  build(L) {
    const { nook, near } = parts(L), R = L.R = {}, sound = L.chimes(), side = { pat: 'plank', c: '#7f5240' }; L.spawn = { x: 0, y: 11, z: 5, yaw: PI, pitch: 0.3, back: 0 }; L.skipRand(3714); L.ticking(0, 10, -20, 60);
    const wall = (x, y, z, w, d, h, o) => L.wall(x, y, z, w, d, h, { pat: 'quilt_toy', beam: 1, ...o }); L.wall(0, 0, -22, 36, 74, 3, { pat: 'plank', c: '#8f6a50', ao: 0, r: 0.1 }); wall(-18, 32, -22, 1.6, 74, 32, side); wall(18, 32, -22, 1.6, 74, 32, side); wall(0, 32, 14.4, 37, 1.6, 32); wall(0, 32, -58.4, 37, 1.6, 32);
    const roof = (x, z, w, d) => L.wall(x, 33.4, z, w, d, 1.6, { c: '#a06a50', pat: 'plank', r: 0.15, ao: 0 }); roof(0, -12.4, 37.6, 55); roof(-11.4, -44, 15, 8.4); roof(11.4, -44, 15, 8.4); roof(0, -54, 37.6, 11.6); L.zone(0, 16, -22, 18, 16.6, 37, null); R.cave = L.zones.at(-1); R.cave.cave = true;
    for (const [s, y, z, r, c, v] of [[-1, 9, -4, 3.6, C.gold, 0.4], [-1, 14, -10.6, 4.4, C.red, -0.32], [1, 7, -4, 4.2, C.teal, 0.35], [1, 13, -11, 3.8, C.gold, -0.4], [-1, 6, -48, 3.6, C.plum, 0.42], [1, 24, -52, 4, C.rust, -0.36], [-1, 25, -52, 4.6, C.gold, 0.3], [1, 26, 4, 4.4, C.blue, 0.25]]) { sound.gear(s * 17, y, z, r); L.cog(s * 17, y, z, r, 'x', () => R.litAll ? v * 1.4 : 0, c); }
    for (const [x, z, s, c] of [[-9, 7, 1.3, '#ffcf5a'], [8, 3, 1.4, '#ff9ec4'], [-12, -6, 1.2, '#5fd8d0'], [11, -12, 1.3, '#ffcf5a'], [-8, -14, 1.1, '#ff9ec4'], [13, -24, 1.4, '#5fd8d0'], [-13.6, -33, 1.2, '#ffcf5a'], [5, -30, 1.0, '#ff9ec4'], [-7, -53, 1.4, '#5fd8d0'], [10, -52, 1.3, '#ffcf5a']]) { L.mushroom(x, 0, z, s, c); sound.cap(x, z, s, L.root.children.at(-1)); }
    L.block(-13, 1.8, 4, 1.8, { ch: '梦', c: C.blue }); L.block(13.4, 2.4, -7, 2.4, { ch: '光', c: C.plum }); L.toy('horse', -12, 0, -12.6, 0.8, 1); L.toy('duck', 12, 0, 8.4, -2.4, 1); nook([13.4, 2.4, -7], [-15.6, 0, 11], [15.6, 0, 11.6], [-15.8, 0, -15]); L.check(4, 0, 2);
    // 看不见它，但听得见它数拍子
    const b = L.mouse(-13, 15, -36, 0.8);
    L.zone(0, 2, 4, 7, 4, 5, g => g.talk(['喂——！你还好吗——！', '这边！听我的，嘀，嗒。', g.input.touch && g.cam.aspect < 1 ? '拉钟绳，钟声会照路。' : '拉一下钟绳，声音走到哪儿，哪儿就亮。']));
    const pulse = rope => { const h = rope.h; L.echo(h.x, h.y - 5.6, h.z); };
    // 第一根绳靠右墙。拉开闸门时把视线领回左前方的门洞。
    L.drive(() => {
      const p = L.p;
      L.gaze = R.p1.left > 0 && p.z > -16 && p.z < -4 && p.y < 9
        ? { yaw: Math.atan2(p.x, Math.max(1, p.z + 17)), pitch: 0.26, k: 4 } : null;
    });
    // 第一根钟绳：拉下来，闸门就升上去一会儿
    wall(-10.6, 15, -17, 13.6, 1.6, 15, { beam: 0 }); wall(10.6, 15, -17, 13.6, 1.6, 15, { beam: 0 }); wall(0, 15, -17, 8, 1.6, 7.6, { beam: 0 }); R.p1 = L.pull(6.4, 10.6, -9, 4.4, () => { L.game?.learn('rope'); pulse(R.p1); }, { dur: 10, bell: [6.4, 17.4, -14.4, 1], top: 22, c: C.red }); R.g1 = L.tug(0, 7.6, -17, { hx: 4, hz: 0.5, h: 7.6, r: 0.1, noGrab: true }, k => { for (let i = 0; i < 7; i++) k.add(geo.cyl(8), 'wood', [C.gold, C.red, C.teal][i % 3], M(-3.4 + i * 1.13, -3.8, 0, 0, 0, 0, 0.36, 7.4, 0.36)); for (const y of [-1.2, -6]) k.add(geo.rbox(8, 0.5, 0.9, 0.12, 2), 'metal', '#c89a52', M(0, y, 0)); }, [0, 6.8, 0], () => R.p1.k, { sp: 1.1, back: 0.5, cam: true }); L.wire([[6.4, 0, -9], [4, 0, -13], [2, 0, -16]], C.red);
    L.ring(0, 0, 0, 4.4, 6); L.ring(0, 0, -44, 5.4, 8); L.line(-13, 15, -34, -13, 15, -41, 3); L.line(13, 18, -33, 13, 18, -41, 3); L.check(-5.5, 0, -22.6); near(0, 0, -22, 5, g => g.talk(['对，就是这样！再往前，左边有块板子能上来。', '那根绳子一拉，它就下来接你。'])); L.bunny(-4, -46, 4, -48, 0, 3); L.bunny(9, -36, 14, -44, 0, 3);
    // 第二根：板子下来接人，过一会儿自己回去
    R.p2 = L.pull(-3, 10.8, -27, 4.6, () => pulse(R.p2), { dur: 5.4, bell: [-3, 18, -22, 1], top: 22, c: C.teal }); R.lift = L.tug(-12.6, 15, -26.4, { hx: 2.6, hz: 2.6, h: 0.6, r: 0.2 }, k => { k.add(geo.rbox(5.2, 0.6, 5.2, 0.14, 2), 'wood', C.teal, M(0, -0.3, 0), { ao: 0.2 }); k.add(geo.rbox(4.6, 0.06, 4.6, 0.02, 1), 'felt', '#cfe3dc', M(0, 0, 0)); for (const [a, e] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.add(geo.cyl(6), 'thread', '#d9c7a0', M(a * 2.4, 14, e * 2.4, 0, 0, 0, 0.04, 28, 0.04)); }, [0, -14.6, 0], () => R.p2.k || R.p2.h === L.p?.hook, { sp: 0.7, back: 0.34 }); L.btn(-12.6, 15, -26.4);
    L.ledge(-13, 15, -37, 8.6, 14, -1, C.red, 'plaid'); L.check(-15.4, 15, -32.6); nook([-16, 15, -42.6]);
    L.zone(-13, 17, -36, 4.6, 4, 7, g => { if (!R.litAll) g.talk(['找到你了！……棉花没漏吧？', '亮光会走远。记住对面的边。']); });
    // 最后一口大钟才把灯留住，中途每一根绳子都能再拉
    const light = quiet => {
      if (R.litAll) return; R.litAll = true; L.caveK = 0;
      const g = L.game; g.setSky(GLOW, quiet ? 0 : 2); g.snd.layer = 1;
      if (quiet) { R.lid.snap(1); b.put(4.6, 0, -39); return; }
      g.keep(); g.cine({ from: [11, 12, -30], look: [0, 1, -44], time: 4.8, say: ['这一次，光没走！', '鼓盖开了，踩上去就能出去！'], fn: () => b.go([[0, 23, -33], [0, 12, -39], [4.6, 0, -39]], null, 10) });
    };
    const bell = (i, x, y, z, bz, c) => L.pull(x, y, z, 4, () => {
      pulse(R['b' + (i + 1)]);
      if (i === 2) light(false);
      else if (!R.litAll) {
        if (!i) { b.go([[-4, 24, -36], [6, 24, -36], [10.6, 18, -33]], null, 11); L.game.talk('这边！跟着亮起来的线走。'); }
        else { b.go([[-7, 23, -7], [-12, 19, -7]], null, 10); L.game.talk('往里荡。听见最大的那口了吗？'); }
      }
    }, { note: ['bell3', 'bell2', 'bell1'][i], bell: bz, top: 10, c });
    //   低：从左边的架子跳出去就是
    R.b1 = bell(0, -2.6, 26, -36, [-2.6, 31.6, -39.4, 1.1], C.red); L.ledge(13, 18, -37, 8.6, 14, 1, C.gold, 'stripe'); L.check(15.4, 18, -40.4); nook([16, 18, -31.6]);
    //   中：滑车倒着往回走
    R.c1 = L.cart([10.6, 29, -28.4], [10.6, 28.4, -8], { c: C.teal, poles: false, sag: 0.4 }); L.ledge(8, 18, -3, 14, 8, 1, C.blue, 'dots'); L.check(13, 18, -0.6); nook([14, 18, -5.6]); R.b2 = bell(1, -2.4, 28, -5, [-2.4, 31.8, -1.6, 1.2], C.teal); L.ledge(-12, 19, -4, 10, 9, -1, C.plum, 'plaid'); L.check(-15.4, 19, -7); nook([-16, 19, -0.8]); L.button(-13.4, 25.4, -12.4, 1.8, { c: C.gold }); L.stem(-13.4, 25.2, -12.4); L.star(-13.4, 25.4, -12.4, 2); L.hook(-7.6, 31.6, -10.4, 1.4);
    //   高：沿着横梁一只一只荡过去
    L.hook(-9.4, 30.6, -17.6, 2); L.hook(-3.6, 31, -26.6, 2); R.b3 = bell(2, 3.4, 30, -31.4, [3.4, 31.9, -27.8, 1.65], C.gold);
    // 鼓：盖子开了才能弹
    R.drum = L.drum(0, 1.3, -44, 3.2, 47, { tube: 0.62 }); R.drum.bounce = 0; R.lid = L.tug(0, 1.75, -44, { hx: 3.4, hz: 3.4, r: 3.4, h: 0.4 }, k => { k.add(L.disc(3.4, 0.4, 0.1), 'wood', '#8a5a3e', M(0, -0.2, 0)); k.add(geo.torus(1, 0.05, 40, 8), 'metal', '#d9b25e', M(0, 0.02, 0, PI / 2, 0, 0, 2.6)); }, [6.6, -1.1, 3.2], () => R.litAll, { sp: 0.8 }); L.drive(() => { R.drum.bounce = R.litAll && R.lid.k() > 0.6 ? 47 : 0; });
    sound.finish();
    const reset = () => {
      for (const rope of [R.p1, R.p2, R.b1, R.b2, R.b3]) { rope.k = rope.left = 0; rope.hit = false; }
      R.g1.snap(0); R.lift.snap(0); const cp = L.game.cp;
      if (cp.y > 30) b.put(3.6, 35, -58.6);
      else if (R.litAll) b.put(4.6, 0, -39);
      else if (cp.y >= 19) b.put(-12, 19, -7);
      else if (cp.y >= 18) b.put(10.6, 18, cp.z > -10 ? -5 : -33);
      else b.put(-13, 15, -36);
    };
    L.ents.push({ reset }); L.mem(() => R.litAll ? 2 : 1, n => { if (n === 2) light(true); reset(); });
    // 破顶而出：外头是夜里了
    L.mem(() => R.out ? 1 : 0, () => { R.out = 1; L.game?.setSky('sky2'); }); L.zone(0, 40, -44, 10, 6, 10, g => { if (!R.litAll) return; R.out = 1; g.setSky('sky2', 2); g.slow(0.32, 1.7); g.vista({ air: true, time: 3 }); }); L.cushion(0, 35, -60, 13, 11, { c: '#7f8aa0', h: 1.8, pat: 'knit' }); L.check(-4.6, 35, -56.4); nook([4.6, 35, -64]); L.portal(0, 35, -63.6, 0, { c: C.blue }); near(0, 35, -59, 5, g => { b.go([[2, 38, -46], [3, 40, -52], [3.6, 35, -58.6]], null, 10); g.talk(['……呼。月亮。', '有件事，我得跟你说。……到了上头再说。']); });
    far(L, [[-30, 50, -90, 'star', 2, '#e6b451'], [30, 54, -100, 'cloud', 3, '#c8cdf5'], [-26, 58, -120, 'cloud', 2.6, '#c8cdf5']]); L.killY = () => -12;
    clockChamber(L);
  },
};

// ------------------------------------------------------------------ 第六章
// 六点到十二点。每秒走一格，只在八点等嘀嗒自己松手
function lastMinute(L, b) {
  const R = L.R, g = L.game, Y = 26, Z = -176, H = Y + 0.32, step = TAU / 60, tip = 19.8;
  const at = (a, r = 22) => [Math.sin(a) * r, Z - Math.cos(a) * r], eight = PI + 10 * step;
  R.ang = PI; R.elapsed = R.m = R.shake = R.end = R.wait = 0;
  // 钟面。红针和六点平台搭上一个边，朝着针走就能上去
  L.gear(0, Y + 0.2, Z, 4.4, 0, { c: C.gold, move: () => [0, 0, 0, (R.ang - PI) / 2] }); L.stem(0, Y - 0.8, Z, 1, '#b98d5a');
  for (let h = 1; h <= 12; h++) {
    const [x, z] = at(h * PI / 6);
    if (h === 6) { R.six = L.pad(x, Y, z + 1, 11, 8.6, { pat: 'quilt_toy', h: 60 }); R.lamp = L.check(-4.6, Y, z + 2.4); }
    else if ([1, 5, 11].includes(h)) L.deco(x, Y - 1.2, z, k => k.add(L.btnGeo(), 'button', C.gold, M(0, 0, 0, 0, h, 0, 1.1)));
    else { const c = L.button(x, Y, z, h % 4 === 0 ? 3 : 2.3, { c: h % 4 === 0 ? C.teal : C.red }); L.stem(x, Y - 0.3, z, 0.24); if (h === 8) R.eight = c; if (h === 12) R.twelve = c; }
  }
  L.deco(0, Y - 1.4, Z, k => {
    for (const r of [18.6, 25.4]) k.add(geo.torus(1, 0.009, 120, 8), 'metal', '#d9b25e', M(0, 0, 0, PI / 2, 0, 0, r));
    for (let i = 0; i < 60; i++) { const a = i * step, big = i % 5 === 0; k.add(geo.rbox(big ? 0.42 : 0.22, 0.18, big ? 2.4 : 1.1, 0.08, 1), 'metal', big ? '#ffbd54' : '#ffeba7', M(Math.sin(a) * 24.6, 0, -Math.cos(a) * 24.6, 0, -a, 0)); }
  });
  // 每走一秒，沿钟圈多亮一针。合成一次绘制，不添灯
  const lights = (shape, n, color) => {
    const k = new L.KitClass(); k.add(shape, 'glow', color);
    const m = new THREE.InstancedMesh(k.b.get('glow')[0], mat('glow'), n); m.count = 0; m.frustumCulled = false; L.root.add(m); return m;
  };
  const marks = lights(geo.sphere(1), 30, '#ffcc6b');
  for (let i = 0; i < 30; i++) { const [x, z] = at(PI + (i + 1) * step, 25.4); marks.setMatrixAt(i, M(x, Y - 1.13, z, 0, 0, 0, i % 5 === 4 ? 0.36 : 0.22)); }
  L.ents.push({ tick: () => { marks.count = Math.floor(R.elapsed); } });
  const hand = (a, l, w, c, red = false) => {
    const h = red ? 0.28 : 0.5, r = l / 2 + 3.4;
    const needle = L.place(0, red ? H : Y + 0.15, Z, { hx: w / 2, hz: l / 2, r: 0.35, h }, k => {
      k.add(geo.rbox(w, h, l, h * 0.38, 2), 'wood', c, M(0, -h / 2, 0), { ao: 0.2 });
      k.add(geo.rbox(w * 0.46, 0.04, l - 4, 0.018, 1), 'felt', red ? '#ed8264' : '#efe2c6');
      k.add(starGeo(1, 0.5, 0.1, 0.05), red ? 'glow' : 'plain', '#fff1b0', M(0, 0.025, l / 2 - 1, -PI / 2, 0, 0, 0.74, 0.74, 0.15));
      if (red) for (const s of [-1, 1]) for (let i = 0; i < 24; i++) k.add(geo.stitch(), 'thread', '#ffdb98', M(s * (w / 2 - 0.28), 0.01, (i - 11.5) * 0.65, 0, PI / 2, 0, 1.6));
    }, { move: () => { const q = PI - a(); return [Math.sin(q) * r, 0, Math.cos(q) * r, q]; } });
    // 纽扣在搭好关卡时就要认出脚下的针
    needle.ent.fixed(0); needle.begin(); return needle;
  };
  hand(() => (3 + 7 / 60) * PI / 6 + R.m / 12, 14.6, 2.6, C.plum); hand(() => 7 * step + R.m, 15.4, 2, C.blue);
  // 七点的积木伸到钟面上。横木在两格中间，原地跳一次就能越过去
  const a7 = PI + 4.5 * step, [bx, bz] = at(a7, 21.8), [hx, hz] = at(a7, 12.6);
  L.block(bx, Y + 1.8, bz, 1.8, { ch: '跳', c: C.gold, yaw: PI - a7 });
  R.bar = L.place(hx, H + 0.86, hz, { hx: 0.29, hz: 8.35, r: 0.1, h: 0.76, noGrab: true }, k => {
    k.add(geo.rbox(0.58, 0.76, 16.7, 0.1, 2), 'wood', '#f5ae42', M(0, -0.38, 0));
    for (let i = -7; i <= 7; i++) k.add(geo.rbox(0.6, 0.78, 0.3, 0.08, 1), 'stripe', '#fff1cb', M(0, -0.38, i * 1.06));
  }, { yaw: PI - a7, dyn: true });
  // 小熊跃过木杠时，木杠缩回积木。轻点跳跃也不会落在横木上，眼看着针溜走
  const bar = R.bar, beam = bar.ent.g;
  L.drive((t, dt) => {
    const p = L.p; if (!p || !R.running) return;
    if (bar.on && R.flying && !p.ground && p.y >= bar.y && Math.abs(bar.lx(p.x, p.z)) < 1.6 && Math.abs(bar.lz(p.x, p.z)) < bar.hz + 0.3) {
      bar.on = false; L.emit('clack'); g.puff(bx, Y + 1.8, bz, 8, { c: ['#ffdd89', '#ffefbd'], s: 0.14 });
    }
    if (!bar.on && beam.visible) { beam.scale.z = Math.max(0, beam.scale.z - dt * 4); beam.position.z = bar.hz * (1 - beam.scale.z); beam.visible = beam.scale.z > 0; }
  });
  L.line(0, Y, -154, 0, H, -158.5, 3); L.btn(1.15, H, -161); L.ring(0, Y + 0.2, Z, 2.6, 4);
  const breeze = L.gust(0, Y + 3.4, -191, PI, 24, { hw: 5, hh: 1.8, v: 3, k: 0, slope: 0.16 });
  const putTip = () => { const [x, z] = at(R.ang, tip - 0.35); b.put(x + Math.cos(R.ang) * 0.85, H, z + Math.sin(R.ang) * 0.85, -R.ang); };
  const open = () => { R.open = true; for (const h of R.up) L.arm(h, true); g.c.wide = 4; g.wind0 = 1; breeze.k = 1; };
  // 跌落只退到当前这一段的开头。八点存到针上，十二点存到出发的扣子上
  const reset = () => {
    R.running = R.talking = R.flying = false; R.shake = R.end = R.wait = 0; b.shake = b.hug = 0;
    bar.on = beam.visible = !R.seven; beam.position.z = 0; beam.scale.z = 1;
    R.elapsed = R.done ? 30 : R.seven ? 10 : 0; R.ang = PI + R.elapsed * step; R.m = R.done ? step : 0;
    if (R.done) { open(); g.cp.pitch = g.c.pitch = -0.03; g.snd.layer = 1; g.setSky('sky2'); b.put(3.4, Y + 11, -262, 0.3); }
    else if (R.seven) { putTip(); g.setSky('sky'); }
    else if (R.seen || g.cp.z < -140) b.put(3, Y, -155, 0);
    else if (g.cp.z < -90) b.put(7.8, 20, -98.4);
    else if (g.cp.z < -55) b.put(-1.4, 16, -65.4);
    else if (g.cp.z < -30) b.put(9.6, 4.4, -38.6);
  };
  L.ents.push({ reset }); L.mem(() => R.done ? 4 : R.seven ? 3 : R.seen ? 2 : 1, n => { R.done = n === 4; R.seven = n >= 3; R.seen = n >= 2; reset(); });
  // 特写里顺着背缝数七道针脚，跟随小熊的躯干，随本章一起卸下
  const seams = lights(geo.stitch(), 7, '#edb569');
  for (let i = 0; i < 7; i++) { const y = 0.14 - 0.05 * i; seams.setMatrixAt(i, M(-0.13, y, -0.328 + 0.11 * y + 0.55 * y * y, -PI / 2, -0.26, 0, 0.4)); }
  seams.matrixAutoUpdate = seams.visible = false;
  L.ents.push({ tick: () => { seams.visible = !!g.vis?.seams; if (!seams.visible) return; const body = g.bear.torso; body.updateWorldMatrix(true, false); seams.matrix.copy(body.matrixWorld); seams.matrixWorldNeedsUpdate = true; seams.count = clamp(Math.floor((g.vis.t - 0.8) / 0.32), 0, 7); } });
  const confess = p => {
    R.talking = true; p.yaw = Math.atan2(b.x - p.x, b.z - p.z);
    const x = b.x, z = b.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    g.cine([{ from: [x + 2.5, H + 1.9, z + 3.3], look: [x, H + 0.6, z], time: 3.7, say: ['钟不是坏的。……是我按住的。'] },
      { from: [x + 3, H + 2.5, z - 4.6], look: [(x + p.x) / 2, H + 0.8, (z + p.z) / 2], time: 6.4, say: ['钟一走，小满就一天一天长大。', '长大了，就不要我们了。'] },
      { seams: true, from: [p.x - s * 1.65 + c * 0.22, p.y + 0.82, p.z - c * 1.65 - s * 0.22], look: [p.x, p.y + 0.38, p.z], time: 4.2, say: ['……你背上那些针脚。一、二、三……七道？'] },
      { from: [x + 2.4, H + 1.9, z + 3.6], look: [x, H + 0.7, z], time: 8.4, say: ['每缝一次，小满就大了一点。', '可是每一次，小满都来缝你。', '……走吧。'] }]);
  };
  L.drive((t, dt) => {
    const p = L.p; if (!p || g.done || g.dead) return;
    const on = p.ground === R.sec;
    if (!R.seen && (p.ground === R.six || on)) {
      R.seen = true; b.put(3, Y, -155, 0);
      if (!R.lamp.on) { R.lamp.light(true); g.checkpoint({ x: -3.3, y: Y, z: R.lamp.z, yaw: PI }); }
      g.cine({ from: [-12, Y + 28, -132], look: [0, Y, -173], time: 3.6, say: ['三点零七分。……只差半圈了。'] });
    }
    if (R.done) {
      if (R.open) { if (on || p.ground === R.twelve) g.c.wide = 0.6; return; }
      R.end += dt; R.m = step * ss((R.end - 0.85) / 0.36);
      if (R.end >= 2 - 1e-6) {
        open(); g.snd.play('coo'); g.puff(0, H + 1.6, -196, 25, { v: 3, vz: -6, up: 0.8, g: 0.15, life: 2.2, s: 0.17 });
        g.talk(['……那是什么声音？', '风。风又走了。']); b.go([[2, Y + 6, -206], [5, Y + 14, -232], [3.4, Y + 11, -262]], null, 14);
      }
      return;
    }
    if (g.vis) return;
    if (R.talking) {
      R.talking = false; R.seven = true; b.hug = 0; g.talkQ.length = 0;
      const [x, z] = at(eight, 17.4); g.checkpoint({ x, y: H, z, yaw: PI });
      R.running = false;
    }
    if (R.elapsed === 10 && !R.seven) {
      R.shake = Math.min(0.72, R.shake + dt); const u = R.shake / 0.72;
      R.ang = eight + 0.012 * Math.sin(u * 4 * PI) * (1 - u); b.shake = 1 - u; b.hug = 1; putTip();
      if (u === 1 && (on || p.ground === R.eight) && Math.hypot(p.x - b.x, p.z - b.z) < 3) confess(p);
      else if (R.wait < 4 && (R.wait += dt) >= 4 - 1e-6) { R.wait = 4; g.talk('……能再靠近我一点吗？'); }
      return;
    }
    if (!on && p.ground) {
      // 离开红针去别的落脚点，针也停下等。退回六点则重新搭车
      if (R.running && p.ground === R.six && !R.seven) reset();
      R.running = false; return;
    }
    if (!R.running) {
      if (!on) return;
      R.running = true; if (R.seven && R.elapsed === 10) g.setSky('sky2', 20);
    }
    // 松手站稳后，脚下的绒布把熊轻轻带到正中，给七点那一跳留足落脚的地方
    if (on && p.speed < 0.2 && R.elapsed < 4) { const dx = R.sec.lx(p.x, p.z) * 2.2 * dt; p.x -= R.sec.c * dx; p.z += R.sec.s * dx; }
    const n = Math.floor(R.elapsed), limit = R.seven ? 30 : 10;
    R.elapsed = Math.min(limit, R.elapsed + dt); if (Math.ceil(R.elapsed) - R.elapsed < 1e-6) R.elapsed = Math.ceil(R.elapsed);
    const q = Math.floor(R.elapsed); R.ang = PI + (q + ss((R.elapsed - q - 0.35) / 0.65)) * step;
    if (q > n) {
      L.emit(q % 2 ? 'tick2' : 'tock');
      if (q === 6) { const [x, z] = at(eight, tip); b.go([[-4, H + 6, -156], [x, H, z]], null, 9); }
      if (q === 10) { b.hug = 1; putTip(); }
      if (q === 30) {
        R.done = true; g.mill(5, 1); g.wind0 = L.def.calm;
        g.checkpoint({ x: 0, y: Y, z: Z - 22, yaw: PI });
        g.cine({ from: [0, Y + (g.cam.aspect < 1 ? 53 : 33), -158], look: [2, Y, Z - 2], time: 2.7, say: ['嘀。……嗒。三点零八分。'] });
      }
    }
    if (R.seven) putTip();
  });
  R.sec = hand(() => R.ang, tip - 3.4, 3.2, C.red, true);
  // 一格里有动有停。原地起跳带走的是整段弧线，别让起跳那一瞬的速度把人甩出去
  const d = {};
  L.drive((t, dt) => {
    const p = L.p; if (!p || !R.running || R.done) return;
    if (p.ground) R.flying = p.ground === R.sec;
    else if (R.flying && !p.hook && !p.ledge && !p.dive && p.y > H) {
      R.sec.delta(p.x, p.z, d); p.vx += d.x / dt - p.cx; p.vz += d.z / dt - p.cz; p.cx = d.x / dt; p.cz = d.z / dt;
    } else R.flying = false;
    // 松开方向时，先让人看见要跳的积木，再顺着针看向嘀嗒。手动转镜头优先
    if (g.state !== 'play' || g.vis || p.ground !== R.sec || p.speed > 0.5 || performance.now() - g.input.look < 1600) return;
    const c = g.c, home = ss((R.elapsed - 23) / 6), yaw = R.seven ? (TAU - R.ang) * 0.54 : R.elapsed >= 8 ? TAU - eight : PI * 1.5 - R.ang;
    if (R.seven && home > 0) p.yaw += Math.atan2(Math.sin(PI - p.yaw), Math.cos(PI - p.yaw)) * dt * home * 2;
    c.yaw += Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) * dt * 2.2; c.pitch += (0.48 - home * 0.52 - c.pitch) * dt * 2;
    if (R.elapsed < 8 || R.elapsed > 11) c.wide = 0.6;
  });
}

function moonDisc(L, y, z, o) {
  return L.place(0, y, z, { hx: 9, hz: 9, r: 9, h: 1.6 }, k => { k.add(L.disc(9, 1.6, 0.5), 'felt', '#ffeaa8', M(0, -0.8, 0), { ao: 0.15 }); for (let i = 0; i < 13; i++) k.add(geo.cyl(20), 'felt', '#f7d57e', M(Math.cos(i * 2.4) * (1.8 + i * 0.5), 0, Math.sin(i * 2.4) * (1.8 + i * 0.5), 0, 0, 0, 0.4 + (i % 3) * 0.24, 0.05, 0.4 + (i % 3) * 0.24)); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; k.add(geo.stitch(), 'thread', '#f4ead2', M(Math.cos(a) * 8.4, 0.02, Math.sin(a) * 8.4, 0, -a + PI / 2, 0, 1.6)); } }, o);
}

const C6 = {
  name: '走完最后半分钟', chSub: '三点零七分，夜还没过完', rev: 1, seed: 101, sky: NIGHT, sky2: { ...DAWN, sun: [-0.45, 0.18, -0.95] }, skyKeep: true, calm: 0, music: { root: 57, bpm: 100, mode: 0 },
  hints: [],
  build(L) {
    const { nook, near, door } = parts(L), R = L.R = {}, reel = (x, y, z, r, c) => L.spool(x, y, z, r, y + 34, { c, cam: false }), bal = (x, y, z, s, c) => { L.hook(x, y, z, 1.6); L.balloon(x, y + s * 1.6 + 1.2, z, s, c); }; L.spawn = { x: 0, y: 0, z: 0.6, yaw: PI, pitch: 0.12, back: 0 }; L.skipRand(6400);
    L.cushion(0, 0, 0, 15, 14, { c: '#7f8aa0', h: 1.8, pat: 'knit' }); door(0, 0, 5.4); nook([-6, 0, -4.8], [6, 0, 4]); const b = L.mouse(3, 0, -2.4, 0, { paws: true }); near(0, 0, -1, 4.6, g => g.talk(['大钟的机芯在月亮边上。', '路上只有气球了。小心，它们会往上飘。']));
    // 气球一只接一只
    bal(0, 9.6, -14.4, 3.2, C.red); bal(5.4, 11.8, -27, 3, C.gold); reel(8, 4.4, -40, 3.4, C.teal); L.check(10, 4.4, -41.4); nook([6, 4.4, -38]); L.zone(0, 2, -5, 7, 5, 2.4, () => b.go([[2, 8, -14], [7, 10, -27], [9.6, 4.4, -38.6]], null, 11));
    // 挂上去就往上飘的气球
    R.f1 = L.floatRing(3.4, 14.4, -49.4, 11, 2.8, C.plum, { dz: -3 }); reel(-3, 16, -63, 3.4, C.rust); L.check(-4.8, 16, -64.4); nook([-1, 16, -61.4]); near(8, 4.4, -40, 3, g => g.talk('这只会带着你升上去。等它到顶，再松手。'));
    // 皮筋环：拽过去，嘣
    R.s1 = L.sling(-3, 25.4, -71.4, [6, 20, -100], 1.7, { c: '#d0607a' }); reel(6, 20, -100, 4, C.blue); L.check(8.4, 20, -101.4); nook([4, 20, -98]); near(-3, 16, -63, 3, g => { b.put(-1.4, 16, -65.4); g.talk('粉的是皮筋。它一拽你，你就抓紧。'); }); L.zone(6, 22, -100, 4, 4, 4, () => b.go([[0, 26, -76], [4, 30, -90], [7.8, 20, -98.4]], null, 14));
    R.s2 = L.sling(5, 29.6, -108.4, [-7, 29, -128], 1.5, { c: '#d0607a' }); R.s3 = L.sling(-8, 35.4, -134, [0, 26, -152.6], 1.5, { c: '#d0607a' }); L.line(2, 30, -114, -4, 31.6, -124, 3); 
    const Y = 26; lastMinute(L, b); L.ring(8, 4.4, -40, 2, 3); L.ring(6, 20, -100, 2.4, 4); L.line(0, 0, 3, 0, 0, -4, 3);
    // 尽情飞：一串气球，一直到月亮上
    R.up = []; for (const [x, y, z, s, c, d] of [[2, Y + 11, -207, 2.8, C.gold, 1], [-4, Y + 14, -219, 2.8, C.red], [3, Y + 17, -231, 2.8, C.teal], [-2, Y + 20, -243, 3, C.plum]]) { const h = L.hook(x, y, z, 1.6); L.balloon(x, y + s * 1.6 + 1.2, z, s, c); L.arm(h, false); R.up.push(h); L.btn(x, y - 7, z); }
    const GY = Y + 11; moonDisc(L, GY, -261); L.goal(0, GY, -264); L.goalOn = false; nook([6.4, GY, -262], [-6.6, GY, -258]);
    // 星光先在月亮上等着。两句话念完再拾取，直接落在星光上也一样
    L.drive(() => {
      const p = L.p, g = L.game; if (!R.open || g.done || L.goalOn || !p) return;
      if (!R.farewell && p.ground && Math.hypot(p.x, p.z + 261) < 9.3 && Math.abs(p.y - GY) < 1) {
        R.farewell = true; b.put(3.4, GY, -262, 0.3); g.talk(['原来往前走一分钟，也没有那么疼。', '小满长大了，我也还是守夜的。对吧？']);
      }
      if (R.farewell && !g.talkQ.length && g.talkT <= 0) L.goalOn = true;
    });
    L.ents.push({ tick: () => { if (R.open && !L.game.done) { L.goalG.visible = true; L.goalG.scale.setScalar(L.goalOn ? 1 : 0.62); } } });
    far(L, [[-26, 34, -60, 'star', 1.8, '#e6b451'], [28, 40, -86, 'cloud', 3, '#c8cdf5'], [-30, 46, -120, 'cloud', 2.8, '#c8cdf5'], [34, 60, -180, 'star', 2.2, '#e6b451'], [-36, 62, -200, 'cloud', 3.2, '#c8cdf5'], [26, 66, -240, 'star', 2, '#e6b451']]); for (const [x, y, z, s, c] of [[-22, 20, -30, 3.2, C.blue], [26, 30, -120, 3.4, C.red], [-32, 40, -150, 3, C.teal]]) L.balloon(x, y, z, s, c);
    L.killY = () => { const y = L.game?.cp?.y ?? 0; return y > 2 ? y - 13 : -12; };
    planetarium(L);
  },
};

// ------------------------------------------------------------------ 间章
// 月亮等人。前半程的复活点也跟着月亮走，最后一荡只从海边的扣子重来。
const B2 = {
  bridge: true, name: '拴住月亮', chSub: '留下一根线，牵动一片海', rev: 1, seed: 113,
  sky: { ...NIGHT, moon: 0, near: 58, far: 188 }, sky2: { ...DAWN, near: 58, far: 188 }, calm: 0.7, music: { root: 57, bpm: 80, mode: 0 }, pal: L3.pal,
  hints: [[0, 0, -13, 4, 'hook', '跳起来按 <b>E</b> 牵住月亮']],
  build(L) {
    const g = L.game, R = L.R = { t: 0, tied: false, tide: 0 }, duration = 35;
    L.spawn = { x: 0, y: 60, z: 3.5, yaw: PI, pitch: 0.34, back: 5 };
    R.moon = moonDisc(L, 60, 0, { move: () => [0, -52 * R.t / duration, 0] });
    L.button(3.6, 60, -11.2, 2.1, { c: C.gold }); L.mouse(3.4, 60, -10.9, -0.4);
    L.zone(0, 60, 3.5, 4, 3, 4, () => g.talk(['我得留在钟这儿。总得有人守夜。', '对了，月亮要有人牵着。']));
    for (const [x, y, c] of [[-7.4, 58, C.red], [7.4, 43, C.teal], [-7.4, 28, C.gold]]) {
      L.hook(x, y, -7.6, 1.5); L.balloon(x, y + 5, -7.6, 2.2, c);
      for (let i = -1; i <= 1; i++) L.btn(x + i * 1.6, y - 6.5 + i * i * 0.2, -7.6 - i * Math.sign(x));
    }
    far(L, [[-19, 51, -18, 'cloud', 2, '#ffd2d6'], [20, 35, -27, 'star', 2, C.gold], [25, 21, -39, 'cloud', 3, '#fff0ea'], [-24, 14, -43, 'cloud', 2.5, '#dedafa']]);
    R.sea = L.sea(-4.8, 60, -160);
    // 保留岸边布浪的密度，把外层布褶逐渐拉到雾外，俯瞰时四角不会露出来。
    const reach = (v, limit) => v + Math.sign(v) * 0.36 * Math.max(0, Math.abs(v) - limit) ** 2;
    for (const strip of R.sea.g) for (const m of strip.children) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i);
        p.setXYZ(i, reach(p.getX(i), 66), p.getY(i), reach(z, z > 0 ? 22 : 116));
      }
      p.needsUpdate = true; m.geometry.computeBoundingSphere();
    }
    R.step = L.button(0, 0.4, -12.6, 4.2, { c: C.gold });
    R.last = L.hook(0, 7.8, -21.6, 0);
    const lead = L.cord([0, 6.7, -8.2], [0, 8.5, -21.6], '#ffd68a', 0.08, 0.55);
    for (let i = 0; i < 4; i++) L.btn(0, 7.8 - 2.3 * i, -8.2 - 1.3 * i);
    R.shore = L.island(0, 0, -39, 20, 20, { r: 5, depth: 9 });
    L.cushion(-6.8, 0.7, -39, 4.6, 4.4, { c: '#ed9d90', pat: 'plaid', h: 1 });
    L.toy('duck', -6.6, 0.7, -39, 0.9, 1.15); L.button(6.6, 0.6, -42, 2.4, { c: '#dd9cc6' });
    const yarn = '#ff8675', knot = L.cord([0, 6.7, -8.2], [3.6, 1.7, -32], yarn, 0.13, 2.1);
    L.place(3.6, 2.2, -32, { hx: 0.38, hz: 0.38, r: 0.38, h: 2.3 }, k => {
      k.add(geo.cyl(14), 'wood', '#bd7854', M(0, -1.15, 0, 0, 0, 0, 0.38, 2.3, 0.38));
      for (let i = 0; i < 3; i++) k.add(geo.torus(0.4, 0.08, 18, 6), 'thread', yarn, M(0, -0.4 - i * 0.14, 0, PI / 2));
    });
    R.door = L.portal(0, 0, -46, 0, { c: '#cf8a48', open: false });
    function rig() {
      const ready = R.t === duration && !R.tied;
      L.arm(R.last, ready); lead.visible = R.last.g.visible = ready;
      knot.visible = R.door.open = R.tied;
    }
    rig();
    function dawn() {
      if (R.t === duration) return g.setSky('sky2');
      g.setSky('sky2', duration);
      // 续档时补回已走过的天色，离开月亮暂停渐变。
      const a = 1 - Math.exp(-g.skyR * R.t);
      for (const k in g.goalSky) {
        const v = g.goalSky[k];
        if (v.lerp) g.sk[k].lerp(v, a); else g.sk[k] += (v - g.sk[k]) * a;
      }
    }
    L.mem(() => [R.t, R.tied, R.tide], q => {
      [R.t, R.tied, R.tide] = q; R.moon.ent.fixed(0); R.moon.begin(); rig(); dawn(); R.started = true;
    });
    L.drive((t, dt) => {
      const p = L.p;
      if (R.t < duration) {
        if (!R.started) { dawn(); R.started = true; }
        const riding = p.ground === R.moon;
        g.skyR = riding ? 3.2 / duration : 0;
        if (riding) g.c.wide = 0.7;
        L.gaze = riding ? { yaw: 0.21 * Math.sin(R.t * 0.31), pitch: 0.35 + 0.32 * ss((R.t - 26) / 9) } : null;
        if (!riding) return;
        const old = R.t; R.t = Math.min(duration, R.t + dt); g.cp.y = 60 - 52 * R.t / duration;
        if (old < 17.5 && R.t >= 17.5) g.checkpoint(g.cp);
        if (R.t < duration) return;
        rig(); dawn(); g.checkpoint(g.cp);
        g.cine({ from: [-12, 10, -5], look: [0, 3.5, -15], time: 4.2, who: 'himigi',
          say: ['月亮忘了怎么拉海了。', '下去，试试最后这根毛线。'] });
      }
      L.gaze = !R.tied ? { yaw: 0, pitch: p.y > 3 && p.z > -10 ? 0.75 : 0.18, k: 3 } : null;
      if (p.ground === R.step && g.cp.z > -10) g.checkpoint({ x: 0, y: 0.4, z: -12.6, yaw: PI });
      if (!R.tied && p.ground && p.z < -28) {
        R.tied = true; rig(); g.cp = { x: 0, y: 0, z: -34, yaw: PI }; g.lose(); g.checkpoint(g.cp);
        g.puff(3.6, 1.8, -32, 24, { c: [yarn, '#ffefb8'], v: 4, up: 1, s: 0.14 });
        g.snd.play('tide'); g.talk(['毛线用完了。……不过，海动了。'], 'himigi');
        // 窄屏沿红线回望岸边，木桩在中央，小熊在它身旁。
        const portrait = g.cam.aspect < 1;
        g.vista({ from: portrait ? [-8, 7, -52] : [-9, 5, -41], look: portrait ? [3.25, 1.5, -32] : [1, 3, -21], time: 3.6 });
      }
      if (R.tied) { R.tide += dt; R.sea.y = -4.8 + 2.8 * (1 - Math.cos(R.tide * 0.86)) / 2; }
    });
    // 提前跳向海面也要送回月亮，别困在挂环还没放下的扣子上。
    L.killY = () => R.t < duration ? Math.max(1.2, R.moon.y - 16) : -8;
  },
};

export const L2 = {
  checkR: 5.6,
  id: 1, name: '停摆钟楼', sub: '灯碎的那一刻，钟停在了三点零七分', skill: 'hook', skillName: '毛线钩索', skillKey: 'E 或 鼠标右键', who: '嘀嗒', voice: 'mouse',
  skillText: '靠近金色的圆环，按 E 甩出毛线荡过去。\n荡到高处按空格，松手飞出去。',
  pal: { grass: '#b9853c', soil: '#7d4c3c', quilt: 'quilt_toy', hill: '#f0d8c8', colors: [C.red, C.teal, C.gold, C.plum, C.rust, C.blue], hills: ['#c9705f', '#9a5a90', '#6d5aa6'], trees: ['#a83c2e', '#c9752a', '#7c3860'], cloud: '#f3cbbd', tuft: 0.7, folds: [['quilt_toy', '#ffffff'], ['knit', C.red], ['plaid', C.gold], ['stripe', C.teal], ['quilt_toy', '#e8d0c0'], ['dots', C.plum], ['felt', '#c9a886'], ['plaid', C.blue]] },
  music: { root: 57, bpm: 104, mode: 1 }, chapters: [C1, C2, C3, C4, C5, C6, B2],
};
