// End-to-end test on a running emulator with the debug APK installed: node test/e2e.mjs
import {execSync} from 'node:child_process';
const sh = c => { try { return execSync('timeout 40 adb ' + c, {encoding: 'utf8', stdio: ['pipe','pipe','pipe']}) } catch (e) { return e.stdout || '' } };
const sleep = s => new Promise(r => setTimeout(r, s * 1000));
const APP = 'app.ekagrax', OTHER = 'com.google.android.contacts', SVC = `${APP}/${APP}.BlockService`;
const front = () => (sh('shell dumpsys window').match(/mCurrentFocus=.*? u0 ([\w.]+)/) || [])[1];
let failed = 0;
const check = async (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (ok) return; failed++;
  console.log('  front:', front(), '| screen:', String(await text().catch(e => e.message)).replace(/\s+/g, ' ').slice(0, 200), '| limits:', await js('Capacitor.Plugins.Blocker.limits().then(JSON.stringify)').catch(() => '?')) };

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
const click = async label => { const ok = await js(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.innerText.includes(${JSON.stringify(label)})&&!b.disabled);b?.click();return !!b})()`); if (!ok) await check(false, `button "${label}" is there and enabled`); await sleep(3) };
const launch = async p => { sh(`shell monkey -p ${p} -c android.intent.category.LAUNCHER 1`); await sleep(7) };
const home = async () => { sh('shell input keyevent HOME'); await sleep(3) };

sh(`shell settings put secure enabled_accessibility_services '""'`);
// a system permission pop-up over the test app would hide it from the blocker and stop its clock
for (const perm of ['POST_NOTIFICATIONS', 'READ_CONTACTS', 'WRITE_CONTACTS', 'GET_ACCOUNTS', 'READ_PHONE_STATE', 'CALL_PHONE']) sh(`shell pm grant ${OTHER} android.permission.${perm}`);
sh(`shell am force-stop ${OTHER}`);
sh(`shell pm clear ${APP}`); sh(`shell appops set ${APP} GET_USAGE_STATS default`);
await launch(APP);
await check((await text()).includes('limits are OFF'), 'warns when permissions are missing');
await click('Turn on EkagraX');
await check((await text()).includes('Before you turn it on'), 'shows disclosure before Accessibility settings');
await click('No thanks');

sh(`shell appops set ${APP} GET_USAGE_STATS allow`);
sh(`shell settings put secure enabled_accessibility_services ${SVC}`); sh('shell settings put secure accessibility_enabled 1');
await home(); await launch(APP);
await check(!(await text()).includes('limits are OFF'), 'warning goes away once allowed');
await click('Continue');
await click('+ Add an app'); await click('Contacts'); await js('document.querySelector("select").value="15"'); await click('Save limit');
await check((await text()).includes('15 min left'), 'adds a limit through the screens');

await home(); await launch(OTHER);
await check(front() === APP && (await text()).includes('Breathe in.'), 'pauses before a limited app opens');
await sleep(5); await click('Open Contacts'); await sleep(8);
await check(front() === OTHER, 'lets you in after the breath and does not loop');

// real time-up: 1 minute limit, stay in the app past it
await js(`Capacitor.Plugins.Blocker.setLimit({pkg:"${OTHER}",minutes:1})`); await sleep(65);
await check(front() === APP && (await text()).includes('Time is up.'), 'blocks in the middle of a session when time runs out');
await check(!(await text()).includes('more minutes'), 'time-up screen offers no way in');
await home(); await launch(OTHER);
await check(front() === APP && (await text()).includes('Time is up.'), 'opening it again is blocked');
sh('shell input keyevent BACK'); await sleep(6);
await check(front() !== OTHER, 'the back button does not get you in');
const sneak = await js(`Capacitor.Plugins.Blocker.allow({pkg:"${OTHER}"}).then(()=>'allowed',()=>'refused')`);
await check(sneak === 'refused', 'the app itself refuses to unlock it');
await home(); await launch(APP); await click('Contacts');
await check((await text()).includes('Locked.') && !(await text()).includes('Remove limit'), 'a used-up limit cannot be changed today');
await click('Back');
await js(`Capacitor.Plugins.Blocker.setLimit({pkg:"${OTHER}",minutes:0})`);
await js(`Capacitor.Plugins.Blocker.setLimit({pkg:"${OTHER}",minutes:600})`); await home(); await launch(APP); await click('Contacts'); await click('Remove limit');
await check((await text()).includes('Are you sure?'), 'removing an unused limit asks first');
await check(await js(`[...document.querySelectorAll('button')].find(b=>b.innerText==='Loosen it').disabled`), 'and makes you wait');
await click('Keep my limit');

await js(`Capacitor.Plugins.Blocker.setLimit({pkg:"${OTHER}",minutes:60})`);
await click('Start focus');
await home(); await launch(OTHER);
await check(front() === APP && (await text()).includes('Stay a while.'), 'focus session blocks limited apps');
await home(); await launch(APP);
await check((await text()).includes('Give up'), 'focus timer is still there when you come back');
await click('Give up');
await check((await text()).includes('1 wilted'), 'giving up wilts a lily');

await home(); await launch(APP); await click('Friends and duels');
await js(`(()=>{const t=document.querySelector('textarea');t.value=makeCode('Rohan',weekOf(Date.now()),75)})()`); await click('Add friend');
await check((await text()).includes('Rohan'), 'a friend code adds them to the scorecard');
await click('Rohan');
await check((await text()).includes('1h 15m behind'), 'duel shows the gap');
sh('reboot'); await sleep(20);
for (let i = 0; i < 40 && sh('shell getprop sys.boot_completed').trim() !== '1'; i++) await sleep(5);
await sleep(30);
await js('1').catch(() => {});
await launch(OTHER);
await check(front() === APP, 'still blocks after a phone restart');
console.log(failed ? `${failed} FAILED` : 'ALL PASS'); process.exit(failed ? 1 : 0);
