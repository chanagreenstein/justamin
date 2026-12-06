/* Put It Away! — Just a Minute daily sorting game (drafts branch, UX-polished v3) */
(function () {
  'use strict';

  var SITE_URL = 'https://justamin.com/';
  var GAME_SECONDS = 60;
  var LAUNCH = [2026, 9, 20]; // Oct 20 2026 = Daily #1 (month 0-based)

  var SCENES = [
    {
      name: 'Kitchen & Laundry',
      dests: [
        ['fridge', '🧊', 'Fridge'],
        ['pantry', '🥫', 'Pantry'],
        ['laundry', '🧺', 'Laundry'],
        ['toys', '🧸', 'Toy bin']
      ],
      items: [
        ['🥛', 'milk', 'fridge'], ['🧀', 'cheese', 'fridge'], ['🥚', 'eggs', 'fridge'],
        ['🍎', 'apple', 'fridge'], ['🍇', 'grapes', 'fridge'], ['🥒', 'cucumber', 'fridge'],
        ['🍝', 'pasta', 'pantry'], ['🥣', 'cereal', 'pantry'], ['🍪', 'cookies', 'pantry'],
        ['🍯', 'honey', 'pantry'], ['🥜', 'peanuts', 'pantry'],
        ['🧦', 'sock', 'laundry'], ['👕', 'T-shirt', 'laundry'], ['👖', 'jeans', 'laundry'],
        ['👗', 'dress', 'laundry'], ['🧤', 'gloves', 'laundry'],
        ['🧩', 'puzzle piece', 'toys'], ['🧱', 'blocks', 'toys'], ['🚂', 'toy train', 'toys'],
        ['⚽', 'ball', 'toys'], ['🎲', 'dice', 'toys'], ['🚗', 'toy car', 'toys']
      ]
    },
    {
      name: 'Out the Door',
      dests: [
        ['backpack', '🎒', 'Backpack'],
        ['diaperbag', '👜', 'Diaper bag'],
        ['shoes', '👟', 'Shoe rack'],
        ['hooks', '🧥', 'Coat hooks']
      ],
      items: [
        ['📚', 'library book', 'backpack'], ['📝', 'permission slip', 'backpack'],
        ['✏️', 'pencil', 'backpack'], ['🖍️', 'crayons', 'backpack'], ['🥪', 'lunch', 'backpack'],
        ['🍼', 'bottle', 'diaperbag'], ['🧴', 'sunscreen', 'diaperbag'], ['🧻', 'wipes', 'diaperbag'],
        ['🥤', 'sippy cup', 'diaperbag'], ['🧷', 'safety pins', 'diaperbag'],
        ['👟', 'sneaker', 'shoes'], ['🥾', 'boot', 'shoes'], ['👞', 'shoe', 'shoes'], ['👠', 'Shabbos shoes', 'shoes'],
        ['🧢', 'cap', 'hooks'], ['🧣', 'scarf', 'hooks'], ['🔑', 'keys', 'hooks'], ['☂️', 'umbrella', 'hooks']
      ]
    },
    {
      name: 'Bathroom & Junk Drawer',
      dests: [
        ['meds', '💊', 'Medicine cabinet'],
        ['tub', '🛁', 'Bathtub'],
        ['shelf', '📖', 'Bookshelf'],
        ['junk', '🗃️', 'Junk drawer']
      ],
      items: [
        ['💊', 'vitamins', 'meds'], ['🌡️', 'thermometer', 'meds'], ['💧', 'eye drops', 'meds'],
        ['🦆', 'rubber duck', 'tub'], ['🧽', 'sponge', 'tub'], ['🧼', 'soap', 'tub'], ['🐳', 'bath toy', 'tub'],
        ['📕', 'cookbook', 'shelf'], ['📗', 'storybook', 'shelf'], ['📔', 'photo album', 'shelf'], ['📘', 'tehillim', 'shelf'],
        ['🔋', 'batteries', 'junk'], ['✂️', 'scissors', 'junk'], ['📎', 'paper clip', 'junk'],
        ['🔦', 'flashlight', 'junk'], ['🖊️', 'pen', 'junk'], ['🧲', 'magnet', 'junk']
      ]
    }
  ];

  var RANKS = [
    [0, 14, 'Mom Brain: Certified', '🧠', 'The milk is in the closet. The keys are in the fridge. Thriving.'],
    [15, 29, 'Running on Reheated Coffee', '☕', 'Microwaved it three times. Still haven’t had a sip.'],
    [30, 44, 'Carpool Captain', '🚗', 'Snacks packed, shoes found, only four minutes late.'],
    [45, 59, 'Laundry Legend', '🧺', 'Folded it AND put it away. Yes, really.'],
    [60, 1e9, 'Supermom (please sit down)', '🏆', 'Basically a professional put-er-away-er.']
  ];

  var PREP = { shoes: 'on', hooks: 'on', shelf: 'on' };
  var PERFECT_LINE = 'Nothing out of place 💪';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function $(id) { return document.getElementById(id); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function yesterdayKey() { var d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); }
  function dayNumber() {
    var nowD = new Date();
    var a = Date.UTC(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());
    var b = Date.UTC(LAUNCH[0], LAUNCH[1], LAUNCH[2]);
    return Math.max(1, Math.floor((a - b) / 86400000) + 1);
  }
  function niceDate() {
    var d = new Date();
    return DAYS[d.getDay()] + ' · ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }
  function rankFor(score) {
    for (var i = 0; i < RANKS.length; i++) if (score <= RANKS[i][1]) return RANKS[i];
    return RANKS[RANKS.length - 1];
  }
  function destLabel(id) {
    for (var s = 0; s < SCENES.length; s++)
      for (var d = 0; d < SCENES[s].dests.length; d++)
        if (SCENES[s].dests[d][0] === id) return SCENES[s].dests[d][2].toLowerCase();
    return id;
  }
  function momentLine(r) {
    if (r.seen > 0 && r.put / r.seen >= 0.95 && (r.mistakes || []).length <= 1) return { emoji: '✨', text: PERFECT_LINE };
    var ms = r.mistakes || [];
    if (ms.length) {
      var cof = [], other = [];
      for (var i = 0; i < ms.length; i++) (ms[i].word === 'coffee' ? cof : other).push(ms[i]);
      var pool = cof.length ? cof : other;
      var m = pool[(r.pick || 0) % pool.length];
      var where = (PREP[m.to] || 'in') + ' the ' + destLabel(m.to);
      if (m.word === 'coffee') return { emoji: '☕', text: 'Tried to put my coffee ' + where + '. #mombrain' };
      return { emoji: m.emoji, text: 'Put the ' + m.word + ' ' + where + '. #mombrain' };
    }
    if (r.dropped) return { emoji: r.dropped.emoji, text: 'Dropped the ' + r.dropped.word + ' on the floor. #mombrain' };
    if (r.seen === 0) return { emoji: '🫠', text: 'Just stood there holding a sock. #mombrain' };
    return { emoji: '✨', text: PERFECT_LINE };
  }

  var mem = {};
  var store = {
    get: function (k) { try { return localStorage.getItem('jam_min_' + k); } catch (e) { return mem[k] || null; } },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem('jam_min_' + k, v); } catch (e) {} }
  };

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  // 7 items per room before rotating so players settle into a calm rhythm
  var CHUNK = 7;
  function buildSequence(seedStr) {
    var rng = mulberry32(hashStr(seedStr));
    var sceneOrder = shuffle([0, 1, 2], rng);
    var destOrders = SCENES.map(function (s) { return shuffle(s.dests, rng); });
    var seq = [];
    for (var c = 0; c < 14; c++) {
      var si = sceneOrder[c % 3];
      var picks = shuffle(SCENES[si].items, rng).slice(0, CHUNK);
      if (c >= 1 && rng() < 0.65) {
        var at = 2 + Math.floor(rng() * (CHUNK - 2));
        picks.splice(at, 0, ['☕', 'coffee', 'COFFEE']);
      }
      for (var k = 0; k < picks.length; k++) {
        seq.push({ emoji: picks[k][0], word: picks[k][1], dest: picks[k][2], scene: si, first: k === 0 });
      }
    }
    return { seq: seq, destOrders: destOrders };
  }

  var soundOn = false, actx = null;
  function beep(freq, ms, type) {
    if (!soundOn) return;
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.value = 0.055; o.connect(g); g.connect(actx.destination);
      o.start(); g.gain.setTargetAtTime(0, actx.currentTime + (ms / 1000) * 0.6, 0.03);
      o.stop(actx.currentTime + ms / 1000 + 0.1);
    } catch (e) {}
  }
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(50); } catch (e) {} }

  var S = null;
  var raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 33); };
  var now = (window.performance && performance.now) ? function () { return performance.now(); } : function () { return Date.now(); };

  function show(id) {
    var screens = document.querySelectorAll('.screen');
    for (var i = 0; i < screens.length; i++) screens[i].className = screens[i].className.replace(/\s*active/g, '');
    $(id).className += ' active';
    window.scrollTo(0, 0);
  }

  // Calmer, fairer pacing curve: 3.8s -> 2.35s floor (+750ms grace when a new room appears)
  function itemLimitMs(n, isNewRoom) {
    var base = Math.max(2350, 3800 - n * 42);
    return base + (isNewRoom ? 750 : 0);
  }

  var toastTimer = null;
  function showRoomToast(name) {
    var el = $('room-toast');
    if (toastTimer) clearTimeout(toastTimer);
    el.textContent = 'Next room · ' + name;
    el.className = 'room-toast show';
    toastTimer = setTimeout(function () { el.className = 'room-toast'; }, 1200);
  }

  function startGame(practice) {
    var seed = practice ? ('practice-' + Math.random()) : ('jam-' + todayKey());
    var built = buildSequence(seed);
    S = {
      practice: practice, seq: built.seq, destOrders: built.destOrders,
      i: -1, score: 0, served: 0, put: 0, seen: 0, coffees: 0, mistakes: [], dropped: null, scene: -1,
      t0: now(), itemT0: 0, itemLimit: 0, locked: false, over: false
    };
    $('score').textContent = '0';
    $('time').textContent = String(GAME_SECONDS);
    $('timebar-fill').className = '';
    document.querySelector('.hud-time').className = 'hud-pill hud-time';
    clearFeedback();
    show('screen-play');
    nextItem();
    raf(tick);
  }

  function renderDests(si) {
    var box = $('dests');
    box.innerHTML = '';
    var ds = S.destOrders[si];
    for (var i = 0; i < ds.length; i++) {
      var b = document.createElement('button');
      b.className = 'dest';
      b.setAttribute('data-dest', ds[i][0]);
      b.innerHTML = '<span class="key">' + (i + 1) + '</span><span class="de" aria-hidden="true">' + ds[i][1] + '</span><span class="dl">' + ds[i][2] + '</span>';
      b.onclick = (function (d, el) { return function () { choose(d, el); }; })(ds[i][0], b);
      box.appendChild(b);
    }
    $('scene-name').textContent = SCENES[si].name;
  }

  function nextItem() {
    if (!S || S.over) return;
    S.i++;
    var it = S.seq[S.i % S.seq.length];
    var changedRoom = it.scene !== S.scene;
    if (changedRoom) {
      var wasFirst = S.scene === -1;
      S.scene = it.scene;
      renderDests(it.scene);
      if (!wasFirst) showRoomToast(SCENES[it.scene].name);
    }
    var el = $('item');
    $('item-emoji').textContent = it.emoji;
    $('item-word').textContent = it.word;
    el.setAttribute('data-dest', it.dest);
    el.className = 'item';
    void el.offsetWidth;
    el.className = 'item pop';

    var isCoffee = it.dest === 'COFFEE';
    setCoffee(isCoffee);
    S.itemLimit = isCoffee ? 2800 : itemLimitMs(S.served, changedRoom && S.served > 0);
    S.itemT0 = now();
    S.locked = false;
    S.served++;
  }

  // Feedback flashes cleanly for 0.65s and always clears itself
  var FEEDBACK_MS = 650, fbTimer = null;
  function feedback(msg, cls) {
    var f = $('feedback');
    if (fbTimer) clearTimeout(fbTimer);
    f.textContent = msg;
    f.className = 'feedback show ' + (cls || '');
    fbTimer = setTimeout(clearFeedback, FEEDBACK_MS);
  }
  function clearFeedback() {
    if (fbTimer) { clearTimeout(fbTimer); fbTimer = null; }
    var f = $('feedback');
    f.className = 'feedback';
    f.textContent = '';
  }

  function setCoffee(on) {
    var b = $('btn-coffee');
    b.className = on ? 'coffee' : 'coffee off';
    b.setAttribute('aria-hidden', on ? 'false' : 'true');
    b.tabIndex = on ? 0 : -1;
    $('item-card').className = on ? 'item-card coffee-mode' : 'item-card';
    $('dests').className = on ? 'dests dimmed' : 'dests';
  }

  var OK_WORDS = ['Nice!', 'Got it ✓', 'Put away ✓', 'So organized', 'Smooth!', 'Done ✓'];
  function choose(dest, btn) {
    if (!S || S.over || S.locked) return;
    var it = S.seq[S.i % S.seq.length];
    if (it.dest === 'COFFEE') {
      if (dest === 'COFFEE') {
        S.score += 3; S.coffees++; S.locked = true;
        $('score').textContent = S.score;
        feedback('Hot coffee! +3 ☕', 'bonus');
        beep(880, 140); beep(1175, 180);
        setCoffee(false);
        $('item').className = 'item good';
        setTimeout(nextItem, 200);
      } else {
        S.mistakes.push({ emoji: '☕', word: 'coffee', to: dest });
        wrong(btn, 'Drink it, don’t file it! ☕');
      }
      return;
    }
    if (dest === it.dest) {
      S.score++; S.put++; S.seen++; S.locked = true;
      $('score').textContent = S.score;
      feedback(OK_WORDS[S.put % OK_WORDS.length], 'ok');
      beep(660, 80);
      if (btn) { btn.className = 'dest flash-ok'; setTimeout(function () { btn.className = 'dest'; }, 190); }
      $('item').className = 'item good';
      setTimeout(nextItem, 160);
    } else {
      S.mistakes.push({ emoji: it.emoji, word: it.word, to: dest });
      wrong(btn, 'Not quite!');
    }
  }

  function wrong(btn, msg) {
    buzz(); beep(175, 120, 'square');
    feedback(msg, 'bad');
    var el = $('item');
    el.className = 'item'; void el.offsetWidth; el.className = 'item shake';
    if (btn) { btn.className = 'dest flash-bad'; setTimeout(function () { btn.className = 'dest'; }, 240); }
  }

  function tick() {
    if (!S || S.over) return;
    var t = now();
    var left = Math.max(0, GAME_SECONDS - (t - S.t0) / 1000);
    $('time').textContent = String(Math.ceil(left));
    var fill = $('timebar-fill');
    fill.style.width = (left / GAME_SECONDS * 100) + '%';
    if (left <= 10) {
      fill.className = 'low';
      document.querySelector('.hud-time').className = 'hud-pill hud-time low';
    }
    if (left <= 0) { endGame(); return; }

    if (!S.locked) {
      var itemLeft = Math.max(0, 1 - (t - S.itemT0) / S.itemLimit);
      var ib = $('itembar-fill');
      ib.style.width = (itemLeft * 100) + '%';
      ib.className = itemLeft < 0.28 ? 'urgent' : '';
      if (itemLeft <= 0) {
        S.locked = true;
        var it = S.seq[S.i % S.seq.length];
        if (it.dest === 'COFFEE') {
          setCoffee(false);
          feedback('It went cold ☕', 'bad');
        } else {
          S.seen++;
          if (!S.dropped) S.dropped = { emoji: it.emoji, word: it.word };
          feedback('Ooh, on the floor!', 'bad');
        }
        setTimeout(nextItem, 240);
      }
    }
    raf(tick);
  }

  function endGame() {
    S.over = true;
    setCoffee(false);
    clearFeedback();
    var today = todayKey();
    var streak = parseInt(store.get('streak') || '0', 10);
    var lastDay = store.get('lastDay');
    var res = {
      day: today, num: dayNumber(), date: niceDate(),
      score: S.score, put: S.put, seen: S.seen, coffees: S.coffees,
      mistakes: S.mistakes, dropped: S.dropped, pick: Math.floor(Math.random() * 100),
      practice: S.practice
    };
    if (!S.practice) {
      if (lastDay !== today) {
        streak = (lastDay === yesterdayKey()) ? (streak + 1) : 1;
        store.set('streak', String(streak));
        store.set('lastDay', today);
      }
      res.streak = streak;
      store.set('today', JSON.stringify(res));
    } else {
      res.streak = Math.max(1, streak);
    }
    renderEnd(res);
    show('screen-end');
  }

  function keptResult() {
    var raw = store.get('today');
    if (!raw) return null;
    try { var r = JSON.parse(raw); return r.day === todayKey() ? r : null; } catch (e) { return null; }
  }

  var lastRendered = null;
  function renderEnd(r) {
    lastRendered = r;
    var rk = rankFor(r.score);
    var mom = momentLine(r);
    $('card-date').textContent = r.date + ' · Daily #' + r.num;
    $('card-put').textContent = String(r.put);
    $('card-seen').textContent = String(r.seen);
    $('card-biglabel').textContent = r.put === 1 ? 'thing put away' : 'things put away';
    $('card-moment').textContent = mom.emoji + ' ' + mom.text;
    $('card-rank-emoji').textContent = rk[3];
    $('card-rank').textContent = rk[2];
    $('card-brag').textContent = '“' + rk[4] + '”';
    $('card-score').textContent = String(r.score);
    $('card-coffee').textContent = String(r.coffees);
    $('card-streak').textContent = String(r.streak || 1);
    $('btn-share').href = 'https://wa.me/?text=' + encodeURIComponent(shareText(r));
    $('save-msg').textContent = '';

    var kr = keptResult();
    if (r.practice && kr) {
      $('kept-score').textContent = String(kr.score);
      $('practice-note').hidden = false;
    } else {
      $('practice-note').hidden = true;
    }
  }

  function shareText(r) {
    var rk = rankFor(r.score);
    var mom = momentLine(r);
    return 'Just a Minute · Put It Away! #' + r.num + '\n' +
      r.put + '/' + r.seen + ' things put away · Score ' + r.score + '\n' +
      mom.emoji + ' ' + mom.text + '\n' +
      'My mom brain today: ' + rk[3] + ' ' + rk[2] + '\n\n' +
      'Can you beat me? ' + SITE_URL;
  }

  function makeCardBlob(r, cb) {
    try {
      var c = document.createElement('canvas');
      c.width = 900; c.height = 1120;
      var ctx = c.getContext('2d');
      var grd = ctx.createLinearGradient(0, 0, 900, 1120);
      grd.addColorStop(0, '#F7F6FC'); grd.addColorStop(1, '#F2E7EE');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, 900, 1120);

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, 64, 64, 772, 992, 42); ctx.fill();
      ctx.strokeStyle = '#E3D0D8'; ctx.lineWidth = 4;
      roundRect(ctx, 84, 84, 732, 952, 32); ctx.stroke();

      var rk = rankFor(r.score);
      var mom = momentLine(r);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#133C55';
      ctx.font = 'bold 42px "Glacial Indifference", sans-serif';
      ctx.fillText('JUST A MINUTE', 450, 170);

      ctx.fillStyle = '#827081';
      ctx.font = 'bold 24px "Glacial Indifference", sans-serif';
      ctx.fillText((r.date + ' · Daily #' + r.num).toUpperCase(), 450, 218);

      ctx.fillStyle = '#133C55';
      ctx.font = 'bold 124px "Glacial Indifference", sans-serif';
      ctx.fillText(r.put + ' / ' + r.seen, 450, 382);

      ctx.fillStyle = '#827081';
      ctx.font = 'bold 26px "Glacial Indifference", sans-serif';
      ctx.fillText('THINGS PUT AWAY', 450, 428);

      ctx.fillStyle = '#F6F5FC';
      roundRect(ctx, 130, 468, 640, 74, 37); ctx.fill();
      ctx.fillStyle = '#133C55';
      ctx.font = 'bold 28px "Glacial Indifference", sans-serif';
      ctx.fillText(mom.emoji + ' ' + mom.text, 450, 514);

      ctx.fillStyle = '#F7EFF3';
      roundRect(ctx, 130, 578, 640, 190, 28); ctx.fill();
      ctx.fillStyle = '#827081';
      ctx.font = 'bold 22px "Glacial Indifference", sans-serif';
      ctx.fillText('YOUR MOM BRAIN TODAY', 450, 622);
      ctx.fillStyle = '#133C55';
      ctx.font = 'bold 40px "Glacial Indifference", sans-serif';
      ctx.fillText(rk[3] + ' ' + rk[2], 450, 678);
      ctx.fillStyle = '#5B4F5E';
      ctx.font = 'italic 25px "Glacial Indifference", sans-serif';
      ctx.fillText('“' + rk[4] + '”', 450, 728);

      var stats = [[String(r.score), 'score'], [String(r.coffees), 'hot coffees ☕'], [String(r.streak || 1), 'day streak 🔥']];
      for (var i = 0; i < 3; i++) {
        var x = 225 + i * 225;
        ctx.fillStyle = '#133C55';
        ctx.font = 'bold 44px "Glacial Indifference", sans-serif';
        ctx.fillText(stats[i][0], x, 858);
        ctx.fillStyle = '#827081';
        ctx.font = '24px "Glacial Indifference", sans-serif';
        ctx.fillText(stats[i][1], x, 896);
      }

      ctx.fillStyle = '#827081';
      ctx.font = 'bold 24px "Glacial Indifference", sans-serif';
      ctx.fillText('justamin.com  ·  Put It Away!', 450, 992);

      c.toBlob(function (b) { cb(b); }, 'image/png');
    } catch (e) { cb(null); }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function saveImage() {
    if (!lastRendered) return;
    makeCardBlob(lastRendered, function (blob) {
      if (!blob) { $('save-msg').textContent = 'Take a quick screenshot to save!'; return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'just-a-minute-scorecard.png';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      $('save-msg').textContent = 'Saved scorecard image ✓';
    });
  }

  function challenge() {
    if (!lastRendered) return;
    var txt = shareText(lastRendered);
    if (navigator.share) {
      navigator.share({ title: 'Put It Away! — Just a Minute', text: txt }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        $('save-msg').textContent = 'Copied challenge text — paste to a friend!';
      }).catch(function () { window.open($('btn-share').href, '_blank'); });
    } else {
      window.open($('btn-share').href, '_blank');
    }
  }

  function renderStart() {
    $('day-label').textContent = 'Daily #' + dayNumber() + ' · ' + MONTHS[new Date().getMonth()] + ' ' + new Date().getDate();
    var kr = keptResult();
    var streak = parseInt(store.get('streak') || '0', 10);
    if (kr) {
      var rk = rankFor(kr.score);
      $('played-today').hidden = false;
      $('played-score').textContent = String(kr.score);
      $('played-rank').textContent = rk[3] + ' ' + rk[2];
      $('btn-start').textContent = 'Play a practice round';
      $('btn-card-start').hidden = false;
    } else {
      $('played-today').hidden = true;
      $('btn-start').textContent = 'Start my minute';
      $('btn-card-start').hidden = true;
    }
    if (streak > 0) {
      $('streak-start').textContent = '🔥 ' + streak + '-day streak';
      $('streak-start').hidden = false;
    } else {
      $('streak-start').hidden = true;
    }
  }

  soundOn = store.get('sound') === '1';
  $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
  $('btn-sound').setAttribute('aria-pressed', soundOn ? 'true' : 'false');

  $('btn-start').onclick = function () { startGame(!!keptResult()); };
  $('btn-practice').onclick = function () { startGame(true); };
  $('btn-coffee').onclick = function () { choose('COFFEE', null); };
  $('btn-card-start').onclick = function () {
    var kr = keptResult(); if (!kr) return;
    renderEnd(kr); show('screen-end');
  };
  $('btn-save').onclick = saveImage;
  $('btn-challenge').onclick = challenge;
  $('btn-home').onclick = function () { renderStart(); show('screen-start'); };
  $('btn-sound').onclick = function () {
    soundOn = !soundOn;
    this.textContent = soundOn ? '🔊' : '🔇';
    this.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    store.set('sound', soundOn ? '1' : '0');
    if (soundOn) beep(660, 80);
  };

  document.addEventListener('keydown', function (e) {
    if (!S || S.over || !$('screen-play').className.match(/active/)) return;
    var k = e.key;
    if (k >= '1' && k <= '4') {
      var btns = $('dests').getElementsByTagName('button');
      var b = btns[parseInt(k, 10) - 1];
      if (b) { e.preventDefault(); choose(b.getAttribute('data-dest'), b); }
    } else if (k === '5' || k === 'Enter' || k === '0') {
      var it = S.seq[S.i % S.seq.length];
      if (it.dest === 'COFFEE') { e.preventDefault(); choose('COFFEE', null); }
    }
  });

  window.JAM_MINUTE = {
    buildSequence: buildSequence, rankFor: rankFor, shareText: shareText,
    todayKey: todayKey, makeCardBlob: makeCardBlob, RANKS: RANKS,
    momentLine: momentLine,
    renderEnd: function (r) { renderEnd(r); show('screen-end'); },
    startGame: startGame
  };

  renderStart();
})();
