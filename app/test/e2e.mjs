// End-to-end test on a running emulator with the debug APK installed: node test/e2e.mjs
import {execSync} from 'node:child_process';
const sh = c => { try { return execSync('timeout 40 adb ' + c, {encoding: 'utf8', stdio: ['pipe','pipe','pipe']}) } catch (e) { return e.stdout || '' } };
const sleep = s => new Promise(r => setTimeout(r, s * 1000));
const APP = 'app.ekagrax', OTHER = 'com.google.android.contacts', SVC = `${APP}/${APP}.BlockService`;
const front = () => (sh('shell dumpsys window').match(/mCurrentFocus=.*? u0 ([\w.]+)/) || [])[1];
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++ };

async function js(expr) {
  const pid = sh(`shell pidof ${APP}`).trim();
  sh(`forward tcp:9333 localabstract:webview_devtools_remote_${pid}`);
  const page = (await (await fetch('http://127.0.0.1:9333/json')).json())[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no });
  const out = await new Promise(ok => { ws.onmessage = m => ok(JSON.parse(m.data)); ws.send(JSON.stringify({id: 1, method: 'Runtime.evaluate', params: {expression: expr, awaitPromise: true, returnByValue: true}})) });
  ws.close(); return out.result?.result?.value;
}
const text = () => js('document.querySelector("main").innerText');
const click = async label => { const ok = await js(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.includes(${JSON.stringify(label)})&&!b.disabled);b?.click();return !!b})()`); if (!ok) check(false, `button "${label}" is there and enabled`); await sleep(3) };
const launch = async p => { sh(`shell monkey -p ${p} -c android.intent.category.LAUNCHER 1`); await sleep(7) };
const home = async () => { sh('shell input keyevent HOME'); await sleep(3) };

sh(`shell settings put secure enabled_accessibility_services '""'`);
sh(`shell pm clear ${APP}`); sh(`shell appops set ${APP} GET_USAGE_STATS default`);
await launch(APP);
check((await text()).includes('limits are OFF'), 'warns when permissions are missing');
await click('Turn on EkagraX');
check((await text()).includes('Before you turn it on'), 'shows disclosure before Accessibility settings');
await click('No thanks');

sh(`shell appops set ${APP} GET_USAGE_STATS allow`);
sh(`shell settings put secure enabled_accessibility_services ${SVC}`); sh('shell settings put secure accessibility_enabled 1');
await home(); await launch(APP);
check(!(await text()).includes('limits are OFF'), 'warning goes away once allowed');
await click('+ Add an app'); await click('Contacts'); await js('document.querySelector("select").value="15"'); await click('Save limit');
check((await text()).includes('15 min left'), 'adds a limit through the screens');

await home(); await launch(OTHER);
check(front() === APP && (await text()).includes('Breathe in.'), 'pauses before a limited app opens');
await sleep(5); await click('Open Contacts'); await sleep(8);
check(front() === OTHER, 'lets you in after the breath and does not loop');

// real time-up: 1 minute limit, stay in the app past it
await js(`Capacitor.Plugins.Blocker.setLimit({pkg:"${OTHER}",minutes:1})`); await sleep(65);
check(front() === APP && (await text()).includes('Enough for today.'), 'blocks in the middle of a session when time runs out');
await js(`(()=>{const t=document.querySelector('textarea');t.value='checking a number';t.oninput()})()`); await sleep(31);
await click('Give me 5 more minutes'); await sleep(8);
check(front() === OTHER, 'extra 5 minutes opens the app');
const third = await js(`(async()=>{const B=Capacitor.Plugins.Blocker,a={pkg:"${OTHER}",minutes:5};await B.allow(a);try{await B.allow(a);return 'allowed'}catch(e){return 'refused'}})()`);
check(third === 'refused', 'no third extension in one day');

await home(); await launch(APP); await click('Contacts'); await click('Remove limit');
check((await text()).includes('Are you sure?'), 'removing a limit asks first');
check(await js(`[...document.querySelectorAll('button')].find(b=>b.innerText==='Loosen it').disabled`), 'and makes you wait');
await click('Keep my limit');

await js(`Capacitor.Plugins.Blocker.setLimit({pkg:"${OTHER}",minutes:60})`);
await click('Start focus');
await home(); await launch(OTHER);
check(front() === APP && (await text()).includes('Stay a while.'), 'focus session blocks limited apps');
await home(); await launch(APP);
check((await text()).includes('Stay a while.'), 'focus timer is still there when you come back');
await click('Give up');
check((await text()).includes('1 wilted'), 'giving up wilts a lily');

sh('reboot'); await sleep(20);
for (let i = 0; i < 40 && sh('shell getprop sys.boot_completed').trim() !== '1'; i++) await sleep(5);
await sleep(30);
await js('1').catch(() => {});
await launch(OTHER);
check(front() === APP, 'still blocks after a phone restart');
console.log(failed ? `${failed} FAILED` : 'ALL PASS'); process.exit(failed ? 1 : 0);
