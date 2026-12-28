import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_STEPS, NO_STATS, addResult, currentStreak, dayNumber, isWord, outcome, problemWith, puzzleFor } from '../game.js';
import { puzzles } from '../data/puzzles.js';
import { words } from '../data/words.js';

const all = words.match(/.{4}/g);
const oneApart = (a, b) => [...a].filter((c, i) => c !== b[i]).length === 1;
function shortest(from, to) {
  const d = new Map([[from, 0]]);
  for (const w of d.keys()) {
    if (w === to) return d.get(w);
    for (let i = 0; i < 4; i++) for (const c of 'abcdefghijklmnopqrstuvwxyz') {
      const n = w.slice(0, i) + c + w.slice(i + 1);
      if (!d.has(n) && isWord(n)) d.set(n, d.get(w) + 1);
    }
  }
}

test('every ladder takes 4 or 5 steps at best', () => {
  for (let day = 1; day <= puzzles.length / 8; day++) {
    const { start, end } = puzzleFor(day);
    const n = shortest(start, end);
    assert.ok(n === 4 || n === 5, `day ${day}: ${start} > ${end} takes ${n}`);
  }
});
test('every solution is a valid best route', () => {
  for (let day = 1; day <= puzzles.length / 8; day++) {
    const { start, end, solution, best } = puzzleFor(day);
    assert.ok(best === 4 || best === 5);
    assert.deepEqual([solution[0], solution.at(-1), solution.length], [start, end, best + 1]);
    for (let i = 1; i <= best; i++) assert.equal(problemWith(solution[i], solution[i - 1]), '', `day ${day}: ${solution}`);
  }
});
test('no ladder comes up twice', () => {
  const p = puzzles.match(/.{8}/g);
  assert.equal(new Set(p).size, p.length);
});
test('words are clean four-letter entries', () => {
  assert.equal(new Set(all).size, all.length);
  assert.ok(all.every((w) => /^[a-z]{4}$/.test(w)));
});
test('the day follows the local calendar', () => {
  assert.equal(dayNumber(new Date(2026, 11, 27, 0, 0)), 1);
  assert.equal(dayNumber(new Date(2026, 11, 27, 23, 59)), 1);
  assert.equal(dayNumber(new Date(2026, 11, 28, 0, 0)), 2);
  assert.equal(dayNumber(new Date(2027, 11, 27, 12)), 366);
});
test('days before the start and past the end still have a ladder', () => {
  for (const d of [-5000, 0, 1500, 1501, 99999]) assert.match(puzzleFor(d).start + puzzleFor(d).end, /^[a-z]{8}$/);
});
test('steps are checked', () => {
  assert.equal(problemWith('cord', 'cold'), '');
  assert.match(problemWith('col', 'cold'), /four/);
  assert.match(problemWith('cold', 'cold'), /one letter/);
  assert.match(problemWith('worb', 'word'), /WORB isn/);
  assert.match(problemWith('warm', 'word'), /only one/);
  assert.ok(oneApart('cold', 'cord'));
});
test('win on the last step, lose after it', () => {
  const seven = Array(MAX_STEPS - 1).fill('cord');
  assert.equal(outcome([], 'warm'), 'playing');
  assert.equal(outcome(seven, 'warm'), 'playing');
  assert.equal(outcome([...seven, 'warm'], 'warm'), 'won');
  assert.equal(outcome([...seven, 'ward'], 'warm'), 'lost');
});
test('streaks', () => {
  let s = addResult(NO_STATS, 1, true);
  s = addResult(s, 2, true);
  assert.equal(addResult(s, 2, true), s);
  assert.equal(currentStreak(s, 3), 2);
  assert.equal(currentStreak(s, 4), 0);
  s = addResult(s, 4, true);
  assert.deepEqual([s.streak, s.best, s.played], [1, 2, 3]);
  s = addResult(s, 5, false);
  assert.deepEqual([s.streak, s.best, s.won], [0, 2, 3]);
});
