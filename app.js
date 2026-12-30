/* ============================================================
   Syed Usama — profile site interactions
   ============================================================ */
(function () {
  'use strict';

  // Mark that JS is available so content is only hidden when it can be revealed.
  document.documentElement.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav__toggle');
  var links = document.getElementById('nav-links');

  /* ---------- mobile navigation ---------- */
  function closeNav() {
    if (!nav) return;
    nav.classList.remove('nav--open');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('nav--open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
  if (links) {
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });
  }
  document.addEventListener('click', function (e) {
    if (nav && nav.classList.contains('nav--open') && !e.target.closest('.nav')) closeNav();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeNav();
  });

  /* ---------- nav background after scrolling past the hero ---------- */
  var lastY = -1;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (Math.abs(y - lastY) < 4) return;
    lastY = y;
    if (nav) nav.classList.toggle('is-scrolled', y > 32);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- scroll reveal ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------- animated metric counters ---------- */
  function animateCount(el) {
    var raw = el.getAttribute('data-count');
    var target = parseFloat(raw);
    if (isNaN(target)) return;
    var decimals = (String(raw).split('.')[1] || '').length;
    if (reduceMotion) { el.textContent = raw; return; }

    var dur = 1400;
    var start = null;
    var done = false;

    // Guarantee the final value even if requestAnimationFrame is throttled
    // or never fires (background tab, headless renderers, crawlers).
    var safety = setTimeout(function () {
      if (!done) el.textContent = raw;
    }, dur + 300);

    function step(ts) {
      if (done) return;
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        done = true;
        clearTimeout(safety);
        el.textContent = raw;
      }
    }
    requestAnimationFrame(step);
  }

  var stats = document.querySelector('.hero__stats');
  if (stats) {
    var nums = Array.prototype.slice.call(stats.querySelectorAll('.stat__num'));
    var counted = false;
    var runCounters = function () {
      if (counted) return;
      counted = true;
      nums.forEach(animateCount);
    };
    if ('IntersectionObserver' in window) {
      var statsIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { runCounters(); statsIO.disconnect(); }
        });
      }, { threshold: 0.4 });
      statsIO.observe(stats);
    } else {
      runCounters();
    }
  }

  /* ---------- hero flow field ---------- */
  function initFlow() {
    var canvas = document.getElementById('flow');
    if (!canvas || reduceMotion) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = 0, h = 0;
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    var COUNT = Math.max(36, Math.min(110, Math.round((w * h) / 16000)));
    var parts = [];
    function spawn(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : (Math.random() < 0.5 ? -12 : h + 12),
        speed: 0.35 + Math.random() * 0.85,
        life: 0,
        max: 220 + Math.random() * 340,
        hue: 186 + Math.random() * 16
      };
    }
    for (var i = 0; i < COUNT; i++) parts.push(spawn(true));

    var t = 0;
    var running = false;
    var raf = null;

    function angle(x, y) {
      return Math.sin(x * 0.0021 + t * 0.00035) +
             Math.cos(y * 0.0019 - t * 0.00022) +
             Math.sin((x + y) * 0.00085 + t * 0.0001);
    }

    function frame() {
      if (!running) return;
      t++;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 1;

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var a = angle(p.x, p.y) * 1.15;
        var nx = p.x + Math.cos(a) * p.speed;
        var ny = p.y + Math.sin(a) * p.speed;
        var fade = Math.sin(Math.PI * Math.min(p.life / p.max, 1));
        ctx.strokeStyle = 'hsla(' + p.hue + ', 85%, 68%, ' + (0.32 * fade).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        p.x = nx; p.y = ny; p.life++;
        if (p.life > p.max || p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) {
          parts[i] = spawn(false);
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    if ('IntersectionObserver' in window) {
      var canvasIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) start(); else stop();
        });
      }, { threshold: 0 });
      canvasIO.observe(canvas);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (canvas.getBoundingClientRect().top < window.innerHeight) start();
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });

    start();
  }
  initFlow();

  /* ---------- publications: filter / search / sort ---------- */
  var pubs = Array.prototype.slice.call(document.querySelectorAll('.pub'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var searchInput = document.getElementById('pub-search');
  var sortSelect = document.getElementById('pub-sort');
  var status = document.getElementById('pub-status');
  var emptyMsg = document.getElementById('pub-empty');
  var list = document.getElementById('pub-list');
  var resetBtn = document.getElementById('pub-reset');

  if (!pubs.length) return;

  var state = { filter: 'All', query: '', sort: 'newest' };

  function apply() {
    var q = state.query.trim().toLowerCase();
    var visible = [];

    pubs.forEach(function (p) {
      var type = p.getAttribute('data-type');
      var matchType = state.filter === 'All' || type === state.filter;
      var matchQuery = !q || p.textContent.toLowerCase().indexOf(q) !== -1;
      var show = matchType && matchQuery;
      p.classList.toggle('is-hidden', !show);
      if (show) visible.push(p);
    });

    visible.sort(function (a, b) {
      if (state.sort === 'title') {
        return (a.getAttribute('data-title') || '').localeCompare(b.getAttribute('data-title') || '');
      }
      var ay = parseInt(a.getAttribute('data-year'), 10) || 0;
      var by = parseInt(b.getAttribute('data-year'), 10) || 0;
      var am = parseInt(a.getAttribute('data-month'), 10) || 0;
      var bm = parseInt(b.getAttribute('data-month'), 10) || 0;
      if (ay !== by) return state.sort === 'newest' ? by - ay : ay - by;
      if (am !== bm) return state.sort === 'newest' ? bm - am : am - bm;
      return 0;
    });

    visible.forEach(function (p) { list.appendChild(p); });

    status.textContent = 'Showing ' + visible.length + ' of ' + pubs.length + ' publications';
    emptyMsg.hidden = visible.length !== 0;
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) {
        c.classList.remove('is-active');
        c.setAttribute('aria-pressed', 'false');
      });
      chip.classList.add('is-active');
      chip.setAttribute('aria-pressed', 'true');
      state.filter = chip.getAttribute('data-filter') || 'All';
      apply();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.query = searchInput.value;
      apply();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      state.sort = sortSelect.value;
      apply();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      state = { filter: 'All', query: '', sort: 'newest' };
      if (searchInput) searchInput.value = '';
      if (sortSelect) sortSelect.value = 'newest';
      chips.forEach(function (c) {
        var active = c.getAttribute('data-filter') === 'All';
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', String(active));
      });
      apply();
      if (searchInput) searchInput.focus();
    });
  }

  apply();
})();
