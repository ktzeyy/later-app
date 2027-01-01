/* Later app: state, navigation, taps, timers. The state object is what the Expo app will keep
   (in AsyncStorage); logic.js and the screens read from it. */
(function () {
  'use strict';
  const L = window.L, V = window.V;
  const device = document.getElementById('device'), root = document.getElementById('root'), layer = document.getElementById('layer');
  const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

  // ---------------------------------------------------------------- state
  const KEY = 'later-app-v1';
  const fresh = () => ({
    v: 1, stage: 'onb',
    times: V.PRESETS.map((p) => ({ ...p, days: [...ALL_DAYS], on: true, picked: false })),
    apps: [], instead: { name: '', icon: 'trees' }, ownText: '',
    waitSec: 300, headsUp: 15,
    cards: V.DEFAULT_CARDS.map((c) => ({ ...c })),
    plan: null, dealSeen: false, screenTime: false, notifs: false,
    manual: null, events: [], unlocks: {}, sample: false, sampleOff: 1, theme: 'auto', startDay: null,   // Dec 22: no made-up history (Kyson: every stat legit)
    wait: null,   // the 5-min wait under way: { app, end, win } (Dec 23: closing Later part way started it over)
  });
  // Saved data can be damaged or from an older build: put back anything of the wrong type, drop cards and events
  // this build doesn't know, add new cards as hidden. Nothing that is valid changes (Dec 12 bug test).
  function repair(s) {
    const f = fresh(), arr = (x) => Array.isArray(x), obj = (x) => x && typeof x === 'object' && !arr(x);
    for (const k of ['times', 'apps', 'events', 'cards']) if (!arr(s[k])) s[k] = f[k];
    for (const k of ['instead', 'unlocks']) if (!obj(s[k])) s[k] = f[k];
    if (typeof s.instead.name !== 'string') s.instead = f.instead;
    if (!s.instead.icon) s.instead.icon = 'pencil';
    s.times = s.times.filter((t) => obj(t) && Number.isFinite(t.from) && Number.isFinite(t.to)).map((t) => ({ ...t, days: arr(t.days) ? t.days : [0, 1, 2, 3, 4, 5, 6] }));
    // bug hunt r50 (Dec 15): nothing saved may show "undefined", "-5 min", a card twice, or a strange app as DoorDash
    const icon = (n) => typeof n === 'string' && !!(window.ICONS && window.ICONS[n]), COLS = ['blue', 'cyan', 'gray', 'green', 'indigo', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow', 'sub'];
    const seenT = new Set();
    s.times = s.times.filter((t) => { const id = typeof t.id === 'string' && t.id ? t.id : 'c' + t.from + '-' + t.to; if (seenT.has(id)) return false; seenT.add(id); t.id = id; return true; })
      .map((t) => ({ ...t, from: ((Math.round(t.from) % 1440) + 1440) % 1440, to: ((Math.round(t.to) % 1440) + 1440) % 1440, name: typeof t.name === 'string' && t.name.trim() ? t.name : 'Snack time', icon: icon(t.icon) ? t.icon : 'clock', color: COLS.includes(t.color) ? t.color : 'sub', days: t.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) }));
    if (!icon(s.instead.icon)) s.instead.icon = 'pencil';
    s.apps = [...new Set(s.apps.filter((a) => typeof a === 'string' && V.APPS[a]))];
    s.events = s.events.filter((e) => obj(e) && Number.isFinite(e.t) && typeof e.win === 'string' && e.win.includes('|') && typeof e.kind === 'string' && typeof e.app === 'string');
    for (const k of Object.keys(s.unlocks)) if (!Number.isFinite(s.unlocks[k])) delete s.unlocks[k];
    if (!Number.isFinite(s.startDay)) s.startDay = null;
    if (!(s.waitSec >= 60 && s.waitSec <= 600 && s.waitSec % 60 === 0)) s.waitSec = f.waitSec;   // 1 to 10 whole minutes (the slider, Dec 30)
    if (![0, 5, 15, 30].includes(s.headsUp)) s.headsUp = f.headsUp;
    if (s.plan && !(obj(s.plan) && ['yearly', 'monthly', 'deal'].includes(s.plan.kind) && Number.isFinite(s.plan.start))) s.plan = null;
    if (s.manual && obj(s.manual) && !(s.manual.to > s.manual.from)) s.manual = null;
    const seenC = new Set();
    s.cards = s.cards.filter((c) => obj(c) && V.CARDS[c.id] && !seenC.has(c.id) && seenC.add(c.id));
    f.cards.forEach((c) => { if (!s.cards.some((x) => x.id === c.id)) s.cards.push({ ...c, shown: false }); });
    s.cards.forEach((c) => { if (!V.CARDS[c.id].sizes.includes(c.size)) c.size = V.CARDS[c.id].sizes[0]; });
    if (s.manual && !(obj(s.manual) && Number.isFinite(s.manual.from) && Number.isFinite(s.manual.to))) s.manual = null;
    if (s.plan && !obj(s.plan)) s.plan = null;
    if (s.wait && !(obj(s.wait) && Number.isFinite(s.wait.end) && typeof s.wait.app === 'string' && V.APPS[s.wait.app] && typeof s.wait.win === 'string')) s.wait = null;
    if (!['onb', 'pay', 'app'].includes(s.stage)) s.stage = 'onb';
    if (!['auto', 'light', 'dark'].includes(s.theme)) s.theme = 'auto';
    if (!Number.isFinite(s.headsUp)) s.headsUp = f.headsUp;
    if (!arr(s.timesLog) || !s.timesLog.length || !s.timesLog.every((g) => obj(g) && Number.isFinite(g.at) && arr(g.times))) s.timesLog = [{ at: 0, times: JSON.parse(JSON.stringify(s.times)) }];
    // a lock must always end (Dec 12): settings saved before that check that lock for 24 hours or more get their last
    // times switched off until they don't, then Lock now goes if it still does
    for (let i = s.times.length - 1; i >= 0 && L.tooLong(s, Date.now()); i--) if (s.times[i].picked && s.times[i].on) s.times[i].on = false;
    if (L.tooLong(s, Date.now())) s.manual = null;
    return s;
  }
  const load = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) {
        if (!(s.waitSec >= 60)) s.waitSec = 300; // the wait went from seconds to minutes (Dec 10)
        (s.times || []).forEach((t) => { const p = V.PRESETS.find((q) => q.id === t.id); if (p) { t.icon = p.icon; t.color = p.color; if (t.name === 'Late night') t.name = p.name; } }); // Dec 11: Afternoon sun, Evening sunset; Dec 16: the sky through the day, Afternoon yellow, Evening orange
        // Dec 22: the made-up sample history was on for everyone; switch it off once (Settings > Prototype can turn it back on for testing)
        if (s && s.sampleOff !== 1) { s.sample = false; s.sampleOff = 1; }
        return repair({ ...fresh(), ...s });
      }
    } catch (e) { /* storage blocked */ }
    return fresh();
  };
  let S = load();
  // S.timesLog keeps the snack times as they were, so the past keeps its numbers when a time is added, changed or deleted
  // (L.schedWindows; Dec 12 bug hunt). During setup it's one entry that stands for all time; after it, one more per change.
  const snapTimes = () => JSON.parse(JSON.stringify(S.times));
  function logTimes() {
    const log = S.timesLog, last = Array.isArray(log) && log.length ? log[log.length - 1] : null;
    if (S.stage !== 'app' || !last) S.timesLog = [{ at: 0, times: snapTimes() }];
    else if (JSON.stringify(last.times) !== JSON.stringify(S.times)) log.push({ at: Date.now(), times: snapTimes() });
  }
  // a save that fails (the phone's storage is full, or blocked) says so, at most once a minute (Dec 23 break-it test: it was silent)
  let saveWarnAt = 0;
  const save = () => {
    logTimes();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {
      if (Date.now() - saveWarnAt > 60000) { saveWarnAt = Date.now(); setTimeout(() => toast("Can't save. Your phone's storage may be full."), 0); }
    }
  };

  // ---------------------------------------------------------------- navigation
  const ui = { route: S.stage === 'app' ? 'home' : S.stage === 'pay' ? 'pro' : 'welcome', params: {}, stack: [], dir: 'fade', sheet: null, plan: 'yearly' };
  // after an update the app reloads itself (checkUpdate, below) and opens again on the page it was on (Kyson, Dec 17)
  // haptics: Safari has no vibrate, but flipping an iOS switch (input type=checkbox switch, iOS 18+) gives its little tick,
  // so a hidden one is flipped. Android uses vibrate. Tests count them in window.__laterHaptics
  let hapLab = null, hapAt = 0;
  function haptic() {
    const t = performance.now(); if (t - hapAt < 35) return; hapAt = t;
    window.__laterHaptics = (window.__laterHaptics || 0) + 1;
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (e) { /* */ } return; }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent)) return;
    if (!hapLab) { hapLab = document.createElement('label'); hapLab.setAttribute('aria-hidden', 'true');
      hapLab.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      hapLab.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hapLab); }
    hapLab.click();
  }
  const UPDATE_KEY = 'later-update';
  try {
    const back = JSON.parse(sessionStorage.getItem(UPDATE_KEY) || 'null'); sessionStorage.removeItem(UPDATE_KEY);
    if (back && Date.now() - back.t < 60000 && back.stage === S.stage && V.screens[back.route]) { ui.route = back.route; ui.stack = back.stack || []; ui.params = back.params || {}; }
  } catch (e) { /* a page that won't come back opens as usual */ }
  // the 5-min wait carries on if Later is closed part way (Dec 23 break-it test: it started over): it opens on the wait again,
  // with the time that's left, while that snack time's lock is still on. Once the lock is over, the wait goes too.
  {
    const w = S.wait, lk = w && S.stage === 'app' ? L.lockAt(S, Date.now()) : null;
    if (w && lk && lk.locked && lk.win && lk.win.key === w.win) {
      ui.route = 'wait'; ui.params = { app: w.app }; ui.stack = []; ui.waitEnd = w.end; ui.tryWin = w.win; ui.shieldReturn = { route: 'home', params: {}, stack: [] };
    } else if (w) { S.wait = null; save(); }
    else if (ui.route === 'wait') { ui.route = 'home'; ui.params = {}; ui.stack = []; }   // back from an update with no wait saved
  }
  const liveScr = () => root.querySelector('.scr:not(.leaving):not(.under)');
  const scrolls = (el) => { const k = {}; if (el) el.querySelectorAll('[data-keep]').forEach((x) => { k[x.dataset.keep] = x.scrollTop; }); return k; };
  function go(route, params = {}, dir = 'r') {
    ui.stack.push({ route: ui.route, params: ui.params, keep: scrolls(liveScr()) });
    ui.route = route; ui.params = params; ui.dir = dir; ui.sheet = null; render();
  }
  function replace(route, params = {}, dir = 'fade') { ui.route = route; ui.params = params; ui.dir = dir; render(); }
  function reset(route, dir = 'fade') { ui.stack = []; ui.route = route; ui.params = {}; ui.dir = dir; ui.sheet = null; render(); }
  function back() {
    const p = ui.stack.pop(); if (!p) return;
    ui.route = p.route; ui.params = p.params; ui.dir = 'l'; ui.restore = p.keep; render();
  }

  // ---------------------------------------------------------------- render
  // what the screens read; worked out only when a screen asks (onboarding taps stay instant)
  function ctx() {
    const now = Date.now(); let lock, events, stats;
    return {
      now,
      get lock() { return lock || (lock = L.lockAt(S, now)); },
      get events() { return events || (events = (S.sample ? L.sampleEvents(S, now) : []).concat(S.events)); },
      get stats() {
        if (!stats) { const since = S.sample ? Math.min(L.sampleStart(now), S.startDay || now) : (S.startDay || now); stats = L.stats(S, this.events, now, L.dayStart(since), since); }
        return stats;
      },
    };
  }
  let lastRoute = null;
  const IN = ['in-r', 'in-l', 'in-up', 'in-fade', 'in-none'];
  const build = (route, params) => {
    const tmp = document.createElement('div');
    const saved = ui.params; ui.params = params;
    tmp.innerHTML = V.screens[route](S, ui, ctx());
    ui.params = saved;
    const el = tmp.firstElementChild;
    if (el && el.classList.contains('o3d')) { el.dataset.o3r = route; fitO3(el); }
    return el;
  };
  // taps wait until a screen or sheet has finished moving in (bug hunt, Dec 12: a double tap landed on the next screen;
  // on Pro it started the trial). The click handler drops taps until then
  let busyUntil = 0;
  const busy = (ms) => { busyUntil = Math.max(busyUntil, performance.now() + ms); };
  const MOVE_MS = { r: 320, l: 320, up: 500, down: 420, fade: 240 };
  // onboarding's Edit carries its draft in params (one picked time after another, r52): Back and swipe-back show that one
  function syncDraft() { if (ui.route === 'edit' && ui.params.draft && ui.draft !== ui.params.draft) { ui.draft = ui.params.draft; ui.end = 'from'; } }
  function render() {
    syncDraft();
    const cur = liveScr();
    const keep = ui.restore || (lastRoute === ui.route ? scrolls(cur) : {}); ui.restore = null;
    const dir = ui.dir; ui.dir = '';
    if (dir && cur && lastRoute !== null) busy(MOVE_MS[dir] || 320);
    root.querySelectorAll('.scr.leaving, .scr.under').forEach((el) => el.remove());
    const scr = build(ui.route, ui.params);
    fabMotion(cur && !dir && lastRoute === ui.route ? cur : null, scr);
    if (cur && dir && lastRoute !== null) {
      // the old screen stays where it is (scroll and all) and moves out: under the new one on a push, over it on a back
      cur.classList.remove(...IN); cur.classList.add('leaving', 'out-' + dir); cur.inert = true;
      root.insertBefore(scr, cur);
      setTimeout(() => cur.remove(), 520);
    } else { root.textContent = ''; root.appendChild(scr); }
    if (dir) scr.classList.add('in-' + (dir === 'down' ? 'none' : dir));
    scr.querySelectorAll('[data-keep]').forEach((el) => { const v = keep[el.dataset.keep]; if (v) { el.scrollTop = v; el.dataset.st = v; } });
    if (TOUCH.open && lastRoute !== ui.route) TOUCH.close(true);   // something else opened a page
    lastRoute = ui.route;
    mount(scr);
    renderSheet();
  }

  // Lock now hides while apps are locked (Kyson, Dec 12). On the same screen it fades and scales out when a lock starts and
  // back in when it ends; a redraw part way carries the motion on instead of starting it again
  function fabMotion(cur, scr) {
    const of = cur && cur.querySelector(':scope > .fab'), nf = scr.querySelector(':scope > .fab'); if (!of || !nf) return;
    const gone = nf.classList.contains('gone'), run = of.getAnimations().find((x) => x.animationName === 'fab-hide' || x.animationName === 'fab-show');
    if (of.classList.contains('gone') !== gone) nf.classList.add(gone ? 'fab-hide' : 'fab-show');
    else if (run && run.playState === 'running') { nf.classList.add(run.animationName); nf.style.animationDelay = `-${run.currentTime}ms`; }
  }

  // ---------------------------------------------------------------- swipe back (iPhone): drag from the left edge
  // The screen underneath is built as soon as a finger lands on the edge (before it moves), so the drag
  // never waits for it. During the drag only transforms and one overlay's opacity change.
  let sw = null, swipedAt = 0;
  const canSwipe = () => !ui.sheet && ui.stack.length && liveScr() && liveScr().querySelector('[data-act="back"]') && !ui.dragging && performance.now() >= busyUntil;
  device.addEventListener('pointerdown', (e) => {
    if (sw || !canSwipe() || e.target.closest('[data-noswipe]')) return;
    const b = device.getBoundingClientRect(), k = b.width / device.offsetWidth;
    if ((e.clientX - b.left) / k > 24) return;
    sw = { id: e.pointerId, x0: e.clientX, y0: e.clientY, k, w: device.offsetWidth, on: false, pts: [], prev: ui.stack[ui.stack.length - 1] };
    const mine = sw; setTimeout(() => { if (sw === mine && !sw.under) prepUnder(); }, 0);
  }, true);
  device.addEventListener('pointermove', (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = (e.clientX - sw.x0) / sw.k, dy = (e.clientY - sw.y0) / sw.k;
    if (!sw.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { dropSwipe(); return; }
      if (dx < 10) return;
      if (reduced()) { dropSwipe(); swipedAt = Date.now(); back(); return; }   // reduced motion: no follow, just back
      startSwipe(e);
    }
    e.preventDefault();
    sw.dx = Math.max(0, dx); sw.pts.push([performance.now(), sw.dx]); if (sw.pts.length > 6) sw.pts.shift();
    paintSwipe(sw.dx / sw.w);
  }, true);
  const endPointer = (e) => { if (sw && e.pointerId === sw.id) { if (sw.on) { endSwipe(); sw = null; } else dropSwipe(); } };
  device.addEventListener('pointerup', endPointer, true);
  device.addEventListener('pointercancel', endPointer, true);
  function prepUnder() {
    const prev = sw.prev, under = build(prev.route, prev.params);
    under.classList.add('under'); under.inert = true;
    under.style.transform = 'translateX(-28%)'; under.style.visibility = 'hidden';
    const dim = document.createElement('i'); dim.className = 'swdim'; under.appendChild(dim);
    root.appendChild(under);
    under.querySelectorAll('[data-keep]').forEach((el) => { if (prev.keep && prev.keep[el.dataset.keep] != null) el.scrollTop = prev.keep[el.dataset.keep]; });
    sw.under = under; sw.dim = dim;
  }
  function dropSwipe() { if (sw && sw.under) sw.under.remove(); sw = null; }
  function startSwipe(e) {
    sw.on = true; sw.cur = liveScr();
    try { device.setPointerCapture(e.pointerId); } catch (err) { /* */ }
    root.querySelectorAll('.scr.leaving').forEach((el) => el.remove());
    sw.cur.classList.remove(...IN);
    if (!sw.under) prepUnder();
    sw.under.style.visibility = '';
    sw.cur.style.boxShadow = '-12px 0 32px rgba(0,0,0,0.12)';
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function paintSwipe(p) {
    sw.cur.style.transform = `translateX(${p * 100}%)`;
    sw.under.style.transform = `translateX(${-28 * (1 - p)}%)`;
    sw.dim.style.opacity = (0.1 * (1 - p)).toFixed(3);
  }
  function endSwipe() {
    const { cur, under, dim, prev, pts } = sw;
    const v = pts.length > 1 ? (pts[pts.length - 1][1] - pts[0][1]) / Math.max(1, pts[pts.length - 1][0] - pts[0][0]) : 0;
    const done = sw.dx / sw.w > 0.4 || v > 0.45;
    const t = 'transform 0.32s cubic-bezier(0.32, 0.72, 0, 1)';
    cur.style.transition = t; under.style.transition = t; dim.style.transition = 'opacity 0.32s';
    // going back: nothing else moves the screens until it has landed (busy); a spring back drops taps for 150 ms only, so
    // Back works right after it (bug hunt r50: Back was ignored for 0.45 s)
    if (done) { swipedAt = Date.now(); busy(340); } else swipedAt = Date.now() - 300;
    requestAnimationFrame(() => {
      if (done) { cur.style.transform = 'translateX(100%)'; under.style.transform = 'translateX(0)'; dim.style.opacity = '0'; }
      else { cur.style.transform = 'translateX(0)'; under.style.transform = 'translateX(-28%)'; dim.style.opacity = '0.1'; }
    });
    setTimeout(() => {
      if (done) {
        ui.stack.pop(); ui.route = prev.route; ui.params = prev.params; lastRoute = prev.route; syncDraft();
        cur.remove(); dim.remove(); under.classList.remove('under'); under.inert = false; under.removeAttribute('style');
        mount(under);
      } else { under.remove(); if (!cur.classList.contains('leaving')) cur.removeAttribute('style'); }   // Back may have been tapped while it sprang
    }, 330);
  }
  // ---------------------------------------------------------------- sheet: drag the grabber or the title down to dismiss (Dec 13, 2ND CLAUDE)
  // The sheet follows the finger (transform) and the scrim fades with it (opacity). Past 30% of its height or a fast
  // flick closes it; otherwise it springs back. Reduced motion: no follow, it just closes.
  let sd = null;
  layer.addEventListener('pointerdown', (e) => {
    const host = layer.querySelector('.sheet-host:not(.closing)'), sh = host && host.querySelector('.sheet');
    if (sd || !sh || !ui.sheet || !sh.contains(e.target) || performance.now() < busyUntil) return;
    if (!(e.target === sh || e.target.closest('.grab, .sh-head, .sh-sub')) || e.target.closest('[data-act]')) return;
    const k = device.getBoundingClientRect().width / device.offsetWidth;
    sd = { id: e.pointerId, x0: e.clientX, y0: e.clientY, k, host, sh, scrim: host.querySelector('.scrim'), h: sh.offsetHeight, on: false, pts: [], dy: 0 };
  }, true);
  layer.addEventListener('pointermove', (e) => {
    if (!sd || e.pointerId !== sd.id) return;
    const dx = (e.clientX - sd.x0) / sd.k, dy = (e.clientY - sd.y0) / sd.k;
    if (!sd.on) {
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { sd = null; return; }
      if (dy < 8) return;
      if (reduced()) { sd = null; swipedAt = Date.now(); closeSheet(); return; }
      sd.on = true;
      try { sd.sh.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      sd.sh.style.animation = 'none'; sd.sh.style.transition = 'none';
      if (sd.scrim) { sd.scrim.style.animation = 'none'; sd.scrim.style.transition = 'none'; }
    }
    e.preventDefault();
    sd.dy = Math.max(0, dy); sd.pts.push([performance.now(), sd.dy]); if (sd.pts.length > 6) sd.pts.shift();
    sd.sh.style.transform = `translateY(${sd.dy}px)`;
    if (sd.scrim) sd.scrim.style.opacity = Math.max(0, 1 - sd.dy / sd.h).toFixed(3);
  }, true);
  const endSheetDrag = (e) => {
    if (!sd || e.pointerId !== sd.id) return;
    const d = sd; sd = null;
    if (!d.on) return;
    swipedAt = Date.now();
    const v = d.pts.length > 1 ? (d.pts[d.pts.length - 1][1] - d.pts[0][1]) / Math.max(1, d.pts[d.pts.length - 1][0] - d.pts[0][0]) : 0;
    if (d.dy / d.h > 0.3 || v > 0.5) { closeSheet(); return; }
    const t = 'transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)';
    d.sh.style.transition = t; d.sh.style.transform = 'translateY(0)';
    if (d.scrim) { d.scrim.style.transition = 'opacity 0.3s'; d.scrim.style.opacity = '1'; }
    setTimeout(() => { if (!d.host.classList.contains('closing')) { d.sh.style.transition = ''; d.sh.style.transform = ''; } }, 320);
  };
  layer.addEventListener('pointerup', endSheetDrag, true);
  layer.addEventListener('pointercancel', endSheetDrag, true);
  function renderSheet() {
    let host = layer.querySelector('.sheet-host');
    if (!ui.sheet) { if (host) closeSheetAnim(host); return; }
    const sh = { kind: ui.sheet.kind, S, ...SHEETS[ui.sheet.kind](ui.sheet) };   // the kind and the state too: more3d.js draws each sheet its own way
    if (!host || host.classList.contains('closing')) { host = document.createElement('div'); host.className = 'sheet-host'; layer.appendChild(host); host.innerHTML = V.sheet(sh); busy(320); }   // sliding up: taps wait
    else { host.innerHTML = V.sheet(sh); host.querySelector('.sheet').style.animation = 'none'; host.querySelector('.scrim').style.animation = 'none'; }
    const tw = host.querySelector('[data-wait]');   // Wait Time's slider saves when the finger lifts; the page behind catches up as the sheet closes
    if (tw) TOUCH.slider(tw, { tick: haptic, held: (on) => { ui.dragging = on; }, pick: (n) => { S.waitSec = n * 60; save(); if (ui.sheet) ui.sheet.dirty = true; } });
  }
  function closeSheetAnim(host) {
    if (!host.classList.contains('closing')) busy(240);
    host.classList.add('closing'); host.style.pointerEvents = 'none';   // a sheet sliding away takes no taps (bug hunt, Dec 12)
    const sh = host.querySelector('.sheet'), sc = host.querySelector('.scrim');
    if (sh) { sh.style.transition = 'transform 0.24s cubic-bezier(0.4, 0, 1, 1)'; sh.style.transform = 'translateY(100%)'; }
    if (sc) { sc.style.transition = 'opacity 0.24s'; sc.style.opacity = '0'; }
    setTimeout(() => host.remove(), 250);
  }
  function openSheet(kind, extra = {}) { ui.sheet = { kind, ...extra }; renderSheet(); }
  // an iOS alert over a scrim, centred (Start over, Dec 12). It fades and scales in and out; a tap on the scrim does nothing (as on iOS)
  function openAlert(title, body, btns) {
    closeAlert(true);
    const host = document.createElement('div'); host.className = 'alert-host';
    host.innerHTML = `<div class="scrim"></div><div class="ios-alert" role="alertdialog"><div class="ia-txt"><div class="ia-t">${title}</div><div class="ia-b">${body}</div></div><div class="ia-btns">${btns.map(([t, act, cls]) => `<div class="ia-btn ${cls || ''}" data-act="${act}">${t}</div>`).join('')}</div></div>`;
    layer.appendChild(host);
  }
  function closeAlert(now) { layer.querySelectorAll('.alert-host').forEach((h) => { if (now) { h.remove(); return; } h.classList.add('closing'); setTimeout(() => h.remove(), 200); }); }
  function closeSheet() { const dirty = ui.sheet && ui.sheet.dirty; ui.dragging = false; ui.sheet = null; if (dirty) render(); else renderSheet(); }

  // after a screen is drawn: things that need the real DOM
  function mount(root) {
    if (V.o3dMount) V.o3dMount(root, ui);   // the 3D onboarding and paywall (onb3d.js): the segmented bar, the carousel
    if (V.h3dMount) V.h3dMount(root, ui); if (V.more3dMount) V.more3dMount(root, ui);   // the 3D app: Home + the lock flow (home3d.js, 3RD), Progress + Settings (more3d.js, 2ND)
    root.querySelectorAll('[data-demo3]').forEach(playDemo);
    root.querySelectorAll('.bar i[data-pct]').forEach((el) => {
      const to = +el.dataset.pct; ui.lastPct = to;
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translateX(${to - 100}%)`; }));   // transform only: no layout per frame
    });
    root.querySelectorAll('[data-nav]').forEach((el) => {
      const nav = el.parentElement.querySelector('.navbar');
      const f = () => nav.classList.toggle('show', el.scrollTop > 46);
      el.addEventListener('scroll', f, { passive: true });
      nav.classList.toggle('show', +(el.dataset.st || 0) > 46); // from the saved scroll, without reading layout now
      requestAnimationFrame(f);
    });
    root.querySelectorAll('.fit').forEach((el) => {
      el.style.zoom = 1;
      const box = el.parentElement, cs = getComputedStyle(box);
      const avail = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 32; // .mid's 16px top and bottom
      const z = Math.min(1, avail / el.scrollHeight);
      if (z < 1) el.style.zoom = Math.max(0.55, z);
    });
    const wheel = root.querySelector('[data-wheel]'); if (wheel) mountWheel(wheel);
    const cv = root.querySelector('[data-scratch]'); if (cv) mountScratch(cv);
    const search = root.querySelector('[data-search]'); if (search) search.addEventListener('input', () => filterApps(search.value));
    const own = root.querySelector('[data-own]'); if (own) mountOwn(own);
    const rep = root.querySelector('[data-report]');
    if (rep) { const typed = (e) => { if (!(e && e.isComposing)) capText(rep); ui.reportText = rep.value; const b = root.querySelector('.rp-send'); if (b && !ui.reportBusy) b.classList.toggle('off', !rep.value.trim()); };
      rep.addEventListener('input', typed); rep.addEventListener('compositionend', typed); }
    if (ui.route === 'reports' && !ui.reports) loadReports();
    if (ui.route === 'settings') checkOwner();
    const list = root.querySelector('[data-list]'); if (list) list.querySelectorAll('[data-grip]').forEach((g) => g.addEventListener('pointerdown', (e) => startDrag(e, g)));
    root.querySelectorAll('[data-cards]').forEach(mountCardDrag);
    root.querySelectorAll('[data-tabs]').forEach((b) => { if (!b.closest('.mirror, .leaving')) mountTabs(b); });
    root.querySelectorAll('[data-range]').forEach((el) => { if (!el.closest('.mirror, .leaving')) mountRange(el); });
    const hm = [root, ...root.querySelectorAll('.scr.hm')].find((x) => x.matches && x.matches('.scr.hm') && !x.closest('.mirror')); if (hm) { mountHome(hm); mountMenu(hm); } else { ui.menu = false; menuCtl = null; }
    if (ui.route === 'wait') updateWait();
    const ts = root.querySelector('[data-tslide]'); if (ts) mountTime(ts);
    const au = root.querySelector('[data-how2auto]'); if (au && !au.closest('.mirror, .leaving') && !au.dataset.on) { au.dataset.on = '1'; playHow2(au); }
  }
  // How it works 2: drag the time; at 6 PM the apps lock one by one, before it they unlock
  function mountTime(box) {
    const H = V.HOW2, track = box.querySelector('.o-trk'), knob = box.querySelector('[data-knob]'), rail = box.querySelector('[data-rail]'), fill = box.querySelector('[data-fill]'), now = box.querySelector('[data-live="tnow"]');
    const tiles = [...box.parentElement.querySelectorAll('.o-lk')];
    let drag = null;
    let b = null, shown = ui.how2 ?? H.start; // the track's place, read once per drag
    // the knob follows the finger exactly (no 5-minute jumps); the time shows to the minute
    const set = (x) => {
      const k = b.width / (track.offsetWidth || b.width), p = Math.max(0, Math.min(1, (x - b.left - 14 * k) / (b.width - 28 * k))), m = H.from + Math.round(p * (H.to - H.from)), P = V.how2Pos(p);
      rail.style.transform = P.rail; ui.how2 = m;
      fill.style.transform = P.fill; // one colour up to the knob (Kyson, Dec 11: white-then-red looked like a capsule pill)
      if (m !== shown) { shown = m; now.textContent = L.fmtTime(m, true); }
      box.classList.toggle('on', m >= H.lock); tiles.forEach((tl, i) => tl.classList.toggle('locked', m >= V.how2At(i))); // one by one
    };
    box.addEventListener('pointerdown', (e) => {
      if (drag != null) return;
      box.setPointerCapture(e.pointerId); knob.classList.add('held'); b = track.getBoundingClientRect();
      // grabbing the knob keeps it under the finger; tapping the track jumps there
      const kb = knob.getBoundingClientRect(), off = Math.abs(e.clientX - (kb.left + kb.width / 2)) < kb.width ? e.clientX - (kb.left + kb.width / 2) : 0;
      drag = { id: e.pointerId, off };
      const tr = off ? '' : 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)'; rail.style.transition = fill.style.transition = tr; // a tap on the track glides there
      set(e.clientX - off);
    });
    box.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) { rail.style.transition = fill.style.transition = ''; set(e.clientX - drag.off); } });
    const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; knob.classList.remove('held'); } };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  }
  // How it works 3 plays the story by itself (v5, Dec 12): only data-step changes; app.css moves everything (transform and
  // opacity). 0 locked, 1 opened, 2 the track fills (3 s, as long as its CSS transition), 3 waited, 4 open, held, 5 fades
  // back, then again. Reduced motion: the end, still. V.D3_MS is the timeline (capture-app and the tests read it).
  V.D3_MS = [900, 600, 3000, 500, 3200, 600];   // how long each step lasts, 0..5
  // How it works 2 with no slider (V.HOW2_AUTO): 6:00 PM, and the moment the page opens the apps lock one after another (300 ms,
  // then one every 380 ms), each with a tick, the clock's Open turning to Locked with the first. Once, and they stay locked
  // (Kyson on his iPhone, Dec 23: "as soon as you go onto that page, everything slowly gets locked", not after a 3 s clock, not
  // over and over). ui.how2N counts the ones locked, so a redraw carries on from there; once seen it opens with all locked
  function playHow2(card) {
    const tiles = [...card.parentElement.querySelectorAll('.o-lk')];
    // Continue stays off until every pill has locked once (Kyson, Dec 18: "you can't continue until it's done"); once seen, it stays on
    const go = () => { ui.how2Seen = true; const b = card.closest('.scr') && card.closest('.scr').querySelector('.btn.off[data-act="go"]'); if (b) b.classList.remove('off'); };
    // reduced motion (Kyson's PC has Windows animations off, Dec 18: "it did not work"): the same story still plays, since only the
    // time and the colours change; the press-down movement is the part the reduced-motion CSS drops
    const gone = () => !card.isConnected || card.closest('.leaving');
    if (ui.how2Seen) return;
    const n0 = Math.min(ui.how2N || 0, tiles.length), T0 = n0 ? 200 : 700;
    if (!n0) setTimeout(() => { if (!gone()) card.classList.add('on'); }, 450);   // the clock goes 5:59 to 6:00 PM first, so it's clear why they lock (Dec 30)
    for (let i = n0; i < tiles.length; i++) setTimeout(() => { if (gone()) return; tiles[i].classList.add('locked'); ui.how2N = i + 1; haptic(); }, T0 + 300 * (i - n0));   // one at a time (Kyson, Dec 18)
    setTimeout(() => { if (!gone()) go(); }, T0 + 300 * (tiles.length - 1 - n0) + 350);   // just after the last one locks
  }
  function playDemo(box) {
    const on = (n) => { box.dataset.step = String(n); if (V.onDemoStep) V.onDemoStep(box, n); };
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { on(4); return; }
    const next = (k) => setTimeout(() => {
      if (!box.isConnected || box.closest('.leaving')) return;   // the page has gone
      const n = (k + 1) % 6; on(n); next(n);
    }, V.D3_MS[k]);
    on(0); next(0);
  }

  // ---------------------------------------------------------------- toasts and banners
  function toast(msg) {
    layer.querySelectorAll('.toast').forEach((t) => t.remove());
    const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'alert'); el.textContent = msg;
    // on the tab screens the big title sits where a top toast would go: show it above the tab bar (and Lock now) instead
    if (['home', 'progress', 'settings'].includes(ui.route)) el.classList.add(ui.route === 'home' ? 'low-fab' : 'low');
    layer.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2200);
  }
  // no internet (Kyson, Dec 30): a capsule drops in under the status bar, says so once, and goes after 5 s; when the
  // internet is back it says that too. Everything in Later works without it, so nothing else changes. Once per outage
  let netT = 0, netSaid = false;
  const netClear = () => layer.querySelectorAll('.netpop').forEach((b) => b.remove());
  function netPop(on) {
    netClear();
    const el = document.createElement('div'); el.className = 'netpop' + (on ? ' on' : ''); el.setAttribute('role', 'status');
    el.innerHTML = `<span class="np-i">${V.ic(on ? 'wifi' : 'wifi-off', 20)}</span><div><div class="np-t">${on ? 'Back Online' : 'No Internet'}</div>${!on && S.stage === 'app' ? '<div class="np-b">Your snack times still work.</div>' : ''}</div>`;
    const hide = () => { if (el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    el.addEventListener('click', hide); layer.appendChild(el); setTimeout(hide, on ? 2400 : 5000);
  }
  function netCheck(ms) {   // a moment first: moving from Wi-Fi to mobile data drops out for a second
    clearTimeout(netT);
    netT = setTimeout(() => {
      const on = navigator.onLine !== false; if (on !== netSaid || document.visibilityState !== 'visible') return;   // nothing new to say (coming back to the app asks again)
      if (layer.querySelector('.o-splash, .banner, .lockpop')) { netCheck(600); return; }   // after the logo, and never on top of another pop-up
      netSaid = !on; netPop(on);
    }, ms || 1200);
  }
  ['offline', 'online'].forEach((e) => window.addEventListener(e, () => netCheck()));
  document.addEventListener('visibilitychange', () => netCheck());
  setTimeout(() => netCheck(), 0);
  function banner(title, body, onTap) {
    netClear();
    layer.querySelectorAll('.banner').forEach((b) => b.remove());
    const el = document.createElement('div'); el.className = 'banner';
    el.innerHTML = V.notif(title, body);
    const hide = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    el.addEventListener('click', () => { hide(); if (onTap) onTap(); });
    layer.appendChild(el); setTimeout(hide, onTap ? 9000 : 6000);
  }
  const insteadLower = () => (V.INSTEAD.some((x) => x.name === S.instead.name) ? S.instead.name.toLowerCase() : S.instead.name);
  const areLocked = () => `${L.fmtApps(S.apps)} ${S.apps.length === 1 ? 'is' : 'are'}`;
  // Lock now pop-up (Kyson, Dec 11): a big card drops in under the status bar, the lock closes, it holds, then goes up
  function lockPop(end) {
    netClear();
    layer.querySelectorAll('.lockpop').forEach((b) => b.remove());
    const el = document.createElement('div'); el.className = 'lockpop'; el.setAttribute('role', 'status');
    const more = S.apps.length > 6 ? `<span class="lp-more">+${S.apps.length - 5}</span>` : '';
    el.innerHTML = `<span class="lp-tile"><span class="lp-open">${V.ic('lock-open', 28)}</span><span class="lp-lock">${V.ic('lock', 28)}</span></span><div class="lp-t">Locked until ${L.fmtClock(end)}</div><div class="lp-apps">${S.apps.slice(0, more ? 5 : 6).map((a) => V.tile(a, 30, 8)).join('')}${more}</div>`;
    const hide = () => { if (el.classList.contains('lp-hide')) return; el.classList.add('lp-hide'); setTimeout(() => el.remove(), 320); };
    el.addEventListener('click', hide);
    layer.appendChild(el); setTimeout(hide, 3100); // 0.6s in, about 2.5s held
    // on Home it covers the whole top card, under the date, so nothing half-shows behind it (Dec 12)
    const head = liveScr() && liveScr().querySelector('.hm-head');
    if (head) { const d = device.getBoundingClientRect(), k = d.height / device.offsetHeight, gap = parseFloat(getComputedStyle(head.closest('.scr')).getPropertyValue('--hm-gap')) || 12;
      el.style.top = Math.max(parseFloat(getComputedStyle(el).top), (head.getBoundingClientRect().bottom - d.top) / k + gap) + 'px';
      const card = head.parentElement.querySelector('.chunk'); if (card) { el.style.minHeight = card.getBoundingClientRect().height / k + 'px'; el.style.justifyContent = 'center'; } }
  }
  // A lock can't be ended or cut short (Kyson, Dec 11). A change that would (switching off or editing the time that's
  // locking, deleting it, Start over) is refused, and the pop-up says until when. S2 = S with the change made.
  const lockedNow = () => { if (S.stage !== 'app') return null; const lk = L.lockAt(S, Date.now()); return lk.locked ? lk : null; }; // nothing locks before setup is done
  function refuseUnlock(S2) {
    const lk = lockedNow(); if (!lk) return false;
    const after = S2 && L.lockAt(S2, Date.now()); if (after && after.locked && after.end >= lk.end) return false;
    lockPop(lk.end); return true;
  }
  // Lock now ends on the minute (Dec 12: at 12:00:30, "until 12:30 PM" ran to 12:30:31)
  const LOCK_FOR = [30, 60, 120, 'midnight'], lockTo = (a, now) => (a === 'midnight' ? L.addDays(L.dayStart(now), 1) : Math.floor(now / L.MIN) * L.MIN + a * L.MIN);
  // Lock now's lock for a choice (it only ever grows the one running), and whether it's on offer: longer than the lock now
  // by a minute or more, and not making a lock of 24 hours or more with the snack times (a lock must always end)
  const manualFor = (a, now) => { const cur = S.manual && S.manual.to > now ? S.manual : null; return { from: cur ? cur.from : now, to: Math.max(lockTo(a, now), cur ? cur.to : 0) }; };
  const lockOffer = (a, now) => { const lk = lockedNow(); return lockTo(a, now) >= (lk ? lk.end : 0) + L.MIN && !L.tooLong({ ...S, manual: manualFor(a, now) }, now); };
  // a change that would lock apps for 24 hours or more is refused with a plain alert
  const tooLongAlert = () => openAlert('Lock Too Long', 'Apps would stay locked for 24 hours or more.', [['OK', 'alert-close', 'pref']]);
  const refuseTooLong = (S2) => { if (!L.tooLong(S2, Date.now())) return false; tooLongAlert(); return true; };
  function bannerStart(w) { if (w.manual) { lockPop((lockedNow() || w).end); return; } const lk = L.lockAt(S, Date.now()); banner(`${w.manual ? 'Locked' : 'Snack time'} until ${L.fmtClock(lk.locked ? lk.end : w.end)}`, `${areLocked()} locked. Instead: ${insteadLower()}.`); }
  function bannerAhead(w, now) { const m = Math.max(1, Math.round((w.start - now) / L.MIN)); banner(m < 60 ? `Snack time in ${m} min` : `Snack time at ${L.fmtClock(w.start)}`, `${L.fmtApps(S.apps)} lock${S.apps.length === 1 ? 's' : ''} then.`); }
  const seen = new Set();

  // ---------------------------------------------------------------- sheets
  const SHEETS = {
    lock: () => {
      const now = Date.now(), lk = lockedNow(), end = lk ? lk.end : 0;
      return {
        title: 'Lock Now', sub: `Locks ${L.fmtApps(S.apps)}.${lk ? ` Locked until ${L.fmtClock(lk.end)}.` : ''}`,
        rows: [{ label: '30 minutes', icon: 'timer', c: 'var(--orange)', act: 'lock-for', arg: 30 }, { label: '1 hour', icon: 'timer', c: 'var(--orange)', act: 'lock-for', arg: 60 }, { label: '2 hours', icon: 'timer', c: 'var(--orange)', act: 'lock-for', arg: 120 }, { label: 'Until midnight', icon: 'moon', c: 'var(--blue)', act: 'lock-for', arg: 'midnight' }]
          .filter((r) => lockOffer(r.arg, now)), // only what makes the lock longer (by a minute or more), and under 24 hours
      };
    },
    days: () => ({ title: 'Days', done: true, rows: ALL_DAYS.map((d) => ({ label: 'Every ' + L.WEEKDAYS[d], act: 'day-toggle', arg: d, check: ui.draft.days.includes(d) })) }),
    wait: () => ({ title: 'Wait Time', sub: 'How long until a locked app opens.', rows: [60, 180, 300, 600].map((n) => ({ label: V.waitLong(n), act: 'set-wait', arg: n, check: S.waitSec === n })) }),
    heads: () => ({ title: 'Reminder', sub: 'A notification before apps lock.', rows: [0, 5, 15, 30].map((n) => ({ label: n ? n + ' minutes before' : 'Off', act: 'set-heads', arg: n, check: S.headsUp === n })) }),
    screentime: () => ({ title: 'Screen Time', sub: 'Later uses Screen Time to lock apps. Your activity stays on your phone.', rows: [{ label: 'Access', icon: 'smartphone', c: 'var(--indigo)', end: `<span style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:${S.screenTime ? '#1DC35A' : 'var(--red)'}"></i>${S.screenTime ? 'On' : 'Off'}</span>` },{ label: 'Open iPhone Settings', icon: 'settings', act: 'help', arg: 'Opens iPhone Settings' }] }),
    plan: () => ({
      title: 'Later Pro', sub: V.planLine(S),
      rows: [{ label: 'Plan', end: S.plan && S.plan.kind === 'monthly' ? 'Monthly' : 'Yearly' }, { label: 'Price', end: !S.plan ? '' : S.plan.kind === 'monthly' ? V.PRICES.monthly + ' a month' : S.plan.kind === 'deal' ? V.PRICES.deal + ' a year' : V.PRICES.yearly + ' a year' }],
      btn: { label: 'Manage in App Store', act: 'help', arg: 'Opens the App Store' },
    }),
    theme: () => ({ title: 'Appearance', rows: [['auto', 'Auto', 'Matches your iPhone'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l, s]) => ({ label: l, sub: s, act: 'set-theme', arg: k, check: S.theme === k })) }),
    // Progress edit mode's Add: the hidden cards (tap one to show it). Reset is the pill in the bar (Dec 15: the sheet's
    // "Reset to default" row repeated it)
    cards: () => {
      const hid = S.cards.filter((c) => !c.shown);
      return { title: 'Hidden Cards', sub: hid.length ? '' : 'All cards are shown.', rows: hid.map((c) => ({ label: V.cardName(c.id), icon: 'circle-plus', c: 'var(--green)', act: 'card-show', arg: c.id })) };
    },
    try: () => ({ title: 'Open A Locked App', sub: 'Shows what happens when you open one.', rows: S.apps.map((a) => ({ label: V.esc(a), app: a, act: 'try-app', arg: a })) }),
  };

  // ---------------------------------------------------------------- taps
  const draftFrom = (t) => ({ ...t, days: [...t.days] });
  function recordTry(kind) {
    const lk = L.lockAt(S, Date.now());
    S.events.push({ t: Date.now(), app: ui.params.app, kind, win: ui.tryWin || (lk.locked ? lk.win.key : 'manual|0') });   // the window the try started in (Dec 12)
    save();
  }
  function finishShield() {
    const r = ui.shieldReturn || { route: 'home', params: {}, stack: [] };
    ui.route = r.route; ui.params = r.params; ui.stack = r.stack; ui.dir = 'down'; render();
  }
  // the App Store's purchase sheet (mock, Dec 12, Cal AI's order): Start free trial, Continue and Claim deal open it. Subscribe
  // buys; Cancel closes it, and the first time (dealSeen) goes on to the exit offer, Scratch > Your deal, like the trial's X
  function openPay(kind) {
    closePay(true); ui.pay = kind;
    const host = document.createElement('div'); host.className = 'apay-host';
    host.innerHTML = V.paySheet(kind, kind !== 'monthly');   // the yearly plan and the deal come with the 3 free days
    layer.appendChild(host); busy(320);   // sliding up: taps wait
  }
  function closePay(now) {
    layer.querySelectorAll('.apay-host').forEach((h) => {
      if (now) { h.remove(); return; }
      if (h.classList.contains('closing')) return;
      h.classList.add('closing'); h.style.pointerEvents = 'none'; busy(240); setTimeout(() => h.remove(), 250);
    });
  }
  function buy(kind) {
    S.plan = { kind, start: Date.now(), trial: kind !== 'monthly' };
    S.stage = 'app'; save(); reset('home', 'up');
    toast('Preview only. Nothing was charged.');   // no real payments here yet (Dec 30 legal check)
  }
  // ---------------------------------------------------------------- Report a problem (Kyson, Dec 12)
  // Each person's reports sit in one document, reports/<their id>, in the artifact's database. Only they can write it;
  // the owner reads them all (Settings > Prototype > Reports, or Claude reads them). In the App Store build this
  // becomes a call to our own server that emails Kyson.
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), ms))]);
  const capability = async (name) => (window.claude && typeof window.claude.use === 'function' ? window.claude.use(name) : null);
  const deviceName = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Browser'; };
  // a limit on sending (Dec 17 check): one report every 30 seconds, 10 a day, counted on this phone
  const REPORT_KEY = 'later-reports-sent', REPORT_GAP = 30000, REPORT_DAY = 10;
  const sentTimes = () => { try { const a = JSON.parse(localStorage.getItem(REPORT_KEY) || '[]'); return Array.isArray(a) ? a.filter((t) => typeof t === 'number' && Date.now() - t < L.DAY) : []; } catch (e) { return []; } };
  async function sendReport() {
    const text = (ui.reportText || '').trim(); if (!text || ui.reportBusy) return;
    const sent = sentTimes(), now = Date.now();
    if (sent.length >= REPORT_DAY) { toast('That\'s 10 reports today. Try tomorrow.'); return; }
    if (sent.length && now - Math.max(...sent) < REPORT_GAP) { toast('Wait a moment before sending another'); return; }
    ui.reportBusy = true; render();
    try {
      await withTimeout((async () => {
        const db = await capability('db'), user = db && await capability('user'), id = user && await user.id();
        if (!db || !id) throw { code: 'none' };
        const ref = db.doc('reports/' + id), snap = await ref.get(), d = snap.exists ? snap.data() : null;
        const old = d && Array.isArray(d.items) ? d.items : [];
        // 2,000 characters as you see them (never half an emoji), and never more than 8,000 code units in the database
        const parts = chars(text).slice(0, 2000); while (parts.join('').length > 8000) parts.pop();
        const item = { text: parts.join(''), t: Date.now(), ver: '1.0', device: deviceName(), theme: S.theme || 'auto', plan: S.plan ? S.plan.kind : 'none' };
        // safety: limited (one every 30 s, 10 a day: sendReport above; 30 items of 2,000 characters)
        await ref.set({ items: [...old, item].slice(-30), last: item.t });
      })(), 15000);
      try { localStorage.setItem(REPORT_KEY, JSON.stringify([...sentTimes(), Date.now()])); } catch (e) { /* */ }
      ui.reportText = ''; ui.reportBusy = false; back(); toast('Report sent');
    } catch (e) {
      ui.reportBusy = false; if (ui.route === 'report') render();
      toast(e && e.code === 'none' ? "Can't send from here" : "Couldn't send. Try again.");
    }
  }
  async function loadReports() {
    ui.reports = { state: 'loading' };
    const show = (r) => { ui.reports = r; if (ui.route === 'reports') render(); };
    try {
      const db = await withTimeout(capability('db'), 10000); if (!db) { show({ state: 'error', msg: 'Reports load in the shared app only' }); return; }
      const snap = await withTimeout(db.collection('reports').get(), 10000);
      const items = snap.docs.flatMap((d) => { const x = d.data(); return x && Array.isArray(x.items) ? x.items : []; })
        .filter((x) => x && typeof x.text === 'string').sort((a, b) => (b.t || 0) - (a.t || 0));
      show({ state: 'ok', items });
    } catch (e) { show({ state: 'error', msg: "Couldn't load reports" }); }
  }
  // the Reports row shows for the artifact's owner only
  let ownerAsked = false;
  function checkOwner() {
    if (ownerAsked || !window.claude) return; ownerAsked = true;
    capability('user').then((u) => u && u.isOwner()).then((o) => { V.owner = !!o; if (o && ui.route === 'settings') render(); }).catch(() => {});
  }
  checkOwner();

  const ACT = {
    go: (a) => go(a),
    back: () => back(),
    tab: (a) => { if (ui.route !== a) { if (a !== 'progress') ui.progEdit = false; ui.stack = []; ui.route = a; ui.params = {}; ui.dir = 'fade'; render(); } },
    menu: () => { if (menuCtl) { haptic(); menuCtl.open(); } },
    // a row: the menu slides away and what it stands for opens. A page or a tab takes the menu with it
    'menu-go': (a, el) => { haptic(); if (menuCtl) menuCtl.close(); if (a !== 'menu-close') ACT[a](el.dataset.to, el); },
    'sheet-close': () => closeSheet(),
    sheet: (a) => openSheet(a),

    // onboarding: snack times
    // the whole row toggles, in place (no redraw, no page change)
    'toggle-time': (id, el) => {
      const t = S.times.find((x) => x.id === id);
      if (!t.picked && refuseTooLong({ ...S, times: S.times.map((x) => (x.id === id ? { ...x, picked: true, on: true } : x)) })) return;
      t.picked = !t.picked; if (t.picked) t.on = true; save();
      el.classList.toggle('on', t.picked); el.querySelector('.tick').innerHTML = t.picked ? V.ic('check', 14) : '';
      liveScr().querySelector('[data-act="times-next"]').classList.toggle('off', !S.times.some((x) => x.picked));
    },
    'new-time': () => { ui.draft = { id: 'c' + Date.now(), name: 'Custom', icon: 'clock', color: 'sub', from: 720, to: 780, days: [...ALL_DAYS], on: true, picked: true }; ui.end = 'from'; go('edit', { ctx: ui.route === 'times' ? 'onb' : 'set' }); },
    'add-time': () => ACT['new-time'](),
    'edit-time-set': (id) => { ui.draft = draftFrom(S.times.find((x) => x.id === id)); ui.end = 'from'; go('edit', { ctx: 'set' }); },
    'pick-end': (k) => { ui.end = k; liveScr().querySelectorAll('.when').forEach((w) => w.classList.toggle('on', w.dataset.arg === k)); const w = liveScr().querySelector('[data-wheel]'); if (w.show) w.show(); else mountWheel(w); },
    days: () => openSheet('days'),
    'day-toggle': (d) => {
      d = +d; const days = ui.draft.days;
      if (days.includes(d)) { if (days.length > 1) days.splice(days.indexOf(d), 1); } else days.push(d);
      days.sort((a, b) => a - b); renderSheet();
      const lbl = root.querySelector('.days-card > div:last-child'); if (lbl) lbl.firstChild.textContent = L.fmtDays(days);
      const scr = liveScr(), dl = scr && scr.querySelector('[data-live="days"]');   // the 3D Edit: its label and its 7 day chips
      if (dl) { dl.textContent = L.fmtDays(days); scr.querySelectorAll('.o-chips [data-act="day-toggle"]').forEach((c) => c.classList.toggle('on', days.includes(+c.dataset.arg))); }
    },
    'save-time': () => {
      const i = S.times.findIndex((x) => x.id === ui.draft.id), was = i >= 0 ? S.times[i] : null;
      const d = { ...ui.draft, picked: true, on: was && was.picked ? was.on !== false : true };   // a switched-off time stays off (Dec 12)
      const S2 = { ...S, times: i >= 0 ? S.times.map((x, k) => (k === i ? d : x)) : S.times.concat([d]) };
      if (refuseTooLong(S2) || refuseUnlock(S2)) return;
      if (i >= 0) S.times[i] = d; else S.times.push(d);
      save();
      // onboarding (r52): each picked time comes up in turn, then Instead (Hours is gone)
      const q = ui.params; if (q.ids) { const nx = q.ids[q.seq + 1]; if (nx) editSeq(q.ids, q.seq + 1); else toInstead(); return; }
      back();
    },
    'delete-time': () => {
      const i = S.times.findIndex((x) => x.id === ui.draft.id);
      if (i >= 0 && !dropTime(i)) return;
      save(); back(); toast('Snack time deleted');
    },
    // hold a snack time (touch.js): its row in Settings, its card on Home
    'hold-close': () => TOUCH.close(),
    'hold-pick': (k) => { if (TOUCH.open) holdPick(k, TOUCH.open.id); },
    'times-next': () => editSeq(S.times.filter((t) => t.picked).map((t) => t.id), 0),

    // apps
    'toggle-app': (name, el) => {
      const sel = ui.draftApps, on = !sel.includes(name);
      if (on) sel.push(name); else sel.splice(sel.indexOf(name), 1);
      el.classList.toggle('on', on); el.querySelector('.tick').innerHTML = on ? V.ic('check', 14) : '';
      const b = root.querySelector('[data-act="apps-save"]'); b.textContent = V.appsLabel(sel.length, ui.params.ctx); b.classList.toggle('off', !sel.length);
    },
    'apps-save': () => {
      if (ui.params.ctx !== 'onb' && S.apps.some((x) => !ui.draftApps.includes(x)) && refuseUnlock(null)) return; // taking an app out would unlock it
      const order = Object.keys(V.APPS); S.apps = [...ui.draftApps].sort((a, b) => order.indexOf(a) - order.indexOf(b)); save();
      if (ui.params.ctx === 'onb') go('notif'); else { back(); toast('Locked apps saved'); }
    },
    'edit-apps': () => { ui.draftApps = [...S.apps]; go('apps', { ctx: 'set' }); },

    // instead
    'pick-instead': (i) => { ui.draftInstead = { ...V.INSTEAD[+i] }; markInstead(); },
    'pick-own': (a, el) => { const inp = el.querySelector('input'); ui.draftInstead = { name: inp.value.trim(), icon: 'pencil', own: true }; markInstead(); if (document.activeElement !== inp) inp.focus(); },
    'instead-save': () => {
      if (ui.ownDraft != null) S.ownText = ui.ownDraft;   // what was typed is kept only on Save (bug hunt, Dec 12)
      S.instead = { name: ui.draftInstead.name, icon: ui.draftInstead.icon }; save();
      if (ui.params.ctx === 'onb') go('screentime'); else back();
    },
    'open-instead': () => { ui.draftInstead = { ...S.instead, own: !V.INSTEAD.some((x) => x.name === S.instead.name) }; ui.ownDraft = null; go('instead', { ctx: 'set' }); },
    'instead-set': () => ACT['open-instead'](),

    // permissions, plan ready. Apple's app picker only works once Screen Time access is on, so apps come after it.
    'st-allow': () => { S.screenTime = true; save(); ui.draftApps = [...S.apps]; go('apps', { ctx: 'onb' }); },
    'st-deny': () => toast('Later needs this to lock apps'),
    'nt-allow': () => { S.notifs = true; save(); go('ready'); },
    'nt-deny': () => { S.notifs = false; save(); go('ready'); },
    start: () => go('save'),   // Plan ready > Save your progress > the paywall (Cal AI's order, Dec 12)
    signin: () => { S.stage = 'pay'; S.startDay = L.dayStart(Date.now()); save(); reset('pro', 'up'); },   // prototype: Apple, Google and Skip all go on

    // paywall
    restore: () => toast('No purchases found'),
    'plan-pick': (a) => { ui.plan = a; const scr = liveScr(); if (scr && scr.classList.contains('o3d') && V.o3dPlan) V.o3dPlan(scr, a); else render(); },   // in place: the paywall's carousel keeps its place
    // the paywall's X (r52): the first time it opens the exit offer (Scratch > the deal); after that it's hidden
    'pw-close': () => { if (!S.dealSeen) { S.dealSeen = true; save(); go('scratch', {}, 'up'); } },
    terms: () => go('terms'),
    privacy: () => go('privacy'),
    'trial-start': () => openPay(ui.plan === 'monthly' ? 'monthly' : 'yearly'),
    'pay-subscribe': () => { const k = ui.pay; ui.pay = null; closePay(); buy(k); },
    'pay-cancel': () => { const k = ui.pay; ui.pay = null; closePay(); if (k !== 'deal' && !S.dealSeen) { S.dealSeen = true; save(); go('scratch', {}, 'up'); } },
    // leaving the paywall without the trial: the exit offer (Scratch > Your deal), once (Dec 12, like Cal AI); after that, back to Pro
    'trial-close': () => back(),   // the trial's X: back to the paywall (its X opens the exit offer)
    'deal-skip': () => reset('pro', 'down'),   // leaving the exit offer: back to the paywall (Pro); dealSeen stays true, so it won't show again (Dec 12)
    'deal-claim': () => openPay('deal'),

    // home
    'lock-now': () => { const lk = lockedNow(), now = Date.now(); if (LOCK_FOR.some((a) => lockOffer(a, now))) openSheet('lock'); else if (lk) lockPop(lk.end); else tooLongAlert(); },
    'lock-for': (a) => {
      const now = Date.now(), m = manualFor(a === 'midnight' ? a : +a, now);
      if (refuseTooLong({ ...S, manual: m })) { closeSheet(); return; }
      S.manual = m; save();
      closeSheet(); render(); lockPop(lockedNow().end);
    },
    'try-app': (app) => {
      closeSheet();
      const now = Date.now(), lk = L.lockAt(S, now);
      if (!lk.locked) { toast(lk.next && L.dayStart(lk.next.start) === L.dayStart(now) ? `Unlocked until ${L.fmtClock(lk.next.start)}` : 'No lock today'); return; }
      ui.shieldReturn = { route: ui.route, params: ui.params, stack: [...ui.stack] }; ui.tryWin = lk.win.key;
      go('locked', { app }, 'up');
    },

    // the lock flow
    'sh-close': () => { S.wait = null; recordTry('stopped'); replace('closed', ui.params, 'fade'); },
    // iOS lets the lock's button do only one thing besides close: send a notification. Tapping it opens Later on the wait.
    'sh-anyway': () => {
      const app = ui.params.app;
      banner(`Open ${app} anyway?`, `Tap to start the ${V.waitAdj(S.waitSec)} wait.`, () => {
        if (ui.route !== 'locked') return;
        const lk = L.lockAt(S, Date.now());
        ui.waitEnd = Date.now() + S.waitSec * 1000;
        S.wait = { app, end: ui.waitEnd, win: ui.tryWin || (lk.locked && lk.win ? lk.win.key : '') }; save();
        replace('wait', ui.params, 'up');
      });
    },
    // the wait is over: the app just opens (Dec 12, no open window). The lock is back the next time it's opened.
    'sh-open': () => {
      if (!(Date.now() >= ui.waitEnd)) return;   // also no wait at all (undefined): it never opens without one
      S.wait = null; recordTry('opened');
      const app = ui.params.app; finishShield(); toast(`Opened ${app}`);
    },
    'sh-done': () => finishShield(),

    // settings
    'toggle-on': (id, el) => {
      const t = S.times.find((x) => x.id === id);
      const S2 = { ...S, times: S.times.map((x) => (x.id === id ? { ...x, on: !x.on } : x)) };
      if ((!t.on && refuseTooLong(S2)) || refuseUnlock(S2)) return;
      t.on = !t.on; save(); if (!el) return; haptic(); el.classList.toggle('on', t.on);
      const row = V.NEW3.lit && el.closest('.m3-sr'); if (row) { row.classList.toggle('dim', !t.on); row.classList.remove('lit'); if (t.on) { void row.offsetWidth; row.classList.add('lit'); setTimeout(() => row.classList.remove('lit'), 800); } }
    },
    'set-wait': (n) => { S.waitSec = +n; save(); closeSheet(); render(); },
    'set-heads': (n) => { S.headsUp = +n; save(); closeSheet(); render(); },
    plan: () => openSheet('plan'),
    'restore-set': () => toast('No purchases found'),
    help: (msg) => toast(msg),
    'report-send': () => sendReport(),
    'open-reports': () => { ui.reports = null; go('reports'); },
    'demo-heads': () => {
      const now = Date.now(), lk = L.lockAt(S, now);
      if (lk.locked) bannerStart(lk.win); else if (lk.next) bannerAhead(lk.next, now); else toast('All snack times are off');
    },
    'demo-sample': (a, el) => { S.sample = !S.sample; save(); el.querySelector('.sw').classList.toggle('on', S.sample); },
    'set-theme': (k) => { S.theme = k; save(); applyTheme(); closeSheet(); render(); },
    // prototype only (Kyson, Dec 11): jump straight back to the start of onboarding, no questions. Keeps the appearance pick.
    'proto-onb': () => {
      const theme = S.theme; try { localStorage.removeItem(KEY); } catch (e) { /* */ }
      S = fresh(); if (theme) S.theme = theme; save(); applyTheme();
      ui.lastPct = 0; ui.how2 = null; ui.how3 = false; layer.querySelectorAll('.toast, .banner, .lockpop, .netpop').forEach((x) => x.remove());
      closeSheet(); reset('welcome');
    },
    // Log out asks first, the iOS way (Dec 12): an alert with Cancel and a destructive Log out. It was "Start over" until Dec 17 (Kyson: "just change it to log out");
    // with no accounts yet it still clears this phone and goes back to Welcome
    'wipe-ask': () => openAlert('Log Out', 'Deletes your snack times, apps and progress.', [['Cancel', 'alert-close'], ['Log Out', 'wipe', 'danger']]),
    'alert-close': () => closeAlert(),
    wipe: () => { closeAlert(true); if (refuseUnlock(null)) { closeSheet(); return; } try { localStorage.removeItem(KEY); } catch (e) { /* */ } S = fresh(); applyTheme(); ui.lastPct = 0; ui.how2 = null; ui.how3 = false; closeSheet(); reset('welcome'); },   // applyTheme: the theme goes back to Auto (bug hunt, Dec 12)

    // edit progress: in place on Progress (jiggle mode, Dec 12), the old Edit Progress list still works the same
    'prog-edit': () => setProgEdit(true),
    'prog-done': () => setProgEdit(false),
    'prog-edit-open': () => { if (!ui.progEdit) haptic(); ui.progEdit = true; ACT.tab('progress'); },   // Settings > Edit Progress
    'card-hide': (id) => cardChange(() => { const i = S.cards.findIndex((c) => c.id === id); const [c] = S.cards.splice(i, 1); c.shown = false; S.cards.push(c); }, id),
    'card-show': (id) => {
      closeSheet();
      cardChange(() => { const i = S.cards.findIndex((c) => c.id === id); const [c] = S.cards.splice(i, 1); c.shown = true;
        const lastShown = S.cards.map((x) => x.shown).lastIndexOf(true); S.cards.splice(lastShown + 1, 0, c); });
    },
    'card-size': (id) => cardChange(() => { const c = S.cards.find((x) => x.id === id); c.size = c.size === 'half' ? 'full' : 'half'; }),
    // Reset in the edit bar (Kyson, Dec 13: reset back to default easily): asks first, then the cards slide back (FLIP)
    'cards-reset-ask': () => openAlert('Reset Progress', 'Cards go back to the default order and sizes.', [['Cancel', 'alert-close'], ['Reset', 'cards-reset-do', 'pref']]),
    'cards-reset-do': () => { closeAlert(); cardChange(() => { S.cards = V.DEFAULT_CARDS.map((c) => ({ ...c })); }); },
    'cards-reset': () => { closeSheet(); cardChange(() => { S.cards = V.DEFAULT_CARDS.map((c) => ({ ...c })); }); toast('Progress reset to default'); },
  };
  // onboarding's Edit for the k-th picked time; after the last one, Instead
  function editSeq(ids, k) { const t = S.times.find((x) => x.id === ids[k]); ui.draft = draftFrom(t); ui.end = 'from'; go('edit', { ctx: 'onb', ids, seq: k, draft: ui.draft }); }
  // a typed-own Instead keeps its "own" flag (and tick) when onboarding comes back to it (bug hunt, Dec 12)
  function toInstead() { ui.draftInstead = S.instead.name ? { ...S.instead, own: !V.INSTEAD.some((x) => x.name === S.instead.name) } : null; ui.ownDraft = null; go('instead', { ctx: 'onb' }); }
  function markInstead() {
    const d = ui.draftInstead;
    root.querySelectorAll('[data-act="pick-instead"]').forEach((el) => el.classList.toggle('on', !d.own && V.INSTEAD[+el.dataset.arg].name === d.name));
    root.querySelector('[data-act="pick-own"]').classList.toggle('on', !!d.own);
    root.querySelector('[data-act="instead-save"]').classList.toggle('off', !d.name);
  }
  function mountOwn(inp) {
    const typed = (e) => {
      if (!(e && e.isComposing)) capText(inp);   // not part way through a Chinese or Japanese word: that is cut once it's done
      ui.ownDraft = inp.value;   // a draft until Save (it was saved on every key, so backing out kept half an edit)
      ui.draftInstead = { name: inp.value.trim(), icon: 'pencil', own: true }; markInstead();
    };
    inp.addEventListener('input', typed); inp.addEventListener('compositionend', typed);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
  }
  // a typing limit (data-max) counts what you see: an emoji, even a family or a flag, is one, and it's never cut in half
  // (Dec 23 break-it test: maxlength counts code units, so a flag at the limit turned into one letter)
  const graph = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const chars = (v) => (graph ? [...graph.segment(v)].map((x) => x.segment) : Array.from(v));
  function capText(el) {
    const max = +el.dataset.max; if (!max) return;
    const parts = chars(el.value); if (parts.length <= max) return;
    el.value = parts.slice(0, max).join('');
    try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* */ }
  }
  function filterApps(q) {
    // apostrophes (straight and curly), hyphens and spaces don't count: "mcdonalds", "McDonald’s", "chick fil a" all match (bug hunt, Dec 12)
    const norm = (s) => s.toLowerCase().replace(/['’‘`\-–\s.]/g, '');
    q = norm(q); let n = 0;
    root.querySelectorAll('[data-name]').forEach((el) => { const hit = norm(el.dataset.name).includes(q); el.style.display = hit ? '' : 'none'; n += hit; });
    root.querySelector('[data-none]').style.display = n ? 'none' : '';
  }

  // the Onboarding button beside the framed phone (laptop only; on a phone it's Settings > Prototype)
  const jump = document.getElementById('protoJump');
  if (jump) { jump.innerHTML = `${V.ic('rotate-ccw', 17)}<span>Onboarding</span>`; jump.addEventListener('click', () => ACT['proto-onb']()); }
  const turnTile = document.getElementById('turnTile'); if (turnTile) turnTile.innerHTML = V.ic('smartphone', 30);

  device.addEventListener('click', (e) => {
    if (Date.now() - swipedAt < 450 || performance.now() < busyUntil) return;
    const el = e.target.closest('[data-act]');
    if (!el || !device.contains(el) || el.classList.contains('off')) return;
    const fn = ACT[el.dataset.act];
    if (fn && el.closest('.o3d')) haptic();   // every onboarding and paywall tap clicks like an iPhone (Kyson, Dec 17)
    if (fn) fn(el.dataset.arg, el, e);
  });

  // ---------------------------------------------------------------- hold a snack time: Edit, Turn Off, Delete (touch.js, Dec 30)
  function dropTime(i) {   // false: apps are locked by it right now, so it stays (the Locked pop-up says until when)
    if (refuseUnlock({ ...S, times: S.times.filter((x, k) => k !== i) })) return false;
    if (S.times[i].id.startsWith('c')) S.times.splice(i, 1); else S.times[i].picked = false;
    return true;
  }
  const holdTile = (icon, c) => `<span class="h3-tile" style="--c:var(--${c})">${V.ic(icon, 19)}</span>`;
  function holdPick(k, id) {
    const t = S.times.find((x) => x.id === id); TOUCH.close(); if (!t) return;
    if (k === 'edit') { ACT['edit-time-set'](id); return; }
    busy(200); const from = ui.route;   // the row goes back down first, then you see it change
    setTimeout(() => {
      const i = S.times.indexOf(t); if (i < 0 || ui.route !== from) return;
      if (k === 'delete') { if (!dropTime(i)) return; save(); render(); toast('Snack time deleted'); return; }
      const was = t.on, sw = root.querySelector(`.m3-sw[data-arg="${CSS.escape(id)}"]`);
      ACT['toggle-on'](id, sw); if (t.on !== was && !sw) { haptic(); render(); toast(`${t.name} is ${t.on ? 'on' : 'off'}`); }
    }, 200);
  }
  TOUCH.hold(device, {
    layer, tick: haptic, ready: () => !ui.sheet && !ui.dragging && !ui.menu && !layer.querySelector('.alert-host') && performance.now() >= busyUntil,
    items: (id) => { const t = S.times.find((x) => x.id === id); if (!t) return null;
      return [{ key: 'edit', label: 'Edit', tile: holdTile('pencil', 'blue') }, { key: 'toggle', label: t.on ? 'Turn Off' : 'Turn On', tile: holdTile(t.on ? 'lock-open' : 'lock', t.on ? 'gray' : 'green') }, { key: 'delete', label: 'Delete', tile: holdTile('trash-2', 'red') }]; },
    lifted: () => { busy(260); if (TOUCH.open) root.inert = true; }, closed: () => { root.inert = false; }, pick: (k, id) => holdPick(k, id),
  });

  // keyboard and VoiceOver (Dec 17 check): to them every tap target is a button. Tab reaches it, Enter or Space presses it,
  // and a greyed-out one says it's unavailable. Marked as screens are built, so no page has to remember. The watcher only
  // sees new elements and class changes; what it sets is role, tabindex and aria-disabled, so it never sets itself off
  const NATIVE = /^(BUTTON|INPUT|TEXTAREA|SELECT|LABEL)$/, native = (el) => NATIVE.test(el.tagName) || (el.tagName === 'A' && el.hasAttribute('href'));
  const markBtn = (el) => {
    if (native(el)) return;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    const off = el.classList.contains('off');
    if (off) { if (el.getAttribute('aria-disabled') !== 'true') el.setAttribute('aria-disabled', 'true'); } else if (el.hasAttribute('aria-disabled')) el.removeAttribute('aria-disabled');
  };
  const markAll = (n) => { if (n.matches('[data-act]')) markBtn(n); n.querySelectorAll('[data-act]').forEach(markBtn); };
  markAll(device);
  new MutationObserver((recs) => {
    for (const r of recs) {
      if (r.type === 'childList') { for (const n of r.addedNodes) if (n.nodeType === 1) markAll(n); }
      else if (r.target.hasAttribute('data-act')) markBtn(r.target);
    }
  }).observe(device, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  device.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target; if (!el.matches || !el.matches('[data-act]') || native(el)) return;
    e.preventDefault(); if (!e.repeat) el.click();
  });

  // ---------------------------------------------------------------- the glass controls (glass.js moves them, Dec 29)
  // The tab bar: a tap opens a tab (the click handler). Hold (260ms) or slide sideways (8px): the bar bends under the finger and
  // the capsule follows it; letting go opens that tab. A mostly vertical move lets go. touch-action: none on the bar.
  function mountTabs(bar) {
    const tabsEl = [...bar.querySelectorAll('.tab')];
    GLASS.tabs(bar, {
      cur: tabsEl.findIndex((t) => t.classList.contains('on')), tick: haptic, drag: (on) => { ui.dragging = on; },
      busy: () => performance.now() < busyUntil || Date.now() - swipedAt < 450, pick: (i) => ACT.tab(tabsEl[i].dataset.arg),
    });
  }
  // Progress' Week / Month / All time: only the four cards it drives change, in place; the numbers count and the bars glide
  function mountRange(el) {
    GLASS.range(el, { cur: +el.style.getPropertyValue('--i') || 0, tick: haptic, busy: () => performance.now() < busyUntil || !!ui.progEdit, pick: (i) => setRange(V.SPANS[i]) });
  }
  let countRun = 0;
  function setRange(k) {
    ui.range = k; const grid = liveScr() && liveScr().querySelector('[data-cards]'); if (!grid || ui.route !== 'progress') return;
    const still = reduced(), before = cardBoxes(grid), fresh = document.createElement('div'), counts = [], mine = ++countRun;
    fresh.innerHTML = V.progCards(S, ui, ctx(), V.SPAN_CARDS);
    const page = grid.closest('.page'); page.classList.remove('m3-first', 'm3-go'); page.classList.add('nogrow');   // the first open's count and grow end here: these take over
    for (const id of V.SPAN_CARDS) {
      const o = grid.querySelector(`[data-card="${id}"]`), n = fresh.querySelector(`[data-card="${id}"]`); if (!o || !n) continue;
      const num = (x) => [...x.querySelectorAll('[data-m3count]')], bars = (x) => new Map([...x.querySelectorAll('.m3-gx')].map((b, i) => { const t = b.parentElement.previousElementSibling; return [t && t.classList.contains('n') ? t.textContent : i, b]; }));
      const a = num(o).map((e) => +e.textContent || 0), was = new Map([...bars(o)].map(([key, b]) => [key, new DOMMatrix(getComputedStyle(b).transform).a]));
      o.firstElementChild.replaceChildren(...n.firstElementChild.childNodes);
      if (still) continue;
      num(o).forEach((e, i) => { const to = +e.dataset.m3count, from = a[i] || 0; if (from !== to) { counts.push([e, from, to]); e.textContent = from; } });
      for (const [key, b] of bars(o)) { const from = was.get(key) || 0, to = b.style.getPropertyValue('--s'); b.animate([{ transform: `scaleX(${from.toFixed(4)})` }, { transform: `scaleX(${to})` }], { duration: 450, easing: EASE }); }
    }
    if (still) return;
    grid.querySelectorAll('.pc').forEach((el) => {   // a card that got taller or shorter moves the ones under it
      const a = before.get(el.dataset.card), dy = a ? a.y - el.offsetTop : 0;
      if (Math.abs(dy) > 0.5) el.animate([{ transform: `translate(0, ${dy}px)` }, { transform: 'none' }], { duration: 300, easing: EASE });
    });
    if (!counts.length) return;
    let t0 = null; const step = (t) => {
      if (mine !== countRun) return; if (t0 === null) t0 = t;
      const q = Math.min(1, (t - t0) / 400), e = 1 - Math.pow(1 - q, 3);
      for (const [el, from, to] of counts) { const x = String(Math.round(from + (to - from) * e)); if (el.textContent !== x) el.textContent = x; }
      if (q < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // Home's frosted menu. While it's open the page behind takes no taps, no keys and no VoiceOver
  let menuCtl = null;
  function mountMenu(scr) {
    const mn = scr.querySelector(':scope > .mn'), page = scr.querySelector('.page'); menuCtl = null; if (!mn || !page) return;
    const behind = [page, scr.querySelector(':scope > .tabs'), scr.querySelector(':scope > .navbar')].filter(Boolean);
    const lock = (on) => { behind.forEach((x) => { x.inert = on; }); ui.menu = on; scr.classList.toggle('menu-on', on); };
    const btn = scr.querySelector('.hm-menu'), ctl = GLASS.menu(mn, page, { tick: haptic, closed: () => { const had = mn.contains(document.activeElement); lock(false); if (had && btn) btn.focus({ preventScroll: true }); } });
    if (btn) GLASS.quick(btn, () => btn);
    menuCtl = { open: () => { lock(true); ctl.open(); const r = mn.querySelector('.mn-r'); if (r && document.activeElement === btn) r.focus({ preventScroll: true }); }, close: ctl.close };
    if (ui.menu) { lock(true); ctl.at(); }   // Home redrew while it was open (a lock started or ended)
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.menu && menuCtl && !ui.sheet) { e.preventDefault(); menuCtl.close(); } });

  // ---------------------------------------------------------------- time wheel (iOS style, scroll snap)
  // Built once per editor. Switching From/To only scrolls the columns. While a column scrolls, only the big
  // time changes; the note and the Save button catch up when it stops.
  function mountWheel(host) {
    const d = ui.draft, key = () => ui.end || 'from', IH = host.closest('.o3d') ? 40 : 36;   // a row's height: the 3D Edit's wheel has 40px rows
    const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
    const cur = { h: 12, m: 0, ap: 0 };
    const fromVal = () => { const v = d[key()], h24 = Math.floor(v / 60); cur.h = (h24 % 12) || 12; cur.m = v % 60; cur.ap = h24 >= 12 ? 1 : 0; };
    const live = (k) => root.querySelector(`[data-live="${k}"]`);
    let settleT;
    const settle = () => {
      if (!host.isConnected || host.closest('.leaving')) return;
      live('note').textContent = V.timeNote(d, S);
      root.querySelector('[data-act="save-time"]').classList.toggle('off', V.timeBad(d, S));
    };
    const commit = () => {
      if (!host.isConnected || host.closest('.leaving')) return;
      const k = key(), v = ((cur.h % 12) + cur.ap * 12) * 60 + cur.m;
      if (v === d[k]) return;
      d[k] = v; live(k).textContent = L.fmtTime(v, true);
      clearTimeout(settleT); settleT = setTimeout(settle, 160);
    };
    const specs = [[HOURS, 5, '', (k) => { cur.h = HOURS[k]; }, () => HOURS.indexOf(cur.h)], [MINS, 3, '', (k) => { cur.m = k; }, () => cur.m], [['AM', 'PM'], 1, 'ap', (k) => { cur.ap = k; }, () => cur.ap]];
    host.innerHTML = specs.map(([vals, reps, cls]) => `<div class="wcol ${cls}"><div class="pad"></div>${Array.from({ length: reps }, () => vals.map((v) => `<div class="it">${v}</div>`).join('')).join('')}<div class="pad"></div></div>`).join('');
    const cols = [...host.children].map((c, ci) => {
      const [vals, reps, , onPick, pickNow] = specs[ci], n = vals.length, mid = Math.floor(reps / 2), items = c.querySelectorAll('.it');
      let last = -1, idle, quiet = false;
      const style = () => {
        const i = Math.round(c.scrollTop / IH);
        if (i === last) return;
        for (let j = last - 1; j <= last + 1; j++) if (items[j]) items[j].classList.remove('d0', 'd1');
        if (items[i]) items[i].classList.add('d0');
        if (items[i - 1]) items[i - 1].classList.add('d1');
        if (items[i + 1]) items[i + 1].classList.add('d1');
        last = i; if (!quiet) { onPick(((i % n) + n) % n); commit(); haptic(); }   // a tick per row, like the iPhone's picker
      };
      c.addEventListener('scroll', () => {
        if (!c.isConnected || c.closest('.leaving')) return;
        style(); clearTimeout(idle);
        idle = setTimeout(() => { // keep the looping wheels near their middle copy
          const i = Math.round(c.scrollTop / IH);
          if (reps > 1 && (i < n * (mid - 0.5) || i >= n * (mid + 1.5))) { quiet = true; c.scrollTop = (mid * n + (((i % n) + n) % n)) * IH; style(); quiet = false; }
        }, 160);
      }, { passive: true });
      c.addEventListener('click', (e) => { const it = e.target.closest('.it'); if (it) c.scrollTo({ top: [...items].indexOf(it) * IH, behavior: 'smooth' }); });
      c.tabIndex = 0; c.setAttribute('aria-label', ['Hour', 'Minute', 'AM or PM'][ci]);
      c.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!step) return;
        e.preventDefault(); c.scrollTo({ top: (Math.round(c.scrollTop / IH) + step) * IH, behavior: 'smooth' });
      });
      // put the column on a value without it counting as a pick
      return { show: () => { quiet = true; c.scrollTop = (mid * n + pickNow()) * IH; style(); quiet = false; } };
    });
    host.show = () => { fromVal(); cols.forEach((c) => c.show()); };
    host.show();
  }

  // ---------------------------------------------------------------- scratch card
  // gold foil (Kyson, Dec 11): metal bands, brushed streaks and grain, drawn once; "Scratch to reveal" on it
  function goldFoil(g, W, H, dark, low) {
    const lg = g.createLinearGradient(0, 0, W, H * 0.9);
    [[0, '#A97A22'], [0.16, '#E6BF5C'], [0.3, '#FFF0BE'], [0.43, '#D8AC48'], [0.58, '#B5872B'], [0.72, '#F2D485'], [0.86, '#FFF2C8'], [1, '#BF902E']].forEach(([o, c]) => lg.addColorStop(o, c));
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    const v = g.createLinearGradient(0, 0, 0, H);   // light from above, a little shade at the foot
    v.addColorStop(0, 'rgba(255,250,230,0.3)'); v.addColorStop(0.45, 'rgba(255,250,230,0)'); v.addColorStop(1, 'rgba(90,58,8,0.24)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y++) { const a = Math.random() * 0.06; g.fillStyle = Math.random() < 0.5 ? `rgba(255,248,220,${a})` : `rgba(110,72,10,${a})`; g.fillRect(0, y, W, 0.6); }   // brushed
    for (let i = 0; i < 1400; i++) { g.fillStyle = Math.random() < 0.6 ? `rgba(255,250,230,${Math.random() * 0.16})` : `rgba(90,60,10,${Math.random() * 0.12})`; g.fillRect(Math.random() * W, Math.random() * H, 1, 1); }   // grain
    if (dark) { g.fillStyle = 'rgba(24,14,0,0.12)'; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, 0, W, 1);   // the top edge catches the light
    // the words: clean and centred (Kyson, Dec 17: the spaced-out pressed-in caps looked bad)
    g.font = '750 26px "InterV", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (g.letterSpacing !== undefined) g.letterSpacing = '-0.4px';
    g.fillStyle = 'rgba(255,248,224,0.75)'; g.fillText('Scratch to reveal', W / 2, H / 2 + 1);
    g.fillStyle = 'rgba(92,60,8,0.82)'; g.fillText('Scratch to reveal', W / 2, H / 2);
  }
  function mountScratch(cv) {
    const W = cv.offsetWidth, H = cv.offsetHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    goldFoil(g, W, H, device.classList.contains('dark'), !!cv.closest('.o3d'));
    const tk = cv.parentElement;

    // gold flakes fall from the finger, on their own canvas over the card; the loop runs only while there are flakes
    const fx = root.querySelector('[data-fx]'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let fg = null, FW = 0, FH = 0; const OX = fx ? -fx.offsetLeft : 40, OY = fx ? -fx.offsetTop : 40;   // where the card sits in the flakes' canvas (40 in, less on a narrow phone)
    if (fx && !calm) { FW = fx.offsetWidth; FH = fx.offsetHeight; fx.width = FW * dpr; fx.height = FH * dpr; fg = fx.getContext('2d'); }
    const GOLD = ['#E6BF5C', '#F6DA8A', '#C8972F', '#FFF0BE', '#B5872B'], flakes = []; let raf = 0, dirty = null;   // dirty: the box drawn last frame, the only part cleared
    const step = () => {
      raf = 0; if (!fx.isConnected) { flakes.length = 0; return; }
      fg.setTransform(dpr, 0, 0, dpr, 0, 0); if (dirty) fg.clearRect(dirty[0], dirty[1], dirty[2] - dirty[0], dirty[3] - dirty[1]);
      const nb = [1e9, 1e9, -1e9, -1e9];
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i]; if (++f.t > f.life) { flakes.splice(i, 1); continue; }
        f.vy += 0.16; f.vx *= 0.985; f.x += f.vx; f.y += f.vy; f.r += f.vr;
        nb[0] = Math.min(nb[0], f.x - 5); nb[1] = Math.min(nb[1], f.y - 5); nb[2] = Math.max(nb[2], f.x + 5); nb[3] = Math.max(nb[3], f.y + 5);
        const k = Math.cos(f.r * 2);   // a flake turning over: thin edge-on, bright face-on
        fg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.translate(f.x, f.y); fg.rotate(f.r); fg.scale(1, Math.max(0.15, Math.abs(k)));
        fg.globalAlpha = Math.min(1, (f.life - f.t) / 18); fg.fillStyle = Math.abs(k) > 0.93 ? '#FFF7DA' : f.c; fg.fillRect(-f.s / 2, -f.s * 0.37, f.s, f.s * 0.75);
      }
      fg.globalAlpha = 1; dirty = flakes.length ? nb.map(Math.round).map((v, i) => v + (i < 2 ? -1 : 1)) : null;
      if (flakes.length) raf = requestAnimationFrame(step);
    };
    const spawn = (x, y, n, vx0 = 0, vy0 = 0, spread = 1, cap = 100) => {
      if (!fg) return;
      for (let i = 0; i < n && flakes.length < cap; i++) flakes.push({ x: x + OX + (Math.random() - 0.5) * 14 * spread, y: y + OY + (Math.random() - 0.5) * 10 * spread, vx: vx0 + (Math.random() - 0.5) * 1.6 * spread, vy: vy0 - Math.random() * 1.2, s: 1.8 + Math.random() * 2.8, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.3, t: 0, life: 45 + Math.random() * 40, c: GOLD[(Math.random() * GOLD.length) | 0] });
      if (!raf) raf = requestAnimationFrame(step);
    };

    g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 44;
    let lastP = null, done = false;
    // a coarse grid of the card: a cell counts as scratched once the brush has covered its centre
    const GX = 24, GY = 14, cells = new Uint8Array(GX * GY); let cleared = 0;
    const mark = (x, y) => {
      for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
        const i = gy * GX + gx; if (cells[i]) continue;
        const cx = (gx + 0.5) * W / GX, cy = (gy + 0.5) * H / GY;
        if ((cx - x) * (cx - x) + (cy - y) * (cy - y) <= 22 * 22) { cells[i] = 1; cleared++; }
      }
    };
    const markLine = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8)); for (let k = 0; k <= n; k++) mark(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); };
    const pt = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
    const check = () => { if (!done && cleared / cells.length > 0.5) reveal(); };
    // the reveal: the rest of the foil lifts and fades, one shine sweeps the card, the deal springs in (CSS: .ticket.won).
    // No flake shower here: in WebKit it cost a third of the reveal's frames; the flakes already in the air finish falling
    const reveal = () => {
      done = true; cv.style.opacity = '0'; cv.style.pointerEvents = 'none';
      const hint = root.querySelector('[data-live="hint"]'); if (hint) hint.style.opacity = '0';
      const b = root.querySelector('[data-act="go"][data-arg="deal"]'); if (b) b.classList.remove('off');
      tk.classList.add('won');
    };
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId); lastP = pt(e); tk.classList.add('scratching');
      g.beginPath(); g.arc(lastP[0], lastP[1], 22, 0, 7); g.fill(); mark(lastP[0], lastP[1]);
      spawn(lastP[0], lastP[1], 6);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!lastP || done) return; const p = pt(e), d = Math.hypot(p[0] - lastP[0], p[1] - lastP[1]);
      g.beginPath(); g.moveTo(lastP[0], lastP[1]); g.lineTo(p[0], p[1]); g.stroke(); markLine(lastP, p);
      spawn(p[0], p[1], Math.min(3, Math.ceil(d / 10)), (p[0] - lastP[0]) * 0.08, 0);
      lastP = p;
      check();
    });
    const up = () => { if (lastP) { lastP = null; check(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.tabIndex = 0; cv.setAttribute('role', 'button'); cv.setAttribute('aria-label', 'Scratch card');
    cv.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !done) { e.preventDefault(); reveal(); } });
  }

  // ---------------------------------------------------------------- Progress edit mode (Dec 12, Kyson: like the iPhone home screen)
  // Edit makes the cards jiggle in place (CSS, on each .pc-j), with a minus badge to hide one and a size badge where it
  // changes something; Add (top left) opens the hidden cards; Done ends it. A change redraws Progress and slides each card
  // from where it was to where it is now (FLIP, transform only). A card is dragged by itself: the others slide out of its way.
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Home (Dec 13, the "addictive apps" video): on the first open its numbers count up from 0 (0.6 s, tabular figures, so
  // nothing shifts); the streak pops when it's gone up since Home last showed it. Reduced motion: no count, no pop
  function mountHome(scr) {
    const sp = scr.querySelector('.hm-streak'), n = sp ? +sp.dataset.streak : 0;
    if (sp && Number.isFinite(S.streakSeen) && n > S.streakSeen && !reduced()) sp.classList.add('pop');
    if (sp && S.streakSeen !== n) { S.streakSeen = n; save(); }
    if (!scr.hasAttribute('data-countup') || reduced()) return;
    const els = [...scr.querySelectorAll('[data-count]')].map((el) => [el, +el.dataset.count]).filter(([, v]) => v > 0);
    if (!els.length) return;
    els.forEach(([el]) => { el.textContent = '0'; });
    let t0 = null; const step = (t) => {   // the clock starts on the first frame drawn (a slow first paint jumped to the end)
      if (t0 === null) t0 = t;
      const k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3);
      els.forEach(([el, v]) => { const x = String(Math.round(v * e)); if (el.textContent !== x) el.textContent = x; });
      if (k < 1 && scr.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // the Edit jiggle's take (app.css .jig-a|b|c); localStorage 'later-jig' picks another one for testing
  const JIG = (() => { let v = null; try { v = localStorage.getItem('later-jig'); } catch (e) { /* */ } return /^[abc]$/.test(v || '') ? v : 'b'; })();
  device.classList.add('jig-' + JIG);
  const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
  function setProgEdit(on) {
    if (on && !ui.progEdit) haptic();   // Edit starts with a tick, like the iPhone's jiggle mode (Kyson, Dec 17)
    ui.progEdit = on; const scr = liveScr(); if (scr && scr.classList.contains('prog')) scr.classList.toggle('editing', on);
    busy(200);
  }
  // where each card is now, in the grid's own px (the page can be zoomed: k)
  function cardBoxes(grid) {
    const g = grid.getBoundingClientRect(), k = g.width / grid.offsetWidth || 1;
    return new Map([...grid.querySelectorAll('.pc')].map((el) => { const r = el.getBoundingClientRect(); return [el.dataset.card, { x: (r.left - g.left) / k, y: (r.top - g.top) / k, w: r.width / k, h: r.height / k }]; }));
  }
  // change S.cards, redraw, and move each card from its old place to its new one; a card that went hides first (shrinks away)
  function cardChange(fn, goneId) {
    const grid = ui.route === 'progress' && liveScr() && liveScr().querySelector('[data-cards]');
    if (!grid) { fn(); save(); render(); return; }   // the Edit Progress list
    const before = cardBoxes(grid), still = reduced();
    const run = () => {
      fn(); save();
      // only the cards whose look changed are new; the rest are the same nodes, moved (no rebuild, so no big re-layout)
      const fresh = build('progress', ui.params).querySelector('[data-cards]');
      if (!fresh.querySelector('.pc') || !grid.isConnected) render();
      else {
        const old = new Map([...grid.querySelectorAll('.pc')].map((el) => [el.dataset.card, el]));
        grid.replaceChildren(...[...fresh.children].map((nu) => { const o = old.get(nu.dataset.card); return o && o.dataset.sig === nu.dataset.sig ? o : nu; }));
      }
      const g2 = liveScr().querySelector('[data-cards]'); if (!g2 || still) return;
      g2.querySelectorAll('.pc').forEach((el) => {
        const a = before.get(el.dataset.card), b = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth };
        if (!a) { el.animate([{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE }); return; }
        const dx = a.x - b.x, dy = a.y - b.y, resized = Math.abs(a.w - b.w) > 1;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && !resized) return;
        el.animate(resized ? [{ opacity: 0.4, transform: `translate(${dx}px, ${dy}px) scale(0.96)` }, { opacity: 1, transform: 'none' }]
          : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 300, easing: EASE });
      });
      busy(300);
    };
    const gone = goneId && grid.querySelector(`[data-card="${goneId}"]`);
    if (gone && !still) { busy(500); gone.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.6)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' }); setTimeout(run, 180); }
    else run();
  }
  // drag a card: mouse right away, touch after a short hold (a quick swipe still scrolls the page)
  function mountCardDrag(grid) {
    grid.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || ui.dragging || performance.now() < busyUntil) return;
      if (!ui.progEdit) { holdToEdit(grid, e); return; }
      const sz = e.target.closest('.pc-sz'); if (sz) { dragSize(grid, sz, e); return; }
      const pc = e.target.closest('.pc'); if (!pc || e.target.closest('[data-act]')) return;
      const touch = e.pointerType === 'touch', x0 = e.clientX, y0 = e.clientY, id = e.pointerId;
      let d = null, held = !touch;
      const timer = touch ? setTimeout(() => { held = true; pc.classList.add('held'); }, 180) : 0;
      const block = (ev) => { if (d || held) ev.preventDefault(); };   // once it's a drag, the page doesn't scroll
      const move = (ev) => {
        if (ev.pointerId !== id) return;
        if (!d) {
          const m = Math.hypot(ev.clientX - x0, ev.clientY - y0);
          if (!held) { if (m > 8) end(); return; }   // moved before the hold: a scroll
          if (m < 4) return;
          d = dragCard(grid, pc, x0, y0);
        }
        d.move(ev.clientX, ev.clientY);
      };
      const end = (ev) => {
        if (ev && ev.pointerId !== undefined && ev.pointerId !== id) return;
        clearTimeout(timer); pc.classList.remove('held');
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
        document.removeEventListener('touchmove', block);
        if (d) { d.drop(); d = null; }
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
      document.addEventListener('touchmove', block, { passive: false });
    });
  }
  // out of Edit: hold a card still for half a second and Edit starts (with its tick), as on the iPhone home screen
  function holdToEdit(grid, e) {
    const pc = e.target.closest('.pc'); if (!pc) return;
    const x0 = e.clientX, y0 = e.clientY, id = e.pointerId; let fired = false;
    const timer = setTimeout(() => { fired = true; setProgEdit(true); }, 500);
    const move = (ev) => { if (ev.pointerId === id && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) end(); };
    const end = (ev) => {
      if (ev && ev.pointerId !== undefined && ev.pointerId !== id) return;
      clearTimeout(timer); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      if (fired && ev && ev.type === 'pointerup') busy(250);   // the hold's own release isn't a tap on the card
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  }
  // the size badge: a tap switches half / full (its data-act); dragging it sideways shows the new size as a frame from the
  // card's fixed edge (left column: its left edge, right column: its right edge). Past 40% of the way it snaps, with a
  // tick; let go there and the card changes size (cardChange, the usual slide), short of it the frame shrinks back. The
  // drag never scrolls the page (touch-action none, touchmove blocked) or swipes back (the badge is data-noswipe)
  function dragSize(grid, sz, e) {
    const pc = sz.closest('.pc'), id = pc.dataset.card, x0 = e.clientX, pid = e.pointerId;
    const k = grid.getBoundingClientRect().width / grid.offsetWidth || 1, gw = grid.offsetWidth, full = pc.classList.contains('full');
    const h = grid.querySelector('.pc:not(.full)'), half = h ? h.offsetWidth : (gw - 12) / 2;
    const right = !full && pc.offsetLeft > gw / 3, w0 = pc.offsetWidth, w1 = full ? half : gw, gap = Math.max(1, Math.abs(w1 - w0));
    let ghost = null, snap = false;
    const block = (ev) => { if (ghost) ev.preventDefault(); };
    const move = (ev) => {
      if (ev.pointerId !== pid) return;
      const dx = (ev.clientX - x0) / k;
      if (!ghost) {
        if (Math.abs(dx) < 6) return;
        ui.dragging = true; pc.classList.add('sizing'); sz.style.transition = 'none';
        ghost = document.createElement('i'); ghost.className = 'pc-ghost';
        ghost.style.width = gw + 'px'; ghost.style[right ? 'right' : 'left'] = '0'; ghost.style.transformOrigin = (right ? '100%' : '0') + ' 50%';
        pc.appendChild(ghost);
      }
      const grow = right ? -dx : dx, toward = full ? -grow : grow;   // how far the finger went toward the other size
      const t = Math.max(0, Math.min(1, toward / gap)), w = w0 + (w1 - w0) * t;
      ghost.style.transform = 'scaleX(' + (w / gw).toFixed(4) + ')';
      if (!right) sz.style.transform = 'translateX(' + (w - w0).toFixed(1) + 'px)';   // the badge rides the frame's moving edge
      const s = t >= 0.4; if (s !== snap) { snap = s; ghost.classList.toggle('snap', s); haptic(); }
    };
    const end = (ev) => {
      if (ev && ev.pointerId !== undefined && ev.pointerId !== pid) return;
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
      document.removeEventListener('touchmove', block);
      if (!ghost) return;   // no drag: the tap's click does the switch
      const g = ghost; ghost = null; ui.dragging = false; pc.classList.remove('sizing'); sz.style.transition = ''; sz.style.transform = '';
      if (snap && ev && ev.type === 'pointerup') { g.remove(); ACT['card-size'](id); }
      else g.animate([{ transform: g.style.transform, opacity: 1 }, { transform: 'scaleX(' + (w0 / gw).toFixed(4) + ')', opacity: 0 }], { duration: 200, easing: EASE }).onfinish = () => g.remove();
      busy(320);   // the release's click must not switch it (again)
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    document.addEventListener('touchmove', block, { passive: false });
  }
  function dragCard(grid, pc, x0, y0) {
    ui.dragging = true;
    const sc = grid.closest('.scroll'), k = () => grid.getBoundingClientRect().width / grid.offsetWidth || 1;
    const loc = (cx, cy) => { const g = grid.getBoundingClientRect(), kk = k(); return [(cx - g.left) / kk, (cy - g.top) / kk]; };
    const [gx, gy] = loc(x0, y0), grabX = gx - pc.offsetLeft, grabY = gy - pc.offsetTop, order0 = [...grid.children].map((el) => el.dataset.card).join();
    pc.getAnimations().forEach((a) => a.cancel());
    pc.classList.add('lifted'); grid.classList.add('dragging');
    let px = x0, py = y0, lastSwap = 0, raf = 0, skip = null;
    const place = () => { const [lx, ly] = loc(px, py); pc.style.transform = `translate(${lx - grabX - pc.offsetLeft}px, ${ly - grabY - pc.offsetTop}px) scale(1.03)`; return [lx, ly]; };
    const hit = () => {
      const [lx, ly] = place();
      if (performance.now() - lastSwap < 140) return;
      const all = [...grid.querySelectorAll('.pc')];
      const t = all.find((el) => el !== pc && lx >= el.offsetLeft && lx <= el.offsetLeft + el.offsetWidth && ly >= el.offsetTop && ly <= el.offsetTop + el.offsetHeight);
      if (!t) { skip = null; return; }
      // the card it just swapped with can still be under the finger (a full card swapped with a half one keeps its row):
      // it waits till the finger leaves that card, or the two would swap back and forth every 140 ms (Expo port, Dec 23)
      if (t === skip) return;
      const from = all.indexOf(pc), to = all.indexOf(t), before = cardBoxes(grid);
      grid.insertBefore(pc, to > from ? t.nextSibling : t); lastSwap = performance.now(); skip = t;
      all.forEach((el) => {
        if (el === pc) return;
        const a = before.get(el.dataset.card), dx = a.x - el.offsetLeft, dy = a.y - el.offsetTop;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
        el.getAnimations().forEach((x) => x.cancel());
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 260, easing: EASE });
      });
      place();
    };
    // near the top or bottom of the page it scrolls by itself
    const loop = () => {
      const r = sc.getBoundingClientRect(), kk = k(), top = r.top + 90 * kk, bot = r.bottom - 150 * kk;
      const v = py < top ? -Math.min(14, (top - py) / 6) : py > bot ? Math.min(14, (py - bot) / 6) : 0;
      if (v) sc.scrollTop += v;
      hit();   // every frame: holding still over a card moves it too
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop); place();
    return {
      move: (cx, cy) => { px = cx; py = cy; hit(); },
      drop: () => {
        cancelAnimationFrame(raf); ui.dragging = false;
        const cur = pc.style.transform; pc.style.transform = ''; pc.classList.remove('lifted'); grid.classList.remove('dragging');
        const ids = [...grid.querySelectorAll('.pc')].map((el) => el.dataset.card);
        busy(240);
        pc.animate([{ transform: cur }, { transform: 'none' }], { duration: 220, easing: EASE });
        if (ids.join() === order0) return;
        S.cards = ids.map((id) => S.cards.find((c) => c.id === id)).concat(S.cards.filter((c) => !c.shown)); save();
        setTimeout(() => { if (ui.route === 'progress' && !ui.dragging) cardChange(() => {}); }, 230);   // redraw: a half card on its own fills its row
      },
    };
  }

  // ---------------------------------------------------------------- drag to reorder (Edit Progress)
  function startDrag(e, grip) {
    e.preventDefault();
    const row = grip.closest('.row'), list = row.parentElement, rows = [...list.children];
    const i0 = rows.indexOf(row), rects = rows.map((r) => r.getBoundingClientRect());
    const k = rects[i0].height / row.offsetHeight, h = rects[i0].height, y0 = e.clientY;
    let target = i0; ui.dragging = true;
    row.classList.add('lifted'); rows.forEach((r) => { if (r !== row) r.classList.add('shift'); });
    row.style.transform = 'scale(1.03)';
    grip.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const dy = Math.max(rects[0].top - rects[i0].top, Math.min(rects[rects.length - 1].top - rects[i0].top, ev.clientY - y0));
      row.style.transform = `translateY(${dy / k}px) scale(1.03)`;
      const center = rects[i0].top + h / 2 + dy + Math.sign(dy) * 0.5;   // half a px past the clamp, so the last place is reachable (bug hunt, Dec 12)
      target = rects.filter((r, j) => j !== i0 && r.top + r.height / 2 < center).length;
      rows.forEach((r, j) => {
        if (j === i0) return;
        const s = j > i0 && j <= target ? -h : j < i0 && j >= target ? h : 0;
        r.style.transform = s ? `translateY(${s / k}px)` : '';
      });
    };
    const up = () => {
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      ui.dragging = false;
      const shown = S.cards.filter((c) => c.shown), hidden = S.cards.filter((c) => !c.shown);
      const [c] = shown.splice(i0, 1); shown.splice(target, 0, c);
      S.cards = shown.concat(hidden); save();
      row.style.transition = 'transform 0.16s'; row.style.transform = `translateY(${(rects[target].top - rects[i0].top) / k}px)`;
      setTimeout(render, 160);
    };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  }

  // ---------------------------------------------------------------- the wait countdown
  function updateWait() {
    const left = Math.max(0, ui.waitEnd - Date.now()), s = Math.ceil(left / 1000);
    const num = root.querySelector('[data-live="num"]'); if (!num) return;
    if (num.dataset.s === String(s)) return; // only when the second changes (Safari repaints the ring on every write)
    num.dataset.s = s; num.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const sub = root.querySelector('[data-live="wsub"]'), b = root.querySelector('[data-live="openbtn"]');
    if (!s) sub.textContent = `${ui.params.app} can open now`; // before that SC.wait's "Opens at ..." stays
    b.classList.toggle('off', s > 0);
    if (V.h3dWait) V.h3dWait(root, left, S.waitSec * 1000);   // home3d.js: the wait card's draining track
  }

  // ---------------------------------------------------------------- clock: live screens, lock starts, heads-ups
  // Home's clock parts move in place each minute (no rebuild, so a scroll or a press carries on); false = rebuild
  function homeLive(lk, now) {
    const scr = liveScr(), big = scr && scr.querySelector('[data-live="hbig"]'); if (!big) return false;
    const v = V.homeLive(lk, now); if (String(v.day) !== big.dataset.day) return false; // a new day: date and week change
    big.textContent = v.big; const fill = scr.querySelector('[data-live="hfill"]'); if (fill) fill.style.width = v.fill + '%';
    const ml = scr.querySelector('[data-live="mnleft"]'); if (ml) ml.textContent = V.menuNext(S, lk, now)[1];
    return true;
  }
  let sig = '', sigDay = 0;
  function tick() {
    const now = Date.now(), clk = V.clock(now);
    device.querySelectorAll('[data-clock]').forEach((el) => { if (el.textContent !== clk) el.textContent = clk; });
    if (ui.route === 'wait') updateWait();
    if (S.manual && S.manual.to <= now - L.DAY) { S.manual = null; save(); }   // kept a day after it ends: Home's track starts where it ended (Dec 12)
    const lk = L.lockAt(S, now);
    const s = `${lk.locked}|${lk.locked ? lk.end : lk.next && lk.next.start}|${Math.floor(now / 60000)}`;
    if (s !== sig && !(sig && ui.dragging)) {   // while a finger holds a card or the tab pill, wait: the next tick redraws
      const first = !sig, minute = !first && s.slice(0, s.lastIndexOf('|')) === sig.slice(0, sig.lastIndexOf('|')); sig = s;
      const day = L.dayStart(now), newDay = day !== sigDay; sigDay = day;
      // Progress only changes when a lock starts or ends or the day turns: no rebuild each minute (bug hunt r50: it cost a
      // 150 ms task a minute and dropped a tab slide that crossed the minute)
      if (!first && ['home', 'progress'].includes(ui.route) && !ui.dragging && !(ui.route === 'progress' && (ui.progEdit || (minute && !newDay))) && !(minute && ui.route === 'home' && homeLive(lk, now))) render();
    }
    if (S.stage === 'app' && !['locked', 'wait', 'closed'].includes(ui.route)) {
      if (lk.locked && lk.win && !lk.win.manual && now - lk.win.start < 2 * L.MIN && !seen.has('s' + lk.win.key)) { seen.add('s' + lk.win.key); bannerStart(lk.win); }
      if (!lk.locked && lk.next && !lk.next.manual && S.headsUp && lk.next.start - now <= S.headsUp * L.MIN && !seen.has('h' + lk.next.key)) { seen.add('h' + lk.next.key); bannerAhead(lk.next, now); }
    }
  }

  // ---------------------------------------------------------------- theme and size
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const dark = S.theme === 'dark' || (S.theme === 'auto' && mq.matches);
    device.classList.toggle('dark', dark); document.body.classList.toggle('dark-page', dark);
  }
  // the phone switching light/dark only swaps the theme class: no redraw, so a scratched card, the how3 demo and typing
  // carry on (bug hunt, Dec 12). Everything else follows from CSS; only the foil's shade is drawn once, when it's made
  mq.addEventListener ? mq.addEventListener('change', applyTheme) : mq.addListener(applyTheme);
  function applySize() {
    // a phone on its side (a touch screen whose short side is a phone's) keeps the phone layout under "Turn your phone upright"
    // (app.css .turn), so turning it back redraws nothing; it was the laptop's tiny framed phone (Dec 23 break-it test)
    const sideways = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) && window.innerWidth > window.innerHeight && window.innerHeight <= 520;
    const mobile = window.innerWidth <= 520 || sideways;
    document.body.classList.toggle('mobile', mobile); document.body.classList.toggle('sideways', sideways);
    document.getElementById('frame').style.zoom = mobile ? '' : Math.min(1, (window.innerHeight - 56) / 869, (window.innerWidth - 56) / 415);
    // the 3D onboarding and paywall are the board's 390 x 844 pages (as is in the laptop frame). On a phone they fill the
    // screen's width (r58: scaling to fit 844 tall made them "look zoomed out"). The canvas's own 54 point status bar sits
    // under the real one and its height follows the screen; a page only scales down when its content wouldn't fit (O3_NEED)
    const W = window.innerWidth, H = document.documentElement.clientHeight || window.innerHeight;
    // iOS home screen apps (seen on Kyson's iPhone 17 Pro, r59 numbers): the page gets 812 of the screen's 874 points and iOS
    // paints the bottom 62 itself (in theme-color), over the home bar. The bottom paddings that clear the home bar are then
    // spare: E canvas points of them may sit below the page, and Home's tab bar drops to 12 (body.ios-gap)
    const gap = mobile && navigator.standalone === true && W < (window.screen.height || 0) && window.screen.height - H > 40;
    document.body.classList.toggle('ios-gap', gap); document.body.classList.toggle('standalone', mobile && navigator.standalone === true);
    geo = { mobile, W, H, top: Math.max(safeTop(), 8), E: gap ? 22 : 0 };
    setO3(device, o3Fit(''));
    root.querySelectorAll('.o3d[data-o3r]').forEach(fitO3);
  }
  // each 3D page's height in canvas points that its content needs: where it stops fitting + 16 to breathe (measured r61;
  // app-measure's fit checks hold it), else 754
  const O3_NEED = { edit: 836, save: 816, pro: 816, trial: 800, notif: 772, how3: 780 };
  let geo = { mobile: false };
  function o3Fit(route) {
    if (!geo.mobile) return { k: 1, y: 0, h: 844 };
    const { W, H, top, E } = geo, need = O3_NEED[route] || 754;
    const k = Math.min(W / 390, (H - top) / (need - 54 - E)), y = top - 54 * k;
    return { k, y, h: (H - y) / k + E };
  }
  function setO3(el, f) { el.style.setProperty('--o3k', f.k.toFixed(4)); el.style.setProperty('--o3y', f.y.toFixed(2) + 'px'); el.style.setProperty('--o3h', f.h.toFixed(2) + 'px'); }
  function fitO3(el) { setO3(el, o3Fit(el.dataset.o3r)); }
  // the real status bar's height (0 in a browser tab, 62 on an iPhone 17 Pro home screen app). iOS can report 0 while the
  // app is still opening, so applySize runs again once it has settled (below). Tests set window.__laterSafeTop
  function safeTop() {
    if (window.__laterSafeTop != null) return window.__laterSafeTop;
    const p = document.createElement('div'); p.style.cssText = 'position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none';
    document.body.appendChild(p); const v = p.getBoundingClientRect().height; p.remove(); return v || 0;
  }
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const was = document.body.classList.contains('mobile'); applySize(); if (was !== document.body.classList.contains('mobile')) render(); }, 120); });
  // the safe areas and the page height settle a moment after a home screen app opens (and may not fire resize)
  [300, 1000, 2500].forEach((ms) => setTimeout(applySize, ms));
  window.addEventListener('orientationchange', () => setTimeout(applySize, 200)); window.addEventListener('pageshow', applySize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(applySize, 120); });

  // a home screen app keeps the old version while it sits in the background: coming back to it, it looks for a newer one
  // on GitHub Pages and reloads onto the same page (Kyson, Dec 17: no closing the app after each update)
  const appTag = document.querySelector('script[src*="app.js?v="]'), myV = appTag ? appTag.getAttribute('src').split('v=')[1] : '';
  let lastCheck = 0; const JUMP_KEY = 'later-update-jump';
  async function checkUpdate() {
    const url = window.__laterUpdateUrl || (/\.github\.io$/.test(location.hostname) ? './?u=' + Date.now() : '');
    if (!url || !myV || Date.now() - lastCheck < 3000) return; lastCheck = Date.now();
    try {
      const v = ((await (await fetch(url, { cache: 'no-store' })).text()).match(/app\.js\?v=([\w.-]+)/) || [])[1];
      if (!v || v === myV) return;
      if (/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;   // not in the middle of typing: next time
      try { const j = JSON.parse(sessionStorage.getItem(JUMP_KEY) || 'null'); if (j && j.v === v && Date.now() - j.t < 600000) return; } catch (e) { /* */ }
      try { sessionStorage.setItem(JUMP_KEY, JSON.stringify({ v, t: Date.now() })); } catch (e) { /* */ }
      try { sessionStorage.setItem(UPDATE_KEY, JSON.stringify({ t: Date.now(), stage: S.stage, route: ui.route, stack: ui.stack, params: ui.params })); } catch (e) { /* */ }
      // safety: once (JUMP_KEY above: one jump per version, then 10 minutes of nothing)
      location.replace(location.pathname + '?v=' + encodeURIComponent(v));   // a new address, so the phone can't hand back the old page
    } catch (e) { /* offline: carry on with this one */ }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
  window.addEventListener('focus', checkUpdate); window.addEventListener('pageshow', (e) => { if (e.persisted) checkUpdate(); });
  window.__laterCheckUpdate = checkUpdate;
  checkUpdate();   // on every open too (Dec 30: opened on slow internet it showed the saved old version, and never looked again)
  // the offline copy (sw.js, Dec 23 break-it test: with no signal it showed Safari's "not connected" page). Only on GitHub Pages,
  // where the web version lives (and in tests that ask, __laterSW), so a laptop's local copy or the Claude artifact never keeps
  // old files. Once the page is open it tells sw.js its version and the files it loaded
  if ('serviceWorker' in navigator && window.isSecureContext && (/\.github\.io$/.test(location.hostname) || window.__laterSW)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
        const urls = performance.getEntriesByType('resource').map((x) => x.name).filter((u) => u.startsWith(location.origin + '/'));
        if (reg.active) reg.active.postMessage({ keep: myV, urls });
      }).catch(() => { /* no offline copy: it opens online as before */ });
    });
  }

  document.getElementById('gstatus').innerHTML = V.statusBar();
  document.addEventListener('touchstart', () => {}, { passive: true });
  applySize(); applyTheme();
  // fonts used only on later pages (Save's Barlow heading) load up front too, so they never flash in a stand-in (Dec 17)
  if (document.fonts && document.fonts.load) ['700 20px "Barlow Condensed"', '600 20px "InterV"', '800 20px "InterV"'].forEach((f) => document.fonts.load(f).catch(() => {}));
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  // every picture the onboarding shows is fetched and decoded while the launch screen is up, so none of them pops in (Kyson, Dec 17).
  // The Image objects stay referenced so the decoded pictures stay cached
  window.__laterPics = ['chip', 'cookie', 'donut', 'fries', 'gummy', 'soda'].map((k) => `img/snack-${k}.webp`).concat(['icon/icon-512.png', 'icon/icon-180.png']).map((src) => { const im = new Image(); im.src = src; return im; });
  const picsReady = Promise.all(window.__laterPics.map((im) => (im.decode ? im.decode() : Promise.resolve()).catch(() => {})));
  // the first page waits for the fonts, but never more than 2.5 s (Dec 23 break-it test: on a slow first visit the launch screen
  // lifted at 3.5 s onto a blank page until every font had come); a late font swaps in where it's used
  let firstShown; const shown = new Promise((ok) => { firstShown = ok; });
  if (V.o3dSplash) V.o3dSplash(layer, Promise.all([fontsReady, picsReady]), shown);   // the launch screen, on every open (r52): the wordmark lands, then the page shows
  Promise.race([fontsReady, new Promise((ok) => setTimeout(ok, 2500))]).then(() => { render(); firstShown(); tick(); setInterval(tick, 250); warmIcons(); if (ui.route === 'welcome') warmScreens(['how1', 'how2', 'how3']); else if (S.stage === 'app') warmTabs(); });
  // The first visit to a screen costs more than later ones (new text sizes, icons, layout). While Welcome is
  // up, lay the next screens out once, hidden, one per frame, so tapping through starts warm.
  function warmScreens(list) {
    let i = 0;
    const next = () => {
      if (i >= list.length || ui.route !== 'welcome') return;
      const el = build(list[i++], {}); el.classList.add('under'); el.inert = true; el.style.visibility = 'hidden';
      root.appendChild(el); el.getBoundingClientRect();
      requestAnimationFrame(() => { el.remove(); setTimeout(next, 120); });
    };
    setTimeout(next, 400);
  }
  // the first visit to Progress, Settings and Locked apps was the slow one (bug hunt r50: 400 ms at 6x): build each once,
  // hidden and outside #root, while the phone is idle, so styles, images and the screen code are warm. Nothing is kept.
  function warmTabs() {
    const list = ['progress', 'settings', 'apps'];
    const host = document.createElement('div'); host.className = 'warm-host'; host.setAttribute('aria-hidden', 'true'); host.inert = true;
    host.style.cssText = 'position:absolute;inset:0;visibility:hidden;pointer-events:none;z-index:-1;overflow:hidden';
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const next = () => idle(() => {
      if (!list.length || ui.sheet || ui.dragging) { host.remove(); return; }
      const route = list.shift(), keep = ui.draftApps;
      if (route === 'apps') ui.draftApps = [...S.apps];
      try { const el = build(route, route === 'apps' ? { ctx: 'set' } : {}); host.textContent = ''; host.appendChild(el); if (!host.isConnected) device.appendChild(host); el.getBoundingClientRect(); } catch (e) { /* only a warm-up */ }
      ui.draftApps = keep;
      requestAnimationFrame(() => { host.textContent = ''; setTimeout(next, 150); });
    }, { timeout: 2000 });
    setTimeout(next, 600);
  }
  // (the app icons used to be logo pictures, decoded early here; they are drawn tiles now, Dec 17)
  function warmIcons() {}
  window.__later = { get S() { return S; }, ui, render, go, ACT, busy: () => performance.now() < busyUntil }; // for tests (busy: taps are dropped right now)
})();
