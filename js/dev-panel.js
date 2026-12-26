// 开发面板按需挂载，关闭后不在普通菜单中留下操作入口。
const $ = id => document.getElementById(id);
const symbols = {
  feather: '<path d="M4 20 16 8M7 17C2 8 13 2 21 3l-1 7-5 2h4c-2 5-7 7-12 5Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  moon: '<path d="M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z"/><path d="M17 3v6m-3-3h6"/>',
  fly: '<path d="m2 10 20-7-7 18-4-7-9-4Zm9 4L22 3"/>',
  immune: '<path d="M12 2 3 6v6c0 6 9 10 9 10s9-4 9-10V6Z"/><path d="m8 12 3 3 5-6"/>',
  info: '<rect x="2" y="4" width="20" height="15" rx="3"/><path d="m5 13 4-4 3 5 4-6 3 3"/>',
  slow: '<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 1v2m0 8 3-4M3 6l2 2"/>',
  mark: '<path d="M5 22V4c4-5 9 4 15-1v11c-5 4-10-5-15 0"/>',
  recall: '<path d="M7 4 2 9l5 5M2 9h12a6 6 0 0 1 0 12h-4"/>',
  checkpoint: '<path d="M9 15h6m-5 4h4m-4 3h4M8 15c-7-10 1-13 4-13s11 3 4 13Z"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="currentColor"/>',
  chevron: '<path d="m10 7 5 5-5 5"/>',
};
const icon = name => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
const style = `
#devBox{--paper:#fff9e9;--seam:#d1ac82;--green:#237568;--muted:#765d69;--ink:#402942;
  width:min(660px,calc(100vw - 28px));max-width:none;max-height:min(94vh,calc(100dvh - 20px));padding:0;
  border:0;border-radius:28px;background:var(--paper);color:var(--ink);font:17px/1.3 var(--f);
  box-shadow:0 7px 0 #aa755f,0 22px 70px #200e39a8;overflow:hidden;touch-action:manipulation}
#devBox[open]{display:flex;flex-direction:column}
#devBox::backdrop{background:rgba(35,18,54,.68);backdrop-filter:blur(5px)}
#devBox button,#devButton{font:inherit;color:inherit;display:flex;align-items:center;justify-content:center;gap:7px;
  line-height:1.22;border-radius:13px;min-height:42px;transition:background-color .12s,box-shadow .12s;touch-action:manipulation}
#devBox button:disabled{opacity:.48;cursor:default}
#devBox button:focus-visible,#devBox.pad button:focus{outline:3px solid #23659d;outline-offset:1px;z-index:1}
#devBox button:not(:disabled):active,#devButton:active{transform:translateY(2px)}
#devBox svg,#devButton svg{flex:none}
#devBox header,#devBox footer{display:flex;align-items:center;gap:12px;flex:none}
#devBox header{padding:16px 24px;background:#543461;color:white;border-bottom:2px dashed #d89782}
#devBox header .patch{background:#76457a;padding:10px;border-radius:50%;outline:1.5px dashed #ffd38a;outline-offset:-4px;display:grid;color:#ffdc75;transform:rotate(-12deg)}
#devBox header .patch svg{width:26px;height:26px}
#devBox h2{font-size:26px;line-height:1.2;font-weight:400}
#devBox header small{font-size:14px;color:#ffe7c7}
#devBox [data-act="back"]{width:42px;margin-left:auto;background:#ffffff22}
#devBox [data-act="back"]:focus{outline-color:#ffcf60}
#devBox .content{min-height:0;overflow:auto;overscroll-behavior:contain;padding:18px 24px 14px;scroll-padding-block:10px;scrollbar-width:thin;scrollbar-color:#ceb497 transparent}
#devBox .levels,#devBox .actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
#devBox .levels{grid-template-columns:repeat(auto-fit,minmax(min(28%,140px),1fr))}
#devBox .levels span,#devBox .chapters span{min-width:0;overflow-wrap:anywhere}
#devBox .levels button{background:#f1e5d2;color:#624c5c;min-height:44px}
#devBox .levels [aria-pressed=true]{background:#704472;color:white;box-shadow:0 3px #49324b;outline:1.5px dashed #fff9c096;outline-offset:-5px}
#devBox .levels [data-skill=glide][aria-pressed=true]{background:var(--green);box-shadow:0 3px #15554d}
#devBox .levels [data-skill=hook][aria-pressed=true]{background:#bb4d49;box-shadow:0 3px #853832}
#devBox .levels [data-skill=flip][aria-pressed=true]{background:#515aa1;box-shadow:0 3px #383f7c}
#devBox .levels button:focus-visible,#devBox.pad .levels button:focus{outline:3px solid #2576aa;outline-offset:1px}
#devBox .chapters,#devBox .tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;margin:14px 0}
#devBox .chapters button{background:#fffef9;border:1px solid #e6cfb4;box-shadow:0 2px #e1c7ab;justify-content:flex-start;text-align:left;padding:6px 12px}
#devBox .chapters button i{font-style:normal;font-size:14px;flex:none;color:#8c4153;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#f9e2d3}
#devBox .chapters svg{margin-left:auto;width:16px;color:#b48777}
#devBox .chapters .bridge{grid-column:1/-1;background:#f9f0d8}
#devBox .chapters .bridge i{width:auto;padding:0 7px;border-radius:8px;background:#efd8a8;color:#704623}
#devBox .chapters [aria-current]{background:#fff0bf;border-color:#ebaf50}
#devBox .chapters [aria-current] svg{color:#b75922}
#devBox .separator{display:flex;align-items:center;justify-content:space-between;gap:6px;border-top:2px dashed #e2cbb0;padding-top:12px}
#devBox .separator span{font-size:16px;color:#7f5364}
#devBox .separator button{min-height:32px;font-size:15px;color:#714a74;background:#f0e1ed;padding:4px 12px}
#devBox .tools{margin:8px 0 10px}
#devBox .tools button{justify-content:flex-start;background:#f1e7d8;padding:7px 12px;min-height:42px}
#devBox .tools button i{margin-left:auto;flex:none;width:36px;height:21px;border-radius:20px;background:#b5a6a2;position:relative}
#devBox .tools button i:before{content:'';position:absolute;top:3px;left:3px;width:15px;height:15px;border-radius:50%;background:white;box-shadow:0 1px 3px #471f4266;transition:transform .15s}
#devBox .tools [aria-pressed=true]{color:#155b51;background:#d9eee1}
#devBox .tools [aria-pressed=true] i{background:var(--green)}
#devBox .tools [aria-pressed=true] i:before{transform:translateX(15px)}
#devBox .actions button{border:1px solid #d1bba3;font-size:16px;padding:5px;color:#5d396a}
#devBox .help{font-size:14px;color:var(--muted);margin:12px 0 0;line-height:1.45}
#devBox footer{background:#f4e6d4;padding:12px 24px}
#devBox footer span{font-size:14px;color:#775868}
#devBox footer button{padding:6px 16px;min-width:112px}
#devBox [data-act=exit]{color:#923f3e;background:#ffeede}
#devBox #devResume{background:#b84044;box-shadow:0 3px #862e39;color:white;outline:1px dashed #ffd1bd;outline-offset:-5px;margin-left:auto}
#devBox #devResume:focus{outline:3px solid #226282;outline-offset:1px}
@media (hover:hover){#devBox button:not(:disabled):hover{filter:brightness(.96);box-shadow:0 2px 0 #975659,0 0 0 2px #d48b65}}
#devButton,#devReadout{position:fixed;z-index:6;top:max(21px,env(safe-area-inset-top));color:#fff7db;font:16px/1.25 var(--f);background:#482655ed;box-shadow:0 3px #2f173ccc}
#devButton{right:84px;padding:7px 12px;outline:1px dashed #ffc879;outline-offset:-4px}
#devButton svg{color:#ffdb6c;width:16px}
#devReadout{pointer-events:none;left:22px;top:max(84px,calc(68px + env(safe-area-inset-top)));font:600 13px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:pre-wrap;max-width:calc(100vw - 44px);border-radius:12px;padding:7px 12px}
.dev-flying #tSkill,.dev-flying #tDash,.dev-flying #tCrouch canvas,.dev-flying #tJump canvas,.dev-flying #hint,.dev-flying #talk,.dev-flying #cap,.dev-flying #card{display:none!important}
.dev-flying #tJump,.dev-flying #tCrouch{width:80px;height:80px;right:20px;border-radius:50%;background:#267969;outline:2px dashed #fff6c9;outline-offset:-7px;color:white;box-shadow:0 4px #154c42;font-size:17px}
.dev-flying #tJump{bottom:calc(var(--b) + 96px)}
.dev-flying #tCrouch{bottom:var(--b);background:#64517f;box-shadow:0 4px #412e5b}
.dev-flying #tJump:before{content:'↑ 上升'}.dev-flying #tCrouch:before{content:'↓ 下降'}
@media(max-width:540px){
  #devBox{font-size:16px;width:calc(100vw - 20px);border-radius:21px}
  #devBox header{padding:12px 14px;gap:9px}#devBox h2{font-size:22px}
  #devBox .content{padding:14px 13px 10px}
  #devBox .chapters,#devBox .tools{gap:7px 8px}
  #devBox .levels,#devBox .actions{gap:6px}
  #devBox .levels button,#devBox .actions button{font-size:15px;gap:4px}
  #devBox .chapters button{padding:6px 8px;gap:5px;font-size:15px}
  #devBox .chapters button i{font-size:13px;width:23px;height:23px}
  #devBox .chapters svg,#devBox .actions svg{display:none}
  #devBox .tools button{padding:7px 9px;gap:6px;font-size:15px}
  #devBox footer{padding:11px 14px;justify-content:space-between}
  #devBox footer button{padding:6px 10px;font-size:16px}
  #devButton{right:82px;padding:6px 9px;font-size:14px;gap:3px}
  #devReadout{left:12px;max-width:calc(100vw - 24px);font-size:12px}
}
@media(max-width:380px){#devButton svg{display:none}#devButton{right:78px;min-width:45px}#devBox .tools svg{width:17px}}
@media(max-width:420px){
  .dev-mode #hud .tl{gap:10px}.dev-mode #hud .chip{gap:5px}
  .dev-mode #hud .st{gap:4px}.dev-mode #hud .st i{width:clamp(18px,5.6vw,24px);height:clamp(18px,5.6vw,24px)}
}
@media(max-width:355px){
  .dev-mode #hud{padding-left:10px}.dev-mode #hud .tl{gap:6px}
  .dev-mode #hud .chip svg{width:33px}.dev-mode #hud .chip b{font-size:25px}.dev-mode #hud .chip small{font-size:15px}
  #devBox .levels svg{display:none}
}
@media(max-height:590px){
  #devBox{width:min(860px,calc(100vw - 2 * max(14px,env(safe-area-inset-left))));border-radius:18px;font-size:15px}
  #devBox header{padding:6px 18px}#devBox h2{font-size:20px}#devBox .patch{display:none!important}
  #devBox header>div{display:flex;align-items:center;gap:12px}#devBox .content{padding:10px 16px}
  #devBox footer{padding:6px 16px}#devBox .chapters,#devBox .tools{grid-template-columns:repeat(3,minmax(0,1fr));margin:9px 0}
  #devBox .tools{grid-template-columns:repeat(4,minmax(0,1fr))}#devBox .tools svg{display:none}
  #devBox .chapters button,#devBox .levels button,#devBox .tools button{min-height:36px;padding-block:4px}
  #devBox .separator{padding-top:6px}
}
@media(max-height:590px) and (max-width:650px){#devBox .chapters,#devBox .tools{grid-template-columns:repeat(2,minmax(0,1fr))}#devBox header small{display:none}}
@media(min-width:680px) and (max-height:490px){
  #devBox .content{display:grid;grid-template-columns:1.13fr 1fr;gap:18px;align-items:start}
  #devBox .chapters,#devBox .tools{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0 0}
  #devBox .chapters button{padding-inline:6px;gap:5px}
  #devBox .chapters svg,#devBox .actions svg{display:none}
  #devBox .separator{padding-top:0;border:0;height:36px}
  #devBox .actions,#devBox .help{margin-top:8px}
  #devBox .actions button{min-height:36px;font-size:15px}
  #devBox .columns{min-width:0}
}
`;

export function makePanel(action) {
  const root = document.createElement('div');
  root.innerHTML = `<style>${style}</style>
    <button id="devButton" type="button" data-act="open" aria-label="打开开发者模式" hidden>${icon('star')}<span>开发</span></button>
    <div id="devReadout" hidden></div>
    <dialog id="devBox" aria-labelledby="devHeading">
      <header><div class="patch">${icon('star')}</div><div><h2 id="devHeading">开发者模式</h2><small>独立试玩 · 不写入正式存档</small></div>
        <button data-act="back" aria-label="取消并关闭">${icon('x')}</button></header>
      <div class="content">
        <div class="columns shelf">
        <div class="levels"></div>
        <div class="chapters"></div>
        </div>
        <div class="columns kit">
        <div class="separator"><span>调试工具</span><button data-act="toggle" data-toggle="speed"></button></div>
        <div class="tools">${[['fly','自由飞行'],['immune','免疫死亡'],['slow','半速运行'],['info','实时数据']].map(([k,t]) => `<button data-act="toggle" data-toggle="${k}">${icon(k)}${t}<i></i></button>`).join('')}</div>
        <div class="actions">
          <button data-act="mark">${icon('mark')}记下位置</button>
          <button data-act="recall">${icon('recall')}回到标记</button>
          <button data-act="checkpoint">${icon('checkpoint')}回记录点</button>
        </div>
        <p class="help"></p>
        </div>
      </div>
      <footer><button data-act="exit">退出到标题</button><span></span><button id="devResume" data-act="resume">开始调试</button></footer>
    </dialog>`;
  document.body.append(root);
  const dialog = $('devBox'), status = $('devButton');
  dialog.addEventListener('pointerdown', () => { delete dialog.dataset.held; dialog.classList.remove('pad'); });
  root.addEventListener('click', e => {
    if (dialog.dataset.held && e.detail) { delete dialog.dataset.held; return; }
    const b = e.target.closest('button[data-act]');
    if (b && !b.disabled) action(b.dataset.act, b);
  });
  dialog.addEventListener('cancel', e => { e.preventDefault(); action('back'); });
  return { dialog, status, label: status.querySelector('span'), info: $('devReadout'), list: dialog.querySelector('.content'),
    tabs: [], close: () => root.remove() };
}

export function showChapters(ui, levels, idx, here) {
  // 从注册表读取，既支持分章关卡，也支持直接实现 build 的独立关卡。
  if (ui.tabs.length !== levels.length) {
    const icons = new Map([['glide', 'feather'], ['hook', 'clock'], ['flip', 'moon']]);
    ui.tabs = levels.map((level, i) => {
      const b = document.createElement('button');
      b.dataset.act = 'tab'; b.dataset.tab = i; b.dataset.skill = level.skill || '';
      b.innerHTML = icon(icons.get(level.skill) || 'star') + '<span></span>';
      b.lastElementChild.textContent = level.name;
      return b;
    });
    ui.dialog.querySelector('.levels').replaceChildren(...ui.tabs);
  }
  ui.tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
  const level = levels[idx], chapters = level.chapters?.length ? level.chapters : [level];
  const buttons = chapters.map((ch, i) => {
    const playing = here && here[0] === idx && here[1] === i;
    const b = document.createElement('button');
    b.dataset.act = 'jump'; b.dataset.go = i;
    if (playing) b.setAttribute('aria-current', 'step');
    if (ch.bridge) b.classList.add('bridge');
    b.innerHTML = '<i></i><span></span>' + icon(playing ? 'recall' : 'chevron');
    b.firstElementChild.textContent = ch.bridge ? '间章' : String(i + 1).padStart(2, '0');
    b.querySelector('span').textContent = ch.name;
    return b;
  });
  ui.dialog.querySelector('.chapters').replaceChildren(...buttons);
}

export function showTools(ui, options, { active, inLevel: inGame, cine, mark, name, touch, pad }) {
  const find = q => ui.dialog.querySelector(q);
  for (const el of ui.dialog.querySelectorAll('.tools button')) el.setAttribute('aria-pressed', String(options[el.dataset.toggle]));
  find('[data-toggle=speed]').textContent = '飞行速度　' + ['慢速','常速','快速'][options.speed] + ' ↻';
  find('.actions').hidden = !inGame;
  for (const el of ui.dialog.querySelectorAll('.actions button')) el.disabled = cine || (el.dataset.act === 'recall' && !mark);
  find('[data-act=exit]').hidden = !active;
  find('#devResume').hidden = !inGame;
  find('#devResume').textContent = active ? '继续调试' : '原地调试';
  find('footer span').textContent = inGame ? (active ? '' : name) : '选择章节直接进入，设置仅本次有效';
  const flight = touch ? '用右侧箭头升降。' : pad ? 'A 升，LT 降，方向键上切换飞行。' : '空格升，C 降，F 切换飞行。';
  const help = touch ? '进游戏后，点右上角「开发」可再打开面板。'
    : pad ? '方向键选择，A 确认，B 返回，LB / RB 换关。'
    : '方向键选择，回车确认。进游戏后用 F 切换飞行，F2 打开面板。';
  find('.help').textContent = cine ? '过场结束后可飞行和定位，也可以直接跳章。' :
    options.fly ? '飞行时暂停机关与拾取。' + flight :
    (inGame && !pad ? '点章节从头开始。标记只记录本章的位置和视角。' : help);
}
