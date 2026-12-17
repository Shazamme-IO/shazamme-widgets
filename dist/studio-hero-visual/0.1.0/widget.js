/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 888f3a8557d1. Registers window.ShazammeWidget["<name>"].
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

  // widgets/studio-hero-visual/index.ts
  var index_exports = {};
  __export(index_exports, {
    ACCENTS: () => ACCENTS,
    BLOCK_TYPES: () => BLOCK_TYPES,
    DENSITIES: () => DENSITIES,
    FRAMES: () => FRAMES,
    THEMES: () => THEMES,
    costPer: () => costPer,
    default: () => studioHeroVisual,
    parseBars: () => parseBars,
    parseOptions: () => parseOptions,
    readSettings: () => readSettings
  });

  // core/site-jobs.ts
  function text(v) {
    if (typeof v === "string") return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
    return "";
  }
  function esc(v) {
    return String(v != null ? v : "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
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

  // widgets/studio-hero-visual/index.ts
  var FRAMES = ["float", "spatial"];
  var THEMES = ["dark", "light"];
  var ACCENTS = ["pink", "blue", "green", "purple"];
  var DENSITIES = ["regular", "compact"];
  var BLOCK_TYPES = ["step", "grid", "user", "assistant", "note", "sample", "result", "select", "calc", "bars", "run"];
  function readSettings(c) {
    const frame = pick(c.frame, FRAMES, "float");
    return {
      frame,
      theme: pick(c.theme, THEMES, "dark"),
      accent: pick(c.accent, ACCENTS, "blue"),
      density: pick(c.density, DENSITIES, "regular"),
      stepLines: flag(c.stepLines, true),
      showPause: flag(c.showPause, true),
      pauseLabel: text(c.pauseLabel) || (frame === "spatial" ? "Pause spatial motion" : "Pause motion"),
      resumeLabel: text(c.resumeLabel) || (frame === "spatial" ? "Enable spatial motion" : "Resume motion")
    };
  }
  var EDITOR_NOTE = "Studio Hero Visual: add a title or at least one block in the Content editor. VARIANTS.md has the text for every Studio page.";
  var MAX_BARS = 24;
  var teardowns = /* @__PURE__ */ new WeakMap();
  var originals = /* @__PURE__ */ new WeakMap();
  var uid = 0;
  var part = (b, cls) => {
    var _a;
    return text((_a = b.querySelector(cls)) == null ? void 0 : _a.textContent);
  };
  var pipe = (s) => s.split("|").map((x) => x.trim());
  function parseOptions(extra) {
    return extra.split(/\r?\n/).map((l) => pipe(l)).filter(([label]) => !!label).map(([label, result = ""]) => ({ label, result }));
  }
  function parseBars(extra) {
    return extra.split(/[,\s]+/).map((n) => Number(n)).filter((n) => Number.isFinite(n)).slice(0, MAX_BARS).map((n) => Math.max(0, Math.min(100, n)));
  }
  function costPer(spend, outcomes) {
    return outcomes > 0 && spend >= 0 ? new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(spend / outcomes) : "\u2014";
  }
  function resultFor(shell) {
    return shell.querySelector('.shm-hv-block[data-type="result"] .shm-hv-text, .shm-hv-block[data-type="run"] .shm-hv-result');
  }
  function buildSelect(block, shell, stops) {
    const options = parseOptions(part(block, ".shm-hv-extra"));
    if (!options.length) return void block.remove();
    const id = `shm-hv-sel-${++uid}`;
    block.innerHTML = `<label class="shm-hv-label" for="${id}">${esc(part(block, ".shm-hv-label"))}</label><select class="shm-hv-select" id="${id}">${options.map((o, i) => `<option value="${i}">${esc(o.label)}</option>`).join("")}</select>`;
    const select = block.querySelector("select");
    let live = resultFor(shell);
    if (!live) {
      block.insertAdjacentHTML("beforeend", '<p class="shm-hv-result"></p>');
      live = block.querySelector(".shm-hv-result");
    }
    live == null ? void 0 : live.setAttribute("aria-live", "polite");
    const change = () => {
      const out = live;
      const chosen = options[Number(select.value)];
      if (out && (chosen == null ? void 0 : chosen.result)) out.textContent = chosen.result;
    };
    select.addEventListener("change", change);
    stops.push(() => select.removeEventListener("change", change));
  }
  function buildCalc(block, stops) {
    const [spendLabel = "Campaign spend", outcomeLabel = "Outcomes"] = pipe(part(block, ".shm-hv-label"));
    const [spend = "2500", outcomes = "25"] = pipe(part(block, ".shm-hv-extra"));
    const caption = part(block, ".shm-hv-text");
    const num = (v) => Number.isFinite(Number(v)) ? String(Number(v)) : "0";
    block.innerHTML = `<div class="shm-hv-formgrid"><label>${esc(spendLabel)}<input min="0" name="spend" type="number" value="${esc(num(spend))}"></label><label>${esc(outcomeLabel)}<input min="0" name="outcome" type="number" value="${esc(num(outcomes))}"></label></div><div class="shm-hv-metric"><output aria-live="polite">${esc(costPer(Number(spend), Number(outcomes)))}</output></div>` + (caption ? `<p class="shm-hv-caption">${esc(caption)}</p>` : "");
    const [a, b] = [...block.querySelectorAll("input")];
    const out = block.querySelector("output");
    const input = () => {
      out.textContent = costPer(Number(a.value), Number(b.value));
    };
    [a, b].forEach((i) => i.addEventListener("input", input));
    stops.push(() => [a, b].forEach((i) => i.removeEventListener("input", input)));
  }
  function buildBars(block) {
    const bars = parseBars(part(block, ".shm-hv-extra"));
    if (!bars.length) return void block.remove();
    block.setAttribute("aria-hidden", "true");
    block.style.setProperty("--shm-hv-bars", String(bars.length));
    block.innerHTML = bars.map((h) => `<i style="height:${h}%"></i>`).join("");
  }
  function buildRun(block, stops) {
    const label = part(block, ".shm-hv-label") || "Run illustrative workflow";
    const before = part(block, ".shm-hv-text");
    const after = part(block, ".shm-hv-extra");
    block.innerHTML = `<button type="button" class="shm-hv-run">${esc(label)}</button><p class="shm-hv-result" aria-live="polite">${esc(before)}</p>`;
    const button = block.querySelector("button");
    const click = () => {
      if (after) block.querySelector(".shm-hv-result").textContent = after;
    };
    button.addEventListener("click", click);
    stops.push(() => button.removeEventListener("click", click));
  }
  function shapeBlocks(shell, s) {
    const blocks = [...shell.querySelectorAll(":scope > .shm-hv-block")];
    let grid = null;
    blocks.forEach((b, i) => {
      var _a;
      const type = b.dataset.type;
      const prev = (_a = blocks[i - 1]) == null ? void 0 : _a.dataset.type;
      if (type === "step" && prev === "step" && s.stepLines) b.insertAdjacentHTML("beforebegin", '<div class="shm-hv-vline" aria-hidden="true"></div>');
      if (type === "grid") {
        if (prev !== "grid" || !grid) {
          grid = shell.ownerDocument.createElement("div");
          grid.className = "shm-hv-grid";
          b.before(grid);
        }
        grid.append(b);
      } else grid = null;
    });
  }
  function studioHeroVisual({ element, data }) {
    var _a, _b, _c;
    (_a = teardowns.get(element)) == null ? void 0 : _a();
    teardowns.delete(element);
    const root = element.querySelector(".shm-hv");
    const shell = root == null ? void 0 : root.querySelector(".shm-hv-shell");
    if (!root || !shell) return;
    const s = readSettings((_b = data == null ? void 0 : data.config) != null ? _b : {});
    const original = originals.get(shell);
    if (original === void 0) originals.set(shell, shell.innerHTML);
    else shell.innerHTML = original;
    root.dataset.frame = s.frame;
    root.dataset.theme = s.theme;
    root.dataset.accent = s.accent;
    root.dataset.density = s.density;
    (_c = shell.querySelector(".shm-hv-empty")) == null ? void 0 : _c.remove();
    const stops = [];
    shell.querySelectorAll(".shm-hv-block").forEach((b) => {
      var _a2;
      const type = BLOCK_TYPES.includes((_a2 = b.dataset.type) != null ? _a2 : "") ? b.dataset.type : "note";
      b.dataset.type = type;
      const hasText = !!(part(b, ".shm-hv-label") || part(b, ".shm-hv-text") || part(b, ".shm-hv-extra"));
      if (!hasText) return void b.remove();
      if (type === "select") buildSelect(b, shell, stops);
      else if (type === "calc") buildCalc(b, stops);
      else if (type === "bars") buildBars(b);
      else if (type === "run") buildRun(b, stops);
    });
    shapeBlocks(shell, s);
    const empty = !shell.querySelector(".shm-hv-block") && !shell.querySelector(".shm-hv-title");
    if (empty && (data == null ? void 0 : data.inEditor)) shell.insertAdjacentHTML("beforeend", `<p class="shm-hv-empty">${EDITOR_NOTE}</p>`);
    root.classList.toggle("is-empty", empty);
    const button = root.querySelector(".shm-hv-pause");
    if (button) button.hidden = !s.showPause;
    const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
    stops.push(motion.teardown);
    if (s.frame === "spatial") stops.push(wireSpatial(root.querySelector(".shm-hv-scene"), "shm-hv", motion.isPaused));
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
    window.ShazammeWidget["studio-hero-visual"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
