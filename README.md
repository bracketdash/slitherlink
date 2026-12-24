# Slitherlink Solver

Slitherlink (also called Loop the Loop or Fences) is a grid of dots with numbers in some of the squares. Draw one loop along the lines between the dots, with no branches or crossings, so that each number says how many of its square's four sides the loop runs along.

1. Go here: https://bracketdash.github.io/slitherlink/
2. Pick the board size: 5 × 5, 7 × 7 or 10 × 10.
3. Tap a square, then its clue from 0 to 3 (× takes it away). On a keyboard, the arrow keys move and the digits give clues; Backspace, Delete or . clears.
4. Tap Solve to draw the loop. If no loop fits, the bar turns red. If more than one does, it shows one and says so.
5. Or tap *Show one line* for just the next line of the loop, in green, and how it can be worked out from the ones shown so far.
6. Or fill in a random puzzle, one with exactly one answer.
7. **Auto** keeps showing lines until it's solved. With no puzzle in, it starts on a random one. Turn on *Auto goes on to another puzzle* to keep it going, and use the arrow at the top right to speed it up.

Undo goes back a step, whether that was Solve, one more line shown or a change to the puzzle, Clear empties the board, and the puzzle is saved in your browser. Changing size keeps the clues that still fit.

## How it works

The solver colors squares rather than drawing lines: each square is inside the loop or outside it, and everything off the board is outside. A line is on exactly where the squares on its two sides differ, so a clue counts how many of its neighbors differ from it, and around each dot the four squares can't go in, out, in, out (that would put four lines on one dot).

As it learns, it groups squares that must match or must differ (all of a 0's neighbors match it). Each clue and each dot tries every way of coloring the groups around it and keeps whatever all the ways that work agree on. The inside has to be able to join up and the outside has to reach the edge, or there'd be more than one loop. When that runs out, it tries each undecided group inside and then outside, and settles any that fail straight away; only then does it guess, coloring the biggest group left and carrying on. Looking for a second answer is how it knows there's more than one. A 10 × 10 puzzle takes a few hundredths of a second.

A board with only a few clues can have more loops to rule out than any search could finish, so the solver stops after four seconds and says so rather than freeze the page.

The random puzzles were made by drawing a random loop, writing in every clue, then taking clues away in a random order for as long as the answer stayed the only one.

Showing one step at a time uses plainer rules than the solver, the kind you'd use by hand, and picks the first step they settle. When they settle nothing, it takes the likeliest place to look from the full answer and says that one is harder to see.

## Built with

[Playset](https://bracketdash.github.io/playset/) draws the page: its stylesheet, the Auto button, the help window and the light / dark / system switch. Its utils plugin saves the puzzle with its undo history, moves between squares with the arrow keys, finds each square's row and column, and picks the random puzzles. All of it loads from jsDelivr, and the switch for how fast Auto goes comes from [Hatchlings](https://github.com/bracketdash/hatchlings), so the folder is just the page, `app.js` (the page's code), `solver.js` (the rules and the solver), `puzzles.js` (the random puzzles) and `styles.css`. Open `index.html` straight from disk, or see it live.

Tests: `npm install`, then `npm test`. `tests/solver.test.js` checks the rules, and the solver against a plain search that tries every set of squares a loop could go around (on 3 × 3 and 4 × 4 boards with no answer, one, or several), that each random puzzle has exactly one answer and solves quickly, and that the time limit holds. It also shows every puzzle a step at a time to the end, and checks that a step which gives a reason holds in every answer that fits what's shown, on puzzles with several answers. `tests/page.test.js` checks that `index.html` asks for the newest copy of each file. Run `npm run stamp` after changing one, so nobody's browser mixes the new page with an old file it had saved.
