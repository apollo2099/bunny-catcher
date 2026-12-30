/** 手机单人模式复用原有按钮和存档，切回桌面时恢复 DOM 顺序。 */
const phoneUI = (() => {
  const get = id => document.getElementById(id);
  const wrap = get('wrap'), quest = get('questCard'), menu = wrap.querySelector('.menu');
  const small = matchMedia('(max-width:620px), (pointer:coarse) and (max-width:1024px)');
  const en = window.I18N && I18N.en;
  let active = false, wide = false;
  const stick = document.createElement('div');
  stick.id = 'thumbPad';
  stick.setAttribute('aria-hidden','true');
  wrap.append(stick);

  function control(id, symbol, label) {
    const button = document.createElement('button');
    button.id = id;
    button.className = 'btn sm';
    button.textContent = symbol;
    button.title = label;
    button.setAttribute('aria-label',label);
    get('hudTR').append(button);
    return button;
  }
  const toggle = control('phoneMenu','☰',en ? 'Game menu' : '游戏菜单');
  const lens = control('phoneLens','−',en ? 'Wide view' : '远景');
  const pause = get('btnPause'), grab = get('btnGrab');
  const sounds = [get('btnMusic'),get('btnSound')];
  function expand(panel) {
    wrap.classList.toggle('toolsOpen',panel === menu);
    wrap.classList.toggle('questOpen',panel === quest);
    toggle.setAttribute('aria-expanded',String(panel === menu));
    toggle.textContent = panel === menu ? '×' : '☰';
    if (active) quest.setAttribute('aria-expanded',String(panel === quest));
  }
  toggle.onclick = () => expand(wrap.classList.contains('toolsOpen') ? null : menu);
  quest.addEventListener('click',() => {
    if (active) expand(wrap.classList.contains('questOpen') ? null : quest);
  });
  quest.addEventListener('keydown',e => {
    if (active && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      quest.click();
    }
  });
  menu.addEventListener('click',e => {
    if (active && e.target.closest('.mb')) expand(null);
  });
  wrap.addEventListener('pointerdown',e => {
    if (active && !e.target.closest('#questCard,#phoneMenu,.menu')) expand(null);
  },true);
  lens.onclick = () => {
    wide = !wide;
    lens.textContent = wide ? '+' : '−';
    lens.title = wide ? (en ? 'Zoom in' : '近景') : (en ? 'Wide view' : '远景');
    lens.setAttribute('aria-label',lens.title);
    window.dispatchEvent(new Event('resize'));
  };
  function sync(vs) {
    const next = small.matches && !vs;
    if (next === active) return;
    active = next;
    wrap.classList.toggle('phone',active);
    expand(null);
    if (active) {
      // 暂停常驻，音量设置只在展开时占位。
      get('hudTR').append(pause);
      menu.append(...sounds);
      quest.tabIndex = 0;
      quest.setAttribute('role','button');
    } else {
      grab.before(pause,...sounds);
      for (const key of ['role','tabindex','aria-expanded']) quest.removeAttribute(key);
    }
  }
  function zoom(width,height) {
    const near = width > height ? Math.min(1,height/480) : .925;
    return Math.max(.55,wide ? near * .7 : near);
  }
  function start(joy,event) {
    const pad = stick.getBoundingClientRect();
    const x = pad.left + pad.width/2, y = pad.top + pad.height/2;
    // 摇杆下方有时正好是建筑，拖动时不能打开建造窗口。
    if (pad.width && Math.hypot(event.clientX-x,event.clientY-y) <= pad.width/2) {
      event.stopImmediatePropagation();
      joy.sx += x - event.clientX;
      joy.sy += y - event.clientY;
    }
  }
  function frame(moving,feet,height) {
    if (stick.hidden !== moving) stick.hidden = moving;
    // 镜头抵达地图边缘时，给角色头顶和脚下让出空间。
    wrap.classList.toggle('northEdge',feet < Math.min(200,height*.45));
    wrap.classList.toggle('southEdge',feet > height - Math.min(245,height*.4));
  }
  function drag(joy) {
    const dx = joy.x - joy.sx, dy = joy.y - joy.sy;
    const distance = Math.hypot(dx,dy);
    // 长拖后让摇杆基座跟随手指，回拉一小段就能转向。
    if (distance > 44) {
      joy.sx = joy.x - dx * 44 / distance;
      joy.sy = joy.y - dy * 44 / distance;
    }
  }
  const tips = en ? [
    'Drag anywhere to walk. Try the circle below!',
    'Stay near a bunny. Tap 🎯 when the bar reaches gold!',
    'Take your bunny to the blue drop-off circle.',
    'Wait for someone to adopt your bunny.',
    'Walk to the yellow counter to pick up coins.',
    'Stand still on the backpack circle to upgrade.',
    'Tap ☰ and then 📖 to see your bunnies!'
  ] : [
    '按住左下角圆圈拖动，或在空地上滑动来走路！',
    '靠近兔兔等进度走满，进入金色区时点 🎯 有奖励！',
    '带兔兔走到蓝色卸货圈里。',
    '等新主人来领养兔兔吧！',
    '走到黄色收银台捡金币。',
    '站在背包圈里不动，就能升级。',
    '点右上角 ☰，再点 📖 看看兔兔图鉴！'
  ];
  return {get active(){return active;},sync,zoom,start,drag,frame,tips};
})();
