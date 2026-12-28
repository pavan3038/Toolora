/*
 * Google Analytics loader, gated by the visitor's consent.
 *
 * Nothing is requested from Google (no gtag.js, no cookies) until the visitor
 * chooses "Accept". The choice is stored in localStorage under
 * "toolora:analytics-consent" and expires after 12 months. The banner and the
 * footer "Cookie settings" control live in js/app.js and call window.toolora.consent.
 * Kept as an external classic script because the CSP forbids inline scripts.
 */
(function () {
  'use strict';
  var ID = 'G-L53HRZRE3N';
  var KEY = 'toolora:analytics-consent';
  var MAX_AGE = 365 * 24 * 60 * 60 * 1000;
  var loaded = false;

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      if (v && (v.choice === 'granted' || v.choice === 'denied') && Date.now() - v.ts < MAX_AGE) return v.choice;
    } catch (e) { /* storage blocked or unreadable: treat as "no choice yet" */ }
    return null;
  }

  function write(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ choice: choice, ts: Date.now() })); } catch (e) { /* ignore */ }
  }

  /** Remove the Google Analytics cookies (_ga, _ga_<id>, _gid, _gat*) for this host and its parent domains. */
  function expireCookies() {
    var names = ['_ga', '_ga_' + ID.replace('G-', ''), '_gid', '_gat', '_gat_gtag_' + ID.replace(/-/g, '_')];
    var host = location.hostname.split('.');
    var domains = [''];
    for (var i = 0; i < host.length - 1; i++) domains.push('; domain=' + (i ? '.' : '') + host.slice(i).join('.'));
    domains.push('; domain=.' + location.hostname);
    names.forEach(function (n) {
      domains.forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  function load() {
    window['ga-disable-' + ID] = false;
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('js', new Date());
    window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  function stop() {
    window['ga-disable-' + ID] = true; // stops any further hits from an already-loaded tag
    if (typeof window.gtag === 'function') window.gtag('consent', 'update', { analytics_storage: 'denied' });
    expireCookies();
  }

  window.toolora = window.toolora || {};
  window.toolora.consent = {
    /** 'granted', 'denied', or null when the visitor has not chosen (or the choice expired). */
    get: read,
    grant: function () { write('granted'); load(); },
    deny: function () { write('denied'); stop(); },
    isActive: function () { return loaded && !window['ga-disable-' + ID]; }
  };

  if (read() === 'granted') load();
})();
