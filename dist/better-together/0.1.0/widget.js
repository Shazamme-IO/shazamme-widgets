/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 16fe7ccfdb7a. Registers window.ShazammeWidget["<name>"].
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

  // widgets/better-together/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => betterTogether,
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
  var ARROW_TAIL = /[ \t]+([↗→↘›»])\s*$/;
  function glueArrow(el) {
    const walker = el.ownerDocument.createTreeWalker(el, 4);
    let last = null;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.data.trim()) last = n;
    if (last && ARROW_TAIL.test(last.data)) last.data = last.data.replace(ARROW_TAIL, "\xA0$1");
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

  // widgets/better-together/index.ts
  function readSettings(c) {
    return {
      openFirst: flag(c.openFirst, true),
      hoverTilt: flag(c.hoverTilt, true),
      showPause: flag(c.showPause, true),
      pauseLabel: text(c.pauseLabel) || "Pause motion",
      resumeLabel: text(c.resumeLabel) || "Resume motion"
    };
  }
  var EDITOR_NOTE = "Better Together: add at least one pair (title and text) in the Content editor.";
  var TILT_MIN_WIDTH = 761;
  var TILT_X_DEG = 6;
  var TILT_Y_DEG = 8;
  var teardowns = /* @__PURE__ */ new WeakMap();
  function show(items, visuals, index, animate) {
    items.forEach((d, i) => {
      d.open = i === index;
    });
    visuals.forEach((v, i) => {
      const on = i === index;
      v.classList.toggle("is-active", on);
      v.classList.toggle("is-entering", on && animate);
      v.hidden = !on;
    });
  }
  function wireTilt(root, canTilt) {
    const win = root.ownerDocument.defaultView;
    const move = (e) => {
      const art = e.target instanceof Element ? e.target.closest(".shm-tg-art") : null;
      if (!art || !canTilt() || e.pointerType === "touch" || win && win.innerWidth < TILT_MIN_WIDTH) return;
      const r = art.getBoundingClientRect();
      if (!r.width || !r.height) return;
      art.style.setProperty("--shm-tg-ry", `${(e.clientX - r.left - r.width / 2) / r.width * TILT_Y_DEG}deg`);
      art.style.setProperty("--shm-tg-rx", `${-(e.clientY - r.top - r.height / 2) / r.height * TILT_X_DEG}deg`);
    };
    const reset = () => root.querySelectorAll(".shm-tg-art").forEach((a) => {
      a.style.removeProperty("--shm-tg-rx");
      a.style.removeProperty("--shm-tg-ry");
    });
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", reset);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", reset);
      reset();
    };
  }
  function betterTogether({ element, data }) {
    var _a, _b, _c;
    (_a = teardowns.get(element)) == null ? void 0 : _a();
    teardowns.delete(element);
    const root = element.querySelector(".shm-tg");
    if (!root) return;
    const s = readSettings((_b = data == null ? void 0 : data.config) != null ? _b : {});
    (_c = root.querySelector(".shm-tg-empty")) == null ? void 0 : _c.remove();
    const allItems = [...root.querySelectorAll(".shm-tg-item")];
    const allVisuals = [...root.querySelectorAll(".shm-tg-visual")];
    allItems.forEach((d, i) => {
      var _a2, _b2;
      if (text((_a2 = d.querySelector(".shm-tg-summary")) == null ? void 0 : _a2.textContent)) return;
      d.remove();
      (_b2 = allVisuals[i]) == null ? void 0 : _b2.remove();
    });
    const items = [...root.querySelectorAll(".shm-tg-item")];
    const visuals = [...root.querySelectorAll(".shm-tg-visual")];
    if (!items.length) {
      root.classList.add("is-empty", "is-ready");
      if (data == null ? void 0 : data.inEditor) root.insertAdjacentHTML("afterbegin", `<p class="shm-tg-empty">${EDITOR_NOTE}</p>`);
      return;
    }
    root.querySelectorAll("a.shm-tg-link").forEach((a) => {
      cleanHref(a, safeUrl);
      glueArrow(a);
    });
    root.querySelectorAll(".shm-tg-body").forEach((p) => {
      p.hidden = !text(p.textContent);
    });
    root.querySelectorAll(".shm-tg-img").forEach((img) => {
      var _a2, _b2;
      if (!safeUrl((_a2 = img.getAttribute("src")) != null ? _a2 : "")) (_b2 = img.closest(".shm-tg-art")) == null ? void 0 : _b2.remove();
      else img.addEventListener("error", () => {
        var _a3;
        return (_a3 = img.closest(".shm-tg-art")) == null ? void 0 : _a3.setAttribute("hidden", "");
      }, { once: true });
      if (!text(img.getAttribute("alt"))) img.setAttribute("aria-hidden", "true");
    });
    const stops = [];
    const button = root.querySelector(".shm-tg-pause");
    if (button) button.hidden = !s.showPause;
    const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
    stops.push(motion.teardown);
    const openIndex = items.findIndex((d) => d.open);
    show(items, visuals, openIndex >= 0 ? openIndex : s.openFirst ? 0 : -1, false);
    items.forEach((d, i) => {
      const summary = d.querySelector("summary");
      if (!summary) return;
      const click = (e) => {
        e.preventDefault();
        show(items, visuals, i, !motion.isPaused());
      };
      summary.addEventListener("click", click);
      stops.push(() => summary.removeEventListener("click", click));
    });
    if (s.hoverTilt) stops.push(wireTilt(root, () => !motion.isPaused()));
    teardowns.set(element, () => stops.splice(0).forEach((stop) => stop()));
    root.classList.add("is-ready");
  }
  return __toCommonJS(index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["better-together"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
