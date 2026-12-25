// 手感数值自检：node tools/test-physics.mjs
import { World, Player, Collider, STEP, TUNE } from '../js/physics.js';
import assert from 'node:assert/strict';
const near = (a, b, e, m) => { assert.ok(Math.abs(a - b) <= e, `${m}: 实际 ${a.toFixed(3)}，期望 ${b.toFixed(3)}±${e}`); console.log('  ✓', m, a.toFixed(3)); };
const mk = (...c) => { const w = new World(); w.colliders.push(new Collider({ hx: 200, hz: 200, h: 2 }), ...c); return [w, new Player(w)]; };
const inp = o => ({ x: 0, z: 0, jump: false, hold: false, dash: false, skill: false, ...o });
const settle = p => { for (let i = 0; i < 30; i++) p.step(STEP, inp()); };

{ // 抛物线：高度、滞空时间、上下对称
  const [, p] = mk(); settle(p); p.step(STEP, inp({ jump: true, hold: true }));
  let max = 0, up = 0, down = 0, last = p.y;
  while (!p.ground) { p.step(STEP, inp({ hold: true })); max = Math.max(max, p.y); p.y > last ? up++ : down++; last = p.y; }
  near(max, TUNE.jumpH, 0.08, '一段跳高度');
  near(up * STEP, down * STEP, 0.03, '上升与下落时间对称');
  near((up + down) * STEP, 2 * Math.sqrt(2 * TUNE.jumpH / TUNE.gravity), 0.03, '滞空时间 = 2√(2h/g)');
}
{ // 小跳
  const [, p] = mk(); settle(p); p.step(STEP, inp({ jump: true })); let max = 0; while (!p.ground) { p.step(STEP, inp()); max = Math.max(max, p.y); }
  assert.ok(max > 1.1 && max < 1.7); console.log('  ✓ 轻点小跳高度', max.toFixed(2));
}
const range = (dj, dash) => { // 能跳多远
  const [, p] = mk(); for (let i = 0; i < 120; i++) p.step(STEP, inp({ z: 1 }));
  const z0 = p.z; p.step(STEP, inp({ z: 1, jump: true, hold: true })); let a = dj, b = dash, peak = 0;
  while (!p.ground) { const j = a && p.vy < 0.2, d = !a && b && p.vy < 0.2 && !j; p.step(STEP, inp({ z: 1, hold: true, jump: j, dash: d })); if (j) a = false; if (d) b = false; peak = Math.max(peak, p.y); }
  return [p.z - z0, peak];
};
{
  const [r1] = range(false, false), [r2, h2] = range(true, false), [r3] = range(true, true);
  console.log(`  ✓ 跳跃距离：单跳 ${r1.toFixed(1)} / 二段 ${r2.toFixed(1)} / 二段+飞扑 ${r3.toFixed(1)}；二段最高 ${h2.toFixed(2)}`);
  assert.ok(r1 > 6 && r2 > 9.8 && r3 > 12.5 && r3 < 14.5 && h2 > 4.4);
}
{ // 惯性：从移动平台起跳会带走平台速度
  const c = new Collider({ y: 5, hx: 2, hz: 2 }), [, p] = mk(c); p.spawn(0, 5, 0, 0);
  const run = n => { for (let i = 0; i < n; i++) { c.begin(); c.set(c.x + 3 * STEP, 5, 0); p.step(STEP, inp()); } };
  run(40); const off = p.x - c.x; run(60); // 刚落上去会因惯性滑一小段，稳住之后相对静止
  near(p.x - c.x, off, 0.01, '站稳后与平台相对静止');
  p.step(STEP, inp({ jump: true, hold: true })); near(p.vx, 3, 0.2, '起跳后继承平台速度');
}
{ // 不穿墙、不穿地
  const [, p] = mk(new Collider({ z: 5, y: 6, h: 6, hx: 5, hz: 0.5 })); settle(p);
  for (let i = 0; i < 400; i++) p.step(STEP, inp({ z: 1, dash: i % 50 === 0, jump: i % 90 === 0, hold: true }));
  assert.ok(p.z < 4.5); console.log('  ✓ 飞扑撞墙不穿模 z =', p.z.toFixed(2));
  const [, q] = mk(); q.spawn(0, 80, 0, 0); for (let i = 0; i < 800; i++) q.step(STEP, inp()); near(q.y, 0, 1e-6, '高空坠落不穿地');
}
{ // 钩索能量不凭空增长
  const [w, p] = mk(); w.colliders.length = 0; const h = { x: 0, y: 20, z: 0 }; p.skill = 'hook'; p.spawn(5, 14, 0, 0);
  p.step(STEP, inp({ skill: true, target: h })); for (let i = 0; i < 240; i++) p.step(STEP, inp());
  const E = () => TUNE.gravity * p.y + (p.vx ** 2 + p.vy ** 2 + p.vz ** 2) / 2, e0 = E(); for (let i = 0; i < 1200; i++) p.step(STEP, inp());
  assert.ok(E() <= e0 + 2); near(Math.hypot(p.x, p.y + 1.1 - 20, p.z), p.rope, 0.05, '摆动时绳长恒定');
}
{ // 不打滑：松手站得住，冲刺是短短一扑
  const [, p] = mk(); for (let i = 0; i < 120; i++) p.step(STEP, inp({ z: 1 })); let z0 = p.z; for (let i = 0; i < 60; i++) p.step(STEP, inp()); near(p.z - z0, 0.33, 0.08, '松手后刹车距离');
  const dash = air => { const [, q] = mk(); settle(q); if (air) { q.step(STEP, inp({ jump: true, hold: true })); while (q.vy > 0) q.step(STEP, inp({ hold: true })); } const a = q.z; q.step(STEP, inp({ z: 1, dash: true })); for (let i = 0; i < 4 || !q.ground; i++) q.step(STEP, inp()); for (let i = 0; i < 60; i++) q.step(STEP, inp()); return q.z - a; };
  near(dash(false), 4.2, 0.7, '原地冲刺总距离'); near(dash(true), 5.2, 1.2, '跳到最高点再冲刺的总距离');
  const [, r] = mk(); for (let i = 0; i < 120; i++) r.step(STEP, inp({ z: 1 })); r.step(STEP, inp({ z: 1, jump: true, hold: true })); for (let i = 0; i < 20; i++) r.step(STEP, inp({ z: 1, hold: true })); z0 = r.z; while (!r.ground) r.step(STEP, inp({ hold: true })); assert.ok(r.z - z0 < 2.6); console.log('  ✓ 空中松手能收住', (r.z - z0).toFixed(2));
}
{ // 攀爬
  const jumpAt = (c, o = {}) => { const [w, p] = mk(c, ...(o.more || [])); p.spawn(0, 0, 0, 0); settle(p); let grabbed = 0, up = 0; p.step(STEP, inp({ z: 1, jump: true, hold: true })); for (let i = 0; i < 400; i++) { if (o.tick) o.tick(c, i, w); const g = p.ledge; p.step(STEP, inp({ z: g && o.hold ? 0 : g && o.back ? -1 : 1, hold: true })); for (const e of p.events) { if (e.type === 'grab') grabbed++; if (e.type === 'up') { up++; } } p.events.length = 0; if (up) break; } return { p, grabbed, up, w }; };
  const box = (h, o) => new Collider({ y: h, h, z: 4, hx: 3, hz: 2, ...o });
  let r = jumpAt(box(3.6)); assert.ok(r.up === 1 && Math.abs(r.p.y - 3.6) < 1e-6 && r.p.ground); console.log('  ✓ 单跳够不着的 3.6 米台子，抓边翻上去');
  r = jumpAt(box(5)); assert.ok(!r.up && r.p.y < 0.1); console.log('  ✓ 5 米的墙单跳抓不到');
  r = jumpAt(box(3.6), { hold: true }); assert.ok(r.p.ledge && !r.up); console.log('  ✓ 松开方向就挂着不动'); r = jumpAt(box(3.6), { back: true }); assert.ok(!r.up && !r.p.ledge || r.p.z < 2); console.log('  ✓ 往回拉会松手');
  r = jumpAt(box(3.6), { more: [new Collider({ y: 9, h: 5.2, z: 4, hx: 3, hz: 2 })] }); assert.ok(!r.up && !r.grabbed); console.log('  ✓ 上面塞不下就不会抓');
  r = jumpAt(box(3.6, { bounce: 20 })); assert.ok(!r.grabbed); r = jumpAt(box(3.6, { phase: 1 })); assert.ok(!r.grabbed); console.log('  ✓ 弹跳鼓和翻面后不存在的布不能抓');
  r = jumpAt(box(3.6), { tick: (c, i) => { c.begin(); c.set(Math.sin(i / 40) * 1.5, 3.6 + Math.sin(i / 60) * 0.3, 4); } }); assert.ok(r.up === 1 && r.p.ground && Math.abs(r.p.y - r.p.ground.y) < 0.05); console.log('  ✓ 移动平台也能抓住并翻上去');
}
{ // 风：伞的滑翔距离、横风、逆风、托举，还有扑开灰团和线轮
  const fly = (gust, o = {}) => { const [w, p] = mk(); if (gust) w.gusts.push({ x: 0, z: 0, y: 1.8, dx: 0, dz: 1, hw: 4, hh: 6, len: 60, v: 9, k: 1, ...gust }); p.skill = 'glide'; p.spawn(0, 0, 0.5, 0); settle(p); p.step(STEP, inp({ z: 1, jump: true, hold: true })); let j = true, t = 0, top = 0; while (!p.ground && t < 9) { const d = j && p.vy < 0.2; if (d) j = false; p.step(STEP, inp({ z: 1, hold: o.umbrella ?? true, jump: d })); t += STEP; top = Math.max(top, p.y); } return { d: p.z - 0.5, p, top }; };
  const free = fly(null).d, tail = fly({}).d, headU = fly({ v: -9 }).d, up = fly({ slope: 0.2, lift: true });
  console.log(`  ✓ 滑翔距离：无风 ${free.toFixed(1)} / 顺风 ${tail.toFixed(1)} / 逆风撑伞 ${headU.toFixed(1)}`); assert.ok(free > 18 && free < 27 && tail > 45 && headU < 9);
  { const [w, p] = mk(); w.gusts.push({ x: 0, z: 30, y: 1.8, dx: 0, dz: -1, hw: 4, hh: 6, len: 60, v: 8, k: 1 }); p.skill = null; p.spawn(0, 0, -10, 0); for (let i = 0; i < 120; i++) p.step(STEP, inp({ z: 1 })); const v = p.speed; near(v, 5.2, 0.2, '顶风走路会变慢'); for (let i = 0; i < 60; i++) p.step(STEP, inp()); const z = p.z; for (let i = 0; i < 120; i++) p.step(STEP, inp()); near(p.z, z, 0.01, '风里站着不动不会被吹走'); }
  assert.ok(up.top > 10); console.log('  ✓ 向上斜的风道能把伞托起来', up.top.toFixed(1));
  const c = new Collider({ y: 1.6, h: 1.6, z: 4, hx: 1, hz: 1, r: 1 }); let n = 0; c.hit = () => { n++; c.on = false; return 'pass'; }; { const [, p] = mk(c); settle(p); for (let i = 0; i < 90; i++) p.step(STEP, inp({ z: 1 })); assert.ok(p.z < 3 && n === 0); p.step(STEP, inp({ z: 1, dash: true })); for (let i = 0; i < 60; i++) p.step(STEP, inp({ z: 1 })); assert.ok(n === 1 && p.z > 4); console.log('  ✓ 灰团走路推不动，飞扑才会散开'); }
  const k = new Collider({ y: 1.6, h: 1.6, z: 4, hx: 1, hz: 1, r: 1 }); let m = 0; k.hit = () => { m++; return 'bounce'; }; { const [, p] = mk(k); settle(p); for (let i = 0; i < 60; i++) p.step(STEP, inp({ z: 1 })); p.step(STEP, inp({ z: 1, dash: true })); for (let i = 0; i < 80; i++) p.step(STEP, inp()); assert.ok(m === 1 && p.z < 3 && p.ground); console.log('  ✓ 扑线轮只触发一次，并被弹回来'); }
}
console.log('全部通过');
