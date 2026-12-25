# Ranking Stress Test

**If the estimates are a little off, does the top of the roadmap change?**

[Open the live page](https://rbbtz.github.io/ranking-stress-test/)

[![Test](https://github.com/rbbtz/ranking-stress-test/actions/workflows/test.yml/badge.svg)](https://github.com/rbbtz/ranking-stress-test/actions/workflows/test.yml)

![Eight ideas racing in the lanes of a running track](docs/screenshot.png)

The sample backlog is invented. Replace it with your own and it stays in your browser.

## The problem

RICE scores rank ideas by reach, impact, confidence and effort. The result looks exact. The inputs are guesses, and a list sorted by guesses can flip when one of them moves a little.

In the sample, "Saved searches" ranks first. When estimates are usually within the set range, it stays first in only 43% of runs.

## Who it is for

**Primary user:** a product manager about to present a ranked list.

**Job to be done:** before I commit the team, tell me which decisions are solid and which one estimate is worth checking.

## What it does

| Feature | Why it is there |
|---|---|
| Places table | Shows how often each idea lands in each place, so a close call looks like one |
| Error slider | Teams differ in how well they estimate |
| Number of ideas you can build | The decision is who makes the cut, and the exact order matters less |
| What to find out first | Names the single estimate that would settle the list the most |
| One race at a time | A person who has watched the order change believes the table |
| Limit by team time | Fills the plan until the months run out, which is how most teams decide |
| Photo finishes | Names the pairs that the ranking cannot separate |
| Mark a number as confirmed | Shows how much firmer the plan gets after the research is done |
| Paste, link and decision note | Gets a real list in and a record of the decision out |

## How it works

Each run redraws reach, impact and effort at random, scores every idea and sorts the list. It does this 4,000 times. "Usually within 30%" means four times in five, and being too high is as likely as being too low.

To find the estimate worth checking, it treats each one as exact in turn and measures how much more settled the cut line becomes.

## How the design works

RICE is a ranking, and a ranking is a race. Each idea runs in its own flat color band, a nod to the program Otl Aicher led for the 1972 Munich Olympics. The race comes first and the table second, because the table makes sense once you have seen the order change. A dark place at the finish means the idea made the plan.

The colors come from one set in _A Dictionary of Color Combinations_, which Sanzo Wada began in the 1930s. Every project of mine uses the same set.

## Decisions

- **Confidence stays fixed.** It already describes doubt, so varying it would count doubt twice.
- **The same random seed every time.** The answer should change when the inputs change and at no other time.
- **No combined "risk score".** A second mystery number would repeat the problem.

## Limits

- Errors are independent here. In real life, one team often underestimates all of its effort.
- It tests the ranking and cannot tell you whether the ideas are good.
- Not tested with users yet. I would measure how often a team changes what it researches after seeing the result.

## Run it

Open `index.html` in a browser. There is nothing to install.

```
git clone https://github.com/rbbtz/ranking-stress-test
cd ranking-stress-test
npm test
```

## Quality checks

GitHub Actions runs these on every change:

| Check | Tool |
|---|---|
| Code style and common mistakes | [Biome](https://biomejs.dev) |
| Calculations | Node's built-in test runner |
| Every page in a real browser, at desktop and phone size | [Playwright](https://playwright.dev) |
| Accessibility rules, WCAG 2.1 AA | [axe](https://github.com/dequelabs/axe-core) |

The heaviest calculation runs in a Web Worker, so the page never freezes while it works.

```
npm install
npm run lint
npm test
npm run e2e
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. More of my work is on my GitHub page.

MIT license.
