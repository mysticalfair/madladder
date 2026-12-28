// Writes data/words.js (every word a player may enter), data/puzzles.js (one
// start/end pair per day) and data/solutions.js (a best route for each pair). Output is the same on every run.
//
// A pair is kept only if its shortest route is 4 or 5 steps twice over:
// through everyday words, and through the full dictionary.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);

const DAYS = 1500;
const REST = 90; // days before a start or end word may come back

// Never accepted, and never part of a puzzle.
const SLURS = 'coon cunt dago dike dyke fags gook gyps homo jews kike lezz nazi paki poof slut spic wogs yids'.split(' ');
// Fine to type, but not something to be handed as the day's puzzle.
const NOT_IN_PUZZLES = `anal anus arse balk bomb boob bong bums butt clit cock coke crap cums damn dead dick died dies dope drug
  dung evil fart fuck gang gore guns hell hemp hung jerk jism kill knob maim meth nude oral orgy pimp piss poop porn pube puke rape
  scum seed sexy shag shit slag slay suck teat tits turd twat wank weed whore`.split(/\s+/);

const four = (w) => /^[a-z]{4}$/.test(w);
const valid = new Set(require('an-array-of-english-words').filter(four).filter((w) => !SLURS.includes(w)));
const lists = require('wordlist-english');
const level = (...ns) => new Set(ns.flatMap((n) => [...lists[`english/${n}`], ...(lists[`english/american/${n}`] ?? [])])
  .filter((w) => valid.has(w) && !NOT_IN_PUZZLES.includes(w)));
const everyday = level(10, 20, 35);
// Plurals and the like make dull start and end words.
const ends = [...level(10, 20)].filter((w) => !/[^s]s$/.test(w)).sort();

function graph(words) {
  const buckets = new Map();
  for (const w of words) for (let i = 0; i < 4; i++) {
    const k = `${w.slice(0, i)}_${w.slice(i + 1)}`;
    buckets.has(k) ? buckets.get(k).push(w) : buckets.set(k, [w]);
  }
  const g = new Map([...words].map((w) => [w, []]));
  for (const b of buckets.values()) for (const a of b) for (const c of b) if (a !== c) g.get(a).push(c);
  return g;
}
function distances(g, from) {
  const d = new Map([[from, 0]]);
  for (const w of d.keys()) for (const n of g.get(w)) if (!d.has(n)) d.set(n, d.get(w) + 1);
  return d;
}

const gAll = graph(valid), gEveryday = graph(everyday);
const ok = (n) => n === 4 || n === 5;
const pairs = [];
for (const s of ends) {
  const a = distances(gAll, s), e = distances(gEveryday, s);
  for (const t of ends) if (ok(a.get(t)) && ok(e.get(t))) pairs.push([s, t]);
}

// Seeded shuffle (mulberry32), so a rebuild never changes published days.
let seed = 0x1adde4;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
for (let i = pairs.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
}

const lastUsed = new Map(), out = [], taken = new Set();
while (out.length < DAYS) {
  const day = out.length;
  const free = (w) => day - (lastUsed.get(w) ?? -Infinity) >= REST;
  const k = pairs.findIndex(([s, t], i) => !taken.has(i) && free(s) && free(t));
  if (k < 0) throw new Error(`ran out of pairs on day ${day}`);
  taken.add(k);
  out.push(pairs[k].join(''));
  pairs[k].forEach((w) => lastUsed.set(w, day));
}

// The shortest route through everyday words, by way of the commonest ones.
const rank = (w) => (common10.has(w) ? 0 : common20.has(w) ? 1 : 3);
const common10 = level(10), common20 = level(20);
function solve(from, to) {
  const left = distances(gEveryday, to);
  let routes = [{ path: [from], cost: 0 }];
  for (let n = left.get(from); n > 0; n--) {
    const best = new Map();
    for (const { path, cost } of routes) for (const w of gEveryday.get(path.at(-1))) {
      if (left.get(w) !== n - 1) continue;
      const c = cost + rank(w);
      if (!best.has(w) || c < best.get(w).cost) best.set(w, { path: [...path, w], cost: c });
    }
    routes = [...best.values()];
  }
  return routes[0].path;
}
const solutions = out.map((p) => solve(p.slice(0, 4), p.slice(4)).slice(1, -1).join(''));

const file = (name, doc, value) => writeFileSync(new URL(`../data/${name}.js`, import.meta.url),
  `// ${doc} Built by scripts/build-puzzles.mjs.\nexport const ${name} = '${value}';\n`);
file('words', 'Every accepted word, four letters each, run together.', [...valid].sort().join(''));
file('puzzles', 'One day per eight letters: start word, then end word.', out.join(''));
file('solutions', 'The words between start and end, one day per comma.', solutions.join(','));
console.log(`${valid.size} words, ${everyday.size} everyday, ${ends.length} possible ends, ${pairs.length} pairs, ${out.length} days`);
console.log(out.slice(0, 40).map((p) => p.slice(0, 4) + '>' + p.slice(4)).join(' '));
