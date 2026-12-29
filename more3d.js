// Later: Progress, Settings and every sheet in the 3D style (2ND CLAUDE, Dec 17; r55). The board is screens/3d/app3d-more.html.
// Kyson (Dec 17): the v2 Progress pass tiles were "the worst design", so Progress uses Home's widget tiles and Home's coin
// week (home3d.js, 3RD) and calm charts. Settings: a membership card, glass groups, light tiles = colour + white glyph,
// dark = black + coloured glyph. Sheets: big 2 x 2 choices, the heads-up banner, three small phones, Screen Time's pair.
// The edit pages after setup are onb3d.js's 3D ones. Every data-act hook and the Progress edit mode (app.js: jiggle, drag,
// minus, size) work as before: the cards still sit in .pc > .pc-j inside [data-cards] and the root keeps the class "prog".
// Pages carry "k3d" (3RD's tokens and background in home3d.css). Motion: transform and opacity only.
(function (V) {
  const L = window.L, SC = V.screens, esc = V.esc;
  const ic = (n, sw = 2) => V.svg(n, sw);
  const tcol = (c) => (!c || c === 'sub' || String(c).startsWith('var(') ? 'var(--gray)' : `var(--${c})`);
  const tile = (icon, c, cls = '') => `<span class="h3-tile ${cls}" style="--c:${c}">${ic(icon, 2.2)}</span>`;
  const appI = (n, s, r, hide) => V.appArt(n, 'h3-app', `width:${s}px;height:${s}px;border-radius:${r}px`, hide ? 'aria-hidden="true"' : `role="img" aria-label="${esc(n)}"`);   // our own tile, no logo (Dec 17)
  const lamp = (t) => tile(t.icon, tcol(t.color), 'm3-t30').replace('</span>', `<i class="lamp-off">${ic(t.icon, 2.2)}</i><i class="lamp-glow"></i></span>`);   // touch.css: the dark copy fades in when it's off
  const chev = ic('chevron-right', 2.2).replace('<svg', '<svg class="m3-chev"');
  const cnt = (n) => `<span class="h3-tn" data-m3count="${n}">${n}</span>`;
  const tabs = (on) => (V.tabs3d ? V.tabs3d(on) : '');
  const coin = (icon, kind, cls = '') => (V.coin3d ? V.coin3d(icon, kind, cls) : '');
  const tileW = (label, value, sub, obj = '') => (V.statTile3d ? V.statTile3d(label, value, sub, obj) : `<div class="h3-wt h3-glass"><div class="h3-tl">${label}</div><div class="h3-tv">${value}</div><div class="h3-ts h3-lab">${sub}</div></div>`);
  const short = (t) => { const d = new Date(t); return `${L.MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; };
  const head = (a, b, side = '') => `<div class="m3-head"><h1 class="h3-h1">${a}<span class="m">${b}</span></h1>${side}</div>`;

  // ================================================================ Progress cards
  const of = (n) => `<small>of ${n}</small>`;
  const card = (title, right, body, cls = '') => `<div class="m3-card h3-glass ${cls}"><div class="m3-ch"><div class="h">${title}</div><div class="r h3-lab">${right}</div></div>${body}</div>`;
  const none = '<p class="h3-lab m3-none">Nothing yet</p>';
  // the bars carry their size as a transform (scaleX / scaleY): on the first open they start at 0 and grow (more3d.css)
  const gbar = (k, n) => `<span class="m3-gbar"><i class="m3-gx" style="--s:${n ? (k / n).toFixed(4) : 0}"></i></span>`;
  // bars across: a lead (app icon / snack time tile, or none), the name, the bar (one deep: the biggest, or this week), the count
  const hbars = (rows, hiAt) => {
    const max = Math.max(1, ...rows.map((r) => r.v)), top = rows.findIndex((x) => x.v === max), lead = rows.some((r) => r.lead);
    return `<div class="m3-hbs${lead ? '' : ' nolead'}">${rows.map((r, i) => `${lead ? r.lead : ''}<span class="n">${esc(r.n)}</span><span class="t"><i class="m3-gx${(hiAt == null ? i === top : i === hiAt) ? ' hi' : ''}" style="--s:${(r.v / max).toFixed(4)};--dl:${80 + i * 60}ms"></i></span><span class="v">${r.v}</span>`).join('')}</div>`;
  };
  // the last 7 days as Home's coins (3RD's look): held off navy with a check, a day with an opened anyway coral, today
  // ringed (filled once something was held or a snack time ended clean), days before the start and with no snack time faint
  const coinDays = (S, c) => {
    const st = c.stats, now = c.now, today = L.dayStart(now), first = L.dayStart(st.first || now), a = L.addDays(today, -6);
    const wins = L.schedWindows(S, a, L.addDays(today, 1));
    return `<div class="h3-coins m3-coins">${st.week.map((w, i) => {
      const dw = wins.filter((x) => x.day === w.day), dl = ` style="animation-delay:${120 + i * 70}ms" class="`;
      let k;
      if (w.day < first) k = '<span class="fut"></span>';
      else if (w.missed) k = coin('lock-open', 'cor', 'popin').replace('class="', dl);
      else if (w.today) k = (w.stopped || dw.some((x) => x.end <= now)) ? coin('check', 'ink', 'popin today').replace('class="', dl) : '<span class="fut today"></span>';
      else if (w.stopped || dw.length) k = coin('check', 'ink', 'popin').replace('class="', dl);
      else k = '<span class="fut"></span>';
      return `<div class="d">${k}<div class="lt${w.today ? ' on' : ''}">${w.letter}</div></div>`;
    }).join('')}</div>`;
  };
  const changeTxt = (st) => (st.change == null ? '' : st.change < 0 ? `<span class="m3-dn">${-st.change}%</span> fewer` : st.change > 0 ? `${st.change}% more` : 'No change');

  const CARD = {
    opens: (st) => tileW(V.CARDS.opens.name, cnt(st.sp.stopped), esc(st.spName), st.sp.stopped ? coin('check', 'ink', 'm3-pop') : ''),
    held: (st) => tileW(V.CARDS.held.name, `${cnt(st.sp.held)}${st.sp.total ? of(st.sp.total) : ''}`, st.sp.total ? gbar(st.sp.held, st.sp.total) : esc(st.spName)),
    week: (st, S, c, full) => {
      if (!full) return tileW(V.CARDS.week.name, cnt(st.weekStopped), 'blocked', coin('check', 'ink', 'm3-pop'));
      const d0 = st.week[0].day, d1 = st.week[6].day, same = new Date(d0).getMonth() === new Date(d1).getMonth();
      return card(V.CARDS.week.name, `<b>${st.weekStopped}</b> blocked`, `${coinDays(S, c)}
        <div class="m3-ch m3-foot"><div class="h3-lab m3-key">${st.weekOpened ? `<i></i>${st.weekOpened} opened` : ''}</div><div class="h3-lab">${short(d0)} – ${same ? new Date(d1).getDate() : short(d1)}</div></div>`, 'm3-wk');
    },
    byapp: (st, S, c, full) => {
      const top = st.sp.byApp[0];
      if (!full) return tileW(V.CARDS.byapp.name, top ? cnt(top[1]) : '0', top ? esc(top[0]) : 'Nothing yet', top ? appI(top[0], 30, 9) : '');
      return card(V.CARDS.byapp.name, esc(st.spName), top ? hbars(st.sp.byApp.slice(0, 4).map(([n, v]) => ({ lead: appI(n, 30, 9), n, v }))) : none);
    },
    bytime: (st, S, c, full) => {
      const top = st.sp.byTime[0];
      if (!full) return tileW(V.CARDS.bytime.name, top ? cnt(top.n) : '0', top ? `<span class="st-time">${esc(top.label)}</span>` : 'Nothing yet', top ? tile(top.icon, tcol(top.color), 'm3-t30') : '');
      return card(V.CARDS.bytime.name, esc(st.spName), top ? hbars(st.sp.byTime.slice(0, 4).map((x) => ({ lead: tile(x.icon, tcol(x.color), 'm3-t30'), n: x.label, v: x.n }))) : none);
    },
    alltime: (st) => {
      const t = (label, v) => `<div><div class="h3-lab">${label}</div><div class="v">${v}</div></div>`;
      const u = (s) => `<small>${s}</small>`;
      return card(V.CARDS.alltime.name, `Since ${short(st.first)}`, `<div class="m3-at">
        ${t('Blocked', cnt(st.all.stopped))}${t(V.CARDS.held.name, st.all.total ? `${cnt(st.all.held)}${u('of ' + st.all.total)}` : cnt(st.all.held))}
        ${t('Streak', `${V.flame(22)}${cnt(st.all.streak)}${u(st.all.streak === 1 ? 'day' : 'days')}`)}${t('Best Streak', `${cnt(st.all.best)}${u(st.all.best === 1 ? 'day' : 'days')}`)}</div>`);
    },
    month: (st) => {
      const miss = st.cal.filter((d) => d.st === 'miss').length;
      const cells = Array.from({ length: st.monthLead }, () => '<div></div>').concat(st.cal.map((d) => `<div class="c ${d.today ? 'today' : d.st === 'held' ? 'held' : d.st === 'miss' ? 'miss' : d.st === 'future' ? 'fut' : ''}"><span>${d.n}</span></div>`));
      return card(esc(st.monthName), miss ? `<span class="m3-key"><i class="ring"></i>${miss} missed</span>` : '',
        `<div class="m3-cal">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<div class="h">${x}</div>`).join('')}${cells.join('')}</div>`);
    },
    perweek: (st, S, c, full) => {
      const last = st.perWeek[2];
      if (!full) return tileW(V.CARDS.perweek.name, cnt(last.n), changeTxt(st) || 'Last 7 days');
      return card(V.CARDS.perweek.name, changeTxt(st), hbars(st.perWeek.map((w) => ({ n: w.label, v: w.n })), 2));
    },
    weekday: (st, S, c, full) => {
      const top = [...st.weekday].sort((a, b) => b.n - a.n)[0];
      if (!full) return tileW(V.CARDS.weekday.name, cnt(top.n), top.n ? L.WEEKDAYS[top.wd] : 'Nothing yet');
      const max = Math.max(1, top.n);
      return card(V.CARDS.weekday.name, 'All time', `<div class="m3-vb">${st.weekday.map((w, i) => `<div class="d"><span class="n">${w.n}</span><div class="m3-vbar m3-gy${top.n && w.wd === top.wd ? ' hi' : ''}" style="height:${Math.max(6, Math.round(76 * w.n / max))}px;--dl:${80 + i * 50}ms"></div><div class="lt${top.n && w.wd === top.wd ? ' on' : ''}">${w.letter}</div></div>`).join('')}</div>`);
    },
  };

  // Week / Month / All time (Dec 29; glass.js stretches the highlight): it drives these four cards, the rest keep their own spans
  const SPANS = [['week', 'Week'], ['month', 'Month'], ['all', 'All Time']], SPAN_CARDS = ['opens', 'held', 'byapp', 'bytime'];
  V.SPANS = SPANS.map((x) => x[0]); V.SPAN_CARDS = SPAN_CARDS;
  const withSpan = (st, k) => ({ ...st, sp: st.range[k], spName: k === 'week' ? 'Last 7 days' : k === 'all' ? `Since ${short(st.first)}` : st.monthName });
  const picker = (k) => {
    const i = V.SPANS.indexOf(k), row = (live) => `<div class="rg-l">${SPANS.map(([id, t], n) => (live ? `<div role="radio" aria-checked="${n === i}" data-act="range" data-arg="${id}">${t}</div>` : `<div>${t}</div>`)).join('')}</div>`;
    return `<div class="rg" role="radiogroup" aria-label="Time span" data-range data-noswipe style="--i:${i}">${row(true)}<i class="rg-sh" aria-hidden="true"></i><div class="rg-c" aria-hidden="true">${row(false)}</div></div>`;
  };

  // the cards on the page in order: all of them, or only some (a new span redraws just its four, app.js setRange)
  const spanOf = (ui) => (V.SPANS.includes(ui.range) ? ui.range : 'month');
  V.progCards = (S, ui, c, only) => {
    const st = withSpan(c.stats, spanOf(ui)), shown = S.cards.filter((x) => x.shown), lay = V.cardLayout(shown);
    return shown.map((x, i) => {
      if (only && !only.includes(x.id)) return '';
      const full = lay[i], two = V.CARDS[x.id].sizes.length > 1;
      const flip = two && V.cardLayout(shown.map((y) => (y === x ? { ...y, size: y.size === 'full' ? 'half' : 'full' } : y)))[i] !== full;
      const jd = ([...x.id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) % 32) / 100;
      return `<div class="pc${full ? ' full' : ''}" data-card="${x.id}" data-sig="${full ? 1 : 0}${flip ? 1 : 0}" style="--jd:-${jd.toFixed(2)}s"><div class="pc-j">${CARD[x.id](st, S, c, full)}
        <div class="pc-rm" data-act="card-hide" data-arg="${x.id}" aria-label="Hide ${esc(V.cardName(x.id))}">${V.ic('minus', 14, '', 3)}</div>${flip ? `<div class="pc-sz" data-act="card-size" data-noswipe data-arg="${x.id}" aria-label="${full ? 'Half' : 'Full'} width">${V.ic(full ? 'minimize-2' : 'maximize-2', 13, '', 2.5)}</div>` : ''}</div></div>`;
    }).join('');
  };
  SC.progress = (S, ui, c) => {
    const span = spanOf(ui), ed = !!ui.progEdit, shown = S.cards.filter((x) => x.shown), cards = V.progCards(S, ui, c);
    const first = !ui.progGrown; ui.progGrown = true;   // bars grow, coins pop and numbers count up on the first open only
    const x = (cls, act, arg, inner) => `<div class="press ${cls}" data-act="${act}"${arg ? ` data-arg="${arg}"` : ''}>${inner}</div>`;
    const add = (k) => x(`pg-add ${k}`, 'sheet', 'cards', `${ic('plus', 2.5)}Add`), rst = (k) => x(`pg-reset ${k}`, 'cards-reset-ask', '', `${ic('rotate-ccw', 2.5)}Reset`), done = (k) => x(`pg-done ${k}`, 'prog-done', '', 'Done');
    return `<div class="scr prog m3 k3d${ed ? ' editing' : ''}">
      <div class="page scroll${first ? ' m3-first' : ' nogrow'}" data-keep="progress" data-nav style="position:absolute;inset:0"><div style="position:relative;padding-top:var(--top);padding-bottom:calc(var(--home) + 120px)">
        <div class="pg-head m3-pghead">${head('Your', 'Progress', `<div class="press pg-edit h3-glass" data-act="prog-edit">Edit</div>`)}${add('pg-x')}${rst('pg-x')}${done('pg-x')}</div>
        ${shown.some((x) => SPAN_CARDS.includes(x.id)) ? picker(span) : ''}<div class="m3-cards" data-cards>${cards || '<p class="h3-lab m3-empty">No cards shown</p>'}</div>
      </div></div>
      <div class="navbar"><div>Progress</div>${add('pg-nb')}${rst('pg-nb')}${done('pg-nb')}</div><div class="status abs"></div>${tabs('progress')}</div>`;
  };

  // ================================================================ Settings
  const sr = (lead, t, end, act, arg, extra = '', cls = '') => `<div class="m3-sr ${cls}"${act ? ` data-act="${act}"` : ''}${arg != null ? ` data-arg="${esc(arg)}"` : ''}>${lead}<div class="t">${t}</div>${end != null ? `<div class="e">${end}${act ? chev : ''}</div>` : ''}${extra}</div>`;
  const grp = (label, rows, anchor = '') => `<div class="m3-grp h3-lab"${anchor ? ` data-anchor="${anchor}"` : ''}>${label}</div><div class="m3-sg h3-glass">${rows}</div>`;
  const sw = (on, act, arg) => `<div class="sw m3-sw${on ? ' on' : ''}"${act ? ` data-act="${act}"` : ''}${arg != null ? ` data-arg="${esc(arg)}"` : ''}></div>`;   // the app's iOS switch (app.css .ios .sw)
  const dot = (on) => `<i class="m3-dot${on ? '' : ' off'}"></i>${on ? 'On' : 'Off'}`;
  // the membership card's foot: when it renews (or the trial ends) and since when
  const planFoot = (S) => {
    const p = S.plan; if (!p) return null;
    const line = (V.planLine(S).split(' · ')[1] || '').replace(/([A-Z][a-z]+) (\d+)$/, (m, mo, d) => `${mo.slice(0, 3)} ${d}`);   // "trial ends Dec 19" / "renews Dec 19, 2027"
    return [line.charAt(0).toUpperCase() + line.slice(1), `Member since ${short(p.start)}`];
  };
  const member = (S, act) => {
    const p = S.plan, f = planFoot(S);
    return `<div class="m3-member${act ? ' press' : ''}${f ? '' : ' nofoot'}"${act ? ` data-act="${act}"` : ''}><div class="r1"><span class="crown">${ic('crown', 2.2)}</span><div><div class="n">Later Pro</div><div class="s">${p ? (p.kind === 'monthly' ? 'Monthly Plan' : 'Yearly Plan') : 'No Plan'}</div></div>${act ? chev : ''}</div>
      ${f ? `<div class="perf"></div><div class="r2"><span>${f[0]}</span><span>${f[1]}</span></div>` : ''}</div>`;
  };

  SC.settings = (S) => {
    const T = (i, c) => tile(i, c, 'm3-t30');
    const times = S.times.filter((t) => t.picked).map((t) => {
      const days = L.fmtDays(t.days);
      return `<div class="m3-sr two${V.NEW3.lit && !t.on ? ' dim' : ''}" data-act="edit-time-set" data-arg="${t.id}" data-hold="${t.id}">${V.NEW3.lit ? lamp(t) : T(t.icon, tcol(t.color))}<div class="t"><div class="t-n">${esc(t.name)}</div><div class="s h3-lab"><span class="s-time">${L.fmtRange(t.from, t.to)}</span>${days === 'Every day' ? '' : `<span class="s-days"><span class="s-dot">&nbsp;· </span>${days}</span>`}</div></div>${sw(t.on, 'toggle-on', t.id)}</div>`;
    }).join('');
    const apps = S.apps;
    const logos = apps.slice(0, 3).map((a) => appI(a, 32, 9)).join('') + (apps.length > 3 ? `<span class="more">+${apps.length - 3}</span>` : '');
    const theme = { auto: 'Auto', light: 'Light', dark: 'Dark' }[S.theme] || 'Auto';
    return `<div class="scr set m3 k3d">
      <div class="page scroll" data-keep="settings" data-nav style="position:absolute;inset:0"><div style="position:relative;padding-top:var(--top);padding-bottom:calc(var(--home) + 124px)">
        ${head('Your', 'Settings')}
        ${member(S, 'plan')}
        ${grp('Snack Times', `${times}${sr(T('plus', 'var(--green)'), 'Add Snack Time', null, 'add-time')}`)}
        ${grp('Locked Apps', `<div class="m3-sr" data-act="edit-apps">${apps.length ? `<div class="m3-logos">${logos}</div>` : T('plus', 'var(--green)')}<div class="t">${apps.length ? `${apps.length} app${apps.length === 1 ? '' : 's'}` : 'Pick Apps'}</div><div class="e">Edit${chev}</div></div>`)}
        ${grp('When An App Is Locked', sr(T(S.instead.icon, V.insteadCol(S.instead)), 'Do Instead', `<span class="end-v">${esc(S.instead.name)}</span>`, 'instead-set') + sr(T('hourglass', 'var(--indigo)'), 'Wait Time', V.waitShort(S.waitSec), 'sheet', 'wait'), 's2')}
        ${grp('App', sr(T('smartphone', 'var(--purple)'), 'Screen Time', `<span class="m3-on">${dot(S.screenTime)}</span>`, 'sheet', 'screentime') + sr(T('bell', 'var(--blue)'), 'Reminder', S.headsUp ? S.headsUp + ' min' : 'Off', 'sheet', 'heads') + sr(T('chart-column', 'var(--navy)'), 'Edit Progress', '', 'prog-edit-open'))}
        ${grp('Plan', sr(T('crown', 'var(--gold)'), 'Manage Plan', S.plan && S.plan.kind === 'monthly' ? 'Monthly' : 'Yearly', 'plan') + sr(T('rotate-ccw', 'var(--gray)'), 'Restore Purchases', '', 'restore-set'))}
        ${grp('Help', sr(T('message-circle', 'var(--green)'), 'Contact Us', '', 'help', 'Opens Mail') + sr(T('shield', 'var(--blue)'), 'Privacy', '', 'go', 'privacy') + sr(T('book-open', 'var(--gray)'), 'Terms', '', 'go', 'terms') + sr(T('info', 'var(--gray)'), 'Licenses', '', 'go', 'licenses') + sr(T('life-buoy', 'var(--teal, var(--blue))'), 'Eating Support', '', 'go', 'eathelp') + sr(T('flag', 'var(--gray)'), 'Report A Problem', '', 'go', 'report'))}
        ${grp('Prototype', `${V.owner ? sr(T('inbox', 'var(--blue)'), 'Reports', '', 'open-reports') : ''}${sr(T('play', 'var(--green)'), 'Open A Locked App', '', 'sheet', 'try')}${sr(T('bell', 'var(--blue)'), 'Show Reminder', null, 'demo-heads')}${sr(T('chart-column', 'var(--cyan)'), 'Sample History', null, 'demo-sample', null, sw(S.sample))}${sr(T('sun-moon', 'var(--blue)'), 'Appearance', theme, 'sheet', 'theme')}${sr(T('log-out', 'var(--red)'), 'Log Out', null, 'wipe-ask', null, '', 'danger')}`)}
        <p class="h3-lab m3-ver">Version 1.0</p>
      </div></div>
      <div class="navbar"><div>Settings</div></div><div class="status abs"></div>${tabs('settings')}</div>`;
  };

  // ================================================================ sheets (app.js renderSheet hands over the kind and S with SHEETS[kind]())
  const COOKIE = '<path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/>';   // Later's mark (lucide cookie, ISC)
  const raw = (p, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const tick = `<i class="m3-tick">${ic('check', 3)}</i>`;
  const LEAD = { wait: ['hourglass', 'var(--indigo)'], heads: ['bell', 'var(--blue)'], theme: ['sun-moon', 'var(--blue)'], screentime: ['smartphone', 'var(--purple)'], lock: ['lock', 'var(--navy)'], try: ['play', 'var(--green)'], cards: ['chart-column', 'var(--navy)'] };
  const TITLE = { heads: 'Reminder', plan: 'Your Plan', wait: 'Wait Time', try: 'Open An App' };   // short: a sheet title never gets the "…"
  const SUB = { screentime: 'Your activity stays on your phone.', plan: '', theme: '' };
  // 2 x 2 choices: the number big, its unit small; the picked one ringed with a glossy tick
  const choices = (rows, act) => `<div class="m3-ch4">${rows.map((r) => {
    const m = /^(\d+)\s+min/.exec(r.label), v = m ? m[1] : r.label;
    return `<div class="m3-cho press${r.check ? ' on' : ''}" data-act="${act}" data-arg="${r.arg}"><div class="v">${v}${m ? '<small>min</small>' : ''}</div>${r.check ? tick : ''}</div>`;
  }).join('')}</div>`;
  const rowsOf = (rows) => `<div class="m3-sg m3-in">${rows.map((r) => `<div class="m3-sr${r.danger ? ' danger' : ''}"${r.act ? ` data-act="${r.act}"` : ''}${r.arg != null ? ` data-arg="${esc(r.arg)}"` : ''}>${r.icon ? tile(r.icon, r.c || 'var(--gray)', 'm3-t30') : ''}${r.app ? appI(r.app, 30, 8, true) : ''}<div class="t">${r.label}${r.sub ? `<div class="s h3-lab">${r.sub}</div>` : ''}</div>${r.end != null ? `<div class="e">${r.end}</div>` : ''}${r.check ? tick : ''}</div>`).join('')}</div>`;
  const mini = (k) => `<div class="m3-mini"><i class="isl"></i><div class="s ${k}"><i class="k"></i><i class="c"></i><i class="c"></i><i></i></div></div>`;
  const BODY = {
    wait: (sh, S) => (V.NEW3.slider ? V.waitSlider(S.waitSec / 60) : choices(sh.rows, 'set-wait')),
    heads: (sh, S) => {
      const n = S.headsUp, what = S.apps.length === 1 ? `${esc(S.apps[0])} locks` : 'Food apps lock';
      return `${choices(sh.rows, 'set-heads')}<div class="m3-ban${n ? '' : ' off'}"><div class="mk">${raw(COOKIE, 2)}</div><div style="flex:1;min-width:0"><div class="bt">Later<span>now</span></div><div class="bb">${n ? `${what} in ${n}&nbsp;min` : 'No reminder'}</div></div></div>`;
    },
    theme: (sh, S) => `<div class="m3-thm">${[['auto', 'a', 'Auto'], ['light', 'l', 'Light'], ['dark', 'd', 'Dark']].map(([k, m, t]) => `<div class="o press${S.theme === k ? ' on' : ''}" data-act="set-theme" data-arg="${k}">${mini(m)}<div class="t">${t}</div></div>`).join('')}</div>`,
    screentime: (sh, S) => `<div class="m3-pair"><div class="appic later">${raw(COOKIE, 2)}</div><div class="joint${S.screenTime ? '' : ' off'}"><i></i><span>${ic(S.screenTime ? 'check' : 'x', 3)}</span><i></i></div><div class="appic st">${ic('hourglass', 2.2)}</div></div>
      ${rowsOf([{ label: 'Access', end: `<span class="m3-on">${dot(S.screenTime)}</span>` }, { label: 'Open iPhone Settings', act: 'help', arg: 'Opens iPhone Settings', end: chev }])}`,
    plan: (sh, S) => `<div class="m3-shmem">${member(S)}</div>${rowsOf(sh.rows.filter((r) => r.label === 'Price' && r.end))}`,
  };
  V.sheet = (sh) => {
    const S = sh.S, k = sh.kind, lead = LEAD[k];
    const body = S && BODY[k] ? BODY[k](sh, S) : (sh.rows && sh.rows.length ? rowsOf(sh.rows) : '');
    const sub = k in SUB ? SUB[k] : sh.sub;
    return `<div class="scrim m3-scrim" data-act="sheet-close"></div><div class="sheet m3-sheet k3d" data-sheet="${esc(k || '')}"><div class="grab"></div>
      <div class="sh-head">${lead ? tile(lead[0], lead[1], 'm3-t36') : ''}<div class="h">${TITLE[k] || sh.title}</div><div class="done press" data-act="sheet-close">Done</div></div>
      ${sub ? `<div class="sh-sub">${sub}</div>` : ''}
      <div class="sh-body">${body}${sh.btn ? `<div class="m3-btnw"><div class="btn" data-act="${sh.btn.act}"${sh.btn.arg != null ? ` data-arg="${esc(sh.btn.arg)}"` : ''}>${sh.btn.label}</div></div>` : ''}</div></div>`;
  };

  // ================================================================ mount: on the first open the bars grow and the numbers count up
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  V.more3dMount = (root) => {
    const scr = root && root.matches && root.matches('.scr.m3') ? root : root && root.querySelector && root.querySelector('.scr.m3');
    if (!scr || scr.closest('.mirror')) return;
    const pg = scr.querySelector('.page.m3-first'); if (!pg) return;
    if (reduced()) { pg.classList.replace('m3-first', 'nogrow'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => pg.classList.add('m3-go')));
    const els = [...pg.querySelectorAll('[data-m3count]')];
    els.forEach((el) => { el.textContent = '0'; });
    let t0 = null; const step = (t) => {   /* the clock starts on the first frame drawn, so a slow first paint can't eat the count */
      if (t0 === null) t0 = t + 250;
      const q = Math.min(1, Math.max(0, (t - t0) / 700)), e = 1 - Math.pow(1 - q, 3);
      els.forEach((el) => { const x = String(Math.round(+el.dataset.m3count * e)); if (el.textContent !== x) el.textContent = x; });
      if (q < 1 && scr.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
})(window.V = window.V || {});
