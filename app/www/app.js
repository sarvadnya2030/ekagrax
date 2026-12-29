const native = window.Capacitor?.getPlatform() === 'android';
// in a browser or on iOS there is no blocker yet: show sample data in a browser, nothing on iOS
const Blocker = native ? Capacitor.Plugins.Blocker : {
  status: async () => ({usage: true, service: true, battery: true}),
  limits: async () => ({apps: window.Capacitor?.getPlatform() === 'ios' ? [] : [{pkg: 'ig', name: 'Instagram', limit: 30, used: 24}], total: 102}),
  apps: async () => ({apps: [{pkg: 'yt', name: 'YouTube'}]}),
  pending: async () => ({}), setLimit: async () => {}, focus: async () => {}, allow: async () => {}, goHome: async () => {}, share: async () => {}, openSettings: async () => {}
};
const get = (k, d) => JSON.parse(localStorage.getItem(k)) ?? d;
const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const SESSION = 25 * 60000;
let timer;

// app names come from other apps, so they only ever go in through textContent
function el(tag, cls, ...kids) { const e = document.createElement(tag); e.className = cls || ''; e.append(...kids); return e }
function btn(text, on, cls = 'btn') { const b = el('button', cls, text); b.onclick = on; return b }
function lily(cls = '') { const t = document.createElement('template'); t.innerHTML = `<svg class="${cls}" viewBox="-70 -70 140 140"><use href="#lily" x="-70" y="-70" width="140" height="140"/></svg>`; return t.content.firstChild }
function screen(cls, ...kids) { clearInterval(timer); m.className = cls; m.replaceChildren(...kids.filter(Boolean)) }

function setPal(name) { const p = PAL[name]; ['bg','text','dim','a','b','l','on'].forEach((k, i) => document.documentElement.style.setProperty('--' + k, p[i])); [['a',34,'57'],['a',18,'2e'],['a',35,'59'],['a',20,'33'],['b',70,'b3'],['text',5,'0d'],['text',10,'1a']].forEach(([k, n, x]) => document.documentElement.style.setProperty('--' + k + n, p[{text: 1, a: 3, b: 4}[k]] + x)); put('pal', name) }
function setSty(name) { defs.innerHTML = grad + flower(name); put('sty', name) }

// first launch: ask for everything the blocker needs, one step at a time
function setupScreen(st) {
  const step = (key, title, why) => {
    const b = btn('', () => key === 'service' ? disclose() : Blocker.openSettings({which: key}), st[key] ? 'card me' : 'card');
    b.append(el('b', '', `${st[key] ? '\u2713 ' : ''}${title}`), el('div', 'dim', why));
    return b;
  };
  const ready = st.usage && st.service;
  const done = () => { put('setup', true); home() };
  const go = btn('Continue', done, 'btn push'); go.disabled = !ready;
  screen('', el('h1', '', 'Set up EkagraX'), el('p', 'dim', ready ? 'You are ready.' : 'Your limits are OFF until the first two are on.'),
    step('usage', 'Allow usage access', 'Counts your minutes in each app.'),
    step('service', 'Turn on EkagraX in Accessibility', 'Pauses and blocks the apps you choose.'),
    step('battery', 'Allow unrestricted battery', 'Recommended. Tap Battery, then Unrestricted, so your phone does not stop the blocker.'),
    st.service ? null : el('p', 'dim', 'Switch greyed out? Open your phone\u2019s Settings, Apps, EkagraX, tap \u22ee and choose Allow restricted settings. Then try again.'),
    go, ready ? null : btn('Later', done, 'quiet'));
}

async function home() {
  const [st, data] = await Promise.all([Blocker.status(), Blocker.limits()]);
  if (window.Capacitor?.getPlatform() === 'android' && !get('setup')) return setupScreen(st);
  const setup = [['usage', 'Allow usage access', 'to count your minutes'], ['service', 'Turn on EkagraX in Accessibility', 'to pause and block apps']]
    .filter(([k]) => !st[k]).map(([k, t, why]) => btn(`${t}, ${why}`, () => k === 'service' ? disclose() : Blocker.openSettings({which: k}), 'card'));
  const cards = data.apps.map(a => {
    const fill = el('i'); fill.style.width = Math.min(100, a.used / a.limit * 100) + '%';
    const c = btn('', () => edit(a), 'card');
    c.append(el('div', 'row', el('b', '', a.name), el('span', 'dim', a.used >= a.limit ? 'Locked until tomorrow' : `${a.limit - a.used} min left`)), el('div', 'bar', fill));
    return c;
  });
  const ios = window.Capacitor?.getPlatform() === 'ios';
  screen('', el('h1', '', 'Today'), setup.length ? el('p', 'card', 'Your limits are OFF until you allow both permissions below.') : null, el('div', 'big', ios ? '' : `${Math.floor(data.total / 60)}h ${data.total % 60}m`),
    ios ? el('p', 'card', 'App blocking is not available on iPhone yet. Focus and the garden work.') : el('p', 'dim', 'on your phone'),
    ...setup, ...cards, ios ? null : btn('+ Add an app', pick, 'card'),
    btn('Start focus', startFocus, 'btn push'), btn('Friends and duels', friends, 'quiet'), btn('Night garden', garden, 'quiet'), btn('Colour and lily', look, 'quiet'));
}

function disclose() {
  screen('', el('h1', '', 'Before you turn it on'),
    el('p', 'card', 'EkagraX uses Android\u2019s Accessibility service to see which app is in front, so it can pause or block the apps you choose.'),
    el('p', 'card', 'It does not read your screen, your messages or what you type in other apps.'),
    el('p', 'card', 'Nothing is collected, sent or shared. Your limits and garden stay on this phone.'),
    el('p', 'dim', 'You can turn it off at any time in Settings.'),
    btn('I agree, open settings', () => Blocker.openSettings({which: 'service'}), 'btn push'), btn('No thanks', home, 'quiet'));
}

async function pick() {
  const {apps} = await Blocker.apps();
  apps.sort((a, b) => a.name.localeCompare(b.name));
  screen('', el('h1', '', 'Choose an app'), ...apps.map(a => btn(a.name, () => edit(a), 'card')), btn('Back', home, 'quiet'));
}

function edit(a) {
  // a used-up limit cannot be loosened or removed until tomorrow
  if (a.limit && a.used >= a.limit) return screen('c', el('div', 'arch', lily()), el('h1', '', 'Locked.'),
    el('p', 'dim', `${a.name} has used its time today. You can change this tomorrow.`), btn('Back', home, 'btn push'));
  const s = el('select');
  for (const n of [1, 5, 15, 30, 45, 60, 90, 120]) s.append(new Option(n === 1 ? '1 minute a day (to try it)' : `${n} minutes a day`, n));
  s.value = a.limit || 30;
  const apply = async minutes => { await Blocker.setLimit({pkg: a.pkg, minutes}); home() };
  screen('', el('h1', '', a.name), s,
    btn('Save limit', () => a.limit && +s.value > a.limit ? loosen(a, () => apply(+s.value)) : apply(+s.value)),
    a.limit ? btn('Remove limit', () => loosen(a, () => apply(0)), 'quiet') : null,
    btn('Back', home, 'quiet'));
}

function loosen(a, done) {
  const wait = el('p', 'dim'), yes = btn('', done, 'quiet');
  screen('c', el('div', 'arch', lily()), el('h1', '', 'Are you sure?'),
    el('p', 'dim', `You set this limit on ${a.name} for a reason.`), wait, btn('Keep my limit', home, 'btn push'), yes);
  let left = 30;
  const draw = () => { yes.disabled = left > 0; yes.textContent = 'Loosen it'; wait.textContent = left > 0 ? `${left}\u2026` : ''; left-- };
  timer = setInterval(draw, 1000); draw();
}

async function startFocus() {
  const until = Date.now() + SESSION;
  put('until', until); await Blocker.focus({until}); focusScreen();
}
async function endFocus(bloomed) {
  const g = get('garden', []); g.push(bloomed); put('garden', g);
  if (bloomed) put('log', [...get('log', []), Date.now()].slice(-500));
  put('until', 0); await Blocker.focus({until: 0}); garden();
}
function focusScreen() {
  const time = el('div', 'big'), msg = el('p', 'dim'), fill = el('i'), arch = el('div', 'arch', lily());
  screen('c', el('h1', '', 'Stay a while.'), arch, time, msg, el('div', 'bar', fill), btn('Give up (it will wilt)', () => endFocus(false), 'quiet push'));
  const draw = () => {
    const left = get('until', 0) - Date.now();
    if (left <= 0) return endFocus(true);
    const p = 1 - left / SESSION, s = Math.ceil(left / 1000);
    arch.style.setProperty('--p', p * p * (3 - 2 * p));
    fill.style.width = p * 100 + '%';
    time.textContent = `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    msg.textContent = p < .15 ? 'A bud. Stay with it.' : p < .6 ? 'Your lily is opening.' : 'Almost there.';
  };
  timer = setInterval(draw, 1000); draw();
}

function garden() {
  const g = get('garden', []);
  screen('', el('h1', '', 'Night garden'), el('p', 'dim', `${g.filter(Boolean).length} lilies, ${g.filter(x => !x).length} wilted`),
    el('div', 'garden', ...g.slice(-30).map(ok => lily(ok ? '' : 'wilt'))),
    btn('Plant another', startFocus, 'btn push'), btn('Back', home, 'quiet'));
}

function friends() {
  const week = weekOf(Date.now()), mine = minutesThisWeek(get('log', []), Date.now());
  const name = el('input'); name.placeholder = 'Your name'; name.value = get('name', ''); name.maxLength = 20;
  name.oninput = () => put('name', name.value);
  const paste = el('textarea'); paste.placeholder = 'Paste a friend\u2019s code here';
  const note = el('p', 'dim');
  const send = btn('Send my score', () => {
    const who = name.value.trim() || 'A friend';
    Blocker.share({text: `I focused ${hm(mine)} this week on EkagraX. Beat me! Paste this code in Friends and duels: ${makeCode(who, week, mine)}`});
  });
  const add = btn('Add friend', () => {
    const f = readCode(paste.value);
    if (!f) { note.textContent = 'That is not an EkagraX code.'; return }
    put('friends', [...get('friends', []).filter(x => x.name !== f.name), f]); friends();
  }, 'card');
  const rows = [{name: 'You', min: mine, me: true}, ...get('friends', []).map(f => ({...f, min: f.week === week ? f.min : 0, old: f.week !== week}))]
    .sort((a, b) => b.min - a.min).map((p, i) => {
      const r = btn('', () => p.me || duel(p, mine), p.me ? 'card me' : 'card');
      r.append(el('div', 'row', el('b', '', `${i + 1}  ${p.name}`), el('span', 'dim', p.old ? 'no score this week' : hm(p.min))));
      return r;
    });
  screen('', el('h1', '', 'Friends'), el('p', 'dim', 'Focused this week. Tap a friend for the duel.'), ...rows, name, send, paste, add, note, btn('Back', home, 'quiet push'));
}

function duel(f, mine) {
  const side = (who, min) => { const d = el('div', '', lily(), el('b', '', who), el('div', 'big', hm(min)));
    d.style.setProperty('--p', .2 + .8 * min / Math.max(mine, f.min, 1)); return d };
  const gap = f.min - mine, n = Math.floor(gap / SESSION_MIN) + 1;
  const fill = el('i'); fill.style.width = (mine + f.min ? mine / (mine + f.min) * 100 : 50) + '%';
  screen('c', el('h1', '', 'The duel'), el('p', 'dim', 'Most focus by Sunday night'),
    el('div', 'vs', side('You', mine), el('em', '', 'vs'), side(f.name, f.min)), el('div', 'bar', fill),
    el('p', 'dim', gap > 0 ? `${hm(gap)} behind. ${n} focus session${n > 1 ? 's' : ''} puts you ahead.` : gap < 0 ? `You lead by ${hm(-gap)}.` : 'Dead even.'),
    btn('Focus now', startFocus, 'btn push'),
    btn('Remove friend', () => { put('friends', get('friends', []).filter(x => x.name !== f.name)); friends() }, 'quiet'), btn('Back', friends, 'quiet'));
}

function look() {
  screen('', el('h1', '', 'Your look'), el('div', 'arch', lily()),
    ...Object.keys(PAL).map(n => btn(n, () => setPal(n), 'card')),
    ...Object.keys(STYLE).map(n => btn(n, () => setSty(n), 'card')), btn('Done', home));
}

// shown over a limited app: a breath before opening, a daily limit, or a focus session
function blocked({pkg, name, mode}) {
  const title = {breath: 'Breathe in.', limit: 'Time is up.', focus: 'Stay a while.'}[mode];
  const line = {breath: `Do you want to open ${name}?`, limit: `${name} is locked until tomorrow.`, focus: `${name} waits until your lily blooms.`}[mode];
  const wait = el('p', 'dim'), go = btn(`Open ${name}`, () => Blocker.allow({pkg}).then(home, home), 'quiet');
  screen('c', el('div', 'arch', lily()), el('h1', '', title), el('p', 'dim', line), wait,
    btn(`Close ${name}`, async () => { await Blocker.goHome(); home() }, 'btn push'),
    mode === 'breath' ? go : null, mode === 'focus' ? btn('Back to my lily', focusScreen, 'quiet') : null);
  if (mode !== 'breath') return;
  let left = 5;
  const draw = () => { go.disabled = left > 0; wait.textContent = left > 0 ? `${left}\u2026` : ''; left-- };
  timer = setInterval(draw, 1000); draw();
}

async function route() {
  const p = await Blocker.pending();
  if (p.pkg) blocked(p); else if (get('until', 0)) focusScreen(); else home();
}
setPal(get('pal', 'Ember')); setSty(get('sty', 'Stargazer'));
document.addEventListener('visibilitychange', () => { if (!document.hidden) route() });
route();
