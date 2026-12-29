// Friend duels without a server: a score travels as a short code. ponytail: codes can be faked, add a server if that matters
const SESSION_MIN = 25;
function weekOf(t) { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }
const minutesThisWeek = (log, now) => log.filter(t => weekOf(t) === weekOf(now)).length * SESSION_MIN;
const makeCode = (name, week, min) => `EKX1:${encodeURIComponent(name)}:${week}:${min}`;
function readCode(text) {
  const m = /EKX1:([^:\s]{1,200}):(\d{4}-\d{1,2}-\d{1,2}):(\d{1,5})(?!\d)/.exec(text);
  if (!m || +m[3] > 7 * 24 * 60) return null;
  try { return {name: decodeURIComponent(m[1]).slice(0, 20), week: m[2], min: +m[3]} } catch { return null }
}
const hm = min => `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}m`;
if (typeof module !== 'undefined') module.exports = {weekOf, minutesThisWeek, makeCode, readCode};
