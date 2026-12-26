/* Nagham Arkoup — motion layer. Small, dependency-free, runs once per element. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- 1. sticky nav that shrinks after the first scroll ---------- */
  var nav = document.querySelector('.nx-nav');
  if (nav && !reduceMotion) {
    var ticking = false;
    var syncNav = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        if (window.scrollY > 24) nav.classList.add('is-scrolled');
        else nav.classList.remove('is-scrolled');
        ticking = false;
      });
    };
    window.addEventListener('scroll', syncNav, { passive: true });
    syncNav();
  }

  /* ---------- 2. split headings into words ---------- */
  function splitWords(el) {
    var index = 0;
    function walk(node) {
      var children = Array.prototype.slice.call(node.childNodes);
      children.forEach(function (child) {
        if (child.nodeType === 3) {
          var text = child.nodeValue;
          if (!/\S/.test(text)) return;
          var frag = document.createDocumentFragment();
          text.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
              return;
            }
            var outer = document.createElement('span');
            outer.className = 'mw';
            var inner = document.createElement('span');
            inner.className = 'mi';
            inner.textContent = part;
            inner.style.setProperty('--i', index++);
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.classList.contains('mw')) {
          walk(child);
        }
      });
    }
    walk(el);
    el.classList.add('na-split');
    return el;
  }

  var headings = Array.prototype.slice.call(
    document.querySelectorAll('.na-hero h1, .na-head h2, .na-contact h2')
  );
  headings.forEach(splitWords);

  /* ---------- 3. count-up for the numbers in the hero facts ---------- */
  var counters = [];
  Array.prototype.slice.call(document.querySelectorAll('.na-fact b')).forEach(function (el) {
    var match = el.textContent.match(/\d+/);
    if (!match) return;
    el.setAttribute('data-prefix', el.textContent.slice(0, match.index));
    el.setAttribute('data-suffix', el.textContent.slice(match.index + match[0].length));
    el.setAttribute('data-to', String(parseInt(match[0], 10)));
    el.setAttribute('data-pad', String(match[0].length));
    counters.push(el);
  });

  function countUp(el) {
    var to = parseInt(el.getAttribute('data-to'), 10) || 0;
    var pad = parseInt(el.getAttribute('data-pad'), 10) || 1;
    var pre = el.getAttribute('data-prefix') || '';
    var suf = el.getAttribute('data-suffix') || '';
    var format = function (n) {
      var s = String(n);
      while (s.length < pad) s = '0' + s;
      return pre + s + suf;
    };
    var start = null;
    var duration = 850;
    var step = function (now) {
      if (start === null) start = now;
      var progress = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = format(Math.round(to * eased));
      if (progress < 1) window.requestAnimationFrame(step);
      else el.textContent = format(to);
    };
    el.textContent = format(0);
    window.requestAnimationFrame(step);
  }

  /* ---------- 4. reveal once, on first entry ---------- */
  if (hasIO && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        if (entry.target.hasAttribute('data-to')) countUp(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });

    headings.forEach(function (h) { io.observe(h); });
    counters.forEach(function (c) { io.observe(c); });
  } else {
    headings.forEach(function (h) { h.classList.add('is-in'); });
  }
})();
