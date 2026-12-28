import { MAX_STEPS, NO_STATS, addResult, currentStreak, dayNumber, outcome, problemWith, puzzleFor } from './game.js';

const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('madladder.' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('madladder.' + key, JSON.stringify(value)); } catch { /* private mode: play on without saving */ } },
};

const day = dayNumber();
const { start, end } = puzzleFor(day);
const saved = store.get('game', null);
let steps = saved?.day === day ? saved.steps : [];
let typing = '', message = '', busy = false;
const state = () => outcome(steps, end);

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
  $('status').textContent = playing ? message || `${left} ${left === 1 ? 'step' : 'steps'} left` : `Next ladder in ${countdown()}`;
  document.body.classList.toggle('done', !playing);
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
  store.set('game', { day, steps });
  draw();
  const result = state();
  if (result === 'playing') return;
  store.set('stats', addResult(store.get('stats', NO_STATS), day, result === 'won'));
  busy = true;
  animate($('board'), result === 'won' ? 'wobble' : 'shake');
  setTimeout(() => { busy = false; showResult(); }, 850);
}

for (const line of ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<']) {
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
$('help-button').onclick = () => showHelp($('help').hidden);
$('play').onclick = () => { showHelp(false); $('play').blur(); };

// ---- popups ----
function showResult() {
  const won = state() === 'won';
  $('result').className = won ? 'pop' : 'pop lost';
  $('result-title').textContent = won ? `Solved in ${steps.length}` : 'Try again tomorrow';
  $('result-more').hidden = !won;
  $('result').showModal();
  $('result').focus();
}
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
  const text = `MadLadder ${day}\nSolved in ${steps.length} of ${MAX_STEPS} 🪜`;
  const url = document.documentElement.dataset.noLink === undefined ? location.origin + location.pathname : '';
  const full = url ? `${text}\n${url}` : text;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { return await navigator.share({ text: full }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  let label = 'Copied';
  try { await navigator.clipboard.writeText(full); } catch { label = 'Couldn’t copy'; }
  $('share').textContent = label;
  setTimeout(() => { $('share').textContent = 'Share'; }, 1800);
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
  if (game?.day === day && game.steps.length > steps.length) { steps = game.steps; typing = ''; draw(); }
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
