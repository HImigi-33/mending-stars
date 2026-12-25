// 性能剖析：在浏览器控制台里 (await import('/tools/perf.js')).run()
const W = ms => new Promise(r => setTimeout(r, ms)), raf = () => new Promise(requestAnimationFrame), r2 = x => +x.toFixed(2);
const stat = a => { a = [...a].sort((x, y) => x - y); return { 平均: r2(a.reduce((x, y) => x + y, 0) / a.length), 中位: r2(a[a.length >> 1]), p99: r2(a[Math.floor(a.length * .99)]), 最大: r2(a.at(-1)) }; };
export const SPOTS = { 第一关起点: [0, 0, .1, 3.5], 第一关布崖: [0, 0, 7.1, -98], 第二关齿轮: [1, 0, 3.1, -68], 第三关起点: [2, 0, .1, 3.5] };
/** 每个渲染步骤的 GPU 毫秒（硬件计时器） */
export async function gpu(frames = 30) {
  const g = window.__g, P = g.post, R = g.r, gl = R.getContext(), X = gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!X) return '没有 GPU 计时器';
  const names = new Map([['ao', '环境遮蔽'], ['aoB', '遮蔽模糊'], ['dof', '景深'], ['down', '泛光下采样'], ['up', '泛光上采样'], ['ray', '体积光'], ['out', '合成调色']].map(([k, n]) => [P[k], n])); const Q = [], T = {}; let on = false;
  const time = (n, f) => { if (on) return f(); const q = gl.createQuery(); gl.beginQuery(X.TIME_ELAPSED_EXT, q); on = true; const v = f(); gl.endQuery(X.TIME_ELAPSED_EXT); on = false; Q.push([n, q]); return v; };
  const pass = P.pass, render = R.render, st = g.state; g.state = 'x'; P.pass = function (m, ...a) { return time(names.get(m) || '其他', () => pass.call(this, m, ...a)); }; let sh = true; R.render = function (s, c) { return s === g.scene ? time(sh ? '场景+阴影' : '场景(无阴影更新)', () => render.call(this, s, c)) : render.call(this, s, c); };
  const read = async () => { for (const [n, q] of Q.splice(0)) { let k = 0; while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && k++ < 200) await W(2); (T[n] ??= []).push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); } };
  const fr = g.frame; g.frame = () => { }; for (let i = 0; i < frames; i++) { sh = i % 2 === 0; R.shadowMap.autoUpdate = sh; g.draw3d(); await read(); } R.shadowMap.autoUpdate = true; g.frame = fr; P.pass = pass; delete P.pass; R.render = render; g.state = st;
  const o = {}, n2 = { 场景: 1 }; let sum = 0; for (const k in T) { const s = [...T[k]].sort((a, b) => a - b), per = s[s.length >> 1] * (k.startsWith('场景') ? 1 : T[k].length / frames); o[k] = r2(per); if (k !== '场景(无阴影更新)') sum += per; } o.阴影 = r2(o['场景+阴影'] - o['场景(无阴影更新)']); o.合计 = r2(sum); return o;
}
/** 真实帧循环里的 CPU 时间与尖峰 */
export async function cpu(sec = 4, keys = ['KeyW']) {
  const g = window.__g, parts = { step: 'step', 关卡: null, bear: null, draw: 'draw3d' }, cur = {}, rows = []; const wrap = (o, k, n) => { const f = o[k]; o[k] = function (...a) { const t = performance.now(), v = f.apply(this, a); cur[n] = (cur[n] || 0) + performance.now() - t; return v; }; return () => { delete o[k]; if (o[k] !== f) o[k] = f; }; };
  const un = [wrap(g, 'step', '物理'), wrap(g.L, 'update', '关卡更新'), wrap(g.bear, 'update', '小熊'), wrap(g, 'draw3d', '提交绘制')], fr = g.frame; let last = 0; g.frame = function (dt) { const t = performance.now(); for (const k in cur) delete cur[k]; const p0 = g.r.info.programs.length, m0 = performance.memory?.usedJSHeapSize; fr.call(this, dt); rows.push({ dt: last ? t - last : 0, cpu: performance.now() - t, ...cur, 新着色器: g.r.info.programs.length - p0, gc: performance.memory && performance.memory.usedJSHeapSize < m0 - 1e6 }); last = t; };
  const kd = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c })); keys.forEach(k => kd('keydown', k)); await W(sec * 1000); keys.forEach(k => kd('keyup', k)); delete g.frame; un.forEach(f => f()); rows.shift();
  const o = { 帧率: Math.round(rows.length / sec), 帧间隔: stat(rows.map(r => r.dt)), CPU: stat(rows.map(r => r.cpu)) }; for (const k of ['物理', '关卡更新', '小熊', '提交绘制']) o[k] = stat(rows.map(r => r[k] || 0)); o.超过25ms的帧 = rows.filter(r => r.dt > 25).length; o.最慢几帧 = rows.sort((a, b) => b.dt - a.dt).slice(0, 4).map(r => ({ 间隔: r2(r.dt), cpu: r2(r.cpu), 绘制: r2(r['提交绘制'] || 0), 关卡: r2(r['关卡更新'] || 0), 新着色器: r.新着色器, gc: r.gc })); return o;
}
/** 反复加载关卡，看显存对象有没有越积越多 */
export async function leak(n = 6) { const g = window.__g, o = []; for (let i = 0; i < n; i++) { g.debugGo(i % 3, 0, .1, 3.5); await W(500); const m = g.r.info.memory; o.push([i % 3, m.geometries, m.textures, g.r.info.programs.length, Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6) + 'MB']); } return o; }
export async function run() { const g = window.__g, o = {}; for (const k in SPOTS) { const [l, x, y, z] = SPOTS[k]; g.debugGo(l, x, y, z); await W(900); o[k] = await gpu(24); o[k].三角形 = r2(g.post.tris / 1e6) + 'M'; o[k].调用 = g.post.calls; } return { 分辨率: [g.post.w, g.post.h], 档位: g.post.tier, ...o }; }
/** 对照：不画任何东西 / 只画不同档位时，浏览器给的帧间隔 */
export async function pacing(sec = 1.5) {
  const g = window.__g, o = { 可见: document.visibilityState, 有焦点: document.hasFocus(), dpr: devicePixelRatio }; const meas = async () => { const a = []; let l = await raf(), t0 = l; while (l - t0 < sec * 1000) { const n = await raf(); a.push(n - l); l = n; } return { 帧率: Math.round(a.length / sec), ...stat(a), 大于20ms: a.filter(x => x > 20).length }; };
  const h = document.getElementById('c'); g.frame = () => { }; o.空跑 = await meas(); h.style.visibility = 'hidden'; o.空跑且隐藏画布 = await meas(); h.style.visibility = ''; delete g.frame; o.正常 = await meas(); const q = g.save.q; for (const k of ['mid', 'low']) { g.save.q = k; g.size(); await W(200); o[k] = await meas(); } g.save.q = q; g.size(); return o;
}
/** 沿整关匀速飞过，抓住第一次看见新东西时的卡顿 */
export async function fly(i, sec = 9) {
  const g = window.__g; let t = performance.now(); await g.begin(i); const load = Math.round(performance.now() - t); const L = g.L, end = L.goalG.position, pts = [[L.spawn.x, L.spawn.y, L.spawn.z], ...L.checks.map(c => [c.x, c.y, c.z]), [end.x, end.y - 2, end.z]]; g.state = 'fly'; if (g.every) g.every = function (hz) { const s = this.state; this.state = 'play'; const r = Object.getPrototypeOf(this).every.call(this, hz); this.state = s; return r; }; const rows = []; let last = 0, t0 = performance.now(); const fr = g.frame;
  g.frame = function (dt) { const now = performance.now(), u = Math.min(.9999, (now - t0) / sec / 1000) * (pts.length - 1), k = Math.floor(u), f = u - k, a = pts[k], b = pts[k + 1], p = g.p; p.x = a[0] + (b[0] - a[0]) * f; p.y = a[1] + (b[1] - a[1]) * f + 1; p.z = a[2] + (b[2] - a[2]) * f; g.prev = { x: p.x, y: p.y, z: p.z }; p.vx = 0; p.vz = -6; p.vy = 0; const M = g.r.info.memory, G = M.geometries, X = M.textures, S = g.r.info.programs.length; fr.call(this, dt); rows.push({ 间隔: r2(last ? now - last : 0), cpu: r2(performance.now() - now), 新几何: M.geometries - G, 新贴图: M.textures - X, 新着色器: g.r.info.programs.length - S, z: Math.round(p.z), 可见: document.visibilityState[0] }); last = now; };
  await W(sec * 1000); delete g.frame; delete g.every; g.state = 'play'; rows.shift(); return { 关: i, 加载ms: load, 帧率: Math.round(rows.length / sec), 间隔: stat(rows.map(r => r.间隔)), cpu: stat(rows.map(r => r.cpu)), 卡顿帧数: rows.filter(r => r.间隔 > 30).length, 首次出现几何: rows.reduce((a, r) => a + r.新几何, 0), 首次着色器: rows.reduce((a, r) => a + r.新着色器, 0), cpu最慢: [...rows].sort((a, b) => b.cpu - a.cpu).slice(0, 5), 间隔最慢: [...rows].sort((a, b) => b.间隔 - a.间隔).slice(0, 4) };
}
/** 真正画出来的帧之间隔了几个屏幕刷新周期：越集中越平稳 */
export async function cadence(sec = 3, refresh = 1000 / 240) {
  const g = window.__g, fr = g.frame, a = []; let l = 0, hid = 0; const v = () => { if (document.hidden) hid++; }; document.addEventListener('visibilitychange', v);
  g.frame = function (dt) { const n = performance.now(); if (l) a.push(n - l); l = n; fr.call(this, dt); }; await W(sec * 1000); delete g.frame; document.removeEventListener('visibilitychange', v);
  const c = {}; for (const x of a) { const k = Math.round(x / refresh); c[k] = (c[k] || 0) + 1; } const top = Math.max(...Object.values(c)); return { 帧率: Math.round(a.length / sec), 间隔分布: c, 一致: Math.round(top / a.length * 100) + '%', 大于20ms: a.filter(x => x > 20).length, 切到后台: hid };
}
/** 长时间来回飞，逐秒记帧率：看持续满载后会不会掉下来。不等它跑完，结果放在 window.soakLog */
export async function soak(i = 0, sec = 40) {
  const g = window.__g; await g.begin(i); const L = g.L, pts = [[L.spawn.x, L.spawn.y, L.spawn.z], ...L.checks.map(c => [c.x, c.y, c.z])]; g.state = 'fly'; const fr = g.frame, log = window.soakLog = []; let l = 0, t0 = performance.now(), S = t0, a = [];
  if (g.every) g.every = function (hz) { const s = this.state; this.state = 'play'; const r = Object.getPrototypeOf(this).every.call(this, hz); this.state = s; return r; };
  g.frame = function (dt) { const n = performance.now(); if (l) a.push(n - l); l = n; const u = (Math.sin((n - t0) / 4000 - Math.PI / 2) * .5 + .5) * (pts.length - 1.001), k = Math.floor(u), f = u - k, A = pts[k], B = pts[k + 1], p = g.p; p.x = A[0] + (B[0] - A[0]) * f; p.y = A[1] + (B[1] - A[1]) * f + 1; p.z = A[2] + (B[2] - A[2]) * f; g.prev = { x: p.x, y: p.y, z: p.z }; p.vx = p.vy = 0; p.vz = -6; fr.call(this, dt);
    if (n - S > 1000) { log.push([new Date().toTimeString().slice(3, 8), a.length, Math.round(Math.max(...a)), a.filter(x => x > 20).length, document.hidden ? '后台' : '']); a = []; S = n; } };
  await W(sec * 1000); delete g.frame; delete g.every; g.state = 'play'; return log;
}
