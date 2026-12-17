/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 7a3069867483. Registers window.ShazammeWidget["<name>"].
 */
"use strict";
var __shazWidgetExport = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // widgets/truepink-chrome-art/index.ts
  var index_exports = {};
  __export(index_exports, {
    DEFAULT_ALT: () => DEFAULT_ALT,
    DEFAULT_IMAGE: () => DEFAULT_IMAGE,
    cssUrl: () => cssUrl,
    default: () => truepinkChromeArt,
    readSettings: () => readSettings
  });

  // core/site-jobs.ts
  function text(v) {
    if (typeof v === "string") return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
    return "";
  }
  function safeUrl(v) {
    const s = typeof v === "string" ? v.trim() : "";
    if (!s || /[\\\u0000-\u001f\u007f]/.test(s)) return "";
    if (/^https?:\/\//i.test(s)) return s;
    if (/^\/(?![/\\])/.test(s)) return s;
    return "";
  }
  function clampInt(v, fallback, min, max) {
    const n = typeof v === "number" ? v : parseInt(String(v != null ? v : "").trim(), 10);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback;
  }
  function flag(v, fallback) {
    if (typeof v === "boolean") return v;
    if (typeof v === "string") {
      const s = v.trim().toLowerCase();
      if (s === "true" || s === "1" || s === "yes" || s === "on") return true;
      if (s === "false" || s === "0" || s === "no" || s === "off") return false;
    }
    return fallback;
  }

  // core/motion.ts
  var OFFSCREEN_MARGIN = "80px";
  function wireMotion(o) {
    var _a;
    const { root, button } = o;
    const win = root.ownerDocument.defaultView;
    const reduce = (_a = win == null ? void 0 : win.matchMedia) == null ? void 0 : _a.call(win, "(prefers-reduced-motion: reduce)");
    let paused = !!(reduce == null ? void 0 : reduce.matches);
    const stops = [];
    const sync = () => {
      var _a2;
      root.classList.toggle("is-paused", paused);
      root.classList.toggle("is-resumed", !paused && !!(reduce == null ? void 0 : reduce.matches));
      if (button) {
        button.setAttribute("aria-pressed", String(paused));
        button.textContent = paused ? o.resumeLabel : o.pauseLabel;
      }
      (_a2 = o.onChange) == null ? void 0 : _a2.call(o, paused);
    };
    if (button) {
      const click = () => {
        paused = !paused;
        sync();
      };
      button.addEventListener("click", click);
      stops.push(() => button.removeEventListener("click", click));
    }
    if (reduce) {
      const change = () => {
        paused = reduce.matches;
        sync();
      };
      if (reduce.addEventListener) reduce.addEventListener("change", change);
      else reduce.addListener(change);
      stops.push(() => reduce.removeEventListener ? reduce.removeEventListener("change", change) : reduce.removeListener(change));
    }
    if (win && "IntersectionObserver" in win) {
      const io = new win.IntersectionObserver(
        (entries) => entries.forEach((e) => root.classList.toggle("is-offscreen", !e.isIntersecting)),
        { rootMargin: OFFSCREEN_MARGIN }
      );
      io.observe(root);
      stops.push(() => io.disconnect());
    }
    sync();
    return {
      isPaused: () => paused,
      teardown: () => stops.splice(0).forEach((stop) => stop())
    };
  }
  function mediaUrl(v) {
    var _a, _b, _c;
    if (v && typeof v === "object") {
      const o = v;
      return mediaUrl((_c = (_b = (_a = o.url) != null ? _a : o.src) != null ? _b : o.href) != null ? _c : "");
    }
    return typeof v === "string" ? v.trim() : "";
  }

  // widgets/truepink-chrome-art/index.ts
  var DEFAULT_IMAGE = "https://irp.cdn-website.com/aa27d590/dms3rep/multi/ribbon-floating.webp";
  var DEFAULT_ALT = "Fluid chrome sculpture with silver, blue and pink reflections";
  function readSettings(c) {
    return {
      image: safeUrl(mediaUrl(c.image)) || DEFAULT_IMAGE,
      alt: text(c.alt) || DEFAULT_ALT,
      imageWidth: clampInt(c.imageWidth, 711, 1, 6e3),
      imageHeight: clampInt(c.imageHeight, 275, 1, 6e3),
      maxWidth: clampInt(c.maxWidth, 880, 120, 2400),
      drift: flag(c.drift, true),
      sweep: flag(c.sweep, true),
      showPause: flag(c.showPause, true),
      pauseLabel: text(c.pauseLabel) || "Pause artwork motion",
      resumeLabel: text(c.resumeLabel) || "Enable artwork motion"
    };
  }
  var teardowns = /* @__PURE__ */ new WeakMap();
  var cssUrl = (u) => `url("${u.replace(/["\\\n\r]/g, (ch) => encodeURIComponent(ch))}")`;
  function truepinkChromeArt({ element, data }) {
    var _a, _b, _c, _d;
    (_a = teardowns.get(element)) == null ? void 0 : _a();
    teardowns.delete(element);
    const root = element.querySelector(".shm-tpca");
    if (!root) return;
    const s = readSettings((_b = data == null ? void 0 : data.config) != null ? _b : {});
    const img = root.querySelector(".shm-tpca-img");
    if (img) {
      if (img.getAttribute("src") !== s.image) img.setAttribute("src", s.image);
      img.alt = s.alt;
      img.width = s.imageWidth;
      img.height = s.imageHeight;
    }
    (_c = root.querySelector(".shm-tpca-frame")) == null ? void 0 : _c.style.setProperty("max-width", `${s.maxWidth}px`);
    (_d = root.querySelector(".shm-tpca-shine")) == null ? void 0 : _d.style.setProperty("--shm-tpca-mask", cssUrl(s.image));
    root.classList.toggle("no-drift", !s.drift);
    root.classList.toggle("no-sweep", !s.sweep);
    const button = root.querySelector(".shm-tpca-pause");
    const hasMotion = s.drift || s.sweep;
    if (button) button.hidden = !s.showPause || !hasMotion;
    const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
    teardowns.set(element, motion.teardown);
    root.classList.add("is-ready");
  }
  return __toCommonJS(index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["truepink-chrome-art"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
