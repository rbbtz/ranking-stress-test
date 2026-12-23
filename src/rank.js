/* RICE scores under uncertainty. No page code. Every run uses the same seed, so results repeat. */
((root) => {
  const RUNS = 4000;
  function random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const normal = (next) => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  const PARTS = ['reach', 'impact', 'confidence', 'effort'];
  const score = (x) => (x.reach * x.impact * (x.confidence / 100)) / x.effort;

  // "Usually within 30%" means four times in five, and being off by a factor is as likely up as down.
  const spread = (percent) => Math.log(1 + percent / 100) / 1.2816;
  /*
   * Redraw each estimate and rank again, thousands of times. `sure` lists estimates to treat as exact,
   * written "row:part", which is how the page finds the estimate most worth checking.
   */
  function drawRun(items, sd, fixed, next) {
    return items
      .map((x, i) => {
        const y = {};
        for (const p of PARTS) {
          const z = normal(next);
          y[p] = x[p] * (p === 'confidence' || fixed.has(`${i}:${p}`) ? 1 : Math.exp(sd * z));
        }
        return { i, s: score(y), effort: x.effort };
      })
      .sort((a, b) => b.s - a.s);
  }
  // Which ideas make the plan: the first few, or every idea in order that still fits in the months available.
  function plan(order, limit) {
    if (typeof limit === 'number') return order.slice(0, limit).map((o) => o.i);
    let left = limit.months;
    return order
      .filter((o) => {
        if (o.effort > left + 1e-9) return false;
        left -= o.effort;
        return true;
      })
      .map((o) => o.i);
  }
  function simulate(items, percent, limit, sure = []) {
    const next = random(20261223),
      sd = spread(percent),
      n = items.length,
      fixed = new Set(sure);
    const places = items.map(() => new Array(n).fill(0)),
      beats = items.map(() => new Array(n).fill(0)),
      chosen = new Array(n).fill(0);
    for (let run = 0; run < RUNS; run++) {
      const drawn = drawRun(items, sd, fixed, next);
      drawn.forEach(({ i }, place) => {
        places[i][place]++;
        for (let k = place + 1; k < n; k++) beats[i][drawn[k].i]++;
      });
      for (const i of plan(drawn, limit)) chosen[i]++;
    }
    return items.map((x, i) => ({
      i,
      item: x,
      score: score(x),
      places: places[i].map((c) => c / RUNS),
      beats: beats[i].map((c) => c / RUNS),
      first: places[i][0] / RUNS,
      chosen: chosen[i] / RUNS,
    }));
  }
  // One run with its own seed, for the race on the page.
  const race = (items, percent, seed, sure = []) =>
    drawRun(items, spread(percent), new Set(sure), random(seed * 7919 + 17));
  // Pairs whose order is close to a coin flip.
  function tooClose(result, margin = 0.1) {
    const out = [];
    for (const a of result)
      for (const b of result)
        if (a.i < b.i && Math.abs(a.beats[b.i] - 0.5) <= margin) out.push({ a, b, p: a.beats[b.i] });
    return out.sort((x, y) => Math.abs(x.p - 0.5) - Math.abs(y.p - 0.5));
  }
  // Rows pasted from a spreadsheet: idea, reach, impact, confidence, effort.
  function fromText(text) {
    return text
      .split(/\r?\n/)
      .map((l) => l.split(l.includes('\t') ? '\t' : ',').map((c) => c.trim()))
      .filter((c) => c.length >= 5)
      .map((c) => {
        const [r, i, f, e] = c.slice(-4).map((v) => Number(v.replace(/[%$,\s]/g, '')));
        return {
          name: c.slice(0, -4).join(', ').slice(0, 60),
          reach: r,
          impact: i,
          confidence: f,
          effort: e,
        };
      })
      .filter(
        (x) =>
          x.name && x.reach > 0 && x.impact > 0 && x.confidence > 0 && x.confidence <= 100 && x.effort > 0,
      );
  }
  // How settled the cut line is: 0 when every item is a coin flip, 1 when nothing ever crosses it.
  const settled = (result) => result.reduce((n, r) => n + Math.abs(2 * r.chosen - 1), 0) / result.length;
  function worthChecking(items, percent, limit, sure = []) {
    const base = settled(simulate(items, percent, limit, sure));
    return items
      .flatMap((_x, i) =>
        ['reach', 'impact', 'effort']
          .filter((part) => !sure.includes(`${i}:${part}`))
          .map((part) => ({
            i,
            part,
            gain: settled(simulate(items, percent, limit, [...sure, `${i}:${part}`])) - base,
          })),
      )
      .sort((a, b) => b.gain - a.gain);
  }
  const api = { score, race, plan, tooClose, fromText, simulate, worthChecking, settled, spread };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Rank = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
