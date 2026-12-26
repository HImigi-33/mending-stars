// 键鼠 / 手柄 / 触屏，统一成一份输入。按下瞬间会被缓存到下一个物理步，不丢键。
export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.edge = { jump: false, dash: false, skill: false }; this.mx = this.my = 0; this.look = 0; this.enabled = false; this.stick = { x: 0, y: 0 }; this.tj = false; this.tc = false; this.tk = false; this.any = false; this.gp = {}; this.sens = 1; this.touch = false; this.onPause = this.onTouch = () => { };
    const jump = ['Space'], dash = ['ShiftLeft', 'ShiftRight', 'KeyK'], skill = ['KeyE', 'KeyL']; /* 蹲下是 C 或 J，直接看按没按着（不用 Ctrl：Ctrl+W 会关掉网页） */
    addEventListener('keydown', e => { if (e.target?.closest?.('input')) return; if (e.code === 'Escape' || e.code === 'KeyP') { this.onPause(); return; } if (!this.enabled) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; this.any = true; this.keys.add(e.code); if (jump.includes(e.code)) this.edge.jump = true; if (dash.includes(e.code)) this.edge.dash = true; if (skill.includes(e.code)) this.edge.skill = true; });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.drag = false; this.rmb = false; });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('mousedown', e => { if (!this.enabled || this.touch) return; if (document.pointerLockElement !== el) { try { const p = el.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } if (e.button === 0) { this.drag = true; return; } } if (e.button === 0) this.edge.dash = document.pointerLockElement === el; if (e.button === 2) { this.edge.skill = true; this.rmb = true; } });
    addEventListener('mouseup', e => { if (e.button === 0) this.drag = false; if (e.button === 2) this.rmb = false; });
    addEventListener('mousemove', e => { if (!this.enabled) return; if (document.pointerLockElement === el || this.drag) { this.mx += Math.max(-120, Math.min(120, e.movementX)); this.my += Math.max(-120, Math.min(120, e.movementY)); this.look = performance.now(); } });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === el; if (this.locked && !on && this.enabled) this.onPause(true); this.locked = on; });
    addEventListener('touchstart', () => this.useTouch(), { passive: true, capture: true });
    this.initTouch();
  }
  /** 触屏：左半边任何地方按下去，摇杆就到拇指底下来；推过头它会跟着走，回头不用搓很远 */
  initTouch() {
    const $ = i => document.getElementById(i), zone = $('stickZ'), pad = $('stick'), nub = pad.firstElementChild, R = 46; let id = null, hx = 0, hy = 0, cx = 0, cy = 0;
    const mv = t => { let x = t.clientX - cx, y = t.clientY - cy, l = Math.hypot(x, y); if (l > R * 1.4) { const k = 1 - R * 1.4 / l; cx += x * k; cy += y * k; x -= x * k; y -= y * k; l = R * 1.4; } pad.style.transform = `translate(${cx - hx}px,${cy - hy}px)`; const u = l || 1, m = Math.min(1, Math.max(0, (l / R - 0.14) / 0.74)), n = Math.min(l, R); this.stick.x = x / u * m; this.stick.y = y / u * m; nub.style.transform = `translate(${x / u * n}px,${y / u * n}px)`; };
    const off = () => { id = null; this.stick.x = this.stick.y = 0; nub.style.transform = pad.style.transform = ''; pad.classList.remove('on'); };
    zone.addEventListener('touchstart', e => { e.preventDefault(); if (id !== null) return; const t = e.changedTouches[0]; id = t.identifier; pad.classList.add('on'); pad.style.transform = ''; hx = pad.offsetLeft + pad.offsetWidth / 2; hy = pad.offsetTop + pad.offsetHeight / 2; cx = t.clientX; cy = t.clientY; mv(t); }, { passive: false });
    zone.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) mv(t); }, { passive: false }); const end = e => { for (const t of e.changedTouches) if (t.identifier === id) off(); }; zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    const keys = [['tJump', 'jump'], ['tDash', 'dash'], ['tSkill', 'skill'], ['tCrouch', 'crouch']].map(([i, k]) => { const b = $(i), up = e => { if (e && e.targetTouches.length) return; b.classList.remove('on'); if (k === 'jump') this.tj = false; if (k === 'crouch') this.tc = false; }; b.addEventListener('touchstart', e => { e.preventDefault(); this.any = true; if (k === 'crouch') this.tc = true; else this.edge[k] = true; b.classList.add('on'); if (k === 'jump') this.tj = true; }, { passive: false }); b.addEventListener('touchend', up); b.addEventListener('touchcancel', up); return up; });
    // 来电话、切到别的应用时系统不一定会告诉我们手指抬起来了
    const relax = () => { off(); keys.forEach(f => f()); }; addEventListener('blur', relax); document.addEventListener('visibilitychange', () => { if (document.hidden) relax(); });
    let lid = null, lx = 0, ly = 0; const el = this.el, lend = e => { for (const t of e.changedTouches) if (t.identifier === lid) lid = null; }; el.addEventListener('touchstart', e => { if (lid !== null) return; const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: true }); el.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === lid) { this.mx += (t.clientX - lx) * 2.2; this.my += (t.clientY - ly) * 2; lx = t.clientX; ly = t.clientY; this.look = performance.now(); } }, { passive: true }); el.addEventListener('touchend', lend); el.addEventListener('touchcancel', lend);
  }
  /** 换成触屏操作。手机一打开就换，带触摸屏的电脑等第一次摸屏幕再换 */
  useTouch() { if (this.touch) return; this.touch = true; document.body.classList.add('touch'); this.onTouch(); }
  /** 每帧只读取一次，同一份按键状态给菜单和角色。受限的内嵌页面可能禁用手柄。 */
  gamepad() {
    if (this.padBlocked) return null;
    try {
      const pads = navigator.getGamepads?.();
      if (pads) for (const pad of pads) if (pad?.connected && pad.axes.length >= 2) return pad;
    } catch (e) {
      if (e.name !== 'SecurityError') throw e;
      this.padBlocked = true;
    }
    return null;
  }
  poll(dt, g = this.gamepad()) {
    const K = this.keys, h = (a, b) => (K.has(a) || K.has(b) ? 1 : 0); let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp'); if (this.touch) { x += this.stick.x; y += this.stick.y; } let hold = K.has('Space') || this.tj, duck = K.has('KeyC') || K.has('KeyJ') || this.tc;
    if (g) { const d = v => Math.abs(v) < 0.18 ? 0 : v; x += d(g.axes[0]); y += d(g.axes[1]); const rx = d(g.axes[2] || 0), ry = d(g.axes[3] || 0); if (rx || ry) { this.mx += rx * 900 * dt; this.my += ry * 600 * dt; this.look = performance.now(); } const B = i => !!g.buttons[i]?.pressed, now = { jump: B(0), dash: B(2) || B(5) || B(7), skill: B(3) || B(1) || B(4), pause: B(9) }; for (const k of ['jump', 'dash', 'skill']) if (now[k] && !this.gp[k]) { this.edge[k] = true; this.any = true; } if (now.pause && !this.gp.pause) this.onPause(); this.gp = now; hold ||= now.jump; duck ||= B(6); }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.x = x; this.y = y; this.hold = hold; this.crouch = duck;
  }
  take() { const e = this.edge; this.edge = { jump: false, dash: false, skill: false }; return e; }
  clear() { this.keys.clear(); this.take(); this.any = false; this.tj = this.tc = this.crouch = false; this.mx = this.my = 0; }
  unlock() { this.locked = false; if (document.pointerLockElement) document.exitPointerLock(); }
}
