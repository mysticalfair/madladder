// Pure game rules: no page, no storage. Used by app.js and the tests.
import { words } from './data/words.js';
import { puzzles } from './data/puzzles.js';
import { solutions } from './data/solutions.js';

export const MAX_STEPS = 7;
const FIRST_DAY = Date.UTC(2026, 11, 27); // ladder number 1
const COUNT = puzzles.length / 8;
const between = solutions.split(',');
const valid = new Set(words.match(/.{4}/g));

/** Ladder number for the player's own calendar date. */
export function dayNumber(date = new Date()) {
  return Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - FIRST_DAY) / 864e5) + 1;
}

export function puzzleFor(day) {
  const n = (((day - 1) % COUNT) + COUNT) % COUNT;
  const start = puzzles.slice(n * 8, n * 8 + 4), end = puzzles.slice(n * 8 + 4, n * 8 + 8);
  // solution: a shortest route through everyday words. A rare word can beat it.
  const solution = [start, ...between[n].match(/.{4}/g), end];
  return { start, end, solution, best: solution.length - 1 };
}

export const isWord = (w) => valid.has(w);

/** Why this word can't be the next step, or '' if it can. */
export function problemWith(word, previous) {
  if (word.length < 4) return 'Type four letters';
  const changed = [...word].filter((c, i) => c !== previous[i]).length;
  if (changed === 0) return 'Change one letter';
  if (!isWord(word)) return `${word.toUpperCase()} isn’t a word`;
  if (changed > 1) return 'Change only one letter';
  return '';
}

/** steps: words entered so far, without the start word. */
export function outcome(steps, end) {
  if (steps.at(-1) === end) return 'won';
  return steps.length >= MAX_STEPS ? 'lost' : 'playing';
}

/** Stats after finishing a day. Finishing the same day twice changes nothing. */
export function addResult(stats, day, won) {
  if (stats.lastDay >= day) return stats;
  const streak = won ? (stats.lastDay === day - 1 ? stats.streak : 0) + 1 : 0;
  return { played: stats.played + 1, won: stats.won + won, streak, best: Math.max(stats.best, streak), lastDay: day };
}
export const NO_STATS = { played: 0, won: 0, streak: 0, best: 0, lastDay: 0 };

/** The streak to show today: it ends once a day has been missed. */
export const currentStreak = (stats, day) => (stats.lastDay >= day - 1 ? stats.streak : 0);
