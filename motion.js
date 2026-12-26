/* Nagham Arkoup — motion layer. Small, dependency-free, runs once per element. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- 1. sticky nav that shrinks after the first scroll ---------- */
  var parallax = function () {};
  var nav = document.querySelector('.nx-nav');
  if (nav) {
    var ticking = false;
    var syncNav = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        if (window.scrollY > 24) nav.classList.add('is-scrolled');
        else nav.classList.remove('is-scrolled');
        parallax();
        ticking = false;
      });
    };
    window.addEventListener('scroll', syncNav, { passive: true });
    window.addEventListener('resize', syncNav, { passive: true });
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

  /* ---------- 4. project images: parallax layers + Ken Burns while on screen ---------- */
  var cards = Array.prototype.slice.call(document.querySelectorAll('.na-card'));
  var liveCards = [];

  if (!reduceMotion && hasIO) {
    cards.forEach(function (card) {
      var shot = card.querySelector('.na-shot');
      if (!shot) return;
      var img = shot.querySelector('img');
      if (!img || img.parentNode.classList.contains('na-kb')) return;
      var px = document.createElement('div');
      px.className = 'na-px';
      var kb = document.createElement('div');
      kb.className = 'na-kb';
      shot.insertBefore(px, img);
      px.appendChild(kb);
      kb.appendChild(img);
    });

    var cardIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var card = entry.target;
        if (entry.isIntersecting) {
          card.classList.add('is-live');
          if (liveCards.indexOf(card) < 0) liveCards.push(card);
        } else {
          card.classList.remove('is-live');
          var at = liveCards.indexOf(card);
          if (at >= 0) liveCards.splice(at, 1);
        }
      });
    }, { threshold: 0 });
    cards.forEach(function (card) { cardIO.observe(card); });
  }

  parallax = function () {
    if (!liveCards.length) return;
    var vh = window.innerHeight || 800;
    var amp = window.innerWidth < 720 ? 6 : 10;
    liveCards.forEach(function (card) {
      var px = card.querySelector('.na-px');
      if (!px) return;
      var rect = card.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > vh + 80) return;
      var progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      progress = Math.max(-1, Math.min(1, progress));
      px.style.transform = 'translate3d(0,' + (progress * amp).toFixed(2) + 'px,0)';
    });
  };

  /* ---------- 4b. design-tool selection frame on each project image ---------- */
  cards.forEach(function (card) {
    var shot = card.querySelector('.na-shot');
    if (!shot || shot.querySelector('.na-sel-card')) return;
    var img = shot.querySelector('img');
    if (!img) return;
    var w = img.getAttribute('width');
    var h = img.getAttribute('height');
    var ov = document.createElement('span');
    ov.className = 'na-sel na-sel-card';
    ov.setAttribute('aria-hidden', 'true');
    var chip = document.createElement('span');
    chip.className = 'na-sel-chip na-sel-frame';
    chip.textContent = 'Selected';
    ov.appendChild(chip);
    if (w && h) {
      var dim = document.createElement('span');
      dim.className = 'na-dim';
      var t1 = document.createElement('i');
      var t2 = document.createElement('i');
      var r1 = document.createElement('b');
      var r2 = document.createElement('b');
      var val = document.createElement('em');
      val.textContent = w + ' \u00d7 ' + h;
      dim.appendChild(t1); dim.appendChild(r1); dim.appendChild(val);
      dim.appendChild(r2); dim.appendChild(t2);
      ov.appendChild(dim);
    }
    shot.appendChild(ov);
  });

  /* ---------- 5. hero flip card: portrait / QR ---------- */
  var flip = document.querySelector('.na-flip');
  if (flip) {
    var hoverCapable = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    var pinned = false;
    var hovering = false;
    var isFlipped = function () { return flip.classList.contains('is-flipped'); };
    var setFlipped = function (on) {
      flip.classList.toggle('is-flipped', on);
      flip.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    var toggle = function () {
      pinned = !isFlipped();
      setFlipped(!isFlipped());
    };

    flip.addEventListener('click', function (e) { if (e.target.closest('a')) return; toggle(); });
    flip.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        toggle();
      }
    });
    if (hoverCapable) {
      flip.addEventListener('mouseenter', function () { hovering = true; if (!pinned) setFlipped(true); });
      flip.addEventListener('mouseleave', function () { hovering = false; if (!pinned) setFlipped(false); });
    }
    flip.addEventListener('focus', function () { if (!pinned) setFlipped(true); });
    flip.addEventListener('blur', function () { if (!pinned && !hovering) setFlipped(false); });

    if (!reduceMotion) {
      window.setInterval(function () {
        if (document.hidden || hovering || pinned || flip === document.activeElement) return;
        var rect = flip.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > (window.innerHeight || 800)) return;
        setFlipped(!isFlipped());
      }, 4000);
    }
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

  /* ---------- hero lanyard strap reaches the top edge of the page ---------- */
  var lanyard = document.querySelector('.na-lanyard');
  var sizeStrap = function () {
    if (!lanyard) return;
    var top = 0, el = lanyard;
    while (el) { top += el.offsetTop; el = el.offsetParent; }
    lanyard.style.setProperty('--na-ext', Math.max(0, Math.round(top)) + 'px');
  };
  if (lanyard) {
    sizeStrap();
    window.addEventListener('resize', sizeStrap, { passive: true });
    window.addEventListener('load', sizeStrap);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeStrap);
  }
})();
