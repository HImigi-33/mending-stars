// 物理与手感。不依赖渲染，固定 120Hz 步长，可在 Node 里单独测试。
//
// 原则：空中只有恒定重力，起跳/二段跳/飞扑都是一次性冲量，
// 所以轨迹始终是真正的抛物线；离开移动平台时会带走平台的速度。

export const STEP = 1 / 120;

export const TUNE = {
  gravity: 30,
  run: 7.6,
  jumpH: 2.55,        // 一段跳高度（米）
  jump2H: 2.05,       // 二段跳再升高度
  groundAcc: 80, groundTurn: 130, groundStop: 90,   // 松手约 0.3 米就站住
  airAcc: 42, airSide: 24, airStop: 15,             // 空中：转向时压掉侧滑；松手会收住
  airDrag: 5,                                       // 超过跑速的部分（荡钩索）慢慢衰减
  dashV: 14.5, dashT: 0.17, dashUp: 2.6, dashG: 0.35, dashStop: 55, // 短促一扑，约 4 米，之后回到跑速
  slideStop: 45,
  grabLo: 0.34, grabHi: 1.4, reach: 0.24,           // 脚底到平台边缘的高度差在这个范围内就够得着
  hangY: 1.0, hangR: 0.6, inset: 0.42, hangT: 0.1, climbT: 0.4,
  coyote: 0.1, buffer: 0.13,
  cutGravity: 1.9,    // 提前松开跳跃键时，上升段重力倍率（小跳）
  fallMax: 30,
  glideFall: 2.3,
  crouchV: 2.6, crouchH: 1.1,                       // 蹲着挪步的速度、蹲下后的身高
  plopHold: 0.12, plopWind: 0.16, plopV: 21, plopSide: 2.4, plopRest: 0.24, // 棉花墩：空中按住多久才算数、团起来停一下、往下砸的初速、能挪多快、墩完坐多久
  radius: 0.38, height: 1.45, step: 0.34,
};
const vFor = h => Math.sqrt(2 * TUNE.gravity * h);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** 圆角矩形柱体。(x,y,z) 是顶面中心，h 是厚度；顶面可以倾斜(sx,sz)或隆起(dome)。 */
export class Collider {
  constructor(o) {
    this.x = this.y = this.z = 0; this.hx = this.hz = 1; this.r = 0.3; this.h = 1; this.yaw = 0;
    this.sx = this.sz = 0; this.dome = 0; this.phase = -1; this.on = true; this.cam = false; this.bounce = 0;
    Object.assign(this, o);
    this.r = Math.min(this.r, this.hx, this.hz);
    this.br = Math.hypot(this.hx, this.hz);
    this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw);
    this.begin();
  }
  begin() { this.px = this.x; this.py = this.y; this.pz = this.z; this.pyaw = this.yaw; }
  set(x, y, z, yaw = this.yaw) {
    this.x = x; this.y = y; this.z = z;
    if (yaw !== this.yaw) { this.yaw = yaw; this.c = Math.cos(yaw); this.s = Math.sin(yaw); }
  }
  lx(wx, wz) { return this.c * (wx - this.x) - this.s * (wz - this.z); }
  lz(wx, wz) { return this.s * (wx - this.x) + this.c * (wz - this.z); }
  /** 局部坐标里离哪条边最近，返回朝外的法线 */
  side(lx, lz) {
    const qx = Math.abs(lx) - this.hx + this.r, qz = Math.abs(lz) - this.hz + this.r, sx = lx < 0 ? -1 : 1, sz = lz < 0 ? -1 : 1, ox = Math.max(qx, 0), oz = Math.max(qz, 0), ol = Math.hypot(ox, oz);
    return ol > 1e-6 ? [ox / ol * sx, oz / ol * sz] : qx > qz ? [sx, 0] : [0, sz];
  }
  sdf(lx, lz) {
    const qx = Math.abs(lx) - this.hx + this.r, qz = Math.abs(lz) - this.hz + this.r;
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - this.r;
  }
  top(lx, lz) {
    lx = clamp(lx, -this.hx, this.hx); lz = clamp(lz, -this.hz, this.hz);
    let y = this.y + this.sx * lx + this.sz * lz;
    if (this.dome) y += this.dome * Math.max(0, 1 - (lx / this.hx) ** 2 - (lz / this.hz) ** 2);
    return y;
  }
  /** 平台上一点在这一步里的位移 */
  delta(wx, wz, out) {
    const pc = Math.cos(this.pyaw), ps = Math.sin(this.pyaw), dx = wx - this.px, dz = wz - this.pz;
    const lx = pc * dx - ps * dz, lz = ps * dx + pc * dz;
    out.x = this.x + this.c * lx + this.s * lz - wx;
    out.z = this.z - this.s * lx + this.c * lz - wz;
    out.y = this.y - this.py; out.yaw = this.yaw - this.pyaw;
    return out;
  }
}

export class World {
  constructor() { this.colliders = []; this.winds = []; this.gusts = []; this.hooks = []; this.phase = 0; }
  /** 横着吹的风：把 (x,y,z) 处所有气流加起来。k 是强度，y 是风道中线，lift 表示能把伞托在中线上 */
  blow(x, y, z, o) {
    o.x = o.z = o.k = 0; o.lift = false; let lk = 0;
    for (const g of this.gusts) {
      if (!(g.k > 0.01)) continue; const dx = x - g.x, dz = z - g.z;
      if (g.ring) { // 绕着圆心打转的风：顺着圈推，再往圈中间收一点
        const d = Math.hypot(dx, dz) || 1, e = g.ring - d; if (Math.abs(e) > g.hw || y < g.y - g.hh * 1.5 || y > g.y + g.hh) continue; const u = dx / d, w = dz / d, q = e * 1.1 - g.v * g.v / g.ring * 0.22; o.x += (w * g.dir * g.v + u * q) * g.k; o.z += (-u * g.dir * g.v + w * q) * g.k; if (g.k > o.k) o.k = g.k; if (g.k > lk) { lk = g.k; o.y = g.y; o.lift = true; } continue;
      }
      const a = dx * g.dx + dz * g.dz; if (a < 0 || a > g.len || Math.abs(dx * g.dz - dz * g.dx) > g.hw) continue;
      const c = g.y + a * (g.slope || 0); if (y < c - g.hh * (g.lift ? 1.5 : 1) || y > c + g.hh) continue; if (g.shade && g.shade.some(s => s.a > 0 && a > s.a && a < s.a + s.len && Math.abs(dx * g.dz - dz * g.dx - s.c) < s.hw && y < s.y)) continue; const f = g.k * Math.min(1, (g.len - a) / 2 + 0.2);
      o.x += g.dx * g.v * f; o.z += g.dz * g.v * f; if (f > o.k) o.k = f; if (g.lift && f > lk) { lk = f; o.y = c; o.lift = true; }
    }
    return o;
  }
  solid(c) { return c.on && (c.phase < 0 || c.phase === this.phase); }
  /** 脚下最近的地面高度（用来画落点影子） */
  floor(x, z, y, pad = 0) {
    let best = -Infinity;
    for (const c of this.colliders) {
      if (!this.solid(c)) continue;
      const dx = x - c.x, dz = z - c.z, R = c.br + pad;
      if (dx * dx + dz * dz > R * R) continue;
      const lx = c.lx(x, z), lz = c.lz(x, z);
      if (c.sdf(lx, lz) > pad) continue;
      const t = c.top(lx, lz);
      if (t <= y + 0.4 && t > best) best = t;
    }
    return best;
  }
  /** 镜头避障：从 a 指向 b 能走多远（0..1） */
  sight(ax, ay, az, bx, by, bz, pad = 0.3) {
    const len = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(6, Math.ceil(len / 0.35));
    const near = this.colliders.filter(c => c.cam && this.solid(c) && Math.hypot(c.x - ax, c.z - az) < c.br + len + 1);
    if (!near.length) return 1;
    for (let i = 1; i <= n; i++) {
      const k = i / n, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, z = az + (bz - az) * k;
      for (const c of near) {
        if (y > c.y + pad || y < c.y - c.h - pad) continue;
        if (c.sdf(c.lx(x, z), c.lz(x, z)) < pad) return Math.max(0.12, (i - 1) / n);
      }
    }
    return 1;
  }
}

export class Player {
  constructor(world) {
    this.world = world; this.events = []; this.skill = null;
    this.d = { x: 0, y: 0, z: 0, yaw: 0 }; this.b = { x: 0, z: 0, k: 0, y: 0, lift: false };
    this.spawn(0, 0, 0, Math.PI);
  }
  spawn(x, y, z, yaw) {
    this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; this.yaw = yaw;
    this.pvx = this.pvy = this.pvz = 0;         // 所站平台的速度
    this.ground = null; this.air = 0; this.coyote = 0; this.buf = 0;
    this.jumps = 1; this.dashes = 1; this.dashCd = 0;
    this.dive = false; this.slide = 0; this.rising = false; this.cut = false;
    this.glide = false; this.hook = null; this.rope = 0; this.lock = 0; this.apex = y;
    this.inWind = false; this.cx = this.cz = this.gx = this.gz = 0; this.b.k = 0; this.dashT = 0; this.dashEnd = 0; this.ledge = null; this.grabCd = 0;
    this.crouch = false; this.crKey = false;    // 正蹲着；蹲键上一步是不是按着
    this.plop = 0; this.plopT = 0; this.plopY = y; this.arm = -1; this.rest = 0; // 棉花墩：1 团起来 2 往下砸；arm 是空中按住蹲键的时间，没在按是 -1
  }
  emit(type, data) { this.events.push({ type, ...data }); }
  get speed() { return Math.hypot(this.vx, this.vz); }

  leave() { // 离地：把平台速度并入自身（惯性）
    if (!this.ground) return;
    this.vx += this.pvx; this.vz += this.pvz; this.vy += Math.max(0, this.pvy); this.cx = this.pvx; this.cz = this.pvz; this.gx = this.gz = 0;
    this.ground = null;
  }
  refresh() { this.jumps = 1; this.dashes = 1; }
  /** 现在这个位置，头顶够不够站直（身高 h） */
  fits(h = TUNE.height) {
    for (const c of this.world.colliders) {
      const bot = c.y - c.h; if (!this.world.solid(c) || bot >= this.y + h || bot < this.y + 0.4) continue;
      const dx = this.x - c.x, dz = this.z - c.z, br = c.br + TUNE.radius; if (dx * dx + dz * dz > br * br) continue;
      if (c.sdf(c.lx(this.x, this.z), c.lz(this.x, this.z)) < TUNE.radius * 0.7) return false;
    } return true;
  }

  step(dt, inp) {
    const T = TUNE, w = this.world;
    this.dashCd -= dt; this.lock -= dt; this.grabCd -= dt;
    this.buf = inp.jump ? T.buffer : this.buf - dt;
    let ix = inp.x, iz = inp.z;
    if (this.lock > 0) { ix *= 0.05; iz *= 0.05; }
    if (this.rest > 0) { this.rest -= dt; ix = iz = 0; if (!this.ground) this.rest = 0; }
    const mag = Math.min(1, Math.hypot(ix, iz));
    // 蹲键：要在空中重新按下才会开始蓄棉花墩，蹲着跳起来或走下边缘都不会误触
    const duck = !!inp.crouch, tap = duck && !this.crKey; this.crKey = duck;
    if (tap && this.ledge && !this.ledge.up) this.drop();
    if (!duck || this.ground || this.hook || this.ledge) this.arm = -1; else if (tap) this.arm = 0;
    if (this.ledge && this.onLedge(dt, inp, ix, iz, mag)) return;

    // —— 随平台移动 ——
    const g = this.ground;
    if (g) {
      if (!w.solid(g)) { this.leave(); this.coyote = T.coyote; }
      else {
        const d = g.delta(this.x, this.z, this.d); if (Math.abs(d.x) + Math.abs(d.z) > 2) d.x = d.y = d.z = 0; // 平台瞬移（读档摆机关）时不带人，免得把人甩飞
        this.x += d.x; this.z += d.z; this.y += d.y; this.yaw += d.yaw;
        this.pvx = d.x / dt; this.pvy = d.y / dt; this.pvz = d.z / dt;
      }
    }

    // —— 蹲下：松开键就站起来，头顶太矮就先蹲着 ——
    { const was = this.crouch; this.crouch = duck && !!this.ground || was && !this.fits(); if (this.ground && was !== this.crouch) this.emit(this.crouch ? 'crouch' : 'stand'); }
    // —— 棉花墩：空中按住蹲键，先团成一团停一下，再一屁股砸下去 ——
    if (this.arm >= 0 && !this.plop && this.lock <= 0 && (this.arm += dt) >= T.plopHold) {
      this.plop = 1; this.plopT = 0; this.arm = -1; this.dive = this.glide = this.rising = this.cut = false; this.dashT = 0; this.emit('curl');
    } else if (this.plop === 1 && (this.plopT += dt) >= T.plopWind) { this.plop = 2; this.plopY = this.y; this.vy = -T.plopV; this.emit('drop'); }

    // —— 横风：撑着伞会被整个带走，收起伞只是轻轻推一下；离开风道后慢慢散掉 ——
    const B = w.blow(this.x, this.y + 0.7, this.z, this.b);
    if (!this.ground && !this.hook) {
      const f = this.plop ? 0.06 : this.glide ? 1 : 0.3, k = Math.min(1, dt * (this.plop ? 14 : B.k > 0.01 ? this.glide ? 4.5 : 3 : 1.6)), ax = (B.x * f - this.gx) * k, az = (B.z * f - this.gz) * k;
      this.gx += ax; this.gz += az; this.vx += ax; this.vz += az; this.cx += ax; this.cz += az;
    }

    // —— 水平控制 ——
    if (this.hook) { this.vx += ix * 15 * dt; this.vz += iz * 15 * dt; }
    else if (this.ground) {
      if (this.slide > 0) {
        this.slide -= dt;
        const s = this.speed, k = s > 0 ? Math.max(0, s - T.slideStop * dt) / s : 0;
        this.vx = this.vx * k + ix * 12 * dt; this.vz = this.vz * k + iz * 12 * dt;
        if (s < 5) this.slide = 0;
      } else {
        const v = this.crouch ? T.crouchV : T.run, bf = 0.3 * mag * v / T.run, tx = ix * v + B.x * bf, tz = iz * v + B.z * bf, dx = tx - this.vx, dz = tz - this.vz, dl = Math.hypot(dx, dz);
        const a = this.crouch ? T.slideStop : mag < 0.05 ? T.groundStop : (this.vx * ix + this.vz * iz < 0 ? T.groundTurn : T.groundAcc);
        const k = dl > 0 ? Math.min(1, a * dt / dl) : 0;
        this.vx += dx * k; this.vz += dz * k;
      }
    } else {
      // 都相对“起跳时带走的平台速度”来算，这样从移动平台上原地跳还会落回原处
      let rx = this.vx - this.cx, rz = this.vz - this.cz; const before = Math.hypot(rx, rz); this.dashT -= dt;
      if (this.plop) { // 团起来时横着的速度很快收住，砸下去的路上只能小小地挪一点
        if (this.plop === 1) { const k = Math.exp(-16 * dt); rx *= k; rz *= k; }
        else { const tx = ix * T.plopSide - rx, tz = iz * T.plopSide - rz, l = Math.hypot(tx, tz), k = l > 0 ? Math.min(1, 20 * dt / l) : 0; rx += tx * k; rz += tz * k; }
      } else if (this.dive && this.dashT > 0) { /* 扑出去的一瞬间方向不变 */ }
      else {
        const over = this.dive && before > this.dashEnd ? T.dashStop : T.airDrag;
        if (mag > 0.05) {
          const ux = ix / mag, uz = iz / mag, a = this.dive ? T.airAcc * 0.6 : T.airAcc, al = rx * ux + rz * uz; let sx = rx - ux * al, sz = rz - uz * al; const sl = Math.hypot(sx, sz), k = sl > 0 ? Math.max(0, sl - T.airSide * dt) / sl : 0;
          rx = ux * al + sx * k + ix * a * dt; rz = uz * al + sz * k + iz * a * dt;
          const cap = Math.max(T.run * mag, before > T.run ? before - over * dt : before), s = Math.hypot(rx, rz); if (s > cap) { rx *= cap / s; rz *= cap / s; }
        } else if (before > 0) { const k = Math.max(0, before - (before > T.run * 1.1 ? over : T.airStop) * dt) / before; rx *= k; rz *= k; }
      }
      this.vx = rx + this.cx; this.vz = rz + this.cz;
    }
    if (mag > 0.05 && !this.dive && this.slide <= 0) {
      const want = Math.atan2(ix, iz); let e = want - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e));
      this.yaw += e * Math.min(1, dt * (this.ground ? 18 : 10));
    }

    // —— 跳跃 ——
    this.coyote = this.ground ? T.coyote : this.coyote - dt;
    const low = this.crouch && (this.buf > 0 || inp.dash) && !this.fits(); // 头顶压着东西，跳不起来也扑不出去
    if (low) this.buf = 0;
    if (this.buf > 0) {
      if (this.hook) { this.buf = 0; this.release(true); }
      else if (this.ground || this.coyote > 0) {
        this.leave();
        this.vy = Math.max(this.vy, 0) * 0.6 + vFor(T.jumpH);
        this.buf = 0; this.coyote = 0; this.jumps = 1; this.rising = true; this.cut = false; this.dive = false; this.slide = 0; this.rest = 0; this.crouch = false;
        this.emit('jump');
      } else if (this.jumps > 0 && inp.jump) {
        this.jumps--; this.buf = 0; this.plop = 0; this.arm = -1; this.vy = vFor(T.jump2H); this.rising = true; this.cut = false; this.dive = false; this.glide = false; if (!(this.dashEnd > T.run)) this.dashEnd = T.run;
        if (mag > 0.3) { // 二段跳可以在空中改一次方向
          const s = Math.max(Math.min(this.speed, Math.max(T.run, this.dashEnd)), T.run * 0.75 * mag); this.vx = this.vx * 0.35 + ix / mag * s * 0.65; this.vz = this.vz * 0.35 + iz / mag * s * 0.65;
        }
        this.emit('jump2');
      } else if (this.plop === 2 && inp.jump && this.skill === 'glide') this.plop = 0; // 砸到一半反悔：再按一次就撑开伞
    }
    // —— 飞扑 ——
    if (inp.dash && this.dashes > 0 && this.dashCd <= 0 && !low) {
      if (this.hook) this.release(false);
      let dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
      if (mag > 0.2) { dx = ix / mag; dz = iz / mag; }
      this.leave();
      const along = (this.vx - this.cx) * dx + (this.vz - this.cz) * dz, v = Math.max(T.dashV, Math.min(along, 17)); this.dashT = T.dashT; this.dashEnd = Math.max(T.run, Math.min(along * 0.92, 16));
      this.vx = dx * v + this.cx; this.vz = dz * v + this.cz; this.vy = T.dashUp; this.yaw = Math.atan2(dx, dz);
      this.dashes--; this.dashCd = 0.35; this.dive = true; this.rising = false; this.coyote = 0; this.slide = 0; this.glide = false; this.plop = 0; this.arm = -1; this.rest = 0; this.crouch = false;
      this.emit('dash');
    }
    // —— 关卡技能：毛线钩索 ——
    if (this.skill === 'hook' && inp.skill) {
      if (this.hook && !inp.target) this.release(false);
      else if (inp.target) {
        const h = inp.target; this.leave(); this.cx = this.cz = this.gx = this.gz = 0; this.hook = h; this.plop = 0; this.arm = -1; this.crouch = false; this.rest = 0; this.dive = false; this.slide = 0; this.glide = false;
        const L = Math.hypot(h.x - this.x, h.y - this.y - 1.1, h.z - this.z);
        this.rope = L; this.ropeGoal = clamp(L * 0.82, 4, 7.5); this.hookT = 0;
        const hx = h.x - this.x, hz = h.z - this.z, hl = Math.hypot(hx, hz) || 1;
        this.vx += hx / hl * 3.2; this.vz += hz / hl * 3.2;
        this.emit('hook');
      }
    }

    // —— 重力 ——
    this.glide = false; this.inWind = false;
    if (!this.ground) {
      let grav = this.dive && this.dashT > 0 ? T.gravity * T.dashG : T.gravity;
      if (this.rising) {
        if (!inp.hold) this.cut = true;
        if (this.vy <= 0) this.rising = false; else if (this.cut) grav *= T.cutGravity;
      }
      if (this.plop === 1) this.vy *= Math.exp(-34 * dt); else this.vy -= grav * dt;
      if (this.skill === 'glide' && inp.hold && !this.hook && !this.plop && (this.vy < 0.5 || this.windT > 0)) {
        this.glide = true; this.dive = false; this.cut = false; this.rising = false;
        let lift = 0;
        for (const q of w.winds) if ((q.k ?? 1) > 0.05 && this.y > q.y0 && this.y < q.y1 && Math.hypot(this.x - q.x, this.z - q.z) < q.r) lift = Math.max(lift, q.v * (q.k ?? 1) * Math.min(1, (q.y1 - this.y) / 3 + 0.12));
        if (lift > 0) { this.inWind = true; this.windT = 0.25; this.vy += (T.gravity + 26) * dt; if (this.vy > lift) this.vy = Math.max(lift, this.vy - 60 * dt); this.jumps = 1; this.dashes = 1; }
        else if (B.lift && B.k > 0.15) { this.inWind = true; this.windT = 0.25; const t = clamp((B.y - 0.7 - this.y) * 1.5, -2.6, 6.5); this.vy += T.gravity * dt; this.vy += (t - this.vy) * Math.min(1, dt * 5 * B.k); this.jumps = 1; this.dashes = 1; }
        else { const F = T.glideFall * (1 - 0.72 * Math.min(1, B.k)); this.windT -= dt; if (this.vy < -F) this.vy = Math.min(-F, this.vy + 75 * dt); }
      } else this.windT = 0;
      if (this.vy < -T.fallMax) this.vy = -T.fallMax;
    }

    // —— 移动 ——
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    if (this.hook) this.swing(dt);
    this.collide(dt);
    if (!this.ground && !this.hook && !this.inWind && !this.plop && this.arm < 0 && !this.crouch && this.lock <= 0 && this.grabCd <= 0 && this.vy <= 2 && mag > 0.3) this.grab(ix / mag, iz / mag);
    if (this.ground) { this.air = 0; this.apex = this.y; } else { this.air += dt; this.apex = Math.max(this.apex, this.y); }
  }

  // ---------- 抓边与攀爬 ----------
  /** 身体在 (x,y,z) 会不会卡进别的东西 */
  clear(x, y, z, skip) {
    const T = TUNE; for (const c of this.world.colliders) {
      if (c === skip || !this.world.solid(c)) continue; const dx = x - c.x, dz = z - c.z, br = c.br + T.radius; if (dx * dx + dz * dz > br * br) continue;
      const lx = c.lx(x, z), lz = c.lz(x, z); if (c.sdf(lx, lz) < T.radius * 0.7 && y + 0.36 < c.top(lx, lz) && y + T.height * 0.9 > c.y - c.h) return false;
    } return true;
  }
  /** 朝着平台跳、差一点没上去时，伸手抓住边缘 */
  grab(ux, uz) {
    const T = TUNE, w = this.world; let best = null, bs = 1e9;
    for (const c of w.colliders) {
      if (!w.solid(c) || c.bounce || c.noGrab || c.hit || Math.min(c.hx, c.hz) < 0.45) continue;
      const dx = this.x - c.x, dz = this.z - c.z, br = c.br + T.radius + T.reach; if (dx * dx + dz * dz > br * br) continue;
      const lx = c.lx(this.x, this.z), lz = c.lz(this.x, this.z), d = c.sdf(lx, lz); if (d < -0.1 || d > T.radius + T.reach) continue;
      const [nx, nz] = c.side(lx, lz), wx = c.c * nx + c.s * nz, wz = -c.s * nx + c.c * nz; if (-(ux * wx + uz * wz) < 0.5) continue;
      const ex = lx - nx * d, ez = lz - nz * d, tx = ex - nx * T.inset, tz = ez - nz * T.inset, top = c.top(tx, tz), rise = top - this.y;
      if (rise < T.grabLo || rise > T.grabHi || (this.vy > 0 && this.vy * this.vy / (2 * T.gravity) > rise)) continue; // 自己跳得上去就不抢
      if (c.sdf(tx, tz) > -0.12 || !this.clear(c.x + c.c * tx + c.s * tz, top, c.z - c.s * tx + c.c * tz, c)) continue;
      if (d < bs) { bs = d; best = { c, ex, ez, nx, nz, t: 0, u: 0, up: rise < T.hangY - 0.12, y0: this.y - c.y, d0: Math.max(d, 0), T: rise < T.hangY - 0.12 ? 0.16 + rise * 0.22 : T.climbT, away: 0 }; }
    }
    if (!best) return; this.ledge = best; this.vx = this.vy = this.vz = 0; this.cx = this.cz = this.gx = this.gz = 0; this.dive = false; this.slide = 0; this.glide = false; this.rising = false; this.dashT = 0; this.refresh(); this.emit(best.up ? 'climb' : 'grab');
  }
  drop(cd = 0.35) { this.ledge = null; this.grabCd = cd; this.coyote = 0; }
  /** 挂着 → 继续往前推（或按跳）就翻上去；往回拉就松手；挂着往外跳可以蹬墙跳开 */
  onLedge(dt, inp, ix, iz, mag) {
    const T = TUNE, L = this.ledge, c = L.c; if (!this.world.solid(c)) { this.drop(); return false; }
    if (inp.skill && inp.target && this.skill === 'hook') { this.drop(); return false; }
    const wx = c.c * L.nx + c.s * L.nz, wz = -c.s * L.nx + c.c * L.nz, X = c.x + c.c * L.ex + c.s * L.ez, Z = c.z - c.s * L.ex + c.c * L.ez, into = -(ix * wx + iz * wz); L.t += dt; this.air += dt;
    const e = Math.atan2(-wx, -wz) - this.yaw; this.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 20);
    const top = c.top(L.ex - L.nx * T.inset, L.ez - L.nz * T.inset);
    if (!L.up) {
      const k = Math.min(1, L.t / 0.09), s = k * k * (3 - 2 * k), y1 = top - T.hangY, y0 = L.y0 + c.y, r = L.d0 + (T.hangR - L.d0) * s; this.x = X + wx * r; this.z = Z + wz * r; this.y = y0 + (y1 - y0) * s;
      if (inp.jump && into < -0.35) { this.drop(0.25); this.buf = 0; this.vx = wx * T.run * 0.85; this.vz = wz * T.run * 0.85; this.vy = vFor(T.jump2H); this.rising = true; this.cut = false; this.emit('jump'); return true; }
      L.away = into < -0.5 ? L.away + dt : 0; if (L.away > 0.1) { this.drop(); return true; }
      if (L.t >= T.hangT && (inp.jump || this.buf > 0 || into > 0.35)) { this.buf = 0; L.up = true; L.u = 0; L.y0 = this.y - c.y; L.d0 = T.hangR; this.emit('climb'); }
      return true;
    }
    L.u = Math.min(1, L.u + dt / L.T); const u = L.u, h = Math.min(1, u / 0.66), v = Math.max(0, (u - 0.38) / 0.62), sy = 1 - (1 - h) ** 2, sr = v * v * (3 - 2 * v), y0 = L.y0 + c.y, r = L.d0 + (-T.inset - L.d0) * sr;
    this.x = X + wx * r; this.z = Z + wz * r; this.y = y0 + (top - y0) * sy;
    if (u >= 1) { this.ledge = null; this.grabCd = 0.1; this.y = top; this.ground = c; this.pvx = this.pvy = this.pvz = 0; const f = Math.max(0, into) * T.run * 0.7; this.vx = -wx * f; this.vz = -wz * f; this.air = 0; this.apex = this.y; this.emit('up'); c.onLand?.(this); }
    return true;
  }

  swing(dt) { // 单摆：只约束绳长，去掉沿绳向外的速度分量
    const h = this.hook; this.hookT += dt;
    if (this.rope > this.ropeGoal) this.rope = Math.max(this.ropeGoal, this.rope - 9 * dt);
    let dx = this.x - h.x, dy = this.y + 1.1 - h.y, dz = this.z - h.z; const d = Math.hypot(dx, dy, dz) || 1;
    if (d > this.rope) {
      dx /= d; dy /= d; dz /= d;
      this.x = h.x + dx * this.rope; this.y = h.y + dy * this.rope - 1.1; this.z = h.z + dz * this.rope;
      const vr = this.vx * dx + this.vy * dy + this.vz * dz;
      if (vr > 0) { this.vx -= vr * dx; this.vy -= vr * dy; this.vz -= vr * dz; }
    }
    const s = Math.hypot(this.vx, this.vy, this.vz); if (s > 17) { const k = 17 / s; this.vx *= k; this.vy *= k; this.vz *= k; }
  }
  release(boost) {
    this.hook = null; this.refresh(); this.rising = false;
    if (boost) { this.vy = Math.max(this.vy, 0) * 0.8 + 8.5; this.vx *= 1.06; this.vz *= 1.06; }
    this.emit('unhook');
  }

  collide(dt) {
    const T = TUNE, R = T.radius, H = this.crouch ? T.crouchH : T.height, w = this.world, foot = R * 0.6;
    const was = this.ground, falling = was ? true : this.vy <= 0.01;
    for (let pass = 0; pass < 2; pass++) for (const c of w.colliders) {
      if (!w.solid(c)) continue;
      const ddx = this.x - c.x, ddz = this.z - c.z, br = c.br + R;
      if (ddx * ddx + ddz * ddz > br * br) continue;
      const lx = c.lx(this.x, this.z), lz = c.lz(this.x, this.z), d = c.sdf(lx, lz);
      if (d >= R) continue;
      const top = c.top(lx, lz), bot = c.y - c.h;
      if (this.y >= top - T.step - Math.max(0, (c.y - c.py) - this.vy * dt) || this.y + H <= bot) continue;
      if (c.hit && this.dive && this.strike(c, lx, lz)) continue;
      const into = this.y + H - bot;
      if (this.vy > 0 && d < -0.22 && into < 0.4 + this.vy * dt) { this.y = bot - H; this.vy = 0; this.rising = false; this.emit('bonk'); continue; }
      // 侧面：沿最近的边推出去，只去掉朝墙的速度
      const [nx, nz] = c.side(lx, lz);
      const wx = c.c * nx + c.s * nz, wz = -c.s * nx + c.c * nz;
      this.x += wx * (R - d); this.z += wz * (R - d);
      const vn = this.vx * wx + this.vz * wz; if (vn < 0) { this.vx -= vn * wx; this.vz -= vn * wz; }
    }
    // 地面
    let best = null, by = -Infinity;
    if (falling) for (const c of w.colliders) {
      if (!w.solid(c)) continue;
      const ddx = this.x - c.x, ddz = this.z - c.z, br = c.br + R;
      if (ddx * ddx + ddz * ddz > br * br) continue;
      const lx = c.lx(this.x, this.z), lz = c.lz(this.x, this.z);
      if (c.sdf(lx, lz) > foot || !c.on) continue;
      const t = c.top(lx, lz), up = T.step + Math.max(0, (c.y - c.py) - this.vy * dt), down = was ? 0.28 : 0;
      if (this.y <= t + down && this.y >= t - up && t > by) { best = c; by = t; }
    }
    if (best && best.hit && (this.dive || this.plop === 2) && !was) { if (this.strike(best, best.lx(this.x, this.z), best.lz(this.x, this.z))) return; }
    if (best && best.soft && !was) { // 灰团站不住人，会把人颠到旁边去
      const dx = this.x - best.x, dz = this.z - best.z, d = Math.hypot(dx, dz), a = d > 0.05 ? Math.atan2(dx, dz) : this.yaw; this.y = by; this.vx = Math.sin(a) * 4.6; this.vz = Math.cos(a) * 4.6; this.vy = 8; this.cx = this.cz = this.gx = this.gz = 0; this.lock = 0.18; this.refresh(); this.glide = false; this.rising = false; this.plop = 0; this.arm = -1; this.ground = null; this.emit('knock', { c: best }); return;
    }
    if (best) {
      if (best.bounce) {
        this.y = by; this.vy = best.bounce; this.ground = null; this.rising = false; this.dive = false; this.plop = 0; this.arm = -1; this.hook = null; this.refresh();
        if (best.tube) { this.lock = best.tube; this.vx = (best.x - this.x) * 1.6; this.vz = (best.z - this.z) * 1.6; } // 炮筒式弹射：对准出口
        this.emit('bounce', { c: best }); best.onLand?.(this); return;
      }
      this.y = by;
      if (!was) {
        const impact = -this.vy;
        const d = best.delta(this.x, this.z, this.d);
        this.pvx = d.x / dt; this.pvy = d.y / dt; this.pvz = d.z / dt;
        this.vx -= this.pvx; this.vz -= this.pvz;
        if (this.dive) { this.slide = 0.13; this.dive = false; } this.cx = this.cz = this.gx = this.gz = 0;
        if (this.hook) { this.hook = null; this.emit('unhook'); }
        if (this.plop === 2) { this.vx = this.vz = 0; this.rest = T.plopRest; this.emit('plop', { impact, c: best, h: Math.max(0, this.plopY - by) }); } else this.emit('land', { impact, c: best });
        this.plop = 0;
      }
      if (best !== was) best.onLand?.(this);
      this.ground = best; this.vy = 0; this.refresh();
    } else if (was) { this.leave(); if (this.slide > 0) { this.slide = 0; } }
  }

  /** 飞扑撞上能撞的东西。灰团会散开让路（返回 true），线轮会把人弹回来 */
  strike(c, lx, lz) {
    const r = c.hit(this); if (r === 'pass') { this.emit('smash', { c }); return true; } if (r !== 'bounce') return false;
    const [nx, nz] = c.side(lx, lz), wx = c.c * nx + c.s * nz, wz = -c.s * nx + c.c * nz; this.dive = false; this.plop = 0; this.arm = -1; this.dashT = 0; this.dashEnd = 0; this.vx = wx * 4.2; this.vz = wz * 4.2; this.vy = 6; this.lock = 0.16; this.refresh(); this.dashCd = 0.3; this.x += wx * 0.12; this.z += wz * 0.12; this.emit('knock', { c }); return true;
  }

  /** 布的正反面翻转后，如果身体卡进刚变实的平台，就轻轻托到上面 */
  unstick() {
    for (const c of this.world.colliders) {
      if (c.phase < 0 || !this.world.solid(c)) continue;
      const lx = c.lx(this.x, this.z), lz = c.lz(this.x, this.z);
      if (c.sdf(lx, lz) > TUNE.radius) continue;
      const t = c.top(lx, lz);
      if (this.y < t && this.y > t - 1.1) { this.y = t; this.vy = Math.max(0, this.vy); }
    }
  }
}
