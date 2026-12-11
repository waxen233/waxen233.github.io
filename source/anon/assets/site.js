/* ==========================================================
   爱音站 · 公共脚本
   只做两件事：滚动进场、导航高亮。没有框架，没有依赖。
   ========================================================== */

(function () {
  'use strict';

  /* ---------- 1. 滚动进场 ---------- */

  // 这几个区块跟着滚动淡入上浮
  var targets = document.querySelectorAll('.sec-head, .two-col');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !reduce) {
    targets.forEach(function (el) { el.classList.add('reveal'); });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, {
      // 正的下边距 = 提前触发，区块刚探进屏幕就开始淡入，不会出现"空一段"再突然冒出来
      rootMargin: '0px 0px 6% 0px',
      threshold: 0.02
    });

    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 2. 导航高亮 ---------- */

  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  if (!sections.length) return;

  var ticking = false;

  function sync() {
    ticking = false;
    var y = window.scrollY + window.innerHeight * 0.32;

    var current = null;
    sections.forEach(function (sec) {
      if (sec.offsetTop <= y) current = sec;
    });

    links.forEach(function (a) {
      var on = current && a.getAttribute('href') === '#' + current.id;
      a.style.color = on ? 'var(--ink)' : '';
      a.style.fontWeight = on ? '600' : '';
    });
  }

  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(sync);
  }, { passive: true });

  sync();
})();
