# MadLadder

A daily word ladder. Turn the top word into the bottom word by changing one letter at a time, in 8 steps or fewer. Every step has to be a real word. There is one new ladder a day, the same for everyone.

## How it works

- Plain HTML, CSS and JavaScript, with no build step and no server.
- The best route is always 4 or 5 steps, both through everyday words and through the full dictionary.
- The player's own calendar date picks the ladder, so a new one appears at local midnight. Number 1 was 27 December 2026, and there are 1,500 before the list repeats.
- Progress and stats are kept in the browser. Someone who clears their data or uses a private window can play the day again.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The page |
| `game.js` | The rules, with no page code |
| `data/words.js` | Every accepted word |
| `data/puzzles.js` | One start and end word per day |
| `scripts/build-puzzles.mjs` | Makes both data files |

## Working on it

```sh
npm install
npm start         # serve it locally
npm test          # check the rules and every ladder
npm run puzzles   # rebuild the data files
```

Changing the word rules in `build-puzzles.mjs` reshuffles every day, including ones already played.

## Credits

Accepted words come from [an-array-of-english-words](https://www.npmjs.com/package/an-array-of-english-words), everyday words from [wordlist-english](https://www.npmjs.com/package/wordlist-english) (SCOWL). The typeface is DM Sans, under the Open Font License in `fonts/OFL.txt`.
