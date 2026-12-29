/* Later app: the 3D style onboarding and paywall (r52, Dec 16; 2ND CLAUDE). Each page is the board's own 390 x 844 layout
   (screens/3d: index.html, onb2.html, paywall.html, paywall2.html; design A, board v 1797399560-080f) drawn in a fixed canvas
   (.o-cv) that app.js scales to the phone (--o3k). The data-act hooks are the app's own, so app.js runs them as before.
   Edit, Apps and Instead are the 3D pages, in onboarding and after setup (r55, Dec 17: the old app pages are gone; after
   setup Delete is a trash button). Styles: onb3d.css. */
(function (V) {
  'use strict';
  const L = window.L, SC = V.screens, esc = V.esc;
  const ic = (n, sw = 2) => V.svg(n, sw);
  const raw = (p, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const LINK = '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>';   // lucide link (ISC)
  const UP = '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>';   // lucide arrow-up (ISC)
  // the food apps are our own tiles (V.appArt), never a company's logo (Dec 17)
  const app = (n, s, r, hide) => V.appArt(n, 'o-app', `width:${s}px;height:${s}px;border-radius:${r}px`, hide ? 'aria-hidden="true"' : `role="img" aria-label="${esc(n)}"`);
  // How it works 3 shows one example app as our food tile (no logos, no names: Kyson, Dec 17). The picture styles (3D, cute,
  // asleep) were tried on the board the same night and turned down ("even worse"), so only the icon tiles are left
  const HOW_C = [['hamburger', 'blue'], ['pizza', 'orange'], ['sandwich', 'pink'], ['drumstick', 'gold'], ['cup-soda', 'teal'], ['ice-cream-cone', 'indigo']];
  const food = (i, cls, attrs = 'aria-hidden="true"', inner = '') => V.art(HOW_C[i][0], HOW_C[i][1], cls, '', attrs, inner);
  const col = (c) => (c && c !== 'sub' ? `var(--${c})` : 'var(--gray)');
  const tile = (i, c) => `<div class="o-tile" style="--c:${c}">${ic(i)}</div>`;   // onb2 rows (light: colour tile, white glyph; dark: black tile, coloured glyph)
  const tl = (i, c) => `<span class="o-tl" style="--c:${c}">${ic(i, 2.2)}</span>`;   // index.html rows
  const chev = ic('chevron-right', 2.2).replace('<svg', '<svg class="o-chev"');
  const btn = (label, act, arg = '', cls = '') => `<div class="btn ${cls}" data-act="${act}"${arg !== '' ? ` data-arg="${esc(arg)}"` : ''}>${label}</div>`;
  const foot = (inner, cls = '') => `<div class="o-foot ${cls}">${inner}</div>`;
  // a page without a subline gets the bigger heading (Kyson, Dec 17: how1, how3, science, like Welcome)
  const head = (a, b, sub) => `<div class="o-head"><h1 class="o-h1${sub ? '' : ' o-hbig'}">${a}<span class="o-m">${b}</span></h1>${sub ? `<p class="o-subl">${sub}</p>` : ''}</div>`;
  const page = (cls, inner) => `<div class="scr o3d ${cls}"><div class="o-cv">${inner}</div></div>`;
  // the 7-segment bar: lit = ceil(pct x 7 / 100). It draws what was lit on the last page; mount (V.o3dMount) lights the rest
  const nSeg = (pct) => Math.ceil(pct * 7 / 100);
  const seg = (ui, pct) => { const was = nSeg(ui.lastPct || 0); return `<div class="o-seg" data-seg="${pct}">${Array.from({ length: 7 }, (_, i) => `<i${i < was ? ' class="on now"' : ''}></i>`).join('')}</div>`; };
  const top = (ui, pct, right = '') => `<div class="o-top"><div class="back" data-act="back" aria-label="Back">${ic('arrow-left', 2.2)}</div>${pct != null ? seg(ui, pct) : '<div style="flex:1"></div>'}${right}</div>`;
  // index.html's pages: the heading, a body centred between it and the button, Continue
  const pg = (ui, pct, h, sub, body, cta, bodyCls = '', keep = '') => `${top(ui, pct)}<div class="o-pg">${head(h[0], h[1], sub)}<div class="o-body ${bodyCls}"${keep ? ` data-keep="${keep}"` : ''}>${body}</div></div>${foot(cta)}`;
  // a time without ":00" ("9 PM", "6:15 PM"), as on the board
  const clock = (m) => L.fmtTime(m);
  const longDate = (t) => L.fmtDate(t);   // "December 18"
  // the day as a bar: each snack time's piece in its colour (one past midnight splits in two)
  const pieces = (times) => times.flatMap((t) => (t.to > t.from ? [[t.from, t.to]] : [[t.from, 1440], [0, t.to]]).filter(([a, b]) => b > a).map(([a, b]) => [a, b, col(t.color)]));
  const HRS = [['12 AM', 0], ['6 AM', 25], ['12 PM', 50], ['6 PM', 75]];

  // ================================================================ launch screen (on every open): the wordmark lands, then fades into the page
  // it stays until the first page's pictures are ready (ready: a promise), so nothing pops in behind it (Kyson, Dec 17); 1.4 s at least, 3.5 s at most.
  // Dec 23: index.html has it from the first frame (a slow first visit showed nothing for seconds), and it never lifts before the
  // first page is drawn (shown: a promise), so a slow phone never sees a blank page between the two
  V.o3dSplash = (layer, ready, shown) => {
    let el = layer.querySelector('.o-splash');
    if (!el) { el = document.createElement('div'); el.className = 'o-splash'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="o-wm-pos"><div class="o-wm">Later</div></div>'; layer.appendChild(el); }
    const t0 = Date.now(), cap = new Promise((ok) => setTimeout(ok, 3500));
    Promise.all([Promise.race([ready || Promise.resolve(), cap]), shown || Promise.resolve()]).then(() => setTimeout(() => { el.classList.add('go'); setTimeout(() => el.remove(), 320); }, Math.max(0, 1400 - (Date.now() - t0))));
  };

  // ================================================================ O1 Welcome (welcome-a)
  const HERO = [['soda', 284, 74, 96, 12, 0, -1.2], ['chip', 4, 112, 150, 9, 0, -3.1], ['gummy', 160, 64, 46, -14, 1.5, -0.4], ['donut', 112, 150, 186, -9, 0, -2.2],
    ['fries', 36, 288, 112, -11, 0, -4.0], ['cookie', 236, 306, 124, 10, 0, -0.9], ['chip', 320, 404, 48, -24, 1.5, -2.7]];
  const place = ([k, x, y, w, r, b, d]) => `<i class="o-shadow o-fl-sh" style="left:${x + w * 0.18}px;top:${y + w * 0.95 + 26}px;width:${w * 0.64}px;height:${Math.max(8, w * 0.12)}px;animation-delay:${d}s;${b ? 'opacity:.5' : ''}"></i>
    <div class="o-fl" style="left:${x}px;top:${y}px;width:${w}px;animation-delay:${d}s"><img src="img/snack-${k}.webp" alt="" style="width:100%;transform:rotate(${r}deg);${b ? `filter:blur(${b}px)` : ''}"></div>`;
  SC.welcome = () => page('o-welcome', `${HERO.map(place).join('')}

    <div class="o-w-low"><h1 class="o-h1">Snack less<span class="o-m">without trying harder.</span></h1>
      ${btn('Get Started', 'go', 'how1')}</div>`);

  // ================================================================ O2 How it works 1: Today as a bar, then the three preset times
  SC.how1 = (S, ui) => page('o-how1', pg(ui, 14, ['Pick Your', 'Snack Times'], '', `
    <div class="o-card3" style="padding:18px 20px 14px"><div class="o-c-h">Today</div>
      <div class="o-daybar">${pieces(V.PRESETS).map(([a, b, c]) => `<i style="left:${a / 14.4}%;width:${(b - a) / 14.4}%;--c:${c}"></i>`).join('')}</div>
      <div class="o-dayl o-lab">${HRS.map(([t, x]) => `<span style="left:${x}%">${t}</span>`).join('')}</div></div>
    <div class="o-card3">${V.PRESETS.map((t) => `<div class="o-row3">${tl(t.icon, col(t.color))}<div class="o-n">${t.name}</div><div class="o-v">${L.fmtRange(t.from, t.to)}</div></div>`).join('')}</div>`,
  btn('Continue', 'go', 'how2')));

  // ================================================================ O3 How it works 2: drag the time; from 6 PM the apps lock one by one (app.js mountTime)
  // How it works 2 (Kyson, Dec 18): the app names as even pills (no pictures: logos aren't allowed and the food art didn't work).
  // V.HOW2_LAYOUT 'chips' (live) or 'grid' (the old food tiles). V.HOW2_AUTO (live): no slider; the clock says 6:00 PM and the
  // moment the page opens the pills press down and lock one after another, once, and stay locked (app.js playHow2; Kyson on
  // his iPhone, Dec 23). Continue waits until they've all locked; coming back shows them locked (ui.how2Seen)
  V.HOW2_LAYOUT = 'chips';
  V.HOW2_AUTO = true;
  const HOW2_NAMES = ['DoorDash', 'Uber Eats', 'Grubhub', 'Instacart', 'Gopuff', "Domino's"];
  // the self-playing one: the first n are drawn locked already, without the press (o-was), and it carries on from there
  const lk2 = (t, i, n) => `o-lk${V.HOW2_AUTO ? (i < n ? ' locked o-shut' : '') : t >= V.how2At(i) ? ' locked' : ''}`;
  const how2Top = (t, k) => (V.HOW2_LAYOUT === 'chips'
    ? `<div class="o-card3 o-nchips" role="img" aria-label="Food apps: ${HOW2_NAMES.join(', ')}">${HOW2_NAMES.map((n, i) => `<div class="${lk2(t, i, k)} o-npill"><span>${ic('lock-open', 2.6)}${esc(n)}</span><span class="o-pl" aria-hidden="true">${ic('lock', 2.6)}${esc(n)}</span></div>`).join('')}</div>`
    : `<div class="o-card3 o-grid6" role="img" aria-label="Food apps">${[0, 1, 2, 3, 4, 5].map((i) => `<div class="${lk2(t, i, k)}">${food(i, 'o-appi')}<b>${ic('lock', 2.6)}</b></div>`).join('')}</div>`);
  SC.how2 = (S, ui) => {
    const H = V.HOW2;
    const t = ui.how2 ?? H.start, P = V.how2Pos((t - H.from) / (H.to - H.from));
    const k = ui.how2Seen ? HOW2_NAMES.length : ui.how2N || 0;   // how many have locked so far
    return page('o-how2', pg(ui, 28, ['Food Apps', 'Get Locked'], '', `
      ${how2Top(t, k)}
      ${V.HOW2_AUTO ? `<div class="o-card3 o-tcard o-auto${k ? ' on' : ''}" data-how2auto><div class="o-ttop"><div class="o-tbig o-tick" role="img" aria-label="${L.fmtTime(H.lock, true)}"><div aria-hidden="true"><span>${L.fmtTime(H.lock - 1, true).split(/\s/)[0]}</span><span>${L.fmtTime(H.lock, true).split(/\s/)[0]}</span></div>${L.fmtTime(H.lock, true).split(/\s/)[1]}</div>
          <div class="o-state"><span class="o-pill3 o-st-open">${ic('lock-open', 2.4)}Open</span><span class="o-pill3 o-st-lock">${ic('lock', 2.4)}Locked</span></div></div></div>` : `<div class="o-card3 o-tcard${t >= H.lock ? ' on' : ''}" data-tslide data-noswipe>
        <div class="o-ttop"><div class="o-tbig" data-live="tnow">${L.fmtTime(t, true)}</div>
          <div class="o-state"><span class="o-pill3 o-st-open">${ic('lock-open', 2.4)}Open</span><span class="o-pill3 o-st-lock">${ic('lock', 2.4)}Locked</span></div></div>
        <div class="o-trk"><i class="o-clip"><i class="o-fill" data-fill style="transform:${P.fill}"></i></i><div class="o-rail" data-rail style="transform:${P.rail}"><div class="o-knob" data-knob></div></div></div>
        <div class="o-tl3 o-lab"><span style="left:0">${clock(H.from)}</span><span style="left:${P.lock}"><b>${ic('lock', 2.4)}${clock(H.lock)}</b></span><span style="left:100%">${clock(H.to)}</span></div>
      </div>`}`, btn('Continue', 'go', 'how3', V.HOW2_AUTO && !ui.how2Seen ? 'off' : '')));
  };

  // ================================================================ O4 How it works 3: the wait. A phone with the shiny padlock, then the three steps.
  // Kyson on his iPhone (Dec 23): no burger anywhere on the page, so the phone shows the locked and wait pages' padlock (no
  // badge) in the 62 px slot the food tile had, and the third step is a green open lock
  // The story plays by itself (app.js playDemo, data-step 0..5): the steps tick off in turn, the wait counts down on step 2
  SC.how3 = (S, ui) => {
    const now = L.at(L.dayStart(Date.now()), 912), opens = now + S.waitSec * 1000;   // the demo's "now" is 3:12 PM
    const done = `<span class="o-done">${ic('check', 3.2)}</span>`;
    return page('o-how3', pg(ui, 42, ['Wait To', 'Unlock Apps'], '', `<div class="o-d3" data-step="0" style="display:contents">
      <div class="o-phw"><div class="o-phone3"><div class="o-scr3"><i class="o-isl3"></i>
        <div class="o-pad3" role="img" aria-label="Locked app"><img class="l" src="img/tiles/hero-pad-pink-light.webp" alt="" draggable="false"><img class="d" src="img/tiles/hero-pad-indigo-dark.webp" alt="" draggable="false"></div>
        <div class="o-big" data-live="d3left">${V.mm(S.waitSec)}</div><div class="o-cap">The app opens at ${L.fmtClock(opens)}</div></div></div></div>
      <div class="o-card3 o-steps"><div>${tl('lock', 'var(--orange)')}${done}<div class="o-n">Tap A<br>Locked App</div></div>
        <div>${tl('hourglass', 'var(--indigo)')}${done}<div class="o-n">Wait<br>${V.cap(V.waitLong(S.waitSec))}</div></div>
        <div>${tl('lock-open', 'var(--green)')}${done}<div class="o-n">App<br>Opens</div></div></div>
    </div>`, btn('Continue', 'go', 'science')));
  };
  // the wait counts down while step 2 plays (as long as that step lasts); app.js playDemo calls this on each step
  V.onDemoStep = (box, n) => {
    const big = box.querySelector('[data-live="d3left"]'); if (!big) return;
    const S = window.__later && window.__later.S, sec = (S && S.waitSec) || 300;
    cancelAnimationFrame(box._raf);
    if (n === 0 || n === 1) { big.textContent = V.mm(sec); return; }
    if (n !== 2) { big.textContent = V.mm(0); return; }
    const t0 = performance.now(), ms = V.D3_MS[2];
    const f = () => {
      if (!box.isConnected) return;
      const k = Math.min(1, (performance.now() - t0) / ms); big.textContent = V.mm(Math.ceil(sec * (1 - k)));
      if (k < 1) box._raf = requestAnimationFrame(f);
    };
    box._raf = requestAnimationFrame(f);
  };

  // ================================================================ O5 The science (Grüning et al., PNAS 2023, the "one sec" app: 280 people, 6 weeks,
  // mostly social media apps). Kyson: every stat legit, so only numbers the paper prints: "highest in the first week (166 initial app opening attempts
  // per user on average) and lowest in the last week (105 initial openings)", "reduction by 37%". Dec 29: it was 100% to 43%, from the paper's 57%
  // fewer opens, but the paper never says what that 57% is measured against, so those two bars weren't its numbers.
  // The graph: a bar per week lying down, those two points only. Week 1 full (166), week 6 at 105 / 166 = 63.3% with the 37% that went
  // dashed beside it; the bars grow in from the left, then the dashed part fades in. Kyson's pick (B) of the Dec 24 versions on the
  // board ("more of a visual demonstration and less reading"); the other four are in git (e2f23bd).
  const MINUS = '\u2212';
  const sciChart = () => `<div class="o-sb">
        <div><div class="o-sb-h o-lab"><span>Week 1</span><b>166</b></div><div class="o-sb-t"><i class="o-sb-bar" style="width:100%"></i></div></div>
        <div><div class="o-sb-h o-lab"><span class="on">Week 6</span><b>105</b></div><div class="o-sb-t"><i class="o-sb-bar o-last" style="width:63.3%"></i><i class="o-sb-cut"><span>${MINUS}37%</span></i></div></div></div>`;
  SC.science = (S, ui) => page('o-science', pg(ui, 57, ['What The', 'Research Says'], '', `
      <div class="o-card3 o-scard"><div class="o-c-h">Tries To Open An App</div><div class="o-sval">37%<span>fewer</span></div>
        ${sciChart()}</div>
      <p class="o-lab o-src">Study of another app, one sec, with 280 people,<br>mostly on social media. <a href="https://doi.org/10.1073/pnas.2213114120" target="_blank" rel="noopener">Grüning et al., PNAS, 2023</a></p>`, btn('Continue', 'go', 'times')));

  // ================================================================ O6 When you order: the snack times (pick all that apply), Custom last
  SC.times = (S, ui) => {
    const any = S.times.some((t) => t.picked);
    const rows = S.times.map((t) => { const days = L.fmtDays(t.days);
      return `<div class="o-iopt${t.picked ? ' on' : ''}" data-act="toggle-time" data-arg="${t.id}">${tl(t.icon, col(t.color))}<div style="min-width:0"><div class="o-t">${esc(t.name)}</div><div class="o-s">${L.fmtRange(t.from, t.to)}${days === 'Every day' ? '' : ` · ${days}`}</div></div><div class="tick">${t.picked ? V.ic('check', 14) : ''}</div></div>`; }).join('');
    return page('o-times', pg(ui, 71, ['When You', 'Get Cravings'], 'Pick all that apply.', `<div class="o-iopts">${rows}
      <div class="o-iopt" data-act="new-time">${tl('plus', 'var(--gray)')}<div><div class="o-t">Custom</div><div class="o-s">Any time, any days</div></div><div class="tick"></div></div></div>`,
    btn('Continue', 'times-next', '', any ? '' : 'off'), 'o-scroll', 'times'));
  };

  // ================================================================ O8 Edit snack time: From / To, the wheel (app.js mountWheel), Days, the note.
  // In onboarding each picked time comes up in turn (params.seq); the draft rides in params, so Back shows the one before
  const edit3 = (S, ui) => {
    const d = ui.params.draft || ui.draft, ctx = ui.params.ctx, end = d === ui.draft ? ui.end || 'from' : 'from';
    const existing = ctx === 'set' && S.times.some((t) => t.id === d.id && t.picked);
    const del = existing ? `<div class="o-del o-rnd" data-act="delete-time" aria-label="Delete">${ic('trash-2', 2.2)}</div>` : '';
    return page(`o-edit${S.stage === 'app' ? ' o-set' : ''}`, `${top(ui, ctx === 'onb' ? 80 : null, del)}<div class="o-col">${head(esc(V.cap(d.name)), 'Snack Time', 'Apps lock between these times.')}
      <div class="o-ends">${['from', 'to'].map((k) => `<div class="o-end o-glass when${end === k ? ' on' : ''}" data-act="pick-end" data-arg="${k}"><div class="o-l">${k === 'from' ? 'From' : 'To'}</div><div class="o-v" data-live="${k}">${L.fmtTime(d[k], true)}</div></div>`).join('')}</div>
      <div class="o-wheel o-glass"><div class="o-band"></div><div class="cols" data-wheel></div></div>
      <div class="o-days o-glass"><div class="o-dtop" data-act="days"><div class="o-l">Days</div><div class="o-v"><span data-live="days">${L.fmtDays(d.days)}</span>${ic('chevron-right', 2.2)}</div></div>
        <div class="o-chips">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => `<i class="${d.days.includes(i) ? 'on' : ''}" data-act="day-toggle" data-arg="${i}">${x}</i>`).join('')}</div></div>
      <p class="o-note" data-live="note">${V.timeNote(d, S)}</p>
    </div>${foot(btn('Save', 'save-time', '', V.timeBad(d, S) ? 'off' : ''))}`);
  };
  SC.edit = edit3;

  // ================================================================ O9 Instead: each option's own icon and colour; "Type your own" last
  const instead3 = (S, ui) => {
    const cur = ui.draftInstead, ctx = ui.params.ctx, own = cur && cur.own;
    const rows = V.INSTEAD.map((x, i) => `<div class="o-opt o-glass o-hide-off${cur && !own && cur.name === x.name ? ' on' : ''}" data-act="pick-instead" data-arg="${i}">${tile(x.icon, `var(--${x.color})`)}<div class="o-t">${x.name}</div><div class="tick">${V.ic('check', 14)}</div></div>`).join('');
    return page(`o-instead${S.stage === 'app' ? ' o-set' : ''}`, `${top(ui, ctx === 'onb' ? 83 : null)}<div class="o-col">${head('What To', 'Do Instead', 'Shown when an app is locked.')}
      <div class="o-body2 o-opts">${rows}<div class="o-opt o-glass o-hide-off own${own ? ' on' : ''}" data-act="pick-own"><div class="o-tile o-ink">${ic('pencil')}</div><input class="o-pht" data-own data-max="26" placeholder="Type your own" value="${esc((ui.ownDraft ?? S.ownText) || '')}" enterkeyhint="done" autocomplete="off"><div class="tick">${V.ic('check', 14)}</div></div></div>
    </div>${foot(btn(ctx === 'onb' ? 'Continue' : 'Save', 'instead-save', '', cur && cur.name ? '' : 'off'))}`);
  };
  SC.instead = instead3;

  // a glossy iPhone (titanium frame, black bezel, the island, a glare), fading out at the bottom; the flat UI sits over it
  const phone = (y, inner) => `<div class="o-pw" style="top:${y}px"><div class="o-phone"><div class="o-scr"><i class="o-island"></i>${inner}</div></div></div>`;
  const alert = (y, title, body, btns, arrowAt) => `<div class="o-over" style="top:${y}px"><div class="o-alert o-glass"><div class="o-at">${title}</div><div class="o-ab">${body}</div>
      <div class="o-abs">${btns.map(([t, act, pref]) => `<div class="ia-btn${pref ? ' pref' : ''}" data-act="${act}">${t}</div>`).join('')}</div></div>
    <div class="o-arrow">${[0, 1].map((k) => (k === arrowAt ? `<span style="display:grid">${raw(UP, 2.4)}</span>` : '<span></span>')).join('')}</div></div>`;

  // ================================================================ O10 Screen Time: Later joined to iOS Screen Time, then the iOS alert (its buttons are the page's only controls)
  SC.screentime = (S, ui) => page('o-st', `${top(ui, 85)}<div class="o-col">${head('Allow', 'Screen Time', 'Needed to lock apps.')}</div>
    ${phone(274, `<i class="o-stglow"></i><div class="o-pair"><div class="o-ai"><div class="o-appic o-later">${ic('cookie', 2)}</div><span>Later</span></div><div class="o-joint"><i></i><span class="o-glass">${raw(LINK, 2.2)}</span><i></i></div><div class="o-ai"><div class="o-appic o-stt">${ic('hourglass', 2.2)}</div><span>Screen Time</span></div></div>`)}
    ${alert(482, '“Later” Would Like to Access Screen Time', 'Providing “Later” access to Screen Time may allow it to see your activity data, restrict content, and limit the usage of apps and websites.', [['Continue', 'st-allow', true], ['Don’t Allow', 'st-deny']], 0)}`);

  // ================================================================ O11 Apps to lock: real App Store icons
  const apps3 = (S, ui) => {
    const sel = ui.draftApps, ctx = ui.params.ctx;
    const rows = Object.keys(V.APPS).map((n) => `<div class="o-opt o-glass${sel.includes(n) ? ' on' : ''}" data-act="toggle-app" data-arg="${esc(n)}" data-name="${esc(n.toLowerCase())}">${app(n, 38, 11, true)}<div class="o-t">${esc(n)}</div><div class="tick">${sel.includes(n) ? V.ic('check', 14) : ''}</div></div>`).join('');
    return page(`o-apps${S.stage === 'app' ? ' o-set' : ''}`, `${top(ui, ctx === 'onb' ? 92 : null)}<div class="o-col" style="bottom:130px">${ctx === 'onb' ? head('Pick Your', 'Food Apps', 'Pick all that apply.') : head('Your', 'Locked Apps', 'Pick all that apply.')}
      <label class="o-search o-glass">${ic('search', 2.2)}<input data-search placeholder="Search apps" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
      <div class="o-list"><div class="o-scroll" data-keep="apps" style="height:100%"><div class="o-opts">${rows}</div><p class="o-none" data-none style="display:none">No apps found</p></div></div>
    </div>${foot(btn(V.appsLabel(sel.length, ctx), 'apps-save', '', sel.length ? '' : 'off'))}`);
  };
  SC.apps = apps3;

  // ================================================================ Settings > Help: Report a problem, and the owner's Reports inbox (r58: the 3D look, as the edit pages)
  // app.js keeps the hooks: [data-report] (typing toggles .rp-send), report-send, back; ui.reports for the inbox
  SC.report = (S, ui) => {
    const busy = ui.reportBusy, has = !!(ui.reportText || '').trim();
    return page('o-rep o-set', `${top(ui, null)}<div class="o-col">${head('Report', 'A Problem', 'Sent with the app version and your device.')}
      <div class="o-rbox o-glass"><textarea data-report data-max="2000" placeholder="What went wrong?" ${busy ? 'disabled' : ''}>${esc(ui.reportText || '')}</textarea></div>
    </div>${foot(btn(busy ? 'Sending' : 'Send', 'report-send', '', `rp-send${has && !busy ? '' : ' off'}`))}`);
  };
  SC.reports = (S, ui) => {
    const r = ui.reports, when = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const msg = (t) => `<p class="o-none">${esc(t)}</p>`;
    const body = !r || r.state === 'loading' ? msg('Loading') : r.state === 'error' ? msg(r.msg) : !r.items.length ? msg('No reports yet')
      : r.items.map((x) => `<div class="o-ritem rp-item o-glass"><div class="o-rt rp-text">${esc(x.text)}</div><div class="o-rm">${esc(when(x.t))} · ${esc(x.device || '')} · v${esc(x.ver || '')}</div></div>`).join('');
    const n = r && r.items ? r.items.length : 0;
    return page('o-reps o-set', `${top(ui, null)}<div class="o-col">${head('All', 'Problem Reports', n ? `${n} report${n === 1 ? '' : 's'}` : 'From everyone using the app.')}
      <div class="o-list o-rlist"><div class="o-scroll" style="height:100%"><div class="o-opts">${body}</div></div></div></div>`);
  };

  // ================================================================ O12 Notifications: a lock screen with the banner Later sends (app.js bannerAhead), then the alert
  SC.notif = (S, ui) => {
    const now = new Date(), date = `${L.WEEKDAYS[now.getDay()]}, ${L.fmtDate(now.getTime())}`;
    return page('o-nt', `${top(ui, 100)}<div class="o-col">${head('Allow', 'Notifications', 'So you know before apps lock.')}</div>
    ${phone(274, `<div class="o-lk-d">${date}</div><div class="o-lk-t" data-clock>${V.clock(now.getTime())}</div>
      <div class="o-stack"><div class="o-banner o-glass o-behind"></div><div class="o-banner o-glass o-front"><div class="o-mk">${ic('cookie', 2.2)}</div><div style="flex:1;min-width:0"><div class="o-bt">Snack time in 15 min<span>now</span></div><div class="o-bb">${esc(L.fmtApps(S.apps))} will lock.</div></div></div></div>`)}
    ${alert(566, '“Later” Would Like to Send You Notifications', 'Notifications may include alerts, sounds, and icon badges. These can be configured in Settings.', [['Don’t Allow', 'nt-deny'], ['Allow', 'nt-allow', true]], 1)}`);
  };

  // ================================================================ O13 Plan ready: Today, the snack times, apps locked and Do instead; every row opens its editor
  const tiles = (list) => { const more = list.length > 4 ? `<span class="o-more">+${list.length - 3}</span>` : '';
    return `<span class="o-tiles">${(more ? list.slice(0, 3) : list).map((n) => app(n, 26, 7)).join('')}${more}</span>`; };
  // a range with AM and PM ("10:10 AM – 12:10 PM") may break after the dash, so the name never gets "..."; short ones stay one line
  V.rng2 = (r) => (/[AP]M.*[AP]M/.test(r) ? r.split(' – ').map((x, i) => `<span>${x}${i ? '' : ' –'}</span>`).join(' ') : `<span>${r}</span>`);
  SC.ready = (S, ui) => {
    const picked = S.times.filter((t) => t.picked);
    return page('o-ready', `${top(ui, 100)}<div class="o-col o-scroll" data-keep="ready">${head('Your Snack', 'Plan Is Ready', 'You can change it any time.')}
      <div class="o-cards">
        <div class="o-card o-pad o-glass"><div class="o-ch">Today</div><div class="o-daybar2">${pieces(picked).map(([a, b, c]) => `<i style="left:${a / 14.4}%;width:${(b - a) / 14.4}%;--c:${c}"></i>`).join('')}</div>
          <div class="o-hrs">${HRS.map(([t, x]) => `<span style="left:${x}%">${t}</span>`).join('')}</div></div>
        ${picked.length ? `<div class="o-card o-glass">${picked.map((t) => { const days = L.fmtDays(t.days);
          return `<div class="o-row" data-act="edit-time-set" data-arg="${t.id}">${tile(t.icon, col(t.color))}<div style="min-width:0;overflow:hidden"><div class="o-n" style="overflow:hidden;text-overflow:ellipsis">${esc(t.name)}</div>${days === 'Every day' ? '' : `<div class="o-rs">${days}</div>`}</div><div class="o-v o-rng">${V.rng2(L.fmtRange(t.from, t.to))}</div>${chev}</div>`; }).join('')}</div>` : ''}
        <div class="o-card o-glass"><div class="o-row" data-act="edit-apps">${tile('lock', 'var(--red)')}<div class="o-n">Locked Apps</div><div class="o-v">${tiles(S.apps)}</div>${chev}</div>
          <div class="o-row" data-act="instead-set">${tile(S.instead.icon, V.insteadCol(S.instead))}<div class="o-n">Do Instead</div><div class="o-v" style="min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(S.instead.name)}</div>${chev}</div></div>
      </div></div>${foot(btn('Start', 'start'))}`);
  };

  // ================================================================ P1 Save your progress: the headline, snacks round it,
  // terms, Apple / Google / email / Skip (Kyson, Dec 17: bigger text, less spread out, sign in with email; the plan card in the middle came out again: "that made it 10 times worse")
  const SNK = [['donut', -80, 34, 196, -14], ['soda', 302, 26, 110, 16], ['fries', -58, 'bottom:54px', 160, -12], ['cookie', 276, 'bottom:50px', 160, 14]];   // the top two back with the card gone (as in r64)   // the bottom two hang from the canvas bottom
  SC.save = (S, ui) => {
    const snk = ([k, x, y, w, r]) => `<div class="o-snk" style="left:${x}px;${typeof y === 'string' ? y : `top:${y}px`};width:${w}px;transform:rotate(${r}deg)"><img src="img/snack-${k}.webp" alt=""></div>`;
    return page('o-save', `${SNK.map(snk).join('')}
    ${top(ui, 100)}<div class="o-sv-mid"><div class="o-sv-h">Save Your<span class="o-m">Progress</span></div><p class="o-sv-sub">Keep your plan and history.</p></div>
    <p class="o-sv-terms">By continuing, you agree to Later’s <a data-act="terms">Terms</a> and <a data-act="privacy">Privacy Policy</a>.</p>
    ${foot(`<div class="btn" data-act="signin">${V.APPLE_LOGO}Sign in with Apple</div><div class="btn o-sec" data-act="signin">${V.GOOGLE_G}Sign in with Google</div><div class="btn o-sec" data-act="signin">${ic('mail', 2)}Sign in with Email</div>${btn('Skip', 'signin', '', 'o-text sv-skip')}`, 'o-sv-foot')}`);
  };

  // ================================================================ P2 the paywall: our own locked bag render with snacks round it (no other company's logos: Dec 17 launch pass), the claim and its study, a
  // carousel of what Pro does, the two plans, Start free trial. The X shows until the exit offer has been seen once
  const ring = (frac) => { const r = 19, c = 2 * Math.PI * r; return `<svg class="o-rg" viewBox="0 0 44 44"><circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--track)" stroke-width="3.5"/><circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--indigo)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${c * frac} ${c}" transform="rotate(-90 22 22)"/></svg>`; };
  const ITEMS = () => [
    ['Snack Times', `<div class="o-ci" style="--c:var(--orange)">${ic('clock', 2.2).replace('<svg', '<svg class="o-g"')}</div>`],
    ['5-Minute Wait', `<div class="o-ci">${ring(0.7)}<span class="o-t5">5:00</span></div>`],
    ['Locks Food Apps', `<div class="o-ci o-ci-food o-ci-icon"><img src="icon/icon-180.png" alt="" draggable="false"><i>${ic('lock', 3)}</i></div>`],   // our own app icon (Kyson, Dec 17)
    ['Streaks', `<div class="o-ci"><span class="o-st">${V.flame(18)}<b>12</b></span></div>`],
    ['Your Progress', `<div class="o-ci"><span class="o-bars">${[42, 64, 52, 100].map((h, i) => `<i class="${i < 3 ? 'o-dim' : ''}" style="height:${h}%"></i>`).join('')}</span></div>`],
  ];
  V.O3D_ITEMS = ITEMS().map(([t]) => t);
  const AUTO = 'Renews automatically unless you cancel in iPhone Settings at least 24 hours before it renews.';
  const proBits = (yearly) => ({
    cta: yearly ? 'Start Free Trial' : 'Continue',
    note: `${yearly ? `3 days free, then ${V.PRICES.yearly} a year.` : `${V.PRICES.monthly} a month.`}<br>Renews until you cancel.`,
  });
  const plans = (yearly, tag, yearPr, cls = '') => `<div class="o-plans ${cls}">
      <div class="o-plan${yearly ? '' : ' on'}" data-act="plan-pick" data-arg="monthly"><div class="o-in"><div class="o-nm">Monthly</div><div class="o-pr">${V.PRICES.monthly}${cls ? '<span>/mo</span>' : ''}</div></div></div>
      <div class="o-plan o-band${yearly ? ' on' : ''}" data-act="plan-pick" data-arg="yearly"><div class="o-tag">${tag}</div><div class="o-in"><div class="o-nm">Yearly</div>${yearPr}</div></div></div>`;
  // Dec 18, Kyson: the carousel's icons "make sense to me because I've seen the beta, but they don't make sense to other users".
  // V.PRO_FEAT: 'car' = the carousel (live), 'cols' = three icons with a plain label under each, 'rows' = three rows in a card
  V.PRO_FEAT = 'car';   // Dec 18: he wants the original carousel kept (cols was a misread)
  const FEAT = [['lock', 'pink', 'Locks<br>food apps', 'Food apps lock at your snack times'], ['hourglass', 'indigo', '5-minute<br>wait', 'A 5-minute wait before one opens'],
    ['flame', 'orange', 'Daily<br>streaks', 'Streaks and weekly progress']];
  const proFeat = () => {
    if (V.PRO_FEAT === 'cols') return `<div class="o-fcols">${FEAT.map(([g, c, l]) => `<div class="o-fc">${V.art(g, c, 'o-ft')}<div class="o-fl2">${l}</div></div>`).join('')}</div>`;
    if (V.PRO_FEAT === 'rows') return `<div class="o-frows o-glass">${FEAT.map(([g, c, , l]) => `<div class="o-fr">${V.art(g, c, 'o-ft')}<div class="o-fl2">${l}</div></div>`).join('')}</div>`;
    return `<div class="o-car" data-car data-noswipe>${ITEMS().map(([, h]) => `<div class="o-it">${h}</div>`).join('')}</div><div class="o-clab" data-clab></div>`;
  };
  // the wall behind the icon: w2 (Kyson's pick, Dec 22: "way better"), p3's tilted wall of glossy blank app tiles with a food glyph
  // on every tile; img/pro-w2-light|dark.webp as a CSS background. The other walls (the food-tile wall, p1-p4, w1, w3, w4) were
  // taken out on Dec 23; their masters stay in art/.
  SC.pro = (S, ui) => {
    const yearly = (ui.plan || 'yearly') === 'yearly', b = proBits(yearly);
    return page('o-pro', `${S.dealSeen ? '' : `<div class="back o-close o-pwc" data-act="pw-close" aria-label="Close">${ic('x', 2.2)}</div>`}
      <div class="o-art o-w2" aria-hidden="true"></div>
      <div class="o-lit"><img class="o-app o-icon" src="icon/icon-512.png" alt="Later app icon" draggable="false"><span class="o-badge">${ic('lock', 2.6)}</span></div>
      <div class="o-hl"><div class="o-l1">People Opened Apps</div><div class="o-l2"><b>57%</b> <span class="o-m">Less</span></div><p class="o-l3">In a study of another app</p></div>
      ${proFeat()}
      ${plans(yearly, 'BEST VALUE', `<div class="o-pr">${V.PRICES.yearly}</div><div class="o-mo">${V.PRICES.yearlyMo}/mo</div>`)}
      <div class="o-pnote" data-live="pnote">${b.note}</div>
      <div class="o-cta">${btn(b.cta, 'go', 'trial', 'o-pcta')}</div>
      <div class="o-links"><a data-act="restore">Restore</a><span>·</span><a data-act="terms">Terms</a><span>·</span><a data-act="privacy">Privacy</a><span>·</span><a href="https://doi.org/10.1073/pnas.2213114120" target="_blank" rel="noopener" aria-label="The 57% study (PNAS, 2023)">Study</a></div>`);
  };

  // a soft light behind the middle (its colour follows the theme: --glow)
  const glow = (y, w, h, cls = '') => `<i class="o-glow ${cls}" style="top:${y}px;width:${w}px;height:${h}px;margin-left:${-w / 2}px"></i>`;
  // ================================================================ P3 the trial: the timeline, the two plans (the paywall's pick carries over), Start free trial
  const trialBits = (yearly) => ({
    cta: yearly ? 'Start Free Trial' : 'Continue',
    note: `${yearly ? `3 days free, then ${V.PRICES.yearly} a year.` : `${V.PRICES.monthly} a month.`}<br>${AUTO}`,
  });
  // Monthly has no trial, so it never says so: its own title and rows (Dec 30 legal check). Three rows either way, so nothing jumps.
  // Apple wants a trial cancelled a day before it ends, so day 2 is the last day to cancel. A reminder is only promised once one is really sent
  const nextMonth = (t) => { const d = new Date(t), n = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(n, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d.getTime(); };
  const trialTitle = (yearly) => (yearly ? 'How Your <span class="o-m">Free Trial Works</span>' : 'Your <span class="o-m">Monthly Plan</span>');
  const trialRows = (yearly) => {
    const now = Date.now(), row = (icon, c, t, s, gold) => `<div class="o-tl-row"><span class="o-tile${gold ? ' o-t-gold' : ''}" style="--c:var(--${c})">${ic(icon, 2.2)}</span><div><div class="o-t">${t}</div><div class="o-s">${s}</div></div></div>`;
    return yearly ? row('crown', 'gold', 'Today', 'Full access to Later Pro.', true) + row('bell', 'bellred', longDate(L.addDays(now, 2)), 'Last day to cancel.') + row('calendar', 'indigo', longDate(L.addDays(now, 3)), `Billing starts, ${V.PRICES.yearly} a year.`)
      : row('crown', 'gold', 'Today', `Full access. ${V.PRICES.monthly} charged.`, true) + row('calendar', 'indigo', longDate(nextMonth(now)), `Renews at ${V.PRICES.monthly} a month.`) + row('settings', 'gray', 'Any time', 'Cancel in iPhone Settings.');
  };
  SC.trial = (S, ui) => {
    const yearly = (ui.plan || 'yearly') === 'yearly', b = trialBits(yearly);
    return page('o-trial', `<div class="back o-close o-x" data-act="trial-close" aria-label="Close">${ic('x', 2.2)}</div><div class="o-restore" data-act="restore">Restore</div>
      <div class="o-ttl"><h1 class="o-h1" data-live="ttitle">${trialTitle(yearly)}</h1></div>
      ${glow(234, 420, 300)}
      <div class="o-tl-card o-glass"><i class="o-tl-line"></i><div class="o-tl-rows" data-live="trows">${trialRows(yearly)}</div></div>
      ${plans(yearly, '3 DAYS FREE', `<div class="o-pr">${V.PRICES.yearly}<span>/yr</span></div><div class="o-mo">${V.PRICES.yearlyMo}/mo</div>`, 'o-p2')}
      <div class="o-chk${yearly ? '' : ' o-gone'}">${ic('check', 3)}No payment due now</div>
      <div class="o-cta2">${btn(b.cta, 'trial-start')}</div>
      <div class="o-fnote" data-live="tnote">${b.note}</div>`);
  };
  // a plan tap changes the page in place (no redraw: the carousel keeps its place)
  V.o3dPlan = (scr, plan) => {
    const yearly = plan !== 'monthly', b = trialBits(yearly);
    scr.querySelectorAll('[data-act="plan-pick"]').forEach((el) => el.classList.toggle('on', el.dataset.arg === plan));
    const chk = scr.querySelector('.o-chk'); if (chk) chk.classList.toggle('o-gone', !yearly);
    const cta = scr.querySelector('[data-act="trial-start"]'); if (cta) cta.textContent = b.cta;
    const pb = proBits(yearly), pn = scr.querySelector('[data-live="pnote"]'), pc = scr.querySelector('.o-pcta'); if (pn) pn.innerHTML = pb.note; if (pc) pc.textContent = pb.cta;
    const note = scr.querySelector('[data-live="tnote"]'); if (note) note.innerHTML = b.note;
    const tt = scr.querySelector('[data-live="ttitle"]'), tr = scr.querySelector('[data-live="trows"]'); if (tt) tt.innerHTML = trialTitle(yearly); if (tr) tr.innerHTML = trialRows(yearly);
  };

  // ================================================================ P4 Scratch: the gold foil (app.js mountScratch) over 50% OFF; Continue once it's off
  SC.scratch = () => page('o-scratch', `<div class="o-ttl"><h1 class="o-h1">Scratch <span class="o-m">Your Card</span></h1></div>
    ${glow(281, 440, 330)}
    <div class="o-tkw" style="width:310px;margin-left:-155px;top:349px"><i class="o-tk-sh"></i>
      <div class="o-ticket o-tk-under" style="width:310px;height:190px"><div class="o-deal-in"><div class="o-pct">50% OFF</div><div class="o-tk-sub">Yearly plan</div></div><canvas data-scratch></canvas><i class="o-shine"></i></div>
      <canvas class="o-fx" data-fx></canvas></div>
    <p class="o-lab o-tk-n">Every new member gets this offer.</p>
    <div class="o-cta2 o-low">${btn('Continue', 'go', 'deal', 'off')}</div>`);

  // ================================================================ P5 the deal: half off the yearly plan, the 3 free days included
  // Kyson, Dec 30: "the half off page also needs a redesign". He picked A: the snacks round a huge 50% off, the price under it
  const DSNK = [['donut', -66, 'top:70px', 176, -14], ['soda', 312, 'top:88px', 104, 14], ['fries', -34, 'bottom:382px', 116, -12], ['cookie', 306, 'bottom:384px', 128, 12], ['gummy', 186, 'top:62px', 40, 14], ['chip', 258, 'top:36px', 60, -20]];
  SC.deal = () => page(`o-deal dl-food`, `<div class="back o-close o-x" data-act="deal-skip" aria-label="Close">${ic('x', 2.2)}</div>
    ${DSNK.map(([k, x, y, w, r], i) => `<div class="o-snk dl-s" style="left:${x}px;${y};width:${w}px;--r:${r}deg;--n:${i}"><img src="img/snack-${k}.webp" alt=""></div>`).join('')}
    <h1 class="dl-hero"><b>50%</b><span>Off</span></h1>
    <div class="dl-card o-glass"><div class="dl-p"><div><span>Later Pro, Yearly</span><b>${V.PRICES.deal}<small>/year</small></b></div><s>${V.PRICES.yearly}</s></div><div class="dl-r"><span>First 3 days</span><b>Free</b></div></div>
    <div class="o-cta2">${btn('Claim 50% Off', 'deal-claim')}</div>
    <div class="o-fnote">3 days free, then ${V.PRICES.deal} a year.<br>Renews until you cancel.</div>`);

  // ================================================================ after a page is drawn (app.js mount calls this)
  // the bar's newly lit segments fill in (transform), the paywall's carousel
  let drag = null;   // a mouse drag on the carousel (the laptop frame); one set of window listeners for every carousel
  addEventListener('pointermove', (e) => { if (drag && drag.car.isConnected) drag.car.scrollLeft = drag.s - (e.clientX - drag.x); });
  addEventListener('pointerup', () => { if (!drag) return; const car = drag.car; drag = null; car.style.scrollSnapType = ''; car.scrollTo({ left: Math.round(car.scrollLeft / 76) * 76, behavior: 'smooth' }); });
  function mountCar(car, lab) {
    const its = [...car.children], STEP = 76, names = V.O3D_ITEMS; let cur = -1;
    const arc = () => {
      const mid = car.scrollLeft;
      its.forEach((el, i) => {
        const d = i - mid / STEP, a = Math.min(Math.abs(d), 2.4);
        el.style.transform = `translateY(${(a * a * 7).toFixed(1)}px) rotate(${(Math.sign(d) * a * 9).toFixed(1)}deg) scale(${(1 - a * 0.2).toFixed(3)})`;
        el.style.opacity = (1 - a * 0.3).toFixed(3);
      });
      const c = Math.max(0, Math.min(its.length - 1, Math.round(mid / STEP)));
      if (c !== cur) { const first = cur === -1; cur = c; if (first) { lab.textContent = names[c]; return; } lab.style.opacity = 0; clearTimeout(arc.t); arc.t = setTimeout(() => { lab.textContent = names[c]; lab.style.opacity = 1; }, 120); }
    };
    // a fling that stops between two items settles on the nearest one
    const settle = () => { if (drag) return; const t = Math.round(car.scrollLeft / STEP) * STEP; if (Math.abs(t - car.scrollLeft) > 1) car.scrollTo({ left: t, behavior: 'smooth' }); };
    car.addEventListener('scroll', () => { requestAnimationFrame(arc); clearTimeout(settle.t); settle.t = setTimeout(settle, 160); }, { passive: true });
    // a tap (down and up without moving) brings that item to the middle
    its.forEach((el, i) => { let p0 = null; el.addEventListener('pointerdown', (e) => { p0 = [e.clientX, e.clientY]; });
      el.addEventListener('pointerup', (e) => { if (p0 && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) < 10) car.scrollTo({ left: i * STEP, behavior: 'smooth' }); p0 = null; }); });
    car.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; drag = { car, x: e.clientX, s: car.scrollLeft }; car.style.scrollSnapType = 'none'; });
    car.scrollLeft = 2 * STEP; arc();
  }
  V.o3dMount = (scr, ui) => {
    if (!scr || !scr.classList || !scr.classList.contains('o3d')) return;
    const bar = scr.querySelector('[data-seg]');
    if (bar) {
      const pct = +bar.dataset.seg, n = nSeg(pct); ui.lastPct = pct;
      requestAnimationFrame(() => requestAnimationFrame(() => bar.querySelectorAll('i').forEach((el, i) => { el.classList.remove('now'); el.classList.toggle('on', i < n); })));
    }
    const car = scr.querySelector('[data-car]'); if (car) mountCar(car, scr.querySelector('[data-clab]'));
  };
})(window.V);
