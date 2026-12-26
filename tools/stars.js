// 第二、三关的六颗星星，和主路上踩不到的几处边角：确认都够得着。写法见 bot.js
// 用法（控制台）：(await import('/tools/stars.js')).all()
import { run, ROUTES } from './bot.js';
const P = (x, y, z, o = {}) => ({ x, y, z, r: 1.2, ...o }), A = (x, y, z, o = {}) => P(x, y, z, { ph: 0, ...o }), B = (x, y, z, o = {}) => P(x, y, z, { ph: 1, ...o }), H = (x, y, z, o = {}) => ({ hook: [x, y, z], ...o }), Mv = (f, o = {}) => ({ mv: f, r: 1.6, ...o });
/** 在主路线第 k 步后面拐出去一趟 */
const via = (idx, ch, k, more) => L => { const W = ROUTES[idx][ch](L); W.splice(k + 1, 0, ...more(L)); return W; };
export const SIDE = [
  { idx: 1, ch: 0, star: 0, name: '三点零七分的星星', at: [0, 0, -31], route: () => [H(0, 10, -42.6, { to: [10, -48] }), P(10, 5.6, -48, { r: 1.6 }), H(0, 12.4, -55), P(0, 3, -66.5, { r: 3 })] },
  { idx: 1, ch: 2, star: 1, name: '陪它坐完十一圈 · 摩天轮旁的星星', route: via(1, 2, 7, () => [P(-2, 15, -57, { r: 1.4 })]) },
  { idx: 1, ch: 4, star: 2, name: '用钟声照路 · 木架上的星星', at: [-12, 19, -4], route: () => [H(-7.6, 31.6, -10.4, { to: [-13.4, -12.4], fw: 1 }), P(-13.4, 25.4, -12.4)] },
  { idx: 2, ch: 0, star: 0, name: '两面滩的星星', route: via(2, 0, 4, () => [B(-8, 3.6, -34.6)]) },
  { idx: 2, ch: 2, star: 1, name: '涨潮落潮的星星', at: [0, 7.8, -57], route: L => [P(0, 7.8, -59, { r: 0.8 }), B(0, -5.2, -64, { now: 1, deep: 1, r: 2 }), P(0, -5.2, -72), P(0, -5.2, -79.6), Mv(() => L.R.b4, { ph: 1 }), Mv(() => L.R.b4, { until: () => L.R.b4.y > -1, ph: 0, now: 1 }), B(4.6, 7.6, -78.6, { hop: 1, at: p => p.y > 4 && p.vy < 6 })] },
  { idx: 2, ch: 5, star: 2, name: '天黑才看得见的星星', route: L => { const W = ROUTES[2][5](L), k = W.findIndex(w => w.x === 0 && w.y === 23); W.splice(k - 1, 0, B(10, 23.4, -105, { t: 30 }), Mv(() => L.ents.find(e => e.move && e.phase === 0 && Math.abs(e.z + 106.8) < 0.1).c, { ph: 0, t: 30 })); return W; } },
  { idx: 1, ch: 0, name: '街边的积木和屋顶', at: [0, 10, -87.6], route: () => [P(-4, 11.8, -90), P(4, 10, -87.6), P(13, 8, -88), H(20, 17.4, -94), P(26, 7, -102, { r: 1.6 })] },
  { idx: 1, ch: 1, name: '半路的烟囱', at: [0, 5, -55], route: () => [P(0, 5, -56.4), { hook: L => L.R.c2.h, rel: (L, p, h, up) => L.R.c2.s > 0.55 && up, to: [10, -80] }, P(10, 7, -80, { r: 2 }), P(11.4, 9.4, -81), P(9.4, 7, -82, { r: 0.8 }), H(5.4, 18, -90.4), P(0, 10, -104, { r: 3 })] },
];
export function all(o = {}) { return SIDE.map(q => { const r = run(q.idx, q.ch, { falls: 3, ...o, route: q.route, at: q.at }), ok = q.star == null ? r.停在.split('/')[0] >= r.停在.split('/')[1] || r.通关 : !!r.星星[q.star] && r.星星[q.star] === '1'; return { 去处: q.name, 拿到: ok, 失误: r.失误, 停在: r.停在, log: r.log }; }); }
