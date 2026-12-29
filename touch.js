/* Later app: three controls that answer the finger (MAIN, Dec 30; from the "12 app parts" video, Kyson: "add those 3 onto html
   then i'll take a look at them and see if i want to keep them").
     V.NEW3.slider  Wait Time: drag 1 to 10 minutes, the number grows as you go (a big hourglass over it was cut: Kyson, Dec 30, "looks horrible")
     V.NEW3.hold    hold a snack time (its row in Settings, its card on Home): it lifts and Edit, Turn Off, Delete come up
     V.NEW3.lit     a snack time switched off goes dark, switched on it lights up again
   Each switches off here on its own. Like glass.js, nothing here knows the app: app.js passes in what to do and the haptics.
   Only transform and opacity move. Reduced motion: the finger still moves things, nothing springs, slides or grows by itself. */
window.TOUCH = (function () {
  'use strict';
  const V = window.V = window.V || {};
  V.NEW3 = { slider: true, hold: true, lit: true };
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  // ================================================================ 1 the wait slider
  const MIN = 1, MAX = 10;
  const vars = (v) => `--t:${((v - MIN) / (MAX - MIN)).toFixed(4)};--z:${(0.86 + 0.26 * (v - MIN) / (MAX - MIN)).toFixed(4)}`;
  V.waitSlider = (min) => {
    const n = clamp(Math.round(min), MIN, MAX);
    return `<div class="tw" data-wait style="${vars(n)}">
      <div class="tw-n"><b data-n>${n}</b><small>min</small></div>
      <div class="tw-s" data-noswipe role="slider" tabindex="0" aria-label="Wait Time" aria-valuemin="${MIN}" aria-valuemax="${MAX}" aria-valuenow="${n}" aria-valuetext="${n} minute${n === 1 ? '' : 's'}">
        <div class="tw-t"><i class="tw-f"></i>${Array.from({ length: MAX - MIN + 1 }, (_, i) => `<i class="tw-d" style="--i:${i / (MAX - MIN)}"></i>`).join('')}</div><i class="tw-k"></i></div>
      <div class="tw-e"><span>1 min</span><span>10 min</span></div></div>`;
  };
  // hooks: tick() a haptic, held(on) a finger is on it, pick(minutes) it settled on a new one
  function slider(box, h) {
    const s = box.querySelector('.tw-s'), num = box.querySelector('[data-n]'), KNOB = 44;
    let n = +s.getAttribute('aria-valuenow'), saved = n, d = null, glide = 0;
    const show = (v) => {
      const st = box.style; vars(v).split(';').forEach((x) => { const i = x.indexOf(':'); st.setProperty(x.slice(0, i), x.slice(i + 1)); });
      const to = clamp(Math.round(v), MIN, MAX); if (to === n) return;
      n = to; num.textContent = n; s.setAttribute('aria-valuenow', n); s.setAttribute('aria-valuetext', `${n} minute${n === 1 ? '' : 's'}`); h.tick();
    };
    const ease = (ms) => { box.classList.add('glide'); clearTimeout(glide); glide = setTimeout(() => box.classList.remove('glide'), ms); };
    const keep = () => { if (n !== saved) { saved = n; h.pick(n); } };
    const at = (x) => { const r = s.getBoundingClientRect(), k = r.width / s.offsetWidth || 1, w = s.offsetWidth - KNOB; return { px: (x - r.left) / k - KNOB / 2, w }; };
    s.addEventListener('pointerdown', (e) => {
      if (d || e.button > 0) return;
      const { px, w } = at(e.clientX), knob = (parseFloat(box.style.getPropertyValue('--t')) || 0) * w, on = Math.abs(px - knob) <= KNOB / 2 + 6;
      d = { id: e.pointerId, off: on ? px - knob : 0 };
      try { s.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      e.preventDefault(); h.held(true); box.classList.add('held');
      if (!on) { ease(200); show(MIN + (MAX - MIN) * clamp(px / w, 0, 1)); }   // a tap on the bar: the knob comes to the finger
    });
    s.addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; const { px, w } = at(e.clientX); show(MIN + (MAX - MIN) * clamp((px - d.off) / w, 0, 1)); });
    const end = (e) => { if (!d || e.pointerId !== d.id) return; d = null; box.classList.remove('held'); h.held(false); ease(320); show(n); keep(); };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); s.addEventListener('lostpointercapture', end);
    s.addEventListener('keydown', (e) => {   // a keyboard, and VoiceOver's swipe up and down
      const to = { ArrowRight: n + 1, ArrowUp: n + 1, ArrowLeft: n - 1, ArrowDown: n - 1, PageUp: n + 3, PageDown: n - 3, Home: MIN, End: MAX }[e.key]; if (to === undefined) return;
      e.preventDefault(); ease(320); show(clamp(to, MIN, MAX)); keep();
    });
  }

  // ================================================================ 2 hold a snack time
  const HOLD_MS = 420, PRESS_MS = 110, GAP = 10, ROW = 54, PAD = 8;
  let open = null;   // the menu that's up: { host, src, close }
  // host: where it's drawn (the layer over the screen). items: [{ key, label, tile }]. hooks: tick(), pick(key), closed()
  function lift(src, layer, items, h, finger) {
    if (open) open.close(true);
    const box = src.closest('.m3-sg') && src.classList.contains('m3-sr') ? src.closest('.m3-sg') : src, dv = layer.getBoundingClientRect(), k = dv.width / layer.offsetWidth || 1;
    const r = src.getBoundingClientRect(), b = box.getBoundingClientRect(), H = layer.offsetHeight, menuH = items.length * ROW + PAD * 2;
    // the finger has squeezed it a little (.holding), so its real size is offsetWidth / Height round the same middle
    const w = box.offsetWidth, ht = src.offsetHeight, x = ((b.left + b.right) / 2 - dv.left) / k - w / 2, y = ((r.top + r.bottom) / 2 - dv.top) / k - ht / 2;
    const cs = getComputedStyle(layer), top = (parseFloat(cs.getPropertyValue('--top')) || 0) + 10, low = H - Math.max(20, parseFloat(cs.getPropertyValue('--home')) || 0) - menuH - GAP - ht;
    const to = Math.max(Math.min(y, low), Math.min(top, low));   // up or down just enough for the menu to fit under it
    const grow = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.0125;   // each side of the lifted card (scale 1.025 in touch.css)
    const host = document.createElement('div'); host.className = 'tm k3d m3 h3';
    host.style.cssText = `--dy:${(to - y).toFixed(1)}px`;
    host.innerHTML = `<div class="tm-bg" data-act="hold-close" aria-label="Close"></div><div class="tm-c${box === src ? '' : ' tm-r'}" style="left:${x}px;top:${y}px;width:${w}px;height:${ht}px"></div>
      <div class="tm-m" role="menu" style="left:${(x - w * grow).toFixed(1)}px;top:${(to + ht * (1 + grow) + GAP).toFixed(1)}px"><div class="tm-in">${items.map((it) => `<div class="tm-i" role="menuitem" data-act="hold-pick" data-arg="${it.key}">${it.tile}<span>${it.label}</span></div>`).join('')}</div></div>`;
    const c = src.cloneNode(true); c.classList.remove('holding'); c.removeAttribute('data-hold');
    [c, ...c.querySelectorAll('*')].forEach((el) => { ['data-act', 'data-live', 'role', 'tabindex', 'id'].forEach((a) => el.removeAttribute(a)); });
    c.setAttribute('aria-hidden', 'true'); host.querySelector('.tm-c').appendChild(c);
    layer.appendChild(host); src.style.visibility = 'hidden';
    void host.offsetWidth; host.classList.add('on'); h.tick();

    // the finger that opened it can slide onto a choice and let go, as on the iPhone
    const rows = [...host.querySelectorAll('.tm-i')]; let hot = null, moved = false, x0 = finger ? finger.x : 0, y0 = finger ? finger.y : 0;
    const under = (e) => rows.find((el) => { const q = el.getBoundingClientRect(); return e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY < q.bottom; }) || null;
    const heat = (el) => { if (el === hot) return; if (hot) hot.classList.remove('hot'); hot = el; if (hot) { hot.classList.add('hot'); h.tick(); } };
    const block = (e) => { if (e.cancelable) e.preventDefault(); };
    const move = (e) => { if (!finger || e.pointerId !== finger.id) return; if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < 10) return; moved = true; heat(under(e)); };
    const off = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.removeEventListener('touchmove', block); finger = null; };
    const up = (e) => { if (!finger || e.pointerId !== finger.id) return; const el = e.type === 'pointerup' && moved ? hot : null; off(); heat(null); h.lifted(); if (el) h.pick(el.dataset.arg); };
    if (finger) { addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('touchmove', block, { passive: false }); }
    const me = open = { host, close: (now) => {
      if (open === me) open = null; off(); if (src.isConnected && now) src.style.visibility = '';
      if (now) { host.remove(); h.closed(); return; }
      host.classList.remove('on'); host.classList.add('out'); host.style.pointerEvents = 'none'; h.closed();
      setTimeout(() => { src.style.visibility = ''; host.remove(); }, 210);
    } };
    if (!finger) h.lifted();
    return me;
  }
  // hooks: ready() may a hold start, items(id), layer, tick(), pick(key, id), closed(), lifted() the finger that held it let go
  function hold(device, h) {
    let p = null;
    const stop = () => { if (!p) return; clearTimeout(p.t1); clearTimeout(p.t2); p.el.classList.remove('holding'); removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); p = null; };
    const move = (e) => { if (p && e.pointerId === p.id && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) stop(); };
    const start = (el, finger) => { const id = el.dataset.hold, list = h.items(id); if (list) lift(el, h.layer, list, { tick: h.tick, lifted: h.lifted, closed: h.closed, pick: (k) => h.pick(k, id) }, finger).id = id; };
    device.addEventListener('pointerdown', (e) => {
      stop(); const el = e.target.closest('[data-hold]');
      if (!el || !V.NEW3.hold || open || e.button > 0 || e.isPrimary === false || e.target.closest('.sw, .h3-cap, .h3-stub') || !h.ready()) return;
      p = { el, id: e.pointerId, x: e.clientX, y: e.clientY };
      p.t1 = setTimeout(() => el.classList.add('holding'), PRESS_MS);
      p.t2 = setTimeout(() => { const f = { id: p.id, x: p.x, y: p.y }; stop(); if (el.isConnected && h.ready()) start(el, f); }, HOLD_MS);
      addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
    });
    // a right click on a laptop; and Android's own long press must not put its menu over ours
    device.addEventListener('contextmenu', (e) => { const el = e.target.closest('[data-hold]'); if (!el || !V.NEW3.hold) return; e.preventDefault(); if (e.button === 2 && !open && !p && h.ready()) { start(el, null); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { e.preventDefault(); open.close(); } });
  }
  return { slider, hold, get open() { return open; }, close: (now) => { if (open) open.close(now); } };
})();
