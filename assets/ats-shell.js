// Shared header behaviour: mobile menu, call-a-store pop-up, and the saved-store helper used by the service pages.
(function () {
  'use strict';
  if (window.atsShellReady) return;
  window.atsShellReady = true;

  var ID_KEYS = ['atsTireConnectLocationId', 'tcLocationId', 'tc_location_id', 'location_id', 'locationId'];
  function eachStorage(fn) {
    ['localStorage', 'sessionStorage'].forEach(function (name) { try { fn(window[name]); } catch (_) {} });
  }
  window.atsPersistStore = function (store) {
    if (!store) return;
    var data = JSON.stringify({ name: 'American Tire Stores — ' + store.city, city: store.city, address: store.addr, addr: store.addr, zip: store.zip, phone: store.phone, id: store.id, location_id: store.id, locationId: store.id });
    eachStorage(function (box) {
      box.setItem('atsTireConnectStore', data);
      ID_KEYS.forEach(function (key) { if (store.id) box.setItem(key, String(store.id)); else box.removeItem(key); });
    });
    window.dispatchEvent(new CustomEvent('ats:tireconnect-updated'));
  };

  function dialog(id, firstSelector, onToggle) {
    var el = document.getElementById(id), last = null;
    if (!el) return null;
    return {
      el: el,
      open: function () {
        last = document.activeElement;
        el.hidden = false;
        document.documentElement.style.overflow = 'hidden';
        if (onToggle) onToggle(true);
        var first = el.querySelector(firstSelector);
        if (first) first.focus();
      },
      close: function (keepFocus) {
        if (el.hidden) return;
        el.hidden = true;
        document.documentElement.style.overflow = '';
        if (onToggle) onToggle(false);
        if (!keepFocus && last && last.focus) last.focus();
      }
    };
  }
  var menu = dialog('ats-mobile-menu', 'a', function (open) {
    document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
  });
  var pop = dialog('ats-call-pop', '.atsx-pop__list a');
  var all = [menu, pop].filter(Boolean);

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    if (pop && t.closest('[data-call-open]')) {
      e.preventDefault();
      if (menu) menu.close();
      pop.open();
    } else if (menu && t.closest('[data-menu-open]')) {
      menu.open();
    } else if (t.closest('[data-menu-close],[data-call-close]') || all.some(function (d) { return t === d.el; })) {
      all.forEach(function (d) { d.close(); });
    } else if (menu && t.closest('#ats-mobile-menu a')) {
      menu.close(true);
    }
  });
  document.addEventListener('keydown', function (e) {
    var open = all.filter(function (d) { return !d.el.hidden; })[0];
    if (!open) return;
    if (e.key === 'Escape') { open.close(); return; }
    if (e.key !== 'Tab') return;
    var items = open.el.querySelectorAll('a[href],button');
    var first = items[0], end = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
  });
  // The menu only exists below 981px; do not leave the page scroll-locked after a rotate or resize.
  if (menu) matchMedia('(min-width:981px)').addEventListener('change', function (m) { if (m.matches) menu.close(true); });
})();
