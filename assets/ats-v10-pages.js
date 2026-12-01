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

  // Packages: in-page buttons
  window.jump = function (id) {
    var el = byId(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Services: symptom check
  window.pickSymptom = function (i) {
    var out = byId('symptomOut'), service = '';
    if (!out) return;
    document.querySelectorAll('.symptom').forEach(function (b) {
      var on = b.dataset.i === String(i);
      b.classList.toggle('active', on);
      if (on) service = b.dataset.svc;
    });
    out.hidden = false;
    out.innerHTML = '<span class="so-txt">Sounds like you may need <b></b>. Pick it when you book and request a time.</span><a class="btn btn-red" data-tc="book">Request an appointment &#8594;</a>';
    out.querySelector('b').textContent = service;
    var link = out.querySelector('a');
    link.href = out.dataset.book;
    link.dataset.tcService = service;
  };

  // Brand rail paging (homepage, locations, stores, wheel search; packages uses the "pkgBrand" ids)
  var repaint = {};
  ['brand', 'pkgBrand'].forEach(function (key) {
    var rail = byId(key + 'Rail'), dots = byId(key + 'Dots'), prev = byId(key + 'Prev'), next = byId(key + 'Next');
    if (!rail || !dots || !prev || !next) return;
    var page = 0, mode = '';
    function pages() { return Math.max(1, Math.ceil(rail.scrollWidth / rail.clientWidth)); }
    function paint() {
      if (rail.clientWidth === 0) return; // hidden while filtering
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
            return '<button class="bdot" type="button" aria-label="Brand page ' + (i + 1) + ' of ' + n + '"></button>';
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
    repaint[key] = paint;
    paint();
  });

  // Tire and wheel search: brand filter. The brands are in the HTML; this shows the ones that match.
  window.filterBrands = function () {
    var input = byId('brandFilter'), grid = byId('brandGrid'), count = byId('brandCount'), wrap = byId('brandRailWrap');
    if (!input || !grid) return;
    var query = input.value.trim().toLowerCase();
    var hits = 0, items, empty;
    if (!wrap) { // tire search: one grid
      items = grid.querySelectorAll('.brand-tile');
      items.forEach(function (tile) { var ok = brandName(tile).indexOf(query) >= 0; tile.style.display = ok ? '' : 'none'; if (ok) hits += 1; });
      if (count) count.textContent = hits + ' of ' + items.length + ' brands';
      return;
    }
    items = byId('brandRail').querySelectorAll('.blogo'); // wheel search: rail, or a results grid while filtering
    var dots = byId('brandDots');
    wrap.hidden = dots.hidden = !!query;
    grid.hidden = !query;
    grid.textContent = '';
    if (!query) {
      if (count) count.textContent = items.length + ' brands';
      if (repaint.brand) repaint.brand();
      return;
    }
    grid.setAttribute('role', 'list');
    items.forEach(function (item) {
      if (brandName(item).indexOf(query) < 0) return;
      hits += 1;
      var tile = document.createElement('div');
      tile.className = 'brand-tile';
      tile.setAttribute('role', 'listitem');
      var logo = item.querySelector('img,.bword').cloneNode(true);
      logo.className = logo.tagName === 'IMG' ? '' : 'bt-word';
      tile.append(logo);
      grid.append(tile);
    });
    if (!hits) {
      empty = document.createElement('p');
      empty.className = 'brand-none';
      empty.textContent = 'No brand matches \u201c' + query + '\u201d.';
      grid.append(empty);
    }
    if (count) count.textContent = hits + ' of ' + items.length + ' brands';
  };
  function brandName(el) {
    var img = el.querySelector('img');
    return (img ? img.alt.replace(/ (tires|wheels)$/, '') : el.textContent).trim().toLowerCase();
  }

  // Brands index: name filter and the vehicle box
  window.bxRender = function () {
    var q = byId('bxFilter').value.trim().toLowerCase(), plain = q.replace(/[^a-z0-9]/g, ''), shown = 0, total = 0;
    ['tire', 'wheel'].forEach(function (kind) {
      var hits = 0;
      byId(kind + 'Grid').querySelectorAll('.bx-card').forEach(function (card) {
        var name = card.title.toLowerCase();
        var ok = !q || name.indexOf(q) >= 0 || (!!plain && name.replace(/[^a-z0-9]/g, '').indexOf(plain) >= 0);
        card.style.display = ok ? '' : 'none';
        total += 1;
        if (ok) hits += 1;
      });
      shown += hits;
      var empty = byId(kind + 'Empty');
      empty.hidden = hits > 0;
      empty.textContent = hits ? '' : 'No ' + kind + ' brand matches that.';
      byId(kind + 'Brands').classList.toggle('bx-filtered', !!q);
    });
    byId('bxCount').textContent = q ? shown + ' of ' + total + ' brands' : total + ' brands';
  };
  window.bReady = function () {
    var year = byId('bYear').value, make = byId('bMake').value, store = byId('bStore'), note = byId('bNote');
    var done = !!(year && make);
    ['bGoTires', 'bGoWheels'].forEach(function (id) {
      var link = byId(id), url = new URL(link.href, location.href);
      ['year', 'make', 'locationId'].forEach(function (k) { url.searchParams.delete(k); });
      if (done) { url.searchParams.set('year', year); url.searchParams.set('make', make); }
      // A store without a TireConnect id sends a blank one, so a previously saved store is not used instead.
      if (store.selectedIndex > 0) url.searchParams.set('locationId', store.value);
      link.href = url.pathname + url.search;
    });
    note.classList.toggle('is-set', done);
    if (!done) { note.textContent = 'Pick a vehicle and we will carry it through to search.'; return; }
    var label = document.createElement('b');
    label.textContent = year + ' ' + make;
    note.replaceChildren(label, (store.value ? ' · ' + store.options[store.selectedIndex].text : '') + ' — carried through to search.');
  };

  // Promotion page: copy the code
  window.copyCode = function () {
    var button = byId('copyBtn'), code = byId('pcode').textContent.trim();
    function say(text, ok) {
      button.textContent = text;
      button.classList.toggle('done', ok);
      setTimeout(function () { button.textContent = 'Copy code'; button.classList.remove('done'); }, 1800);
    }
    function failed() { say('Copy failed', false); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { say('Copied', true); }, failed);
    else failed();
  };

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
