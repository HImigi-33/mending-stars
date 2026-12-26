// 第二、三关的试玩机器人：用真实物理一章一章走到底，钩环、机关和翻面都按玩家的方式去碰。第一关用 bot1.js。
// 用法（控制台）：(await import('/tools/bot.js')).run(1, 0)   第一个数 1、2 是第二、三关，第二个数 0~5 是章节；第三个参数里 falls 是允许失误几次，trip 和 from 是从存档接着走
import { BEAR } from '../js/art.js';
import { ROUTES2 } from './routes2.js';
import { ROUTES3 } from './routes3.js';
const STEP = 1 / 120, G = 30, PI = Math.PI; export const ROUTES = [null, ROUTES2, ROUTES3];
/**
 * 路线里每一步是一个对象：
 * {x,y,z,r}         走到、跳到这里站住；ph 是需要的正反面，at(p) 说什么时候翻，now 是站着也翻，hop 是一上来就跳
 * {hook, rel}       甩上这只环，朝下一步荡，rel(L,p,h) 说什么时候松手（不写就是荡到高处）
 * {key}             扑它，直到 done（或 dead）
 * {mv, when, leap}  跳到会动的落脚处；{mv, until} 站在上面跟着走
 * {mv, fix}         抽板这种来回缩的，朝它伸出来时的位置跳
 * {hop, crouch}    hop 可以是一次起跳或按时机起跳的函数，crouch 可以是布尔值或函数
 * {until}           在原地等；{flip} 翻到这一面；{drum} 被弹起来；{exit} 走进门里；{act} 做一件事
 */
export function run(idx, ch, o = {}) {
  const g = window.__g, maxT = o.maxT || 420; if (o.trip) { g.load(idx, ch, JSON.parse(JSON.stringify(o.trip))); g.going = false; if (!g.L.def.bridge) g.p.skill = g.L.def.skill; } else { g.ch = -1; g.debugGo(idx, 0, 0, 3.5, 0, ch); g.debugGo(idx, 0, 0, 3.5, 0, ch); } g.state = 'bot'; const L = g.L, p = g.p, W = (o.route || ROUTES[idx][ch])(L), log = [], at = []; if (o.at) L.spawn = { ...L.spawn, x: o.at[0], y: o.at[1], z: o.at[2] }; if (!o.trip) g.place(L.spawn); if (ch === 0 && !o.trip) { p.skill = null; if (L.giftE) L.giftE.open = false; }
  let k = o.from || 0, t = 0, falls = 0, stuck = 0, won = false, died = false, n = 0; const old = {}, stub = (q, f) => { old[q] = g[q]; g[q] = f; }; stub('puff', () => { }); stub('die', () => { died = true; }); stub('win', () => { won = true; }); stub('panel', () => { }); stub('nextChapter', () => { won = true; }); stub('cine', a => { for (const q of [].concat(a)) q.fn?.(); }); stub('talk', () => { }); stub('keep', () => { }); stub('say', () => { }); stub('vista', () => { }); stub('setSky', () => { });
  let cp = [k, g.p.x, g.p.y, g.p.z, g.phase]; const stood = L._stood = new Set(), tick = inp => { g.step(inp); t += STEP; stuck += STEP; BEAR.value.set(p.x, p.y, p.z); if ((n = (n + 1) % 2) === 0) L.update(STEP * 2, g.clock, 1); if (p.ground) stood.add(p.ground); L._k = k; o.watch?.(L, p, t, g); };
  const reach = (h, sp = Math.max(p.speed, 7)) => { const q = p.vy * p.vy + 2 * G * h; return q > 0 ? (p.vy + Math.sqrt(q)) / G * sp : -1; };
  while (t < maxT && !won && k < W.length) {
    const w = W[k], on = p.ground, inp = { x: 0, z: 0, jump: false, hold: p.vy > 0, dash: false, skill: false, target: null }; if (w.act) { w.act(L, g); k++; continue; }
    let tx = w.x, ty = w.y, tz = w.z, tg = null, mv = null, hk = null; if (w.key) { tg = w.key(L); tx = tg.x; ty = tg.y; tz = tg.z; } if (w.mv) { mv = w.mv(L); tx = mv.x + (w.dx || 0); ty = mv.y; tz = mv.z + (w.dz || 0); if (w.fix) [tx, ty, tz] = typeof w.fix === 'function' ? w.fix(L) : w.fix; if (p.ground === mv) L._last = mv; } if (w.hook) { hk = Array.isArray(w.hook) ? L.ents.find(q => q.g && Math.hypot(q.x - w.hook[0], q.y - w.hook[1], q.z - w.hook[2]) < 0.6) : w.hook(L); tx = hk.x; ty = hk.y; tz = hk.z; }
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1e-6; inp.x = dx / d; inp.z = dz / d; if (d < 1.2 && !tg && !hk) { const s = d < 0.25 ? 0 : d / 1.2; inp.x *= s; inp.z *= s; }
    if (w.ph != null && g.phase !== w.ph && (!w.at || w.at(p)) && (w.now || !on || on.phase < 0 || d < (w.near ?? 0)) && p.vy <= 9) g.flipTo(w.ph);
    let ok = false;
    if (hk) {
      if (p.hook === hk) {
        const nx = W.slice(k + 1).find(q => q.x != null || q.hook || q.mv || q.key); let q = nx; if (w.to) q = { x: w.to[0], z: w.to[1] }; else if (nx.hook) q = Array.isArray(nx.hook) ? { x: nx.hook[0], z: nx.hook[2] } : nx.hook(L); else if (nx.mv) q = nx.mv(L); else if (nx.key) q = nx.key(L);
        const ax = q.x - hk.x, az = q.z - hk.z, al = Math.hypot(ax, az) || 1; inp.x = ax / al; inp.z = az / al; const fw = ((p.x - hk.x) * ax + (p.z - hk.z) * az) / al, vf = (p.vx * ax + p.vz * az) / al, up = fw > (w.fw ?? 2.2) && p.vy > (w.vy ?? 1) && vf > 2; L._sw = { fw, vf, vy: p.vy }; if (w.still) inp.x = inp.z = 0; if (w.rel ? w.rel(L, p, hk, up) : up) { inp.jump = true; ok = true; }
      } else if (w._on) { ok = true; } // 皮筋环会自己松手
      else if (!on && p.vy < 6 && !p.ledge) { if (w.when && !w.when(L, p, hk)) { /* 等它转过来 */ } else if (g.pickHook(inp.x, inp.z) === hk) { inp.skill = true; inp.target = hk; w._on = w.auto; } }
      if (on && w.when && !w.when(L, p, hk)) { inp.x = inp.z = 0; }
    }
    if (on && !(hk && p.hook)) {
      const go = !mv || (w.when ? w.when(L, p, mv) : d < (w.leap || 7) && ty < p.y + 1.6 && ty > p.y - 4), ahead = L.world.floor(p.x + inp.x * 0.75, p.z + inp.z * 0.75, p.y + 0.3, 0.05), gap = ahead < p.y - 1.4, up = !hk && ty > p.y + 0.3 && d < 5.2 && d > 0.8, blocked = t > 1 && p.speed < 1 && d > 1.6 && Math.hypot(inp.x, inp.z) > 0.5;
      if (tg && p.y > ty + 0.9 && d < 1.6) { inp.x = d > 0.05 ? -dx / d : 1; inp.z = d > 0.05 ? -dz / d : 0; } else if (w.until && d < 1.1 && !(mv && p.ground !== mv)) inp.x = inp.z = 0; else if (mv && on === mv) { if (w.until) inp.x = inp.z = 0; } else if (tg && tg.cool > -0.2) { inp.x *= d < 2 ? -1 : 0; inp.z *= d < 2 ? -1 : 0; } else if (tg && d < 3 && Math.abs(ty - p.y) < 1.2 && p.dashCd <= 0) inp.dash = true;
      else if ((gap || w.wait) && !go || hk && w.when && !w.when(L, p, hk)) inp.x = inp.z = 0; else if (gap && (hk || ty > p.y - (w.deep ? 99 : 9)) || up && !tg && go || blocked && t % 0.5 < STEP) inp.jump = true;
      if (hk && !gap && Math.hypot(tx - p.x, tz - p.z) < (w.leap || 5) && !(w.when && !w.when(L, p, hk))) inp.jump = true;
    } else if (!on && !p.hook) {
      if (p.vy > 0) inp.hold = true; const h = p.y - ty, need = d - (w.r || 1) * 0.8; if (hk) { if (p.vy < 0 && g.pickHook(inp.x, inp.z) !== hk && !(w.when && !w.when(L, p, hk))) { if (p.jumps > 0) inp.jump = true; else if (p.dashes > 0) inp.dash = true; } if (w.when && !w.when(L, p, hk)) { inp.x *= 0.2; inp.z *= 0.2; } } else if (p.vy < 1 && h < 14 && reach(h) < need) { if (p.jumps > 0) inp.jump = true; else if (p.dashes > 0 && d > 2.5) inp.dash = true; } if (tg && d < 3 && Math.abs(h) < 1 && p.dashes > 0 && !(tg.cool > -0.2)) inp.dash = true;
    }
    if (on && w.hop) { if (typeof w.hop === 'function') inp.jump ||= w.hop(L, p); else { inp.jump = true; w.hop = 0; } }
    inp.crouch = typeof w.crouch === 'function' ? w.crouch(L, p) : !!w.crouch;
    if (inp.jump) inp.hold = true; tick(inp);
    if (tg) ok = tg.dead || tg.done; else if (hk) { /* 上面已经判断 */ } else if (w.until) ok = w.until(L, p, g) && (d < 1.6 || !!mv); else if (w.exit) ok = false; else if (w.drum) ok = p.vy > 14; else if (w.pass) ok = d < w.r; else ok = d < (w.r || 1.2) && p.ground && Math.abs(p.y - ty) < (mv ? 1.2 : 0.9) && (!mv || p.ground === mv);
    if (ok) { at.push(`${k}:${t.toFixed(1)}`); k++; stuck = 0; if (p.ground && !p.ground.ent && p.ground.phase < 0) cp = [k, p.x, p.y, p.z, g.phase]; }
    if (died || stuck > (w.t || 20)) { falls++; const f = q => q?.toFixed?.(1); log.push(`✗ 第${k}步 ${hk ? '环' : mv ? '动' : tg ? '扑' : ''}(${[tx, ty, tz].map(f)}) ${died ? '掉落' : '卡住'} 在 ${[p.x, p.y, p.z].map(f)} v ${[p.vx, p.vy, p.vz].map(f)} ${p.hook ? '挂着 ' + JSON.stringify(L._sw, (a, b) => typeof b === 'number' ? +b.toFixed(1) : b) : ''}${p.ledge ? '挂边' + p.ledge.c.y : ''}${p.ground ? '站' + f(p.ground.y) : ''} 面${g.phase}`); died = false; stuck = 0; if (falls > (o.falls ?? 0)) break; k = cp[0]; W.forEach(q => { q._on = false; }); p.spawn(cp[1], cp[2] + 0.05, cp[3], PI); L.respawned(); if (g.phase !== cp[4]) g.flipTo(cp[4]); }
  }
  for (const q in old) g[q] = old[q]; g.state = 'play'; g.input.enabled = true; const miss = [...new Set(L.btns.filter(b => !b.w && b.fy != null).map(b => L.world.colliders.filter(c => { const lx = c.lx(b.x, b.z), lz = c.lz(b.x, b.z); return c.sdf(lx, lz) <= 0 && Math.abs(c.top(lx, lz) - b.fy) < 0.05; })).filter(cs => cs.length && !cs.some(c => stood.has(c))).map(cs => `${cs[0].x.toFixed(0)},${cs[0].y.toFixed(0)},${cs[0].z.toFixed(0)}`))];
  return { 关: idx + 1, 章: ch + 1, 通关: won, 用时: +t.toFixed(1), 失误: falls, 纽扣: `${g.got.btn}/${L.totalButtons}`, 停在: k + '/' + W.length, 星星: g.got.stars.map(q => q ? 1 : 0).join(''), 没踩到的纽扣台: miss, log, at: at.join(' ') };
}
