// 第三关「翻面海」：同一片海有白天和夜里两面。陪一条双面布鱼（白天叫晴晴，夜里叫阿眠，它们从没见过对方），一路翻着面走到小满床边。
// 六章：两面滩（学会翻面）→ 套娃房子（把布墙翻成花）→ 把搁浅的船抬起来（潮汐、浮圈、纸船）→ 站在光上（跟着灯塔的光扫过海面）→ 别回头（灰只在夜里醒着）→ 天黑才看得见（全用上，翻到夜里走完星路）。
// 每一章单独加载；前进方向基本是 -Z。橙色格子布白天结实，蓝色圆点布夜里结实。
import * as THREE from './vendor/three.js';
import './props.js';
import './mech.js';
import './mech2.js';
import './mech3.js';
import { M, geo, halo, starGeo } from './art.js';
import { parts } from './level1.js';
import { paperGallery, lensRoom, bottleSea, quiltSea, silkTheatre, pillowFort } from './halls3.js';

const PI = Math.PI, TAU = PI * 2, S = 0, N = 1, DAY = '#cf8a48', DARK = '#6d84b8', clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const SKY = { top: '#5a9fce', mid: '#f3bfae', low: '#ffe6bc', sun: [0.42, 0.36, -0.82], sunCol: '#ffe2ac', stars: 0, moon: 0, fog: '#efc8b4', near: 32, far: 300, hemi: ['#ffe0ea', '#a87068', 0.55], dir: ['#ffdfb0', 4.0], rim: '#ffe6c8', light: [24, 30, 9], env: 1.0, expo: 1.8, rays: 0.5 };
const SKY2 = { top: '#0b103c', mid: '#2b3486', low: '#6a5fb4', sun: [-0.3, 0.42, -0.85], sunCol: '#e6eeff', stars: 1, moon: 1, fog: '#3d4186', near: 32, far: 300, hemi: ['#90a4f8', '#3e3870', 0.8], dir: ['#bcd0ff', 3.0], rim: '#bcd2ff', light: [-18, 32, 8], env: 1.6, expo: 1.75, rays: 0.25 };
const mix = (a, o) => ({ ...a, ...o });
const kit = L => ({
  sun: (x, y, z, w = 3.8, d = w, o) => L.cushion(x, y, z, w, d, { c: DAY, pat: 'plaid', phase: S, ...o }), moon: (x, y, z, w = 3.8, d = w, o) => L.cushion(x, y, z, w, d, { c: DARK, pat: 'dots', phase: N, ...o }),
  /** 布墙：y 是墙顶 */
  wl: (x, y, z, w, h, ph, o) => L.wall(x, y, z, w, 0.9, h, { phase: ph, pat: ph ? 'dots' : 'plaid', c: ph ? DARK : DAY, cam: true, cloth: 1, ...o }),
  /** 走到这儿：白天听晴晴说，翻个面听阿眠说 */
  both(x, y, z, r, day, night) { const q = [0, 0]; L.drive(() => { const p = L.p, g = L.game, f = L.world.phase; if (g?.state !== 'play' || q[f] || !(f ? night : day) || !p || Math.hypot(p.x - x, p.z - z) > r || Math.abs(p.y - y) > 3) return; q[f] = 1; g.talk(f ? night : day); }); },
});
/** 收集 n 样东西，每一样都推进一格 */
const job = (L, n, o) => { let left = n; return q => { left--; const g = L.game; if (left > 0) { if (!q) { g?.mill(L.def.ch, 1 - left / n); o.part?.(n - left); } return; } g?.mill(L.def.ch, 1); if (!q && o.cut) g?.cine(typeof o.cut === 'function' ? o.cut() : o.cut); o.done?.(q); }; };
/** 一堆挤在一起的灰团，头顶踩平了给人走 */
const dustTop = L => (k, i, w) => { for (let j = 0; j < 9; j++) { const a = j * 2.4, r = j ? 0.45 + j * 0.13 : 0, s = 1.05 - j * 0.045; k.add(geo.sphere(2), 'cotton', ['#8b86a3', '#a19cb8', '#77728f'][j % 3], M(Math.cos(a) * r, -0.95 - (j % 2) * 0.16, Math.sin(a) * r, a, 0, 0, s * 1.05, s * 0.88, s * 1.05), { ao: 0.2 }); } k.add(L.disc(w * 0.42, 0.24, 0.1), 'cotton', '#b4afc8', M(0, -0.1, 0)); for (const s of [-1, 1]) { k.add(geo.sphere(1), 'glow', '#fff3da', M(s * 0.42, -0.75, 1.72, 0, 0, 0, 0.15, 0.18, 0.08)); k.add(geo.sphere(1), 'plain', '#2a2036', M(s * 0.41, -0.77, 1.79, 0, 0, 0, 0.08, 0.1, 0.05)); } };
const far = (L, l) => { for (const [x, y, z, k, s, c] of l) L.hang(x, y, z, k, s, c); };

// ------------------------------------------------------------------ 第一章
const C1 = {
  name: '两面滩', chSub: '天亮一面，天黑一面', seed: 37,
  hints: [[0, 0, -4.5, 4, 'flip', '<b>E</b> 翻面']],
  build(L) {
    const { nook, reel, near } = parts(L), { sun, moon, both } = kit(L), R = L.R = {}; L.spawn = { x: 0, y: 0, z: 3.5, yaw: PI, pitch: 0.14, back: 2 }; L.skipRand(4210); L.sea(-12.6, 60, -260);
    L.island(0, 0, 0, 14, 14); L.gift(0, 0, -2, 'flip'); L.tree(-4.8, 0, -3.6, 1.1); L.tree(5, 0, 3.2, 0.95); L.yarn(4.6, 0, -4, 0.8, '#8874c4'); for (let i = 0; i < 8; i++) L.flower(-5 + L.rand() * 10, 0, 3.4 + L.rand() * 2.4, 0.9); nook([-5.8, 0, -4.8], [5.9, 0, 5.2]);
    // 海的另一头，还是那根留在月亮上的毛线。
    const yarn = '#ff8675';
    L.place(2.8, 2.2, 0.9, { hx: 0.38, hz: 0.38, r: 0.38, h: 2.3 }, k => {
      k.add(geo.cyl(14), 'wood', '#bd7854', M(0, -1.15, 0, 0, 0, 0, 0.38, 2.3, 0.38));
      for (let i = 0; i < 3; i++) k.add(geo.torus(0.4, 0.08, 18, 6), 'thread', yarn, M(0, -0.4 - i * 0.14, 0, PI / 2));
    });
    L.deco(6.2, 13.4, -40, k => {
      k.add(L.disc(4.6, 0.86, 0.3), 'felt', '#ffeaa8', M(0, 0, 0, PI / 2));
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4, r = 0.86 + i * 0.24, s = 0.23 + (i % 3) * 0.12;
        k.add(geo.cyl(16), 'felt', '#f7d57e', M(Math.cos(a) * r, Math.sin(a) * r, 0.44, PI / 2, 0, 0, s, 0.06, s));
      }
      for (let i = 0; i < 44; i++) {
        const a = i * TAU / 44;
        k.add(geo.stitch(), 'thread', '#fff8d9', M(4.14 * Math.cos(a), 4.14 * Math.sin(a), 0.46, PI / 2, 0, a, 1.1));
      }
      k.add(geo.torus(0.28, 0.1, 18, 6), 'thread', yarn, M(0, -4.16, 0.52));
    });
    L.cord([6.2, 9.24, -39.46], [2.8, 1.7, 0.9], yarn, 0.12, 0.72, 40);
    const b = L.fish(2.6, 0, -4.6, 0.2); both(0, 0, -3, 5, ['你好呀！我叫晴晴，是住在白天里的鱼。', '前头没路？有的有的，在背面！你翻一下看看。'], ['……嗯。我是背面那条，叫阿眠。', '它话多，我话少。它没告诉你吧，我们是同一块布。']);
    moon(0, 0.4, -11.4, 4); L.island(0, 1, -18.6, 5.4, 5, { tufts: 0.3 }); L.zone(0, 1, -18.6, 3, 3, 3, () => b.go([[2, 3, -14], [3.6, 2, -22], [4.6, 3, -36], [4, 3, -47]], null, 7));
    sun(0, 1.5, -25.4); moon(0, 2, -31.6); sun(0, 2.5, -37.8); L.btn(1.2, 2, -32.6); L.btn(-1.2, 1.5, -25.4); moon(-8, 3.6, -34.6, 3); L.star(-8, 3.6, -34.6, 0);
    L.island(0, 3, -49, 14, 12); L.check(-4, 3, -45.4); L.tree(5, 3, -45.6, 0.9); L.bunny(-3, -51, 3, -51, 3); nook([-5.4, 3, -52.8], [5.6, 3, -52]); both(0, 3, -47, 4.6, ['你刚才是不是见着阿眠了？它长什么样？', '我一到晚上就睡着，一次都没见过它。'], ['晴晴问起我了？……就说，我挺好的。']);
    L.ruler(0, 3, -60.6, 3.4, 11.4, { phase: S, c: '#e8a244' }); L.line(0, 3, -57, 0, 3, -64, 3); L.ring(0, 3, -78, 4.4, 6);
    // 裂开的滩：三根线头，两面各露一点
    L.island(0, 3, -78, 25, 23); L.check(-5, 3, -69.4); L.tree(-9.6, 3, -70.4, 1.2); L.tree(9.8, 3, -71.4, 1.05); L.tree(9.4, 3, -87, 0.9); L.yarn(-9.4, 3, -86.4, 1.1, '#d0728c'); L.bunny(-4, -80, 6, -82, 3); nook([10.6, 3, -78], [-10.4, 3, -79], [3, 3, -72]);
    L.zone(0, 5, -69.4, 6, 4, 2.6, g => { b.put(2.4, 3, -72, 0.2); g.cine([{ from: [-14, 13, -66], look: [0, 1, -98], time: 4, say: ['看，滩头裂了一道口子。', '灯碎的那天，有一道光从这儿漏下去了。找到三根线头，就能把它缝上。'] }]); });
    const pick = job(L, 3, { part: n => L.game?.talk(n === 1 ? (L.world.phase ? '第一针。' : '一针！') : (L.world.phase ? '两针。还差一针。' : '两针！就差一针啦！')), cut: () => [{ from: [-11, 11, -80], look: [0, 2, -100], time: 4.4, say: L.world.phase ? ['缝上了。', '你缝东西的样子，像是有人教过你。'] : ['缝上啦！走走走！', '你缝东西的样子，好像有人教过你。'], fn: () => b.go([[2, 6, -84], [2, 5, -98], [3.4, 3, -113]], null, 9) }], done: q => { R.br.open(q); if (q) b.put(3.4, 3, -113); } });
    R.br = L.sewn([0, 1, 2, 3, 4].map(i => [Math.sin(i * 1.2) * 0.5, 3, -91.4 - i * 4, 4.4, 3.7]));
    //   左边：白天爬上去，夜里才看得见
    sun(-16.4, 5.2, -75, 3.6); sun(-21.4, 7.6, -78.6, 3.6); reel(-26, 9.8, -83.4, 2.8, '#8874c4'); R.t1 = L.thread(-26, 9.8, -83.4, N, pick); L.btn(-21.4, 7.6, -78.6);
    //   右边：两面交错
    moon(16.6, 5, -77, 3.6); sun(21.6, 7.2, -80.6, 3.6); moon(26, 9.4, -85, 3.6); reel(25.4, 11.6, -91, 2.8, '#d4664e'); R.t2 = L.thread(25.4, 11.6, -91, S, pick); L.btn(26, 9.4, -85); L.btn(21.6, 7.2, -80.6);
    //   正中间：来回翻着往上跳
    sun(-3.4, 5.6, -84.6, 3.4); moon(3, 8, -86.4, 3.4); sun(-3, 10.4, -88, 3.4); moon(2.6, 12.8, -85.6, 3.4); R.t3 = L.thread(2.6, 13, -85.6, N, pick); L.btn(-3, 10.4, -88);
    L.island(0, 3, -116, 13, 12); L.check(-4, 3, -112.4); L.tree(4.6, 3, -119.6, 1); nook([-5, 3, -119], [5.2, 3, -113]); L.portal(0, 3, -120, 0, { c: '#8874c4' }); both(0, 3, -115, 5, ['前面挂着好多布墙，推不动，也绕不过去。', '别怕，墙也有背面！'], ['墙只拦得住一面的人。', '你有两面。']);
    far(L, [[-22, 22, -30, 'star', 1.6, '#ffd98a'], [24, 26, -56, 'cloud', 2.6], [-26, 32, -100, 'cloud', 3], [24, 34, -124, 'star', 1.8, '#ffc4d4']]); L.killY = () => -11.4;
    quiltSea(L);
  },
};

// ------------------------------------------------------------------ 第二章
const C2 = {
  name: '套娃房子', rev: 1, chSub: '晴晴和阿眠，中间隔了几层布？', seed: 43, music: { root: 62, bpm: 90, mode: 2 },
  hints: [],
  build(L) {
    const { nook, near, door } = parts(L), { sun, moon, wl, both } = kit(L), R = L.R = {}; L.spawn = { x: 0, y: 0, z: 1.4, yaw: PI, pitch: 0.2, back: 1 }; L.skipRand(5090); L.sea(-12.6, 60, -320);
    L.pad(0, 0, 0, 14, 15, { pat: 'quilt_dream' }); door(0, 0, 6); nook([-5.8, 0, -3.8], [6, 0, 4.4]); const b = L.fish(2.8, 0, -2.4, 0.3); near(0, 0, -1, 4.6, g => g.talk(['第一堵墙！橙色的，归我管。', '我在，它就在。……所以呢，你得找阿眠帮忙。'])); wl(0, 7.4, -5.4, 14, 7.4, S); both(0, 0, -6.6, 2.6, null, ['过来了？……前面那把尺子归晴晴管。']);
    L.ruler(0, 0, -13.6, 3.4, 12, { phase: S, c: '#e8a244' }); L.line(0, 0, -10.4, 0, 0, -17, 3); L.pad(0, 0, -26, 14, 13, { pat: 'dots', c: '#d9b8c8' }); L.check(-4.6, 0, -22); L.tree(5, 0, -22.4, 0.9); nook([-5.8, 0, -28], [5.6, 0, -31]); wl(0, 7.4, -29, 14, 7.4, N); L.zone(0, 2, -23, 6, 4, 4, () => b.go([[3, 4, -10], [4, 4, -20], [4.4, 0, -25.6]], null, 11));
    // 墙立在半空里：过墙是一面，落脚是另一面
    moon(0, 0.6, -38, 4); wl(0, 9, -42.6, 9, 11, S); sun(0, 1.2, -47.2, 4); wl(0, 9.6, -51.8, 9, 11, N); moon(0, 1.8, -56.4, 4); L.btn(0, 0.6, -38); L.btn(0, 1.2, -47.2); L.btn(0, 1.8, -56.4);
    L.pad(0, 2.6, -68, 14, 13, { pat: 'quilt_dream' }); L.check(4.6, 2.6, -64); L.yarn(-5, 2.6, -72.4, 1, '#4f9c94'); L.bunny(-3, -69, 4, -69, 2.6); nook([-5.4, 2.6, -64]); L.zone(0, 4, -66, 6, 4, 4, () => b.go([[4, 5, -44], [4, 6, -58], [3.6, 2.6, -66.4]], null, 13)); both(0, 2.6, -68, 5, ['墙头也是路！爬上去，再翻面。', '我给阿眠留过一张字条，塞在枕头缝里：「别怕黑，黑的时候有我。」'], ['字条我看见了。我也给它回过。', '……白天太亮，它看不清那么小的字。']);
    // 走墙头：一堵比一堵高
    wl(0, 7.8, -78.4, 9, 8, S, { cam: false }); wl(0, 12.2, -83.8, 9, 8, N, { cam: false }); wl(0, 16.6, -89.2, 9, 8, S, { cam: false }); L.btn(-3, 7.8, -78.4); L.btn(3, 12.2, -83.8); L.btn(-3, 16.6, -89.2); moon(8.6, 18.6, -88, 3); L.btn(8.6, 18.6, -88);
    L.pad(0, 19, -98.4, 14, 11, { pat: 'plaid', c: '#c9a4d0' }); L.check(-4.8, 19, -95.4); nook([5.4, 19, -101.6]); L.tree(5, 19, -95.4, 0.85); L.zone(0, 21, -97, 7, 4, 4, () => b.go([[5, 10, -78], [6, 18, -90], [3, 19, -100.4]], null, 12)); near(0, 19, -98, 4.6, g => g.talk(L.world.phase ? '桥上的墙会走。' : '桥上的墙会走路！看准颜色，跑！'));
    // 会走的墙
    L.ruler(0, 19, -116.2, 4.6, 25.4, { c: '#d9a86a' }); const walk = (z, ph, o) => wl(0, 24.6, z, 5.6, 5.6, ph, { cam: false, move: t => [0, 0, Math.sin(t * 1.1 + o) * 2.4] }); walk(-109.4, S, 0); walk(-116.2, N, 2.1); walk(-123, S, 4.2); L.line(0, 19, -106, 0, 19, -127, 4);
    // 四层屋子共用一个中心，每一面墙都能从另一面穿过去。
    const Y = 19, Q = -150, g = L.game, clutter = [];
    L.pad(0, Y, Q, 42, 42, { pat: 'quilt_dream', r: 1.6 }); L.check(-4.6, Y, -132.1);
    nook([-18, Y, -132], [18.4, Y, -132], [18.4, Y, -168], [-18.4, Y, -168.4]);
    const room = (w, ph, h = 7.4) => {
      const row = [];
      for (const s of [-1, 1]) {
        row.push([wl(0, Y + h, Q + s * w / 2, w, h, ph, { cam: false }), s]);
        row.push([wl(s * w / 2, Y + h, Q, w - 0.9, h, ph, { yaw: PI / 2, cam: false }), s]);
      }
      return row;
    };
    R.rooms = [room(32, S), room(25, N), room(18, S), room(11, N)]; R.flower = L.petals(R.rooms);
    // 两面都有的枕头从正面一直垒到侧墙。沿着它们绕到背面。
    function pile(x, z, w, d) {
      for (let i = 0; i < 4; i++) {
        const c = L.cushion(x, Y + (i + 1) * 1.6, z, w, d, { dyn: true, h: 1.6, plain: true, c: ['#e49b97', '#eed5a8', '#89bbad', '#eab5c4'][i], pat: i % 2 ? 'stripe' : 'knit' });
        c.noGrab = true; clutter.push(c);
      }
    }
    for (const s of [-1, 0, 1]) pile(8.7 * s, Q + 14.25, 8.6, 2.2);
    for (const s of [-1, 1]) {
      pile(s * 13.6, Q + 5.4, 1.1, 15.4);
      L.bunny(s * 10.7, Q - 10.4, s * 10.7, Q + 9.6, Y, 3.6);
      for (const z of [-134.9, -139, -144, -149, -154]) L.btn(s * 14.8, Y, z);
    }
    // 第三条夹道里，脚下的针脚沿着墙走。夜里这堵墙会推人，翻到白天就能穿过去。
    R.walk = wl(0, Y + 6.8, Q - 7.25, 2.2, 6.8, N, { cam: false, yaw: PI / 2, move: t => [Math.sin(t * 0.72) * 7.9, 0, 0] });
    clutter.push(R.walk); L.line(-7, Y, Q - 7.25, 7, Y, Q - 7.25, 6);
    // 四张纸依次泛黄。最后两封信压在同一只枕头下，一面一封。
    const words = ['给阿眠：别怕黑，黑的时候有我。', '给晴晴：我不怕黑。我怕你找不到我。', '给阿眠：你睡着的时候，我数了你的鳞。', '给晴晴：我醒着的时候，数了你的。一样多。'];
    const paper = (k, n, x, y, z, a) => {
      k.add(geo.rbox(1.58, 1.18, 0.06, 0.03, 1), 'felt', ['#fffdea', '#fbe9be', '#f1cf91', '#e3b675'][n], M(x, y, z, a));
      for (let j = 0; j < 3; j++) {
        const h = 0.21 - j * 0.24; k.add(geo.rbox(1.04 - j * 0.13, 0.055, 0.045, 0.02, 1), 'thread', n % 2 ? '#374a95' : '#ac3c35', M(x, y + h * Math.cos(a) - 0.05 * Math.sin(a), z + h * Math.sin(a) + 0.05 * Math.cos(a), a));
      }
    };
    const marks = [], letters = [[0, -15.22], [-7, -11.7], [-4.6, -8.22], [0, -4.72]];
    letters.forEach(([x, z], i) => {
      const c = R.rooms[i][0][0]; // 后墙的内侧朝 +Z
      const k = new L.KitClass(); paper(k, i, x, 2.2 - c.h, Q + z - c.z, 0);
      const mark = halo(i % 2 ? '#94bcff' : '#ffdf82', 3, 0.62); mark.position.set(x, 2.2 - c.h, Q + z - c.z + 0.1);
      c.ent.g.add(k.build(), mark); marks.push(mark);
    });
    L.cushion(0, Y + 0.46, Q, 4.6, 5.8, { h: 0.65, c: '#ebafad', pat: 'stripe' });
    L.cushion(0, Y + 0.94, Q - 1.75, 3.2, 1.55, { h: 0.48, c: '#fff3e4', pat: 'knit' });
    const sheets = [S, N].map(ph => {
      const k = new L.KitClass(); paper(k, 2 + ph, ph ? 1.22 : -1.22, 0, 0.66, -PI / 2);
      const note = k.build(); note.position.set(0, Y + 0.52, Q - 1.75); L.root.add(note); return note;
    });
    R.read = 0;
    L.zone(0, Y + 2, -131, 8, 4, 3, () => {
      if (R.entered || R.flower.open) return;
      R.entered = true; b.put(3.6, Y, -132, 0.2);
      g.c.pitch = 1.27; // 鸟瞰过场收尾时保持俯视，别让枕头挡住两边的小路
      g.cine({ from: [-13, 53, -123], look: [0, Y, Q], time: 3.4, say: ['枕头后面，还藏着一间。', '最里面那张床，谁在睡？'] });
    });
    R.br = L.sewn([0, 1, 2, 3, 4, 5].map(i => [-9 + i * 1.8, Y, -173.6 - i * 3.6, 4.2, 3.5])); L.pad(2, Y, -200, 14, 12, { pat: 'dots', c: '#b9a6d8' }); L.check(-3, Y, -196.6); nook([7, Y, -203.6]); L.portal(2, Y, -204, 0, { c: '#4f9c94' }); both(2, Y, -199, 5, ['闻到了吗？咸咸的。', '前面的海是活的，我一醒，它就涨上来！'], ['前面的海会退。', '……退下去以后，底下有些东西，你该看看。']);
    function clear() {
      for (const c of clutter) { c.on = false; c.ent.holder.visible = false; }
      // 字条跟着墙放平，不再悬着发光
      for (const mark of marks) mark.visible = false;
    }
    L.mem(() => [R.read, !!R.entered], q => {
      [R.read, R.entered] = q;
      if (R.flower.open) { clear(); R.br.open(true); b.put(4, Y, -197); }
      else if (R.entered || g.cp.z < -128) b.put(3.6, Y, -132, 0.2);
      else if (g.cp.y >= 19) b.put(3, Y, -100.4);
      else if (g.cp.y > 0) b.put(3.6, 2.6, -66.4);
      else if (g.cp.z < -15) b.put(4.4, 0, -25.6);
    });
    let last = S;
    L.drive(() => {
      const p = L.p, ph = L.world.phase, flip = last !== ph, x = p.x, z = p.z - Q;
      last = ph; sheets.forEach((e, i) => { e.visible = i === ph; });
      if (R.flower.open) {
        L.gaze = null;
        if (!R.br.on && R.flower.t > 2.32) { R.br.open(false); b.go([[3, 28, -160], [4, 24, -178], [4, 19, -197]], null, 13); }
        return;
      }
      const inside = Math.max(Math.abs(x), Math.abs(z)) < 22.5 && Math.abs(p.y - Y) < 9;
      L.gaze = inside ? { yaw: 0, pitch: 1.37, k: 2.6 } : null;
      if (!inside) return;
      g.c.wide = 0.65;
      if (flip && Math.abs(x) < 2.7 && Math.abs(z) < 3.4 && p.y < Y + 3) {
        R.flower.start(false); clear(); g.mill(1, 1);
        const say = ph ? '……嗯。一直都是。' : '原来……中间只隔着一层布啊。';
        g.cine({ from: [-12, 65, -133], look: [0, Y, Q], time: 4.4, say: [say] }, true);
        return;
      }
      for (let i = ph; i < 4; i += 2) {
        const [u, v] = letters[i];
        if (!(R.read & 1 << i) && z >= v - 0.06 && Math.hypot(x - u, z - v) < 3.45) {
          R.read |= 1 << i; g.talk(words[i]); g.snd.play('btn'); break;
        }
      }
    });
    far(L, [[-26, 24, -40, 'cloud', 2.8], [26, 30, -70, 'star', 1.8, '#ffd98a'], [-28, 42, -110, 'star', 1.8, '#ffc4d4'], [30, 46, -150, 'cloud', 3.2], [-28, 48, -190, 'cloud', 3]]); L.killY = () => { const y = L.game?.cp?.y ?? 0; return y > 10 ? y - 14 : -11.4; };
    paperGallery(L);
  },
};

// ------------------------------------------------------------------ 第三章
const C3 = {
  name: '把搁浅的船抬起来', rev: 1, chSub: '潮起', seed: 51, sky: mix(SKY, { top: '#4f9cc4', low: '#fff0cc', fog: '#e6d0c0' }), music: { root: 60, bpm: 92, mode: 2 },
  hints: [],
  build(L) {
    const { nook, near, door } = parts(L), { moon, both } = kit(L), R = L.R = {}; L.spawn = { x: 0, y: 3, z: 1.4, yaw: PI, pitch: 0.2, back: 1 }; L.skipRand(5174); const LO = -7, HI = 1.2, B = -5.2, T = L.tide(LO, HI, 60, -330);
    const bed = (x, z, w, d, o) => L.pad(x, B, z, w, d, { pat: 'knit', c: '#d8b48c', h: 20, ...o });
    L.pad(0, 3, 0, 15, 14, { pat: 'quilt_dream' }); door(0, 3, 5.6); nook([-6.2, 3, -4.6], [6.2, 3, 3.6]); const b = L.fish(3, 3, -3, 0.2); both(0, 3, -1.4, 5, ['涨潮啦！海是我叫醒的，厉害吧？', '救生圈会跟着水走，跳上去！'], ['……退潮了。海也要睡觉的。']);
    R.b1 = L.buoy(0.6, -12.4); R.b2 = L.buoy(-1.4, -18.8); L.btn(0.6, 1.6, -12.4); L.pad(0, 3, -29, 13, 12, { pat: 'stripe', c: '#e0b48c' }); L.check(-4.4, 3, -25.4); L.tree(4.8, 3, -25.4, 0.9); nook([5, 3, -33]); L.zone(0, 5, -27, 6, 4, 4, () => b.go([[3, 6, -10], [4, 5, -22], [3.6, 3, -31]], null, 11));
    // 潮水把人顶上高处：先在夜里站好，再把天翻亮
    bed(0, -41.6, 11, 9); R.b3 = L.buoy(0, -41.4, 2.1, { bed: B }); near(0, 3, -31, 3.6, g => g.talk(L.world.phase ? ['下去吧。站在圈上，等天亮。'] : ['上头太高了，跳不上去？', '等潮水低的时候站到圈上，再把天翻亮。水一顶，你就跟着跳！'])); L.toy('duck', 3.6, B, -43.6, -0.6, 1.1); L.btn(-3.8, B, -37.8);
    L.pad(0, 7.8, -54, 14, 12, { pat: 'plaid', c: '#c9a4d0' }); L.check(-4.6, 7.8, -50.6); nook([5.4, 7.8, -50.4]); L.tree(5, 7.8, -57.4, 1); L.zone(0, 9.6, -53, 7, 4, 5, () => b.go([[4, 4, -38], [5, 12, -46], [3, 7.8, -54.6]], null, 11));
    // 海堤：门洞在水底下
    bed(0, -72, 15, 25); L.wall(0, 18, -72, 40, 4, 19.4, { pat: 'quilt_dream', cam: true }); for (const s of [-1, 1]) L.wall(s * 11.6, -1.4, -72, 16.8, 4, 20, { pat: 'quilt_dream', cam: true }); L.deco(0, B, -69.8, k => { k.add(geo.torus(1, 0.09, 40, 10), 'wood', '#b07c4e', M(0, 0.6, 0, 0, 0, 0, 3.4, 3.4, 4)); }); L.bulbs([-3, -1.6, -67.8], [3, -1.6, -67.8], 8, 0.5); L.toy('train', -4.6, B, -65.4, 0.7, 1); L.toy('soldier', 5, B, -66.6, -0.4, 1); nook([5.6, B, -62.6], [0, B, -72]);
    both(0, 7.8, -55, 5, ['这堵墙好高！怎么都翻不过去……', '底下有个门洞？真的？我怎么从来没见过！'], ['墙底下有个门洞，退潮才露出来。']); both(0, B, -65, 5, null, ['这些都是小满弄丢的。小火车、小兵、一只鸭子。', '白天看不见。天黑了，它们才露出来。', '……丢了的东西，没有不见，只是在另一面。']);
    //   堤后的水井：站在井底把天翻亮，水会托着你上来
    bed(0, -83.4, 15, 11); for (const s of [-1, 1]) L.wall(s * 8, 12, -81.6, 1.4, 16, 32, { pat: 'plank', c: '#a87868', cam: true }); R.b4 = L.buoy(-4, -80, 1.8, { bed: B, pole: false }); moon(4.6, 7.6, -78.6, 3.2); L.star(4.6, 7.6, -78.6, 1); near(0, B, -80, 6, g => { if (L.world.phase) g.talk(['到井底了。', '把天翻亮吧。水会接着你的。']); });
    // 港口。白天只见小旗，夜里沿木马旁边的锚链下到海底。
    const g = L.game, Z = -116;
    L.pad(0, 3, -100, 20, 18, { pat: 'plank', c: '#c29a78', r: 1.4 }); L.check(-4.6, 3, -94.4);
    nook([8.4, 3, -92.8], [-8.4, 3, -107.6]); L.yarn(7.4, 3, -96, 1, '#d0728c');
    // 等小熊在码头上站稳再放过场，半空里放会锁住操作，掉回水里
    L.drive(() => {
      const p = L.p;
      if (R.port || R.go || !p?.ground || g.dead || Math.abs(p.x) > 10 || Math.abs(p.z + 100) > 9 || Math.abs(p.y - 5) > 4) return;
      R.port = true; b.put(3, 3, -97, 0.2);
      g.cine({ from: [-8, 12, -91], look: [6, 0, -113], time: 4, say: ['那面小旗底下，有条纸船。', '退了潮，去木马那边看看。'] });
    });
    bed(20, -100, 17, 16); bed(15, -115, 16, 14); bed(0, Z, 14, 14);
    L.tent(23.6, B + 3.4, -104, 2.6, 2.2, '#d4664e', { wall: 3.4 }); L.toy('horse', 24, B, -96, -0.9, 1.1);
    L.bunny(17, -103, 23, -99, B); R.b6 = L.buoy(14, -97.6, 1.9, { bed: B }); L.btn(26, B, -101);
    both(20, B, -100, 6, null, ['一只木马。……它摇起来会响。', '小满早就不骑了。可我记得它响。']);
    const chain = [[21, B, -99], [19, B, -105], [17, B, -111], [12, B, -114], [5.6, B, Z]];
    L.wire(chain, '#645678');
    for (let j = 1; j < chain.length; j++) {
      const [x, , z] = chain[j - 1], dx = chain[j][0] - x, dz = chain[j][2] - z;
      L.deco(x, B, z, k => {
        for (let i = 0; i < 9; i++) k.add(geo.torus(0.27, 0.07, 12, 5), 'metal', i % 2 ? '#dda859' : '#8f7490', M(dx * i / 9, 0.12, dz * i / 9, PI / 2, 0, Math.atan2(-dz, dx), 1.5, 0.76, 1));
      });
    }
    L.line(17, B, -111, 9, B, -115, 4);
    const rope = L.cord([5.6, B + 1.6, Z], [2, B + 0.6, Z], '#ef9060', 0.12, 0.36);
    R.knot = L.anchorKnot(5.6, B, Z, quiet => {
      rope.visible = false;
      if (!quiet) { g.talk(['松了。站到船里，把天翻亮。']); g.keep(); }
    });
    both(9.5, B, Z, 4.6, null, ['绳子打了死结。扑两下试试。']);
    // 纸船：天亮躲礁石，天黑躲低垂的被单
    const Z1 = -196, rock = z => { L.wall(0, -2.6, z, 9, 3.4, 20, { pat: 'knit', c: '#a08a94', r: 1 }); L.btn(0, 1.8, z); }, line = (z, c, p) => { L.wall(0, 9.4, z, 8.6, 0.8, 6.6, { pat: p, c, cloth: 1, cam: false }); for (const s of [-1, 1]) L.stem(s * 5, 10.2, z, 0.17, '#b98d5a'); L.cord([-5, 9.6, z], [5, 9.6, z], '#d9c7a0', 0.05, 0.1); }; R.boat = L.boat(0, Z, Z1, [[-139, 2.4], [-161.6, 2.4], [-183.6, 2.4]], { bed: B }); line(-128, '#d0728c', 'stripe'); rock(-139); line(-150.4, '#8874c4', 'dots'); rock(-161.6); line(-172.6, '#4f9c94', 'plaid'); rock(-183.6); L.line(0, 1.6, -120, 0, 1.6, -124, 2);
    let last = S;
    function reset() {
      const cp = g.cp;
      if (cp.z < -198) {
        b.put(3.4, 3, -207);
        R.boat.z = Z1; R.boat.free = true; R.boat.go = false; R.boat.c.ent.fixed(0); R.boat.c.begin(); return;
      }
      if (R.port || cp.z < -93) b.put(3, 3, -97, 0.2);
      else if (cp.y > 7) b.put(3, 7.8, -54.6);
      else if (cp.z < -24) b.put(3.6, 3, -31);
      if (!R.low) return;
      // 水下复活时先退潮；开船后落水，直接回涨起的船上。
      const ph = R.go ? S : N;
      last = g.phase = ph; L.setPhase(ph); g.snd.night = ph; g.setSky(ph ? 'sky2' : 'sky');
      T.hi = HI; T.v = T.sink = 0; T.y = T.sea.y = ph ? LO : HI;
      T.c.set(0, T.y - 0.35, T.c.z); T.c.begin();
      const s = R.boat;
      s.go = s.free = !!R.go; s.z = Z; s.v = s.idle = 0; s.c.ent.fixed(0); s.c.begin();
      if (R.go) b.put(4.4, 3, -106);
    }
    L.ents.push({ reset }); L.mem(() => [!!R.port, !!R.low, !!R.go], q => { [R.port, R.low, R.go] = q; reset(); });
    L.drive(() => {
      const p = L.p, s = R.boat, ph = L.world.phase, dawn = last === N && ph === S;
      last = ph;
      if (!R.low && ph && p.ground && p.y < -4 && p.x > 10 && p.z < -107) {
        R.low = true; g.checkpoint({ x: 16, y: B, z: -111, yaw: PI * 1.35 });
      }
      if (!s.free && R.knot.done && p.ground === s.c && dawn) {
        R.low = s.free = true; T.hi = 2.45; g.c.wide = 3;
        g.puff(0, B + 0.6, Z, 24, { c: ['#d8f4ff', '#fff0be'], v: 4, up: 3, s: 0.16 }); g.snd.play('splash');
      }
      if (s.free && !R.go && s.c.y > 2.74) {
        R.go = s.go = true; T.hi = HI; g.mill(2, 1); b.go([[4, 6, -106], [4.4, 3, -106]], null, 8);
        g.talk(['开船啦！', '头顶有东西就翻到夜里，遇到礁石就天亮！']);
        g.checkpoint({ x: 0, y: HI + 0.45, z: Z, yaw: PI });
      }
      if (!R.go && !s.free && p.z < -108 && p.y < -3) {
        const yaw = p.x > 11 ? 1.14 : !R.knot.done || p.x > 3 ? PI / 2 : 0;
        L.gaze = { yaw, pitch: 0.46, k: 3.6 };
      }
      else L.gaze = R.go && p.ground === s.c ? { yaw: 0, pitch: 0.28, k: 3 } : null;
    });
    L.pad(0, 3, -206.6, 15, 13, { pat: 'quilt_dream' }); L.check(-5, 3, -203); nook([5.8, 3, -210.4], [-5.6, 3, -210]); L.tree(5.4, 3, -202.8, 0.9); L.portal(0, 3, -211, 0, { c: '#d4664e' }); L.zone(0, 5, -204, 7, 4, 4, () => b.put(3.4, 3, -207)); both(0, 3, -206, 5, ['靠岸啦！你看，那儿有座灯塔。', '灯塔是给晚上用的。可晚上我睡着了，从来没见它亮过。'], ['那座灯塔很久没亮了。', '……要是亮着，白天也能看见吗？']);
    far(L, [[-26, 24, -40, 'cloud', 2.8], [26, 28, -80, 'star', 1.8, '#ffd98a'], [-28, 30, -120, 'cloud', 3], [28, 32, -160, 'cloud', 3], [-24, 34, -200, 'star', 2, '#ffc4d4']]); L.ring(20, B, -100, 3.2, 5); L.ring(0, 3, -100, 4.6, 6); L.line(0, 7.8, -56, 0, 7.8, -52, 2); L.killY = () => T.y - 2.7;
    bottleSea(L);
  },
};

// ------------------------------------------------------------------ 第四章
const C4 = {
  name: '站在光上', rev: 1, chSub: '光扫过去，海就亮了', seed: 61, sky: mix(SKY, { top: '#5a8fc8', mid: '#f0b8b4', low: '#ffdcb0' }), sky2: mix(SKY2, { top: '#0a0e38', stars: 1.2 }), music: { root: 64, bpm: 88, mode: 2 },
  hints: [],
  build(L) {
    const { nook, door } = parts(L), { sun, moon, both } = kit(L), R = L.R = {}, cx = 0, cz = -31, at = (a, r) => [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; L.spawn = { x: 0, y: 0, z: 1.6, yaw: PI, pitch: 0.02, back: 3 }; L.skipRand(3602); L.sea(-12.6, 60, -240);
    L.island(0, 0, 0, 15, 14); door(0, 0, 5.4); L.tree(-5.2, 0, -3, 1); L.tree(5.4, 0, 1, 1.1); nook([-5.8, 0, 3.6], [6, 0, -4.6]); const b = L.fish(2.8, 0, -3.4, 0.2); both(0, 0, -1.4, 5, ['好——高——啊！', '一圈一圈绕上去就行。橙的归我，蓝的归阿眠，你来回翻！'], ['上头有一盏灯。小满怕黑的时候，会望着它。', '……后来有了床头那盏，就忘了这一盏。']);
    // 塔身：一只巨大的线轴，两圈木沿，顶上是灯室
    const ring = (y, r, h = 1) => { L.place(cx, y, cz, { hx: r, hz: r, r, h }, k => { k.add(L.disc(r, h, 0.2), 'wood', '#b9805a', M(0, -h / 2, 0), { ao: 0.2 }); k.add(L.disc(r - 0.5, 0.06, 0.02), 'plank', '#d8a878', M(0, 0.0, 0)); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; k.add(geo.stitch(), 'thread', '#fff1dc', M(Math.sin(a) * (r - 0.8), 0.05, Math.cos(a) * (r - 0.8), 0, a + PI / 2, 0, 1.4), { size: 0.3 }); } }, { cam: false }); }, drumb = (y1, y0, r, c, pat) => L.place(cx, y1, cz, { hx: r, hz: r, r, h: y1 - y0, noGrab: true }, k => { const n = Math.round((y1 - y0) / 3); for (let i = 0; i < n; i++) { const h = (y1 - y0) / n; k.add(geo.cyl(40), i % 2 ? 'knit' : pat, i % 2 ? '#ead9b4' : c, M(0, -h * (i + 0.5), 0, 0, 0, 0, r - (i % 2) * 0.08, h, r - (i % 2) * 0.08), { ao: 0.15 }); k.add(geo.torus(1, 0.03, 60, 8), 'thread', '#fff1dc', M(0, -h * i - 0.02, 0, PI / 2, 0, 0, r + 0.02), { size: 0.4 }); } for (let i = 0; i < 6; i++) { const a = i * 1.7 + 0.4, y = -3.4 - i * 2.6; if (y > y0 - y1 + 2) { k.add(geo.rbox(1.3, 1.8, 0.2, 0.1, 1), 'wood', '#fff1dc', M(Math.sin(a) * (r + 0.02), y, Math.cos(a) * (r + 0.02), 0, a, 0)); k.add(geo.rbox(0.9, 1.4, 0.1, 0.06, 1), 'glow', '#e8b070', M(Math.sin(a) * (r + 0.13), y, Math.cos(a) * (r + 0.13), 0, a, 0)); } } }, { cam: true });
    drumb(17, -34, 5.4, '#c9728a', 'plaid'); drumb(30, 18, 4.6, '#4f9c94', 'dots'); drumb(43.6, 31, 3.8, '#8874c4', 'stripe'); ring(18, 9.4); ring(31, 7.6);
    // 第一圈：一橙一蓝的台阶
    for (let i = 0; i < 8; i++) { const a = 0.16 + i * 0.6, [x, z] = at(a, 13), y = 1.7 + i * 2.05; (i % 2 ? moon : sun)(x, y, z, 3.7, 3.7, { yaw: a }); if (i % 3 === 1) L.btn(x, y, z); } L.check(...(([x, z]) => [x, 18, z])(at(5.0, 7.4))); nook(...[0.6, 2.4].map(a => (([x, z]) => [x, 18, z])(at(a, 7.6)))); L.zone(cx, 20, cz, 9.6, 2.4, 9.6, g => { const [x, z] = at(5.5, 7.4); b.go([[14, 8, -30], [-12, 14, -36]], q => { b.put(x, 18, z); }, 14); g.talk(L.world.phase ? ['这是翻页垫。天黑它在这头，天亮它在那头。', '站上去，翻一页。'] : ['看，翻页垫！白天在这头，夜里在那头。', '站上去翻个面，它就带你飞过去！']); });
    // 第二圈：翻页垫一页接一页
    const F = (a0, y0, a1, y1) => { const [x0, z0] = at(a0, 12), [x1, z1] = at(a1, 12); return L.ferry([x0, y0, z0], [x1, y1, z1], 3.7, 3.7, { arc: 1.2 }); }; R.f1 = F(5.3, 18.4, 3.9, 22); R.f2 = F(2.05, 25.6, 3.42, 22.4); R.f3 = F(1.57, 26, 0.2, 29.4); R.f1.c.ent; L.check(...(([x, z]) => [x, 31, z])(at(0.9, 5.9))); nook((([x, z]) => [x, 31, z])(at(3.4, 6))); L.zone(cx, 33, cz, 7.8, 2.4, 7.8, g => { const [x, z] = at(0.3, 5.8); b.go([[-12, 22, -36], [10, 28, -24]], q => { b.put(x, 31, z); }, 15); g.talk(L.world.phase ? '快到了。后面的垫子会荡。' : '再往上，垫子会荡来荡去！等它们凑到一块儿再跳！'); });
    // 第三圈：来回荡的垫子，荡到一处的时候跳
    for (let i = 0; i < 5; i++) { const r = 10.2, y = 33.2 + i * 2.3, a0 = 0.7 + i * 0.9, [x0, z0] = at(a0, r); (R.o ??= []).push((i % 2 ? moon : sun)(x0, y, z0, 4, 4, { move: t => { const a = a0 + Math.sin(t * 1.05 + i * PI) * 0.2, [x, z] = at(a, r); return [x - x0, 0, z - z0, a]; } })); if (i % 2) L.btn(x0, y, z0); }
    // 灯室
    for (const [y, r, n] of [[18, 7.6, 8], [31, 6, 7]]) L.ring(cx, y, cz, r, n); const Y = 45; L.ring(cx, Y, cz, 5.4, 7); R.top = L.place(cx, Y, cz, { hx: 8, hz: 8, r: 8, h: 1.2 }, k => { k.add(L.disc(8, 1.2, 0.3), 'wood', '#b9805a', M(0, -0.6, 0), { ao: 0.2 }); k.add(L.disc(7.4, 0.06, 0.02), 'quilt_dream', '#ffffff', M(0, 0.0, 0)); }); L.check(...(([x, z]) => [x, Y, z])(at(0.7, 6))); L.place(cx, Y + 6.4, cz, { hx: 2, hz: 2, r: 2, h: 6.4, noGrab: true }, k => { k.add(L.disc(2.2, 0.6, 0.15), 'wood', '#8a5a3e', M(0, -6.1, 0)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.add(geo.cyl(10), 'wood', '#e0a072', M(Math.sin(a) * 1.8, -3.2, Math.cos(a) * 1.8, 0, 0, 0, 0.12, 5.6, 0.12)); } k.add(new THREE.ConeGeometry(3, 2.2, 24, 1), 'shingle', '#d4664e', M(0, 0.7, 0)); k.add(geo.sphere(2), 'button', '#e6b451', M(0, 2.0, 0, 0, 0, 0, 0.36)); });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshBasicMaterial({ color: '#4a4458' })), glow = halo('#ffd98a', 16, 0); bulb.position.set(cx, Y + 3.2, cz); glow.position.copy(bulb.position); L.root.add(bulb, glow); let lit = 0; L.ents.push({ tick: dt => { lit += ((R.lit ? 1 : 0) - lit) * Math.min(1, dt * 2); bulb.material.color.setRGB(0.29 + lit * 2.6, 0.27 + lit * 1.9, 0.35 + lit * 0.8); glow.material.opacity = lit * 0.55; } });
    // 捡到唯一的灯芯还得送回灯室。点亮后，外头的两块垫子让出光扫过的地方。
    const g = L.game;
    R.wick = L.button(18.6, 46.4, cz, 1.9, { c: '#e6b451', dyn: true });
    R.jump = sun(12.6, 45.8, cz, 3);
    R.t1 = L.thread(18.6, 46.4, cz, N, quiet => { if (!quiet) g.talk('带它回灯室！'); });
    R.beam = L.beamRide(cx, Y, cz);
    function light(quiet) {
      R.lit = R.beam.lit = true; R.beam.reset();
      for (const c of [R.jump, R.wick]) c.on = c.ent.holder.visible = false;
      if (quiet) { if (g.cp.z < -75) b.put(4, Y, -83); else b.put(5, Y, cz - 2); g.snd.layer = 1; return; }
      b.put(5, Y, cz - 2); g.mill(3, 1);
      g.cine([{ from: [-14, 54, -15], look: [2, 48, -32], time: 3.5, who: '晴晴', say: ['亮了！白天也看得见！'] },
        { from: [11, 57, -20], look: [15, 45, -31], time: 4.6, who: '阿眠', say: ['……晴晴也看得见吧？', '看得见的。这么亮。', '天黑了，光上也能走。'] }]);
    }
    L.zone(cx, Y + 2, cz, 8.4, 2.6, 8.4, () => {
      if (R.t1.done || R.arrived) return;
      R.arrived = true; const [x, z] = at(5.6, 5.4); b.put(x, Y, z);
      g.talk(['只剩一截灯芯了。', '在东边那颗金扣子上，天黑才看得见。']);
    });
    L.mem(() => [!!R.lit, !!R.arrived, !!R.steady], ([lit, arrived, steady]) => {
      R.arrived = arrived; R.steady = steady;
      if (lit) light(true);
      else if (arrived) { const [x, z] = at(5.6, 5.4); b.put(x, Y, z); }
      else if (g.cp.y >= 31) { const [x, z] = at(0.3, 5.8); b.put(x, 31, z); }
      else if (g.cp.y >= 18) { const [x, z] = at(5.5, 7.4); b.put(x, 18, z); }
    });
    L.drive(() => {
      const p = L.p, s = R.beam;
      if (R.t1.done && !R.lit && p.ground === R.top) light(false);
      if (!R.lit) return;
      const on = s.riding && p.y > Y - 1 && p.z > -76;
      if (on && !R.steady) { R.steady = true; g.talk('靠里站，稳一点。'); }
      if (on) g.c.wide = 0.55;
      const sweep = Math.sin(2 * s.a) ** 2;
      L.gaze = on ? { yaw: s.a - PI - sweep * 0.94, pitch: 0.52, k: 4.2 }
        : p.ground === R.top ? { yaw: -PI / 2, pitch: 0.26, k: 2.8 } : null;
    });
    L.zone(0, Y, -81, 6, 3, 4, () => b.put(4, Y, -83));
    // 两处可以下光歇脚。人离开时，光停在这一站等。
    L.place(0, Y, 19, { hx: 5.5, hz: 4, r: 3.8, h: 1.4 }, k => {
      for (const s of [-1, 0, 1]) k.add(geo.sphere(3), 'cotton', '#f1edff', M(s * 2.8, -0.94, 0, 0, 0, 0, 2.8, 1, s ? 2.7 : 4));
    }); L.ring(0, Y, 19, 2.4, 6);
    L.button(-50, Y, cz, 4, { c: '#706788' }); L.stem(-50, Y, cz, 3.4, '#71607f');
    const grey = L.dustling(-51.2, Y, cz, 1.5, { yaw: PI / 2 }), hand = new THREE.Group();
    const paw = new THREE.Mesh(geo.sphere(2), new THREE.MeshBasicMaterial({ color: '#a09aba' }));
    paw.scale.set(0.18, 0.46, 0.18); paw.position.y = 0.36; hand.position.set(0.54, 0.08, 0.18); hand.add(paw); grey.g.add(hand);
    L.ents.push({ tick: () => { hand.rotation.z = -0.7 + Math.sin(L.t * 7) * 0.58; } });
    L.pad(0, Y, -84, 15, 14, { pat: 'quilt_dream' }); L.check(-4.8, Y, -80); nook([5.8, Y, -88]); L.portal(0, Y, -88.6, 0, { c: '#d0728c' }); both(0, Y, -83, 5, ['下面那片灰……我有点怕。', '白天它们都睡着。天一黑，我就不知道了。'], ['晴晴说什么了？……嗯。我听见了。', '下面那片灰，夜里会醒。你别回头。']);
    far(L, [[-24, 22, -40, 'cloud', 2.8], [26, 34, -70, 'star', 1.8, '#ffd98a'], [-26, 50, -80, 'cloud', 3], [28, 58, -110, 'star', 2, '#ffc4d4'], [-24, 66, -120, 'star', 2, '#bfe3ff']]); L.killY = () => { const y = L.game?.cp?.y ?? 0; return y > 6 ? y - 15 : -11.4; };
    lensRoom(L);
  },
};

// ------------------------------------------------------------------ 第五章
const C5 = {
  name: '别回头', chSub: '灰只在夜里醒着', seed: 71, sky: mix(SKY, { top: '#8a90b4', mid: '#d8b4b0', low: '#f0d4b4', fog: '#cbb4b8', near: 24, far: 240, dir: ['#f4d4b4', 3.4], rays: 0.25 }), sky2: mix(SKY2, { top: '#0c0c30', mid: '#2a2a68', low: '#5a4f90', fog: '#34325e', near: 22, far: 220 }), music: { root: 57, bpm: 112, mode: 1 },
  hints: [],
  build(L) {
    const { nook, near, door } = parts(L), { sun, moon, wl, both } = kit(L), R = L.R = {}; L.spawn = { x: 0, y: 0, z: 0.6, yaw: PI, pitch: 0.2, back: 1 }; L.skipRand(6138); L.sea(-12.6, 60, -400, { c: ['#5a7f94', '#668a9c', '#4f7288', '#7397a4'] }); const pal = '#b9aebf', pad = (x, y, z, w, d, o) => L.pad(x, y, z, w, d, { pat: 'quilt_dream', c: '#e8dcec', ...o }), G = R.g = L.gloom(19, { back: 17, v: 6.2 });
    pad(0, 0, 0, 13, 13); nook([-5.2, 0, -4], [5.4, 0, 3.4]); const b = L.fish(2.6, 0, -3.6, 0.2); both(0, 0, -1, 5, ['嘘——。后头那一大片灰，看见没有？', '它们白天睡觉。我在的时候，你慢慢来。', '可前头的路，好些是蓝色的……'], ['它们醒了。', '……跑。']); const go = pts => b.go(pts, null, 13);
    moon(0, 0.4, -11.4, 4); moon(1.4, 0.9, -17.8, 4); L.btn(0, 0.4, -11.4); pad(0, 1.2, -27, 11, 10); L.check(-3.8, 1.2, -24); nook([4.4, 1.2, -24.4]); L.zone(0, 3, -25, 5, 4, 4, () => go([[2, 4, -12], [3.4, 1.2, -28.6]])); near(0, 1.2, -26, 4, g => g.talk(L.world.phase ? '歇不得。……要歇，就叫晴晴来。' : '喘口气吧，它们不动。'));
    wl(0, 8.4, -30.4, 11, 7.2, S); moon(0, 1.6, -37.4, 4); sun(0, 2, -43.8, 4); moon(0, 2.4, -50.2, 4); L.btn(0, 1.6, -37.4); L.btn(0, 2.4, -50.2); pad(0, 2.8, -59.4, 11, 9.6); L.check(3.8, 2.8, -56.6); nook([-4.4, 2.8, -62.4]); L.zone(0, 5, -57, 5, 4, 4, () => go([[4, 5, -40], [-3.4, 2.8, -60.6]]));
    // 翻页垫：夜里它才往前走
    R.f = L.ferry([0, 3, -67], [0, 4.6, -81.6], 4, 4, { arc: 2, T: 1.15 }); pad(0, 4.6, -90, 11, 9); L.check(-3.8, 4.6, -87.4); nook([4.4, 4.6, -92.6]); L.zone(0, 7, -88, 5, 4, 3.4, () => go([[4, 6, -72], [3.4, 4.6, -91]]));
    // 只有夜里才有的长桥，半路还立着一堵夜里的墙
    L.ruler(0, 4.6, -108.2, 3.6, 27, { phase: N, c: '#7f93c8' }); wl(0, 10.6, -110, 5, 6.2, N, { cam: false }); L.line(0, 4.6, -99, 0, 4.6, -104, 3); L.line(0, 4.6, -114, 0, 4.6, -119, 3); near(0, 4.6, -90, 4, g => g.talk(L.world.phase ? ['桥归我。桥上那堵墙，也归我。', '……跳起来，翻过去，再翻回来。'] : ['前头是阿眠的桥，可桥上还有阿眠的墙。', '跳起来的那一下，叫我！']));
    pad(0, 4.6, -127, 11, 10); L.check(3.8, 4.6, -124); nook([-4.4, 4.6, -130.4]); L.zone(0, 7, -125, 5, 4, 4, () => go([[-3, 7, -106], [-3.4, 4.6, -128]]));
    // 一页往前是夜里，下一页往前是白天：过去了，灰就睡了
    R.f2 = L.ferry([0, 4.9, -134.4], [-3, 6.6, -147], 4, 4, { arc: 1.6, T: 1.05 }); R.f3 = L.ferry([2.6, 8.4, -165], [2.4, 6.8, -148.6], 4, 4, { arc: 1.6, T: 1.05 }); pad(0, 8.4, -174, 11, 11); L.check(-3.8, 8.4, -170.4); nook([4.4, 8.4, -170.4]); L.bunny(-3, -176, 3, -176, 8.4); L.zone(0, 10, -172, 5, 4, 4.6, g => { go([[-4, 9, -146], [4, 11, -160], [3.6, 8.4, -174.6]]); });
    // 长布廊：一堵接一堵
    pad(0, 8.4, -194, 8, 26, { pat: 'stripe', c: '#cbb8d8' }); wl(0, 14.6, -187, 8.6, 6.2, S, { cam: false }); wl(0, 14.6, -193, 8.6, 6.2, N, { cam: false }); wl(0, 14.6, -199, 8.6, 6.2, S, { cam: false }); L.line(0, 8.4, -184, 0, 8.4, -204, 5); near(0, 8.4, -183, 4, g => g.talk(L.world.phase ? '三堵。别停。' : '三堵墙！停下来想一想也没关系，我看着它们呢。'));
    moon(4, 10.4, -212, 3.8); moon(-1, 12.6, -217, 3.8); sun(4, 14.8, -221.8, 3.8); moon(-1, 17, -226.6, 3.8); L.btn(4, 14.8, -221.8);
    // 悬崖：没路了
    const Y = 18.4, Z = -239.4; pad(0, Y, Z, 18, 17); L.check(-6.6, Y, Z + 5.6); nook([7.4, Y, Z + 6.4]); L.tree(-7, Y, Z - 5, 0.8);
    const pals = [[-6, 5.4, 0.9], [-3.4, 6.6, 0.6], [5.4, 6, 0.8], [3, 7.2, 0.55], [7, 3.6, 0.6], [-7.6, 2.4, 0.5]].map(([x, z, s]) => { const d = L.dustling(x, Y, Z + z, s); d.g.visible = false; return d; }), tame = q => { if (G.tame) return; G.tame = true; R.tame = 1; pals.forEach(d => { d.g.visible = true; }); if (q) { G.off = true; R.br.open(true); b.put(4, Y, Z - 3); } };
    R.br = L.sewn([[0, 1.0, -11.4], [2.6, 2.2, -16], [0, 3.4, -20.6], [-2.6, 4.6, -25.2], [0, 5.6, -29.8]].map(([x, y, z]) => [x, Y + y, Z + z, 4.2, 4.2]), { draw: dustTop(L) });
    L.mem(() => R.tame ? 1 : 0, () => tame(true)); L.zone(0, Y + 2, Z - 1, 9, 5, 4.4, g => { if (R.tame) return; R.tame = 1; G.tame = true; g.flipTo(1); G.z = Math.min(G.z, Z + 30); L.drive((t, dt) => { if (G.z > Z + 13) G.z -= dt * 7; }); b.put(2.4, Y, Z - 3.4); g.cine([{ from: [9, Y + 7, Z - 9], look: [0, Y + 2, Z + 8], time: 4.4, say: ['……没路了。', '你站到我后头去。'], who: '阿眠' }, { from: [-7, Y + 3.4, Z - 5], look: [1, Y + 1.4, Z + 9], time: 4.6, say: ['等等。它们停下来了。'], who: '阿眠', fn: () => { pals.forEach(d => { d.g.visible = true; }); } }, { from: [-3.4, Y + 2.2, Z - 2.6], look: [-3.6, Y + 0.7, Z + 6.6], time: 9.34, say: ['它们不是在追你。天黑了，它们怕被落下。', '……听说山那边的灰，后来变成了风。', '小满也这样。灯一灭，就揪着你的耳朵不松手。'], who: '阿眠' }, { from: [-13, Y + 10, Z + 4], look: [0, Y + 3, Z - 24], time: 4.4, say: ['让它们跟着吧。……你看，它们给你搭了桥。'], who: '阿眠', fn: () => { G.off = true; R.br.open(); b.go([[4, Y + 4, Z - 14], [4.4, Y + 6, Z - 38]], null, 9); g.keep(); } }]); });
    pad(0, Y + 6.4, Z - 40.6, 14, 13); L.check(-4.6, Y + 6.4, Z - 36.8); nook([5.4, Y + 6.4, Z - 45]); L.dustling(5, Y + 6.4, Z - 38.6, 0.6); L.dustling(5.8, Y + 6.4, Z - 40, 0.45); L.portal(0, Y + 6.4, Z - 45, 0, { c: '#8874c4' }); both(0, Y + 6.4, Z - 40, 5, ['咦？怎么多了几只毛球？还挺软的。', '……阿眠说的？那就一起走吧！'], ['灰不坏。', '……只是没人在夜里跟它们说过话。']);
    far(L, [[-24, 22, -40, 'cloud', 2.8, '#c8c0d4'], [26, 26, -80, 'cloud', 2.6, '#c8c0d4'], [-26, 34, -130, 'star', 1.8, '#d9c6ff'], [28, 40, -170, 'cloud', 3, '#c8c0d4'], [-26, 40, -210, 'cloud', 3, '#c8c0d4'], [26, 46, -250, 'star', 2, '#d9c6ff']]); L.killY = () => { const y = L.game?.cp?.y ?? 0; return y > 8 ? y - 13 : -11.4; };
    silkTheatre(L);
  },
};

// ------------------------------------------------------------------ 第六章
// 三颗大星各托一件沿途留下的小东西。跟着星星出现，踩上去才有声音。
function starEcho(L, c, i) {
  const k = new L.KitClass(), white = '#fffbda';
  if (i === 4) {
    k.add(geo.sphere(2), 'felt', '#d99751', M(0, -0.43, 0, 0, 0, 0, 0.065, 0.21, 0.065));
    k.add(geo.cyl(6), 'thread', white, M(0, -0.09, 0, 0, 0, 0, 0.025, 0.44, 0.025));
    for (let j = -7; j <= 7; j++) {
      const a = j * 0.19, x = Math.sin(a) * 0.58, y = Math.cos(a) * 0.58;
      k.add(geo.cyl(5), 'glow', white, M(x / 2, 0.12 + y / 2, 0, 0, 0, -a, 0.013, 0.58, 0.013));
      k.add(geo.sphere(1), 'cotton', white, M(x, 0.12 + y, 0, 0, 0, -a, 0.052, 0.12, 0.055));
    }
  } else if (i === 9) {
    const gold = '#f5bb4d';
    for (const s of [-1, 1]) k.add(geo.torus(0.28, 0.09, 18, 7), 'metal', gold, M(s * 0.29, 0.32, 0));
    k.add(geo.cyl(10), 'metal', gold, M(0, -0.18, 0, 0, 0, 0, 0.11, 1.02, 0.11));
    k.add(geo.rbox(0.58, 0.16, 0.24, 0.06, 1), 'metal', gold, M(0, -0.55, 0));
  } else {
    k.add(geo.rbox(1.25, 1.12, 0.1, 0.05, 1), 'felt', '#6182bb', M(0, 0, 0));
    for (let j = 0; j < 3; j++) for (let u = 0; u < 3; u++) {
      const x = (u - 1) * 0.38 + (j % 2 ? 0.06 : -0.04);
      k.add(geo.sphere(2), 'felt', (j + u) % 2 ? '#ffd18b' : '#93d8dd', M(x, (j - 1) * 0.3, 0.08 + j * 0.025, 0, 0, 0, 0.19, 0.23, 0.05));
    }
  }
  const gift = k.build(), h = halo(i === 14 ? '#99dcff' : '#ffdc85', 2.6, 0.45);
  gift.add(h); c.ent.holder.add(gift);
  let played = false, shine = 0;
  c.onLand = () => {
    if (played) return;
    played = true; shine = 1;
    if (i === 4) L.emit?.('coo');
    else if (i === 9) { L.emit?.('tick2'); L.after(0.46, () => L.emit?.('tock')); }
    else { L.emit?.('fish0'); L.after(0.42, () => L.emit?.('fish1')); }
  };
  L.ents.push({ tick: dt => {
    if (!c.on) return;
    const t = L.t * 2 + i; shine = Math.max(0, shine - dt * 1.4);
    gift.position.set(-1.84 + 0.12 * Math.sin(t), 1.64 + 0.18 * Math.sin(t * 1.2), -0.32);
    gift.rotation.set(0, 0.38 * Math.sin(t), 0.22 * Math.cos(t)); h.material.opacity = 0.4 + 0.45 * shine;
  }, reset: () => { played = false; } });
}

const C6 = {
  name: '天黑才看得见', chSub: '最后一段路，换一个我陪你', seed: 37, music: { root: 62, bpm: 84, mode: 2 },
  hints: [],
  build(L) {
    const { nook, near, door } = parts(L), { sun, moon, wl, both } = kit(L), R = L.R = {}; L.spawn = { x: 0, y: -5.6, z: 77.6, yaw: PI, pitch: 0.16, back: 2 }; L.skipRand(7452); const T = L.tide(-14, -6.6, 130, -330);
    // 先借一次潮水
    L.island(0, -5.6, 76, 14, 13); door(0, -5.6, 81); L.tree(-5, -5.6, 73, 1.1); nook([5.8, -5.6, 72], [-5.4, -5.6, 79]); L.pad(0, -12.4, 65, 11, 9, { pat: 'knit', c: '#d8b48c', h: 12 }); R.b0 = L.buoy(0, 65.2, 2.1, { bed: -12.4 }); L.btn(-3.6, -12.4, 67.4); L.btn(3.6, -12.4, 62.6); both(0, -5.6, 75, 6, ['最后一片海啦！', '涨潮落潮，你都会了吧？那……跳！'], ['最后一片海。', '我把水放低了。你下去站好，等它喊你。']);
    L.island(0, 0, 54, 14, 14); L.check(4.4, 0, 58); L.tree(-4.8, 0, 50.4, 1.1); L.tree(5, 0, 56.2, 0.95); nook([-5.6, 0, 57], [5.8, 0, 49.6]); const b = L.fish(2.8, -5.6, 72.6, 0.2); L.zone(0, 2, 56, 7, 4, 5, () => b.go([[4, -2, 70], [4, 3, 60], [2.6, 0, 50.2]], null, 9)); const D = [[-3.4, 0, 52.4, 0.6], [-4.4, 0, 53.6, 0.45], [-3, 0, 54.6, 0.5]].map(q => L.dustling(...q));
    // 会走的墙，再加一段灰团搭的桥
    L.ruler(0, 0, 37.4, 4.6, 19.4, { c: '#d9a86a' }); const walk = (z, ph, o) => wl(0, 5.6, z, 5.6, 5.6, ph, { cam: false, move: t => [0, 0, Math.sin(t * 1.2 + o) * 2.4] }); walk(41, S, 0); walk(34, N, 2.2); L.line(0, 0, 44, 0, 0, 31, 3); L.pad(0, 0, 21.4, 11, 11, { pat: 'quilt_dream' }); L.check(-3.8, 0, 24.6); nook([4.4, 0, 18]);
    R.d = L.sewn([[-0.6, 0.1, 13.4], [0.6, 0.1, 9.4]].map(q => [...q, 3.8, 3.8]), { draw: dustTop(L) }); const come = q => { if (R.dd) return; R.dd = 1; R.d.open(q); D.forEach((d, i) => { if (q) { d.x = 3 + i; d.z = 19.4 + i; } }); }; L.mem(() => R.dd ? 1 : 0, () => come(true)); L.zone(0, 2, 19.6, 5, 4, 3, g => { if (R.dd) return; D.forEach((d, i) => { d.x = [-3.6, 3.4, 4.2][i]; d.z = [18, 18.4, 20][i]; }); b.go([[4, 4, 34], [4, 4, 26], [3, 0, 21.4]], null, 13); come(); g.talk(L.world.phase ? ['它们跟来了。', '……手拉着手，给你垫了两步。'] : ['咦，过不去了……', '是灰团！它们跟来了，还给你垫了两步！']); });
    L.island(0, 0, 0, 14, 14); L.check(4.4, 0, 3.4); L.tree(-4.8, 0, -3.6, 1.1); nook([-5.6, 0, 3], [5.8, 0, -4.4]); L.zone(0, 2, 3, 6, 4, 4, () => b.go([[4, 3, 12], [2.8, 0, -3.8]], null, 10)); both(0, 0, 54, 5, ['你看见没有？那么远那么远的地方，有一张床！', '那是小满的床。走吧，我送你！'], ['快到了。', '……晴晴今天话特别多，是不是。它一紧张就这样。']);
    // 过墙、跳垫子、过墙
    moon(0, 0.6, -11.6, 4); wl(0, 9, -16, 9, 11, S); sun(0, 1.4, -20.6, 4); wl(0, 9.8, -25, 9, 11, N); moon(0, 2.2, -29.6, 4); L.btn(0, 0.6, -11.6); L.btn(0, 1.4, -20.6); L.zone(0, 3, -20.6, 4, 4, 3, () => b.go([[4, 4, -14], [5, 5, -30], [4, 3.4, -40]], null, 10));
    L.island(0, 3, -39.6, 13, 11); L.check(-4, 3, -36.4); L.tree(4.8, 3, -36, 0.9); L.bunny(-3, -41, 3, -41, 3); nook([-5, 3, -43.4], [5.2, 3, -43]);
    // 翻两页
    R.f1 = L.ferry([0, 3.4, -48.6], [-4, 7.6, -59.6], 3.8, 3.8, { arc: 1.6 }); R.f2 = L.ferry([4.6, 11.4, -70.4], [1.4, 8, -60.6], 3.8, 3.8, { arc: 1.4 }); L.island(-1.4, 11.6, -74.4, 7, 5.6, { tufts: 0.3 }); L.check(-3.6, 11.6, -74.4); L.zone(-1, 13, -74, 5, 4, 4, () => b.go([[6, 9, -56], [8, 15, -72], [8, 20, -84]], null, 12)); both(0, 3, -40, 5, ['还记得翻页垫吗？一页，再一页！'], ['一页。再一页。', '……小满以前也是这样听故事的。听到一半，就睡着了。']);
    // 绕着线轴往上
    const cx = 0, cz = -86, Q = 6.4; L.spool(cx, 21.6, cz, 3.4, 60, { c: '#c9728a' }); for (let i = 0; i < 4; i++) { const a = 0.95 + i * 1.02, y = 13.6 + i * 2.05; (i % 2 ? moon : sun)(cx + Math.sin(a) * Q, y, cz + Math.cos(a) * Q, 3.2, 3.2, { yaw: a }); if (i === 1) L.btn(cx + Math.sin(a) * Q, y, cz + Math.cos(a) * Q); } L.check(-1.6, 21.6, -85.4); nook([2.3, 21.6, -87.6]);
    // 交错着走的垫子
    const mv = (s, w) => t => [Math.sin(t * w) * s, 0, 0]; sun(0, 21.6, -94.4, 3.8, 3.4, { move: mv(3, 0.9) }); moon(0, 22, -100.6, 3.8, 3.4, { move: mv(-3, 0.9) }); sun(0, 22.4, -106.8, 3.8, 3.4, { move: mv(3, 1.05) }); moon(0, 22.8, -113, 3.8, 3.4, { move: mv(-3, 1.05) }); L.btn(1.1, 22, -100.2); L.btn(-1.1, 22.4, -107.4); moon(10, 23.4, -105, 3); L.star(10, 23.4, -105, 2);
    // 世界尽头的小岛
    L.island(0, 23, -122.6, 11, 11); L.check(-3.4, 23, -120); nook([4.4, 23, -126.8], [-4.6, 23, -126.4]); L.tree(3.8, 23, -120.4, 0.9); L.deco(0, 23, -125, k => { k.add(L.disc(1, 0.4), 'wood', '#c9a0b8', M(0, 0.2, 0)); k.add(geo.cyl(16), 'wood', '#e0bfd0', M(0, 0.8, 0, 0, 0, 0, 0.35, 0.9, 0.35)); k.add(L.disc(0.8, 0.25), 'wood', '#c9a0b8', M(0, 1.3, 0)); }); L.bulk(0, 23, -125, 0, 1, [[0, 0, 0.97, 0.97, 0, 0.4], [0, 0, 0.77, 0.77, 0, 1.42]]);
    L.zone(0, 25, -122.6, 5, 3, 4.4, g => { if (R.open) return; b.put(2.4, 23, -123.6, 0.3); g.lastIsland(); g.talk(['到头了。……前面一点路也没有。', '天黑以后，我就不在了。剩下的，你得跟另一个我走。', '替我跟它说声晚安。'], '晴晴'); });
    // 星路：天黑了才看得见
    const road = L.road = []; const y = 23.6, z = -130.6, n = 15; for (let i = 0; i < n; i++) { const w = i % 5 === 4 ? 5 : 3.6, px = Math.sin(i * 0.62) * 7, py = y + i * 1.35, pz = z - i * 5.6; const c = L.place(px, py, pz, { hx: w / 2, hz: w / 2, r: w / 2, h: 0.7 }, k => { k.add(starGeo(1, 0.62, 0.2, 0.12), 'felt', ['#e6b451', '#ffc4d4', '#bfe3ff', '#d9c6ff'][i % 4], M(0, -0.3, 0, -PI / 2, 0, i * 0.7, w * 0.56, w * 0.56, 1.1)); k.add(L.disc(w * 0.36, 0.1), 'felt', '#fffbe8', M(0, -0.03, 0)); }, { dyn: true }); c.on = false; c.ent.holder.visible = false; c.ent.holder.add(halo('#ffe9a8', w * 2.2, 0.4)); road.push({ c, i, x: px, y: py, z: pz, a: -1 });
      if (w === 5) {
        starEcho(L, c, i);
        // 藏在场景下方，不用 on=false。存档把关掉的纽扣都当作捡过了。
        L.btn(px + 1.3, -500, pz + 0.6); road.at(-1).b = L.pickups.at(-1);
      }
    }
    // 旧档还没翻出星路时，这三个纽扣不可能已被捡走。开过路的存档照旧。
    let checked = false;
    L.drive(() => {
      if (checked) return;
      checked = true;
      if (R.open) return;
      let repaired = false;
      for (const r of road) if (r.b && !r.b.on) {
        r.b.on = true; L.game.got.btn--; repaired = true;
      }
      if (repaired) L.game.keep();
    });
    L.ents.push({ tick: dt => { for (const r of road) if (r.a >= 0) { if (!R.open) { R.open = 1; L.game?.talk(['它说晚安了？……嗯。我听见了。', '放心。我们是一块布。', '走吧。天黑了，才看得见星星。'], '阿眠'); b.go([[3, 27, -132], [8, 32, -152], [-6, 40, -180], [L.end.x + 3.4, L.end.y, L.end.z + 4]], null, 8); L.game?.keep?.(); } r.a += dt; const k = Math.max(0, r.a - r.i * 0.16); if (k > 0) { if (!r.c.on) { r.c.on = true; if (r.b && !r.got) { r.b.fy = r.y; r.b.y = r.y + 0.75; r.got = 1; } } const h = r.c.ent.holder; h.visible = true; const s = Math.min(1, k * 3.2); h.scale.setScalar(Math.max(0.01, s < 1 ? s * (1 + Math.sin(s * PI) * 0.5) : 1)); h.position.y = r.y - Math.max(0, 1 - k * 2.4) * 3; } } } }); L.mem(() => R.open ? 1 : 0, () => { R.open = 1; for (const r of road) r.a = 99; L.goalOn = true; L.game?.flipTo(1); b.put(L.end.x + 3.4, L.end.y, L.end.z + 4); });
    // 终点：小满的床
    const ex = Math.sin(n * 0.62) * 7 * 0.4, ey = y + n * 1.35, ez = z - n * 5.6 - 8; L.end = { x: ex, y: ey, z: ez };
    L.cushion(ex, ey, ez, 17, 17, { c: '#8fa8f2', pat: 'plaid', h: 2.4, plain: true }); L.cushion(ex, ey + 1.5, ez - 6.2, 9, 3.4, { c: '#fff6ea', pat: 'dots', h: 1.6 }); L.wall(ex, ey + 6.4, ez - 9.2, 17, 0.9, 9, { pat: 'wood', c: '#e0a072', cam: false }); for (const s of [-1, 1]) L.spool(ex + s * 8.4, ey + 8, ez - 9.2, 0.85, 12, { c: '#e0a072' }); for (const s of [-1, 1]) L.spool(ex + s * 8.2, ey + 2.4, ez + 8, 0.7, 6, { c: '#e0a072' }); L.goal(ex, ey, ez - 0.5, { lift: 0.07 }); L.goalOn = false; near(ex, ey, ez + 4, 5, g => g.talk(['到了。小满就睡在这儿。', '去吧。……天快亮的时候，替我跟晴晴说声早。'], '阿眠'));
    far(L, [[-22, 22, -30, 'star', 1.6, '#ffd98a'], [24, 26, -56, 'cloud', 2.6], [-24, 34, -84, 'cloud', 3], [24, 40, -110, 'star', 1.8, '#ffc4d4'], [-24, 48, -150, 'star', 2.2, '#e6b451'], [24, 54, -170, 'star', 2, '#bfe3ff'], [-22, 60, -190, 'cloud', 3], [26, 62, -214, 'star', 2.4, '#e6b451'], [-20, 66, -232, 'star', 2, '#d9c6ff']]);
    L.killY = (z, y) => z < -128 ? 8 + (-128 - z) * 0.2 : z < -88 ? 8 : (L.game?.cp?.y ?? 0) > 9 ? 0 : T.y - 2.7;
    pillowFort(L);
  },
};

export const L3 = {
  checkR: 5.6,
  id: 2, name: '翻面海', sub: '每一块布，都有另一面', skill: 'flip', skillName: '翻面', skillKey: 'E 或 鼠标右键',
  skillText: '按 E 把整个梦翻到另一面。\n橙色的布只在白天结实，蓝色的布只在夜里结实。', seed: 37, who: '晴晴', voice: 'fish0', skyKeep: true, sky: SKY, sky2: SKY2,
  pal: { grass: '#dd9cc6', soil: '#9a7488', quilt: 'quilt_dream', hill: '#ffffff', colors: ['#dc8a34', '#4f9c94', '#d0728c', '#ead9b4', '#8874c4', '#d4664e'], hills: ['#fbc7b4', '#e3b6d6', '#bdb9e8'], trees: ['#e08fa8', '#86b8a4', '#e8b060'], cloud: '#fff0ea', tuft: 0.8, sea: -60, folds: [['quilt_dream', '#ffffff'], ['knit', '#d78f9c'], ['plaid', '#e2b478'], ['stripe', '#8fb4c8'], ['quilt_dream', '#f4e4d8'], ['dots', '#b79ad0'], ['felt', '#efdcc0'], ['plaid', '#86b8a4'], ['knit', '#e8cfa8'], ['stripe', '#cf8f86']] },
  music: { root: 62, bpm: 84, mode: 2 }, chapters: [C1, C2, C3, C4, C5, C6],
};
for (const c of L3.chapters) { const f = c.build; c.build = L => { L.who = () => L.world.phase ? '阿眠' : '晴晴'; L.voice = () => L.world.phase ? 'fish1' : 'fish0'; f(L); }; }
