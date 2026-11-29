/* 动效编排：进入视口才动，不抢跑、不重复。
   由 radar.js / region.js 动态插入的节点也会被 MutationObserver 捕获。 */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var SEL = [
    '.panel', '.node', '.q', '.pbig', '.reg-sig .s',
    '.todo-item', '.empty-line', '.reg-gap', '.chips .chip', '.node-sep'
  ].join(',');

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }) : null;

  var seq = {};
  function tag(el) {
    if (el.__revealed) return;
    el.__revealed = true;
    el.classList.add('reveal');

    /* 同一屏内的同类元素错峰，但不超过 5 档，避免末尾等太久 */
    var key = el.className.split(' ')[0];
    seq[key] = (seq[key] || 0) + 1;
    var i = (seq[key] - 1) % 6;
    el.style.animationDelay = (i * 55) + 'ms';

    if (io) io.observe(el);
    else el.classList.add('in');
  }

  function scan(root) {
    var list = (root || document).querySelectorAll(SEL);
    for (var i = 0; i < list.length; i++) tag(list[i]);
  }

  scan(document);

  /* 兜底：即便观察器失效，3.5 秒后全部显示 */
  setTimeout(function () {
    document.querySelectorAll('.reveal:not(.in)').forEach(function (e) { e.classList.add('in'); });
  }, 3500);

  if ('MutationObserver' in window) {
    var mo = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes && m.addedNodes.forEach(function (n) {
          if (!n.nodeType || n.nodeType !== 1) return;
          if (n.matches && n.matches(SEL)) tag(n);
          if (n.querySelectorAll) scan(n);
        });
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  /* 给心跳柱补上逐根延迟（柱子在 JS 里生成，这里统一刷一遍） */
  function barDelay() {
    document.querySelectorAll('.beat').forEach(function (b) {
      b.querySelectorAll('.bars i').forEach(function (bar, i) {
        if (!bar.style.getPropertyValue('--d')) {
          bar.style.setProperty('--d', (i * 3.2).toFixed(0) + 'ms');
        }
      });
    });
  }
  barDelay();
  if ('MutationObserver' in window) {
    var mo2 = new MutationObserver(function () { if (window.__barT) clearTimeout(window.__barT); window.__barT = setTimeout(barDelay, 60); });
    mo2.observe(document.body, { childList: true, subtree: true });
  }
})();
