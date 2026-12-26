// 试玩只用内存中的副本。回标题时丢弃，包括星星、解锁、教学标记和本次临时设置。
import { makePanel, showChapters, showTools } from './dev-panel.js';

const $ = id => document.getElementById(id);
const copy = value => JSON.parse(JSON.stringify(value));
const speeds = [6, 16, 40];
const defaults = () => ({ fly: false, immune: true, info: false, slow: false, speed: 1 });

export class Developer {
  constructor(game, levels) {
    this.g = game; this.levels = levels;
    this.options = defaults(); this.buttons = []; this.chord = 0; this.direction = '';
    // 不拦截普通点按。手柄在标题/暂停时也能打开，不依赖游戏内的输入轮询。
    for (const title of [document.querySelector('#title h1'), document.querySelector('#pause h2')]) {
      let timer;
      const cancel = () => { clearTimeout(timer); title.style.opacity = ''; };
      title.style.touchAction = 'none'; title.style.webkitTouchCallout = 'none';
      title.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        cancel(); title.style.opacity = '0.72';
        timer = setTimeout(() => {
          cancel(); this.open();
          // 横屏下新面板的第一章刚好在手指下。松开长按产生的合成 click 不能算一次选章。
          if (this.view) this.view.dialog.dataset.held = '1';
        }, 1200);
      });
      for (const event of ['pointerup', 'pointercancel', 'pointerleave']) title.addEventListener(event, cancel);
      addEventListener('blur', cancel);
    }
    addEventListener('keydown', e => this.key(e), true);
    addEventListener('blur', () => { this.chord = 0; this.direction = ''; });
  }

  get active() { return !!this.original; }
  get menuOpen() { return !!this.view?.dialog.open; }
  get immune() { return this.active && this.options.immune; }
  get slow() { return this.active && this.options.slow; }
  get flying() {
    const g = this.g;
    return this.active && this.options.fly && g.state === 'play' && !g.vis && !g.done && !g.going && !g.dead;
  }
  get available() {
    const g = this.g;
    if (this.active && g.state === 'clear') return true;
    return !g.dead && !g.going && !g.done && !$('fade').classList.contains('on') &&
      (g.state === 'play' || g.state === 'pause' || (g.state === 'title' && !$('title').hidden));
  }
  get inLevel() { return this.g.state === 'play' || this.g.state === 'pause'; }

  start() {
    if (this.active) return;
    const g = this.g;
    this.original = g.save;
    // keep 会让 save.trip、trip 和 got.stars 共享引用，切换时三处都要断开。
    g.save = copy(g.save); g.trip = copy(g.trip); g.got = copy(g.got);
    document.body.classList.add('dev-mode');
  }
  leave() {
    if (!this.active) return;
    const g = this.g;
    g.save = this.original; this.original = null; this.options = defaults();
    this.newScene(); this.view.close(); this.view = null;
    document.body.classList.remove('dev-mode');
    g.snd.volume(g.save.vol, g.save.mus);
    for (const [el, k] of [['vM', 'mus'], ['vS', 'vol'], ['vC', 'sens'], ['vQ', 'q'], ['vF', 'fps']]) $(el).value = g.save[k];
    $('vM2').checked = g.save.meter; $('meter').hidden = !g.save.meter;
    g.wt = null; g.half = false; g.size();
  }
  newScene() {
    if (!this.view) return;
    this.mark = null; this.wasFlying = false; this.messageUntil = 0;
    this.view.status.hidden = this.view.info.hidden = true;
    this.flightUI(false);
    const g = this.g;
    g.sayT = 0; g.hintH = null; g.blend = 0; g.lastRoad = false;
    $('hud').classList.remove('cine');
    for (const id of ['hint', 'card', 'cap']) $(id).classList.remove('on');
  }
  notice(text) {
    this.message = text; this.messageUntil = performance.now() + 2100; this.nextInfo = 0;
  }

  open() {
    if (!this.available || this.view?.dialog.open) return;
    const g = this.g;
    this.view ??= makePanel((a, el) => this.action(a, el));
    this.draft = { ...this.options }; this.selected = g.idx;
    g.input.enabled = false; g.input.unlock(); this.clearInput();
    this.view.dialog.classList.toggle('pad', this.pad);
    this.render(); this.view.dialog.showModal();
    this.view.list.scrollTop = 0;
    const focus = this.inLevel ? $('devResume') : this.view.dialog.querySelector('[data-go]');
    focus.focus({ preventScroll: true });
  }
  render() {
    const g = this.g;
    showChapters(this.view, this.levels, this.selected, this.inLevel ? [g.idx, g.ch] : null);
    this.tools();
  }
  tools() {
    const g = this.g;
    showTools(this.view, this.draft, {
      active: this.active, inLevel: this.inLevel, cine: this.inLevel && !!g.vis, mark: this.mark,
      name: this.inLevel ? g.L.def.chName : '', touch: g.input.touch, pad: this.pad,
    });
  }
  clearInput() {
    const i = this.g.input;
    i.clear(); i.drag = i.rmb = false; i.stick.x = i.stick.y = 0;
    // 确认菜单时仍按住的 A/B 键，不应在下一帧触发跳跃或翻面。
    const b = this.buttons;
    this.blockA = !!b[0];
    i.gp = { jump: b[0], dash: b[2] || b[5] || b[7], skill: b[1] || b[3] || b[4], pause: b[9] };
  }
  close() {
    const g = this.g;
    this.view.dialog.close(); this.clearInput(); this.ms = 0; this.nextInfo = 0;
    delete this.view.dialog.dataset.held;
    g.input.enabled = g.state === 'play' && !g.done;
    if (!this.active) { this.view.close(); this.view = null; }
  }
  action(a, el) {
    if (a === 'open') return this.open();
    if (!this.view?.dialog.open) return;
    const g = this.g;
    if (a === 'back') return this.close();
    if (a === 'tab') {
      this.selected = +el.dataset.tab; this.render(); return;
    }
    if (a === 'toggle') {
      const k = el.dataset.toggle;
      this.draft[k] = k === 'speed' ? (this.draft.speed + 1) % speeds.length : !this.draft[k];
      this.tools(); return;
    }
    if (a === 'exit') {
      this.close(); g.input.clear(); g.title(); return;
    }
    this.start(); this.options = this.draft;
    this.close();
    if (a === 'jump') {
      // 和正式选章共用加载、技能、镜头和存档版本流程。旧章的机关快照不能带过去。
      g.state = 'busy'; g.going = true; g.input.enabled = false;
      g.begin(this.selected, g.newTrip(+el.dataset.go)); return;
    }
    if (g.state === 'pause') g.resume();
    if (a === 'checkpoint') this.checkpoint();
    if (a === 'mark') {
      this.mark = { x: g.p.x, y: g.p.y, z: g.p.z, yaw: g.c.yaw + Math.PI, pitch: g.c.pitch };
      this.notice('已记下位置和视角');
    }
    if (a === 'recall' && this.mark) {
      g.place(this.mark); this.notice('已回到标记 · 机关保持现状');
    }
    this.syncFlight();
  }
  checkpoint() {
    const g = this.g;
    g.L.respawned(); g.place(g.cp); g.inv = 0.7;
    this.options.fly = false; this.wasFlying = false;
    this.flightUI(false);
    this.notice('已回到记录点');
  }
  catchFall() {
    if (this.g.vis) return this.checkpoint();
    this.options.fly = true; this.syncFlight(); this.notice('免死 · 已悬停，可上升或返回记录点');
  }
  toggleFlight() {
    if (!this.active || this.g.state !== 'play' || !this.available || this.g.vis) return;
    this.options.fly = !this.options.fly;
    this.syncFlight();
  }
  flightUI(fly) {
    document.body.classList.toggle('dev-flying', fly);
    $('tJump').setAttribute('aria-label', fly ? '上升' : '跳');
    $('tCrouch').setAttribute('aria-label', fly ? '下降' : '蹲下');
  }
  syncFlight() {
    const fly = this.flying;
    if (this.wasFlying === fly) return;
    this.wasFlying = fly; this.flightUI(fly);
    const g = this.g, p = g.p;
    if (!fly && p.y < g.L.killY(p.z, p.y) && this.immune) return this.checkpoint();
    p.spawn(p.x, p.y, p.z, p.yaw); g.acc = 0;
    g.prev = { x: p.x, y: p.y, z: p.z }; g.rp = { ...g.prev };
    g.c.open = g.c.wide = g.blend = 0;
    if (fly) {
      for (const h of g.L.world.hooks) h.hot = false;
      g.snd.air(0);
      this.notice(g.input.touch ? '左手移动 · 右手转向 · 箭头升降' : this.pad ? '左杆移动 · 右杆转向 · A 升 · LT 降' : 'WASD 移动 · 空格升 · C 降 · F 落下');
    } else this.notice('已恢复正常移动');
  }
  fly(dt, pad) {
    // 只更新人物和镜头，停住关卡的物理步，避免穿过机关时拾取、传送或触发剧情。
    const g = this.g, i = g.input, p = g.p;
    i.poll(dt, pad); i.take();
    if (g.state !== 'play') return;
    const yaw = g.c.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
    const v = speeds[this.options.speed] * dt * (i.keys.has('ShiftLeft') || i.keys.has('ShiftRight') || pad?.buttons[7]?.pressed ? 2 : 1);
    const dx = i.x * c + i.y * s, dz = i.y * c - i.x * s;
    p.x += dx * v; p.z += dz * v; p.y += (Number(i.hold && !this.blockA) - Number(i.crouch)) * v;
    if (i.x || i.y) p.yaw = Math.atan2(dx, dz);
    g.prev = { x: p.x, y: p.y, z: p.z }; g.rp = { ...g.prev };
    g.draw(dt, dt);
  }

  key(e) {
    const opened = this.view?.dialog.open;
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const hot = e.code === 'F2', flight = e.code === 'KeyF' && this.active && this.g.state === 'play';
    if (!opened && !flight && !(hot && this.available)) return;
    if (opened && e.code === 'Tab') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat && !e.code.startsWith('Arrow')) return;
    if (opened) {
      if (hot || e.code === 'Escape') this.close();
      else if (e.code.startsWith('Arrow')) this.move(e.code.slice(5));
      else if (e.code === 'Enter' || e.code === 'Space') document.activeElement?.click();
    } else if (hot) this.open();
    else if (flight) this.toggleFlight();
  }
  // 按面板上真实的相对位置导航，横屏和竖屏改列数后仍可操作。
  move(dir) {
    const dialog = this.view.dialog, el = document.activeElement, horizontal = dir === 'Right' || dir === 'Left';
    const sign = dir === 'Right' || dir === 'Down' ? 1 : -1;
    const list = this.view.list, split = getComputedStyle(list).display === 'grid';
    // 滚动区用完整内容的坐标，避免焦点跳过屏幕外的按钮。页脚排在最后一行之后。
    const center = b => {
      const r = b.getBoundingClientRect();
      const offset = list.contains(b) ? list.scrollTop : b.closest('footer') ? list.scrollHeight - list.clientHeight : 0;
      return [r.x + r.width / 2, r.y + r.height / 2 + offset];
    };
    const [x, y] = center(el), group = el.closest('.columns'); let next, best = Infinity;
    for (const b of dialog.querySelectorAll('button:not(:disabled)')) {
      if (!b.getClientRects().length || b === el) continue;
      const [u, v] = center(b), along = sign * (horizontal ? u - x : v - y), side = Math.abs(horizontal ? v - y : u - x);
      const across = split && group && list.contains(b) && !group.contains(b);
      if (along <= 6 || (horizontal ? !across && side > 22 : across)) continue;
      const score = horizontal ? (across ? 10000 + side * 20 + along : along) : along * 20 + side;
      if (score < best) { best = score; next = b; }
    }
    if (next) {
      if (this.pad) dialog.classList.add('pad');
      next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' });
    }
  }
  gamepad(pad) {
    if (!pad) {
      if (this.buttons.length) { this.buttons = []; this.chord = 0; this.direction = ''; this.blockA = false; }
      return;
    }
    const before = this.buttons, now = performance.now();
    const b = this.buttons = Array.from(pad.buttons, q => q.pressed), down = n => b[n] && !before[n];
    if (!b[0]) this.blockA = false;
    if (b[10] && b[11]) {
      if (!this.chord) this.chord = now;
      if (now - this.chord >= 650) {
        this.chord = Infinity;
        if (this.view?.dialog.open) this.close(); else this.open();
      }
    } else this.chord = 0;
    if (!this.view?.dialog.open) {
      if (down(12)) this.toggleFlight();
      if (down(9) && this.active && this.g.state === 'pause') { this.clearInput(); this.g.resume(); }
      return;
    }
    if (down(1)) return this.close();
    if (down(0)) return document.activeElement?.click();
    if (down(4) || down(5)) {
      const i = (this.selected + (down(4) ? -1 : 1) + this.levels.length) % this.levels.length;
      this.view.tabs[i].click(); this.view.tabs[i].focus(); return;
    }
    const [x, y] = pad.axes;
    const d = b[12] || y < -0.6 ? 'Up' : b[13] || y > 0.6 ? 'Down' : b[14] || x < -0.6 ? 'Left' : b[15] || x > 0.6 ? 'Right' : '';
    if (d && (d !== this.direction || now > this.nextMove)) { this.move(d); this.nextMove = now + (d === this.direction ? 145 : 355); }
    this.direction = d;
  }
  frame(dt, pad = this.g.input.gamepad()) {
    this.pad = !!pad;
    const modal = this.menuOpen;
    if (!document.hidden) this.gamepad(pad);
    if (modal || this.menuOpen) return true;
    if (!this.active) return false;
    const g = this.g, ui = this.view, p = g.p;
    ui.status.hidden = g.state !== 'clear' && (!this.inLevel || g.going || g.done);
    if (g.state !== 'play') { ui.info.hidden = true; return false; }
    this.syncFlight();
    const now = performance.now(), note = now < this.messageUntil;
    const label = this.flying ? '飞行' : this.slow ? '半速' : '开发';
    if (ui.label.textContent !== label) ui.label.textContent = label;
    ui.info.hidden = !note && !this.options.info;
    if (note) {
      if (ui.info.textContent !== this.message) ui.info.textContent = this.message;
    }
    else if (this.options.info && (!this.nextInfo || now > this.nextInfo)) {
      const xyz = [p.x, p.y, p.z].map((n,i) => 'XYZ'[i] + ' ' + n.toFixed(1)).join('  ');
      const state = this.flying ? '飞行' : p.hook ? '挂环' : p.ground ? '着地' : '腾空';
      const mode = [state, this.immune && '免死', this.slow && !this.flying && '半速'].filter(Boolean).join('  ');
      const fps = Math.round(1000 / Math.max(1, this.ms || 16));
      ui.info.textContent = `${g.idx + 1}-${g.L.def.bridge ? '间' : g.ch + 1}  ${mode}  ${fps} FPS\n${xyz}` + this.contextInfo();
      this.nextInfo = now + 165;
    }
    this.ms = this.ms ? this.ms * 0.91 + (now - this.at) * 0.09 : 16;
    this.at = now;
    if (!this.flying) return false;
    this.fly(dt, pad); return true;
  }
  contextInfo() {
    const { L, p } = this.g;
    const text = L.def.debugInfo?.(L);
    if (text) return '\n' + text;
    if (L.def.skill === 'flip') return L.world.phase ? '\n夜里' : '\n白天';
    if (this.flying) return '';
    if (p.skill !== 'hook') return '';
    const h = p.hook || L.world.hooks.find(q => q.hot);
    if (!h) return '\n未锁定挂环';
    const d = Math.hypot(h.x - p.x, h.y - p.y - 1.1, h.z - p.z);
    return '\n' + (p.hook ? '已挂上' : '已锁定') + ' · ' + d.toFixed(1) + ' 米';
  }
}
