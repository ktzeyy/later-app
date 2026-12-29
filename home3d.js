/* Later app: the 3D app (r55, Dec 17; 3RD CLAUDE). Home, the week coins, the lock flow (iOS shield > the wait > held
   off) and the tab bar, from the board's App 3D v2 (screens/3d/app3d.html) with Kyson's fixes. Overrides V.screens.home,
   locked, wait and closed (screens.js keeps its versions for reference). The data-act / data-live hooks are the app's own,
   so app.js runs them as before: lock-now, try-app, open-instead, edit-apps, sh-close, sh-anyway, sh-open, sh-done,
   hbig + hfill (Home's clock, moved each minute), num + wsub + openbtn (the wait). Styles: home3d.css (.k3d tokens, h3-).
   Shared with 2ND's more3d.js: V.coinWeek, V.weekHeld, V.statTile3d, V.coin3d, V.pips3d, V.weekPips, V.tabs3d, V.h3pass. */
(function (V) {
  'use strict';
  const L = window.L, SC = V.screens, esc = V.esc;
  const ic = (n, sw = 2) => V.svg(n, sw);
  const appI = (n, s, r, hide) => V.appArt(n, 'h3-app', `width:${s}px;height:${s}px;border-radius:${r}px`, hide ? 'aria-hidden="true"' : `role="img" aria-label="${esc(n)}"`);   // our own tile, no logo (Dec 17)
  const tcol = (c) => (!c || c === 'sub' || String(c).startsWith('var(') ? 'var(--gray)' : `var(--${c})`);
  const tile = (icon, c, cls = '') => `<span class="h3-tile ${cls}" style="--c:${tcol(c)}">${ic(icon, 2.2)}</span>`;
  const insTile = (S, cls = '') => `<span class="h3-tile ${cls}" style="--c:${V.insteadCol(S.instead)}">${ic(S.instead.icon, 2.2)}</span>`;
  const cnt = (n) => `<span class="h3-tn" data-count="${n}">${n}</span>`;
  let uidN = 0; const uid = (p) => `${p}${++uidN}`;

  // ---------------------------------------------------------------- the tab bar: screens.js's markup (mountTabs drives it), restyled in home3d.css
  const TABS = [['home', 'Home'], ['progress', 'Progress'], ['settings', 'Settings']];
  const tabIc = (k) => { const T = window.TAB_ICONS[k]; return `<i class="ic ti" aria-hidden="true"><svg class="ti-l" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${T.line}</svg><svg class="ti-f" viewBox="0 0 24 24" fill="currentColor">${T.fill}</svg></i>`; };
  V.tabs3d = (on) => `<div class="tabs" role="tablist" data-tabs data-noswipe style="--i:${Math.max(0, TABS.findIndex(([k]) => k === on))}"><i class="tb-frost" aria-hidden="true"></i><i class="tab-pill" aria-hidden="true"></i>${TABS
    .map(([k, t]) => `<div class="tab${k === on ? ' on' : ''}" role="tab" aria-selected="${k === on}" aria-label="${t}" data-act="tab" data-arg="${k}">${tabIc(k)}</div>`).join('')}</div>`;

  // ---------------------------------------------------------------- small glossy objects
  V.coin3d = (icon, kind = 'ink', cls = '') => `<span class="h3-coin ${kind === 'ink' ? '' : kind} ${cls}">${ic(icon, kind === 'cor' ? 2.6 : 3.2)}</span>`;
  // pips: [{ c: colour key, k: 'kept' | 'cor' | 'next' | 'fill' }]
  // more than 7 (Dec 23 break-it test: only the last 7 showed, so later in the week they didn't add up to the number): every one
  // still shows, as slimmer bars that share the row
  V.pips3d = (list) => `<span class="h3-pips${list.length > 7 ? ' many' : ''}${list.length > 14 ? ' lots' : ''}">${list.map((p) => `<i class="h3-pip${p.k === 'next' ? ' next' : p.k === 'fill' ? ' fill' : ''}" style="--c:${p.k === 'cor' ? 'var(--coral)' : tcol(p.c)}"></i>`).join('')}</span>`;
  V.statTile3d = (label, value, sub, obj = '') => `<div class="h3-wt h3-glass"><div class="h3-tl">${label}</div><div class="h3-tv">${value}</div><div class="h3-ts h3-lab">${sub}</div>${obj ? `<div class="h3-obj">${obj}</div>` : ''}</div>`;

  // ---------------------------------------------------------------- this calendar week (Sunday to Saturday, as the app's month card)
  const weekStart = (now) => { const t = L.dayStart(now); return L.addDays(t, -new Date(t).getDay()); };
  const openedKeys = (c) => new Set(c.events.filter((e) => e.kind === 'opened').map((e) => e.win));
  // this week's snack times so far (today's later ones too), oldest first: kept (its colour), opened anyway (coral), still to come (a ring).
  // All of them: the kept ones are the number's "kept", kept + coral its "of"
  V.weekPips = (S, c, fillKey = null) => {
    const now = c.now, today = L.dayStart(now), op = openedKeys(c);
    const since = c.stats.since ?? 0, wins = L.schedWindows(S, weekStart(now), L.addDays(today, 1)).filter((w) => w.day <= today && w.end > since);   // not before they started
    const pips = wins.map((w) => ({ c: w.slot.color, key: w.key, k: op.has(w.key) ? 'cor' : w.end <= now ? 'kept' : w.key === fillKey ? 'fill' : 'next' }));
    const ended = pips.filter((p) => p.k === 'kept' || p.k === 'cor');
    return { pips, kept: ended.filter((p) => p.k === 'kept').length, total: ended.length };
  };
  V.weekHeld = (S, c) => { const ws = weekStart(c.now); return c.stats.week.filter((w) => w.day >= ws).reduce((a, w) => a + w.stopped, 0); };
  // one coin a day: kept (navy check), opened anyway (coral open lock), today ringed, days ahead and before the start faint
  V.coinWeek = (S, c, anim = true) => {
    const now = c.now, today = L.dayStart(now), ws = weekStart(now), st = c.stats, first = L.dayStart(st.first || now);
    const byDay = new Map(st.week.map((w) => [w.day, w]));
    const since = st.since ?? 0, wins = L.schedWindows(S, ws, L.addDays(today, 1)).filter((w) => w.end > since), winsOf = (d) => wins.filter((w) => w.day === d);
    return `<div class="h3-coins">${Array.from({ length: 7 }, (_, i) => {
      const d = L.addDays(ws, i), w = byDay.get(d) || { stopped: 0, opened: 0 }, isT = d === today, dw = winsOf(d);
      const delay = anim ? ` style="animation-delay:${120 + i * 70}ms"` : '';
      let coin;
      if (d > today || d < first) coin = '<span class="fut"></span>';
      else if (w.missed) coin = V.coin3d('lock-open', 'cor', 'popin').replace('class="', `${delay} class="`);
      else if (isT) coin = (w.stopped || dw.some((x) => x.end <= now)) ? V.coin3d('check', 'ink', 'popin today').replace('class="', `${delay} class="`) : '<span class="fut today"></span>';
      else if (dw.length || w.stopped) coin = V.coin3d('check', 'ink', 'popin').replace('class="', `${delay} class="`);
      else coin = '<span class="fut"></span>';
      return `<div class="d">${coin}<div class="lt${isT ? ' on' : ''}">${L.WEEKDAYS[new Date(d).getDay()][0]}</div></div>`;
    }).join('')}</div>`;
  };

  // ---------------------------------------------------------------- the pass: tint by the time of day, a UI-built glossy object for it
  const tintOf = (slot) => { const c = slot && slot.color; return c === 'yellow' ? 'aft' : c === 'orange' ? 'eve' : c === 'blue' ? 'night' : 'none'; };
  V.h3tint = tintOf;
  const sky = (k) => {
    const s = uid('hs'), h = uid('hh'), c = uid('hc'), m = uid('hm');
    const shade = 'style="filter:drop-shadow(0 8px 10px rgba(80,40,20,.20))"';
    if (k === 'aft') return `<svg class="h3-sky" viewBox="0 0 132 96" aria-hidden="true"><defs>
        <radialGradient id="${s}" cx="0.34" cy="0.28" r="0.8"><stop offset="0" stop-color="#FFF9CF"/><stop offset="0.5" stop-color="#FFD43B"/><stop offset="1" stop-color="#F0A100"/></radialGradient>
        <linearGradient id="${c}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E4E8F4"/></linearGradient></defs>
      <g ${shade}><circle cx="86" cy="38" r="30" fill="url(#${s})"/></g><ellipse cx="76" cy="26" rx="13" ry="7.5" fill="#FFFFFF" opacity="0.6"/>
      <g style="filter:drop-shadow(0 6px 8px rgba(90,90,140,.20))"><path d="M36 84h42a13 13 0 0 0 1-26 17 17 0 0 0-32-5 13 13 0 0 0-11 31z" fill="url(#${c})"/></g>
      <ellipse cx="58" cy="60" rx="12" ry="4" fill="#FFFFFF" opacity="0.9"/></svg>`;
    if (k === 'eve') return `<svg class="h3-sky" viewBox="0 0 132 96" aria-hidden="true"><defs>
        <radialGradient id="${s}" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="#FFE7A8"/><stop offset="0.5" stop-color="#FF9F45"/><stop offset="1" stop-color="#EE5A34"/></radialGradient>
        <linearGradient id="${h}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFB07A"/><stop offset="1" stop-color="#EE5A34"/></linearGradient>
        <clipPath id="${c}"><rect x="0" y="0" width="132" height="66"/></clipPath></defs>
      <g clip-path="url(#${c})"><g ${shade}><circle cx="72" cy="64" r="34" fill="url(#${s})"/></g><ellipse cx="62" cy="46" rx="14" ry="7.5" fill="#FFFFFF" opacity="0.5"/></g>
      <g style="filter:drop-shadow(0 5px 6px rgba(200,80,40,.25))"><rect x="18" y="64" width="108" height="10" rx="5" fill="url(#${h})"/></g>
      <rect x="24" y="65" width="96" height="2.5" rx="1.25" fill="#FFFFFF" opacity="0.45"/></svg>`;
    if (k === 'night') return `<svg class="h3-sky" viewBox="0 0 132 96" aria-hidden="true"><defs>
        <radialGradient id="${s}" cx="0.32" cy="0.28" r="0.85"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#DCE6FF"/><stop offset="1" stop-color="#94AEF2"/></radialGradient>
        <mask id="${m}"><rect width="132" height="96" fill="#fff"/><circle cx="98" cy="30" r="25" fill="#000"/></mask></defs>
      <g style="filter:drop-shadow(0 8px 12px rgba(40,70,180,.28))"><circle cx="82" cy="44" r="31" fill="url(#${s})" mask="url(#${m})"/></g>
      <ellipse cx="66" cy="36" rx="7" ry="11" fill="#FFFFFF" opacity="0.55" transform="rotate(20 66 36)"/>
      ${[[34, 28, 6], [120, 72, 4.5]].map(([x, y, r]) => `<path d="M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}z" fill="#FFFFFF" style="filter:drop-shadow(0 0 4px rgba(150,180,255,.9))"/>`).join('')}</svg>`;
    return '';
  };
  // a pass: inner = the top part's markup, stub = the foot's; cls adds states (locked, ready)
  V.h3pass = (tint, inner, stub, cls = '', wcls = '', withSky = true, hold = '') => `<div class="h3-passw ${wcls} p-${tint}"${hold ? ` data-hold="${esc(hold)}"` : ''}><div class="h3-pass p-${tint} ${cls}">${withSky ? sky(tint) : ''}
      <div class="h3-in">${inner}</div><i class="h3-perf"></i><div class="h3-stub">${stub}</div></div></div>`;
  const slotOf = (lk) => { const w = lk.locked ? lk.win : lk.next; return w && (w.slot || { name: 'Extra Lock', icon: 'lock', color: 'gray' }); };
  const tt = (lead, n, r, right) => `<div class="h3-tt">${lead}<div style="min-width:0"><div class="n">${esc(n)}</div>${r ? `<div class="r">${r}</div>` : ''}</div>${right}</div>`;

  // ---------------------------------------------------------------- the panda (Dec 23, MAIN; off until Kyson picks it)
  // From 2ND's look at 13 apps (reference/mascot-use): a character gets its own spot, goes big only at the moment that matters,
  // shows the state with its mood and stays off data screens. So it has one job here: it waits with you.
  //  Home (V.PANDA.home): it stands on the snack-time pass and its pose is the state: free time idle, apps locked guard (it
  //    holds the lock), locked late at night sleepy, back from a hold-off (30 min) proud, nothing to lock wave.
  //    'side' = right of the title (the month short, the streak under the date) | 'band' = centred above the pass | '' = none.
  //  The wait (V.PANDA.wait): it waits where the padlock was, proud when the wait is over.
  //  "You held off" (V.PANDA.held): it cheers on top of the pass.
  // Never on the locked page (Kyson's padlock), Progress, Settings, sheets or the paywall, and never sad (no guilt).
  // Stills: img/mascot/rig/still/<pose>(-dark).webp, the rig at rest (3RD's stills-rig3.mjs, copied by tools/panda-sync.sh), so the
  // swap to the live rig (V.pandaMount, LaterPanda) never jumps.
  V.PANDA = { home: '', wait: false, held: false };
  { // local review only (a file:// page, never the Pages build): ?panda=band or ?panda=side turns on all three
    const q = location.protocol === 'file:' && new URLSearchParams(location.search).get('panda');
    if (q) V.PANDA = { home: q === 'side' ? 'side' : 'band', wait: true, held: true }; }
  const HELD_MS = 30 * 60000;
  V.pandaPose = (S, c, lk, tint) => {
    if (!S.apps.length || (!lk.locked && !lk.next)) return 'wave';
    const last = S.events.reduce((a, e) => (e.t <= c.now && (!a || e.t > a.t) ? e : a), null);
    if (last && last.kind === 'stopped' && c.now - last.t < HELD_MS) return 'proud';
    if (lk.locked) return tint === 'night' ? 'sleepy' : 'guard';
    return 'idle';
  };
  // one panda: a ground shadow + the pose's stills (light, dark); alt = a second pose shown by a class (the wait's proud)
  const still = (pose, alt) => `<img class="pnd-im l${alt ? ' alt' : ''}" src="img/mascot/rig/still/${pose}.webp" alt="" draggable="false"><img class="pnd-im d${alt ? ' alt' : ''}" src="img/mascot/rig/still/${pose}-dark.webp" alt="" draggable="false">`;
  V.panda = (pose, cls = '', alt = '') => `<div class="pnd ${cls}" data-pose="${pose}"${alt ? ` data-alt="${alt}"` : ''} aria-hidden="true"><i class="pnd-sh"></i>${still(pose)}${alt ? still(alt, 1) : ''}</div>`;

  // ================================================================ Home
  SC.home = (S, ui, c, mirror) => {
    const now = c.now, lk = c.lock, st = c.stats, apps = S.apps, hl = V.homeLive(lk, now);
    const d0 = L.dayStart(now), dayOf = (t) => { const dd = Math.round((L.dayStart(t) - d0) / L.DAY); return dd === 0 ? '' : dd === 1 ? 'tomorrow' : L.weekday(t).slice(0, 3); };
    const slot = slotOf(lk), tint = tintOf(slot);
    const pz = V.PANDA.home ? V.pandaPose(S, c, lk, tint) : null, side = pz && V.PANDA.home === 'side';   // null: the live Home, unchanged
    let line, cap;
    if (lk.locked) { line = `Apps unlock at ${L.fmtClock(lk.end)}`; cap = `<div class="h3-cap">${ic('lock', 2.4)}Locked</div>`; }
    else { line = lk.next ? `Apps lock ${dayOf(lk.next.start) ? dayOf(lk.next.start) + ' ' : ''}at ${L.fmtClock(lk.next.start)}` : 'All snack times are off'; cap = `<div class="h3-cap press" data-act="lock-now">Lock Now</div>`; }
    if (!apps.length) { line = 'No apps picked'; cap = `<div class="h3-cap press"${mirror ? '' : ' data-act="edit-apps"'}>Pick Apps</div>`; }
    const range = slot && slot.from != null ? L.fmtRange(slot.from, slot.to) : (lk.locked ? `Until ${L.fmtClock(lk.end)}` : '');
    const head = slot ? tt(tile(slot.icon, slot.color), slot.name, range, cap) : tt(tile('lock-open', 'gray'), 'No Snack Time', '', cap);
    const inner = `${head}<div class="h3-big${/h/.test(hl.big) ? ' long' : ''}" data-live="hbig" data-day="${hl.day}">${hl.big}</div><div class="h3-line">${line}</div>
      ${lk.locked || lk.next ? `<div class="h3-trk"><i data-live="hfill" style="width:${hl.fill}%"></i></div>` : ''}`;
    const stack = apps.slice(0, 4).map((a) => `<span data-act="try-app" data-arg="${esc(a)}">${appI(a, 30, 9)}</span>`).join('');
    const stub = `${apps.length ? `<span class="h3-stack">${stack}</span><span class="napps">${apps.length} app${apps.length === 1 ? '' : 's'}</span>` : '<span class="h3-lab">No apps yet</span>'}
      <span class="ins press" data-act="open-instead" aria-label="Do Instead${S.instead.name ? `: ${esc(S.instead.name)}` : ''}">${insTile(S, 's26')}<span>${esc(S.instead.name)}</span></span>`;
    const sk = st.all.streak, td = st.week[st.week.length - 1], wp = V.weekPips(S, c);
    const first = mirror || !ui.homeGrown; if (!mirror) ui.homeGrown = true;   // coins pop and numbers count up on the first open only
    const held = V.weekHeld(S, c);
    return `<div class="scr hm h3 k3d${pz ? ` pz-${V.PANDA.home}` : ''}"${first && !mirror ? ' data-countup' : ''}>
      <div class="page scroll${first ? '' : ' nogrow'}" data-keep="home"${mirror ? '' : ' data-nav'} style="position:absolute;inset:0"><div style="position:relative;padding-top:var(--top);padding-bottom:calc(var(--home) + 120px)">
        <div class="hm-head"><h1 class="h3-h1">Today<span class="m">${side ? L.fmtDate(now).replace(/^([A-Za-z]{3})[a-z]+/, '$1') : L.fmtDate(now)}</span></h1>
          <div class="h3-side"><div class="hm-streak h3-glass${sk ? '' : ' zero'}" data-streak="${sk}">${sk ? V.flame(18) : ic('flame', 2)}<span>${cnt(sk)} ${sk === 1 ? 'day' : 'days'}</span></div><div class="hm-menu h3-glass press"${mirror ? '' : ' data-act="menu"'} aria-label="Menu">${MENU_IC}</div></div>${side ? V.panda(pz, 'hm-pnd') : ''}</div>
        ${pz && !side ? `<div class="pnd-band">${V.panda(pz, 'hm-pnd')}</div>` : ''}${V.h3pass(tint, inner, stub, lk.locked ? 'locked' : '', 'chunk', true, !mirror && slot && slot.id && slot.from != null ? slot.id : '')}
        <div class="h3-tiles">${V.statTile3d('Blocked Today', cnt(td.stopped), td.opened ? `${td.opened} opened` : 'None opened', td.opened ? V.coin3d('lock-open', 'cor') : td.stopped ? V.coin3d('check', 'ink') : '')}
          ${V.statTile3d('Locks Completed', wp.total ? `${cnt(wp.kept)}<small>of ${wp.total}</small>` : cnt(0), wp.pips.length ? V.pips3d(wp.pips) : 'This week')}</div>
        <div class="h3-week h3-glass"><div class="h3-wh"><div class="h">This Week</div><div class="tot">${cnt(held)}<small>blocked</small></div></div>${V.coinWeek(S, c, first)}</div>
      </div></div>
      ${mirror ? '' : `<div class="navbar"><div>${L.fmtDate(now)}</div></div>`}
      <div class="status abs"></div>${V.tabs3d('home')}${mirror ? '' : V.menu3d(S, c)}</div>`;
  };

  // ---------------------------------------------------------------- Home's frosted menu (Dec 29; glass.js moves it, glass.css): each row opens what its Settings row does
  const MENU_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14"/><path d="M5 16h14"/></svg>';
  // the foot card: [label, time left, the time, button's words, what it does]; the time left moves each minute (app.js homeLive)
  V.menuNext = (S, lk, now) => {
    const left = (t) => `in ${L.fmtLeft(t - now)}`;
    if (!S.apps.length) return ['Next Lock', '', 'No Apps', 'Pick Apps', 'edit-apps'];
    if (lk.locked) return ['Unlocks', left(lk.end), L.fmtClock(lk.end), '', ''];
    return lk.next ? ['Next Lock', left(lk.next.start), L.fmtClock(lk.next.start), 'Lock Now', 'lock-now'] : ['Next Lock', '', 'None', 'Lock Now', 'lock-now'];
  };
  V.menu3d = (S, c) => {
    const sk = c.stats.all.streak, times = S.times.filter((t) => t.picked && t.on).length, nx = V.menuNext(S, c.lock, c.now);
    const rows = [['house', 'var(--navy)', 'Today', '', 'menu-close'], ['clock', 'var(--orange)', 'Snack Times', times, 'tab', 'settings'], ['lock', 'var(--blue)', 'Food Apps', S.apps.length, 'edit-apps'],
      [S.instead.icon, V.insteadCol(S.instead), 'Do Instead', esc(S.instead.name), 'open-instead'], ['hourglass', 'var(--indigo)', 'Wait Time', V.waitShort(S.waitSec), 'sheet', 'wait'], ['bell', 'var(--purple)', 'Reminder', S.headsUp ? `${S.headsUp} min` : 'Off', 'sheet', 'heads']];
    return `<div class="mn" role="dialog" aria-modal="true" aria-label="Menu" hidden><div class="mn-dim"></div><div class="mn-w"><div class="mn-g"></div><div class="mn-in">
      <div class="mn-t it${sk ? '' : ' zero'}" style="--n:0">${sk ? V.flame(34) : ic('flame', 2)}<div><b>${sk} ${sk === 1 ? 'Day' : 'Days'}</b><span>Streak</span></div></div>
      <div class="mn-rs"><i class="mn-hl" aria-hidden="true"></i>${rows.map(([i, col, t, v, act, arg], n) => `<div class="mn-r it" style="--n:${2 + n}" data-act="menu-go" data-arg="${act}"${arg ? ` data-to="${arg}"` : ''}><span class="h3-tile" style="--c:${col}">${ic(i, 2.2)}</span><span>${t}</span>${v !== '' ? `<b>${v}</b>` : ''}</div>`).join('')}</div>
      <div class="mn-n it" style="--n:7"><div class="mn-a"><span>${nx[0]}</span><span data-live="mnleft">${nx[1]}</span></div><div class="mn-b">${nx[2]}</div>${nx[3] ? `<div class="mn-btn press" data-act="menu-go" data-arg="${nx[4]}">${nx[3]}</div>` : ''}</div>
    </div></div></div>`;
  };

  // ================================================================ the lock flow
  const curTint = (c) => tintOf(c.lock.locked ? (c.lock.win && c.lock.win.slot) : null);
  const insRow = (S) => `<div class="h3-ins h3-glass">${insTile(S)}<div><div class="h3-lab">Do Instead</div><div class="t">${esc(S.instead.name)}</div></div></div>`;
  const insLower = (S) => (V.INSTEAD.some((x) => x.name === S.instead.name) ? S.instead.name.toLowerCase() : S.instead.name);

  // ---------------------------------------------------------------- the shield pages: the locked page + the wait (Dec 22 late redesign)
  // Kyson: the app's made-up logo in the middle "is what's making it look so bad" (we can't use real logos), so the app is only
  // named in words and the hero is ours: the paywall's w2 wall (his favourite) with a glossy pink tile and the lock on it. The wait
  // is the same page with an hourglass; when it's over the tile goes green and the lock opens.
  // V.SHIELD: wall = the wall + the tile | pad = a 3D padlock, no wall (Kyson's pick, live) | wallpad = the padlock on the wall.
  // Pictures: python tools/lock-tiles.py -> img/tiles/hero-*.webp
  V.SHIELD = 'pad';   // Dec 22: Kyson picked B, the padlock, shiny like the paywall's POPULAR band
  const shImg = (f, cls) => `<img class="${cls}" src="img/tiles/hero-${f}.webp" alt="" draggable="false">`;
  // glyphs: [[icon, 'n' (counting) | 'y' (ready) | '', badge?]]
  const shHero = (glyphs) => {
    const pad = V.SHIELD !== 'wall';
    const pics = pad ? shImg('pad-pink-light', 'l n') + shImg('pad-green-light', 'l y') + shImg('pad-indigo-dark', 'd n') + shImg('pad-green-dark', 'd y')
      : shImg('tile-pink-light', 'l n') + shImg('tile-green-light', 'l y') + shImg('tile-dark', 'd n y');
    const g = glyphs.map(([name, st, badge]) => `<span class="sh-g ${st || 'n y'}${badge ? ' b' : ''}" data-g="${name}">${ic(name, badge ? 2.6 : 2.2)}</span>`).join('');
    return `<div class="sh-hero" aria-hidden="true">${V.SHIELD === 'pad' ? '<i class="sh-glow"></i>' : '<i class="sh-art"></i>'}<div class="sh-obj${pad ? ' pad' : ''}">${pics}${g}</div></div>`;
  };
  const shFoot = (btns) => `<div class="foot solid shield">${btns}</div>`;

  // the iOS shield (it can't open Later): "McDonald's is locked", until when, what to do instead
  SC.locked = (S, ui, c) => {
    const app = ui.params.app;
    return `<div class="scr lf h3 k3d sh2 sh-${V.SHIELD}"><div class="status abs"></div><div class="sh-mid" data-m="lock-head">
        ${shHero(V.SHIELD === 'wall' ? [['lock']] : [])}
        <div class="h3-mt">${esc(app)} Is Locked</div><div class="h3-ms" data-m="lock-sub">${c.lock.locked ? 'Until ' + L.fmtClock(c.lock.end) : 'Locked'}</div>
        ${insRow(S)}</div>
      ${shFoot('<div class="btn" data-act="sh-close">Close</div><div class="btn text" data-act="sh-anyway">Open Anyway</div>')}</div>`;
  };

  // the wait (Kyson: no ring, no dial): the same page, an hourglass, big digits, a track that drains, when it opens; green when it's over
  SC.wait = (S, ui, c) => {
    const app = ui.params.app, sec = S.waitSec;
    const left = ui.waitEnd ? Math.max(0, Math.ceil((ui.waitEnd - Date.now()) / 1000)) : sec;
    const opensAt = L.fmtClock(Math.round((ui.waitEnd || Date.now() + sec * 1000) / 60000) * 60000);
    const frac = left ? left / sec : 1;
    const pad = V.SHIELD !== 'wall';
    return `<div class="scr lf h3 k3d sh2 sh-${V.SHIELD} sh-wait${V.PANDA.wait ? ' pz-wait' : ''}${left ? '' : ' ready'}"><div class="status abs"></div><div class="sh-mid" data-m="lf-card">
        ${V.PANDA.wait ? `<div class="sh-hero pnd-hero"><i class="sh-glow"></i>${V.panda('waiting', 'wt-pnd', 'proud')}</div>`
          : shHero(pad ? [['hourglass', 'n', 1], ['check', 'y', 1]] : [['hourglass', 'n'], ['lock-open', 'y']])}
        <div class="sh-wt"><span class="n">${esc(app)} opens in</span><span class="y">${esc(app)}</span></div>
        <div class="h3-wnum" data-live="num">${left ? V.mm(left) : 'Ready'}</div>
        <div class="h3-drain"><i data-live="drain" style="transform:scaleX(${frac.toFixed(4)})"></i></div>
        <div class="h3-ms" data-live="wsub">${left ? 'Opens at ' + opensAt : `You waited ${V.waitShort(sec)}`}</div>
        ${insRow(S)}</div>
      ${shFoot(`<div class="btn${left ? ' off' : ''}" data-act="sh-open" data-live="openbtn">Open ${esc(app)}</div><div class="btn text" data-act="sh-close">Close</div>`)}</div>`;
  };
  // app.js updateWait calls this each second: the track drains (transform only); at 0 the page goes green, the lock opens, Ready
  V.h3dWait = (root, leftMs, totalMs) => {
    const d = root.querySelector('[data-live="drain"]'); if (!d) return;
    const s = Math.ceil(leftMs / 1000), f = s ? Math.max(0, Math.min(1, leftMs / totalMs)) : 1;
    d.style.transform = `scaleX(${f.toFixed(4)})`;
    const page = d.closest('.sh2'); if (page) { page.classList.toggle('ready', !s); const pz = page.querySelector('.pnd'); if (pz && pz.rig) pz.rig.setState(s ? 'waiting' : 'proud'); }
    if (!s) { const num = root.querySelector('[data-live="num"]'), sub = root.querySelector('[data-live="wsub"]');
      if (num) num.textContent = 'Ready'; if (sub) sub.textContent = `You waited ${V.waitShort(Math.round(totalMs / 1000))}`; }
  };

  // held off (app: "closed"): calm, the snack time's pass; the streak counts up and tonight's pip fills in (no confetti)
  SC.closed = (S, ui, c) => {
    const app = ui.params.app, lk = c.lock, slot = lk.locked ? lk.win && lk.win.slot : null, tint = tintOf(slot);
    const until = lk.locked ? `${esc(app)} stays locked until ${L.fmtClock(lk.end)}` : `${esc(app)} stays closed`;
    const wp = V.weekPips(S, c, lk.locked && lk.win ? lk.win.key : null), sk = c.stats.all.streak;
    const inner = `${slot ? tt(tile(slot.icon, slot.color), slot.name, slot.from != null ? L.fmtRange(slot.from, slot.to) : '', `<div class="h3-cap">${ic('lock', 2.4)}Locked</div>`)
      : tt(appI(app, 34, 9, true), app, '', `<div class="h3-cap">${ic('check', 2.6)}Skipped</div>`)}
      <div class="h3-hot">You Skipped It</div><div class="h3-hot-s">${until}</div>`;
    const stub = `<span style="display:flex;align-items:center;gap:6px">${V.flame(20)}<span data-h3count="${sk}">${sk}</span> ${sk === 1 ? 'day' : 'days'}</span>
      <span class="ins">${wp.pips.length ? V.pips3d(wp.pips) : ''}</span>`;
    return `<div class="scr lf one h3 k3d${V.PANDA.held ? ' pz-held' : ''}"><div class="status abs"></div><div class="h3-mid" data-m="lf-card">
        ${V.PANDA.held ? `<div class="pnd-on">${V.panda('cheer', 'ho-pnd')}</div>` : ''}${V.h3pass(tint, inner, stub, '', 'h3-rise', false)}
        ${insRow(S)}</div>
      <div class="foot solid shield"><div class="btn" data-act="sh-done">Done</div></div></div>`;
  };

  // ---------------------------------------------------------------- after a screen is drawn (app.js mount)
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the live panda (3RD's rig, img/mascot/rig/panda.js, loaded on first use): it takes over from the stills once its parts are
  // decoded, so the swap never shows a blank; a tap pokes it. Reduced motion keeps the stills. The rig stops by itself when its
  // screen leaves the page and pauses off screen.
  const RIG = 'img/mascot/rig/';
  let rigP = null;
  const loadRig = () => rigP || (rigP = new Promise((res, rej) => {
    if (window.LaterPanda) return res(window.LaterPanda);
    const sc = document.createElement('script'); sc.src = RIG + 'panda.js';
    sc.onload = () => (window.LaterPanda ? res(window.LaterPanda) : rej(new Error('no LaterPanda'))); sc.onerror = () => { rigP = null; rej(new Error('no rig')); };
    document.head.appendChild(sc);
  }).then((LP) => LP.preload(RIG).then(() => LP)));
  V.pandaMount = (root) => {
    const els = [...root.querySelectorAll('.pnd')].filter((el) => !el.rig && !el.closest('.mirror, .leaving'));
    if (!els.length || reduced()) return;
    loadRig().then((LP) => els.forEach((el) => {
      if (!el.isConnected || el.rig) return;
      const host = document.createElement('div'); host.className = 'pnd-live'; el.appendChild(host);
      const ready = el.closest('.sh2.ready');
      el.rig = LP.mount(host, { state: ready && el.dataset.alt ? el.dataset.alt : el.dataset.pose, dark: !!el.closest('.dark'), base: RIG,
        seed: window.__pandaSeed, sync: !!window.__pandaSeed });   // tests: a seed makes the blinks repeatable and the breathing follow the fake clock
      el.rig.ready.then(() => { if (el.isConnected) el.classList.add('live'); });   // the stills stay until its first frame shows
      host.addEventListener('pointerdown', () => el.rig.poke());
    })).catch(() => {});   // no rig (the Pages build ships without it): the stills stay
  };
  V.h3dMount = (root) => {
    V.pandaMount(root);
    // Home's big time: one with hours ("1h 56m", "17h 36m") steps down a size, and the sky object with it (home3d.css), so they never meet; app.js homeLive rewrites it each minute
    root.querySelectorAll('.h3-big[data-live="hbig"]').forEach((big) => { const fit = () => big.classList.toggle('long', /h/.test(big.textContent)); fit(); new MutationObserver(fit).observe(big, { childList: true, characterData: true, subtree: true }); });
    const els = [...root.querySelectorAll('[data-h3count]')].filter((el) => !el.closest('.mirror, .leaving'));
    if (!els.length || reduced()) return;
    els.forEach((el) => { el.textContent = '0'; });
    let t0 = null; const step = (t) => {   // starts 300 ms after the first frame drawn, not after the build
      if (t0 === null) t0 = t + 300;
      const k = Math.min(1, Math.max(0, (t - t0) / 700)), e = 1 - Math.pow(1 - k, 3);
      els.forEach((el) => { const x = String(Math.round(+el.dataset.h3count * e)); if (el.textContent !== x) el.textContent = x; });
      if (k < 1 && els[0].isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
})(window.V = window.V || {});
