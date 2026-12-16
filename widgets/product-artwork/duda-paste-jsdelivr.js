// LAST UPDATED: 2026-12-17 09:21 AEDT (v0.1.78)
// Change: New widget (review fixes: load-failure fallback finds the real root). Product Artwork, the Studio product artworks (CRM mock, 3D chart, ATS orbit, MCP workspace and more) and signature cards, drawn from the Studio markup with every word editable. TypeScript build, no SDK.
// ===========================================================================
// PASTE THIS ENTIRE FILE into the Duda widget's JavaScript tab, replacing the
// existing widget JS.
//
// Raw JS only — do NOT add <script> tags. Duda wraps this tab in
// function(element, data, api){ ... }; a literal <script> is a syntax error
// that kills the whole widget.
//
// Product Artwork, served from GIT via jsDelivr at a pinned tag — no CloudFront deploy
// needed. The HTML, CSS, Desktop CSS and Mobile CSS tabs keep their pieces: 
// the CSS lays out the card and the card copy is in the HTML tab, so the widget
// shows before this script runs, and the Design Editor writes to those selectors.
//
// The widget needs no Shazamme SDK (settings.json "sdk": false), so this stub does not load or
// wait for it: an SDK outage cannot leave the widget unrendered.
//
// The tag is immutable: shipping a change = build, commit, tag, bump TAG here.
// ===========================================================================
(function () {
  var NAME = "product-artwork";
  var TAG = "v0.1.78";
  var BUNDLE = "https://cdn.jsdelivr.net/gh/Shazamme-IO/shazamme-widgets@" + TAG + "/dist/" + NAME + "/0.1.0/widget.min.js";
  // One script tag per page, however many Product Artwork widgets share it.
  var loads = window.__shmBundleLoads = window.__shmBundleLoads || {};
  function bundle() {
    if (window.ShazammeWidget && window.ShazammeWidget[NAME]) return Promise.resolve();
    if (!loads[BUNDLE]) loads[BUNDLE] = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = BUNDLE; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
    return loads[BUNDLE];
  }
  function fail(msg) {
    var r = element.querySelector(".shm-pa"); if (r) r.classList.add("is-ready");
    console.error("[" + NAME + "] " + msg);
  }
  bundle().then(function () {
    var run = window.ShazammeWidget && window.ShazammeWidget[NAME];
    if (typeof run !== "function") return fail("bundle loaded but did not register: " + BUNDLE);
    run({ element: element, data: data, $: window.jQuery || window.$, shazamme: undefined });
  }, function () { delete loads[BUNDLE]; fail("could not load " + BUNDLE); });
})();
