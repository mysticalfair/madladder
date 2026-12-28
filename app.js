import { MAX_STEPS, NO_STATS, addResult, currentStreak, dayNumber, outcome, problemWith, puzzleFor } from './game.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('madladder.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('madladder.' + key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } },
};

const day = dayNumber();
const { start, end, solution, best } = puzzleFor(day);
const saved = store.get('game', null);
const today = saved?.day === day ? saved : { steps: [] };
let first = today.steps; // the try that counts for stats and sharing
let retry = today.retry ?? null; // the latest try after solving it once, just for fun
let steps = retry ?? first; // the one on the ladder
let typing = '', message = '', busy = false;
const state = () => outcome(steps, end);
const save = () => store.set('game', { day, steps: first, retry });

// Anonymous counts for the owner: never the words typed. Ad blockers may stop
// the counter from loading, so give up quietly after ten seconds.
function count(event, title, tries = 20) {
  if (window.goatcounter?.count) window.goatcounter.count({ path: event, title, event: true });
  else if (tries) setTimeout(() => count(event, title, tries - 1), 500);
}

function countOnceToday(event, title) {
  if (store.get(event, 0) === day) return;
  store.set(event, day);
  count(event, title);
}

// ---- drawing ----
function fillRow(row, word) {
  row.replaceChildren(...[0, 1, 2, 3].map((i) => {
    const s = document.createElement('span');
    s.textContent = (word[i] ?? '').toUpperCase();
    return s;
  }));
}
const rows = Array.from({ length: MAX_STEPS + 1 }, () => $('board').appendChild(document.createElement('li')));

function draw() {
  const playing = state() === 'playing', now = steps.length + 1;
  rows.forEach((row, i) => {
    const entered = i === 0 ? start : steps[i - 1];
    const current = playing && i === now;
    // The end word waits on the last rung until the player types there.
    const word = entered ?? (current && typing ? typing : i === MAX_STEPS ? end : '');
    fillRow(row, word);
    row.className = [entered || i === MAX_STEPS ? 'filled' : '', current ? 'current' : '', i === 0 || i === MAX_STEPS ? 'end' : ''].join(' ');
    row.ariaLabel = word.toUpperCase() || 'Empty';
    if (current) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current');
  });
  const left = MAX_STEPS - steps.length;
  $('status').textContent = playing ? message || `${left} ${left === 1 ? 'step' : 'steps'} left${retry ? `. Best is ${best}.` : ''}` : `Next ladder in ${countdown()}`;
  document.body.classList.toggle('done', !playing);
  $('see-result').hidden = playing || busy;
}

function animate(el, name) {
  el.classList.remove(name);
  void el.offsetWidth; // restart it if it is already running
  el.classList.add(name);
}

// ---- playing ----
function press(key) {
  if (busy || state() !== 'playing') return;
  if (key === 'enter') return submit();
  message = '';
  if (key === 'delete') typing = typing.slice(0, -1);
  else if (typing.length < 4) typing += key;
  draw();
}

function submit() {
  message = problemWith(typing, steps.at(-1) ?? start);
  if (message) {
    draw();
    return animate(rows[steps.length + 1], 'shake');
  }
  steps = [...steps, typing];
  typing = '';
  if (retry) retry = steps; else first = steps;
  save();
  const result = state();
  if (!retry) record(result);
  if (result === 'playing') return draw();
  busy = true;
  draw();
  animate($('board'), result === 'won' ? 'wobble' : 'shake');
  setTimeout(() => { busy = false; draw(); showResult(); if (result === 'won') confetti(); }, 850);
}

/** Stats and counts, for the first try only. */
function record(result) {
  if (steps.length === 1) count('started', 'Entered a first word');
  if (result === 'playing') return;
  if (result === 'won') {
    count('solved', 'Solved');
    count(`solved-in-${steps.length}`, `Solved in ${steps.length}`);
  } else count('out-of-steps', 'Out of steps');
  store.set('stats', addResult(store.get('stats', NO_STATS), day, result === 'won'));
}

function tryAgain() {
  countOnceToday('try-again', 'Tapped Try again');
  retry = steps = [];
  typing = message = '';
  save();
  $('result').close();
  draw();
}

for (const line of ['qwertyuiop', 'asdfghjkl', '<zxcvbnm>']) {
  const div = $('keys').appendChild(document.createElement('div'));
  for (const c of line) {
    const key = { '>': 'enter', '<': 'delete' }[c] ?? c;
    const b = div.appendChild(document.createElement('button'));
    b.textContent = key.length > 1 ? key[0].toUpperCase() + key.slice(1) : key.toUpperCase();
    if (key.length > 1) b.className = 'wide';
    b.onpointerdown = (e) => e.preventDefault(); // keep focus where it is
    b.onclick = () => press(key);
  }
}
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || !$('help').hidden) return;
  if (e.key === 'Enter') {
    if (document.activeElement?.tagName === 'BUTTON') return; // that button's own click
    press('enter');
  } else if (e.key === 'Backspace') press('delete');
  else if (/^[a-z]$/i.test(e.key)) { document.activeElement?.blur(); press(e.key.toLowerCase()); }
});

// ---- how to play ----
function showHelp(on) {
  for (const id of ['help', 'help-foot']) $(id).hidden = !on;
  for (const id of ['board', 'play-foot']) $(id).hidden = on;
  store.set('seen', true);
}
for (const w of ['mild', 'mile', 'male']) {
  const row = document.querySelector('#help .ladder').appendChild(document.createElement('div'));
  row.className = 'filled';
  fillRow(row, w);
}
solution.forEach((w, i) => {
  const row = $('solution').appendChild(document.createElement('div'));
  row.className = i === 0 || i === best ? 'filled end' : 'filled';
  fillRow(row, w);
});
$('solution').ariaLabel = solution.join(', then ').toUpperCase().replaceAll(', THEN ', ', then ');
$('help-button').onclick = () => showHelp($('help').hidden);
$('play').onclick = () => { showHelp(false); $('play').blur(); };

// ---- popups ----
function showResult() {
  const won = state() === 'won', lost = !won && !retry, n = steps.length;
  let title = `Solved in ${n}`, note = `It can be done in ${best}.\nWant to try again?`;
  if (lost) [title, note] = ['Try again tomorrow', `Here’s how to do it in ${best}`];
  else if (!won) [title, note] = ['Out of steps', `The best is ${best}. Want to try again?`];
  else if (n < best) note = 'You beat our best!';
  // No ladder can be done in 3. In 5, a rare word might still find a 4.
  else if (n === best) note = n === 4 ? 'That’s the fewest steps possible' : 'You matched our best!';
  $('result').className = lost ? 'pop lost' : 'pop';
  $('result-title').textContent = title;
  $('result-note').textContent = note;
  $('solution').hidden = !lost;
  $('again').hidden = lost || (won && n <= best);
  $('share').hidden = lost;
  $('share').textContent = shareLabel();
  $('result').showModal();
  $('result').focus();
}
function confetti() {
  const canvas = $('confetti');
  if (!canvas.showPopover || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  canvas.showPopover(); // a popover, so it can fall in front of the popup
  const scale = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  const colors = ['#4F6F4C', '#8FB573', '#F2C14E', '#E58A5B', '#F8FBF1'];
  const box = $('result').getBoundingClientRect();
  const bits = Array.from({ length: 80 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return { x: w / 2 + side * box.width * 0.4, y: box.top + 20, vx: side * (Math.random() * 260 - 60), vy: -220 - Math.random() * 380,
      size: 6 + Math.random() * 5, turn: Math.random() * 6, spin: Math.random() * 10 - 5, color: colors[i % colors.length] };
  });
  const LIFE = 2600;
  let first, last;
  requestAnimationFrame(function frame(now) {
    first ??= now;
    const dt = Math.min((now - (last ?? now)) / 1000, 0.05), age = now - first;
    last = now;
    if (age >= LIFE) return canvas.hidePopover();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.min(1, (LIFE - age) / 600);
    for (const b of bits) {
      b.vy += 620 * dt;
      b.vx *= 1 - 0.8 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.turn += b.spin * dt;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turn);
      ctx.scale(1, Math.cos(b.turn * 1.7)); // flutter
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.size / 2, -b.size / 3, b.size, b.size / 1.5);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  });
}
const shareLabel = () => (retry ? 'Share first try' : 'Share');
$('again').onclick = tryAgain;
$('see-result').onclick = showResult;

function showStats() {
  const s = store.get('stats', NO_STATS);
  const facts = [['Played', s.played], ['Won', `${s.played ? Math.round((100 * s.won) / s.played) : 0}%`], ['Streak', currentStreak(s, day)], ['Best', s.best]];
  document.querySelector('#stats dl').replaceChildren(...facts.map(([name, value]) => {
    const div = document.createElement('div');
    div.append(Object.assign(document.createElement('dt'), { textContent: name }), Object.assign(document.createElement('dd'), { textContent: value }));
    return div;
  }));
  $('stats').showModal();
  $('stats').focus();
}
$('stats-button').onclick = () => { if (!busy) showStats(); };
for (const d of document.querySelectorAll('dialog')) {
  d.querySelector('.close').onclick = () => d.close();
  d.onclick = (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } };
}

$('share').onclick = async () => {
  countOnceToday('shared', 'Tapped Share');
  const text = `MadLadder ${day}\nSolved in ${first.length} of ${MAX_STEPS} 🪜`;
  const url = document.documentElement.dataset.noLink === undefined ? location.origin + location.pathname : '';
  const full = url ? `${text}\n${url}` : text;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { return await navigator.share({ text: full }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  let label = 'Copied';
  try { await navigator.clipboard.writeText(full); } catch { label = 'Couldn’t copy'; }
  $('share').textContent = label;
  setTimeout(() => { $('share').textContent = shareLabel(); }, 1800);
};

// ---- the clock ----
function countdown() {
  const now = new Date();
  const minutes = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 6e4);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}
function tick() {
  if (dayNumber() !== day) return location.reload(); // a new ladder is up
  document.querySelector('.countdown').textContent = countdown();
  if (state() !== 'playing') draw();
}
setInterval(tick, 10_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
addEventListener('storage', (e) => { // the same game in another tab
  if (e.key !== 'madladder.game') return;
  const game = store.get('game', null);
  if (game?.day !== day) return;
  first = game.steps;
  retry = game.retry ?? null;
  steps = retry ?? first;
  typing = message = '';
  if (state() === 'playing') $('result').close();
  draw();
});

// ---- scenery: [distance from the ladder, height, half-width, dark] ----
const TREES = {
  left: [[34, 140, 24, 1], [84, 250, 40, 0], [208, 200, 34, 0], [300, 150, 27, 1], [372, 270, 46, 0], [490, 210, 38, 1], [574, 320, 56, 0], [720, 180, 32, 1], [800, 280, 48, 0], [930, 230, 40, 1]],
  right: [[33, 120, 21, 1], [88, 290, 44, 0], [220, 170, 30, 1], [298, 320, 52, 0], [420, 190, 34, 1], [500, 290, 52, 0], [640, 220, 38, 0], [712, 150, 27, 1], [820, 300, 50, 0], [930, 200, 34, 1]],
};
for (const [side, trees] of Object.entries(TREES)) {
  document.querySelector('.trees.' + side).innerHTML = trees.map(([d, h, rx, dark]) => {
    const x = side === 'left' ? 1000 - d : d, ry = h * 0.42, cy = 334 - h + ry;
    return `<ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${dark ? '#A9C191' : '#BCD0A5'}"/><path d="M${x} 360V${cy + ry * 0.2}" stroke="#8A8465" stroke-width="${Math.max(4, rx * 0.13)}"/>`;
  }).join('');
}

draw();
tick();
if (!store.get('seen', false)) showHelp(true);
else if (state() !== 'playing') showResult();
