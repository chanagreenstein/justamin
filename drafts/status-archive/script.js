/* Just a Minute — Past Status Posts Archive (drafts branch, UX-polished) */
(function () {
  'use strict';

  var WEEKS = window.JAM_WEEKS || [];
  var wi = 0;         // current week index
  var pi = 0;         // current post index inside filtered list
  var cat = 'all';    // active category filter
  var view = 'swipe'; // 'swipe' | 'grid'

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function linkify(s) {
    return esc(s).replace(/(https?:\/\/[^\s<]+)/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>';
    });
  }

  function filteredPosts() {
    var w = WEEKS[wi];
    if (!w) return [];
    if (cat === 'all') return w.posts;
    return w.posts.filter(function (p) { return p.cat === cat; });
  }

  function renderWeeksRail() {
    var rail = $('weeks-rail');
    rail.innerHTML = '';
    WEEKS.forEach(function (w, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'week-thumb' + (idx === wi ? ' on' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', idx === wi ? 'true' : 'false');
      btn.innerHTML =
        '<div class="frame-box">' +
          '<img src="' + esc(w.cover) + '" alt="' + esc(w.range) + '" loading="lazy">' +
          '<span class="count-badge">' + w.posts.length + '</span>' +
        '</div>' +
        '<span class="wlabel">' + esc(w.label) + '</span>';
      btn.onclick = function () {
        wi = idx;
        pi = 0;
        cat = 'all';
        syncFilterChips();
        renderAll();
      };
      rail.appendChild(btn);
    });
  }

  function syncFilterChips() {
    var btns = document.querySelectorAll('#filters .chip');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-cat') === cat;
      btns[i].className = 'chip' + (on ? ' on' : '');
    }
  }

  function slideHTML(p) {
    if (p.text && p.img) {
      return '<div class="deal-card">' +
        '<div class="deal-img"><img src="' + esc(p.img) + '" alt="" loading="lazy"></div>' +
        '<div class="deal-body"><p>' + linkify(p.text) + '</p></div>' +
      '</div>';
    }
    if (p.text) {
      return '<div class="text-card' + (p.intro ? ' intro-card' : '') + '"><p>' + linkify(p.text) + '</p></div>';
    }
    return '<img src="' + esc(p.src) + '" alt="' + esc(p.cap || '') + '" loading="lazy">';
  }

  function renderAll() {
    var w = WEEKS[wi];
    if (!w) return;
    renderWeeksRail();

    $('week-kicker').textContent = wi === 0 ? 'LATEST WEEK ON STATUS' : 'ARCHIVED WEEK';
    $('week-title').textContent = w.range;
    $('back-latest').hidden = wi === 0;

    var posts = filteredPosts();
    if (!posts.length) {
      $('viewer-wrap').hidden = true;
      $('grid-wrap').hidden = true;
      $('empty-state').hidden = false;
      $('empty-week').textContent = w.range;
      return;
    }

    $('empty-state').hidden = true;
    if (pi >= posts.length) pi = 0;

    if (view === 'swipe') {
      $('viewer-wrap').hidden = false;
      $('grid-wrap').hidden = true;
      renderCarousel(posts);
    } else {
      $('viewer-wrap').hidden = true;
      $('grid-wrap').hidden = false;
      renderGrid(posts);
    }
  }

  function renderCarousel(posts) {
    var track = $('track');
    track.innerHTML = '';
    posts.forEach(function (p) {
      var s = document.createElement('div');
      s.className = 'slide';
      s.innerHTML = slideHTML(p);
      track.appendChild(s);
    });

    var pb = $('progress-bars');
    pb.innerHTML = '';
    posts.forEach(function (_, idx) {
      var seg = document.createElement('button');
      seg.type = 'button';
      seg.className = 'pseg';
      seg.setAttribute('aria-label', 'Go to post ' + (idx + 1));
      seg.onclick = function () { go(idx); };
      pb.appendChild(seg);
    });

    go(pi);
  }

  function go(nextIdx) {
    var posts = filteredPosts();
    if (!posts.length) return;
    pi = Math.max(0, Math.min(posts.length - 1, nextIdx));
    $('track').style.transform = 'translateX(-' + (pi * 100) + '%)';

    var segs = $('progress-bars').children;
    for (var i = 0; i < segs.length; i++) {
      segs[i].className = 'pseg' + (i === pi ? ' on' : (i < pi ? ' seen' : ''));
    }

    var p = posts[pi];
    $('meta-day').textContent = p.day || '';
    $('meta-count').textContent = (pi + 1) + ' of ' + posts.length;

    var capText = p.text && !p.img ? '' : (p.cap || '');
    $('caption-text').innerHTML = linkify(capText);

    var cta = $('caption-cta');
    if (p.link) {
      cta.href = p.link;
      cta.textContent = (p.linkLabel || 'Open link') + ' →';
      cta.hidden = false;
    } else {
      cta.hidden = true;
    }

    $('prev').disabled = pi === 0;
    $('next').disabled = pi === posts.length - 1;

    if (!$('lightbox').hidden) renderLightbox();
  }

  function renderGrid(posts) {
    var grid = $('post-grid');
    grid.innerHTML = '';
    posts.forEach(function (p, idx) {
      var card = document.createElement('article');
      card.className = 'gcard';

      var mediaHTML = '';
      var isContain = !!(p.img && p.text);
      if (p.src) {
        mediaHTML = '<img src="' + esc(p.src) + '" alt="' + esc(p.cap || '') + '" loading="lazy">';
      } else if (p.img) {
        mediaHTML = '<img src="' + esc(p.img) + '" alt="" loading="lazy">';
      } else {
        mediaHTML = '<div class="gcard-text-preview">' + esc(p.text || '') + '</div>';
      }

      var cap = p.cap || p.text || '';
      var linkHTML = p.link
        ? '<a class="gcard-link" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.linkLabel || 'Open link') + ' →</a>'
        : '';

      card.innerHTML =
        '<div class="gcard-media' + (isContain ? ' contain' : '') + '">' + mediaHTML + '</div>' +
        '<div class="gcard-body">' +
          '<span class="gcard-day">' + esc(p.day || '') + '</span>' +
          (cap ? '<p class="gcard-cap">' + esc(cap) + '</p>' : '') +
          linkHTML +
        '</div>';

      card.onclick = function (e) {
        if (e.target.closest('a')) return;
        pi = idx;
        setView('swipe');
      };
      grid.appendChild(card);
    });
  }

  function setView(mode) {
    view = mode;
    $('btn-view-swipe').className = 'vbtn' + (view === 'swipe' ? ' on' : '');
    $('btn-view-swipe').setAttribute('aria-pressed', view === 'swipe' ? 'true' : 'false');
    $('btn-view-grid').className = 'vbtn' + (view === 'grid' ? ' on' : '');
    $('btn-view-grid').setAttribute('aria-pressed', view === 'grid' ? 'true' : 'false');
    renderAll();
  }

  function renderLightbox() {
    var posts = filteredPosts();
    var p = posts[pi];
    if (!p) return;
    $('lb-inner').innerHTML = slideHTML(p);
    $('lb-prev').disabled = pi === 0;
    $('lb-next').disabled = pi === posts.length - 1;
  }

  // Event wiring
  document.querySelectorAll('#filters .chip').forEach(function (btn) {
    btn.onclick = function () {
      cat = btn.getAttribute('data-cat');
      pi = 0;
      syncFilterChips();
      renderAll();
    };
  });
  $('btn-reset-filter').onclick = function () {
    cat = 'all'; pi = 0; syncFilterChips(); renderAll();
  };
  $('btn-view-swipe').onclick = function () { setView('swipe'); };
  $('btn-view-grid').onclick = function () { setView('grid'); };
  $('prev').onclick = function () { go(pi - 1); };
  $('next').onclick = function () { go(pi + 1); };
  $('back-latest').onclick = function () { wi = 0; pi = 0; cat = 'all'; syncFilterChips(); renderAll(); };
  $('home-link').onclick = function (e) { e.preventDefault(); wi = 0; pi = 0; cat = 'all'; syncFilterChips(); renderAll(); window.scrollTo(0, 0); };

  $('fs-btn').onclick = function () { $('lightbox').hidden = false; renderLightbox(); };
  $('lb-close').onclick = function () { $('lightbox').hidden = true; $('lb-inner').innerHTML = ''; };
  $('lb-prev').onclick = function () { go(pi - 1); };
  $('lb-next').onclick = function () { go(pi + 1); };

  // Touch swipe on carousel + lightbox
  function bindSwipe(el) {
    var x0 = null;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(pi + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }
  bindSwipe($('card-viewport'));
  bindSwipe($('lightbox'));

  document.addEventListener('keydown', function (e) {
    if (view !== 'swipe' && $('lightbox').hidden) return;
    if (e.key === 'ArrowRight') go(pi + 1);
    if (e.key === 'ArrowLeft') go(pi - 1);
    if (e.key === 'Escape' && !$('lightbox').hidden) $('lb-close').onclick();
  });

  renderAll();
})();
