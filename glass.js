/* Later app: the three glass controls (MAIN, Dec 29; Kyson picked all three off the board, board/live.js is the spec).
     GLASS.tabs   the tab bar bends under the finger, its capsule bends with it, then it springs back flat
     GLASS.range  Progress' Week / Month / All time: the highlight stretches to the next one, then its tail snaps in
     GLASS.menu   Home's frosted menu: slides in from the right, drag it right to close
   All three move on springs in ONE frame loop that stops when nothing moves, so a page at rest costs nothing. At rest every
   control is plain CSS (glass.css), exactly where it was; the moving drawing is only there while it moves.
   Nothing here knows the app: app.js passes in what to do (hooks) and the haptics. Reduced motion: no bend, stretch or slide. */
window.GLASS = (function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------------------------------------------------------- springs, one loop for all
  const live = new Set(); let raf = 0, last = 0;
  class Spring {
    constructor(x, k, c) { this.x = this.to = x; this.v = 0; this.k = k; this.c = c; }
    set(x) { this.x = this.to = x; this.v = 0; }
    step(dt) { for (let n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; n > 0; n--) { this.v += (-this.k * (this.x - this.to) - this.c * this.v) * h; this.x += this.v * h; } }
    get still() { return Math.abs(this.x - this.to) < 0.05 && Math.abs(this.v) < 0.6; }
  }
  // steps the springs; true while any still moves. One that has arrived sits exactly on its target
  const run = (springs, dt) => { let moving = false; for (const s of springs) { if (s.still) { s.x = s.to; s.v = 0; } else { s.step(dt); moving = true; } } return moving; };
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0.001, 0.034); last = now;
    // one control that fails must not freeze the others, or keep the loop running
    for (const u of [...live]) { let on = false; try { on = u(dt, now); } catch (e) { live.delete(u); raf = live.size ? requestAnimationFrame(frame) : 0; throw e; } if (!on) live.delete(u); }
    raf = live.size ? requestAnimationFrame(frame) : 0;
  }
  const wake = (u) => { live.add(u); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  // a rounded bar's outline (w x h at x0, y0, corners r) with every point pushed down by dip(x)
  const outline = (x0, y0, w, h, r, dip) => {
    let d = ''; const add = (px, py) => { d += `${d ? 'L' : 'M'}${px.toFixed(2)} ${(py + dip(px, py)).toFixed(2)}`; };
    const n = Math.max(2, Math.round((w - 2 * r) / 6)), arc = (ax, ay, a0) => { for (let i = 0; i <= 12; i++) { const a = a0 + (Math.PI / 2) * (i / 12); add(ax + r * Math.cos(a), ay + r * Math.sin(a)); } };
    for (let i = 0; i <= n; i++) add(x0 + r + (w - 2 * r) * (i / n), y0); arc(x0 + w - r, y0 + r, -Math.PI / 2);
    arc(x0 + w - r, y0 + h - r, 0); for (let i = 0; i <= n; i++) add(x0 + w - r - (w - 2 * r) * (i / n), y0 + h); arc(x0 + r, y0 + h - r, Math.PI / 2); arc(x0 + r, y0 + r, Math.PI);
    return d + 'Z';
  };

  // A tap that acts when the finger lifts, not on the click after it: a browser can throw that click away for a second after a
  // swipe (measured Dec 30: Chrome lost 4 to 6 taps in 6). The click it would still send is stopped, so nothing runs twice. A mouse,
  // a keyboard and VoiceOver send no touch, and click as always
  function quick(el, pick) {
    let t0 = null;
    el.addEventListener('touchstart', (e) => { const p = e.touches[0]; t0 = e.touches.length === 1 ? { x: p.clientX, y: p.clientY, to: pick(e.target) } : null; }, { passive: true });
    el.addEventListener('touchmove', (e) => { const p = e.touches[0]; if (t0 && Math.hypot(p.clientX - t0.x, p.clientY - t0.y) > 10) t0 = null; }, { passive: true });
    el.addEventListener('touchcancel', () => { t0 = null; });
    el.addEventListener('touchend', (e) => { const m = t0; t0 = null; if (!m || !m.to || !m.to.isConnected || !e.cancelable) return; e.preventDefault(); m.to.click(); });
  }

  // ================================================================ 1 the bending tab bar
  // A tab switch draws a new page with a new bar while the old one fades, so the bend's state is shared: every bar on
  // screen is only a view of it, and the bounce carries on across the switch.
  const B = { d: new Spring(0, 360, 11), cx: new Spring(0, 900, 56), cap: new Spring(0, 340, 27), views: new Set(), held: false, w: 0, box: null };
  addEventListener('resize', () => { B.box = null; });
  const P = 6, SIG = 2 * 46 * 46;
  const bendTick = (dt) => {
    const moving = run([B.d, B.cx, B.cap], dt) || B.held;
    for (const v of [...B.views]) { if (!v.bar.isConnected) B.views.delete(v); else if (moving) v.draw(); else v.rest(); }
    return moving;
  };
  /* bar: the .tabs element. hooks: { cur, pick(i), tick(), busy(), drag(on) } */
  function tabs(bar, hooks) {
    const tabEls = [...bar.querySelectorAll('.tab')], n = tabEls.length, pill = bar.querySelector('.tab-pill'), frost = bar.querySelector('.tb-frost'), cur = hooks.cur;
    if (!pill || !frost || !n) return;
    let geo = null, svg = null, parts = null, g = null, dragged = false;
    // the bar's own px (the page can be zoomed: k). Measured on every touch; a new page's bar (known) takes the last one's size,
    // since asking for it there made the browser lay the page out twice (Dec 30: 20 ms of every tab switch at phone speed)
    const size = (known) => {
      if (!known || !B.box) { const h = bar.offsetHeight, scr = bar.offsetParent; B.box = { W: bar.offsetWidth, H: h, gap: scr ? scr.clientHeight - bar.offsetTop - h : 26 }; }
      const { W, H, gap } = B.box, sw = (W - 2 * P) / n;
      geo = { W, H, sw, deep: clamp((gap - 2) / 1.16, 8, 15), slot: (i) => P + sw * (i + 0.5) };   // never dips off the screen's foot
      if (B.w !== W) { B.w = W; if (!B.held) { B.d.set(0); B.cx.set(geo.slot(cur)); B.cap.set(geo.slot(cur)); } }
      return geo;
    };
    const local = (x) => { const r = bar.getBoundingClientRect(); return (x - r.left) / (r.width / bar.offsetWidth || 1); };
    const near = (px) => clamp(Math.floor((px - P) / geo.sw), 0, n - 1);
    const build = () => {   // the moving drawing: made on the first touch, then kept with the bar
      const dark = !!bar.closest('.dark'), id = 'tb' + Math.random().toString(36).slice(2, 7), { W, H } = geo;
      const icons = (cls) => tabEls.map((t, i) => { const s = t.querySelector(cls); return `<g data-t="${i}"><g transform="translate(-13 -13) scale(${26 / 24})" fill="${s.getAttribute('fill') || 'none'}"${s.getAttribute('stroke') ? ` stroke="${s.getAttribute('stroke')}" stroke-width="${s.getAttribute('stroke-width')}" stroke-linecap="round" stroke-linejoin="round"` : ''}>${s.innerHTML}</g></g>`; }).join('');
      const draw = (html) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'tb-svg'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('aria-hidden', 'true'); s.innerHTML = html; return s; };
      // the same colours as .tabs, .tab-pill and .tab in home3d.css, so starting and stopping can't be seen
      const stops = dark ? ['#FFFFFF', '#EEF0F7', '#CDD3E6'] : ['#5B6594', '#3A4270', '#2B3155'];
      const under = draw(`<defs><linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${dark ? 0.18 : 1}"/><stop offset=".3" stop-color="#fff" stop-opacity="${dark ? 0.1 : 0.9}"/></linearGradient></defs>
        <path class="f" fill="${dark ? 'rgba(26,27,40,.86)' : 'rgba(255,255,255,.84)'}"/><path class="e" fill="none" stroke="url(#${id}t)" stroke-width=".5"/><g class="l">${icons('.ti-l')}</g>`);
      svg = draw(`<defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${stops[0]}"/><stop offset=".48" stop-color="${stops[1]}"/><stop offset="1" stop-color="${stops[2]}"/></linearGradient>
        <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${dark ? 1 : 0.3}"/><stop offset=".12" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${dark ? 0.12 : 0.25}"/></linearGradient><clipPath id="${id}k"><path/></clipPath></defs>
        <path class="c" fill="url(#${id}c)"/><path class="s" fill="url(#${id}s)"/><path class="r" fill="none" stroke="url(#${id}r)" stroke-width="1"/><g clip-path="url(#${id}k)"><g class="h">${icons('.ti-f')}</g></g>`);
      bar.insertBefore(under, pill); pill.after(svg); const q = (s) => svg.querySelector(s);
      parts = { fill: under.querySelector('.f'), edge: under.querySelector('.e'), rim: q('.r'), caps: [q('clipPath path'), q('.c'), q('.s')], marks: [...under.querySelectorAll('[data-t]'), ...svg.querySelectorAll('[data-t]')] };
    };
    const view = {
      bar,
      draw() {
        if (!geo) size(); if (!svg) build();
        const { W, H, slot } = geo, dip = (px) => B.d.x * Math.exp(-((px - B.cx.x) * (px - B.cx.x)) / SIG), warp = (px, py) => dip(px) * (0.84 + 0.32 * (py / H));
        const c = clamp(B.cap.x, slot(0) - 4, slot(n - 1) + 4), o = outline(0, 0, W, H, H / 2, warp), q = outline(c - geo.sw / 2, P, geo.sw, H - 2 * P, H / 2 - P, warp);
        bar.classList.add('bend'); parts.fill.setAttribute('d', o); parts.edge.setAttribute('d', outline(0.25, 0.25, W - 0.5, H - 0.5, H / 2 - 0.25, warp));
        for (const p of parts.caps) p.setAttribute('d', q);
        parts.rim.setAttribute('d', outline(c - geo.sw / 2 + 0.5, P + 0.5, geo.sw - 1, H - 2 * P - 1, H / 2 - P - 0.5, warp));
        for (const m of parts.marks) { const x = slot(+m.dataset.t); m.setAttribute('transform', `translate(${x.toFixed(2)} ${(H / 2 + dip(x)).toFixed(2)})`); }
        frost.style.clipPath = frost.style.webkitClipPath = `path("${outline(0, 30, W, H, H / 2, (px, py) => warp(px, py - 30))}")`;
        pill.style.transform = `translateX(${(c - geo.sw / 2 - P).toFixed(1)}px) translateY(${dip(c).toFixed(1)}px)`;
      },
      rest() { bar.classList.remove('bend'); frost.style.clipPath = frost.style.webkitClipPath = ''; pill.style.transform = ''; },
    };
    B.views.add(view);
    const fx = (px) => clamp(px, geo.slot(0) - 14, geo.slot(n - 1) + 14);
    const hot = (i) => { if (g && g.hot !== i) { g.hot = i; hooks.tick(); } tabEls.forEach((t, k) => t.classList.toggle('hot', k === i)); };   // one tick for each tab the capsule goes to
    const letGo = (i) => {   // back up past flat, then settles; the capsule goes to the tab that's open
      B.held = false; B.d.k = 360; B.d.c = 11; B.d.to = 0; B.cx.to = B.cap.to = geo.slot(i);
      if (g) { clearTimeout(g.hold); if (g.on) hooks.drag(false); } g = null;
      bar.classList.remove('drag'); tabEls.forEach((t) => t.classList.remove('hot')); wake(bendTick);
    };
    // the bar this one replaced was held (the page redrew under the finger) or is still bouncing: carry on from there
    size(true);
    if (B.held) { B.held = false; hooks.drag(false); B.d.to = 0; }
    if (B.cap.to !== geo.slot(cur) || !B.cap.still || !B.d.still) { B.cap.to = geo.slot(cur); if (B.d.to === 0) B.cx.to = geo.slot(cur); }
    if (Math.abs(B.cap.x - B.cap.to) > 0.05 || !B.d.still) { view.draw(); wake(bendTick); }

    const slide = () => { g.on = true; hooks.drag(true); bar.classList.add('drag'); try { bar.setPointerCapture(g.id); } catch (err) { /* */ } };
    bar.addEventListener('pointerdown', (e) => {
      if (g || B.held || e.button > 0 || hooks.busy()) return;
      size(); const px = local(e.clientX), i = near(px);
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, hot: cur }; const mine = g;
      g.hold = setTimeout(() => { if (g === mine && !g.on) slide(); }, 260);
      B.held = true; if (Math.abs(B.d.x) < 1.5) B.cx.set(fx(px)); else B.cx.to = fx(px);
      B.d.k = 460; B.d.c = 32; B.d.to = reduced() ? 0 : geo.deep; B.cap.to = geo.slot(i); hot(i); wake(bendTick);
    });
    bar.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { letGo(cur); return; } if (Math.abs(dx) > 8) slide(); else return; }   // mostly up or down: not a tab press
      e.preventDefault(); const px = local(e.clientX); B.cx.to = fx(px); B.cap.to = clamp(px, geo.slot(0), geo.slot(n - 1)); hot(near(px));
    });
    bar.addEventListener('pointerup', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const i = near(local(e.clientX)); letGo(i);
      // the finger lifting opens the tab, not the click after it: a browser swallows that click while a flicked page still coasts
      // (Dec 29). The click is only for the keyboard and VoiceOver, which send no pointer
      dragged = true; setTimeout(() => { dragged = false; }, 400); if (i !== cur) hooks.pick(i);
      setTimeout(() => { if (bar.isConnected && !bar.closest('.leaving') && !B.held) letGo(cur); }, 90);   // the switch didn't happen (a page was still moving): back to the open tab
    });
    bar.addEventListener('pointercancel', (e) => { if (g && e.pointerId === g.id) letGo(cur); });
    bar.addEventListener('click', (e) => { if (dragged) { e.stopPropagation(); dragged = false; } }, true);
  }

  // ================================================================ 2 the stretchy Week / Month / All time
  /* el: the .rg element (its .rg-c is the highlight's layer, cut to shape). hooks: { cur, pick(i), tick(), busy() } */
  function range(el, hooks) {
    const cap = el.querySelector('.rg-c'), sh = el.querySelector('.rg-sh'), opts = [...el.querySelectorAll(':scope > .rg-l > *')], n = opts.length, PAD = 4;
    const L = new Spring(0, 700, 48), R = new Spring(0, 700, 48); let W = 0, H = 0, sw = 0, sel = hooks.cur, goal = 0, wait = null, g = null, moved = false;
    const size = () => { const w = el.offsetWidth; H = el.offsetHeight; if (w === W) return; W = w; sw = (W - 2 * PAD) / n; goal = PAD + sw * sel; L.set(goal); R.set(goal + sw); wait = null; };
    const draw = () => {
      const l = clamp(L.x, PAD - 1, W - PAD - 24), r = clamp(R.x, PAD + 24, W - PAD + 1), top = PAD + clamp((r - l - sw) / sw, 0, 1) * 3;   // it thins as it stretches
      cap.style.clipPath = cap.style.webkitClipPath = `inset(${top.toFixed(2)}px ${(W - r).toFixed(2)}px ${top.toFixed(2)}px ${l.toFixed(2)}px round ${(H / 2 - top).toFixed(2)}px)`;
      sh.style.transform = `translate3d(${(l - PAD).toFixed(2)}px, 0, 0) scaleX(${((r - l) / sw).toFixed(4)})`;
    };
    const tick = (dt, now) => {
      if (!el.isConnected) return false;
      if (wait && now >= wait.at) { wait.s.to = wait.to; wait = null; }
      const moving = run([L, R], dt) || !!wait || !!(g && g.on);
      if (moving) draw(); else { el.style.setProperty('--i', sel); cap.style.clipPath = cap.style.webkitClipPath = sh.style.transform = ''; }
      return moving;
    };
    // the side in front runs ahead, the tail holds on for a moment and swings in: stretch, then snap
    const move = (i, px) => {
      const l = px == null ? PAD + sw * i : clamp(px - sw / 2, PAD, PAD + (n - 1) * sw), r = l + sw, right = l > goal + 0.01;
      if (Math.abs(l - goal) > 0.01) {
        goal = l; const [front, tail] = right ? [R, L] : [L, R]; front.k = 900; front.c = 54; tail.k = 460; tail.c = 24; front.to = right ? r : l;
        wait = { s: tail, to: right ? l : r, at: performance.now() + (px == null && !reduced() ? 95 : 0) };
        if (reduced()) { L.set(l); R.set(r); wait = null; }
      }
      if (i !== sel) { sel = i; opts.forEach((o, k) => o.setAttribute('aria-checked', k === i ? 'true' : 'false')); hooks.tick(); hooks.pick(i); }
      wake(tick);
    };
    const local = (x) => { const r = el.getBoundingClientRect(); return (x - r.left) / (r.width / el.offsetWidth || 1); }, near = (px) => clamp(Math.floor((px - PAD) / sw), 0, n - 1);
    el.addEventListener('pointerdown', (e) => { if (g || e.button > 0) return; size(); g = { id: e.pointerId, x0: e.clientX, on: false, busy: hooks.busy() }; });
    el.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      if (!g.on && Math.abs(e.clientX - g.x0) > 8) { g.on = true; try { el.setPointerCapture(g.id); } catch (err) { /* */ } }
      if (g.on) { const px = local(e.clientX); move(near(px), px); }
    });
    const end = (e) => {   // lifting picks, as on the tab bar; a finger that scrolled the page ends in pointercancel
      if (!g || e.pointerId !== g.id) return; const { on, busy } = g; g = null; moved = true; setTimeout(() => { moved = false; }, 400);
      if (on) move(sel); else if (e.type === 'pointerup' && !busy) move(near(local(e.clientX)));
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    // Enter or VoiceOver (a finger's own click comes after its pointerup, which already picked)
    el.addEventListener('click', (e) => { e.stopPropagation(); if (moved) { moved = false; return; } const i = opts.indexOf(e.target.closest('.rg-l > *')); if (i < 0 || hooks.busy()) return; size(); move(i); });
  }

  // ================================================================ 3 the frosted menu
  /* mn: the .mn element inside Home's page. hooks: { tick(), closed() }. returns { open(), close(), set(open) } */
  function menu(mn, page, hooks) {
    const panel = mn.querySelector('.mn-w'), list = mn.querySelector('.mn-rs'), foot = mn.querySelector('.mn-n'), dim = mn.querySelector('.mn-dim'), hl = mn.querySelector('.mn-hl'), rows = [...mn.querySelectorAll('.mn-r')];
    const SHUT = 320, x = new Spring(SHUT, 210, 24), hy = new Spring(0, 420, 30); let open = false, g = null, dragged = false;
    const draw = () => {
      const p = clamp(1 - x.x / SHUT, 0, 1.04), calm = reduced();
      panel.style.transform = `translate3d(${x.x.toFixed(2)}px, 0, 0)`; dim.style.opacity = clamp(p, 0, 1).toFixed(3);
      page.style.transform = calm || p <= 0 ? '' : `scale(${(1 + 0.035 * p).toFixed(4)})`; hl.style.transform = `translate3d(0, ${hy.x.toFixed(2)}px, 0)`;
    };
    const tick = (dt) => {
      if (!mn.isConnected) return false;
      const moving = run([x, hy], dt) || !!(g && g.on); draw();
      if (!moving && !open) { mn.hidden = true; page.style.transform = page.style.willChange = ''; hy.set(0); }
      return moving;
    };
    const fit = () => { mn.classList.remove('short'); if (foot.offsetTop - list.offsetTop - list.offsetHeight < 12) mn.classList.add('short'); };   // a small phone: the tighter layout, so the foot card stays on the glass
    const go = (o, now) => {
      const was = open; open = o; x.to = o ? 0 : SHUT; x.k = o ? 210 : 300; x.c = o ? 24 : 34;
      if (o) { mn.hidden = false; fit(); page.style.willChange = 'transform'; if (!was) { mn.classList.remove('in'); void mn.offsetWidth; mn.classList.toggle('in', !now); } }
      mn.classList.toggle('on', o); if (now || reduced()) x.set(x.to);
      if (now) draw(); wake(tick); if (was && !o) hooks.closed();
    };
    const k = () => mn.getBoundingClientRect().width / mn.offsetWidth || 1;
    const over = (e) => { const r = e.target.closest('.mn-r'); return r ? rows.indexOf(r) : -1; };
    panel.addEventListener('pointerdown', (e) => {
      if (g || !open || e.button > 0) return;
      g = { id: e.pointerId, px: e.clientX, py: e.clientY, x0: x.x, on: false, vx: 0, lx: e.clientX, lt: e.timeStamp, past: false, k: k() };
      const i = over(e); if (i >= 0) { hy.to = rows[i].offsetTop - rows[0].offsetTop; wake(tick); }
    });
    panel.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return;
      const now = e.timeStamp, dt = Math.max(1, now - g.lt), dx = (e.clientX - g.px) / g.k, dy = (e.clientY - g.py) / g.k;
      g.vx = 0.7 * ((e.clientX - g.lx) / g.k / dt) + 0.3 * g.vx; g.lx = e.clientX; g.lt = now;
      if (!g.on) { if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) return; g.on = true; g.x0 = x.x - dx; hy.to = 0; try { panel.setPointerCapture(g.id); } catch (err) { /* */ } }
      const d = g.x0 + dx; x.x = x.to = d < 0 ? -10 * (1 - Math.exp(d / 60)) : Math.min(d, SHUT); x.v = 0;   // past open it gives a little, then holds
      const past = x.x > 110; if (past !== g.past) { g.past = past; hooks.tick(); }   // letting go now would close it
      wake(tick);
    });
    const end = (e) => {
      if (!g || e.pointerId !== g.id) return; const m = g; g = null;
      if (!m.on) { if (e.type === 'pointercancel') { hy.to = 0; wake(tick); } return; }
      if (e.pointerType === 'mouse') { dragged = true; setTimeout(() => { dragged = false; }, 60); }   // the click a mouse sends as it lets go of a drag
      const vx = e.timeStamp - m.lt > 80 ? 0 : m.vx;   // a finger that stopped first isn't a flick. The touch's own time: moves that arrive late together aren't one either
      x.v = clamp(vx * 1000, -2400, 2400); go(e.type === 'pointercancel' || !(x.x > 110 || vx > 0.45));
    };
    panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end);
    mn.addEventListener('click', (e) => { if (dragged || !open) { e.stopPropagation(); dragged = false; } }, true);
    quick(panel, (t) => t.closest('[data-act]')); quick(dim, () => dim);
    dim.addEventListener('click', (e) => { e.stopPropagation(); if (open) go(false); });
    return { open: () => go(true), close: () => { if (open) go(false); }, at: () => { go(true, true); }, get on() { return open; } };
  }

  return { tabs, range, menu, quick, idle: () => !raf, reduced };
})();
