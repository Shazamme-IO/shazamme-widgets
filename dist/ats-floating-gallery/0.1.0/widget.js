/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build ecf6b220cdf0. Registers window.ShazammeWidget["<name>"].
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

  // widgets/ats-floating-gallery/index.ts
  var index_exports = {};
  __export(index_exports, {
    FRAMES: () => FRAMES,
    default: () => atsFloatingGallery,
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
  function pick(v, allowed, fallback) {
    var _a;
    const s = text(v).toLowerCase();
    return (_a = allowed.find((a) => a.toLowerCase() === s)) != null ? _a : fallback;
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
  function cleanHref(a, isSafe) {
    var _a;
    const href = ((_a = a.getAttribute("href")) != null ? _a : "").trim();
    if (/^#[\w-]*$/.test(href) && href.length > 1) return;
    const safe = isSafe(href);
    if (!safe) {
      a.removeAttribute("href");
      a.classList.add("is-unlinked");
      return;
    }
    const win = a.ownerDocument.defaultView;
    let host = "";
    try {
      host = /^https?:\/\//i.test(safe) ? new URL(safe).host : "";
    } catch (e) {
      a.removeAttribute("href");
      a.classList.add("is-unlinked");
      return;
    }
    if (host && !!win && host !== win.location.host) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
  }

  // core/spatial.ts
  var MIN_WIDTH = 900;
  var TILT_X = 8;
  var TILT_Y = 11;
  var LIFT_MAX = 12;
  var LIFT_RATE = 0.035;
  function wireSpatial(scene, prefix, isPaused) {
    const win = scene == null ? void 0 : scene.ownerDocument.defaultView;
    if (!win || !scene) return () => void 0;
    const setTilt = (rx, ry) => {
      scene.style.setProperty(`--${prefix}-rx`, `${rx}deg`);
      scene.style.setProperty(`--${prefix}-ry`, `${ry}deg`);
    };
    let frame = 0;
    let visible = true;
    const cancel = () => {
      if (frame) win.cancelAnimationFrame(frame);
      frame = 0;
    };
    const resetTilt = () => [`--${prefix}-rx`, `--${prefix}-ry`].forEach((p) => scene.style.removeProperty(p));
    const reset = () => {
      cancel();
      resetTilt();
      scene.style.removeProperty(`--${prefix}-lift`);
    };
    const move = (e) => {
      if (!visible || isPaused() || e.pointerType === "touch" || win.innerWidth < MIN_WIDTH) return;
      const r = scene.getBoundingClientRect();
      if (!r.width || !r.height) return;
      setTilt(-(e.clientY - r.top - r.height / 2) / r.height * TILT_X, (e.clientX - r.left - r.width / 2) / r.width * TILT_Y);
    };
    const scroll = () => {
      if (frame || !visible || isPaused() || win.innerWidth < MIN_WIDTH) return;
      frame = win.requestAnimationFrame(() => {
        frame = 0;
        const r = scene.getBoundingClientRect();
        if (r.bottom > 0 && r.top < win.innerHeight) {
          const lift = Math.max(-LIFT_MAX, Math.min(LIFT_MAX, (win.innerHeight / 2 - r.top - r.height / 2) * LIFT_RATE));
          scene.style.setProperty(`--${prefix}-lift`, `${lift}px`);
        }
      });
    };
    scene.addEventListener("pointermove", move);
    scene.addEventListener("pointerleave", resetTilt);
    win.addEventListener("scroll", scroll, { passive: true });
    const io = "IntersectionObserver" in win ? new win.IntersectionObserver((entries) => entries.forEach((e) => {
      visible = e.isIntersecting;
      if (!visible) cancel();
    })) : null;
    io == null ? void 0 : io.observe(scene);
    return () => {
      scene.removeEventListener("pointermove", move);
      scene.removeEventListener("pointerleave", resetTilt);
      win.removeEventListener("scroll", scroll);
      io == null ? void 0 : io.disconnect();
      reset();
    };
  }

  // widgets/ats-floating-gallery/index.ts
  var FRAMES = ["rings", "spatial"];
  function readSettings(c) {
    return {
      frame: pick(c.frame, FRAMES, "rings"),
      columns: {
        d: clampInt(c.columnsDesktop, 5, 1, 8),
        t: clampInt(c.columnsTablet, 4, 1, 8),
        m: clampInt(c.columnsMobile, 3, 1, 6)
      },
      float: flag(c.float, true),
      showRings: flag(c.showRings, true),
      showPause: flag(c.showPause, true),
      pauseLabel: text(c.pauseLabel) || "Pause motion",
      resumeLabel: text(c.resumeLabel) || "Resume motion"
    };
  }
  var EDITOR_NOTE = "ATS Floating Gallery: add at least one tile (logo, name and link) in the Content editor.";
  var teardowns = /* @__PURE__ */ new WeakMap();
  function atsFloatingGallery({ element, data }) {
    var _a, _b, _c, _d;
    (_a = teardowns.get(element)) == null ? void 0 : _a();
    teardowns.delete(element);
    const root = element.querySelector(".shm-ats");
    if (!root) return;
    const s = readSettings((_b = data == null ? void 0 : data.config) != null ? _b : {});
    (_c = root.querySelector(".shm-ats-empty")) == null ? void 0 : _c.remove();
    root.querySelectorAll(".shm-ats-cell").forEach((cell) => {
      var _a2;
      if (!text((_a2 = cell.querySelector(".shm-ats-name")) == null ? void 0 : _a2.textContent)) cell.remove();
    });
    root.querySelectorAll("a.shm-ats-tile").forEach((a) => cleanHref(a, safeUrl));
    root.querySelectorAll(".shm-ats-logo").forEach((img) => {
      var _a2;
      if (!safeUrl((_a2 = img.getAttribute("src")) != null ? _a2 : "")) img.remove();
    });
    root.style.setProperty("--shm-ats-cols-d", String(s.columns.d));
    root.style.setProperty("--shm-ats-cols-t", String(s.columns.t));
    root.style.setProperty("--shm-ats-cols-m", String(s.columns.m));
    root.dataset.frame = s.frame;
    root.classList.toggle("no-float", !s.float);
    root.classList.toggle("no-rings", !s.showRings);
    if (!root.querySelector(".shm-ats-cell") && (data == null ? void 0 : data.inEditor)) {
      (_d = root.querySelector(".shm-ats-grid")) == null ? void 0 : _d.insertAdjacentHTML("beforebegin", `<p class="shm-ats-empty">${EDITOR_NOTE}</p>`);
    }
    const button = root.querySelector(".shm-ats-pause");
    const spatial = s.frame === "spatial";
    if (button) button.hidden = !s.showPause || !s.float && !spatial;
    const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
    const stopTilt = spatial ? wireSpatial(root, "shm-ats", motion.isPaused) : () => void 0;
    teardowns.set(element, () => {
      motion.teardown();
      stopTilt();
    });
    root.classList.add("is-ready");
  }
  return __toCommonJS(index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["ats-floating-gallery"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
