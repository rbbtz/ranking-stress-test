(function () {
  const R = window.Rank, $ = (id) => document.getElementById(id), KEY = 'ranking-stress-test-v1';
  const START = [['Saved searches', 4200, 1, 80, 3], ['Bulk edit', 900, 2, 80, 2], ['Single sign-on', 350, 3, 100, 2], ['Mobile upload', 3100, 1, 50, 2], ['Faster onboarding', 1500, 2, 80, 4], ['Weekly email report', 2600, 0.5, 80, 1], ['Public API', 260, 3, 50, 5], ['Dark mode', 5200, 0.25, 100, 2]].map(([name, reach, impact, confidence, effort]) => ({ name, reach, impact, confidence, effort }));
  let items = START.map((x) => ({ ...x })), off = 30, picks = 3;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.items) && s.items.length) ({ items, off, picks } = s); } catch (e) { /* use the sample */ }
  const el = (tag, text, props) => { const n = document.createElement(tag); if (text !== undefined && text !== null) n.textContent = text; Object.assign(n, props || {}); return n; };
  const pct = (x) => (x > 0 && x < 0.01 ? 'under 1%' : x > 0.99 && x < 1 ? 'over 99%' : `${Math.round(x * 100)}%`);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ items, off, picks })); } catch (e) { /* kept until the page closes */ } };
  const valid = (x) => x.name.trim() && x.reach > 0 && x.impact > 0 && x.confidence > 0 && x.confidence <= 100 && x.effort > 0;

  function results() {
    const good = items.filter(valid);
    picks = Math.min(picks, Math.max(1, good.length - 1)); $('picks').max = Math.max(1, good.length - 1); $('picks').value = picks; $('off').value = off;
    $('offtext').textContent = `within ${off}%`; $('picktext').textContent = `top ${picks}`;
    if (good.length < 2) { $('headline').textContent = 'Add at least two ideas to compare'; $('out').replaceChildren(); $('check').textContent = ''; return; }
    const res = R.simulate(good, off, picks).sort((a, b) => b.score - a.score);
    const plan = res.slice(0, picks), weak = [...plan].sort((a, b) => a.chosen - b.chosen)[0];
    $('headline').textContent = `"${res[0].item.name}" ranks first. It stays first ${pct(res[0].first)} of the time.`;
    $('sub').textContent = off === 0 ? 'With no error in the estimates, the order never changes. Move the slider to see what happens when they are off.' : `${weak.item.name} is the least certain part of the plan. It makes the ${picks === 1 ? 'top spot' : `top ${picks}`} in ${pct(weak.chosen)} of runs.`;
    const max = Math.max(...res.flatMap((r) => r.places));
    const head = el('tr'); head.append(el('th', 'Idea'), el('th', 'Score'), el('th', `Makes the top ${picks}`), ...res.map((_, i) => el('th', i + 1, { className: 'n' })));
    $('out').replaceChildren(head, ...res.map((r, i) => {
      const tr = el('tr', null, { className: i === picks - 1 ? 'cut' : '' });
      tr.append(el('th', r.item.name), el('td', Math.round(r.score).toLocaleString('en-US')), el('td', pct(r.chosen), { className: 'chosen' }));
      r.places.forEach((p, k) => { const td = el('td', p >= 0.05 ? Math.round(p * 100) : '', { className: 'n', title: `Place ${k + 1}: ${pct(p)} of runs` }); const a = p / max; td.style.background = `rgba(20,60,190,${a.toFixed(3)})`; td.style.color = a > 0.5 ? '#fff' : ''; tr.append(td); });
      return tr;
    }));
    clearTimeout(results.later);
    results.later = setTimeout(() => {
      if (off === 0) { $('check').textContent = 'Nothing to check while the estimates are exact.'; return; }
      const best = R.worthChecking(good, off, picks)[0], x = good[best.i];
      $('check').textContent = best.gain < 0.002 ? 'No single estimate would settle the plan. The ranking is already as firm as these numbers allow.' : `Check the ${best.part} estimate for "${x.name}" first. Of all the numbers here, getting that one right would do the most to settle which ideas make the top ${picks}.`;
    }, 120);
  }
  const FIELDS = [['name', 'Idea', 'text'], ['reach', 'Reach (people per quarter)', 'number'], ['impact', 'Impact (0.25 to 3)', 'number'], ['confidence', 'Confidence (%)', 'number'], ['effort', 'Effort (person-months)', 'number']];
  function editor() {
    const head = el('tr'); FIELDS.forEach(([, l]) => head.append(el('th', l))); head.append(el('th', ''));
    $('ideas').replaceChildren(head, ...items.map((x, i) => {
      const tr = el('tr');
      FIELDS.forEach(([k, l, type]) => { const td = el('td'), inp = el('input', null, { type, value: x[k] }); if (type === 'number') { inp.min = 0; inp.step = 'any'; } inp.setAttribute('aria-label', `${l} for ${x.name || 'new idea'}`); inp.oninput = () => { x[k] = type === 'number' ? Number(inp.value) : inp.value; save(); results(); }; td.append(inp); tr.append(td); });
      const td = el('td'), b = el('button', 'Remove', { type: 'button', className: 'quiet' }); b.setAttribute('aria-label', `Remove ${x.name || 'new idea'}`); b.onclick = () => { items.splice(i, 1); save(); editor(); results(); }; td.append(b); tr.append(td); return tr;
    }));
  }
  $('off').oninput = (e) => { off = Number(e.target.value); save(); results(); }; $('picks').oninput = (e) => { picks = Number(e.target.value); save(); results(); };
  $('add').onclick = () => { items.push({ name: '', reach: 1000, impact: 1, confidence: 80, effort: 2 }); editor(); $('ideas').lastChild.querySelector('input').focus(); };
  $('reset').onclick = () => { items = START.map((x) => ({ ...x })); off = 30; picks = 3; save(); editor(); results(); };
  editor(); results();
})();
