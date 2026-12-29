const native = window.Capacitor?.getPlatform() === 'android';
// in a browser or on iOS there is no blocker yet: show sample data in a browser, nothing on iOS
const Blocker = native ? Capacitor.Plugins.Blocker : {
  status: async () => ({usage: true, service: true}),
  limits: async () => ({apps: window.Capacitor?.getPlatform() === 'ios' ? [] : [{pkg: 'ig', name: 'Instagram', limit: 30, used: 24}], total: 102}),
  apps: async () => ({apps: [{pkg: 'yt', name: 'YouTube'}]}),
  pending: async () => ({}), setLimit: async () => {}, focus: async () => {}, allow: async () => {}, goHome: async () => {}, openSettings: async () => {}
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

async function home() {
  const [st, data] = await Promise.all([Blocker.status(), Blocker.limits()]);
  const setup = [['usage', 'Allow usage access', 'to count your minutes'], ['service', 'Turn on EkagraX in Accessibility', 'to pause and block apps']]
    .filter(([k]) => !st[k]).map(([k, t, why]) => btn(`${t}, ${why}`, () => k === 'service' ? disclose() : Blocker.openSettings({which: k}), 'card'));
  const cards = data.apps.map(a => {
    const fill = el('i'); fill.style.width = Math.min(100, a.used / a.limit * 100) + '%';
    const c = btn('', () => edit(a), 'card');
    c.append(el('div', 'row', el('b', '', a.name), el('span', 'dim', a.used >= a.limit ? 'Resting until tomorrow' : `${a.limit - a.used} min left`)), el('div', 'bar', fill));
    return c;
  });
  const ios = window.Capacitor?.getPlatform() === 'ios';
  screen('', el('h1', '', 'Today'), setup.length ? el('p', 'card', 'Your limits are OFF until you allow both permissions below.') : null, el('div', 'big', ios ? '' : `${Math.floor(data.total / 60)}h ${data.total % 60}m`),
    ios ? el('p', 'card', 'App blocking is not available on iPhone yet. Focus and the garden work.') : el('p', 'dim', 'on your phone'),
    ...setup, ...cards, ios ? null : btn('+ Add an app', pick, 'card'),
    btn('Start focus', startFocus, 'btn push'), btn('Night garden', garden, 'quiet'), btn('Colour and lily', look, 'quiet'));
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
  const s = el('select');
  for (const n of [5, 15, 30, 45, 60, 90, 120]) s.append(new Option(`${n} minutes a day`, n));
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

function look() {
  screen('', el('h1', '', 'Your look'), el('div', 'arch', lily()),
    ...Object.keys(PAL).map(n => btn(n, () => setPal(n), 'card')),
    ...Object.keys(STYLE).map(n => btn(n, () => setSty(n), 'card')), btn('Done', home));
}

// shown over a limited app: a breath before opening, a daily limit, or a focus session
function blocked({pkg, name, mode, extrasLeft = 2}) {
  const title = {breath: 'Breathe in.', limit: 'Enough for today.', focus: 'Stay a while.'}[mode];
  const line = {breath: `Do you want to open ${name}?`, limit: `${name} is resting until tomorrow.`, focus: `${name} waits until your lily blooms.`}[mode];
  const wait = el('p', 'dim'), why = el('textarea'), go = btn('', () => Blocker.allow({pkg, minutes: mode === 'limit' ? 5 : 0}).then(home), 'quiet');
  why.placeholder = 'What did you come here for?';
  screen('c', el('div', 'arch', lily()), el('h1', '', title), el('p', 'dim', line), mode === 'limit' && extrasLeft ? why : null, wait,
    btn(`Close ${name}`, async () => { await Blocker.goHome(); home() }, 'btn push'), mode === 'focus' || (mode === 'limit' && !extrasLeft) ? null : go);
  if (mode === 'limit' && !extrasLeft) wait.textContent = 'No extra time left today.';
  if (mode === 'focus') m.append(btn('Back to my lily', focusScreen, 'quiet'));
  if (mode === 'focus' || (mode === 'limit' && !extrasLeft)) return;
  let left = mode === 'breath' ? 5 : extrasLeft > 1 ? 30 : 60;
  const draw = () => {
    go.disabled = left > 0 || (mode === 'limit' && why.value.trim().length < 3);
    go.textContent = mode === 'breath' ? `Open ${name}` : `Give me 5 more minutes (${extrasLeft} left today)`;
    wait.textContent = left > 0 ? `${left}…` : '';
    left--;
  };
  why.oninput = () => { go.disabled = left >= 0 || why.value.trim().length < 3 };
  timer = setInterval(draw, 1000); draw();
}

async function route() {
  const p = await Blocker.pending();
  if (p.pkg) blocked(p); else if (get('until', 0)) focusScreen(); else home();
}
setPal(get('pal', 'Ember')); setSty(get('sty', 'Stargazer'));
document.addEventListener('visibilitychange', () => { if (!document.hidden) route() });
route();
