/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 960a716a5e8e. Registers window.ShazammeWidget["<name>"].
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

  // widgets/mcp-demo-panel/index.ts
  var index_exports = {};
  __export(index_exports, {
    DEFAULT_STEPS: () => DEFAULT_STEPS,
    default: () => mcpDemoPanel,
    readSettings: () => readSettings,
    stepLine: () => stepLine
  });

  // core/site-jobs.ts
  function text(v) {
    if (typeof v === "string") return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
    return "";
  }
  function clampInt(v, fallback, min, max) {
    const n = typeof v === "number" ? v : parseInt(String(v != null ? v : "").trim(), 10);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback;
  }

  // widgets/mcp-demo-panel/index.ts
  var DEFAULT_STEPS = [
    "Identify the engineering sector.",
    "Prepare page layout.",
    "Add a filtered job-feed placeholder.",
    "Concept ready for review."
  ];
  function readSettings(c) {
    const lines = text(c.steps).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return {
      label: text(c.label) || "Shazamme / AI workspace",
      prompt: text(c.prompt) || "Create an engineering jobs landing page with our live vacancies.",
      readyText: text(c.readyText) || "Ready to explore a simulated workflow.",
      buttonLabel: text(c.buttonLabel) || "Run concept demonstration \u2197",
      disclaimer: text(c.disclaimer) || "Illustrative workflow. No live AI, ATS or website access.",
      steps: lines.length ? lines : DEFAULT_STEPS,
      stepDelay: clampInt(c.stepDelay, 500, 0, 3e3)
    };
  }
  var TEXT_SLOTS = [
    [".shm-mcp-label", "label"],
    [".shm-mcp-prompt", "prompt"],
    [".shm-mcp-status", "readyText"],
    [".shm-mcp-run", "buttonLabel"],
    [".shm-mcp-disclaimer", "disclaimer"]
  ];
  var stepLine = (s, i) => `${String(i + 1).padStart(2, "0")} / ${s}`;
  var teardowns = /* @__PURE__ */ new WeakMap();
  function prefersReduced(win) {
    var _a;
    return !!((_a = win == null ? void 0 : win.matchMedia) == null ? void 0 : _a.call(win, "(prefers-reduced-motion: reduce)").matches);
  }
  function mcpDemoPanel({ element, data }) {
    var _a, _b;
    (_a = teardowns.get(element)) == null ? void 0 : _a();
    teardowns.delete(element);
    const root = element.querySelector(".shm-mcp");
    if (!root) return;
    const s = readSettings((_b = data == null ? void 0 : data.config) != null ? _b : {});
    TEXT_SLOTS.forEach(([sel, key]) => {
      const el = root.querySelector(sel);
      if (el) el.textContent = s[key];
    });
    const status = root.querySelector(".shm-mcp-status");
    const button = root.querySelector(".shm-mcp-run");
    const win = root.ownerDocument.defaultView;
    let timers = [];
    const clear = () => {
      timers.forEach((t) => win == null ? void 0 : win.clearTimeout(t));
      timers = [];
    };
    const run = () => {
      if (!status || !win) return;
      clear();
      const delay = prefersReduced(win) ? 0 : s.stepDelay;
      if (!delay) {
        status.textContent = s.steps.map(stepLine).join("\n");
        return;
      }
      status.textContent = "";
      s.steps.forEach((step, i) => {
        timers.push(win.setTimeout(() => {
          status.textContent = (status.textContent ? `${status.textContent}
` : "") + stepLine(step, i);
        }, i * delay));
      });
    };
    button == null ? void 0 : button.addEventListener("click", run);
    teardowns.set(element, () => {
      clear();
      button == null ? void 0 : button.removeEventListener("click", run);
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
    window.ShazammeWidget["mcp-demo-panel"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
