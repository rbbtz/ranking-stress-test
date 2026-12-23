const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../src/rank.js');
const x = (name, reach, impact, confidence, effort) => ({ name, reach, impact, confidence, effort });
test('RICE score', () => assert.equal(R.score(x('a', 1000, 2, 50, 4)), 250));
test('exact estimates never change the order', () => {
  const r = R.simulate([x('a', 300, 1, 100, 1), x('b', 200, 1, 100, 1), x('c', 100, 1, 100, 1)], 0, 1);
  assert.deepEqual(
    r.map((y) => y.first),
    [1, 0, 0],
  );
  assert.equal(R.settled(r), 1);
});
test('two equal ideas split first place evenly', () => {
  const [a, b] = R.simulate([x('a', 100, 1, 100, 1), x('b', 100, 1, 100, 1)], 40, 1);
  assert.ok(Math.abs(a.first - 0.5) < 0.03);
  assert.ok(Math.abs(a.first + b.first - 1) < 1e-9);
});
test('every row of places adds up to one, and top-n adds up to n', () => {
  const r = R.simulate(
    [x('a', 9, 1, 80, 1), x('b', 8, 1, 80, 1), x('c', 7, 2, 80, 2), x('d', 2, 1, 80, 1)],
    50,
    2,
  );
  r.forEach((y) => assert.ok(Math.abs(y.places.reduce((m, n) => m + n, 0) - 1) < 1e-9));
  assert.ok(Math.abs(r.reduce((m, y) => m + y.chosen, 0) - 2) < 1e-9);
});
test('the simulation matches the exact answer for two ideas', () => {
  // log(score ratio) is normal with six independent errors, so the chance is a normal probability.
  const [a] = R.simulate([x('a', 130, 1, 100, 1), x('b', 100, 1, 100, 1)], 30, 1);
  const z = Math.log(1.3) / (R.spread(30) * Math.sqrt(6));
  const cdf = (t) => {
    let s = 0;
    for (let u = -8; u < t; u += 0.001) s += Math.exp((-u * u) / 2) * 0.001;
    return s / Math.sqrt(2 * Math.PI);
  };
  assert.ok(Math.abs(a.first - cdf(z)) < 0.025);
});
test('"usually within 30%" covers four draws in five', () =>
  assert.ok(Math.abs(Math.exp(1.2816 * R.spread(30)) - 1.3) < 1e-9));
test('a months limit keeps going down the list for ideas that still fit', () => {
  const o = [
    { i: 0, effort: 3 },
    { i: 1, effort: 4 },
    { i: 2, effort: 2 },
  ];
  assert.deepEqual(R.plan(o, { months: 5 }), [0, 2]);
  assert.deepEqual(R.plan(o, 2), [0, 1]);
});
test('one idea beats another as often as the other loses', () => {
  const r = R.simulate([x('a', 9, 1, 80, 1), x('b', 8, 1, 80, 1), x('c', 3, 1, 80, 1)], 40, 1);
  assert.ok(Math.abs(r[0].beats[1] + r[1].beats[0] - 1) < 1e-9);
  assert.equal(R.tooClose(r)[0].b.item.name, 'b');
});
test('an estimate marked as checked never moves', () => {
  const items = [x('a', 9, 1, 80, 1), x('b', 8, 1, 80, 1)],
    sure = ['0:reach', '0:impact', '0:effort', '1:reach', '1:impact', '1:effort'];
  assert.equal(R.simulate(items, 80, 1, sure)[0].first, 1);
});
test('pasted rows survive tabs, commas in names and bad lines', () => {
  const r = R.fromText(
    'Idea\tReach\tImpact\tConfidence\tEffort\nBulk edit\t900\t2\t80%\t2\nSearch, saved,4200,1,80,3\nbroken,1,2',
  );
  assert.deepEqual(
    r.map((y) => [y.name, y.reach, y.confidence]),
    [
      ['Bulk edit', 900, 80],
      ['Search, saved', 4200, 80],
    ],
  );
});
