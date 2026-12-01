// The two TireConnect pages. Shop: ?mode=wheels or ?mode=packages opens that tab. ?locationId=<id> picks the store.
(function () {
  'use strict';
  var page = document.querySelector('[data-ats-tc]');
  if (!page || page.dataset.initialized) return;
  page.dataset.initialized = 'true';
  var query = new URLSearchParams(location.search);
  var ROUTES = { tires: ['tires/search', 'tire'], wheels: ['wheels/search', 'wheel'], packages: ['wheels/search', 'package'] };
  var mode = page.dataset.mode === 'services' ? 'services' : query.get('mode') || 'tires';
  if (mode !== 'services' && !Object.prototype.hasOwnProperty.call(ROUTES, mode)) mode = 'tires';
  var mount = document.getElementById('ats-dedicated-tc');
  var state = page.querySelector('[data-tc-state]');
  var status = page.querySelector('[data-tc-status]');
  var failed = page.querySelector('[data-tc-failed]');

  function saved(key) {
    try { return localStorage.getItem(key) || sessionStorage.getItem(key) || ''; } catch (_) { return ''; }
  }
  function object(key) { try { return JSON.parse(saved(key)) || {}; } catch (_) { return {}; } }

  function storeId() {
    // A link that names a store wins. Blank means the store has no TireConnect id: never substitute another one.
    if (query.has('locationId')) {
      var id = query.get('locationId');
      var store = id && (window.atsSharedStores || []).filter(function (s) { return String(s.id) === id; })[0];
      if (store && window.atsPersistStore) window.atsPersistStore(store);
      return id;
    }
    return saved('atsTireConnectLocationId') || object('atsTireConnectStore').id || '';
  }
  function context() {
    var params = new URLSearchParams(), id = storeId();
    if (id) params.set('locationId', id);
    var vehicle = object('atsTireConnectVehicle'); // written by ats-vehicle-state.js
    ['year', 'make', 'model', 'trim', 'submodel', 'body_type', 'option', 'drive_type'].forEach(function (key) {
      var value = query.has('year') ? query.get(key) : vehicle[key];
      if (value) params.set(key, value);
    });
    return params;
  }
  function fail() {
    state.hidden = failed.hidden = false;
    status.textContent = 'This page could not load. Please try again or contact your store.';
  }
  function start() {
    var method = mode === 'services' ? 'initServices' : 'init';
    if (!window.TCWidget || typeof window.TCWidget[method] !== 'function') { fail(); return; }
    var params = context(), id = params.get('locationId');
    var config = { apikey: page.dataset.apiKey, container: mount.id, locale: 'en_US' };
    if (id) config.locationId = id;
    // After a reload or Back the address already says where the customer was.
    if (location.hash.indexOf('#!') !== 0) {
      var route = 'services';
      if (mode !== 'services') {
        route = ROUTES[mode][0];
        params.set('bp', ROUTES[mode][1]);
        params.set('search_by', 'vehicle');
        if (id) { params.delete('locationId'); params.set('location_id', id); }
      }
      // The booking widget crashes on a route with no parameters, so leave the address alone then.
      if (params.toString()) history.replaceState(null, '', location.pathname + location.search + '#!' + route + '?' + params);
    }
    try {
      mount.replaceChildren();
      window.TCWidget[method](config);
      state.hidden = true;
    } catch (_) { fail(); }
  }
  function load() {
    failed.hidden = true;
    status.textContent = 'Loading…';
    if (window.TCWidget) { start(); return; }
    var script = document.createElement('script');
    script.src = 'https://app.tireconnect.ca/js/widget.js';
    script.async = true;
    script.onload = start;
    script.onerror = function () { script.remove(); fail(); };
    document.head.appendChild(script);
  }
  page.querySelector('[data-tc-retry]').addEventListener('click', load);
  load();
})();
