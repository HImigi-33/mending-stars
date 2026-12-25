// 物理与手感。不依赖渲染，固定 120Hz 步长，可在 Node 里单独测试。
//
// 原则：空中只有恒定重力，起跳/二段跳/飞扑都是一次性冲量，
// 所以轨迹始终是真正的抛物线；离开移动平台时会带走平台的速度。

export const STEP = 1 / 120;

export const TUNE = {
  gravity: 30,
  run: 8.2,
  jumpH: 2.55,        // 一段跳高度（米）
  jump2H: 2.05,       // 二段跳再升高度
  groundAcc: 62, groundTurn: 95, groundStop: 58,
  airAcc: 36, airDrag: 5,
  dashV: 16.5, dashUp: 5.2,
  slideStop: 17,
  coyote: 0.1, buffer: 0.13,
  cutGravity: 1.9,    // 提前松开跳跃键时，上升段重力倍率（小跳）
  fallMax: 30,
  glideFall: 2.3,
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
  constructor() { this.colliders = []; this.winds = []; this.hooks = []; this.phase = 0; }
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
    this.d = { x: 0, y: 0, z: 0, yaw: 0 };
    this.spawn(0, 0, 0, Math.PI);
  }
  spawn(x, y, z, yaw) {
    this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; this.yaw = yaw;
    this.pvx = this.pvy = this.pvz = 0;         // 所站平台的速度
    this.ground = null; this.air = 0; this.coyote = 0; this.buf = 0;
    this.jumps = 1; this.dashes = 1; this.dashCd = 0;
    this.dive = false; this.slide = 0; this.rising = false; this.cut = false;
    this.glide = false; this.hook = null; this.rope = 0; this.lock = 0; this.apex = y;
    this.inWind = false;
  }
  emit(type, data) { this.events.push({ type, ...data }); }
  get speed() { return Math.hypot(this.vx, this.vz); }

  leave() { // 离地：把平台速度并入自身（惯性）
    if (!this.ground) return;
    this.vx += this.pvx; this.vz += this.pvz; this.vy += Math.max(0, this.pvy);
    this.ground = null;
  }
  refresh() { this.jumps = 1; this.dashes = 1; }

  step(dt, inp) {
    const T = TUNE, w = this.world;
    this.dashCd -= dt; this.lock -= dt;
    this.buf = inp.jump ? T.buffer : this.buf - dt;
    let ix = inp.x, iz = inp.z;
    if (this.lock > 0) { ix *= 0.05; iz *= 0.05; }
    const mag = Math.min(1, Math.hypot(ix, iz));

    // —— 随平台移动 ——
    const g = this.ground;
    if (g) {
      if (!w.solid(g)) { this.leave(); this.coyote = T.coyote; }
      else {
        const d = g.delta(this.x, this.z, this.d);
        this.x += d.x; this.z += d.z; this.y += d.y; this.yaw += d.yaw;
        this.pvx = d.x / dt; this.pvy = d.y / dt; this.pvz = d.z / dt;
      }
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
        const tx = ix * T.run, tz = iz * T.run, dx = tx - this.vx, dz = tz - this.vz, dl = Math.hypot(dx, dz);
        const a = mag < 0.05 ? T.groundStop : (this.vx * ix + this.vz * iz < 0 ? T.groundTurn : T.groundAcc);
        const k = dl > 0 ? Math.min(1, a * dt / dl) : 0;
        this.vx += dx * k; this.vz += dz * k;
      }
    } else {
      const before = this.speed;
      if (mag > 0.05) {
        const a = this.dive ? T.airAcc * 0.45 : T.airAcc;
        this.vx += ix * a * dt; this.vz += iz * a * dt;
        const cap = Math.max(T.run * mag, before > T.run ? before - T.airDrag * dt : before), s = this.speed;
        if (s > cap) { this.vx *= cap / s; this.vz *= cap / s; }
      } else if (before > 0) {
        const k = Math.max(0, before - T.airDrag * dt) / before; this.vx *= k; this.vz *= k;
      }
    }
    if (mag > 0.05 && !this.dive && this.slide <= 0) {
      const want = Math.atan2(ix, iz); let e = want - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e));
      this.yaw += e * Math.min(1, dt * (this.ground ? 18 : 10));
    }

    // —— 跳跃 ——
    this.coyote = this.ground ? T.coyote : this.coyote - dt;
    if (this.buf > 0) {
      if (this.hook) { this.buf = 0; this.release(true); }
      else if (this.ground || this.coyote > 0) {
        this.leave();
        this.vy = Math.max(this.vy, 0) * 0.6 + vFor(T.jumpH);
        this.buf = 0; this.coyote = 0; this.jumps = 1; this.rising = true; this.cut = false; this.dive = false; this.slide = 0;
        this.emit('jump');
      } else if (this.jumps > 0 && inp.jump) {
        this.jumps--; this.buf = 0; this.vy = vFor(T.jump2H); this.rising = true; this.cut = false; this.dive = false; this.glide = false;
        if (mag > 0.3) { // 二段跳可以在空中改一次方向
          const s = Math.max(this.speed, T.run * 0.75 * mag); this.vx = this.vx * 0.35 + ix / mag * s * 0.65; this.vz = this.vz * 0.35 + iz / mag * s * 0.65;
        }
        this.emit('jump2');
      }
    }
    // —— 飞扑 ——
    if (inp.dash && this.dashes > 0 && this.dashCd <= 0) {
      if (this.hook) this.release(false);
      let dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
      if (mag > 0.2) { dx = ix / mag; dz = iz / mag; }
      this.leave();
      const along = this.vx * dx + this.vz * dz, v = clamp(along + 5, T.dashV, 19);
      this.vx = dx * v; this.vz = dz * v; this.vy = T.dashUp; this.yaw = Math.atan2(dx, dz);
      this.dashes--; this.dashCd = 0.35; this.dive = true; this.rising = false; this.coyote = 0; this.slide = 0; this.glide = false;
      this.emit('dash');
    }
    // —— 关卡技能：毛线钩索 ——
    if (this.skill === 'hook' && inp.skill) {
      if (this.hook && !inp.target) this.release(false);
      else if (inp.target) {
        const h = inp.target; this.leave(); this.hook = h; this.dive = false; this.slide = 0; this.glide = false;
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
      let grav = T.gravity;
      if (this.rising) {
        if (!inp.hold) this.cut = true;
        if (this.vy <= 0) this.rising = false; else if (this.cut) grav *= T.cutGravity;
      }
      this.vy -= grav * dt;
      if (this.skill === 'glide' && inp.hold && !this.hook && (this.vy < 0.5 || this.windT > 0)) {
        this.glide = true; this.dive = false;
        let lift = 0;
        for (const q of w.winds) if (this.y > q.y0 && this.y < q.y1 && Math.hypot(this.x - q.x, this.z - q.z) < q.r) lift = Math.max(lift, q.v * Math.min(1, (q.y1 - this.y) / 3 + 0.12));
        if (lift > 0) { this.inWind = true; this.windT = 0.25; this.vy += (T.gravity + 26) * dt; if (this.vy > lift) this.vy = Math.max(lift, this.vy - 60 * dt); this.jumps = 1; this.dashes = 1; }
        else { this.windT -= dt; if (this.vy < -T.glideFall) this.vy = Math.min(-T.glideFall, this.vy + 75 * dt); }
      } else this.windT = 0;
      if (this.vy < -T.fallMax) this.vy = -T.fallMax;
    }

    // —— 移动 ——
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    if (this.hook) this.swing(dt);
    this.collide(dt);
    if (this.ground) { this.air = 0; this.apex = this.y; } else { this.air += dt; this.apex = Math.max(this.apex, this.y); }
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
    const T = TUNE, R = T.radius, H = T.height, w = this.world, foot = R * 0.6;
    const was = this.ground, falling = was ? true : this.vy <= 0.01;
    for (let pass = 0; pass < 2; pass++) for (const c of w.colliders) {
      if (!w.solid(c)) continue;
      const ddx = this.x - c.x, ddz = this.z - c.z, br = c.br + R;
      if (ddx * ddx + ddz * ddz > br * br) continue;
      const lx = c.lx(this.x, this.z), lz = c.lz(this.x, this.z), d = c.sdf(lx, lz);
      if (d >= R) continue;
      const top = c.top(lx, lz), bot = c.y - c.h;
      if (this.y >= top - T.step - Math.max(0, (c.y - c.py) - this.vy * dt) || this.y + H <= bot) continue;
      const into = this.y + H - bot;
      if (this.vy > 0 && d < -0.22 && into < 0.4 + this.vy * dt) { this.y = bot - H; this.vy = 0; this.rising = false; this.emit('bonk'); continue; }
      // 侧面：沿最近的边推出去，只去掉朝墙的速度
      const qx = Math.abs(lx) - c.hx + c.r, qz = Math.abs(lz) - c.hz + c.r, sx = lx < 0 ? -1 : 1, sz = lz < 0 ? -1 : 1;
      let nx, nz; const ox = Math.max(qx, 0), oz = Math.max(qz, 0), ol = Math.hypot(ox, oz);
      if (ol > 1e-6) { nx = ox / ol * sx; nz = oz / ol * sz; } else if (qx > qz) { nx = sx; nz = 0; } else { nx = 0; nz = sz; }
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
      if (c.sdf(lx, lz) > foot) continue;
      const t = c.top(lx, lz), up = T.step + Math.max(0, (c.y - c.py) - this.vy * dt), down = was ? 0.28 : 0;
      if (this.y <= t + down && this.y >= t - up && t > by) { best = c; by = t; }
    }
    if (best) {
      if (best.bounce) {
        this.y = by; this.vy = best.bounce; this.ground = null; this.rising = false; this.dive = false; this.hook = null; this.refresh();
        if (best.tube) { this.lock = best.tube; this.vx = (best.x - this.x) * 1.6; this.vz = (best.z - this.z) * 1.6; } // 炮筒式弹射：对准出口
        this.emit('bounce', { c: best }); best.onLand?.(this); return;
      }
      this.y = by;
      if (!was) {
        const impact = -this.vy;
        const d = best.delta(this.x, this.z, this.d);
        this.pvx = d.x / dt; this.pvy = d.y / dt; this.pvz = d.z / dt;
        this.vx -= this.pvx; this.vz -= this.pvz;
        if (this.dive) { this.slide = 0.42; this.dive = false; }
        if (this.hook) { this.hook = null; this.emit('unhook'); }
        this.emit('land', { impact, c: best });
      }
      if (best !== was) best.onLand?.(this);
      this.ground = best; this.vy = 0; this.refresh();
    } else if (was) { this.leave(); if (this.slide > 0) { this.slide = 0; } }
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
