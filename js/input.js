// 键鼠 / 手柄 / 触屏，统一成一份输入。按下瞬间会被缓存到下一个物理步，不丢键。
export class Input {
  constructor(el) {
    this.el = el; this.keys = new Set(); this.edge = { jump: false, dash: false, skill: false }; this.mx = this.my = 0; this.look = 0; this.enabled = false; this.stick = { x: 0, y: 0 }; this.tj = false; this.tk = false; this.any = false; this.gp = {}; this.sens = 1; this.touch = false; this.onPause = () => { };
    const jump = ['Space'], dash = ['ShiftLeft', 'ShiftRight', 'KeyK'], skill = ['KeyE', 'KeyL'];
    addEventListener('keydown', e => { if (e.target?.closest?.('input')) return; if (e.code === 'Escape' || e.code === 'KeyP') { this.onPause(); return; } if (!this.enabled) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; this.any = true; this.keys.add(e.code); if (jump.includes(e.code)) this.edge.jump = true; if (dash.includes(e.code)) this.edge.dash = true; if (skill.includes(e.code)) this.edge.skill = true; });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.drag = false; this.rmb = false; });
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('mousedown', e => { if (!this.enabled || this.touch) return; if (document.pointerLockElement !== el) { try { const p = el.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } if (e.button === 0) { this.drag = true; return; } } if (e.button === 0) this.edge.dash = document.pointerLockElement === el; if (e.button === 2) { this.edge.skill = true; this.rmb = true; } });
    addEventListener('mouseup', e => { if (e.button === 0) this.drag = false; if (e.button === 2) this.rmb = false; });
    addEventListener('mousemove', e => { if (!this.enabled) return; if (document.pointerLockElement === el || this.drag) { this.mx += Math.max(-120, Math.min(120, e.movementX)); this.my += Math.max(-120, Math.min(120, e.movementY)); this.look = performance.now(); } });
    document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === el; if (this.locked && !on && this.enabled) this.onPause(true); this.locked = on; });
    addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } }, { passive: true });
    this.initTouch();
  }
  initTouch() {
    const pad = document.getElementById('stick'), nub = pad.firstElementChild; let id = null, cx = 0, cy = 0; const mv = t => { let x = (t.clientX - cx) / 52, y = (t.clientY - cy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = y; nub.style.transform = `translate(${x * 44}px,${y * 44}px)`; };
    pad.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0], r = pad.getBoundingClientRect(); id = t.identifier; cx = r.left + r.width / 2; cy = r.top + r.height / 2; mv(t); }, { passive: false });
    pad.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) mv(t); }, { passive: false }); const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; this.stick.x = this.stick.y = 0; nub.style.transform = ''; } }; pad.addEventListener('touchend', end); pad.addEventListener('touchcancel', end);
    for (const [i, k] of [['tJump', 'jump'], ['tDash', 'dash'], ['tSkill', 'skill']]) { const b = document.getElementById(i); b.addEventListener('touchstart', e => { e.preventDefault(); this.any = true; this.edge[k] = true; if (k === 'jump') this.tj = true; }, { passive: false }); for (const q of ['touchend', 'touchcancel']) b.addEventListener(q, () => { if (k === 'jump') this.tj = false; }); }
    let lid = null, lx = 0, ly = 0; this.el.addEventListener('touchstart', e => { const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: true }); this.el.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === lid) { this.mx += (t.clientX - lx) * 2.2; this.my += (t.clientY - ly) * 2; lx = t.clientX; ly = t.clientY; this.look = performance.now(); } }, { passive: true });
  }
  poll(dt) {
    const K = this.keys, h = (a, b) => (K.has(a) || K.has(b) ? 1 : 0); let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp'); if (this.touch) { x += this.stick.x; y += this.stick.y; } let hold = K.has('Space') || this.tj;
    const g = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected && q.axes.length >= 2); if (g) { const d = v => Math.abs(v) < 0.18 ? 0 : v; x += d(g.axes[0]); y += d(g.axes[1]); const rx = d(g.axes[2] || 0), ry = d(g.axes[3] || 0); if (rx || ry) { this.mx += rx * 900 * dt; this.my += ry * 600 * dt; this.look = performance.now(); } const B = i => !!g.buttons[i]?.pressed, now = { jump: B(0), dash: B(2) || B(5) || B(7), skill: B(3) || B(1) || B(4) || B(6), pause: B(9) }; for (const k of ['jump', 'dash', 'skill']) if (now[k] && !this.gp[k]) { this.edge[k] = true; this.any = true; } if (now.pause && !this.gp.pause) this.onPause(); this.gp = now; hold ||= now.jump; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.x = x; this.y = y; this.hold = hold;
  }
  take() { const e = this.edge; this.edge = { jump: false, dash: false, skill: false }; return e; }
  clear() { this.keys.clear(); this.take(); this.any = false; this.tj = false; this.mx = this.my = 0; }
  unlock() { this.locked = false; if (document.pointerLockElement) document.exitPointerLock(); }
}
