/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 81adaa9e575c. Registers window.ShazammeWidget["<name>"].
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

  // widgets/showcase-filter/index.ts
  var index_exports = {};
  __export(index_exports, {
    STYLES: () => STYLES,
    default: () => showcaseFilter,
    distinct: () => distinct,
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
  function pick(v, allowed, fallback) {
    var _a;
    const s = text(v).toLowerCase();
    return (_a = allowed.find((a) => a.toLowerCase() === s)) != null ? _a : fallback;
  }

  // core/motion.ts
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

  // widgets/showcase-filter/index.ts
  var STYLES = ["tiles", "work"];
  var ALL = "__all__";
  var EDITOR_NOTE = "Showcase Filter: add at least one website (name, market and link) in the Content editor.";
  var teardowns = /* @__PURE__ */ new WeakMap();
  function readSettings(c) {
    return {
      style: pick(c.style, STYLES, "tiles"),
      showMarket: flag(c.showMarketFilter, true),
      showType: flag(c.showTypeFilter, true),
      allLabel: text(c.allLabel) || "All",
      marketGroupLabel: text(c.marketGroupLabel) || "Filter by market",
      typeGroupLabel: text(c.typeGroupLabel) || "Filter by type",
      statusText: text(c.statusText) || "Showing {shown} of {total} websites",
      emptyText: text(c.emptyText) || "No websites match. Choose another filter."
    };
  }
  function distinct(values) {
    const seen = /* @__PURE__ */ new Map();
    for (const v of values) {
      const k = v.trim().toLowerCase();
      if (k && !seen.has(k)) seen.set(k, v.trim());
    }
    return [...seen.values()];
  }
  var same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  function groupHtml(kind, label, values, allLabel) {
    const buttons = [`<button type="button" class="shm-sf-filter" data-kind="${kind}" data-value="${ALL}" aria-pressed="true">${esc(allLabel)}</button>`].concat(values.map((v) => `<button type="button" class="shm-sf-filter" data-kind="${kind}" data-value="${esc(v)}" aria-pressed="false">${esc(v)}</button>`)).join("");
    return `<div class="shm-sf-group" role="group" aria-label="${esc(label)}">${buttons}</div>`;
  }
  function showcaseFilter({ element, data }) {
    var _a, _b, _c;
    (_a = teardowns.get(element)) == null ? void 0 : _a();
    teardowns.delete(element);
    const root = element.querySelector(".shm-sf");
    const filters = root == null ? void 0 : root.querySelector(".shm-sf-filters");
    const status = root == null ? void 0 : root.querySelector(".shm-sf-status");
    if (!root || !filters || !status) return;
    const s = readSettings((_b = data == null ? void 0 : data.config) != null ? _b : {});
    root.dataset.style = s.style;
    (_c = root.querySelector(".shm-sf-empty")) == null ? void 0 : _c.remove();
    root.querySelectorAll(".shm-sf-item").forEach((li) => {
      var _a2;
      if (!text((_a2 = li.querySelector(".shm-sf-name")) == null ? void 0 : _a2.textContent)) return void li.remove();
      const meta = li.querySelector(".shm-sf-meta");
      const type = text(li.dataset.type);
      if (meta && !type) meta.textContent = text(li.dataset.market);
      if (meta && !text(meta.textContent)) meta.remove();
    });
    root.querySelectorAll(".shm-sf-item a").forEach((a) => {
      cleanHref(a, safeUrl);
      glueArrow(a);
    });
    root.querySelectorAll(".shm-sf-pic").forEach((img) => {
      var _a2, _b2;
      if (!safeUrl((_a2 = img.getAttribute("src")) != null ? _a2 : "")) (_b2 = img.closest(".shm-sf-picwrap")) == null ? void 0 : _b2.remove();
    });
    const items = [...root.querySelectorAll(".shm-sf-item")];
    if (!items.length) {
      filters.innerHTML = "";
      status.textContent = "";
      if (data == null ? void 0 : data.inEditor) root.insertAdjacentHTML("afterbegin", `<p class="shm-sf-empty">${EDITOR_NOTE}</p>`);
      return void root.classList.add("is-ready");
    }
    const markets = distinct(items.map((li) => {
      var _a2;
      return (_a2 = li.dataset.market) != null ? _a2 : "";
    }));
    const types = distinct(items.map((li) => {
      var _a2;
      return (_a2 = li.dataset.type) != null ? _a2 : "";
    }));
    filters.innerHTML = (s.showMarket && markets.length > 1 ? groupHtml("market", s.marketGroupLabel, markets, s.allLabel) : "") + (s.showType && types.length > 1 ? groupHtml("type", s.typeGroupLabel, types, s.allLabel) : "");
    const chosen = { market: ALL, type: ALL };
    const apply = (announce) => {
      let shown = 0;
      items.forEach((li) => {
        var _a2, _b2;
        const ok = (chosen.market === ALL || same((_a2 = li.dataset.market) != null ? _a2 : "", chosen.market)) && (chosen.type === ALL || same((_b2 = li.dataset.type) != null ? _b2 : "", chosen.type));
        li.hidden = !ok;
        if (ok) shown += 1;
      });
      if (announce) status.textContent = shown ? s.statusText.replace("{shown}", String(shown)).replace("{total}", String(items.length)) : s.emptyText;
      root.classList.toggle("is-filtered", chosen.market !== ALL || chosen.type !== ALL);
    };
    const click = (e) => {
      var _a2;
      const b = e.target instanceof Element ? e.target.closest(".shm-sf-filter") : null;
      if (!b) return;
      const kind = b.dataset.kind === "type" ? "type" : "market";
      chosen[kind] = (_a2 = b.dataset.value) != null ? _a2 : ALL;
      filters.querySelectorAll(`.shm-sf-filter[data-kind="${kind}"]`).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      apply(true);
    };
    filters.addEventListener("click", click);
    teardowns.set(element, () => filters.removeEventListener("click", click));
    apply(false);
    root.classList.add("is-ready");
  }
  return __toCommonJS(index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["showcase-filter"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
