const assert = require('node:assert'), s = require('../www/score.js');
const wed = new Date(2026, 11, 30, 10).getTime(), sunBefore = new Date(2026, 11, 27, 23).getTime(), mon = new Date(2026, 11, 28, 0, 5).getTime();
assert.strictEqual(s.weekOf(wed), '2026-12-28');
assert.strictEqual(s.minutesThisWeek([sunBefore, mon, wed], wed), 50);
assert.deepStrictEqual(s.readCode('beat me! ' + s.makeCode('Asha R:1', '2026-12-28', 75)), {name: 'Asha R:1', week: '2026-12-28', min: 75});
for (const bad of ['hello', 'EKX1:%:2026-12-28:5', 'EKX1:a:2026-12-28:999999', 'EKX1:a:2026-12-28:20000']) assert.strictEqual(s.readCode(bad), null, bad);
console.log('score ok');
