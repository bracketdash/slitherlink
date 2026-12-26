/* Slitherlink: the page. The rules and the solver live in solver.js; play.js has the moves, hints, Auto and saving. */
(() => {
  "use strict";
  const S = window.SlitherlinkSolver;
  const MAX_MS = 5000; // past this, the solver gives up rather than freeze the page
  const LINE = 1, CROSS = 2; // the marks: part of the loop, or crossed out

  const boardEl = document.getElementById("board");
  const svg = document.getElementById("loop");
  const padEl = document.getElementById("pad");

  const linesOf = (marks) => marks.flatMap((m, k) => (m === LINE ? [k] : []));

  /* ---------- the board ---------- */

  let squares = [];
  let builtFor = 0;

  function build(n) {
    if (builtFor === n) return;
    builtFor = n;
    boardEl.dataset.size = n;
    boardEl.style.setProperty("--n", n);
    squares.forEach((el) => el.remove());
    squares = [];
    for (let i = 0; i < n * n; i++) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "ps-plain sq";
      el.dataset.i = i;
      boardEl.appendChild(el);
      squares.push(el);
    }
    svg.setAttribute("viewBox", `0 0 ${n} ${n}`);
  }

  const SIDES = ["above", "below", "left", "right"]; // as shape.sides has them

  function draw(page) {
    const { size, cells } = page.puzzle, { setup } = page;
    build(size);
    boardEl.classList.toggle("is-playing", !setup);
    const shape = S.shape(size), marks = setup ? [] : page.marks;
    squares.forEach((el, i) => {
      const v = cells[i], [r, c] = Playset.grid.rowCol(i, size);
      const drawn = SIDES.filter((_, s) => marks[shape.sides[i][s]] === LINE);
      el.textContent = v >= 0 ? v : "";
      el.classList.toggle("is-selected", i === page.selected);
      el.classList.toggle("is-full", v > 0 && drawn.length === v);
      el.classList.toggle("is-error", v >= 0 && drawn.length > v);
      el.tabIndex = i === page.selected ? 0 : -1;
      el.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}: ${v >= 0 ? `clue ${v}` : "no clue"}${drawn.length ? `, line ${drawn.join(", ")}` : ""}`);
    });
    // The loop, then the dots on top of it. Dots where lines branch are red.
    const lines = marks.map((m, k) => {
      if (!m) return "";
      const [a, b] = shape.ends[k].map((d) => Playset.grid.rowCol(d, size + 1));
      if (m === CROSS) {
        const x = (a[1] + b[1]) / 2, y = (a[0] + b[0]) / 2, d = 0.09;
        return `<path class="cross" d="M${x - d} ${y - d}L${x + d} ${y + d}M${x + d} ${y - d}L${x - d} ${y + d}" />`;
      }
      return `<line class="${page.by[k] ? "is-found" : ""}${page.latest.has(k) ? " is-new" : ""}" x1="${a[1]}" y1="${a[0]}" x2="${b[1]}" y2="${b[0]}" />`;
    });
    const dots = shape.at.map((at, d) => {
      const [y, x] = Playset.grid.rowCol(d, size + 1);
      const branch = at.filter((k) => marks[k] === LINE).length > 2;
      return `<circle cx="${x}" cy="${y}" r="${branch ? 0.12 : 0.07}"${branch ? ' class="is-error"' : ""} />`;
    });
    svg.innerHTML = `<g class="lines">${lines.join("")}</g><g class="dots">${dots.join("")}</g>`;
  }

  /** Give square `i` the clue `v` (-1 for none). */
  function put(page, i, v) {
    if (!page.setup) return;
    const cells = page.puzzle.cells.slice();
    cells[i] = v;
    page.change({ ...page.puzzle, cells });
  }

  /** A line, then a cross, then nothing. */
  const cycle = (page, k) => page.mark([[k, (page.marks[k] + 1) % 3]]);

  /** Where a line is, in words: above or left of a square, or below or right of one at the edge. */
  function where(k, n) {
    const shape = S.shape(n), across = k < shape.across, [before, after] = shape.beside[k], i = after < 0 ? before : after;
    return `${after < 0 ? (across ? "below" : "right of") : (across ? "above" : "left of")} row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`;
  }

  const page = window.PuzzlePage({
    key: "slitherlink",
    most: CROSS,
    things: "lines",
    none: "No loop fits these clues.",
    how: {
      play: "Tap between two dots to draw a line. Tap again to cross it out, and once more to clear it.",
      setup: "Tap a square and give it its clue.",
    },
    read: (s) => (S.SIZES.includes(s.size) && Array.isArray(s.cells) && s.cells.length === s.size * s.size && s.cells.every((v) => Number.isInteger(v) && v >= -1 && v <= 3) ? { size: s.size, cells: s.cells.slice() } : null),
    random(size = 5, last) {
      const text = Playset.random.another(SlitherlinkPuzzles[size], last && last.size === size ? last.cells.map((v) => (v < 0 ? "." : v)).join("") : null);
      return { size, cells: [...text].map((x) => (x === "." ? -1 : +x)) };
    },
    clear: (p) => ({ size: p.size, cells: new Array(p.size * p.size).fill(-1) }),
    blank: (p) => p.cells.every((v) => v < 0),
    resize(p, n) {
      const cells = new Array(n * n).fill(-1);
      p.cells.forEach((v, i) => {
        const [r, c] = Playset.grid.rowCol(i, p.size);
        if (v >= 0 && r < n && c < n) cells[r * n + c] = v;
      });
      return { size: n, cells };
    },
    count: (p) => S.shape(p.size).lines,
    places: (p) => p.cells.length,
    solve(p) {
      const answers = S.solveAll(p.size, p.cells, 2, MAX_MS);
      const all = answers.map((loop) => { const a = new Array(S.shape(p.size).lines).fill(0); loop.forEach((k) => { a[k] = LINE; }); return a; });
      return Object.assign(all, { gaveUp: answers.gaveUp });
    },
    right: (mark, answer) => !mark || (mark === LINE) === (answer === LINE),
    next(p, marks, answer) {
      const s = S.next(p.size, p.cells, linesOf(marks), linesOf(answer));
      return s && { got: [[s.line, LINE]], words: `The line ${where(s.line, p.size)} is part of the loop. ${s.why || "This one is harder to see."}` };
    },
    finished(p, marks) {
      const loop = linesOf(marks);
      return loop.length > 0 && S.check(p.size, p.cells, loop);
    },
    pace: (p) => Math.max(130, 460 - 33 * p.size),
    name: (k, v, p) => `The ${v === LINE ? "line" : "cross"} ${where(k, p.size)}`,
    focus: (i) => { if (boardEl.contains(document.activeElement)) squares[i].focus(); },
    draw,
    side: (page, way) => cycle(page, S.shape(page.puzzle.size).sides[page.selected][[0, 3, 1, 2][way]]),
    key(e, page) {
      if (/^[0-3]$/.test(e.key)) put(page, page.selected, +e.key);
      else if (e.key === "Backspace" || e.key === "Delete" || e.key === ".") put(page, page.selected, -1);
    },
  });

  boardEl.addEventListener("click", (e) => {
    const el = e.target.closest(".sq");
    if (page.setup || e.detail === 0) { // (0: Enter or Space, which only picks the square)
      if (!el) return;
      page.selected = +el.dataset.i;
      draw(page);
      return;
    }
    // The line nearest the tap.
    const box = svg.getBoundingClientRect(), n = page.puzzle.size;
    const x = ((e.clientX - box.left) / box.width) * n, y = ((e.clientY - box.top) / box.height) * n;
    const shape = S.shape(n);
    let best = -1, far = 0.45;
    shape.ends.forEach((ends, k) => {
      const [a, b] = ends.map((d) => Playset.grid.rowCol(d, n + 1));
      const d = Math.hypot(x - (a[1] + b[1]) / 2, y - (a[0] + b[0]) / 2);
      if (d < far) { best = k; far = d; }
    });
    if (el) page.selected = +el.dataset.i;
    if (best >= 0) cycle(page, best);
    else draw(page);
  });

  for (let v = 0; v <= 3; v++) padEl.insertAdjacentHTML("beforeend", `<button type="button" class="ps-key" data-v="${v}">${v}</button>`);
  padEl.insertAdjacentHTML("beforeend", '<button type="button" class="ps-key" data-v="-1" aria-label="Erase"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg></button>');
  padEl.addEventListener("click", (e) => {
    const k = e.target.closest("[data-v]");
    if (k) put(page, page.selected, +k.dataset.v);
  });
  window.SlitherlinkApp = page;
})();
