(() => {
  const R = window.Rank,
    $ = (id) => document.getElementById(id),
    KEY = 'ranking-stress-test-v2';
  const START = [
    ['Saved searches', 4200, 1, 80, 3],
    ['Bulk edit', 900, 2, 80, 2],
    ['Single sign-on', 350, 3, 100, 2],
    ['Mobile upload', 3100, 1, 50, 2],
    ['Faster onboarding', 1500, 2, 80, 4],
    ['Weekly email report', 2600, 0.5, 80, 1],
    ['Public API', 260, 3, 50, 5],
    ['Dark mode', 5200, 0.25, 100, 2],
  ].map(([name, reach, impact, confidence, effort]) => ({ name, reach, impact, confidence, effort }));
  const fresh = () => ({ items: START.map((x) => ({ ...x })), off: 30, picks: 3, months: 6, mode: 'n' });
  let S = fresh(),
    seed = 0,
    wins = {},
    races = 0,
    frame = 0,
    tip = null;
  const el = (tag, text, props) => {
    const n = document.createElement(tag);
    if (text !== undefined && text !== null) n.textContent = text;
    Object.assign(n, props || {});
    return n;
  };
  const pct = (x) =>
    x > 0 && x < 0.01 ? 'under 1%' : x > 0.99 && x < 1 ? 'over 99%' : `${Math.round(x * 100)}%`;
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  // A link can come from anyone, so every field is checked before use.
  function clean(raw) {
    if (!raw || !Array.isArray(raw.items) || !raw.items.length) return null;
    const items = raw.items.slice(0, 40).map((x) => ({
      name: String(x.name || '').slice(0, 60),
      reach: num(x.reach, 0),
      impact: num(x.impact, 0),
      confidence: num(x.confidence, 0),
      effort: num(x.effort, 0),
      sure: Array.isArray(x.sure) ? x.sure.filter((p) => ['reach', 'impact', 'effort'].includes(p)) : [],
    }));
    return {
      items,
      off: Math.min(100, Math.max(0, num(raw.off, 30))),
      picks: num(raw.picks, 3),
      months: num(raw.months, 6),
      mode: raw.mode === 'm' ? 'm' : 'n',
    };
  }
  try {
    const h = location.hash.slice(1);
    S = (h && clean(JSON.parse(decodeURIComponent(h)))) || clean(JSON.parse(localStorage.getItem(KEY))) || S;
  } catch (_e) {
    /* use the sample */
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (_e) {
      /* kept until the page closes */
    }
  };
  const valid = (x) =>
    x.name.trim() && x.reach > 0 && x.impact > 0 && x.confidence > 0 && x.confidence <= 100 && x.effort > 0;
  const good = () => S.items.filter(valid),
    sureOf = (g) => g.flatMap((x, i) => (x.sure || []).map((p) => `${i}:${p}`));
  const limit = () => (S.mode === 'm' ? { months: S.months } : S.picks),
    planName = () => (S.mode === 'm' ? 'the plan' : S.picks === 1 ? 'first place' : `the top ${S.picks}`);

  function lanes() {
    const g = good();
    wins = {};
    races = 0;
    cancelAnimationFrame(frame);
    const order = R.simulate(g, 0, limit()).sort((a, b) => b.score - a.score);
    $('lanes').replaceChildren(
      ...order.map((r, k) => {
        const l = el('div', null, { className: 'lane' });
        l.dataset.i = r.i;
        l.append(
          el('span', k + 1, { className: 'no' }),
          el('span', r.item.name, { className: 'who' }),
          el('span', k + 1, { className: 'run' }),
          el('span', '', { className: 'place' }),
        );
        return l;
      }),
    );
    document.querySelectorAll('.run').forEach((n) => {
      n.style.transform = `translateX(${startX()}px)`;
    });
  }
  const startX = () => ($('lanes').clientWidth < 760 ? 190 : 330);
  function race(count) {
    const g = good();
    if (g.length < 2) return;
    cancelAnimationFrame(frame);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      finishX = $('lanes').clientWidth - document.querySelector('.place').offsetWidth - 40,
      x0 = startX(),
      nodes = [...document.querySelectorAll('.lane')];
    let left = count;
    (function next() {
      const o = R.race(g, S.off, ++seed, sureOf(g)),
        inPlan = new Set(R.plan(o, limit())),
        top = o[0].s,
        ms = still ? 0 : count > 1 ? 420 : 1900,
        t0 = performance.now();
      nodes.forEach((l) => {
        l.querySelector('.place').textContent = '';
        l.querySelector('.place').className = 'place';
      });
      (function step(now) {
        const t = ms ? Math.min(1, (now - t0) / ms) : 1;
        o.forEach((r, k) => {
          const l = nodes.find((n) => Number(n.dataset.i) === r.i),
            end = Math.max(0.12, r.s / top),
            jitter = Math.sin(t * 9 + r.i * 2) * 0.02 * (1 - t);
          l.querySelector('.run').style.transform =
            `translateX(${x0 + (finishX - x0) * Math.min(end, Math.max(0, end * (t * (2 - t)) + jitter))}px)`;
          if (t === 1) {
            const p = l.querySelector('.place');
            p.textContent = k + 1;
            if (inPlan.has(r.i)) p.classList.add('in');
          }
        });
        if (t < 1) {
          frame = requestAnimationFrame(step);
          return;
        }
        races++;
        wins[o[0].i] = (wins[o[0].i] || 0) + 1;
        left--;
        const tally = Object.entries(wins)
          .sort((a, b) => b[1] - a[1])
          .map(([i, n]) => `${g[i].name} ${n}`)
          .join(', ');
        $('call').textContent = left
          ? `Race ${races}`
          : races === 1
            ? `${g[o[0].i].name} wins this one. Yellow places make the plan.`
            : `Wins after ${races} races: ${tally}.`;
        if (left) frame = requestAnimationFrame(() => setTimeout(next, still ? 0 : 60));
      })(performance.now());
    })();
  }

  function controls(g) {
    const total = Math.ceil(g.reduce((n, x) => n + x.effort, 0));
    S.picks = Math.min(Math.max(1, S.picks), Math.max(1, g.length - 1));
    S.months = Math.min(Math.max(1, S.months), Math.max(1, total));
    $('off').value = S.off;
    $('offtext').textContent = `within ${S.off}%`;
    $('byn').setAttribute('aria-pressed', String(S.mode === 'n'));
    $('bym').setAttribute('aria-pressed', String(S.mode === 'm'));
    const l = $('limit');
    l.min = 1;
    l.max = S.mode === 'm' ? total : Math.max(1, g.length - 1);
    l.value = S.mode === 'm' ? S.months : S.picks;
    $('limitlabel').textContent = S.mode === 'm' ? 'The team has' : 'We can build';
    $('limittext').textContent = S.mode === 'm' ? `${S.months} person-months` : `the top ${S.picks}`;
  }
  // Checking every number means thousands more races, so a background worker does it. From a folder, where browsers block workers, the page does it instead.
  let last = null,
    asked = 0,
    worker;
  function worth(ask) {
    const here = () => R.worthChecking(...ask);
    try {
      worker ??= new Worker('src/worker.js');
    } catch {
      return here();
    }
    const id = asked;
    return new Promise((done) => {
      const hear = ({ data }) => {
        if (data.id !== id) return;
        worker.removeEventListener('message', hear);
        done(data.found);
      };
      worker.addEventListener('message', hear);
      worker.onerror = () => {
        done(here());
      };
      worker.postMessage({ id, ask });
    });
  }
  function results() {
    const g = good();
    controls(g);
    tip = null;
    $('lock').hidden = true;
    if (g.length < 2) {
      $('headline').textContent = 'Add at least two ideas to race';
      $('sub').textContent = '';
      $('out').replaceChildren();
      $('close').replaceChildren();
      $('check').textContent = '';
      last = null;
      return;
    }
    const res = R.simulate(g, S.off, limit(), sureOf(g)).sort((a, b) => b.score - a.score),
      base = new Set(
        R.plan(
          res.map((r) => ({ i: r.i, effort: r.item.effort })),
          limit(),
        ),
      );
    last = { g, res, base };
    const weak = res.filter((r) => base.has(r.i)).sort((a, b) => a.chosen - b.chosen)[0];
    $('headline').textContent = `Ranked first, ${res[0].item.name} wins ${pct(res[0].first)} of races`;
    $('sub').textContent =
      S.off === 0
        ? 'With no error in the estimates, the order never changes. Raise the margin of error to see how firm it is.'
        : weak
          ? `${weak.item.name} is the shakiest pick. It makes ${planName()} in ${pct(weak.chosen)} of races.`
          : 'No idea fits in that much time.';
    const max = Math.max(...res.flatMap((r) => r.places)),
      lastIn = Math.max(...res.map((r, k) => (base.has(r.i) ? k : -1)));
    const head = el('tr');
    head.append(
      el('th', 'Idea'),
      el('th', 'Score'),
      el('th', S.mode === 'm' ? 'Fits the plan' : `Makes the top ${S.picks}`),
      ...res.map((_, i) => el('th', i + 1, { className: 'n' })),
    );
    $('out').replaceChildren(
      head,
      ...res.map((r, k) => {
        const tr = el('tr', null, { className: k === lastIn && S.mode === 'n' ? 'cut' : '' });
        tr.append(
          el('th', r.item.name),
          el('td', Math.round(r.score).toLocaleString('en-US')),
          el('td', pct(r.chosen), { className: 'chosen' }),
        );
        r.places.forEach((p, q) => {
          const td = el('td', p >= 0.05 ? Math.round(p * 100) : '', {
              className: 'n',
              title: `Place ${q + 1}: ${pct(p)} of races`,
            }),
            a = p / max;
          td.style.background = `rgba(31,95,176,${a.toFixed(3)})`;
          td.style.color = a > 0.55 ? '#fff' : '';
          tr.append(td);
        });
        return tr;
      }),
    );
    const close = S.off ? R.tooClose(res).slice(0, 4) : [];
    $('close').replaceChildren(
      ...(close.length
        ? close.map(({ a, b, p }) => {
            const d = el('div', null, { className: 'duel' }),
              i = el('i');
            i.style.setProperty('--p', `${p * 100}%`);
            d.append(el('span', `${a.item.name} ${pct(p)}`), el('span', `${pct(1 - p)} ${b.item.name}`), i);
            return d;
          })
        : [el('p', 'None. Every pair has a clear leader at this margin of error.')]),
    );
    clearTimeout(results.later);
    $('check').textContent = 'Working out which number matters most';
    results.later = setTimeout(async () => {
      if (S.off === 0) {
        $('check').textContent = 'Nothing to measure while the estimates are exact.';
        return;
      }
      const mine = ++asked,
        best = (await worth([g, S.off, limit(), sureOf(g)]))[0];
      if (mine !== asked) return;
      if (!best || best.gain < 0.002) {
        $('check').textContent =
          'No single number would settle the plan. It is as firm as these estimates allow.';
        return;
      }
      tip = { x: g[best.i], part: best.part };
      $('check').textContent =
        `Find out the real ${best.part} of ${g[best.i].name}. Of every number here, that one does the most to settle ${planName()}.`;
      $('lock').hidden = false;
      $('lock').textContent = `Mark ${best.part} as checked`;
    }, 140);
  }
  const FIELDS = [
    ['name', 'Idea'],
    ['reach', 'Reach (people per quarter)'],
    ['impact', 'Impact (0.25 to 3)'],
    ['confidence', 'Confidence (%)'],
    ['effort', 'Effort (person-months)'],
  ];
  function editor() {
    const head = el('tr');
    FIELDS.forEach(([, l]) => head.append(el('th', l)));
    const last = el('th');
    last.setAttribute('aria-label', 'Remove');
    head.append(last);
    $('ideas').replaceChildren(
      head,
      ...S.items.map((x, i) => {
        const tr = el('tr');
        FIELDS.forEach(([k, l]) => {
          const td = el('td'),
            box = el('div', null, { className: 'cell' }),
            text = k === 'name',
            inp = el('input', null, { type: text ? 'text' : 'number', value: x[k] });
          if (!text) {
            inp.min = 0;
            inp.step = 'any';
          }
          inp.setAttribute('aria-label', `${l} for ${x.name || 'new idea'}`);
          inp.oninput = () => {
            x[k] = text ? inp.value : Number(inp.value);
            changed();
          };
          box.append(inp);
          if (['reach', 'impact', 'effort'].includes(k)) {
            const c = el('input', null, {
              type: 'checkbox',
              checked: (x.sure || []).includes(k),
              title: 'Confirmed',
            });
            c.setAttribute('aria-label', `${k} for ${x.name || 'new idea'} is confirmed`);
            box.classList.toggle('sure', c.checked);
            c.onchange = () => {
              x.sure = (x.sure || []).filter((p) => p !== k);
              if (c.checked) x.sure.push(k);
              box.classList.toggle('sure', c.checked);
              changed();
            };
            box.append(c);
          }
          td.append(box);
          tr.append(td);
        });
        const td = el('td'),
          b = el('button', 'Remove', { type: 'button', className: 'quiet' });
        b.setAttribute('aria-label', `Remove ${x.name || 'new idea'}`);
        b.onclick = () => {
          S.items.splice(i, 1);
          editor();
          changed();
        };
        td.append(b);
        tr.append(td);
        return tr;
      }),
    );
  }
  function changed() {
    save();
    results();
    lanes();
  }
  const say = (t) => {
    $('done').textContent = t;
    clearTimeout(say.t);
    say.t = setTimeout(() => {
      $('done').textContent = '';
    }, 3500);
  };
  const copy = async (text, ok) => {
    try {
      await navigator.clipboard.writeText(text);
      say(ok);
    } catch (_e) {
      $('pastebox').hidden = false;
      $('rows').value = text;
      $('rows').select();
      say('Copy it from the box below');
    }
  };
  function note() {
    const { res, base } = last;
    const inP = res.filter((r) => base.has(r.i)),
      out = res.filter((r) => !base.has(r.i)),
      close = R.tooClose(res).slice(0, 3);
    return [
      `Plan (${S.mode === 'm' ? `${S.months} person-months` : `top ${S.picks}`}, estimates usually within ${S.off}%)`,
      ...inP.map((r) => `- ${r.item.name}: makes the plan in ${pct(r.chosen)} of 4,000 runs`),
      '',
      'Not in the plan',
      ...out.map((r) => `- ${r.item.name}: ${pct(r.chosen)}`),
      ...(close.length
        ? [
            '',
            'Too close to call',
            ...close.map(({ a, b, p }) => `- ${a.item.name} beats ${b.item.name} ${pct(p)} of the time`),
          ]
        : []),
      ...(tip ? ['', `Measure first: ${tip.part} of ${tip.x.name}`] : []),
    ].join('\n');
  }
  $('race').onclick = () => race(1);
  $('ten').onclick = () => race(10);
  $('off').oninput = (e) => {
    S.off = Number(e.target.value);
    changed();
  };
  $('limit').oninput = (e) => {
    S[S.mode === 'm' ? 'months' : 'picks'] = Number(e.target.value);
    changed();
  };
  $('byn').onclick = () => {
    S.mode = 'n';
    changed();
  };
  $('bym').onclick = () => {
    S.mode = 'm';
    changed();
  };
  $('lock').onclick = () => {
    if (!tip) return;
    tip.x.sure = [...(tip.x.sure || []), tip.part];
    editor();
    changed();
  };
  $('add').onclick = () => {
    S.items.push({ name: '', reach: 1000, impact: 1, confidence: 80, effort: 2, sure: [] });
    editor();
    $('ideas').lastChild.querySelector('input').focus();
  };
  $('reset').onclick = () => {
    S = fresh();
    history.replaceState(null, '', location.pathname);
    editor();
    changed();
  };
  $('paste').onclick = () => {
    const b = $('pastebox');
    b.hidden = !b.hidden;
    $('paste').setAttribute('aria-expanded', String(!b.hidden));
    if (!b.hidden) $('rows').focus();
  };
  $('usepaste').onclick = () => {
    const r = R.fromText($('rows').value);
    if (!r.length) {
      say('No complete rows found. Each needs a name and four numbers.');
      return;
    }
    S.items = r;
    $('pastebox').hidden = true;
    editor();
    changed();
    say(`Added ${r.length} ideas`);
  };
  $('share').onclick = () =>
    copy(`${location.href.split('#')[0]}#${encodeURIComponent(JSON.stringify(S))}`, 'Link copied');
  $('memo').onclick = () => {
    if (last) copy(note(), 'Decision note copied');
  };
  let w = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== w) {
      w = innerWidth;
      lanes();
    }
  });
  editor();
  results();
  lanes();
  setTimeout(() => race(1), 500);
})();
