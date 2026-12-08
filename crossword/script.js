(() => {
  "use strict";

  const MAX_ROWS = 20;
  const MIN_ROWS = 4;
  const INITIAL_ROWS = 8;

  const SAMPLE_PUZZLE = {
    title: "The Greenstein Family Chanuka Crossword",
    entries: [
      { answer: "LATKES", clue: "Crispy golden Chanuka classic that disappears before it hits the table" },
      { answer: "ICEDCOFFEE", clue: "Never leaves the house without this in hand — even in December" },
      { answer: "SHABBOS", clue: "Best night of the week when everyone finally sits down together" },
      { answer: "DREIDEL", clue: "Spinning champion trophy nobody actually plays by the real rules for" },
      { answer: "BUBBY", clue: "Queen of the kitchen who insists nobody ate enough" },
      { answer: "STITCHES", clue: "Souvenir she famously brought home from family vacation" },
      { answer: "SUFGANIYOT", clue: "Powdered sugar disaster waiting to happen on your dark sweater" },
      { answer: "MENORAH", clue: "Eight-night centerpiece glowing in the front window" },
      { answer: "CHOLENT", clue: "Slow-cooked Shabbos legend that smells amazing by Friday night" },
      { answer: "GELT", clue: "Chocolate coins everyone still fights over at any age" }
    ]
  };

  const CLUE_PREFIXES = [
    "Family legend: ",
    "Still remembered for: ",
    "Most likely to: ",
    "Never seen without: ",
    "Official family lore — "
  ];

  const state = {
    rows: [],
    puzzle: null,
    showAnswers: false,
    seedCounter: 0
  };

  // DOM Elements
  const titleInput = document.getElementById("puzzle-title");
  const printTitleEl = document.getElementById("print-title");
  const rowsContainer = document.getElementById("word-rows");
  const rowCountBadge = document.getElementById("row-count-badge");
  const builderStatus = document.getElementById("builder-status");
  const previewMeta = document.getElementById("preview-meta");
  const unplacedNotice = document.getElementById("unplaced-notice");
  const shareToast = document.getElementById("share-toast");
  const gridEl = document.getElementById("crossword-grid");
  const cluesAcrossEl = document.getElementById("clues-across");
  const cluesDownEl = document.getElementById("clues-down");

  const btnLoadSample = document.getElementById("btn-load-sample");
  const btnClearAll = document.getElementById("btn-clear-all");
  const btnAddRow = document.getElementById("btn-add-row");
  const btnBuild = document.getElementById("btn-build-crossword");
  const btnShuffle = document.getElementById("btn-shuffle");
  const btnToggleAnswers = document.getElementById("btn-toggle-answers");
  const btnPrintBlank = document.getElementById("btn-print-blank");
  const btnPrintAnswers = document.getElementById("btn-print-answers");
  const btnCopyLink = document.getElementById("btn-copy-link");

  function cleanAnswer(raw) {
    return (raw || "").toUpperCase().replace(/[^A-Z]/g, "");
  }

  function createEmptyRow(answer = "", clue = "") {
    return {
      id: "r_" + Math.random().toString(36).slice(2, 9),
      answer,
      clue,
      rawFact: clue,
      polishIndex: -1
    };
  }

  function stripKnownPrefix(text) {
    let out = text.trim();
    for (const prefix of CLUE_PREFIXES) {
      if (out.startsWith(prefix)) {
        out = out.slice(prefix.length).trim();
      }
    }
    return out;
  }

  function polishClue(row) {
    const base = stripKnownPrefix(row.rawFact || row.clue || "");
    if (!base) {
      builderStatus.textContent = "Type a short family fact in that row first, then click Polish Clue!";
      return;
    }
    row.rawFact = base;
    row.polishIndex = (row.polishIndex + 1) % CLUE_PREFIXES.length;
    const prefix = CLUE_PREFIXES[row.polishIndex];

    let formatted = base;
    // Lowercase leading "She/He/They/Always/Never" when following a colon-like template if helpful
    if (/^(She|He|They|Always|Never|Has|Got|Loves|Hates|Makes|Brings)\b/.test(formatted)) {
      formatted = formatted.charAt(0).toLowerCase() + formatted.slice(1);
    }
    row.clue = prefix + formatted;
    builderStatus.textContent = "Clue polished! Click ✨ Polish Clue again to cycle styles, or edit directly.";
  }

  function renderRows() {
    rowsContainer.innerHTML = "";
    rowCountBadge.textContent = `${state.rows.length} / ${MAX_ROWS}`;
    btnAddRow.disabled = state.rows.length >= MAX_ROWS;

    state.rows.forEach((row, idx) => {
      const rowEl = document.createElement("div");
      rowEl.className = "word-row";
      rowEl.dataset.rowId = row.id;

      const numEl = document.createElement("div");
      numEl.className = "row-num";
      numEl.textContent = String(idx + 1);

      const answerCell = document.createElement("div");
      answerCell.className = "answer-cell";
      const answerInput = document.createElement("input");
      answerInput.type = "text";
      answerInput.className = "text-input answer-input";
      answerInput.placeholder = idx === 0 ? "e.g. BUBBY" : idx === 1 ? "e.g. ICEDCOFFEE" : "Answer (1–2 words)";
      answerInput.value = row.answer;
      answerInput.setAttribute("aria-label", `Answer ${idx + 1}`);

      const countEl = document.createElement("span");
      const letters = cleanAnswer(row.answer);
      countEl.className = "letter-count" + (row.answer.trim() && letters.length < 2 ? " warn" : "");
      countEl.textContent = letters.length
        ? `${letters.length} letter${letters.length === 1 ? "" : "s"}`
        : "2+ letters";

      answerInput.addEventListener("input", (e) => {
        row.answer = e.target.value;
        const c = cleanAnswer(row.answer);
        countEl.className = "letter-count" + (row.answer.trim() && c.length < 2 ? " warn" : "");
        countEl.textContent = c.length ? `${c.length} letter${c.length === 1 ? "" : "s"}` : "2+ letters";
      });

      answerCell.append(answerInput, countEl);

      const clueCell = document.createElement("div");
      clueCell.className = "clue-cell";
      const clueInput = document.createElement("input");
      clueInput.type = "text";
      clueInput.className = "text-input clue-input";
      clueInput.placeholder = idx === 0
        ? "e.g. She got stitches on vacation"
        : idx === 1
        ? "e.g. Never leaves the house without iced coffee"
        : "Plain family fact or inside joke";
      clueInput.value = row.clue;
      clueInput.setAttribute("aria-label", `Clue ${idx + 1}`);

      clueInput.addEventListener("input", (e) => {
        row.clue = e.target.value;
        row.rawFact = stripKnownPrefix(e.target.value);
      });

      clueCell.appendChild(clueInput);

      const actionsCell = document.createElement("div");
      actionsCell.className = "row-actions";

      const polishBtn = document.createElement("button");
      polishBtn.type = "button";
      polishBtn.className = "btn-polish";
      polishBtn.textContent = "✨ Polish Clue";
      polishBtn.title = "Turn a plain fact into a cute crossword clue";
      polishBtn.addEventListener("click", () => {
        polishClue(row);
        clueInput.value = row.clue;
        clueInput.focus();
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-remove";
      removeBtn.textContent = "×";
      removeBtn.title = "Remove row";
      removeBtn.setAttribute("aria-label", `Remove word ${idx + 1}`);
      removeBtn.disabled = state.rows.length <= MIN_ROWS;
      removeBtn.addEventListener("click", () => {
        if (state.rows.length > MIN_ROWS) {
          state.rows.splice(idx, 1);
          renderRows();
        }
      });

      actionsCell.append(polishBtn, removeBtn);
      rowEl.append(numEl, answerCell, clueCell, actionsCell);
      rowsContainer.appendChild(rowEl);
    });
  }

  // Deterministic PRNG for reproducible shuffle passes
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateCrossword(entries, seed = 1) {
    // entries: [{ rowId, word, clue }]
    const cleanEntries = entries
      .map((e) => ({
        rowId: e.rowId,
        word: cleanAnswer(e.word),
        clue: (e.clue || "").trim() || "Family mystery clue"
      }))
      .filter((e) => e.word.length >= 2);

    // Deduplicate identical cleaned words
    const seenWords = new Set();
    const uniqueEntries = [];
    for (const item of cleanEntries) {
      if (!seenWords.has(item.word)) {
        seenWords.add(item.word);
        uniqueEntries.push(item);
      }
    }

    if (uniqueEntries.length === 0) {
      return null;
    }

    const rng = mulberry32(seed);
    let bestLayout = null;
    const ATTEMPTS = 60;

    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const ordered = [...uniqueEntries];
      if (attempt === 0) {
        ordered.sort((a, b) => b.word.length - a.word.length);
      } else if (attempt < 15) {
        ordered.sort((a, b) => b.word.length - a.word.length + (rng() - 0.5) * 4);
      } else {
        for (let i = ordered.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
        }
      }

      const layout = tryPlaceWords(ordered, rng);
      if (!bestLayout || layout.score > bestLayout.score) {
        bestLayout = layout;
      }
    }

    return finalizeLayout(bestLayout, uniqueEntries);
  }

  function key(r, c) {
    return `${r},${c}`;
  }

  function tryPlaceWords(words, rng) {
    const grid = new Map(); // "r,c" -> char
    const placed = [];
    const unplaced = [];
    let totalIntersections = 0;

    const first = words[0];
    const startDir = rng() > 0.35 ? "across" : "down";
    for (let i = 0; i < first.word.length; i++) {
      const r = startDir === "across" ? 0 : i;
      const c = startDir === "across" ? i : 0;
      grid.set(key(r, c), first.word[i]);
    }
    placed.push({ ...first, row: 0, col: 0, dir: startDir });

    const remaining = words.slice(1);
    // Retry unplaced words once after other words are placed (chained intersections)
    for (let pass = 0; pass < 2; pass++) {
      const nextRemaining = [];
      for (const item of remaining) {
        const candidates = [];
        for (let wi = 0; wi < item.word.length; wi++) {
          const ch = item.word[wi];
          for (const [cellKey, cellChar] of grid.entries()) {
            if (cellChar !== ch) continue;
            const [cr, cc] = cellKey.split(",").map(Number);

            for (const dir of ["across", "down"]) {
              const startR = dir === "across" ? cr : cr - wi;
              const startC = dir === "across" ? cc - wi : cc;
              const check = canPlace(grid, item.word, startR, startC, dir);
              if (check.ok && check.intersections > 0) {
                candidates.push({
                  row: startR,
                  col: startC,
                  dir,
                  intersections: check.intersections,
                  tiebreak: rng()
                });
              }
            }
          }
        }

        if (candidates.length > 0) {
          candidates.sort((a, b) => b.intersections - a.intersections || a.tiebreak - b.tiebreak);
          const pick = candidates[0];
          for (let i = 0; i < item.word.length; i++) {
            const r = pick.dir === "across" ? pick.row : pick.row + i;
            const c = pick.dir === "across" ? pick.col + i : pick.col;
            grid.set(key(r, c), item.word[i]);
          }
          placed.push({ ...item, row: pick.row, col: pick.col, dir: pick.dir });
          totalIntersections += pick.intersections;
        } else {
          nextRemaining.push(item);
        }
      }
      remaining.length = 0;
      remaining.push(...nextRemaining);
    }

    unplaced.push(...remaining);

    // Compute bounding box
    let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
    for (const k of grid.keys()) {
      const [r, c] = k.split(",").map(Number);
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
    }
    const height = maxR - minR + 1;
    const width = maxC - minC + 1;
    const area = width * height;
    const score = placed.length * 1000 + totalIntersections * 40 - area * 0.5 - Math.abs(width - height) * 4;

    return { grid, placed, unplaced, minR, maxR, minC, maxC, width, height, totalIntersections, score };
  }

  function canPlace(grid, word, startR, startC, dir) {
    const dr = dir === "down" ? 1 : 0;
    const dc = dir === "across" ? 1 : 0;

    // Cell immediately before start and immediately after end must be empty
    if (grid.has(key(startR - dr, startC - dc))) return { ok: false, intersections: 0 };
    if (grid.has(key(startR + dr * word.length, startC + dc * word.length))) return { ok: false, intersections: 0 };

    let intersections = 0;
    for (let i = 0; i < word.length; i++) {
      const r = startR + dr * i;
      const c = startC + dc * i;
      const existing = grid.get(key(r, c));

      if (existing !== undefined) {
        if (existing !== word[i]) return { ok: false, intersections: 0 };
        intersections++;
      } else {
        // Perpendicular neighbors must be empty if this cell is not already intersecting
        const perp1 = dir === "across" ? key(r - 1, c) : key(r, c - 1);
        const perp2 = dir === "across" ? key(r + 1, c) : key(r, c + 1);
        if (grid.has(perp1) || grid.has(perp2)) {
          return { ok: false, intersections: 0 };
        }
      }
    }

    return { ok: true, intersections };
  }

  function finalizeLayout(layout) {
    const { grid, placed, unplaced, minR, minC, width, height, totalIntersections } = layout;

    // Normalize coordinates to (0..height-1, 0..width-1)
    const normPlaced = placed.map((p) => ({
      ...p,
      row: p.row - minR,
      col: p.col - minC
    }));

    // Build cell matrix
    const cells = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => null)
    );

    for (const [k, ch] of grid.entries()) {
      const [r, c] = k.split(",").map(Number);
      cells[r - minR][c - minC] = { char: ch, num: null };
    }

    // Assign standard Across & Down numbers scanning top-to-bottom, left-to-right
    const startsAcross = new Map();
    const startsDown = new Map();
    for (const p of normPlaced) {
      const k = key(p.row, p.col);
      if (p.dir === "across") startsAcross.set(k, p);
      else startsDown.set(k, p);
    }

    let clueNum = 1;
    const acrossClues = [];
    const downClues = [];

    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const k = key(r, c);
        const hasA = startsAcross.has(k);
        const hasD = startsDown.has(k);
        if (hasA || hasD) {
          cells[r][c].num = clueNum;
          if (hasA) {
            const p = startsAcross.get(k);
            acrossClues.push({ number: clueNum, ...p });
          }
          if (hasD) {
            const p = startsDown.get(k);
            downClues.push({ number: clueNum, ...p });
          }
          clueNum++;
        }
      }
    }

    return {
      width,
      height,
      cells,
      acrossClues,
      downClues,
      placedCount: normPlaced.length,
      unplaced,
      totalIntersections
    };
  }

  function renderPuzzle(puzzle) {
    state.puzzle = puzzle;
    printTitleEl.textContent = titleInput.value.trim() || "Family Chanuka Crossword";

    if (!puzzle) {
      gridEl.innerHTML = "";
      cluesAcrossEl.innerHTML = "";
      cluesDownEl.innerHTML = "";
      previewMeta.textContent = "Add at least 2 words with 2+ letters and click Build Crossword.";
      unplacedNotice.hidden = true;
      return;
    }

    previewMeta.textContent = `${puzzle.placedCount} word${puzzle.placedCount === 1 ? "" : "s"} placed • ${puzzle.totalIntersections} intersection${puzzle.totalIntersections === 1 ? "" : "s"} • Edit any clue below before printing`;

    if (puzzle.unplaced.length > 0) {
      const words = puzzle.unplaced.map((u) => u.word).join(", ");
      unplacedNotice.hidden = false;
      unplacedNotice.innerHTML = `<strong>Heads-up:</strong> Couldn't find a clean crossing for: <strong>${words}</strong>. Try clicking <em>Shuffle Layout</em> or tweaking a word so it shares a letter with the others!`;
    } else {
      unplacedNotice.hidden = true;
    }

    gridEl.style.gridTemplateColumns = `repeat(${puzzle.width}, auto)`;
    gridEl.innerHTML = "";

    for (let r = 0; r < puzzle.height; r++) {
      for (let c = 0; c < puzzle.width; c++) {
        const cellData = puzzle.cells[r][c];
        const cellEl = document.createElement("div");
        if (!cellData) {
          cellEl.className = "cw-cell empty";
          cellEl.setAttribute("aria-hidden", "true");
        } else {
          cellEl.className = "cw-cell letter";
          cellEl.setAttribute("role", "gridcell");
          if (cellData.num !== null) {
            const numSpan = document.createElement("span");
            numSpan.className = "cw-num";
            numSpan.textContent = String(cellData.num);
            cellEl.appendChild(numSpan);
          }
          const charSpan = document.createElement("span");
          charSpan.className = "cw-char" + (state.showAnswers ? "" : " hidden-answer");
          charSpan.textContent = cellData.char;
          cellEl.appendChild(charSpan);
        }
        gridEl.appendChild(cellEl);
      }
    }

    renderClueList(cluesAcrossEl, puzzle.acrossClues);
    renderClueList(cluesDownEl, puzzle.downClues);
  }

  function renderClueList(listEl, clues) {
    listEl.innerHTML = "";
    if (clues.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "clue-item";
      emptyLi.textContent = "None in this direction.";
      listEl.appendChild(emptyLi);
      return;
    }

    for (const clueObj of clues) {
      const li = document.createElement("li");
      li.className = "clue-item";

      const numSpan = document.createElement("span");
      numSpan.className = "clue-item-num";
      numSpan.textContent = `${clueObj.number}.`;

      const editInput = document.createElement("textarea");
      editInput.rows = 2;
      editInput.className = "clue-edit-input";
      editInput.value = clueObj.clue;
      editInput.setAttribute("aria-label", `Edit clue ${clueObj.number}`);

      const printText = document.createElement("span");
      printText.className = "clue-print-text";
      printText.textContent = clueObj.clue;

      editInput.addEventListener("input", (e) => {
        clueObj.clue = e.target.value;
        printText.textContent = e.target.value;
        const sourceRow = state.rows.find((r) => r.id === clueObj.rowId);
        if (sourceRow) {
          sourceRow.clue = e.target.value;
          const rowInput = rowsContainer.querySelector(`[data-row-id="${sourceRow.id}"] .clue-input`);
          if (rowInput) rowInput.value = e.target.value;
        }
      });

      li.append(numSpan, editInput, printText);
      listEl.appendChild(li);
    }
  }

  function buildFromCurrentRows(scrollToPreview = true) {
    const valid = state.rows
      .map((r) => ({ rowId: r.id, word: r.answer, clue: r.clue }))
      .filter((r) => cleanAnswer(r.word).length >= 2);

    if (valid.length < 2) {
      builderStatus.textContent = "Add at least 2 answers (2+ letters each) to build your crossword!";
      return;
    }

    state.seedCounter += 1;
    const puzzle = generateCrossword(valid, state.seedCounter);
    renderPuzzle(puzzle);
    builderStatus.textContent = `Built crossword with ${puzzle.placedCount} of ${valid.length} words!`;

    if (scrollToPreview) {
      document.getElementById("preview-section").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function encodeShareHash() {
    const payload = {
      t: titleInput.value.trim(),
      e: state.rows
        .filter((r) => cleanAnswer(r.answer).length >= 2)
        .map((r) => [r.answer.trim(), r.clue.trim()])
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return "#p=" + btoa(bin);
  }

  function tryLoadFromHash() {
    const hash = window.location.hash || "";
    if (!hash.startsWith("#p=")) return false;
    try {
      const b64 = hash.slice(3);
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      if (payload && Array.isArray(payload.e) && payload.e.length > 0) {
        if (payload.t) titleInput.value = payload.t;
        state.rows = payload.e.slice(0, MAX_ROWS).map(([a, c]) => createEmptyRow(a || "", c || ""));
        while (state.rows.length < MIN_ROWS) state.rows.push(createEmptyRow());
        renderRows();
        buildFromCurrentRows(false);
        return true;
      }
    } catch (_err) {
      // Ignore malformed hash
    }
    return false;
  }

  // Event Listeners
  titleInput.addEventListener("input", () => {
    printTitleEl.textContent = titleInput.value.trim() || "Family Chanuka Crossword";
  });

  btnLoadSample.addEventListener("click", () => {
    titleInput.value = SAMPLE_PUZZLE.title;
    state.rows = SAMPLE_PUZZLE.entries.map((item) => createEmptyRow(item.answer, item.clue));
    renderRows();
    buildFromCurrentRows(true);
  });

  btnClearAll.addEventListener("click", () => {
    titleInput.value = "";
    state.rows = Array.from({ length: INITIAL_ROWS }, () => createEmptyRow());
    renderRows();
    renderPuzzle(null);
    builderStatus.textContent = "Cleared! Add your family clues or load the sample puzzle.";
  });

  btnAddRow.addEventListener("click", () => {
    if (state.rows.length < MAX_ROWS) {
      state.rows.push(createEmptyRow());
      renderRows();
      const inputs = rowsContainer.querySelectorAll(".answer-input");
      if (inputs.length) inputs[inputs.length - 1].focus();
    }
  });

  btnBuild.addEventListener("click", () => buildFromCurrentRows(true));
  btnShuffle.addEventListener("click", () => buildFromCurrentRows(false));

  btnToggleAnswers.addEventListener("click", () => {
    state.showAnswers = !state.showAnswers;
    btnToggleAnswers.textContent = state.showAnswers ? "🙈 Hide Answers" : "👁️ Show Answers";
    gridEl.querySelectorAll(".cw-char").forEach((el) => {
      el.classList.toggle("hidden-answer", !state.showAnswers);
    });
  });

  btnPrintBlank.addEventListener("click", () => {
    if (!state.puzzle) {
      builderStatus.textContent = "Build a crossword first before printing!";
      return;
    }
    document.body.setAttribute("data-print-mode", "blank");
    printTitleEl.textContent = titleInput.value.trim() || "Family Chanuka Crossword";
    window.print();
  });

  btnPrintAnswers.addEventListener("click", () => {
    if (!state.puzzle) {
      builderStatus.textContent = "Build a crossword first before printing!";
      return;
    }
    document.body.setAttribute("data-print-mode", "answers");
    printTitleEl.textContent = titleInput.value.trim() || "Family Chanuka Crossword";
    window.print();
  });

  btnCopyLink.addEventListener("click", async () => {
    const hash = encodeShareHash();
    const url = window.location.origin + window.location.pathname + hash;
    try {
      window.history.replaceState(null, "", hash);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      }
      shareToast.hidden = false;
      shareToast.textContent = "Shareable link copied! Text it to a sibling so they can view & print.";
      setTimeout(() => {
        shareToast.hidden = true;
      }, 4500);
    } catch (_err) {
      shareToast.hidden = false;
      shareToast.textContent = "Link updated in your address bar — copy it from the browser bar to share!";
    }
  });

  // Quick Inspiration Chips
  document.getElementById("inspiration-chips").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const prompt = chip.dataset.prompt || "";
    let targetIdx = state.rows.findIndex((r) => !r.clue.trim());
    if (targetIdx === -1) {
      if (state.rows.length < MAX_ROWS) {
        state.rows.push(createEmptyRow());
        targetIdx = state.rows.length - 1;
      } else {
        targetIdx = state.rows.length - 1;
      }
    }
    state.rows[targetIdx].clue = prompt + ": ";
    state.rows[targetIdx].rawFact = prompt + ": ";
    renderRows();
    const clueInputs = rowsContainer.querySelectorAll(".clue-input");
    if (clueInputs[targetIdx]) {
      clueInputs[targetIdx].focus();
      const len = clueInputs[targetIdx].value.length;
      clueInputs[targetIdx].setSelectionRange(len, len);
    }
  });

  // Init
  if (!tryLoadFromHash()) {
    state.rows = Array.from({ length: INITIAL_ROWS }, () => createEmptyRow());
    renderRows();
  }
})();
