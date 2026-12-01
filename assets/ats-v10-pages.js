// Behaviour for the Netlify v10 pages. All content is in the HTML; this only opens, pages and highlights it.
(function () {
  'use strict';
  function byId(id) { return document.getElementById(id); }

  // FAQ accordion (called from the buttons' onclick)
  window.toggleFaq = function (i) {
    var item = byId('qa' + i);
    if (!item) return;
    var open = item.classList.toggle('open');
    var button = item.querySelector('button');
    if (button) button.setAttribute('aria-expanded', String(open));
  };

  // Locations: store picker
  window.goStore = function () {
    var picker = byId('storePicker');
    if (picker && picker.value) window.location.href = picker.value;
  };

  // Brand rail paging
  (function () {
    var rail = byId('brandRail'), dots = byId('brandDots'), prev = byId('brandPrev'), next = byId('brandNext');
    if (!rail || !dots || !prev || !next) return;
    var page = 0, mode = '';
    function pages() { return Math.max(1, Math.ceil(rail.scrollWidth / rail.clientWidth)); }
    function paint() {
      var n = pages();
      page = Math.round(rail.scrollLeft / rail.clientWidth);
      var want = n > 8 ? 'bar' : 'dots';
      if (mode !== want || (want === 'dots' && dots.children.length !== n)) {
        mode = want;
        dots.className = want === 'bar' ? 'brand-prog' : 'brand-dots';
        if (want === 'bar') {
          dots.innerHTML = '<span class="bprog-thumb"></span>';
        } else {
          dots.innerHTML = Array.from({ length: n }, function (_, i) {
            return '<button class="bdot" aria-label="Brand page ' + (i + 1) + ' of ' + n + '"></button>';
          }).join('');
          Array.prototype.forEach.call(dots.children, function (d, i) {
            d.onclick = function () { rail.scrollTo({ left: i * rail.clientWidth, behavior: 'smooth' }); };
          });
        }
      }
      if (mode === 'bar') {
        var thumb = dots.firstChild, frac = rail.clientWidth / rail.scrollWidth;
        thumb.style.width = Math.max(12, frac * 100) + '%';
        thumb.style.left = (rail.scrollLeft / rail.scrollWidth) * 100 + '%';
        dots.setAttribute('aria-label', 'Brand page ' + (page + 1) + ' of ' + n);
      } else {
        Array.prototype.forEach.call(dots.children, function (d, i) {
          d.classList.toggle('on', i === page);
          d.setAttribute('aria-current', i === page ? 'true' : 'false');
        });
      }
      prev.disabled = rail.scrollLeft < 8;
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8;
    }
    function step(dir) { rail.scrollBy({ left: dir * rail.clientWidth, behavior: 'smooth' }); }
    prev.onclick = function () { step(-1); };
    next.onclick = function () { step(1); };
    rail.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('resize', paint);
    paint();
  })();

  // Store pages: open / closed badge and today's row. Store hours are the same everywhere (Mon-Fri 8-6, Sat 8-5).
  (function () {
    var badge = byId('openBadge');
    if (!badge) return;
    var HOURS = { 0: null, 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 17] };
    var now = new Date();
    // Use the stores' time zone, not the visitor's.
    try { now = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })); } catch (_) {}
    function label(h) { return (h % 12 || 12) + ':00' + (h >= 12 ? 'pm' : 'am'); }
    var day = now.getDay(), t = HOURS[day], cur = now.getHours() + now.getMinutes() / 60;
    var open = !!t && cur >= t[0] && cur < t[1];
    var text = open ? 'Open now · closes ' + label(t[1]) : t && cur < t[0] ? 'Closed · opens ' + label(t[0]) : t ? 'Closed now' : 'Closed today';
    badge.className = 'open-badge ' + (open ? 'open' : 'closed');
    badge.innerHTML = '<span class="dot"></span>' + text;
    document.querySelectorAll('.hours tr').forEach(function (tr) {
      tr.classList.toggle('today', (tr.dataset.d || '').split(',').indexOf(String(day)) >= 0);
    });
  })();
})();
