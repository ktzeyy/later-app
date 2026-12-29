/* Later app: every screen as a function that returns HTML. Markup and sizes follow the designed
   screens in screens/index.html. In the Expo app each of these becomes a React Native screen. */
(function (V) {
  'use strict';
  const L = window.L;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (n, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${window.ICONS[n] || ''}</svg>`;
  const ic = (n, size = 20, style = '', sw) => `<i class="ic" style="width:${size}px;height:${size}px;${style}">${svg(n, sw)}</i>`;
  V.esc = esc; V.svg = svg; V.ic = ic;

  // ---------------------------------------------------------------- data
  // the food apps Later can lock (their tiles: V.APP_ART below; no logo files, Dec 17)
  V.APPS = { 'DoorDash': 'doordash', 'Uber Eats': 'uber-eats', "McDonald's": 'mcdonalds', 'Gopuff': 'gopuff', 'Grubhub': 'grubhub', 'Instacart': 'instacart', "Domino's": 'dominos', 'Pizza Hut': 'pizza-hut', 'Taco Bell': 'taco-bell', 'Burger King': 'burger-king', "Wendy's": 'wendys', 'Chick-fil-A': 'chick-fil-a', 'Starbucks': 'starbucks' };
  // the food apps' tiles (Dec 17): our own art, never a company's logo (trademark; Kyson: "take them away"). A glyph for what
  // the app sells, in OUR colours (never the company's). The real iPhone app shows the person's own app icons through
  // Apple's app picker, so no logo file is ever part of the app. Light: colour tile + white glyph; dark: black tile + colour glyph
  // every food app gets a food tile (Kyson, Dec 17: no company logos, "just put them as different foods")
  V.APP_ART = { 'DoorDash': ['ice-cream-cone', 'indigo'], 'Uber Eats': ['salad', 'orange'], "McDonald's": ['hamburger', 'blue'], 'Gopuff': ['popcorn', 'pink'],
    'Grubhub': ['soup', 'teal'], 'Instacart': ['carrot', 'purple'], "Domino's": ['pizza', 'orange'], 'Pizza Hut': ['pizza', 'indigo'],
    'Taco Bell': ['sandwich', 'pink'], 'Burger King': ['hamburger', 'teal'], "Wendy's": ['cup-soda', 'blue'], 'Chick-fil-A': ['drumstick', 'gold'], 'Starbucks': ['coffee', 'orange'] };
  V.art = (g, c, cls, style = '', attrs = '', inner = '') => `<span class="${cls} art" style="${style};--c:var(--${c})" ${attrs}>${svg(g, 2.2)}${inner}</span>`;
  V.appArt = (n, cls, style = '', attrs = '', inner = '') => { const [g, c] = V.APP_ART[n] || ['cookie', 'orange']; return V.art(g, c, cls, style, attrs, inner); };
  V.PRESETS = [
    { id: 'afternoon', name: 'Afternoon', icon: 'sun', color: 'yellow', from: 900, to: 1020 },
    { id: 'evening', name: 'Evening', icon: 'sunset', color: 'orange', from: 1080, to: 1260 },
    { id: 'late', name: 'Late Night', icon: 'moon', color: 'blue', from: 1320, to: 120 },
  ];
  V.INSTEAD = [{ name: 'Go outside', icon: 'trees', color: 'green' }, { name: 'Work out', icon: 'dumbbell', color: 'gray' }, { name: 'Drink water', icon: 'droplet', color: 'cyan' }, { name: 'Go to bed', icon: 'bed', color: 'indigo' }]; // Kyson's order, Dec 12
  // the colour of an Instead (each option has its own, matching its picture; a typed-own one is grey)
  V.insteadCol = (x) => { const hit = x && !x.own && V.INSTEAD.find((i) => i.name === x.name); return hit ? `var(--${hit.color})` : 'var(--gray)'; };
  // Progress cards: which sizes each one has (the first is its default)
  V.CARDS = {
    opens: { name: 'Blocked', sizes: ['half', 'full'] },
    held: { name: 'Locks Completed', sizes: ['half', 'full'] },
    week: { name: 'Last 7 Days', sizes: ['full', 'half'] },
    byapp: { name: 'Top Apps', sizes: ['full', 'half'] },
    bytime: { name: 'Top Times', sizes: ['full', 'half'] },
    alltime: { name: 'All Time', sizes: ['full'] },
    month: { name: 'This Month', sizes: ['full'] },
    perweek: { name: 'By Week', sizes: ['full', 'half'] },
    weekday: { name: 'Top Days', sizes: ['full', 'half'] },
  };
  V.DEFAULT_CARDS = ['opens', 'held', 'week', 'byapp', 'bytime', 'alltime', 'month', 'perweek', 'weekday'].map((id) => ({ id, size: V.CARDS[id].sizes[0], shown: true }));   // r55: Days you tried shown too (Kyson likes it)
  V.cardName = (id) => (id === 'month' ? L.MONTHS[new Date().getMonth()] : V.CARDS[id].name);
  V.col = (k) => `var(--${k || 'sub'})`;
  V.PRICES = { yearly: '$29.99', yearlyMo: '$2.50', monthly: '$9.99', deal: '$14.99', dealMo: '$1.25' };

  // ---------------------------------------------------------------- parts
  const tile = (name, size, r) => V.appArt(name, 'app', `width:${size}px;height:${size}px;border-radius:${r ?? Math.round(size * 0.24)}px`, `role="img" aria-label="${esc(name)}"`);
  V.tile = tile;
  V.clock = (t) => { const d = new Date(t); return (d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const ICONS_BAR = `<svg width="18" height="12" viewBox="0 0 18 12" style="fill:var(--text)"><rect x="0" y="7.33" width="3" height="4.67" rx="1"/><rect x="4.67" y="5" width="3" height="7" rx="1"/><rect x="9.33" y="2.67" width="3" height="9.33" rx="1"/><rect x="14" y="0" width="3" height="12" rx="1"/></svg>
    <svg width="17" height="12" viewBox="0 0 17.14 12.11" style="fill:var(--text)"><path fill-rule="evenodd" d="M8.57 2.47c2.49 0 4.88.92 6.68 2.57.14.13.35.13.49-.01l1.3-1.26a.35.35 0 0 0 0-.5C12.3-1.1 4.84-1.1.11 3.28a.35.35 0 0 0 0 .5l1.3 1.260c.13.13.35.13.49.01A9.9 9.9 0 0 1 8.57 2.47Zm0 4.22c1.36 0 2.67.51 3.67 1.430.14.13.35.13.48-.01l1.3-1.32a.36.36 0 0 0-.01-.52 7.88 7.88 0 0 0-10.890 0 .36.36 0 0 0 0 .52l1.29 1.32c.13.14.35.14.48.01a5.44 5.44 0 0 1 3.68-1.43Zm2.5 2.72a.35.35 0 0 1-.1.28L8.79 12a.32.32 0 0 1-.48 0L6.12 9.69a.35.35 0 0 1 .01-.55 3.68 3.68 0 0 1 4.83 0c.07.07.11.17.12.27Z"/></svg>
    <svg width="27" height="13" viewBox="0 0 27.33 13"><rect x="0.5" y="0.5" width="24" height="12" rx="3.8" fill="none" style="stroke:var(--text)" opacity="0.35"/><path d="M26 4.78v3.44a1.86 1.86 0 0 0 0-3.44Z" style="fill:var(--text)" opacity="0.4"/><rect x="2" y="2" width="21" height="9" rx="2.5" style="fill:var(--text)"/></svg>`;
  // The real status bar is drawn once by the device (or by iOS); screens only leave room for it.
  // "keep" draws one inside a mock phone.
  V.statusBar = () => `<span class="time" data-clock>${V.clock(Date.now())}</span><span></span><span class="icons">${ICONS_BAR}</span>`;
  const status = (cls = '', style = '') => `<div class="status ${cls}" style="${style}">${cls.includes('keep') ? V.statusBar() : ''}</div>`;
  V.flame = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="flex:none"><path fill="#F07A3A" d="M12 2.2c.5 3.1 2.6 4.6 4.4 6.6 1.6 1.8 2.6 3.8 2.6 6 0 4-3.1 7-7 7s-7-3-7-7c0-2.4 1.1-4.4 2.7-5.8.2 1.6 1 2.8 2.2 3.4-.4-3.9.5-7.3 2.1-10.2z"/><path fill="#FFC857" d="M12 12.4c1 1.5 3 2.6 3 5 0 1.8-1.3 3.1-3 3.1s-3-1.3-3-3.1c0-2 1.6-3.1 3-5z"/></svg>`;
  V.ring = (size, sw, frac, col, track = 'var(--track)') => {
    const r = (size - sw) / 2, c = 2 * Math.PI * r, h = size / 2;
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${h}" cy="${h}" r="${r}" fill="none" style="stroke:${track}" stroke-width="${sw}"/>` +
      `<circle data-arc="${c}" cx="${h}" cy="${h}" r="${r}" fill="none" style="stroke:${col};opacity:${frac > 0.001 ? 1 : 0}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c * frac} ${c}" transform="rotate(-90 ${h} ${h})"/></svg>`;
  };
  // the tab bar (Dec 13, Kyson: icons only, like Instagram's floating bar / iOS 26): a glass pill with 3 icons, no labels
  // (aria-labels instead). The picked tab sits in a grey capsule (.tab-pill, moved by transform only) with its icon filled;
  // the rest are line icons. Hold and slide across the bar: the capsule follows the finger (app.js mountTabs)
  const TABS = [['home', 'Home'], ['progress', 'Progress'], ['settings', 'Settings']];
  const tabIc = (k) => { const T = window.TAB_ICONS[k]; return `<i class="ic ti" aria-hidden="true"><svg class="ti-l" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${T.line}</svg><svg class="ti-f" viewBox="0 0 24 24" fill="currentColor">${T.fill}</svg></i>`; };
  const tabs = (on) => `<div class="tabs" role="tablist" data-tabs data-noswipe style="--i:${Math.max(0, TABS.findIndex(([k]) => k === on))}"><i class="tab-pill" aria-hidden="true"></i>${TABS
    .map(([k, t]) => `<div class="tab${k === on ? ' on' : ''}" role="tab" aria-selected="${k === on}" aria-label="${t}" data-act="tab" data-arg="${k}">${tabIc(k)}</div>`).join('')}</div>`;
  const onbTop = (ui, pct, right = '') => `<div class="onb-top"><div class="back" data-act="back" aria-label="Back">${ic('arrow-left', 22)}</div>${pct != null
    ? `<div class="bar"><i style="transform:translateX(${(ui.lastPct ?? 0) - 100}%)" data-pct="${pct}"></i></div>` : '<div style="flex:1"></div>'}${right}</div>`;
  const btn = (label, act, arg = '', cls = '') => `<div class="btn ${cls}" data-act="${act}"${arg !== '' ? ` data-arg="${esc(arg)}"` : ''}>${label}</div>`;
  const foot = (inner, cls = '') => `<div class="foot ${cls}">${inner}</div>`;
  // the Instead row: Home's row (30px tile, 8px corners), without the chevron (Dec 12)
  const insteadCard = (S) => { const c = V.insteadCol(S.instead); return `<div class="chunk ins-row"><div class="hm-idot" style="--c:${c};background:color-mix(in srgb, ${c} 16%, var(--surface));color:${c}">${ic(S.instead.icon, 18)}</div><div style="flex:1;min-width:0"><div class="label">Do instead</div><div class="ins-rn">${esc(S.instead.name)}</div></div></div>`; };
  // the line under the time editor. Times may overlap (Kyson, Dec 12: "they should be able to set whatever time they
  // want"; the problem was only the day bar stacking, see dayBar). Only a start that equals the end can't be saved.
  V.timeNote = (d) => (d.from === d.to ? 'Pick two different times.'
    : d.to < d.from ? `Ends the next ${d.to < 720 ? 'morning' : 'day'} at ${L.fmtTime(d.to, true)}.` : `Lasts ${L.fmtDur(d.to - d.from)}.`);
  V.timeBad = (d) => d.from === d.to;
  V.appsLabel = (n, ctx) => `${ctx === 'onb' ? 'Continue' : 'Save'} · ${n} app${n === 1 ? '' : 's'}`;
  V.planLine = (S) => {
    const p = S.plan; if (!p) return 'No plan';
    const kind = p.kind === 'monthly' ? 'Monthly' : 'Yearly';
    const paid = p.trial ? L.addDays(p.start, 3) : p.start, now = Date.now();
    if (p.trial && now < paid) return `${kind} · trial ends ${L.fmtDate(paid)}`;
    // billing starts when the trial ends (or at the start); it renews a period later, then each period after that
    const d = new Date(paid), step = () => { if (p.kind === 'monthly') d.setMonth(d.getMonth() + 1); else d.setFullYear(d.getFullYear() + 1); };
    step(); while (d.getTime() <= now) step();
    return `${kind} · renews ${L.fmtDateYS(d.getTime())}`;   // short month: the Later Pro row stays one line on small phones (Dec 15)
  };

  const SC = V.screens = {};

  // ================================================================ onboarding
  // The onboarding and paywall pages are the 3D ones (onb3d.js, r52). Kept here: the helpers they and the app share, and
  // the app's own Edit, Apps and Instead (onb3d.js shows its 3D versions of those three until setup is done).

  // drag the time past 6 PM and the apps lock one by one (app.js: mountTime)
  V.HOW2 = { from: 1020, to: 1140, start: 1040, lock: 1080 };
  // past 6 PM the apps lock one by one as the time moves on, 10 minutes apart (Kyson, Dec 11: "they slowly get locked the more you scroll")
  V.how2At = (i) => V.HOW2.lock + i * 10;
  // where the slider's parts sit for a place p (0..1). Like an iOS slider the knob stays inside the track's ends
  // (its centre runs from 14px in to 14px from the end; Kyson, Dec 11: it stuck out past 7 PM); the fill ends under
  // the knob's centre. One helper for the first draw, the drag and the measure.
  V.how2Pos = (p) => {
    const H = V.HOW2, lk = (H.lock - H.from) / (H.to - H.from);
    return { rail: `translateX(${p * 100}%)`, fill: `translateX(calc(14px + ${p} * (100% - 28px) - 100%))`, lock: `calc(14px + ${lk} * (100% - 28px))` };
  };

  // an iOS notification: icon centred up/down, bold title with "now" on its baseline, body under it
  V.notif = (title, body) => `<div class="bi">${ic('cookie', 22)}</div><div class="nt"><div class="nt-top"><div class="nt-t">${esc(title)}</div><div class="nt-now">now</div></div><div class="nt-b">${esc(body)}</div></div>`;
  const mm = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  V.mm = mm;
  // the wait in words: "5 minutes", "5-minute", "5 min" (or seconds when it isn't whole minutes)
  const unit = (sec) => (sec >= 60 && sec % 60 === 0 ? [sec / 60, 'minute', 'min'] : [sec, 'second', 'sec']);
  V.cap = (s) => String(s).replace(/(^|\s)\S/g, (m) => m.toUpperCase());   // Every Word Of A Heading (Kyson, Dec 30)
  V.waitLong = (sec) => { const [n, u] = unit(sec); return `${n} ${u}${n === 1 ? '' : 's'}`; };
  V.waitAdj = (sec) => { const [n, u] = unit(sec); return `${n}-${u}`; };
  V.waitShort = (sec) => { const [n, , u] = unit(sec); return `${n} ${u}`; };

  // ================================================================ paywall
  // the real Apple logo and Google "G" (official marks, like the app icons; not drawn), on Save your progress
  V.APPLE_LOGO = '<svg class="sv-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
  V.GOOGLE_G = '<svg class="sv-logo" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/><path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/></svg>';

  // The App Store's purchase sheet (a mock, Dec 12: Cal AI's order). Start free trial, Continue and Claim deal open it; app.js
  // openPay puts it in #layer. Our app mark (as on the notifications), the plan, what is paid and when, Subscribe in blue.
  V.paySheet = (kind, trial) => {
    const P = V.PRICES, now = Date.now(), bill = L.fmtDateY(L.addDays(now, 3));
    const price = kind === 'monthly' ? `${P.monthly} per month` : `${kind === 'deal' ? P.deal : P.yearly} per year`;
    const rows = (trial ? [['3-day free trial', 'Starting today'], [price, `Starting ${bill}`]] : [[price, 'Starting today']])
      .map(([t, sub]) => `<div class="apy-row"><div class="t">${t}</div><div class="s">${sub}</div></div>`).join('');
    return `<div class="scrim"></div><div class="apay" role="dialog" aria-label="App Store">
      <div class="apy-head"><div class="apy-store">App Store</div><div class="apy-cancel" data-act="pay-cancel">Cancel</div></div>
      <div class="apy-app"><div class="apy-ic">${ic('cookie', 32)}</div><div><div class="apy-name">Later Pro</div><div class="apy-dev">Later · ${kind === 'monthly' ? 'Monthly' : 'Yearly'}</div></div></div>
      <div class="apy-group">${rows}</div>
      <div class="apy-note">Renews automatically until canceled. Cancel in Settings at least a day before it renews.<br><b>Preview. Nothing is charged.</b></div>
      <div class="apy-buy" data-act="pay-subscribe">Subscribe</div>
    </div>`;
  };

  // ================================================================ the app
  // Home's clock parts: the time left, the fill and the Today knob. app.js moves them in place each minute
  V.homeLive = (lk, now) => {
    let big = 'Off', frac = 0;
    if (lk.locked) { big = L.fmtLeft(lk.end - now); frac = (now - lk.start) / (lk.end - lk.start); } else if (lk.next) { big = L.fmtLeft(lk.next.start - now); frac = (now - lk.prevEnd) / Math.max(1, lk.next.start - lk.prevEnd); }
    const d0 = L.dayStart(now);
    return { big, fill: Math.min(100, Math.max(0, frac * 100)), day: d0 };
  };
  // the week chart, Home and Progress. Dec 13 v3 (Kyson: back to r47's shape, "how it was originally"): one 24 wide bar a
  // day, rounded 6, opened anyway stacked on top of held off 2 apart (the pair shares the rounding: round top, round bottom).
  // Held off in ink, bright white in dark; opened anyway coral #FF5A5F (not r47's orange, not r48's system red), a fill
  // only, never text. Both parts sit in one centred column (.wk-b), so nothing can sit off its bar. No tries, no bar
  const weekChart = (week, cls = '') => {
    const max = Math.max(5, ...week.map((w) => w.stopped + w.opened));
    const h = (n) => `max(8px, calc(var(--wk-max) * ${(n / max).toFixed(3)}))`;
    const bar = (w) => `${w.opened ? `<i class="wk-o" style="height:${h(w.opened)}"></i>` : ''}${w.stopped ? `<i class="wk-s" style="height:${h(w.stopped)}"></i>` : ''}`;
    return `<div class="wk${cls}">${week.map((w) => `<div class="wk-d${w.today ? ' on' : ''}"><div class="wk-a"><div class="wk-b gb">${bar(w)}</div></div><div class="wk-l${w.today ? ' on' : ''}">${w.letter}</div></div>`).join('')}</div>`;
  };
  const weekLegend = (a = 'Held off') => `<div class="wk-lg"><span><i class="wk-s"></i>${a}</span><span><i class="wk-o"></i>Opened anyway</span></div>`;

  SC.home = (S, ui, c, mirror) => {
    const now = c.now, lk = c.lock, st = c.stats, apps = S.apps;
    let pill, line, la = '', lb = ''; const hl = V.homeLive(lk, now);
    const d0 = L.dayStart(now), dayOf = (t) => { const dd = Math.round((L.dayStart(t) - d0) / L.DAY); return dd === 0 ? '' : dd === 1 ? 'tomorrow' : L.weekday(t).slice(0, 3); };
    if (lk.locked) {
      pill = ['lock', 'Locked']; line = `Apps unlock at ${L.fmtClock(lk.end)}`;
      la = L.fmtClock(lk.start); lb = L.fmtClock(lk.end);
    } else if (lk.next) {
      pill = ['lock-open', 'Unlocked']; line = `Apps lock ${dayOf(lk.next.start) ? dayOf(lk.next.start) + ' ' : ''}at ${L.fmtClock(lk.next.start)}`;
      la = L.fmtClock(lk.prevEnd); lb = L.fmtClock(lk.next.start);
    } else { pill = ['lock-open', 'Unlocked']; line = 'All snack times are off'; }
    if (!apps.length) { pill = ['plus', 'Pick apps']; line = 'No apps picked'; }   // nothing is locked without apps (bug hunt r50): the pill opens Locked apps
    const more = apps.length > 3 ? `<span style="height:30px;min-width:30px;padding:0 8px;border-radius:15px;background:var(--chunk-pill);display:grid;place-items:center;font:600 13px/1 var(--font);color:var(--sub)">+${apps.length - 3}</span>` : '';

    // one card for now and next (Kyson, Dec 12: the Today card repeated it): locked, the lock after this one sits in a row
    // at the bottom; free, the card itself counts down to the next lock; no snack times on, no track
    const nx = lk.locked && lk.next, nxDay = nx && dayOf(nx.start);
    const nextRow = nx ? `<div class="hm-next">${ic('clock', 16)}<span class="hm-nl">Next lock</span><span class="hm-nv">${nxDay ? nxDay[0].toUpperCase() + nxDay.slice(1) + ' ' : ''}${L.fmtClock(nx.start)}</span></div>` : '';
    // Home like Progress (Dec 13): its wash on top; the streak top right with a 44 slot left of it (a mascot, later); the
    // card's heading is the snack time's name, bold; two Progress-style tiles; the week chart. Numbers count up on the first open
    const win = lk.locked ? lk.win : lk.next, slot = win && (win.slot || { name: 'Extra Lock', icon: 'lock', color: 'gray' }), tc = slot && tcol(slot.color);
    const pillH = `<div class="hm-pill${apps.length ? '' : ' press'}"${apps.length || mirror ? '' : ' data-act="edit-apps"'}>${ic(pill[0], 15)}${pill[1]}</div>`;
    const head = slot ? `<div class="hm-idot hm-ti" style="--c:${tc};color:${tc}">${ic(slot.icon, 17)}</div><div class="hm-h hm-tn">${esc(slot.name)}</div>${pillH}` : pillH;
    const sk = st.all.streak, td = st.week[st.week.length - 1], tries = st.weekStopped || st.weekOpened;
    const cnt = (n) => `<span class="tnum" data-count="${n}">${n}</span>`;
    const tileH = (label, value, sub) => `<div class="chunk hm-tile"><div class="hm-tl">${label}</div><div class="hm-tv">${value}</div><div class="hm-ts">${sub}</div></div>`;
    const pad = 'margin:var(--hm-gap) var(--pad) 0;padding:var(--hm-pt) 18px var(--hm-pb)';

    const first = mirror || !ui.homeGrown; if (!mirror) ui.homeGrown = true; // bars grow in and numbers count up on the first open only
    return `<div class="scr hm"${first && !mirror ? ' data-countup' : ''}>
      <div class="page scroll${first ? '' : ' nogrow'}" data-keep="home"${mirror ? '' : ' data-nav'} style="position:absolute;inset:0"><div style="position:relative;padding-top:var(--top);padding-bottom:calc(var(--home) + 142px)"><div class="wash"></div>
        <div class="hm-head" style="padding:0 var(--pad)">
          <div class="hm-top"><div class="label hm-day" style="color:var(--muted)">${L.weekday(now)}</div>
            <div class="hm-side"><div class="hm-mascot" aria-hidden="true"></div><div class="hm-streak${sk ? '' : ' zero'}" data-streak="${sk}">${sk ? V.flame(18) : ic('flame', 17)}<span>${cnt(sk)} ${sk === 1 ? 'day' : 'days'}</span></div></div></div>
          <div class="hm-date" style="font:700 26px/30px var(--font);letter-spacing:-0.9px">${L.fmtDate(now)}</div>
        </div>
        <div class="chunk hm-row hm-now" style="${pad}">
          <div class="hm-tt">${head}</div>
          <div class="hm-bigrow"><div class="hm-big tnum" data-live="hbig" data-day="${hl.day}" style="font:700 var(--hm-bigf)/var(--hm-bigl) var(--font);letter-spacing:-1.8px">${hl.big}</div>
            <div class="hm-apps">${apps.slice(0, 3).map((a) => `<span data-act="try-app" data-arg="${esc(a)}" style="display:block">${tile(a, 30, 9)}</span>`).join('')}${more}</div></div>
          <div class="hm-line" style="margin-top:2px;font:500 15px/20px var(--font);color:var(--muted)">${line}</div>
          ${lk.locked || lk.next ? `<div class="hm-track" style="margin-top:var(--hm-trm);height:8px;border-radius:4px;background:var(--track2);overflow:hidden"><i class="gx hm-fill" data-live="hfill" style="display:block;width:${hl.fill}%;height:100%;border-radius:4px;background:var(--fill)"></i></div>
          <div class="hm-cap" style="display:flex;justify-content:space-between;margin-top:8px;font:500 12px/16px var(--font);color:var(--muted)"><span>${la}</span><span>${lb}</span></div>` : ''}${nextRow}
        </div>
        <div class="hm-row hm-tiles">${tileH('Held off today', cnt(td.stopped), td.opened ? `${td.opened} opened` : 'None opened')}${tileH('Snack times kept', st.weekTotal ? `${cnt(st.weekHeld)}<span class="hm-of"> of ${st.weekTotal}</span>` : cnt(0), 'This week')}</div>
        <div class="chunk hm-row" style="${pad}">
          <div style="display:flex;justify-content:space-between;align-items:baseline"><div class="hm-h">This week</div><div class="label hm-r"><b>${cnt(st.weekStopped)}</b> held off</div></div>
          <div class="hm-wk${tries ? '' : ' none'}">${weekChart(st.week)}${tries ? weekLegend() : ''}</div>
        </div>
        <div class="chunk press hm-row" data-act="open-instead" style="margin:var(--hm-gap) var(--pad) 0;height:var(--hm-ins);display:flex;align-items:center;gap:12px;padding:0 18px">
          <div class="hm-idot" style="--c:${V.insteadCol(S.instead)};width:30px;height:30px;border-radius:8px;background:color-mix(in srgb, ${V.insteadCol(S.instead)} 16%, var(--surface));color:${V.insteadCol(S.instead)};display:grid;place-items:center;flex:none">${ic(S.instead.icon, 18)}</div>
          <div style="flex:1;min-width:0"><div class="label hm-il" style="color:var(--muted)">Do instead</div><div class="hm-in" style="font:600 15px/19px var(--font);margin-top:1px">${esc(S.instead.name)}</div></div>
          ${ic('chevron-right', 18, 'color:var(--muted)')}
        </div>
      </div></div>
      ${status(mirror ? 'abs keep' : 'abs')}${mirror ? '' : `<div class="navbar"><div>${L.fmtDate(now)}</div></div>`}
      <div class="fab${lk.locked ? ' gone' : ''}" data-act="lock-now"${lk.locked ? ' aria-hidden="true"' : ''}>${ic('lock', 22)}Lock now</div>
      ${tabs('home')}</div>`;
  };

  // ---------------------------------------------------------------- progress cards
  const of = (n) => ` <span style="font-size:17px;line-height:1;color:var(--muted);letter-spacing:-0.3px">of ${n}</span>`;
  const statTile = (label, value, sub, full) => `<div class="card" style="padding:14px 16px;height:96px;min-width:0;${full ? 'grid-column:span 2' : ''}"><div class="label st-l" style="color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${label}</div><div class="st-v" style="font:600 28px/32px var(--font);letter-spacing:-1px;margin-top:4px;white-space:nowrap">${value}</div><div class="label st-s" style="margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sub}</div></div>`;
  const lead = (html) => `<span style="display:inline-block;vertical-align:-3px;margin-right:6px">${html}</span>`;
  const barRow = (lead2, name, v, max, col, w = 104) => `<div style="${w === 'fit' ? 'display:contents' : 'display:flex;align-items:center;gap:10px'}">
    ${lead2}<span class="br-n${w === 'fit' ? ' br-time' : ''}" style="${w === 'fit' ? '' : `width:${w}px;overflow:hidden;text-overflow:ellipsis;`}font:600 14px/18px var(--font);white-space:nowrap">${esc(name)}</span>
    <span class="br-t" style="flex:1;height:8px;border-radius:4px;background:var(--track);overflow:hidden"><i class="gx br-f" style="display:block;height:100%;width:${max ? v / max * 100 : 0}%;background:${col};border-radius:4px"></i></span>
    <span class="br-v" style="width:22px;text-align:right;font:600 14px/18px var(--font)">${v}</span></div>`;
  const fullCard = (title, right, body, pad = '14px 16px') => `<div class="card" style="grid-column:span 2;padding:${pad}"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div class="fc-h" style="font:600 16px/20px var(--font)">${title}</div><div class="label fc-r">${right}</div></div>${body}</div>`;
  const none = '<p class="label" style="margin-top:10px">No tries yet</p>';
  const tcol = (c) => (!c || c === 'sub' || c.startsWith('var(') ? 'var(--gray)' : V.col(c)); // custom times and Lock now are grey
  const RANK = ['var(--bar1)', 'var(--bar1)', 'var(--bar1)', 'var(--bar1)'];
  const changeTxt = (st) => st.change == null ? '' : st.change < 0 ? `Down ${-st.change}%` : st.change > 0 ? `Up ${st.change}%` : 'No change';
  const vbars = (list, H, max, today) => list.map((w) => `<div style="width:28px;display:flex;flex-direction:column;align-items:center;gap:6px">
      <div class="gb" style="width:22px;height:${H}px;display:flex;flex-direction:column;justify-content:flex-end;gap:2px">${w.opened ? `<div style="height:${Math.max(3, w.opened / max * H - 2)}px;border-radius:5px;background:var(--bar2)"></div>` : ''}
      <div style="height:${w.n ? Math.max(4, w.n / max * H) : 3}px;border-radius:5px;background:${w.n ? 'var(--bar1)' : 'var(--track)'}"></div></div>
      <div class="label" style="line-height:14px;${w.today ? 'color:var(--text);font-weight:700' : ''}">${w.letter}</div></div>`).join('');

  const CARD = {
    opens: (st, S, full) => statTile(V.CARDS.opens.name, st.month.stopped, st.monthName, full),
    held: (st, S, full) => statTile(V.CARDS.held.name, st.month.held + (st.month.total ? of(st.month.total) : ''), st.monthName, full),
    week: (st, S, full) => {
      if (!full) return statTile('Last 7 days', st.weekStopped, 'held off');
      return fullCard('Last 7 days', `<b style="color:var(--text);font-weight:600">${st.weekStopped}</b> held off`, st.weekStopped || st.weekOpened ? `${weekChart(st.week, ' wk-pg')}${weekLegend('Held off')}` : none, '16px 16px 14px');
    },
    byapp: (st, S, full) => {
      const top = st.byApp[0];
      if (!full) return statTile(V.CARDS.byapp.name, top ? lead(tile(top[0], 24, 7)) + top[1] : '0', top ? esc(top[0]) : 'No tries yet');
      return fullCard(V.CARDS.byapp.name, '', top ? `<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">${st.byApp.slice(0, 4).map(([n, v], i) => barRow(tile(n, 20, 5), n, v, top[1], RANK[i])).join('')}</div>` : none);
    },
    bytime: (st, S, full) => {
      const top = st.byTime[0];
      if (!full) return statTile(V.CARDS.bytime.name, top ? lead(ic(top.icon, 22, `color:${tcol(top.color)}`)) + top.n : '0', top ? `<span class="st-time">${top.label}</span>` : 'No tries yet');
      return fullCard(V.CARDS.bytime.name, '', top ? `<div class="br-grid" style="display:grid;grid-template-columns:20px max-content 1fr 22px;align-items:center;gap:8px 10px;margin-top:10px">${st.byTime.slice(0, 4).map((x) => barRow(`<span class="br-ic" style="width:20px;height:20px;color:${tcol(x.color)};--c:${tcol(x.color)};flex:none">${svg(x.icon)}</span>`, x.label, x.n, top.n, tcol(x.color), 'fit')).join('')}</div>` : none);
    },
    alltime: (st) => {
      // All time v2 (Kyson, Dec 13: the nested tiles "look like Windows"): no boxes inside the card, four stats in two
      // columns split by hairlines, the label small and the number big like the half tiles at the top (app.css .at-c)
      const t = (label, v) => `<div class="at-c"><div class="label at-l">${label}</div><div class="at-v">${v}</div></div>`;
      const u = (s) => `<span class="at-u">${s}</span>`;
      return fullCard('All time', `Since ${L.fmtDate(st.first)}`, `<div class="at-grid">
        ${t(V.CARDS.opens.name, st.all.stopped)}${t(V.CARDS.held.name, st.all.total ? `${st.all.held} ${u('of ' + st.all.total)}` : st.all.held)}
        ${t('Streak', `${V.flame(20)}${st.all.streak} ${u(st.all.streak === 1 ? 'day' : 'days')}`)}${t('Best streak', `${st.all.best} ${u(st.all.best === 1 ? 'day' : 'days')}`)}</div>`, '16px');
    },
    month: (st) => {
      const head = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<div class="cal-h" style="text-align:center;font:500 12px/16px var(--font);color:var(--muted)">${d}</div>`).join('');
      const cells = Array.from({ length: st.monthLead }, () => '<div></div>').concat(st.cal.map((d) => {
        const s = d.st === 'miss' && !d.today ? 'box-shadow:inset 0 0 0 2px var(--ios-3);color:var(--text)'
          : d.today ? 'box-shadow:inset 0 0 0 2px var(--text);font-weight:700'
            : d.st === 'held' ? 'background:var(--bar1);color:var(--on-fill)' : 'color:var(--faint)';
        return `<div style="display:grid;place-items:center;height:34px"><div class="cal-d${d.today ? '' : d.st === 'held' ? ' held' : d.st === 'miss' ? ' miss' : ''}" style="width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font:600 14px/1 var(--font);${s}">${d.n}</div></div>`;
      })).join('');
      return fullCard(st.monthName, `<span style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:var(--bar1)"></i>All kept<i class="cal-miss" style="width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--ios-3);margin-left:8px"></i>Missed one</span>`,
        `<div style="display:grid;grid-template-columns:repeat(7,1fr);row-gap:4px;margin-top:12px">${head}${cells}</div>`, '16px 16px 12px');
    },
    perweek: (st, S, full) => {
      const last = st.perWeek[2];
      if (!full) return statTile(V.CARDS.perweek.name, last.n, changeTxt(st) || 'This week');
      const max = Math.max(1, ...st.perWeek.map((w) => w.n));
      return fullCard(V.CARDS.perweek.name, changeTxt(st), `<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">${st.perWeek.map((w) => barRow('', w.label, w.n, max, 'var(--bar1)', 124)).join('')}</div>`);
    },
    weekday: (st, S, full) => {
      const top = [...st.weekday].sort((a, b) => b.n - a.n)[0];
      if (!full) return statTile(V.CARDS.weekday.name, top.n, top.n ? L.WEEKDAYS[top.wd] : 'No tries yet');
      const max = Math.max(1, top.n);
      return fullCard(V.CARDS.weekday.name, 'All time', `<div style="display:flex;justify-content:space-between;align-items:flex-end;height:98px;margin-top:12px;padding:0 6px">${vbars(st.weekday, 76, max)}</div>`, '16px 16px 14px');
    },
  };

  // which shown cards are drawn full width: a half card with no half beside it (next is full, or it's last) fills the row,
  // so there's no gap (Dec 12)
  V.cardLayout = (shown) => { let col = 0; return shown.map((x, i) => {
    let full = x.size === 'full';
    if (!full && col === 0) { const nx = shown[i + 1]; if ((!nx || nx.size === 'full') && V.CARDS[x.id].sizes.includes('full')) full = true; }
    col = full ? 0 : 1 - col; return full;
  }); };
  SC.progress = (S, ui, c) => {
    const st = c.stats, ed = !!ui.progEdit;
    // each card sits in a .pc (its place in the grid: drag and reflow move it) around a .pc-j (it jiggles while editing) with
    // the edit badges: minus hides it; the size badge shows only where switching Half/Full changes what you see
    const shown = S.cards.filter((x) => x.shown), lay = V.cardLayout(shown);
    const cards = shown.map((x, i) => {
      const full = lay[i], two = V.CARDS[x.id].sizes.length > 1;
      const flip = two && V.cardLayout(shown.map((y) => (y === x ? { ...y, size: y.size === 'full' ? 'half' : 'full' } : y)))[i] !== full;
      // data-sig: what the card looks like (an edit keeps the cards whose sig didn't change); --jd: its jiggle's step, by id
      const jd = ([...x.id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) % 32) / 100;
      return `<div class="pc${full ? ' full' : ''}" data-card="${x.id}" data-sig="${full ? 1 : 0}${flip ? 1 : 0}" style="--jd:-${jd.toFixed(2)}s"><div class="pc-j">${CARD[x.id](st, S, full)}
        <div class="pc-rm" data-act="card-hide" data-arg="${x.id}" aria-label="Hide ${esc(V.cardName(x.id))}">${ic('minus', 14, '', 3)}</div>${flip ? `<div class="pc-sz" data-act="card-size" data-arg="${x.id}" aria-label="${full ? 'Half' : 'Full'} width">${ic(full ? 'minimize-2' : 'maximize-2', 13, '', 2.5)}</div>` : ''}</div></div>`;
    }).join('');
    const first = !ui.progGrown; ui.progGrown = true; // bars grow in on the first open only
    return `<div class="scr prog${ed ? ' editing' : ''}">
      <div class="page scroll" data-keep="progress" data-nav style="position:absolute;inset:0"><div style="position:relative;padding-top:var(--top);padding-bottom:calc(62px + var(--home) + 24px)"><div class="wash"></div>
        <div class="pg-head" style="position:relative;padding:10px var(--pad) 0;display:flex;align-items:center;justify-content:space-between"><h1 class="title">Progress</h1><div class="press pg-edit" data-act="prog-edit" style="height:34px;padding:0 14px;border-radius:17px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);display:grid;place-items:center;font:600 14px/1 var(--font)">Edit</div>
          <div class="press pg-add pg-x" data-act="sheet" data-arg="cards">${ic('plus', 16, '', 2.5)}Add</div><div class="press pg-reset pg-x" data-act="cards-reset-ask">${ic('rotate-ccw', 15, '', 2.5)}Reset</div><div class="press pg-done pg-x" data-act="prog-done">Done</div></div>
        <div class="${first ? '' : 'nogrow'}" data-cards style="position:relative;display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px var(--pad) 0">${cards || '<p class="label" style="grid-column:span 2;text-align:center;margin-top:40px">No cards shown</p>'}</div>
      </div></div>
      <div class="navbar"><div>Progress</div><div class="press pg-add pg-nb" data-act="sheet" data-arg="cards">${ic('plus', 16, '', 2.5)}Add</div><div class="press pg-reset pg-nb" data-act="cards-reset-ask">${ic('rotate-ccw', 15, '', 2.5)}Reset</div><div class="press pg-done pg-nb" data-act="prog-done">Done</div></div>${status('abs')}${tabs('progress')}</div>`;
  };

  SC.settings = (S) => {
    const srow = (icon, t, end, act, arg, extra = '', c = 'var(--muted)') => `<div class="srow" ${act ? `data-act="${act}"` : ''}${arg != null ? ` data-arg="${esc(arg)}"` : ''}>${ic(icon, 20, `--c:${c}`)}<div class="t">${t}</div>${end != null ? `<div class="end">${end}${act ? ic('chevron-right', 18) : ''}</div>` : ''}${extra}</div>`;
    const times = S.times.filter((t) => t.picked).map((t) => {
      const days = L.fmtDays(t.days);
      return `<div class="srow two" data-act="edit-time-set" data-arg="${t.id}">${ic(t.icon, 20, `color:${V.col(t.color)};--c:${t.color && t.color !== 'sub' ? V.col(t.color) : 'var(--muted)'}`)}<div class="t"><div class="t-n">${esc(t.name)}</div><div class="s"><span class="s-time">${L.fmtRange(t.from, t.to)}</span>${days === 'Every day' ? '' : `<span class="s-days">&nbsp;· ${days}</span>`}</div></div><div class="sw sm ${t.on ? 'on' : ''}" data-act="toggle-on" data-arg="${t.id}"></div></div>`;
    }).join('');
    const apps = S.apps;
    const logos = apps.slice(0, 3).map((a) => tile(a, 28, 8)).join('') + (apps.length > 3 ? `<span style="height:28px;min-width:28px;padding:0 7px;border-radius:14px;background:var(--chunk-pill);display:grid;place-items:center;font:600 12px/1 var(--font);color:var(--sub)">+${apps.length - 3}</span>` : '');
    const theme = { auto: 'Auto', light: 'Light', dark: 'Dark' }[S.theme];
    return `<div class="scr set">
      <div class="page scroll" data-keep="settings" data-nav style="position:absolute;inset:0"><div style="padding-top:var(--top);padding-bottom:calc(62px + var(--home) + 28px)">
        <div style="padding:10px var(--pad) 0"><h1 class="title">Settings</h1></div>
        <div class="chunk press" data-act="plan" style="margin:16px var(--pad) 0;height:72px;display:flex;align-items:center;gap:12px;padding:0 16px">
          <div class="pro-dot" style="width:40px;height:40px;border-radius:50%;background:color-mix(in srgb, var(--gold) 18%, var(--surface));color:var(--gold);display:grid;place-items:center;flex:none">${ic('crown', 20)}</div>
          <div style="flex:1;min-width:0"><div class="pro-t" style="font:600 16px/20px var(--font)">Later Pro</div><div class="label pro-s" style="color:var(--muted);margin-top:2px">${V.planLine(S)}</div></div>
          ${ic('chevron-right', 18, 'color:var(--faint)')}
        </div>
        <div class="grp-label" style="margin-top:22px">Snack times</div>
        <div class="sgroup">${times}${srow('plus', 'Add a snack time', null, 'add-time', null, '', 'var(--green)')}</div>
        <div class="grp-label" style="margin-top:22px">Locked apps</div>
        <div class="sgroup"><div class="srow" data-act="edit-apps"><div style="display:flex;gap:6px;flex:none">${logos}</div><div class="t">${apps.length} app${apps.length === 1 ? '' : 's'}</div><div class="end">Edit${ic('chevron-right', 18)}</div></div></div>
        <div class="grp-label" style="margin-top:22px">When an app is locked</div>
        <div class="sgroup">${srow(S.instead.icon, 'Do instead', `<span class="end-v">${esc(S.instead.name)}</span>`, 'instead-set', null, '', V.insteadCol(S.instead))}${srow('hourglass', 'Wait before opening', V.waitShort(S.waitSec), 'sheet', 'wait', '', 'var(--indigo)')}</div>
        <div class="grp-label" style="margin-top:22px">App</div>
        <div class="sgroup">
          ${srow('smartphone', 'Screen Time', `<span style="display:flex;align-items:center;gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:${S.screenTime ? '#1DC35A' : 'var(--red)'}"></i>${S.screenTime ? 'On' : 'Off'}</span>`, 'sheet', 'screentime', '', 'var(--indigo)')}
          ${srow('bell', 'Heads-up before lock', S.headsUp ? S.headsUp + ' min' : 'Off', 'sheet', 'heads', '', 'var(--red)')}
          ${srow('chart-column', 'Edit Progress', '', 'prog-edit-open', null, '', 'var(--blue)')}
        </div>
        <div class="grp-label" style="margin-top:22px">Plan</div>
        <div class="sgroup">${srow('crown', 'Manage plan', S.plan && S.plan.kind === 'monthly' ? 'Monthly' : 'Yearly', 'plan', null, '', 'var(--gold)')}${srow('rotate-ccw', 'Restore purchases', '', 'restore-set', null, '', 'var(--blue)')}</div>
        <div class="grp-label" style="margin-top:22px">Help</div>
        <div class="sgroup">${srow('message-circle', 'Contact us', '', 'help', 'Opens Mail', '', 'var(--green)')}${srow('shield', 'Privacy', '', 'go', 'privacy', '', 'var(--blue)')}${srow('book-open', 'Terms', '', 'go', 'terms', '', 'var(--gray)')}${srow('life-buoy', 'Eating Support', '', 'go', 'eathelp', '', 'var(--teal)')}${srow('flag', 'Report a problem', '', 'go', 'report', '', 'var(--red)')}</div>
        <div class="grp-label" style="margin-top:22px">Prototype</div>
        <div class="sgroup">
          ${V.owner ? srow('inbox', 'Reports', '', 'open-reports', null, '', 'var(--blue)') : ''}
          ${srow('play', 'Open a locked app', '', 'sheet', 'try', '', 'var(--green)')}
          ${srow('bell', 'Show heads-up', null, 'demo-heads', null, '', 'var(--red)')}
          <div class="srow" data-act="demo-sample">${ic('chart-column', 20, '--c:var(--cyan)')}<div class="t">Sample history</div><div class="sw sm ${S.sample ? 'on' : ''}"></div></div>
          ${srow('sun-moon', 'Appearance', theme, 'sheet', 'theme', '', 'var(--blue)')}
          <div class="srow danger" data-act="wipe-ask">${ic('log-out', 20, '--c:var(--red)')}<div class="t">Log out</div></div>
        </div>
        <p class="label" style="margin-top:18px;text-align:center;color:var(--muted)">Version 1.0</p>
      </div></div>
      <div class="navbar"><div>Settings</div></div>${status('abs')}${tabs('settings')}</div>`;
  };

  // Report a problem (Kyson, Dec 12): goes to the artifact's database; the owner reads them in Prototype > Reports
  const navTop = (left, title, right) => `<div class="rp-top" style="flex:none;height:44px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 var(--pad)">
        <div style="justify-self:start">${left}</div><div style="font:600 17px/1 var(--font)">${title}</div><div style="justify-self:end">${right}</div></div>`;
  SC.report = (S, ui) => {
    const busy = ui.reportBusy, has = !!(ui.reportText || '').trim();
    return `<div class="scr ep rp">${status()}
      ${navTop('<div class="ep-reset" data-act="back" style="font:500 16px/1 var(--font);color:var(--muted);padding:14px 14px 14px 0">Cancel</div>', 'Report a problem',
        `<div class="ep-done rp-send ${has && !busy ? '' : 'off'}" data-act="report-send" style="font:700 16px/1 var(--font);padding:14px 0 14px 14px">${busy ? 'Sending' : 'Send'}</div>`)}
      <div class="scroll" style="flex:1;min-height:0;padding-bottom:calc(var(--home) + 24px)">
        <div class="sgroup rp-box" style="margin-top:18px"><textarea data-report data-max="2000" placeholder="What went wrong?" ${busy ? 'disabled' : ''}>${esc(ui.reportText || '')}</textarea></div>
        <p class="label" style="margin:10px calc(var(--pad) + 16px) 0;color:var(--muted)">Sent with the app version and your device.</p>
      </div></div>`;
  };
  // ---------------------------------------------------------------- Privacy, Terms, Get help (launch safety plan, Dec 17)
  // Plain-English drafts: a lawyer checks them before launch (docs/launch-safety-plan.md). "Later" is a working name.
  // When the name, the contact email or what the app collects changes, these change with it.
  const LG_DATE = 'Last updated December 30, 2026';
  const lgPage = (title, body) => `<div class="scr ep rp lg">${status()}
      ${navTop(`<div class="back" data-act="back" aria-label="Back">${ic('arrow-left', 22)}</div>`, title, '')}
      <div class="scroll" style="flex:1;min-height:0;padding-bottom:calc(var(--home) + 24px)">${body}</div></div>`;
  const lgSec = (h, inner) => `<div class="sgroup lg-sec"><h2>${h}</h2>${inner}</div>`;
  const lgList = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  SC.privacy = () => lgPage('Privacy Policy', `<p class="lg-date">${LG_DATE}</p>
    ${lgSec('The Short Version', '<p>Your snack plan stays on your phone. We don\'t sell or share your data. There are no ads, trackers or analytics in Later.</p>')}
    ${lgSec('What Stays On Your Phone', `${lgList(['Your snack times, the apps you lock and your wait time', 'What you do instead, including anything you type', 'Your settings and your plan', 'Your history: when you held off and when you opened an app'])}<p>We never get it. If you back up your phone, the backup may include it. Deleting the app deletes it from your phone.</p>`)}
    ${lgSec('Later On The Web', '<p>On the web, all of that stays in your browser until you clear it. GitHub hosts the site and logs visitors\' IP addresses for security.</p>')}
    ${lgSec('What We Get', '<p>Only what you send us with Report a problem: your message, the date and time, the app version, your phone type (like iPhone), light or dark mode, your plan, and an ID that keeps your reports together. They\'re stored with the company that hosts the app. We use them to fix problems and nothing else. Please don\'t include health details.</p>')}
    ${lgSec('Screen Time', '<p>Later uses Apple\'s Screen Time to lock apps. Apple keeps that information on your phone. We can\'t see which apps you use or for how long.</p>')}
    ${lgSec('Payments', '<p>Apple handles all payments. We never see your card details.</p>')}
    ${lgSec('What We Never Do', lgList(['Sell or share your data', 'Show ads or use tracking or analytics', 'Text or email you, unless you write to us first', 'Send notifications you didn\'t turn on']))}
    ${lgSec('Do Not Track', '<p>We don\'t track you across other apps or sites, so a Do Not Track signal changes nothing.</p>')}
    ${lgSec('Kids', '<p>Later is for people 13 and older. We don\'t knowingly collect anything from children under 13. If a child under 13 sent us a report, tell us and we\'ll delete it.</p>')}
    ${lgSec('Your Choices', '<p>You can ask for a copy of what you sent us, or ask us to correct or delete it. Use Report a problem in Settings.</p>')}
    ${lgSec('Changes', '<p>If this policy changes, we\'ll update the date at the top and tell you in the app.</p>')}`);
  SC.terms = () => lgPage('Terms of Use', `<p class="lg-date">${LG_DATE}</p>
    ${lgSec('Using Later', '<p>Later locks food apps at the snack times you pick and makes you wait before opening them. By using Later, you agree to these terms.</p>')}
    ${lgSec('Age', '<p>You need to be 13 or older to use Later. If you\'re under 18, a parent or guardian needs to agree to these terms too.</p>')}
    ${lgSec('Not Medical Advice', `<p>Later isn't medical advice, diagnosis or treatment. It doesn't count calories or tell you what to eat. If you're worried about your eating or your health, talk to a doctor.</p><p>Free support lines are in <a class="lg-in" data-act="go" data-arg="eathelp">Eating Support</a>.</p>`)}
    ${lgSec('Subscriptions', lgList(['Later Pro is billed to your Apple ID.', 'A free trial turns into a paid subscription when it ends, unless you cancel before then.', 'Subscriptions renew automatically unless you cancel at least 24 hours before the current period ends.', 'You can manage or cancel in iPhone Settings, under your name, then Subscriptions.', 'Refunds go through Apple.']))}
    ${lgSec('How Locking Works', '<p>Later uses Apple\'s Screen Time to lock apps. A lock may not work if Screen Time is turned off or Apple changes how it works. We can\'t promise a lock will always work. Nothing in these terms takes away rights you have under consumer law where you live.</p>')}
    ${lgSec('Other Companies', '<p>DoorDash, Uber Eats, McDonald\'s and other names in Later belong to their owners. Later isn\'t connected to, approved by or sponsored by them.</p>')}
    ${lgSec('Changes', '<p>We may update these terms. We\'ll change the date at the top and tell you in the app.</p>')}
    ${lgSec('Contact', '<p>Use Report a problem in Settings.</p>')}`);
  // the makers of the icons and fonts ask for their licence to come with every copy (tools/licenses.mjs writes licenses.js)
  SC.licenses = () => lgPage('Licenses', `<p class="lg-date lg-lead">Later uses icons and fonts made by other people. These are their licenses.</p>
    ${(window.LICENSES || []).map((x) => lgSec(V.esc(x.name), `<p class="lg-lic">${V.esc(x.text)}</p>`)).join('')}`);
  const lgLine = (href, label, sub, icon) => `<a class="lg-link" href="${href}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${ic(icon, 20, '--c:var(--blue)')}<div class="t">${label}${sub ? `<div class="label">${sub}</div>` : ''}</div>${ic('chevron-right', 16, '--c:var(--faint)')}</a>`;
  SC.eathelp = () => lgPage('Eating Support', `<p class="lg-date lg-lead">If eating feels out of control, or you're worried about yourself or a friend, you can talk to someone. These are free.</p>
    ${lgSec('ANAD Eating Disorders Helpline', `<p>Support from trained volunteers, Monday to Friday, 9 AM to 9 PM Central.</p>${lgLine('tel:+18883757767', 'Call 1-888-375-7767', '', 'message-circle')}${lgLine('https://anad.org/get-support/eating-disorders-helpline/', 'Visit anad.org', 'Hours and referrals', 'external-link')}`)}
    ${lgSec('988 Suicide & Crisis Lifeline', `<p>Any time, day or night.</p>${lgLine('tel:988', 'Call 988', '', 'message-circle')}${lgLine('sms:988', 'Text 988', '', 'message-circle')}`)}
    <p class="lg-date">In danger right now? Call 911.</p>
    <p class="lg-date">Later isn't medical advice or treatment.</p>`);
  SC.reports = (S, ui) => {
    const r = ui.reports, when = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const body = !r || r.state === 'loading' ? '<p class="label" style="margin:18px var(--pad) 0;text-align:center;color:var(--muted)">Loading</p>'
      : r.state === 'error' ? `<p class="label" style="margin:18px var(--pad) 0;text-align:center;color:var(--muted)">${esc(r.msg)}</p>`
      : !r.items.length ? '<p class="label" style="margin:18px var(--pad) 0;text-align:center;color:var(--muted)">No reports yet</p>'
      : `<div class="sgroup rp-list">${r.items.map((x) => `<div class="rp-item"><div class="rp-text">${esc(x.text)}</div><div class="label rp-meta">${esc(when(x.t))} · ${esc(x.device || '')} · v${esc(x.ver || '')}</div></div>`).join('')}</div>`;
    return `<div class="scr ep rp">${status()}
      ${navTop('', 'Reports', '<div class="ep-done" data-act="back" style="font:700 16px/1 var(--font);padding:14px 0 14px 14px">Done</div>')}
      <div class="scroll" style="flex:1;min-height:0;padding-bottom:calc(var(--home) + 24px)">${r && r.items && r.items.length ? `<div class="grp-label" style="margin-top:18px">${r.items.length} report${r.items.length === 1 ? '' : 's'}</div>` : ''}${body}</div></div>`;
  };

  // ================================================================ the lock (iOS shield, then Later's wait)
  SC.locked = (S, ui, c) => {
    const app = ui.params.app;
    return `<div class="scr lf">${status()}
      <div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding-bottom:calc(var(--home) + 116px)">
        <div data-m="lock-head" style="text-align:center;flex:none">
          <div style="position:relative;width:88px;margin:0 auto">${tile(app, 88, 22)}<div style="position:absolute;right:-10px;bottom:-10px;width:36px;height:36px;border-radius:50%;background:var(--surface);display:grid;place-items:center;box-shadow:0 1px 6px rgba(0,0,0,0.18)">${ic('lock', 19)}</div></div>
          <h1 class="title" style="margin-top:30px">${esc(app)} is locked</h1>
          <p class="sub" data-m="lock-sub">${c.lock.locked ? 'Until ' + L.fmtClock(c.lock.end) : 'Locked'} · Instead, ${esc(V.INSTEAD.some((x) => x.name === S.instead.name) ? S.instead.name.toLowerCase() : S.instead.name)}</p>
        </div>
      </div>
      ${foot(`${btn('Close', 'sh-close')}<div class="btn text" data-act="sh-anyway">Open anyway</div>`, 'solid shield')}</div>`;
  };

  SC.wait = (S, ui) => {
    const app = ui.params.app, sec = S.waitSec;
    const left = ui.waitEnd ? Math.max(0, Math.ceil((ui.waitEnd - Date.now()) / 1000)) : sec;
    const opensAt = L.fmtClock(Math.round((ui.waitEnd || Date.now() + sec * 1000) / 60000) * 60000);
    // Wait v3 (Kyson, Dec 12): no top X, no open window. The app, the time left, one line, Instead; at the bottom Open
    // (off until the wait ends, then it just opens the app) and Close
    return `<div class="scr lf">${status()}
      <div class="lf-body">
        <div class="chunk lf-card" data-m="lf-card">${tile(app, 64, 15)}
          <div class="lf-num" data-live="num">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</div>
          <div class="lf-line" data-live="wsub">${left ? 'Opens at ' + opensAt : esc(app) + ' can open now'}</div>
        </div>
        ${insteadCard(S)}
      </div>
      ${foot(`<div class="btn${left ? ' off' : ''}" data-act="sh-open" data-live="openbtn">Open ${esc(app)}</div><div class="btn text" data-act="sh-close">Close</div>`, 'solid shield')}</div>`;
  };

  SC.closed = (S, ui, c) => {
    const app = ui.params.app;
    const until = c.lock.locked ? `${esc(app)} stays locked until ${L.fmtClock(c.lock.end)}` : `${esc(app)} stays closed`;
    // Closed: the same card as Wait (the app, locked), then Instead and Done
    return `<div class="scr lf one">${status()}
      <div class="lf-body">
        <div class="chunk lf-card" data-m="lf-card"><div class="lf-app">${tile(app, 64, 15)}<span class="lf-badge">${ic('lock', 15)}</span></div>
          <div class="lf-t">Closed</div>
          <div class="lf-line">${until}</div>
        </div>
        ${insteadCard(S)}
      </div>
      ${foot(btn('Done', 'sh-done'), 'solid shield')}</div>`;
  };

  // ================================================================ sheets
  // { title, sub, done, rows: [{ label, sub, icon, app, act, arg, check, end, danger }], btn: { label, act } }
  V.sheet = (sh) => {
    const row = (r) => `<div class="srow ${r.danger ? 'danger' : ''}" ${r.act ? `data-act="${r.act}"` : ''}${r.arg != null ? ` data-arg="${esc(r.arg)}"` : ''}>${r.icon ? ic(r.icon, 20, r.c ? '--c:' + r.c : '') : ''}${r.app ? tile(r.app, 28, 8) : ''}<div class="t">${r.label}${r.sub ? `<div class="s">${r.sub}</div>` : ''}</div>${r.end != null ? `<div class="end">${r.end}</div>` : ''}${r.check ? `<i class="ic tk">${svg('check', 2.4)}</i>` : ''}</div>`;
    return `<div class="scrim" data-act="sheet-close"></div><div class="sheet"><div class="grab"></div>
      <div class="sh-head"><div class="h">${sh.title}</div>${sh.done ? '<div class="done" data-act="sheet-close">Done</div>' : ''}</div>
      ${sh.sub ? `<div class="sh-sub">${sh.sub}</div>` : ''}
      <div class="sh-body">${sh.rows && sh.rows.length ? `<div class="sgroup" style="margin-top:14px">${sh.rows.map(row).join('')}</div>` : ''}
      ${sh.btn ? `<div style="padding:16px var(--pad) 0">${btn(sh.btn.label, sh.btn.act, sh.btn.arg ?? '')}</div>` : ''}</div></div>`;
  };
})(window.V = window.V || {});
