/* Just a Minute · Family Chanuka Crossword Maker */
(function (root) {
  "use strict";

  const MIN_ROWS = 4;
  const INITIAL_ROWS = 8;
  const MAX_ROWS = 20;

  const PLACEHOLDERS = [
    { answer: "Toby", clue: "Never leaves the house without iced coffee" },
    { answer: "Chulent", clue: "The Shabbos dish everyone argues over" },
    { answer: "Moishy", clue: "Always 10 minutes late (even to his own party)" },
    { answer: "Bubby", clue: "Best latke maker in the family" },
    { answer: "Bungalow", clue: "Our favorite summer spot upstate" },
    { answer: "Donuts", clue: "First thing gone off the Chanuka table" },
    { answer: "Zaidy", clue: "Best storyteller at the table" },
    { answer: "Dreidel", clue: "Still sparks the fiercest family tournament" }
  ];

  const SAMPLE_PUZZLE = {
    title: "The Cohen Family Chanuka Crossword",
    entries: [
      { answer: "LATKES", clue: "Best crispy batch at the table (Bubby's secret recipe)" },
      { answer: "MENORAH", clue: "Lit by the front window every night" },
      { answer: "CHULENT", clue: "The Shabbos dish everyone fights over" },
      { answer: "DREIDEL", clue: "Sparks the fiercest family tournament after supper" },
      { answer: "DONUTS", clue: "First thing gone off the dessert table" },
      { answer: "BUBBY", clue: "Always slips extra gelt when nobody is looking" },
      { answer: "ZAIDY", clue: "Best storyteller in the room" },
      { answer: "MOISHY", clue: "Most likely to be 10 minutes late" },
      { answer: "SHABBOS", clue: "The one day nobody checks their phone" },
      { answer: "COFFEE", clue: "Mom can't start the morning without it" }
    ]
  };

  const CLUE_IDEAS = [
    // People & habits
    { cat: "people", text: "Most likely to be 10 minutes late" },
    { cat: "people", text: "Never leaves the house without ___" },
    { cat: "people", text: "The family's go-to tech support" },
    { cat: "people", text: "Tallest one at the Chanuka table" },
    { cat: "people", text: "Always loses their ___" },
    { cat: "people", text: "Most likely to fall asleep during ___" },
    { cat: "people", text: "Can't start the morning without ___" },
    { cat: "people", text: "The loudest laugh in the room" },
    { cat: "people", text: "Best storyteller at the table" },
    // Food & table
    { cat: "food", text: "Signature Shabbos dish" },
    { cat: "food", text: "Best latke maker in the family" },
    { cat: "food", text: "First one to grab the ___" },
    { cat: "food", text: "Always brings ___ to every party" },
    { cat: "food", text: "Favorite Chanuka treat" },
    { cat: "food", text: "Never turns down ___" },
    { cat: "food", text: "The side dish nobody is allowed to skip" },
    { cat: "food", text: "Always sneaks extra gelt to the kids" },
    // Inside jokes
    { cat: "jokes", text: "Always says '___'" },
    { cat: "jokes", text: "Still talks about the trip to ___" },
    { cat: "jokes", text: "Official family ___" },
    { cat: "jokes", text: "Secretly the most competitive at ___" },
    { cat: "jokes", text: "Nickname only the family uses" },
    { cat: "jokes", text: "Family legend from that one time at ___" },
    { cat: "jokes", text: "Our go-to Chanuka game every year" }
  ];

  // ---------- Pure Crossword Engine ----------

  function sanitizeAnswer(raw) {
    return String(raw || "")
      .toUpperCase()
      .replace(/[^A-Z]/g, "");
  }

  function shuffleArray(arr, rng) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function createAttempt(items, rng) {
    const grid = new Map(); // "r,c" -> { ch, h, v }
    const placed = [];
    const unplaced = [];

    const key = (r, c) => `${r},${c}`;
    const get = (r, c) => grid.get(key(r, c)) || null;

    function canPlace(word, r, c, dir) {
      const dr = dir === "down" ? 1 : 0;
      const dc = dir === "across" ? 1 : 0;

      // Cell immediately before start and after end must be empty
      if (get(r - dr, c - dc)) return null;
      if (get(r + dr * word.length, c + dc * word.length)) return null;

      let intersections = 0;

      for (let i = 0; i < word.length; i++) {
        const cr = r + dr * i;
        const cc = c + dc * i;
        const ch = word[i];
        const existing = get(cr, cc);

        if (existing) {
          if (existing.ch !== ch) return null;
          // Cannot overlap along the same direction
          if ((dir === "across" && existing.h) || (dir === "down" && existing.v)) {
            return null;
          }
          intersections++;
        } else {
          // Perpendicular neighbors must be empty to prevent accidental side-by-side words
          if (dir === "across") {
            if (get(cr - 1, cc) || get(cr + 1, cc)) return null;
          } else {
            if (get(cr, cc - 1) || get(cr, cc + 1)) return null;
          }
        }
      }

      if (placed.length > 0 && intersections === 0) return null;
      return { r, c, dir, intersections };
    }

    function placeWord(item, r, c, dir) {
      const dr = dir === "down" ? 1 : 0;
      const dc = dir === "across" ? 1 : 0;
      for (let i = 0; i < item.clean.length; i++) {
        const cr = r + dr * i;
        const cc = c + dc * i;
        const k = key(cr, cc);
        const existing = grid.get(k);
        if (existing) {
          if (dir === "across") existing.h = true;
          else existing.v = true;
        } else {
          grid.set(k, {
            ch: item.clean[i],
            h: dir === "across",
            v: dir === "down"
          });
        }
      }
      placed.push({ ...item, r, c, dir });
    }

    if (items.length === 0) {
      return { placed: [], unplaced: [], grid, bounds: null, intersections: 0 };
    }

    // Place first word horizontally at (0, 0)
    placeWord(items[0], 0, 0, "across");

    // Multiple passes so words that couldn't connect early may connect once more words are placed
    let remaining = items.slice(1);
    let progress = true;
    while (progress && remaining.length > 0) {
      progress = false;
      const nextRemaining = [];

      for (const item of remaining) {
        const candidates = [];
        for (const [k, cell] of grid.entries()) {
          const [gr, gc] = k.split(",").map(Number);
          for (let i = 0; i < item.clean.length; i++) {
            if (item.clean[i] !== cell.ch) continue;
            // Try placing perpendicular to existing cell
            if (!cell.v) {
              const cand = canPlace(item.clean, gr - i, gc, "down");
              if (cand) candidates.push(cand);
            }
            if (!cell.h) {
              const cand = canPlace(item.clean, gr, gc - i, "across");
              if (cand) candidates.push(cand);
            }
          }
        }

        if (candidates.length > 0) {
          // Score candidates: prefer more intersections & staying close to center
          candidates.sort((a, b) => {
            if (b.intersections !== a.intersections) {
              return b.intersections - a.intersections;
            }
            const distA = Math.abs(a.r) + Math.abs(a.c);
            const distB = Math.abs(b.r) + Math.abs(b.c);
            return distA - distB;
          });
          const topCount = Math.min(3, candidates.length);
          const pick = candidates[Math.floor(rng() * topCount)];
          placeWord(item, pick.r, pick.c, pick.dir);
          progress = true;
        } else {
          nextRemaining.push(item);
        }
      }
      remaining = nextRemaining;
    }

    for (const item of remaining) unplaced.push(item);

    // Compute bounds & intersection count
    let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
    let totalIntersections = 0;
    for (const [k, cell] of grid.entries()) {
      const [r, c] = k.split(",").map(Number);
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
      if (cell.h && cell.v) totalIntersections++;
    }

    return {
      placed,
      unplaced,
      grid,
      bounds: { minR, maxR, minC, maxC, rows: maxR - minR + 1, cols: maxC - minC + 1 },
      intersections: totalIntersections
    };
  }

  function scoreAttempt(attempt) {
    if (!attempt.bounds) return -Infinity;
    const { rows, cols } = attempt.bounds;
    const area = rows * cols;
    const aspectPenalty = Math.abs(rows - cols) * 18;
    return (
      attempt.placed.length * 10000 +
      attempt.intersections * 350 -
      area * 4 -
      aspectPenalty
    );
  }

  function buildCrossword(rawEntries, attempts = 60, rng = Math.random) {
    const cleanItems = [];
    const seen = new Set();

    rawEntries.forEach((entry, idx) => {
      const clean = sanitizeAnswer(entry.answer);
      const clue = String(entry.clue || "").trim();
      if (clean.length >= 2 && clue.length > 0 && !seen.has(clean)) {
        seen.add(clean);
        cleanItems.push({
          id: entry.id != null ? entry.id : idx,
          rawAnswer: String(entry.answer || "").trim(),
          clean,
          clue
        });
      }
    });

    if (cleanItems.length === 0) {
      return { rows: 0, cols: 0, cells: [], across: [], down: [], unplaced: [], intersections: 0 };
    }

    // Sort longest first for deterministic anchor, then try randomized variations
    const sorted = cleanItems.slice().sort((a, b) => b.clean.length - a.clean.length);
    let best = null;
    let bestScore = -Infinity;

    for (let a = 0; a < attempts; a++) {
      let order;
      if (a === 0) {
        order = sorted;
      } else if (a < 15) {
        // Keep one of the top 3 longest words as anchor, shuffle rest
        const anchorIdx = Math.min(a % 3, sorted.length - 1);
        const rest = sorted.filter((_, i) => i !== anchorIdx);
        order = [sorted[anchorIdx], ...shuffleArray(rest, rng)];
      } else {
        order = shuffleArray(sorted, rng);
      }

      const attempt = createAttempt(order, rng);
      const sc = scoreAttempt(attempt);
      if (sc > bestScore) {
        bestScore = sc;
        best = attempt;
      }
    }

    // Normalize coordinates to 0..rows-1, 0..cols-1 and assign standard crossword numbers
    const { minR, minC, rows, cols } = best.bounds;
    const cells = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => null)
    );

    for (const [k, cell] of best.grid.entries()) {
      const [r, c] = k.split(",").map(Number);
      cells[r - minR][c - minC] = { ch: cell.ch, num: null };
    }

    const startMap = new Map(); // "r,c" -> { across?, down? }
    best.placed.forEach((p) => {
      const nr = p.r - minR;
      const nc = p.c - minC;
      const k = `${nr},${nc}`;
      if (!startMap.has(k)) startMap.set(k, {});
      startMap.get(k)[p.dir] = { ...p, r: nr, c: nc };
    });

    const across = [];
    const down = [];
    let num = 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const entry = startMap.get(`${r},${c}`);
        if (!entry) continue;
        cells[r][c].num = num;
        if (entry.across) {
          across.push({ ...entry.across, num });
        }
        if (entry.down) {
          down.push({ ...entry.down, num });
        }
        num++;
      }
    }

    return {
      rows,
      cols,
      cells,
      across,
      down,
      unplaced: best.unplaced,
      intersections: best.intersections
    };
  }

  // ---------- Shareable URL Hash ----------

  function encodePuzzle(title, entries) {
    const payload = {
      t: title || "",
      w: entries.map((e) => [e.answer, e.clue])
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodePuzzle(hashStr) {
    try {
      const clean = String(hashStr || "").replace(/^#?p=/, "");
      if (!clean) return null;
      const b64 = clean.replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
      const bin = atob(b64 + pad);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || !Array.isArray(parsed.w)) return null;
      return {
        title: typeof parsed.t === "string" ? parsed.t : "",
        entries: parsed.w
          .filter((pair) => Array.isArray(pair) && pair.length >= 2)
          .slice(0, MAX_ROWS)
          .map(([answer, clue]) => ({
            answer: String(answer || ""),
            clue: String(clue || "")
          }))
      };
    } catch (_) {
      return null;
    }
  }

  // Export pure helpers for Node tests
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      sanitizeAnswer,
      buildCrossword,
      encodePuzzle,
      decodePuzzle,
      SAMPLE_PUZZLE,
      CLUE_IDEAS
    };
    return;
  }

  // ---------- Browser UI ----------

  const $ = (id) => document.getElementById(id);

  const form = $("crosswordForm");
  const titleInput = $("puzzleTitle");
  const wordRowsEl = $("wordRows");
  const rowCountEl = $("rowCount");
  const addRowBtn = $("addRowBtn");
  const clearAllBtn = $("clearAllBtn");
  const loadSampleBtn = $("loadSampleBtn");
  const formErrorEl = $("formError");

  const previewSection = $("previewSection");
  const previewTitleDisplay = $("previewTitleDisplay");
  const previewMeta = $("previewMeta");
  const crosswordGrid = $("crosswordGrid");
  const acrossList = $("acrossList");
  const downList = $("downList");
  const unplacedNotice = $("unplacedNotice");
  const unplacedText = $("unplacedText");

  const printBlankBtn = $("printBlankBtn");
  const printKeyBtn = $("printKeyBtn");
  const shuffleBtn = $("shuffleBtn");
  const toggleAnswersBtn = $("toggleAnswersBtn");
  const shareLinkBtn = $("shareLinkBtn");

  const ideasGrid = $("ideasGrid");
  const ideaTabs = document.querySelectorAll(".idea-tab");

  let rowIdSeq = 0;
  let currentResult = null;
  let showAnswers = false;
  let activeIdeaCat = "all";

  function formatIdx(n) {
    return String(n).padStart(2, "0");
  }

  function createWordRow(answerVal = "", clueVal = "") {
    const id = ++rowIdSeq;
    const rowIdx = wordRowsEl.children.length;
    const ph = PLACEHOLDERS[rowIdx % PLACEHOLDERS.length];

    const row = document.createElement("div");
    row.className = "word-row";
    row.dataset.rowId = String(id);

    const idxSpan = document.createElement("span");
    idxSpan.className = "row-idx";
    idxSpan.textContent = formatIdx(rowIdx + 1);

    const ansWrap = document.createElement("div");
    ansWrap.className = "answer-cell";

    const ansInput = document.createElement("input");
    ansInput.type = "text";
    ansInput.className = "text-input answer-input";
    ansInput.placeholder = `e.g., ${ph.answer}`;
    ansInput.value = answerVal;
    ansInput.maxLength = 24;
    ansInput.autocomplete = "off";
    ansInput.setAttribute("aria-label", `Word ${rowIdx + 1} answer`);

    const countSpan = document.createElement("span");
    countSpan.className = "letter-count";

    const updateLetterCount = () => {
      const len = sanitizeAnswer(ansInput.value).length;
      countSpan.textContent = len > 0 ? `${len} ltr` : "";
      updateReadyCount();
    };
    ansInput.addEventListener("input", updateLetterCount);

    ansWrap.appendChild(ansInput);
    ansWrap.appendChild(countSpan);

    const clueInput = document.createElement("input");
    clueInput.type = "text";
    clueInput.className = "text-input clue-input";
    clueInput.placeholder = `e.g., ${ph.clue}`;
    clueInput.value = clueVal;
    clueInput.maxLength = 160;
    clueInput.autocomplete = "off";
    clueInput.setAttribute("aria-label", `Word ${rowIdx + 1} clue`);
    clueInput.addEventListener("input", updateReadyCount);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-btn";
    removeBtn.setAttribute("aria-label", `Remove row ${rowIdx + 1}`);
    removeBtn.innerHTML = "&times;";
    removeBtn.addEventListener("click", () => {
      if (wordRowsEl.children.length <= MIN_ROWS) {
        ansInput.value = "";
        clueInput.value = "";
        updateLetterCount();
        return;
      }
      row.remove();
      renumberRows();
      updateReadyCount();
      renderIdeas();
    });

    row.appendChild(idxSpan);
    row.appendChild(ansWrap);
    row.appendChild(clueInput);
    row.appendChild(removeBtn);

    wordRowsEl.appendChild(row);
    updateLetterCount();
    return row;
  }

  function renumberRows() {
    [...wordRowsEl.children].forEach((row, i) => {
      row.querySelector(".row-idx").textContent = formatIdx(i + 1);
      row.querySelector(".answer-input").setAttribute("aria-label", `Word ${i + 1} answer`);
      row.querySelector(".clue-input").setAttribute("aria-label", `Word ${i + 1} clue`);
      row.querySelector(".remove-btn").setAttribute("aria-label", `Remove row ${i + 1}`);
    });
    addRowBtn.disabled = wordRowsEl.children.length >= MAX_ROWS;
  }

  function getFormEntries() {
    return [...wordRowsEl.children].map((row) => ({
      id: Number(row.dataset.rowId),
      answer: row.querySelector(".answer-input").value.trim(),
      clue: row.querySelector(".clue-input").value.trim()
    }));
  }

  function updateReadyCount() {
    const entries = getFormEntries();
    const ready = entries.filter(
      (e) => sanitizeAnswer(e.answer).length >= 2 && e.clue.length > 0
    ).length;
    rowCountEl.textContent = `${ready} ${ready === 1 ? "word" : "words"} ready`;
    addRowBtn.disabled = wordRowsEl.children.length >= MAX_ROWS;
  }

  // ---------- Clue Ideas Bank ----------

  function renderIdeas() {
    if (!ideasGrid) return;
    const usedClues = new Set(
      getFormEntries().map((e) => e.clue.trim().toLowerCase())
    );
    const list =
      activeIdeaCat === "all"
        ? CLUE_IDEAS
        : CLUE_IDEAS.filter((item) => item.cat === activeIdeaCat);

    ideasGrid.innerHTML = "";
    list.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "idea-chip";
      if (usedClues.has(item.text.toLowerCase())) {
        btn.classList.add("used");
      }
      btn.textContent = item.text;
      btn.addEventListener("click", () => insertIdeaClue(item.text));
      ideasGrid.appendChild(btn);
    });
  }

  function insertIdeaClue(clueText) {
    let targetRow = [...wordRowsEl.children].find(
      (row) => row.querySelector(".clue-input").value.trim() === ""
    );

    if (!targetRow) {
      if (wordRowsEl.children.length < MAX_ROWS) {
        targetRow = createWordRow("", "");
        renumberRows();
      } else {
        targetRow = wordRowsEl.lastElementChild;
      }
    }

    const clueInput = targetRow.querySelector(".clue-input");
    clueInput.value = clueText;
    updateReadyCount();
    renderIdeas();

    clueInput.focus();
    const blankPos = clueText.indexOf("___");
    if (blankPos !== -1) {
      clueInput.setSelectionRange(blankPos, blankPos + 3);
    } else {
      const ansInput = targetRow.querySelector(".answer-input");
      if (ansInput.value.trim() === "") {
        ansInput.focus();
      }
    }
  }

  ideaTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeIdeaCat = tab.dataset.cat;
      ideaTabs.forEach((t) => {
        const isOn = t === tab;
        t.classList.toggle("on", isOn);
        t.setAttribute("aria-selected", String(isOn));
      });
      renderIdeas();
    });
  });

  // ---------- Render Generated Crossword ----------

  function autoSizeTextarea(ta) {
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }

  function renderClueList(listEl, clues) {
    listEl.innerHTML = "";
    clues.forEach((item) => {
      const li = document.createElement("li");
      li.className = "clue-item";

      const numEl = document.createElement("span");
      numEl.className = "clue-num";
      numEl.textContent = `${item.num}.`;

      const editWrap = document.createElement("div");

      const ta = document.createElement("textarea");
      ta.className = "clue-edit";
      ta.rows = 1;
      ta.value = item.clue;
      ta.setAttribute("aria-label", `Clue ${item.num} ${item.dir}`);

      const printMirror = document.createElement("span");
      printMirror.className = "clue-print-text";
      printMirror.textContent = item.clue;

      ta.addEventListener("input", () => {
        item.clue = ta.value;
        printMirror.textContent = ta.value;
        autoSizeTextarea(ta);
        // Sync back to form row if still present
        const formRow = wordRowsEl.querySelector(`[data-row-id="${item.id}"]`);
        if (formRow) {
          formRow.querySelector(".clue-input").value = ta.value;
        }
      });

      editWrap.appendChild(ta);
      editWrap.appendChild(printMirror);
      li.appendChild(numEl);
      li.appendChild(editWrap);
      listEl.appendChild(li);

      requestAnimationFrame(() => autoSizeTextarea(ta));
    });
  }

  function computeCellSize(cols) {
    const gridWrap = $("gridWrap");
    const wrapW = gridWrap && gridWrap.clientWidth > 0 ? gridWrap.clientWidth - 8 : window.innerWidth - 96;
    const avail = Math.min(wrapW, 540);
    const ideal = Math.floor(avail / Math.max(cols, 1));
    return Math.max(18, Math.min(38, ideal));
  }

  function renderCrossword(result) {
    currentResult = result;
    const title = titleInput.value.trim() || "Family Chanuka Crossword";
    previewTitleDisplay.textContent = title;

    const placedCount = result.across.length + result.down.length;
    const wordLabel = placedCount === 1 ? "word" : "words";
    const intLabel = result.intersections === 1 ? "intersection" : "intersections";
    previewMeta.textContent = `${placedCount} ${wordLabel} placed · ${result.intersections} ${intLabel} · ${result.cols}×${result.rows} grid`;

    if (result.unplaced.length > 0) {
      const names = result.unplaced.map((u) => u.rawAnswer || u.clean).join(", ");
      unplacedText.textContent = `Could not connect ${result.unplaced.length === 1 ? "this word" : "these words"} in this layout: ${names}. Click "Shuffle layout" to try another arrangement, or add a word that shares a letter.`;
      unplacedNotice.hidden = false;
    } else {
      unplacedNotice.hidden = true;
    }

    previewSection.hidden = false;
    const cellSize = computeCellSize(result.cols);
    crosswordGrid.style.setProperty("--cell-size", `${cellSize}px`);
    crosswordGrid.style.gridTemplateColumns = `repeat(${result.cols}, ${cellSize}px)`;
    crosswordGrid.classList.toggle("show-answers", showAnswers);
    crosswordGrid.innerHTML = "";

    for (let r = 0; r < result.rows; r++) {
      for (let c = 0; c < result.cols; c++) {
        const cellData = result.cells[r][c];
        const cellEl = document.createElement("div");
        if (!cellData) {
          cellEl.className = "cw-cell empty";
        } else {
          cellEl.className = "cw-cell letter";
          if (cellData.num !== null) {
            const numSpan = document.createElement("span");
            numSpan.className = "cw-num";
            numSpan.textContent = String(cellData.num);
            cellEl.appendChild(numSpan);
          }
          const charSpan = document.createElement("span");
          charSpan.className = "cw-char";
          charSpan.textContent = cellData.ch;
          cellEl.appendChild(charSpan);
        }
        crosswordGrid.appendChild(cellEl);
      }
    }

    renderClueList(acrossList, result.across);
    renderClueList(downList, result.down);
    previewSection.hidden = false;
  }

  function generateFromForm(scrollToPreview = true) {
    formErrorEl.hidden = true;
    const entries = getFormEntries();
    const valid = entries.filter(
      (e) => sanitizeAnswer(e.answer).length >= 2 && e.clue.length > 0
    );

    if (valid.length < 2) {
      formErrorEl.textContent =
        "Add at least 2 words (2+ letters each) along with a clue for each one to generate your crossword.";
      formErrorEl.hidden = false;
      return;
    }

    const result = buildCrossword(valid, 60);
    renderCrossword(result);

    if (scrollToPreview) {
      previewSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // ---------- Event Wiring ----------

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    generateFromForm(true);
  });

  addRowBtn.addEventListener("click", () => {
    if (wordRowsEl.children.length >= MAX_ROWS) return;
    const row = createWordRow("", "");
    renumberRows();
    row.querySelector(".answer-input").focus();
  });

  clearAllBtn.addEventListener("click", () => {
    titleInput.value = "";
    wordRowsEl.innerHTML = "";
    for (let i = 0; i < INITIAL_ROWS; i++) createWordRow("", "");
    renumberRows();
    previewSection.hidden = true;
    formErrorEl.hidden = true;
    renderIdeas();
    if (history.replaceState) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  });

  loadSampleBtn.addEventListener("click", () => {
    titleInput.value = SAMPLE_PUZZLE.title;
    wordRowsEl.innerHTML = "";
    SAMPLE_PUZZLE.entries.forEach((e) => createWordRow(e.answer, e.clue));
    renumberRows();
    renderIdeas();
    generateFromForm(true);
  });

  shuffleBtn.addEventListener("click", () => {
    generateFromForm(false);
  });

  toggleAnswersBtn.addEventListener("click", () => {
    showAnswers = !showAnswers;
    crosswordGrid.classList.toggle("show-answers", showAnswers);
    toggleAnswersBtn.setAttribute("aria-pressed", String(showAnswers));
    toggleAnswersBtn.textContent = showAnswers ? "Hide answers" : "Show answers";
  });

  function printPuzzle(asKey) {
    if (!currentResult) return;
    document.body.classList.toggle("print-key", asKey);
    window.print();
    setTimeout(() => document.body.classList.remove("print-key"), 500);
  }

  window.addEventListener("afterprint", () => {
    document.body.classList.remove("print-key");
  });

  printBlankBtn.addEventListener("click", () => printPuzzle(false));
  printKeyBtn.addEventListener("click", () => printPuzzle(true));

  shareLinkBtn.addEventListener("click", async () => {
    const valid = getFormEntries().filter(
      (e) => sanitizeAnswer(e.answer).length >= 2 && e.clue.length > 0
    );
    if (valid.length === 0) return;
    const encoded = encodePuzzle(titleInput.value.trim(), valid);
    const url = `${location.origin}${location.pathname}#p=${encoded}`;
    if (history.replaceState) {
      history.replaceState(null, "", `#p=${encoded}`);
    }
    try {
      await navigator.clipboard.writeText(url);
      shareLinkBtn.textContent = "Link copied!";
    } catch (_) {
      shareLinkBtn.textContent = "Link updated in bar";
    }
    setTimeout(() => {
      shareLinkBtn.textContent = "Copy share link";
    }, 2200);
  });

  window.addEventListener("resize", () => {
    if (currentResult && !previewSection.hidden) {
      const cellSize = computeCellSize(currentResult.cols);
      crosswordGrid.style.setProperty("--cell-size", `${cellSize}px`);
      crosswordGrid.style.gridTemplateColumns = `repeat(${currentResult.cols}, ${cellSize}px)`;
    }
  });

  // Live beehiiv subscribe form (exact pattern from chanuka.justamin.com)
  if (window.BEEHIIV_FORM_ID && !/claude|localhost|127\.0\.0\.1|file:/.test(location.href)) {
    const slot = $("signupSlot");
    if (slot) {
      slot.innerHTML = "";
      const sc = document.createElement("script");
      sc.async = true;
      sc.src = "https://subscribe-forms.beehiiv.com/v3/loader.js";
      sc.setAttribute("data-beehiiv-form", window.BEEHIIV_FORM_ID);
      slot.appendChild(sc);
    }
  }

  // ---------- Init ----------

  const fromHash = location.hash ? decodePuzzle(location.hash) : null;
  if (fromHash && fromHash.entries.length >= 2) {
    titleInput.value = fromHash.title;
    fromHash.entries.forEach((e) => createWordRow(e.answer, e.clue));
    while (wordRowsEl.children.length < MIN_ROWS) createWordRow("", "");
    renumberRows();
    renderIdeas();
    generateFromForm(false);
  } else {
    for (let i = 0; i < INITIAL_ROWS; i++) createWordRow("", "");
    renumberRows();
    renderIdeas();
  }
})(typeof window !== "undefined" ? window : globalThis);
