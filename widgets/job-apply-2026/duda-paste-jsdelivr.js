// LAST UPDATED: 2026-12-09 13:30 AEDT (v0.1.73, PENDING TAG)
// Change: new widget. Job Apply 2026: the CV fills the form (shazamme-widgets-api), saved progress and incomplete applications on v2 sites.
// PENDING TAG v0.1.73: the tag does not exist yet. Rick tags the merge commit of this PR v0.1.73
// (latest existing tag v0.1.72). Do not paste this stub until
// https://cdn.jsdelivr.net/gh/Shazamme-IO/shazamme-widgets@v0.1.73/dist/job-apply-2026/0.1.0/widget.min.js returns 200.
// ===========================================================================
// PASTE THIS ENTIRE FILE into the Duda widget's JavaScript tab.
//
// Raw JS only. Do NOT add <script> tags. Duda wraps this tab in
// function(element, data, api){ ... }; a literal <script> is a syntax error
// that kills the whole widget.
//
// Job Apply 2026, served from GIT via jsDelivr at a pinned tag. The HTML,
// CSS, Desktop CSS and Mobile CSS tabs keep their pieces: the Design Editor
// writes to those selectors.
//
// The tag is immutable: shipping a change = build, commit, tag, bump TAG here.
// ===========================================================================
(function () {
  var NAME = "job-apply-2026";
  var TAG = "v0.1.73";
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
