/* Later app: pure logic (time, lock windows, stats, sample history). No DOM here, so this
   file moves almost as is into the Expo app later. Times of day are minutes after midnight
   (0 to 1439); a snack time whose end is before its start runs past midnight. */
(function (L) {
  'use strict';
  const MIN = 60000, DAY = 86400000;
  L.MIN = MIN; L.DAY = DAY;

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  L.MONTHS = MONTHS; L.WEEKDAYS = WEEKDAYS;

  // ---------------------------------------------------------------- dates (local time, DST safe)
  L.dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  L.addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  // m may pass 1440. A time that doesn't exist that day (2:30 AM on the night clocks go forward) is the moment the clock jumps
  // (3:00 AM), not an hour later: JS would give 3:30 (Dec 12 bug hunt: a 2:30 - 4 AM time only locked 3:30 - 4)
  L.at = (day, m) => {
    const d = new Date(day); d.setHours(0, m, 0, 0); let t = d.getTime();
    const want = ((m % 1440) + 1440) % 1440, mod = (x) => { const e = new Date(x); return e.getHours() * 60 + e.getMinutes(); };
    if (mod(t) !== want) for (let k = 0; k < 180 && mod(t - MIN) > want && mod(t - MIN) < mod(t); k++) t -= MIN;
    return t;
  };
  L.minOfDay = (t) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
  L.dateKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  L.monthStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(1); return d.getTime(); };
  L.fmtDate = (t) => { const d = new Date(t); return MONTHS[d.getMonth()] + ' ' + d.getDate(); };                // December 10
  L.fmtDateY = (t) => { const d = new Date(t); return L.fmtDate(t) + ', ' + d.getFullYear(); };                   // December 10, 2026
  L.fmtDateYS = (t) => { const d = new Date(t); return MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate() + ', ' + d.getFullYear(); }; // Dec 10, 2026
  L.weekday = (t) => WEEKDAYS[new Date(t).getDay()];

  // 900 -> "3 PM"; long -> "3:00 PM". A no-break space before AM/PM, as Apple's own clock text has: "5 PM" never splits
  // over two lines when the text is big (Safari's Page Zoom, Dec 23 break-it test)
  L.fmtTime = (m, long) => {
    m = ((m % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60), mm = m % 60, ap = h24 < 12 ? 'AM' : 'PM', h = h24 % 12 || 12;
    return mm || long ? `${h}:${String(mm).padStart(2, '0')}\u00A0${ap}` : `${h}\u00A0${ap}`;
  };
  L.fmtClock = (t) => { const d = new Date(t); return L.fmtTime(d.getHours() * 60 + d.getMinutes()); };
  // iOS style (Dec 12): "3 – 5 PM", "10 PM – 2 AM" (en dash with spaces); long -> "3:00 – 5:00 PM"
  L.fmtRange = (from, to, long) => {
    const a = L.fmtTime(from, long), b = L.fmtTime(to, long);
    return a.slice(-2) === b.slice(-2) ? a.slice(0, -3) + ' – ' + b : a + ' – ' + b;
  };
  // countdown: "1h 48m", "48m"
  L.fmtLeft = (ms) => {
    const m = Math.max(1, Math.ceil(ms / MIN)), h = Math.floor(m / 60);
    if (h >= 24) return h % 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${Math.floor(h / 24)}d`;
    return h ? (m % 60 ? `${h}h ${m % 60}m` : `${h}h`) : `${m}m`;   // "1h", not "1h 0m" (Dec 12)
  };
  L.fmtDur = (mins) => {
    const h = Math.floor(mins / 60), m = mins % 60;
    const hs = h ? `${h} hour${h > 1 ? 's' : ''}` : '', ms = m ? `${m} min` : '';
    return [hs, ms].filter(Boolean).join(' ');
  };
  const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  L.fmtDays = (days) => {
    const s = [...days].sort((a, b) => a - b).join();
    if (s === '0,1,2,3,4,5,6') return 'Every day';
    if (s === '1,2,3,4,5') return 'Weekdays';
    if (s === '0,6') return 'Weekends';
    // runs of 3 or more days in a row read as a range: "Mon – Sat", "Sun – Tue, Thu" (Dec 12: the list got cut off)
    const d = [...new Set(days)].sort((a, b) => a - b), out = [];
    for (let i = 0; i < d.length;) {
      let j = i; while (j + 1 < d.length && d[j + 1] === d[j] + 1) j++;
      if (j - i >= 2) out.push(`${SHORT[d[i]]} – ${SHORT[d[j]]}`); else for (let k = i; k <= j; k++) out.push(SHORT[d[k]]);
      i = j + 1;
    }
    return out.join(', ');
  };
  // "DoorDash, Uber Eats and McDonald's", "DoorDash, Uber Eats and 8 more"
  L.fmtApps = (apps) => {
    if (apps.length <= 1) return apps[0] || 'No apps';
    if (apps.length <= 3) return apps.slice(0, -1).join(', ') + ' and ' + apps[apps.length - 1];
    return apps.slice(0, 2).join(', ') + ' and ' + (apps.length - 2) + ' more';
  };

  // ---------------------------------------------------------------- lock windows
  // Every lock window that overlaps [a, b): each picked, switched on snack time on its days, plus a
  // manual "Lock now". Sorted by start.
  L.windows = (S, a, b, withManual = true) => {
    const out = [];
    for (let day = L.addDays(L.dayStart(a), -1); day < b; day = L.addDays(day, 1)) {
      const wd = new Date(day).getDay();
      for (const s of S.times) {
        if (!s.picked || !s.on || !s.days.includes(wd) || s.from === s.to) continue;
        const start = L.at(day, s.from), end = L.at(day, s.to > s.from ? s.to : s.to + 1440);
        if (end > a && start < b) out.push({ id: s.id, slot: s, start, end, day, key: L.dateKey(day) + '|' + s.id });
      }
    }
    const M = S.manual;
    if (withManual && M && M.to > a && M.from < b) out.push({ id: 'manual', start: M.from, end: M.to, day: L.dayStart(M.from), key: 'manual|' + M.from, manual: true });
    return out.sort((x, y) => x.start - y.start);
  };

  // Another picked snack time this one would overlap (on a shared day, overnight times spill into the next day), or
  // null. Touching is fine (3 to 5 PM, then 5 to 7 PM). Used so the editor can't save overlapping times (Dec 11).
  L.overlapWith = (S, d) => {
    if (d.from === d.to) return null;
    const W = 7 * 1440, spans = (t) => t.days.map((wd) => { const s0 = wd * 1440 + t.from; return [s0, s0 + ((t.to - t.from + 1440) % 1440)]; });
    const mine = spans(d);
    return S.times.find((t) => t.picked && t.id !== d.id && t.from !== t.to && spans(t).some(([a, b]) =>
      [-W, 0, W].some((k) => mine.some(([c, e]) => c < b + k && a + k < e)))) || null;
  };

  // A lock must always end (Dec 12 bug hunt: 8 AM - 8 PM plus 8 PM - 8 AM locked for good). The longest lock these
  // settings make in the 9 days around now (overlapping and touching windows, Lock now included, chained); the app
  // refuses a change that makes it 24 hours or more.
  L.longestLock = (S, now) => {
    let best = 0, a = null, b = null;
    for (const w of L.windows(S, now - DAY, now + 8 * DAY)) { if (a === null || w.start > b) { a = w.start; b = w.end; } else b = Math.max(b, w.end); best = Math.max(best, b - a); }
    return best;
  };
  L.tooLong = (S, now) => L.longestLock(S, now) >= DAY;
  // What is locked right now. Overlapping or touching windows count as one lock, but never for more than 24 hours: with
  // settings saved before the check above, a lock ends 24 hours after it started (a minute short, so it never reads "1d").
  L.lockAt = (S, now) => {
    const ws = L.windows(S, now - DAY, now + 8 * DAY);
    const active = ws.filter((w) => w.start <= now && now < w.end);
    if (active.length) {
      let start = Math.min(...active.map((w) => w.start)), end = Math.max(...active.map((w) => w.end));
      // grow both ways: a time that started earlier and runs into this one is the same lock (overlaps are allowed again, Dec 12)
      for (let grew = true; grew;) { grew = false; for (const w of ws) { if (w.start <= end && w.end > end) { end = w.end; grew = true; } if (w.end >= start && w.start < start) { start = w.start; grew = true; } } }
      end = Math.min(end, start + DAY - MIN);
      const win = active.find((w) => !w.manual) || active[0];
      if (now < end) return { locked: true, start, end, win, next: ws.find((w) => w.start > end) || null, windows: ws };
      return { locked: false, next: null, prevEnd: end, windows: ws };   // past the cap: unlocked
    }
    const next = ws.find((w) => w.start > now) || null;
    const prevEnd = Math.max(L.dayStart(now), ...ws.filter((w) => w.end <= now).map((w) => w.end));
    return { locked: false, next, prevEnd, windows: ws };
  };

  // S.timesLog = [{ at, times }]: the snack times as they were from `at` on (the first entry stands for all time before
  // the next). app.js adds an entry whenever the times change. Snack time windows that start in [a, b), each taken from
  // the times in effect when it started, so "Snack times held" and tries don't change when a time is added or deleted
  // later (Dec 12 bug hunt). With no log (tests, old data) it's today's times.
  L.schedWindows = (S, a, b) => {
    const log = Array.isArray(S.timesLog) && S.timesLog.length ? S.timesLog : [{ at: 0, times: S.times }], out = [];
    log.forEach((seg, i) => {
      const s0 = i ? Math.max(a, seg.at) : a, s1 = i + 1 < log.length ? Math.min(b, log[i + 1].at) : b;
      if (s1 > s0) out.push(...L.windows({ times: seg.times, manual: null }, s0, s1, false).filter((w) => w.start >= s0 && w.start < s1));
    });
    return out.sort((x, y) => x.start - y.start);
  };
  // a snack time as it was last saved, deleted ones too (for past tries filed under it)
  L.timeById = (S, id) => S.times.find((x) => x.id === id) || [...(S.timesLog || [])].reverse().map((g) => (g.times || []).find((x) => x.id === id)).find(Boolean) || null;

  // ---------------------------------------------------------------- sample history
  // 20 days of believable history so Progress has something to show (a prototype switch).
  // Same output for the same day and settings, so numbers don't jump on reload.
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  L.sampleStart = (now) => L.addDays(L.dayStart(now), -20);
  L.sampleEvents = (S, now) => {
    const today = L.dayStart(now), first = L.sampleStart(now);
    const apps = S.apps.length ? S.apps : ['DoorDash'];
    const r = rng(first / DAY | 0);
    const missDays = [L.addDays(today, -4), L.addDays(today, -8)];
    const ws = L.schedWindows(S, first, now);
    const ev = [];
    const wts = apps.map((_, i) => 1 / (i + 1.1)), wsum = wts.reduce((a, b) => a + b, 0);
    const pickApp = () => { let x = r() * wsum; for (let i = 0; i < apps.length; i++) { x -= wts[i]; if (x <= 0) return apps[i]; } return apps[0]; };
    const perDay = {};
    for (const w of ws) (perDay[w.day] = perDay[w.day] || []).push(w);
    for (const day of Object.keys(perDay).map(Number)) {
      const list = perDay[day], di = Math.round((day - first) / DAY);
      const want = 6.2 - di * 0.15;                                      // about 40 tries a week, falling to about 25
      const weight = (w) => (w.slot.from >= 1200 || w.slot.to < w.slot.from ? 1.6 : 1);
      const total = list.reduce((s, w) => s + weight(w), 0);
      for (const w of list) {
        const span = Math.min(w.end, now) - w.start;
        if (span <= 0) continue;
        const part = span / (w.end - w.start);
        const n = Math.floor(want * weight(w) / total * part + r() * 0.99);
        for (let i = 0; i < n; i++) ev.push({ t: w.start + r() * span, app: pickApp(), kind: 'stopped', win: w.key });
      }
      if (missDays.includes(day) && list[0] && list[0].end <= now) {
        const w = list[list.length - 1].end <= now ? list[list.length - 1] : list[0];
        ev.push({ t: w.start + (w.end - w.start) * 0.6, app: apps[0], kind: 'opened', win: w.key });
      }
    }
    return ev.sort((a, b) => a.t - b.t);
  };

  // ---------------------------------------------------------------- stats (Progress and Home)
  L.stats = (S, events, now, first, since = first) => {   // since: when they started (a snack time over before that isn't theirs)
    const today = L.dayStart(now), month0 = L.monthStart(now);
    // every snack time window of every day so far, today's later ones included (a day is whole once all have ended)
    const snack = L.schedWindows(S, first, L.addDays(today, 1)).filter((w) => w.day <= today && w.end > since);
    const openedWins = new Set(events.filter((e) => e.kind === 'opened').map((e) => e.win));
    const dayOf = (t) => L.dayStart(t);
    const days = {};                                   // dayStart -> { wins, stopped, opened }
    const D = (d) => (days[d] = days[d] || { wins: [], stopped: 0, opened: 0 });
    for (const w of snack) D(w.day).wins.push(w);
    for (const e of events) D(dayOf(e.t))[e.kind]++;
    // a miss belongs to the day its snack time started (late night runs past midnight)
    const winDay = (e) => { const k = String(e.win || 'manual|0').split('|')[0]; if (k === 'manual') return dayOf(e.t); const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
    const openDays = events.filter((e) => e.kind === 'opened').map(winDay), missed = new Set(openDays);
    const info = (d) => {
      const x = days[d] || { wins: [], stopped: 0, opened: 0 };
      return { ...x, complete: x.wins.length > 0 && x.wins.every((w) => w.end <= now), missed: missed.has(d) };
    };
    const ended = snack.filter((w) => w.end <= now);
    const held = (ws) => ws.filter((w) => !openedWins.has(w.key)).length;

    // streak: whole days in a row with every snack time held, counting back from the newest whole day
    // today counts once one of its snack times has ended kept (Dec 15: not at 8 AM before anything happened)
    const keptOne = (x) => x.wins.some((w) => w.end <= now && !openedWins.has(w.key));
    let streak = 0;
    for (let d = today; d >= first; d = L.addDays(d, -1)) {
      const x = info(d);
      if (x.missed) break;
      if (!x.complete && !(d === today && keptOne(x))) continue;
      streak++;
    }
    let best = 0, run = 0;
    for (let d = L.dayStart(first); d <= today; d = L.addDays(d, 1)) {
      const x = info(d);
      if (x.missed) run = 0; else if (x.complete || (d === today && keptOne(x))) run++;
      best = Math.max(best, run);
    }

    const weekEnded = ended.filter((w) => w.day >= L.addDays(today, -6));   // Home's "Snack times held" this week
    const inMonth = events.filter((e) => e.t >= month0);
    const monthEnded = ended.filter((w) => w.start >= month0);
    const count = (list, kind) => list.filter((e) => e.kind === kind).length;

    // last 7 days, oldest first
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = L.addDays(today, -i), x = info(d);
      week.push({ day: d, letter: L.WEEKDAYS[new Date(d).getDay()][0], stopped: x.stopped, opened: x.opened, missed: x.missed, today: i === 0 });
    }

    const tally = (list, keyOf) => { const m = new Map(); for (const e of list) { const k = keyOf(e); m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
    const appsOf = (list) => tally(list, (e) => e.app);
    const timesOf = (list) => tally(list, (e) => String(e.win || 'manual|0').split('|')[1]).map(([id, n]) => {
      const s = id === 'manual' ? null : L.timeById(S, id);   // a deleted time keeps its tries (Dec 12)
      return !s ? { id: 'manual', label: 'Extra Lock', icon: 'lock', color: 'var(--sub)', n } : { id, label: L.fmtRange(s.from, s.to), icon: s.icon, color: s.color, n };
    });
    const byApp = appsOf(inMonth), byTime = timesOf(inMonth);
    // Progress' Week / Month / All time (Dec 29): the same four numbers for each span; month is what the cards always showed
    const span = (list, ws) => ({ stopped: count(list, 'stopped'), opened: count(list, 'opened'), held: held(ws), total: ws.length, byApp: appsOf(list), byTime: timesOf(list) });
    // each is counted when a page first asks for it: Home never does, Progress only for the one picked (Dec 30: with years of history all three slowed every draw)
    const week0 = L.addDays(today, -6), spans = { week: () => span(events.filter((e) => dayOf(e.t) >= week0), weekEnded), month: () => span(inMonth, monthEnded), all: () => span(events, ended) }, range = {};
    for (const k of Object.keys(spans)) { let made; Object.defineProperty(range, k, { enumerable: true, get: () => made || (made = spans[k]()) }); }

    // tries per week: three 7 day spans ending today
    const perWeek = [];
    for (let i = 2; i >= 0; i--) {
      const a = L.addDays(today, -7 * i - 6), b = L.addDays(today, -7 * i + 1);
      const da = new Date(a), db = new Date(L.addDays(b, -1));   // not b - DAY: a clock-change day is 23 or 25 hours
      const label = `${L.MONTHS[da.getMonth()].slice(0, 3)} ${da.getDate()} – ${da.getMonth() === db.getMonth() ? '' : L.MONTHS[db.getMonth()].slice(0, 3) + ' '}${db.getDate()}`;
      perWeek.push({ label, n: events.filter((e) => e.t >= a && e.t < b).length, from: a });
    }
    const w0 = perWeek[0].n, w2 = perWeek[2].n;
    const change = w0 && perWeek[0].from >= first ? Math.round((w2 - w0) / w0 * 100) : null;   // only once all three weeks are theirs

    const weekday = [0, 1, 2, 3, 4, 5, 6].map((wd) => ({ wd, letter: L.WEEKDAYS[wd][0], n: 0 })); for (const e of events) { const x = weekday[new Date(e.t).getDay()]; if (x) x.n++; }

    // this month's calendar
    const cal = [];
    const dm = new Date(month0); const nDays = new Date(dm.getFullYear(), dm.getMonth() + 1, 0).getDate();
    for (let i = 1; i <= nDays; i++) {
      const day = L.addDays(month0, i - 1), x = info(day);
      let st = 'none';
      if (day > today) st = 'future';
      else if (x.missed) st = 'miss';
      else if (day === today) st = 'today';
      else if (day >= L.dayStart(first) && x.complete) st = 'held';
      cal.push({ n: i, st, today: day === today, day });
    }

    return {
      first, since, monthName: L.MONTHS[new Date(now).getMonth()], monthLead: new Date(month0).getDay(),
      month: { stopped: count(inMonth, 'stopped'), opened: count(inMonth, 'opened'), held: held(monthEnded), total: monthEnded.length },
      all: { stopped: count(events, 'stopped'), held: held(ended), total: ended.length, streak, best },
      week, weekHeld: held(weekEnded), weekTotal: weekEnded.length, weekStopped: week.reduce((s, x) => s + x.stopped, 0), weekOpened: openDays.filter((d) => d >= week[0].day).length,
      byApp, byTime, range, perWeek, change, weekday, cal,
    };
  };
})(window.L = window.L || {});
