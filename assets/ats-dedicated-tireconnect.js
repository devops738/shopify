(function () {
  'use strict';
  var page = document.querySelector('[data-ats-tc-page]');
  if (!page || page.dataset.initialized) return;
  page.dataset.initialized = 'true';
  var query = new URLSearchParams(location.search);
  var mode = query.get('mode') || page.dataset.mode;
  mode = mode === 'services' ? 'services' : 'tires';
  var mount = document.getElementById('ats-dedicated-tc');
  var status = page.querySelector('[data-tc-status]');
  var retry = page.querySelector('[data-tc-retry]');
  var started = false;
  function saved(key) {
    try { return localStorage.getItem(key) || sessionStorage.getItem(key) || ''; } catch (_) { return ''; }
  }
  function object(key) { try { return JSON.parse(saved(key)) || {}; } catch (_) { return {}; } }
  function context() {
    var hash = location.hash;
    var route = new URLSearchParams(hash.indexOf('?') >= 0 ? hash.slice(hash.indexOf('?') + 1) : '');
    var vehicle = object('atsTireConnectVehicle');
    var store = object('atsTireConnectStore');
    var params = new URLSearchParams();
    var id = route.get('locationId') || route.get('location_id') || query.get('locationId') || query.get('location_id') || saved('atsTireConnectLocationId') || store.id;
    if (id) params.set('locationId', id);
    // A partial live selection must not resurrect a stale make/model from storage.
    var source = route.has('year') ? route : query.has('year') ? query : null;
    ['year','make','model','trim','submodel','body_type','option','drive_type','size_type','size_id','width','ratio','rim','search_by'].forEach(function (key) {
      var value = source ? source.get(key) : vehicle[key];
      if (value) params.set(key, value);
    });
    return params;
  }
  page.querySelector('[data-tc-heading]').textContent = mode === 'services' ? 'Request your service appointment' : 'Find tires for your vehicle';
  page.querySelectorAll('[data-tc-mode]').forEach(function (link) {
    if (link.dataset.tcMode === mode) link.setAttribute('aria-current', 'page');
    link.addEventListener('click', function (event) {
      event.preventDefault();
      var url = new URL(location.href);
      url.search = context().toString();
      url.searchParams.set('mode', link.dataset.tcMode);
      url.hash = '';
      location.assign(url.href);
    });
  });
  function fail() {
    status.hidden = false;
    status.textContent = 'TireConnect could not load. Please retry or contact your store.';
    retry.hidden = false;
  }
  function start() {
    if (started) return;
    var method = mode === 'services' ? 'initServices' : 'init';
    if (!window.TCWidget || typeof window.TCWidget[method] !== 'function') { fail(); return; }
    var params = context();
    var id = params.get('locationId');
    if (mode === 'tires') {
      params.set('bp', 'tire');
      params.set('search_by', params.get('search_by') || 'vehicle');
      if (id) params.set('location_id', id);
    }
    var hash = '#!' + (mode === 'services' ? 'services' : 'tires/search') + '?' + params.toString();
    history.replaceState(null, '', location.pathname + location.search + hash);
    var config = {apikey:page.dataset.apiKey, container:mount.id, locale:'en_US', searchParams:Object.fromEntries(params)};
    if (id) { config.locationId = id; config.location_id = id; }
    ['year','make','model'].forEach(function (key) { if (params.has(key)) config[key] = params.get(key); });
    if (mode === 'tires') { config.allowed_products = ['tire']; config.product_type = 'tire'; }
    try {
      mount.replaceChildren();
      window.TCWidget[method](config);
      started = true;
      status.hidden = true;
      retry.hidden = true;
    } catch (_) { fail(); }
  }
  function load() {
    retry.hidden = true;
    status.hidden = false;
    status.textContent = 'Loading TireConnect…';
    if (window.TCWidget) { start(); return; }
    var script = document.createElement('script');
    script.src = 'https://app.tireconnect.ca/js/widget.js';
    script.async = true;
    script.onload = start;
    script.onerror = function () { script.remove(); fail(); };
    document.head.appendChild(script);
  }
  retry.addEventListener('click', load);
  load();
})();
