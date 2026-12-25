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
{ // 蹲下
  const [, p] = mk(); settle(p); for (let i = 0; i < 60; i++) p.step(STEP, inp({ z: 1 })); const z0 = p.z; for (let i = 0; i < 20; i++) p.step(STEP, inp({ z: 1, crouch: true })); assert.ok(p.crouch && p.z - z0 < 1); for (let i = 0; i < 60; i++) p.step(STEP, inp({ z: 1, crouch: true })); near(p.speed, TUNE.crouchV, 0.01, '蹲着挪步的速度');
  p.step(STEP, inp()); assert.ok(!p.crouch); p.step(STEP, inp({ crouch: true })); p.events.length = 0; p.step(STEP, inp({ jump: true, hold: true, crouch: true })); let top = 0; while (!p.ground) { p.step(STEP, inp({ hold: true, crouch: true })); top = Math.max(top, p.y); } near(top, TUNE.jumpH, 0.08, '蹲着起跳和平时一样高'); assert.ok(!p.events.some(e => e.type === 'curl') && p.events.some(e => e.type === 'land')); console.log('  ✓ 按着蹲键起跳不会误触棉花墩');
  const slab = () => new Collider({ y: 2.25, h: 1, z: 4, hx: 3, hz: 1.5 }); // 离地 1.25 米的矮缝
  { const [, q] = mk(slab()); settle(q); for (let i = 0; i < 200; i++) q.step(STEP, inp({ z: 1 })); assert.ok(q.z < 2.5); const [, r] = mk(slab()); settle(r); for (let i = 0; i < 230; i++) r.step(STEP, inp({ z: 1, crouch: true })); assert.ok(r.z > 3 && r.z < 5); const x = r.z; for (let i = 0; i < 30; i++) r.step(STEP, inp({ jump: i === 5, dash: i === 9, hold: true })); assert.ok(r.crouch && r.ground && Math.abs(r.z - x) < 0.1); for (let i = 0; i < 260; i++) r.step(STEP, inp({ z: 1 })); assert.ok(!r.crouch && r.z > 5.8); console.log('  ✓ 矮缝要蹲着钻；缝里松手不会卡住，出来自己站直'); }
  { const f = slab(), [w, q] = mk(f); f.z = 0; const top = new Collider({ y: 5, h: 5, hx: 3, hz: 3 }), roof = new Collider({ y: 7.25, h: 1, hx: 3, hz: 3 }); w.colliders.push(top, roof); f.on = false; q.spawn(0, 5, 0, 0); for (let i = 0; i < 20; i++) q.step(STEP, inp({ crouch: true })); top.on = false; const a = q.x, b = q.z; for (let i = 0; i < 90; i++) q.step(STEP, inp()); assert.ok(Math.hypot(q.x - a, q.z - b) < 0.01 && q.y < 0.01 && !q.crouch); console.log('  ✓ 缝里脚下突然塌了，也不会被挤飞'); }
  { const [w, q] = mk(); w.gusts.push({ x: 0, z: 30, y: 1.8, dx: 0, dz: -1, hw: 4, hh: 6, len: 60, v: 15, k: 1 }); q.spawn(0, 0, -10, 0); for (let i = 0; i < 120; i++) q.step(STEP, inp({ z: 1, crouch: true })); assert.ok(q.vz > 0.5); console.log('  ✓ 顶着大风蹲着也能往前挪'); }
}
{ // 棉花墩
  const fallFrom = (h, o = {}) => { const [w, p] = mk(...(o.more || [])); p.skill = o.skill ?? null; o.set?.(w, p); p.spawn(o.x || 0, h, o.z || 0, 0); if (o.v) { p.vx = o.v[0]; p.vy = o.v[1]; p.vz = o.v[2]; } let t = 0, max = h, plop = null; const ev = []; for (; t < (o.t || 6); t += STEP) { if (o.tick) o.tick(w, t, p); p.step(STEP, inp({ crouch: t > (o.from || 0) && t < (o.till ?? 99), ...o.inp?.(p, t) })); max = Math.max(max, p.y); for (const e of p.events) { ev.push(e.type); if (e.type === 'plop') plop = { ...e, t }; } p.events.length = 0; if (p.ground && !o.on) break; } return { p, t, max, ev, plop, w }; };
  for (const h of [1.5, 3, 8, 25, 80]) { const r = fallFrom(h), n = fallFrom(h, { from: 99 }); assert.ok(r.plop && Math.abs(r.p.y) < 1e-9 && r.max <= h && (h < 3 || r.t < n.t + 0.2), h + '米'); console.log(`  ✓ 从 ${h} 米砸下来：${r.t.toFixed(2)} 秒落地（平时 ${n.t.toFixed(2)}），落地速度 ${r.plop.impact.toFixed(1)}`); }
  assert.ok(fallFrom(8).t < fallFrom(8, { from: 99 }).t); let r = fallFrom(0.3); assert.ok(!r.plop && r.ev.includes('land')); r = fallFrom(8, { till: 0.09 }); assert.ok(!r.ev.includes('curl')); console.log('  ✓ 贴着地或只轻点一下，不会触发');
  r = fallFrom(6, { v: [0, 8, 0] }); assert.ok(r.max < 7.6); r = fallFrom(8, { v: [0, 0, 7.6], inp: () => ({ z: 1 }) }); assert.ok(r.p.z < 2.4 && r.p.speed < 0.01); console.log('  ✓ 不会借它多跳高或多飞远，前移只有', r.p.z.toFixed(2));
  r = fallFrom(3, { on: true, t: 1, till: 0.5, inp: (p, t) => ({ z: t > 0.5 ? 1 : 0 }) }); assert.ok(r.p.z > 1 && !r.p.crouch); r = fallFrom(3, { on: true, t: 1 }); assert.ok(r.p.crouch); console.log('  ✓ 墩完坐一下就能跑，按着不放就接着蹲');
  { let q = 0; r = fallFrom(8, { till: 0.35, skill: 'glide', inp: (p, t) => ({ dash: !q && p.plop === 2 && !!(q = 1) }) }); assert.ok(r.ev.includes('dash') && !r.plop); q = 0; r = fallFrom(8, { skill: 'glide', inp: p => ({ hold: !!q, jump: !q && p.plop === 2 && !!(q = 1) }) }); assert.ok(r.ev.includes('jump2') && !r.plop); q = 0; r = fallFrom(12, { skill: 'glide', set: (w, p) => { const s = p.spawn; p.spawn = (...a) => { s.apply(p, a); p.jumps = 0; }; }, inp: p => { const j = !q && p.plop === 2; if (j) q = 1; return { hold: !!q, jump: j }; } }); assert.ok(!r.plop && r.ev.includes('land') && r.t > 1.8); console.log('  ✓ 砸到一半能用飞扑、二段跳、撑伞反悔'); }
  r = fallFrom(8, { skill: 'glide', from: 0.5, inp: () => ({ hold: true }) }); assert.ok(r.plop); console.log('  ✓ 撑着伞也能收伞砸下去');
  { const box = new Collider({ y: 4, h: 4, z: 1.75, hx: 2, hz: 1.2 }); for (const z of [0, 0.1, 0.2, 0.3, 0.4, 0.55, 0.7]) { const q = fallFrom(8, { more: [box], z, inp: () => ({ z: 1 }) }); assert.ok(q.plop && !q.ev.includes('grab') && !q.ev.includes('climb') && (Math.abs(q.p.y) < 1e-9 || Math.abs(q.p.y - 4) < 1e-9)); assert.ok(q.p.y > 1 || q.p.z <= 0.17 + 1e-6); } console.log('  ✓ 擦着台边砸：要么坐在台上，要么贴边落地，不卡不抓边'); }
  { const c = new Collider({ y: 2, hx: 1.5, hz: 1.5 }); r = fallFrom(7, { more: [c], v: [3, 0, 0], on: true, t: 2, set: (w, p) => { const s = p.spawn; p.spawn = (...a) => { s.apply(p, a); p.cx = 3; }; }, tick: () => { c.begin(); c.set(c.x + 3 * STEP, 2 + Math.sin(c.x) * 0.4, 0); } }); assert.ok(r.p.ground === c && Math.abs(r.p.x - c.x) < 0.5 && r.plop); console.log('  ✓ 跟着移动平台砸，正好坐回平台上'); }
  { const d = new Collider({ y: 1, h: 1, hx: 2, hz: 2, bounce: 20 }); r = fallFrom(8, { more: [d], t: 1.4 }); assert.ok(r.ev.includes('bounce') && !r.plop && r.ev.filter(e => e === 'curl').length === 1 && r.p.y > 5); console.log('  ✓ 砸在弹跳鼓上照常弹起，按着也不会接着砸'); }
  { const k = new Collider({ y: 1.6, h: 1.6, hx: 1, hz: 1, r: 1, soft: true }); let n = 0; k.hit = () => { n++; k.on = false; return 'pass'; }; r = fallFrom(8, { more: [k] }); assert.ok(n === 1 && r.plop && r.p.y === 0); const c = new Collider({ y: 1.6, h: 1.6, hx: 1, hz: 1, r: 1 }); let m = 0; c.hit = () => { m++; return 'bounce'; }; r = fallFrom(8, { more: [c] }); assert.ok(m === 1 && !r.plop); console.log('  ✓ 从上面砸，灰团会散、线轮转一格'); }
  { r = fallFrom(8, { set: w => w.gusts.push({ x: 0, z: -5, y: 4, dx: 0, dz: 1, hw: 4, hh: 9, len: 60, v: 12, k: 1 }) }); assert.ok(r.p.z < 1 && r.plop); const c = new Collider({ y: 3.6, h: 3.6, z: 4, hx: 3, hz: 2 }), [, p] = mk(c); p.spawn(0, 0, 0, 0); settle(p); p.step(STEP, inp({ z: 1, jump: true, hold: true })); for (let i = 0; i < 300 && !(p.ledge && p.ledge.t > 0.05); i++) p.step(STEP, inp({ z: p.ledge ? 0 : 1, hold: true })); assert.ok(p.ledge); for (let i = 0; i < 200 && !p.ground; i++) p.step(STEP, inp({ crouch: true })); assert.ok(p.ground && p.y === 0); console.log('  ✓ 大风吹不偏；挂在边上按蹲会松手'); }
}
console.log('全部通过');
