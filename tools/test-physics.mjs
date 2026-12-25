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
  assert.ok(r1 > 6 && r2 > 10 && r3 > 15 && h2 > 4.4);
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
console.log('全部通过');
