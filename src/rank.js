/* RICE scores under uncertainty. No page code. Every run uses the same seed, so results repeat. */
(function (root) {
  const RUNS = 4000;
  function random(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const normal = (next) => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  const PARTS = ['reach', 'impact', 'confidence', 'effort'];
  const score = (x) => (x.reach * x.impact * (x.confidence / 100)) / x.effort;

  // "Usually within 30%" means four times in five, and being off by a factor is as likely up as down.
  const spread = (percent) => Math.log(1 + percent / 100) / 1.2816;
  /*
   * Redraw each estimate and rank again, thousands of times. `sure` lists estimates to treat as exact,
   * written "row:part", which is how the page finds the estimate most worth checking.
   */
  function simulate(items, percent, picks, sure = []) {
    const next = random(20261223), sd = spread(percent), n = items.length, fixed = new Set(sure);
    const places = items.map(() => new Array(n).fill(0));
    for (let run = 0; run < RUNS; run++) {
      const drawn = items.map((x, i) => {
        const y = {};
        for (const p of PARTS) { const z = normal(next); y[p] = x[p] * (p === 'confidence' || fixed.has(`${i}:${p}`) ? 1 : Math.exp(sd * z)); }
        return { i, s: score(y) };
      }).sort((a, b) => b.s - a.s);
      drawn.forEach(({ i }, place) => { places[i][place]++; });
    }
    return items.map((x, i) => ({ item: x, score: score(x), places: places[i].map((c) => c / RUNS), first: places[i][0] / RUNS, chosen: places[i].slice(0, picks).reduce((a, b) => a + b, 0) / RUNS }));
  }
  // How settled the cut line is: 0 when every item is a coin flip, 1 when nothing ever crosses it.
  const settled = (result) => result.reduce((n, r) => n + Math.abs(2 * r.chosen - 1), 0) / result.length;
  function worthChecking(items, percent, picks) {
    const base = settled(simulate(items, percent, picks));
    return items.flatMap((x, i) => ['reach', 'impact', 'effort'].map((part) => ({ i, part, gain: settled(simulate(items, percent, picks, [`${i}:${part}`])) - base }))).sort((a, b) => b.gain - a.gain);
  }
  const api = { score, simulate, worthChecking, settled, spread };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Rank = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
