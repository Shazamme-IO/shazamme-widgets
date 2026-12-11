// LAST UPDATED: 2026-12-11 AEDT (v0.1.77)
// Change: v0.1.77 carries the shared salary fix (a row with no currency reads as AUD) and the shared collection-read fix. Before: salary chip shows the amount before suffix wording ("$150,000 – $170,000 + super", was "+ super"); other wording shows as written.
// ===========================================================================
// PASTE THIS ENTIRE FILE into the Duda widget's JavaScript tab.
//
// Raw JS only. Do NOT add <script> tags. Duda wraps this tab in
// function(element, data, api){ ... }; a literal <script> is a syntax error
// that kills the whole widget.
//
// Job Hero Chips, served from GIT via jsDelivr at a pinned tag. The HTML,
// CSS, Desktop CSS and Mobile CSS tabs keep their pieces: the Design Editor
// writes to those selectors.
//
// The tag is immutable: shipping a change = build, commit, tag, bump TAG here.
// ===========================================================================
(function () {
  var NAME = "job-hero-chips";
  var TAG = "v0.1.77";
  var BUNDLE = "https://cdn.jsdelivr.net/gh/Shazamme-IO/shazamme-widgets@" + TAG + "/dist/" + NAME + "/0.1.0/widget.min.js";
  var SDK = "https://sdk.shazamme.io/js/shazamme-1.0.3.min.js";
  window.__shazSDKPromise = window.__shazSDKPromise || new Promise(function (res, rej) {
    if (window.shazamme) return res();
    var s = document.createElement("script"); s.src = SDK; s.onload = res;
    s.onerror = function () { window.__shazSDKPromise = null; rej(new Error("Could not load " + SDK)); };
    document.head.appendChild(s);
  });
  function bundle() {
    window.__shazBundles = window.__shazBundles || {};
    return window.__shazBundles[NAME] = window.__shazBundles[NAME] || new Promise(function (res, rej) {
      if (window.ShazammeWidget && window.ShazammeWidget[NAME]) return res();
      var s = document.createElement("script"); s.src = BUNDLE; s.onload = res;
      s.onerror = function () { delete window.__shazBundles[NAME]; rej(new Error("Could not load " + BUNDLE)); };
      document.head.appendChild(s);
    });
  }
  Promise.all([window.__shazSDKPromise, bundle()]).then(function () {
    window.ShazammeWidget[NAME]({ element: element, data: data, $: window.jQuery || window.$, shazamme: window.shazamme });
  }).catch(function (e) { console.error("[" + NAME + "]", e); });
})();
