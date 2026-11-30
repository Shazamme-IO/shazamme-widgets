/* shazamme-widgets — shazamme-widgets v0.1.1
 * Build 7b3e03ab0a45. Registers window.ShazammeWidget["<name>"].
 */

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

  // dist/.gen/site-config.index.js
  var site_config_index_exports = {};
  __export(site_config_index_exports, {
    default: () => legacyController
  });

  // core/script-loader.ts
  var CANONICAL_SDK_URL = "https://sdk.shazamme.io/js/shazamme-1.0.3.min.js";
  var SDK_URL_RE = /shazamme(-1\.0\.\d+(-test)?)?\.min\.js/;
  function injectScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      (document.head || document.documentElement).appendChild(s);
    });
  }
  function loadSdk() {
    if (window.__shazSDKPromise) return window.__shazSDKPromise;
    const p = window.shazamme ? Promise.resolve() : injectScript(CANONICAL_SDK_URL);
    window.__shazSDKPromise = p;
    return p;
  }
  function loadOther(src) {
    const cache = window.__shazScriptCache = window.__shazScriptCache || {};
    const existing = cache[src];
    if (existing) return existing;
    const p = injectScript(src).catch((err) => {
      delete cache[src];
      throw err;
    });
    cache[src] = p;
    return p;
  }
  function installScriptLoader() {
    if (typeof window === "undefined" || window.__shazLoadScript) return;
    window.__shazLoadScript = (src) => SDK_URL_RE.test(src) ? loadSdk() : loadOther(src);
  }
  function ensureScriptLoader() {
    installScriptLoader();
  }

  // widgets/site-config/qa-limits.ts
  var QA_PROBE_VERSION = "site-config-qa-1";
  var MAX_FAULTS_PER_WIDTH = 200;
  var MAX_FIELD_CHARS = 500;
  var MAX_DONE_ERRORS = 100;
  function clip(value, max = MAX_FIELD_CHARS) {
    const text = typeof value === "string" ? value : String(value != null ? value : "");
    return text.length > max ? text.slice(0, max) : text;
  }
  function fault(rule, element, detail, node) {
    const f = { rule, element: clip(element), detail: clip(detail) };
    if (node) f.node = node;
    return f;
  }
  function stripNodes(faults) {
    return faults.map((f) => fault(f.rule, f.element, f.detail));
  }
  function dedupeFaults(faults) {
    var _a;
    const seen = /* @__PURE__ */ new Map();
    const out = [];
    for (const f of faults) {
      if (!f.node) {
        out.push(f);
        continue;
      }
      const perRule = (_a = seen.get(f.rule)) != null ? _a : /* @__PURE__ */ new Map();
      seen.set(f.rule, perRule);
      const at = perRule.get(f.node);
      if (at === void 0) {
        perRule.set(f.node, out.length);
        out.push(f);
      } else if (!out[at].detail.includes(f.detail)) {
        const joined = `${out[at].detail}; ${f.detail}`;
        const detail = joined.length > MAX_FIELD_CHARS ? `${joined.slice(0, MAX_FIELD_CHARS - 1)}\u2026` : joined;
        out[at] = { ...out[at], detail };
      }
    }
    return out;
  }
  function limitFaults(faults) {
    const clipped = faults.map((f) => fault(f.rule, f.element, f.detail));
    if (clipped.length <= MAX_FAULTS_PER_WIDTH) return clipped;
    const dropped = clipped.length - MAX_FAULTS_PER_WIDTH;
    return [
      ...clipped.slice(0, MAX_FAULTS_PER_WIDTH),
      fault("RQA-TRUNCATED", "", `${dropped} more faults not listed`)
    ];
  }
  function pageMessage(payload, page, widths) {
    return {
      type: "shz-qa-page",
      v: 1,
      run: payload.run,
      token: payload.token,
      probe: QA_PROBE_VERSION,
      page,
      widths: widths.map((w) => ({
        width: w.width,
        faults: limitFaults(w.faults),
        exempt: w.exempt,
        listed: w.listed,
        buttons: w.buttons
      }))
    };
  }
  function doneMessage(payload, errors) {
    return {
      type: "shz-qa-done",
      v: 1,
      run: payload.run,
      token: payload.token,
      probe: QA_PROBE_VERSION,
      errors: errors.slice(0, MAX_DONE_ERRORS).map((e) => clip(e))
    };
  }

  // widgets/site-config/qa-payload.ts
  var QA_HASH_PREFIX = "#shz-qa=";
  var QA_ALLOWED_ORIGINS = [
    "https://mcp.shazamme.com",
    "https://mcp-dev.shazamme.com"
  ];
  var MAX_HASH_CHARS = 32768;
  var MAX_PAGES = 100;
  var MAX_WIDTHS = 13;
  var MIN_WIDTH = 320;
  var MAX_WIDTH = 1920;
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
  var BASE_RE = /^(https:\/\/web\.shazamme\.com)\/site\/([A-Za-z0-9]+)$/;
  var BAD_PAGE_CHARS_RE = /[?#\\\s\u0000-\u001f]/;
  var FRAME_QUERY = "?preview=true&shz_qa_frame=1";
  var MAX_DECODE_ROUNDS = 3;
  function decodeBase64Url(text) {
    if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
    try {
      const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64 + "=".repeat((4 - b64.length % 4) % 4));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (e) {
      return null;
    }
  }
  function isSafeSegment(segment) {
    let current = segment;
    for (let round = 0; round <= MAX_DECODE_ROUNDS; round++) {
      if (current === "." || current === "..") return false;
      if (/[/\\\u0000-\u001f]/.test(current)) return false;
      let next;
      try {
        next = decodeURIComponent(current);
      } catch (e) {
        return round > 0;
      }
      if (next === current) return true;
      current = next;
    }
    return false;
  }
  function isValidPage(page) {
    return typeof page === "string" && page.startsWith("/") && !page.includes("//") && !page.includes("://") && !BAD_PAGE_CHARS_RE.test(page) && page.split("/").every(isSafeSegment);
  }
  function frameUrl(base, page, loc) {
    var _a;
    const siteId = (_a = BASE_RE.exec(base)) == null ? void 0 : _a[2];
    if (!siteId) return null;
    let url;
    try {
      url = new URL(base + page + FRAME_QUERY);
    } catch (e) {
      return null;
    }
    const sitePath = `/site/${siteId}`;
    const inSite = url.pathname === sitePath || url.pathname.startsWith(`${sitePath}/`);
    return url.origin === loc.origin && inSite ? url.href : null;
  }
  function isValidWidths(widths) {
    return Array.isArray(widths) && widths.length >= 1 && widths.length <= MAX_WIDTHS && widths.every((w) => Number.isInteger(w) && w >= MIN_WIDTH && w <= MAX_WIDTH);
  }
  function parsePayload(hash, loc) {
    if (!hash.startsWith(QA_HASH_PREFIX) || hash.length > MAX_HASH_CHARS) return null;
    const json = decodeBase64Url(hash.slice(QA_HASH_PREFIX.length));
    if (json === null) return null;
    let raw;
    try {
      raw = JSON.parse(json);
    } catch (e) {
      return null;
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const p = raw;
    if (p.v !== 1) return null;
    if (typeof p.run !== "string" || !UUID_RE.test(p.run)) return null;
    if (typeof p.token !== "string" || !TOKEN_RE.test(p.token)) return null;
    if (typeof p.origin !== "string" || !QA_ALLOWED_ORIGINS.includes(p.origin)) return null;
    if (typeof p.base !== "string") return null;
    const base = BASE_RE.exec(p.base);
    if (!base || base[1] !== loc.origin) return null;
    const sitePath = `/site/${base[2]}`;
    if (loc.pathname !== sitePath && !loc.pathname.startsWith(`${sitePath}/`)) return null;
    if (!Array.isArray(p.pages) || p.pages.length < 1 || p.pages.length > MAX_PAGES) return null;
    if (!p.pages.every(isValidPage)) return null;
    if (!p.pages.every((page) => frameUrl(p.base, page, loc) !== null)) return null;
    if (!isValidWidths(p.widths)) return null;
    return {
      v: 1,
      run: p.run,
      token: p.token,
      origin: p.origin,
      base: p.base,
      pages: p.pages,
      widths: p.widths
    };
  }

  // widgets/site-config/qa-color.ts
  var OPAQUE_ALPHA = 0.9;
  var RGB_RE = /^rgba?\(([^()]*)\)$/;
  function parseColor(c) {
    const text = c.trim().toLowerCase();
    if (text === "transparent" || text === "") return { rgb: [0, 0, 0], alpha: 0 };
    const m = RGB_RE.exec(text);
    if (!m) return null;
    const v = m[1].split(/[,/]|\s+/).map((x) => x.trim()).filter(Boolean);
    if (v.length !== 3 && v.length !== 4) return null;
    const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?$/;
    if (!v.every((x) => NUM_RE.test(x))) return null;
    const clamp = (n, max) => Math.min(max, Math.max(0, n));
    const channel = (x) => clamp(x.endsWith("%") ? parseFloat(x) / 100 * 255 : parseFloat(x), 255);
    const alphaOfToken = (x) => clamp(x.endsWith("%") ? parseFloat(x) / 100 : parseFloat(x), 1);
    const alpha = v.length === 4 ? alphaOfToken(v[3]) : 1;
    return { rgb: [channel(v[0]), channel(v[1]), channel(v[2])], alpha };
  }
  function alphaOf(c) {
    var _a, _b;
    return (_b = (_a = parseColor(c)) == null ? void 0 : _a.alpha) != null ? _b : null;
  }
  function rgbOf(c) {
    const p = parseColor(c);
    return p && p.alpha >= OPAQUE_ALPHA ? p.rgb : null;
  }
  function luminance(v) {
    const f = v.map((x) => {
      const s = x / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  }
  function contrastRatio(a, b) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }
  function effectiveBackground(el, styleOf) {
    for (let n = el; n; n = n.parentElement) {
      const s = styleOf(n);
      if (s.backgroundImage !== "none" && s.backgroundImage !== "") return null;
      const p = parseColor(s.backgroundColor);
      if (!p) return null;
      if (p.alpha >= OPAQUE_ALPHA) return p.rgb;
      if (p.alpha > 0) return null;
    }
    return [255, 255, 255];
  }

  // widgets/site-config/qa-buttons.ts
  var BTN_SELECTOR = 'a.dmButtonLink[data-element-type="dButtonLinkId"], .shm-btn, [class*="-loadmore"], [class*="-chip"]';
  var MIN_HEIGHT = 44;
  var MIN_SIDE_PAD = 20;
  var MIN_VERT_PAD = 8;
  var MIN_LABEL_CONTRAST = 4.5;
  function buttonFaults(d) {
    const faults = [];
    let total = 0;
    let failing = 0;
    d.doc.querySelectorAll(BTN_SELECTOR).forEach((b) => {
      var _a, _b;
      if (!b.getClientRects().length || d.cs(b).visibility === "hidden" || d.hidden(b)) return;
      total++;
      const s = d.cs(b);
      const r = b.getBoundingClientRect();
      const text = ((_b = (_a = b.innerText) != null ? _a : b.textContent) != null ? _b : "").trim();
      const t = b.querySelector(".text") || b;
      const tr = t.getBoundingClientRect();
      const hasIcon = !!b.querySelector("svg,img,i");
      const padL = t === b ? parseFloat(s.paddingLeft) : tr.left - r.left;
      const padR = t === b ? parseFloat(s.paddingRight) : r.right - tr.right;
      const padT = t === b ? parseFloat(s.paddingTop) : tr.top - r.top;
      const padB = t === b ? parseFloat(s.paddingBottom) : r.bottom - tr.bottom;
      const side = hasIcon ? padL : Math.min(padL, padR);
      const vert = Math.min(padT, padB);
      const iconOnly = !text;
      const fails = [];
      if (r.height < MIN_HEIGHT) fails.push(`height ${Math.round(r.height)} under ${MIN_HEIGHT}`);
      if (iconOnly && r.width < MIN_HEIGHT) fails.push(`width ${Math.round(r.width)} under ${MIN_HEIGHT}`);
      if (!iconOnly && side < MIN_SIDE_PAD) fails.push(`side padding ${Math.round(side)} under ${MIN_SIDE_PAD}`);
      if (!iconOnly && vert < MIN_VERT_PAD) fails.push(`top/bottom padding ${Math.round(vert)} under ${MIN_VERT_PAD}`);
      if (!iconOnly) {
        const fg = rgbOf(s.color);
        const bg = effectiveBackground(b, d.cs);
        if (fg && bg) {
          const ratio = contrastRatio(fg, bg);
          if (ratio < MIN_LABEL_CONTRAST) fails.push(`label contrast ${Math.round(ratio * 100) / 100}:1 under ${MIN_LABEL_CONTRAST}:1`);
        }
      }
      if (fails.length) {
        failing++;
        faults.push(fault("RQA-BTN", d.sel(b), `${fails.join("; ")}: ${text.slice(0, 40)}`, b));
      }
    });
    return { faults, stats: { total, failing } };
  }

  // widgets/site-config/qa-dom.ts
  var TOL = 4;
  var CAROUSEL = '.slick-list,.slick-track,.slick-slider,.splide__track,.splide__list,.swiper,.swiper-container,.swiper-wrapper,.owl-stage-outer,.flickity-viewport,.dmSlideshow,[data-element-type="slideshow"]';
  var MAPS = '.gm-style,.gmnoprint,.gm-style-cc,iframe[src*="google.com/maps"],iframe[src*="maps.google"]';
  var CLOSED_UI = '.unifiednav__container--sub-nav,.unifiednav__container_sub-nav,[data-sub-nav],.dmPopup,.hamburger-menu-closed,[aria-hidden="true"]';
  function createDom(ctx) {
    const { doc, win } = ctx;
    const iw = win.innerWidth;
    const cs = (el) => win.getComputedStyle(el);
    const vis = (el) => {
      const s = cs(el);
      if (s.display === "none" || s.visibility === "hidden" || s.opacity !== "" && +s.opacity === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };
    const hidden = (el) => {
      const r = el.getBoundingClientRect();
      if (r.right <= 0 || r.left >= iw) return true;
      for (let n = el; n && n !== doc.body; n = n.parentElement) {
        const s = cs(n);
        if (s.display === "none" || s.visibility === "hidden" || n.matches(CLOSED_UI)) return true;
        if (n !== el && /(hidden|clip|auto|scroll)/.test(s.overflowX + s.overflowY)) {
          const a = n.getBoundingClientRect();
          if (r.right <= a.left + 1 || r.left >= a.right - 1 || r.bottom <= a.top + 1 || r.top >= a.bottom - 1) {
            return true;
          }
        }
      }
      return false;
    };
    const sel = (el) => {
      let s = el.tagName.toLowerCase();
      const c = typeof el.className === "string" ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join(".") : "";
      if (el.id) s += "#" + el.id;
      if (c) s += "." + c;
      const w = el.closest(".widget-wrapper");
      const sec = el.closest("section.section");
      if (w && w !== el && w.id) s += " @w#" + w.id;
      if (sec && sec !== el && sec.id) s += " @s#" + sec.id;
      return s;
    };
    const snip = (el) => (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
    const box = (el) => {
      const r = el.getBoundingClientRect();
      let l = r.left, t = r.top, rt = r.right, b = r.bottom;
      el.querySelectorAll("img,svg,i,span").forEach((c) => {
        const q = c.getBoundingClientRect();
        if (q.width > 1 && q.height > 1) {
          l = Math.min(l, q.left);
          t = Math.min(t, q.top);
          rt = Math.max(rt, q.right);
          b = Math.max(b, q.bottom);
        }
      });
      return { width: rt - l, height: b - t };
    };
    const zone = (el) => el.closest("footer,[data-footer],#footer-main,.dmFooterContainer") ? "footer" : el.closest("header,[data-header],#hcontainer,.dmHeaderContainer") ? "header" : "body";
    const abs = (el, stop) => {
      for (let n = el; n && n !== stop; n = n.parentElement) {
        const p = cs(n).position;
        if (p === "absolute" || p === "fixed") return true;
      }
      return false;
    };
    const clippingCarousel = (el) => {
      for (let n = el.closest(CAROUSEL); n; n = n.parentElement ? n.parentElement.closest(CAROUSEL) : null) {
        if (/(hidden|clip)/.test(cs(n).overflowX)) return n;
      }
      return null;
    };
    const isCarouselBox = (el) => el.matches(CAROUSEL) || /^(DIV|SECTION)$/.test(el.tagName) && !!el.querySelector(CAROUSEL);
    const clippedByAncestor = (el) => {
      for (let n = el.parentElement; n && n !== doc.body; n = n.parentElement) {
        if (/(hidden|clip)/.test(cs(n).overflowX)) return true;
      }
      return false;
    };
    return { doc, win, iw, vis, hidden, sel, snip, box, zone, abs, clippingCarousel, isCarouselBox, clippedByAncestor, cs };
  }

  // widgets/site-config/qa-controls.ts
  var LABEL_TOLERANCE_PX = 4;
  var LABEL_MAX_GAP_PX = 120;
  var RANGE_MAX_FILLED_PX = 16;
  var BUTTON_MIN_CONTRAST = 3;
  function textRects(d, root, skip) {
    var _a;
    const rects = [];
    const w = d.doc.createTreeWalker(root, 4);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!((_a = n.nodeValue) != null ? _a : "").trim() || skip && skip.contains(n) || !n.parentElement || !d.vis(n.parentElement)) continue;
      const rg = d.doc.createRange();
      rg.selectNodeContents(n);
      for (const q of Array.from(rg.getClientRects())) if (q.height > 0) rects.push(q);
    }
    return rects;
  }
  function labelOffset(d, inp, lab) {
    const r = inp.getBoundingClientRect();
    const rects = textRects(d, lab, inp);
    if (!rects.length || Math.abs(rects[0].left - r.right) > LABEL_MAX_GAP_PX) return null;
    const first = rects[0];
    const near = rects.filter((q) => Math.abs(q.left - first.left) < 200);
    const blockCentre = (Math.min(...near.map((q) => q.top)) + Math.max(...near.map((q) => q.bottom))) / 2;
    const c = r.top + r.height / 2;
    return Math.min(Math.abs(c - (first.top + first.height / 2)), Math.abs(c - blockCentre));
  }
  function controlFaults(d) {
    const out = [];
    d.doc.querySelectorAll("input[type=checkbox],input[type=radio]").forEach((inp) => {
      if (!d.vis(inp) || d.hidden(inp) || inp.closest(MAPS)) return;
      const id = inp.id;
      const winCss = d.win.CSS;
      const css = winCss && winCss.escape ? winCss.escape(id) : id.replace(/(["\\])/g, "\\$1");
      const lab = id && d.doc.querySelector(`label[for="${css}"]`) || inp.closest("label") || inp.parentElement;
      const off = lab ? labelOffset(d, inp, lab) : null;
      if (lab && off !== null && off > LABEL_TOLERANCE_PX) {
        out.push(fault("RQA-K", d.sel(inp), `checkbox/radio ${Math.round(off)}px off-centre from its label: ${d.snip(lab)}`));
      }
    });
    d.doc.querySelectorAll("input[type=range]").forEach((inp) => {
      if (!d.vis(inp) || d.hidden(inp)) return;
      const h = inp.getBoundingClientRect().height;
      const fill = alphaOf(d.cs(inp).backgroundColor);
      if (h > RANGE_MAX_FILLED_PX && fill !== null && fill > 0.1) {
        out.push(fault("RQA-K", d.sel(inp), `range input drawn as a filled pill, ${Math.round(h)}px tall`));
      }
    });
    d.doc.querySelectorAll("button, a[class*=utton], a[class*=btn], .dmButtonLink").forEach((b) => {
      if (!d.vis(b) || d.hidden(b) || !d.snip(b)) return;
      const bg = rgbOf(d.cs(b).backgroundColor);
      if (!bg) return;
      const tn = [b, ...Array.from(b.querySelectorAll("*"))].find(
        (e) => Array.from(e.childNodes).some((n) => {
          var _a;
          return n.nodeType === 3 && ((_a = n.nodeValue) != null ? _a : "").trim();
        }) && d.vis(e)
      );
      const fg = tn && rgbOf(d.cs(tn).color);
      if (!fg) return;
      const ratio = contrastRatio(fg, bg);
      if (ratio < BUTTON_MIN_CONTRAST) {
        out.push(fault("RQA-K", d.sel(b), `button text contrast ${Math.round(ratio * 100) / 100}:1 under ${BUTTON_MIN_CONTRAST}:1: ${d.snip(b)}`));
      }
    });
    return out;
  }

  // widgets/site-config/qa-edges.ts
  var SMALL_MARGIN_MAX_WIDTH = 480;
  var SMALL_MARGIN_PX = 15;
  var MID_MARGIN_MAX_WIDTH = 1300;
  var MID_MARGIN_PX = 32;
  var WRAP_LINE_RATIO = 1.6;
  var DEFAULT_LINE_HEIGHT_PX = 20;
  var SLACK_PX = 2;
  function minMargin(iw) {
    if (iw <= SMALL_MARGIN_MAX_WIDTH) return SMALL_MARGIN_PX;
    if (iw <= MID_MARGIN_MAX_WIDTH) return MID_MARGIN_PX;
    return 0;
  }
  function edgeMarginFaults(d, exempt) {
    const min = minMargin(d.iw);
    if (!min) return [];
    const out = [];
    d.doc.querySelectorAll("h1,h2,h3,p,li").forEach((t) => {
      var _a;
      if (!d.vis(t) || d.hidden(t) || !((_a = t.textContent) != null ? _a : "").trim()) return;
      if (t.closest(CAROUSEL)) {
        exempt.carouselPeek++;
        return;
      }
      const r = t.getBoundingClientRect();
      const right = d.iw - r.right;
      if (r.x < min - 0.5 || right < min - 0.5) {
        out.push(fault("RQA-G", d.sel(t), `text ${Math.round(r.x)}px from the left and ${Math.round(right)}px from the right, needs ${min}px: ${d.snip(t)}`, t));
      }
    });
    return out;
  }
  function wordFaults(d, exempt) {
    const out = [];
    d.doc.querySelectorAll("h1,h2,h3,p,a.dmButtonLink").forEach((node) => {
      const t = node;
      if (!d.vis(t) || d.hidden(t)) return;
      if (t.closest(CAROUSEL)) {
        exempt.carouselPeek++;
        return;
      }
      if (t.scrollWidth > t.clientWidth + SLACK_PX && t.clientWidth > 0) {
        out.push(fault("RQA-C", d.sel(t), `word wider than its box: scrollWidth ${t.scrollWidth} > clientWidth ${t.clientWidth}: ${d.snip(t)}`, t));
      }
      if (t.matches("a.dmButtonLink")) {
        const lh = parseFloat(d.cs(t).lineHeight) || DEFAULT_LINE_HEIGHT_PX;
        const span = t.querySelector(".text") || t;
        if (span.getBoundingClientRect().height > lh * WRAP_LINE_RATIO) {
          out.push(fault("RQA-BTN", d.sel(t), `button label wraps onto more than one line: ${d.snip(t)}`, t));
        }
      }
    });
    return out;
  }

  // widgets/site-config/qa-focus.ts
  var FOCUSABLE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex],[contenteditable=""],[contenteditable="true"]';
  var MAX_FOCUSABLE = 500;
  function focusStyle(s) {
    return [
      s.outlineStyle,
      s.outlineWidth,
      s.outlineColor,
      s.boxShadow,
      s.borderTopColor,
      s.borderRightColor,
      s.borderBottomColor,
      s.borderLeftColor,
      s.borderTopWidth,
      s.borderRightWidth,
      s.borderBottomWidth,
      s.borderLeftWidth,
      s.backgroundColor,
      s.backgroundImage
    ].join("|");
  }
  function outlineRemoved(s) {
    return s.outlineStyle === "none" || s.outlineStyle === "hidden" || parseFloat(s.outlineWidth) === 0;
  }
  function focusFaults(d) {
    const out = [];
    const els = Array.from(d.doc.querySelectorAll(FOCUSABLE)).filter((el) => {
      const h = el;
      if (h.disabled || h.tabIndex < 0 || typeof h.focus !== "function") return false;
      return d.vis(el) && !d.hidden(el) && !el.closest(MAPS);
    });
    for (const el of els.slice(0, MAX_FOCUSABLE)) {
      const before = focusStyle(d.cs(el));
      el.focus({ preventScroll: true });
      if (d.doc.activeElement !== el) continue;
      const afterStyle = d.cs(el);
      const after = focusStyle(afterStyle);
      if (before === after && outlineRemoved(afterStyle)) {
        out.push(fault("RQA-FOCUS", d.sel(el), `no visible focus change (outline ${afterStyle.outlineStyle} ${afterStyle.outlineWidth}): ${d.snip(el) || el.getAttribute("aria-label") || ""}`));
      }
      el.blur();
    }
    return out;
  }

  // widgets/site-config/qa-layout.ts
  var GUTTER_MIN_WIDTH = 1440;
  var GUTTER_PX = 40;
  var OVERFLOW_WORST = 5;
  var OVERLAP_MAX_ELEMENTS = 300;
  var TAP_MIN_PX = 44;
  var FOOTER_ICON_PX = 32;
  var SMALL_TEXT_PX = 14;
  var SMALL_TEXT_BELOW_WIDTH = 768;
  function overflowFaults(d) {
    const sw = (d.doc.scrollingElement || d.doc.documentElement).scrollWidth;
    if (sw <= d.iw) return [];
    const off = [];
    d.doc.querySelectorAll("body *").forEach((el) => {
      if (!d.vis(el) || d.cs(el).position === "fixed") return;
      const r = el.getBoundingClientRect();
      if (r.right > d.iw + 1 && !d.hidden(el) && !d.clippedByAncestor(el)) {
        off.push({ over: Math.round(r.right - d.iw), el });
      }
    });
    off.sort((a, b) => b.over - a.over);
    const detail = `scrollWidth ${sw} > ${d.iw}`;
    if (!off.length) return [fault("RQA-O", "html", detail)];
    return off.slice(0, OVERFLOW_WORST).map((o) => fault("RQA-O", d.sel(o.el), `${detail}; ${o.over}px past the edge: ${d.snip(o.el)}`));
  }
  function gutterFaults(d) {
    if (d.iw < GUTTER_MIN_WIDTH) return [];
    const out = [];
    d.doc.querySelectorAll("#dm_content h1,#dm_content h2,#dm_content h3,#dm_content h4,#dm_content h5,#dm_content h6,#dm_content p").forEach((el) => {
      if (!d.vis(el) || d.hidden(el) || !d.snip(el) || el.closest(CAROUSEL)) return;
      const r = el.getBoundingClientRect();
      if (r.left >= GUTTER_PX && r.right <= d.iw - GUTTER_PX) return;
      const sec = el.closest("section.section");
      const s = sec ? d.cs(sec) : null;
      const sectionBg = s ? s.backgroundImage !== "none" || !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(s.backgroundColor) : null;
      out.push(
        fault("RQA-G", d.sel(el), `left ${Math.round(r.left)}, right ${Math.round(r.right)}, width ${Math.round(r.width)}, sectionBg ${sectionBg}: ${d.snip(el)}`, el)
      );
    });
    return out;
  }
  function overlapFaults(d) {
    const content = ".widget-wrapper,p,h1,h2,h3,h4,h5,h6,img,a.dmButtonLink,button,input:not([type=hidden]),select,textarea,video,iframe";
    const bySection = /* @__PURE__ */ new Map();
    d.doc.querySelectorAll(content).forEach((el) => {
      var _a;
      const sec = el.closest("section.section");
      if (!sec || !d.vis(el) || d.hidden(el) || d.abs(el, sec)) return;
      const list = (_a = bySection.get(sec)) != null ? _a : [];
      list.push(el);
      bySection.set(sec, list);
    });
    const out = [];
    const limited = [];
    bySection.forEach((els, sec) => {
      if (els.length > OVERLAP_MAX_ELEMENTS) limited.push(d.sel(sec));
      const list = els.slice(0, OVERLAP_MAX_ELEMENTS).map((el) => ({ el, r: el.getBoundingClientRect() }));
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const { el: a, r: ra } = list[i];
          const { el: b, r: rb } = list[j];
          if (a.contains(b) || b.contains(a)) continue;
          const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
          const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
          if (ox > TOL && oy > TOL) {
            out.push(
              fault("RQA-V", d.sel(a), `overlaps ${d.sel(b)} by ${Math.round(ox)}x${Math.round(oy)}px: "${d.snip(a)}" / "${d.snip(b)}"`)
            );
          }
        }
      }
    });
    if (limited.length) {
      out.push(fault("RQA-TRUNCATED", limited[0], `overlap check limited to ${OVERLAP_MAX_ELEMENTS} elements in ${limited.join(", ")}`));
    }
    return out;
  }
  function clippedFaults(d, exempt) {
    const out = [];
    d.doc.querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,span,a,button,label,div.dmNewParagraph,.widget-wrapper,.flex-element").forEach((node) => {
      const el = node;
      if (!d.vis(el) || d.hidden(el) || !d.snip(el)) return;
      const s = d.cs(el);
      const r = el.getBoundingClientRect();
      const sec = el.closest("section.section");
      const clipY = /(hidden|clip)/.test(s.overflowY);
      const clipX = /(hidden|clip)/.test(s.overflowX);
      if (clipY && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 2) {
        out.push(fault("RQA-C", d.sel(el), `text cut off: scrollHeight ${el.scrollHeight} > clientHeight ${el.clientHeight}: ${d.snip(el)}`, el));
      } else if (clipX && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2 && !/^(HTML|BODY|SECTION)$/.test(el.tagName)) {
        if (d.isCarouselBox(el)) exempt.carouselPeek++;
        else out.push(fault("RQA-C", d.sel(el), `text cut off: scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}: ${d.snip(el)}`, el));
      }
      const secRight = sec ? sec.getBoundingClientRect().right : 0;
      const pastSection = !!sec && /^(P|H[1-6]|LI|A|BUTTON|LABEL)$/.test(el.tagName) && r.right > secRight + 2;
      const track = pastSection ? d.clippingCarousel(el) : null;
      if (track) {
        const t = track.getBoundingClientRect();
        if (r.top < t.top - 2 || r.bottom > t.bottom + 2) {
          out.push(fault("RQA-C", d.sel(el), `text cut inside carousel slide by ${Math.round(Math.max(t.top - r.top, r.bottom - t.bottom))}px: ${d.snip(el)}`, el));
        } else {
          exempt.carouselPeek++;
        }
      } else if (pastSection) {
        out.push(fault("RQA-C", d.sel(el), `text ${Math.round(r.right - secRight)}px past its section's right edge: ${d.snip(el)}`, el));
      }
    });
    return out;
  }
  function unionBox(el) {
    var _a;
    const r = el.getBoundingClientRect();
    let l = r.left, t = r.top, rt = r.right, b = r.bottom;
    const row = el.closest('[data-rel="filter-toggle"]');
    const labels = [...Array.from((_a = el.labels) != null ? _a : []), ...row ? [row] : []];
    labels.forEach((lb) => {
      const q = lb.getBoundingClientRect();
      if (q.width > 1 && q.height > 1) {
        l = Math.min(l, q.left);
        t = Math.min(t, q.top);
        rt = Math.max(rt, q.right);
        b = Math.max(b, q.bottom);
      }
    });
    return { width: rt - l, height: b - t };
  }
  function tapFaults(d, exempt) {
    const faults = [];
    let footerSmallTap = 0;
    d.doc.querySelectorAll("a,button,input:not([type=hidden]),select,textarea,[role=button]").forEach((node) => {
      if (!d.vis(node) || d.hidden(node)) return;
      const inline = node.tagName === "A" && d.cs(node).display === "inline" && !!node.closest("p,li,.dmNewParagraph") && !node.classList.contains("dmButtonLink");
      const input = node;
      const isCheck = node.tagName === "INPUT" && /^(checkbox|radio)$/.test(input.type);
      const own = isCheck ? input.getBoundingClientRect() : null;
      const r = isCheck ? unionBox(input) : d.box(node);
      if (node.closest(MAPS)) {
        if (!inline && (r.width < TAP_MIN_PX || r.height < TAP_MIN_PX)) exempt.thirdParty++;
        return;
      }
      if (inline || r.width >= TAP_MIN_PX && r.height >= TAP_MIN_PX) {
        if (own && (own.width < TAP_MIN_PX || own.height < TAP_MIN_PX)) exempt.checkboxLabel++;
        return;
      }
      const label = node.getAttribute("aria-label") || node.getAttribute("href") || "";
      let detail = `${Math.round(r.width)}x${Math.round(r.height)}px, under ${TAP_MIN_PX}: ${d.snip(node) || label}`;
      if (isCheck) {
        const lab = input.labels && input.labels.length ? d.snip(input.labels[0]) : node.closest('[data-rel="filter-toggle"]') ? "(filter row)" : "(no label)";
        detail += `; label ${lab}; AA ${r.width >= 24 && r.height >= 24}`;
      }
      const f = fault("RQA-T", d.sel(node), detail);
      if (d.zone(node) === "footer" && r.width < FOOTER_ICON_PX && r.height < FOOTER_ICON_PX) footerSmallTap++;
      else faults.push(f);
    });
    return { faults, footerSmallTap };
  }
  function smallTextFaults(d, exempt) {
    var _a;
    if (d.iw >= SMALL_TEXT_BELOW_WIDTH) return [];
    const out = [];
    const walker = d.doc.createTreeWalker(
      d.doc.body,
      4
      /* NodeFilter.SHOW_TEXT */
    );
    const seen = /* @__PURE__ */ new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      const text = ((_a = n.nodeValue) != null ? _a : "").trim();
      if (!el || text.length < 2 || seen.has(el) || el.closest("script,style,noscript") || !d.vis(el) || d.hidden(el)) continue;
      seen.add(el);
      const px = parseFloat(d.cs(el).fontSize);
      if (px < SMALL_TEXT_PX && el.closest(MAPS)) exempt.thirdParty++;
      else if (px < SMALL_TEXT_PX) out.push(fault("RQA-S", d.sel(el), `${px}px under ${SMALL_TEXT_PX}px: ${text.slice(0, 30)}`));
    }
    return out;
  }

  // widgets/site-config/qa-widgets.ts
  var CARD_LAYOUT_RULE = "RQA-V";
  var NARROW_CARD = 200;
  var MAX_HEADING_LINES = 3;
  var CENTRE_TOL = 8;
  var OVERLAP_TOL = 2;
  var MIN_CARD_PX = 40;
  var SLACK_PX2 = 2;
  var EDGE_SLACK_PX = 4;
  var ROW_SAME_Y_PX = 12;
  var MIN_SPLIT_WORD_CHARS = 3;
  var STATE = /\b(is-[\w-]+|slick-(active|current|cloned|center)|hydrated|active|selected)\b/g;
  function widgetFaults(d) {
    const { doc, iw: W, vis, cs } = d;
    const cls = (e) => typeof e.className === "string" ? e.className : "";
    const desc = (e) => e.id ? "#" + e.id : e.tagName.toLowerCase() + (cls(e).trim() ? "." + cls(e).trim().split(/\s+/)[0] : "");
    const flow = (e) => !["fixed", "absolute"].includes(cs(e).position);
    const hasOwnText = (e) => Array.from(e.childNodes).some((n) => {
      var _a;
      return n.nodeType === 3 && ((_a = n.textContent) != null ? _a : "").trim();
    });
    const isHeader = (e) => e.id === "flex-header";
    const isFooter = (e) => e.id === "flex-footer";
    const lines = (e) => {
      const rg = doc.createRange();
      rg.selectNodeContents(e);
      const tops = [];
      for (const r of Array.from(rg.getClientRects())) {
        if (r.width > 0 && !tops.some((t) => Math.abs(t - r.top) < r.height * 0.5)) tops.push(r.top);
      }
      return Math.max(1, tops.length);
    };
    const nextSibling = (el) => {
      let n = el;
      for (let i = 0; i < 4 && n && n !== doc.body; i++, n = n.parentElement) {
        for (let s = n.nextElementSibling; s; s = s.nextElementSibling) if (vis(s) && flow(s)) return s;
      }
      return null;
    };
    const paints = (e, s) => /^(IMG|SVG|VIDEO|CANVAS|INPUT|BUTTON|SELECT|TEXTAREA)$/i.test(e.tagName) || s.backgroundImage !== "none" || !/rgba\(.*, 0\)|transparent/.test(s.backgroundColor) || s.boxShadow !== "none" || parseFloat(s.borderBottomWidth) > 0 || hasOwnText(e);
    const contentBottom = (el) => {
      let b = el.getBoundingClientRect().bottom;
      let from = el;
      for (const e of Array.from(el.querySelectorAll("*"))) {
        const s = cs(e);
        if (s.position === "fixed" || s.opacity === "0" || !paints(e, s)) continue;
        const r = e.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || r.left > W || r.right < 0 || !vis(e)) continue;
        let bottom = r.bottom;
        for (let p = e.parentElement; p && p !== el.parentElement; p = p.parentElement) {
          const oy = cs(p).overflowY;
          if (oy !== "visible" && oy !== "") bottom = Math.min(bottom, p.getBoundingClientRect().bottom);
        }
        if (bottom > b) {
          b = bottom;
          from = e;
        }
      }
      return { b, from };
    };
    const sig = (c) => c.tagName + "." + cls(c).replace(STATE, "").split(/\s+/).filter(Boolean).sort().join(".");
    const cardGroup = (w, wr) => {
      var _a, _b;
      const inWin = (c) => {
        const r = c.getBoundingClientRect();
        const cx = r.x + r.width / 2;
        const cy = r.y + r.height / 2;
        return r.width >= MIN_CARD_PX && r.height >= MIN_CARD_PX && vis(c) && cx >= wr.left && cx <= wr.right && cy >= wr.top && cy <= wr.bottom;
      };
      let best = null;
      const known = Array.from(w.querySelectorAll(".splide__slide,.slick-slide,.consultList-consultant,.testimonial")).filter(inWin);
      if (known.length) best = { sel: "known", cards: known.filter((c) => !known.some((o) => o !== c && o.contains(c))) };
      if (!best) {
        for (const p of Array.from(w.querySelectorAll("*"))) {
          if (p.children.length < 2) continue;
          const groups = {};
          for (const c of Array.from(p.children)) if (inWin(c)) ((_b = groups[_a = sig(c)]) != null ? _b : groups[_a] = []).push(c);
          for (const [s, cardsInGroup] of Object.entries(groups)) {
            if (cardsInGroup.length >= 2 && (!best || cardsInGroup.length > best.cards.length)) best = { sel: s, cards: cardsInGroup };
          }
        }
      }
      return best;
    };
    const textLeaves = (card) => Array.from(card.querySelectorAll("*")).filter((e) => vis(e) && hasOwnText(e));
    const face = (card) => {
      let l = Infinity;
      let r = -Infinity;
      const add = (e) => {
        const q = e.getBoundingClientRect();
        if (q.width > 0 && q.height > 0) {
          l = Math.min(l, q.left);
          r = Math.max(r, q.right);
        }
      };
      for (const e of Array.from(card.querySelectorAll("*"))) {
        if (!vis(e)) continue;
        const s = cs(e);
        const p = e.tagName === "IMG" || e.tagName === "SVG" || s.backgroundImage !== "none" || !/rgba\(.*, 0\)|transparent/.test(s.backgroundColor) || s.boxShadow !== "none";
        if (p || hasOwnText(e)) add(e);
      }
      if (l === Infinity) add(card);
      return { left: l, right: r, width: r - l };
    };
    const splitWords = (card) => {
      var _a;
      const out2 = [];
      const walker = doc.createTreeWalker(card, 4);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.parentElement || !vis(n.parentElement)) continue;
        const text = (_a = n.textContent) != null ? _a : "";
        const re = /\S+/g;
        let m;
        while (m = re.exec(text)) {
          const rg = doc.createRange();
          rg.setStart(n, m.index);
          rg.setEnd(n, m.index + m[0].length);
          const tops = Array.from(rg.getClientRects()).map((r) => Math.round(r.top));
          if (m[0].length > MIN_SPLIT_WORD_CHARS && !/[-‐-―/]/.test(m[0]) && tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 4) {
            out2.push(m[0].slice(0, 24));
          }
        }
      }
      return out2;
    };
    const cardProblems = (w, wr) => {
      const problems = [];
      const group = cardGroup(w, wr);
      if (!group) return problems;
      const cards = group.cards;
      const rects = cards.map((c) => c.getBoundingClientRect());
      const rows = [];
      rects.forEach((r) => {
        const row = rows.find((x) => Math.abs(x.y - r.y) < ROW_SAME_Y_PX);
        if (row) row.n++;
        else rows.push({ y: r.y, n: 1 });
      });
      rows.sort((a, b) => a.y - b.y);
      const widthsC = rects.map((r) => r.width).sort((a, b) => a - b);
      const cardW = Math.round(widthsC[Math.floor(widthsC.length / 2)]);
      const perRow = Math.max(...rows.map((r) => r.n));
      let clip2 = wr;
      for (let p = cards[0].parentElement; p && p !== w.parentElement; p = p.parentElement) {
        if (/hidden|clip/.test(cs(p).overflowX)) {
          clip2 = p.getBoundingClientRect();
          break;
        }
      }
      const hasText = cards.some((c) => (c.innerText || c.textContent || "").trim().length > 2);
      if (hasText && cardW < NARROW_CARD && cards.length > 1) {
        problems.push({ rule: CARD_LAYOUT_RULE, text: `narrow cards: ${cardW}px x ${perRow} per row` });
      }
      for (let i = 1; i < rows.length; i++) {
        if (rows[i].n === 1 && rows[i - 1].n >= 3) {
          problems.push({ rule: CARD_LAYOUT_RULE, text: `orphan card row ${rows.map((r) => r.n).join("+")}` });
          break;
        }
      }
      if (cards.length === 1 && cards[0].matches(".slick-slide,.splide__slide")) {
        const f = face(cards[0]);
        const off = f.left + f.width / 2 - (wr.left + wr.width / 2);
        if (Math.abs(off) >= CENTRE_TOL) {
          problems.push({ rule: CARD_LAYOUT_RULE, text: `single card not centred (${Math.round(off)}px off the widget centre)` });
        }
      }
      let maxLines = 0;
      const clipped = [];
      const split = [];
      let cut = 0;
      cards.forEach((c, i) => {
        const r = rects[i];
        const f = face(c);
        if (hasText && (f.left < clip2.left - EDGE_SLACK_PX || f.right > clip2.right + EDGE_SLACK_PX)) cut++;
        for (const h of Array.from(c.querySelectorAll('h1,h2,h3,h4,h5,h6,[class*="name"],[class*="title"]'))) {
          if (vis(h) && h.children.length < 3 && (h.innerText || h.textContent || "").trim()) maxLines = Math.max(maxLines, lines(h));
        }
        for (const t of textLeaves(c)) {
          const tr = t.getBoundingClientRect();
          if (t.scrollWidth > t.clientWidth + SLACK_PX2 || tr.right > r.right + SLACK_PX2) {
            clipped.push((t.innerText || t.textContent || "").trim().slice(0, 24));
          }
        }
        split.push(...splitWords(c));
      });
      if (maxLines > MAX_HEADING_LINES) problems.push({ rule: CARD_LAYOUT_RULE, text: `heading/name wraps to ${maxLines} lines` });
      if (clipped.length) problems.push({ rule: "RQA-C", text: `clipped text: ${Array.from(new Set(clipped)).slice(0, 3).join(" | ")}` });
      if (split.length) problems.push({ rule: "RQA-C", text: `words split across lines: ${Array.from(new Set(split)).slice(0, 4).join(", ")}` });
      if (cut) problems.push({ rule: "RQA-C", text: `${cut} card(s) cut off at the edge` });
      return problems;
    };
    const out = [];
    const targets = Array.from(doc.querySelectorAll(".dmCustomWidget,#flex-header,#flex-footer")).filter(
      (e) => vis(e) && !(e.parentElement && e.parentElement.closest(".dmCustomWidget"))
    );
    for (const w of targets) {
      const wr = w.getBoundingClientRect();
      if (wr.bottom <= 0) continue;
      const chrome = isHeader(w) || isFooter(w);
      const inChrome = !chrome && !!w.closest("#flex-header,#flex-footer");
      const problems = chrome ? [] : cardProblems(w, wr);
      if (wr.left < -2 || wr.right > W + 2) {
        problems.push({ rule: "RQA-O", text: `widget extends outside the window (${Math.round(wr.left)} to ${Math.round(wr.right)})` });
      }
      if (!chrome && !inChrome) {
        const next = nextSibling(w);
        const { b: cb, from } = contentBottom(w);
        if (next && cb > next.getBoundingClientRect().top + OVERLAP_TOL) {
          problems.push({ rule: "RQA-V", text: `overlaps next element ${desc(next)} by ${Math.round(cb - next.getBoundingClientRect().top)}px (content ends in ${desc(from)})` });
        }
      }
      if (chrome) {
        for (const t of textLeaves(w)) {
          if (t.scrollWidth > t.clientWidth + SLACK_PX2 && !/hidden|auto|scroll/.test(cs(t).overflowX)) {
            problems.push({ rule: "RQA-C", text: `clipped text: ${(t.innerText || t.textContent || "").trim().slice(0, 24)}` });
          }
        }
      }
      for (const p of problems) out.push(fault(p.rule, desc(w), `widget: ${p.text}`));
    }
    return out;
  }

  // widgets/site-config/qa-measure.ts
  function measureFocus(ctx) {
    try {
      ctx.win.focus();
    } catch (e) {
    }
    return stripNodes(focusFaults(createDom(ctx)));
  }
  function measureDocument(ctx) {
    const d = createDom(ctx);
    const exempt = { carouselPeek: 0, thirdParty: 0, checkboxLabel: 0 };
    const tap = tapFaults(d, exempt);
    const btn = buttonFaults(d);
    const faults = [
      ...overflowFaults(d),
      ...gutterFaults(d),
      ...overlapFaults(d),
      ...clippedFaults(d, exempt),
      ...tap.faults,
      ...smallTextFaults(d, exempt),
      ...controlFaults(d),
      ...edgeMarginFaults(d, exempt),
      ...wordFaults(d, exempt),
      ...widgetFaults(d),
      ...btn.faults
    ];
    return {
      faults: stripNodes(dedupeFaults(faults)),
      exempt,
      listed: { footerSmallTap: tap.footerSmallTap },
      buttons: btn.stats
    };
  }

  // widgets/site-config/qa-runner.ts
  var FRAME_HEIGHT = 900;
  var SETTLE_MS = 1500;
  var LOAD_TIMEOUT_MS = 3e4;
  var BATCH_SIZE = 3;
  var RUN_DEADLINE_MS = 55 * 60 * 1e3;
  var LAZY_STEP_PX = 600;
  var LAZY_DELAY_MS = 50;
  var LAZY_MAX_STEPS = 40;
  var OVERLAY_ID = "shz-qa-status";
  var MAX_LISTED_PAGES = 20;
  var OPENER_CLOSED_TEXT = "The Shazamme page was closed, so the results could not be sent. Close this window and start the check again.";
  var KEEP_IN_FRONT_TEXT = "Keep this window in front";
  var DONE_TEXT = "Done, you can close this window";
  var sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  function canonicalPath(p) {
    const lower = p.toLowerCase().replace(/\/+$/, "").replace(/\/index$/, "").replace(/\/+$/, "");
    return (lower || "/").replace(/^(\/site\/[^/]+)\/home$/, "$1");
  }
  function landingProblem(requestedUrl, landed, currentOrigin) {
    if (!landed || landed.origin !== currentOrigin) return "redirected to another site";
    const wanted = canonicalPath(new URL(requestedUrl).pathname);
    return canonicalPath(landed.pathname) === wanted ? null : `redirected to ${landed.pathname}`;
  }
  function landedLocation(win) {
    try {
      return { origin: win.location.origin, pathname: win.location.pathname };
    } catch (e) {
      return null;
    }
  }
  function openFrame(doc, url, width) {
    return new Promise((resolve, reject) => {
      const iframe = doc.createElement("iframe");
      iframe.setAttribute("aria-hidden", "true");
      iframe.tabIndex = -1;
      iframe.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:${FRAME_HEIGHT}px;border:0;opacity:0;pointer-events:none;z-index:2147483000;`;
      const remove = () => iframe.remove();
      const timer = setTimeout(() => {
        remove();
        reject(new Error("load timeout"));
      }, LOAD_TIMEOUT_MS);
      iframe.addEventListener("load", () => {
        clearTimeout(timer);
        try {
          const win = iframe.contentWindow;
          const idoc = iframe.contentDocument;
          if (!win) throw new Error("page not readable");
          const problem = landingProblem(url, landedLocation(win), doc.location.origin);
          if (problem) throw new Error(problem);
          if (!idoc || !idoc.body) throw new Error("page not readable");
          resolve({ ctx: { doc: idoc, win }, remove });
        } catch (e) {
          remove();
          reject(e);
        }
      });
      iframe.src = url;
      doc.body.appendChild(iframe);
    });
  }
  async function lazyScroll(ctx) {
    const h = ctx.doc.documentElement.scrollHeight;
    let steps = 0;
    for (let y = 0; y < h && steps < LAZY_MAX_STEPS; y += LAZY_STEP_PX, steps++) {
      ctx.win.scrollTo(0, y);
      await sleep(LAZY_DELAY_MS);
    }
    ctx.win.scrollTo(0, 0);
  }
  function showStatus(doc, text) {
    let el = doc.getElementById(OVERLAY_ID);
    if (!el) {
      el = doc.createElement("div");
      el.id = OVERLAY_ID;
      el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:calc(100vw - 32px);padding:12px 16px;border-radius:8px;background:#111;color:#fff;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);";
      doc.body.appendChild(el);
    }
    el.textContent = text;
  }
  function reason(e) {
    return e instanceof Error ? e.message : String(e);
  }
  function defaultEnv(win, opener) {
    return {
      doc: win.document,
      opener,
      openFrame: (url, width) => openFrame(win.document, url, width),
      measure: measureDocument,
      measureFocus,
      settle: () => sleep(SETTLE_MS),
      now: () => Date.now(),
      inFront: () => win.document.hasFocus()
    };
  }
  function chunk(list, size) {
    const out = [];
    for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
    return out;
  }
  async function measureWidth(env, payload, page, width) {
    let frame = null;
    try {
      const url = frameUrl(payload.base, page, new URL(payload.base));
      if (!url) throw new Error("page outside this site");
      frame = await env.openFrame(url, width);
      await env.settle();
      await lazyScroll(frame.ctx);
      const m = env.measure(frame.ctx);
      return { width, frame, result: { width, faults: m.faults, exempt: m.exempt, listed: m.listed, buttons: m.buttons } };
    } catch (e) {
      frame == null ? void 0 : frame.remove();
      return { width, error: `${page} at ${width}px: ${reason(e)}` };
    }
  }
  function focusPass(env, outcome) {
    const { frame, result } = outcome;
    if (!frame || !result) return true;
    try {
      if (!env.inFront()) return false;
      result.faults = [...result.faults, ...env.measureFocus(frame.ctx)];
      return true;
    } catch (e) {
      outcome.error = `focus check failed: ${reason(e)}`;
      return true;
    } finally {
      frame.remove();
    }
  }
  var listPages = (pages) => {
    const shown = pages.slice(0, MAX_LISTED_PAGES).join(", ");
    return pages.length > MAX_LISTED_PAGES ? `${shown} and ${pages.length - MAX_LISTED_PAGES} more` : shown;
  };
  async function runProbe(payload, env) {
    const errors = [];
    const total = payload.pages.length;
    const started = env.now();
    const overdue = () => env.now() - started > RUN_DEADLINE_MS;
    const stopClosed = () => {
      showStatus(env.doc, OPENER_CLOSED_TEXT);
    };
    let notRun = [];
    for (let i = 0; i < total && notRun.length === 0; i++) {
      const page = payload.pages[i];
      const byWidth = /* @__PURE__ */ new Map();
      const notFront = [];
      let unmeasured = [];
      const batches = chunk(payload.widths, BATCH_SIZE);
      for (let b = 0; b < batches.length; b++) {
        const batch = batches[b];
        if (env.opener.closed) return stopClosed();
        if (overdue()) {
          unmeasured = batches.slice(b).flat();
          break;
        }
        const hint = env.inFront() ? "" : `. ${KEEP_IN_FRONT_TEXT}`;
        showStatus(env.doc, `Checking page ${i + 1} of ${total} at ${batch.join(", ")}px${hint}`);
        const outcomes = await Promise.all(batch.map((w) => measureWidth(env, payload, page, w)));
        for (const o of outcomes) {
          if (!focusPass(env, o)) notFront.push(o.width);
          if (o.error) errors.push(o.error);
          if (o.result) byWidth.set(o.width, o.result);
        }
      }
      if (env.opener.closed) return stopClosed();
      if (notFront.length) {
        errors.push(`${page}: window not in front at ${notFront.sort((x, y) => y - x).join(", ")}px, focus not checked`);
      }
      if (unmeasured.length && byWidth.size === 0) {
        notRun = payload.pages.slice(i);
        break;
      }
      if (unmeasured.length) {
        errors.push(`${page}: time limit reached, widths not measured: ${unmeasured.join(", ")}px`);
        notRun = payload.pages.slice(i + 1);
      }
      const results = payload.widths.flatMap((w) => byWidth.has(w) ? [byWidth.get(w)] : []);
      env.opener.postMessage(pageMessage(payload, page, results), payload.origin);
      if (notRun.length === 0 && overdue() && i + 1 < total) notRun = payload.pages.slice(i + 1);
    }
    if (notRun.length) errors.push(`time limit reached, pages not run: ${listPages(notRun)}`);
    if (env.opener.closed) return stopClosed();
    env.opener.postMessage(doneMessage(payload, errors), payload.origin);
    showStatus(env.doc, DONE_TEXT);
  }

  // widgets/site-config/qa-probe.ts
  var FRAME_FLAG = "shz_qa_frame";
  function shazQaProbe(win = window) {
    const loc = win.location;
    if (!loc.hash.startsWith(QA_HASH_PREFIX)) return false;
    if (new URLSearchParams(loc.search).get(FRAME_FLAG) === "1") return false;
    const opener = win.opener;
    if (!opener || opener === win) return false;
    const payload = parsePayload(loc.hash, { origin: loc.origin, pathname: loc.pathname });
    if (!payload) return false;
    win.history.replaceState(null, "", loc.pathname + loc.search);
    const start = () => {
      runProbe(payload, defaultEnv(win, opener)).catch(() => {
        try {
          opener.postMessage(doneMessage(payload, ["probe crashed"]), payload.origin);
        } catch (e) {
        }
      });
    };
    if (win.document.body) start();
    else win.document.addEventListener("DOMContentLoaded", start, { once: true });
    return true;
  }

  // dist/.gen/site-config.index.js
  function legacyController(ctx) {
    ensureScriptLoader();
    var data = ctx.data, element = ctx.element, $ = ctx.$ || window.jQuery || window.$, shazamme = ctx.shazamme || window.shazamme;
    if (typeof shazQaProbe === "function") shazQaProbe();
    const Message = {
      addTool: "site-config-add-tool",
      uploadSupport: "site-upload-file-support",
      uploadShow: "site-upload-file-show",
      uploadSubmit: "site-upload-file-submit",
      uploadCancel: "site-upload-file-cancel",
      iconPicker: "site-icon-picker",
      iconChanged: "site-icon-changed",
      iconCancelled: "site-icon-cancelled",
      loadingShow: "site-loading-show",
      loadingHide: "site-loading-hide",
      alertShow: "site-alert-show",
      toast: "site-toast",
      ready: "site-config-ready"
    };
    function UX() {
      this.el = $(element);
      this.uri = new URL(window.location.href);
      this.showLoading = (showing = true) => {
        if (showing) {
          this.el.find("[data-rel=modal-loading]").show();
        } else {
          this.el.find("[data-rel=modal-loading]").hide();
        }
      };
      this.buildHref = (path, query) => {
        const addQuery = (href, q) => {
          let hash = href.indexOf("#");
          let base = hash === -1 ? href : href.slice(0, hash);
          let frag = hash === -1 ? "" : href.slice(hash);
          return `${base}${base.includes("?") ? "&" : "?"}${q}${frag}`;
        };
        if (/^https?:\/\//i.test(path || "")) {
          return query ? addQuery(path, query) : path;
        }
        path = path ? ("/" + path).replace(/^\/+/, "/") : path;
        return data.inEditor ? addQuery(`/site/${data.siteId}${path}`, `preview=true&insitepreview=true&dm_device=desktop${query ? "&" + query : ""}`) : query ? addQuery(`https://${window.location.hostname}${path}`, query) : `https://${window.location.hostname}${path}`;
      };
      this.loadScript = (src) => window.__shazLoadScript(src);
      ;
    }
    const ux = new UX();
    let _toast = [];
    let _toastTimeout = void 0;
    let _alertDialogT = void 0;
    let _loadingDialogT = void 0;
    let _toastT = void 0;
    let _userEngaged = false;
    ["pointerdown", "keydown", "touchstart", "wheel"].forEach(
      (ev) => window.addEventListener(ev, () => {
        _userEngaged = true;
      }, { capture: true, passive: true, once: true })
    );
    const enableFileUploads = (w) => {
      if (this._fileUploads) {
        return;
      }
      this._fileUploads = 1;
      const maxUploadSize = (parseInt(data.config.maxUploadSize) || 10) * 1024 * 1024;
      let defaultTypes = [];
      let files = [];
      ux.el.find("[data-rel=dialog][data-dialog=file]").parents("section").removeClass("hidden");
      w.sub(Message.uploadShow, (o) => {
        var _a;
        let t = (o == null ? void 0 : o.types) || defaultTypes;
        let d = (_a = (t == null ? void 0 : t.find((i) => i.siteCandidateFileTypeID === (o == null ? void 0 : o.defaultType))) || t[0]) == null ? void 0 : _a.siteCandidateFileTypeID;
        files = [];
        showTypes(t);
        if (data.inEditor || (o == null ? void 0 : o.showFiles)) {
          shazamme.user().then((u) => showFiles(u == null ? void 0 : u.candidate)).then();
        } else {
          ux.el.find("[data-rel=dialog][data-dialog=file] .tab-bar").addClass("hidden");
        }
        ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=candidate-file-type]").val(d);
        ux.el.find("[data-rel=dialog][data-dialog=file]").fadeIn().css("display", "flex");
      });
      ux.el.find("[data-rel=dialog][data-dialog=file] input[type=file]").on("change", function() {
        let f = this.files[0];
        if (f.size > maxUploadSize) {
          alert(data.config.fileSizeWarning || `Error! File too large, Should not exceed ${data.config.maxUploadSize || ""}mb`);
          $(this).val("");
          return;
        }
        files.push(f);
        ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=list-files]").append(
          fileEl(f).on("click", "[data-rel=action-remove]", function() {
            let el = $(this).parents("article");
            files.splice(el.index(), 1);
            el.remove();
          })
        );
        $(this).val("");
      }).on("dragleave", function(ev) {
        ev.preventDefault();
        $(this).parents(".file-button").removeClass("drop");
      }).on("dragover", function(ev) {
        ev.preventDefault();
        $(this).parents(".file-button").addClass("drop");
      }).on("drop", function(ev) {
        ev.preventDefault();
        $(this).parents(".file-button").removeClass("drop");
        [...ev.originalEvent.dataTransfer.items || ev.originalEvent.dataTransfer.files].forEach((i) => {
          let f = i.getAsFile() || i;
          if (f.size > maxUploadSize) {
            alert(`${data.config.fileSizeWarning || `Error! File too large, Should not exceed ${data.config.maxUploadSize || ""}mb`} (${f.name})`);
            return;
          }
          files.push(f);
          ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=list-files]").append(
            fileEl(f).on("click", "[data-rel=action-remove]", function() {
              let el = $(this).parents("article");
              files.splice(el.index(), 1);
              el.remove();
            })
          );
        });
      });
      ux.el.find("[data-rel=dialog][data-dialog=file]").on("click", "[data-rel=button-save]", function() {
        let dialog = $(this).parents("[data-rel=dialog][data-dialog=file]");
        if (files.length > 0) {
          ux.showLoading();
          const t = dialog.find("[data-rel=candidate-file-type]").val();
          Promise.all(
            files.map((f) => readFile(f).then((b) => {
              var _a;
              return Promise.resolve({
                name: (_a = f.name) == null ? void 0 : _a.replace(/[^a-z0-9-_.]/gi, "-").replace(/-{2,}/gi, "-"),
                type: t,
                content: btoa(b)
              });
            }))
          ).then((r) => {
            w.pub(Message.uploadSubmit, r);
            files = [];
            ux.showLoading(false);
            ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=list-files]").empty();
            dialog.fadeOut();
          });
        } else {
          w.pub(Message.uploadCancel);
          dialog.fadeOut();
        }
      }).on("click", "[data-rel=button-cancel]", function() {
        let dialog = $(this).parents("[data-rel=dialog][data-dialog=file]");
        let field = dialog.find("input[type=file]");
        w.pub(Message.uploadCancel);
        files = [];
        dialog.fadeOut();
        field.val("");
        ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=list-files]").empty();
      }).removeClass("hidden");
      let readFile = (file) => new Promise((resolve) => {
        let reader = new FileReader();
        reader.addEventListener("load", function() {
          resolve(reader.result);
        }, false);
        if (file) {
          reader.readAsBinaryString(file);
        }
      });
      let showTypes = (t) => {
        let el = ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=candidate-file-type]").empty().append(t == null ? void 0 : t.map((i) => `<option value="${i.siteCandidateFileTypeID}">${i.candidateFileType}</option>`));
        if ((t == null ? void 0 : t.length) > 1) {
          el.parent().show();
        }
      };
      let fileEl = (f) => $(`
            <article class="item-file">
                <span class="text">${f.name || "(unknown)"}</span>
                <button class="action-remove" data-rel="action-remove"><span class="text">X</span></button>
            </article>
        `);
      let showFiles = (u) => {
        if (!data.inEditor && !u) return Promise.resolve();
        return (data.inEditor && Promise.resolve(JSON.parse('{"response":{"items":[{"data": {"candidateFileID": "e5c290f3-5e28-456a-b00f-0686a1b28731","candidateFileName": "my-test-file.pdf","siteCandidateFileTypeID": "80743118-14f6-42be-9441-4a12c2d2af8d"}}]}}')) || shazamme.site().then(
          (s) => shazamme.submit({
            "action": "Get Candidate Files",
            "candidateID": u.candidateID,
            "siteID": s.siteID
          })
        )).then((f) => {
          var _a;
          const docs = (((_a = f == null ? void 0 : f.response) == null ? void 0 : _a.items) || []).map((i) => i.data).filter((v, i, a) => !v.checkSum || a.indexOf(a.find((x) => x.checkSum === v.checkSum)) === i);
          if (u == null ? void 0 : u.cVFileContent) {
            docs.push({
              candidateID: u.candidateID,
              candidateFileName: u.cVFileName,
              candidateFileContent: u.cVFileContent,
              siteCandidateFileTypeID: data.config.resumeFileType,
              candidateFileID: "resume"
            });
          }
          if (u == null ? void 0 : u.coverLetterContent) {
            docs.push({
              candidateID: u.candidateID,
              candidateFileName: u.coverLetterFileName,
              candidateFileContent: u.coverLetterContent,
              siteCandidateFileTypeID: data.config.coverLetterFileType,
              candidateFileID: "cover"
            });
          }
          ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=candidate-file-type]").on("change", function() {
            const t = $(this).val();
            ux.el.find("[data-rel=candidate-file-collection]").empty().append(
              docs.filter((i) => data.inEditor || i.siteCandidateFileTypeID === t).map((i) => $(`
                                    <button class="item-file" title="${data.config.selectFile || "Select file"}" data-id="${i.candidateFileID}" data-name="${i.candidateFileName}">
                                        <span class="text">${i.candidateFileName}</span>
                                    </button>
                                `))
            ).off("click").on("click", ".item-file", function() {
              let el = $(this);
              let id = el.attr("data-id");
              if (data.inEditor) {
                ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=list-files]").empty();
                el.parents("[data-rel=dialog][data-dialog=file]").fadeOut();
                return;
              }
              ux.showLoading();
              const selected = (b64) => {
                w.pub(Message.uploadSubmit, [{
                  id,
                  name: el.attr("data-name"),
                  type: t,
                  content: b64,
                  isExisting: true
                }]);
                files = [];
                ux.showLoading(false);
                ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=list-files]").empty();
                el.parents("[data-rel=dialog][data-dialog=file]").fadeOut();
              };
              if (id === "resume") {
                selected(u == null ? void 0 : u.cVFileContent);
                return;
              }
              if (id === "cover") {
                selected(u == null ? void 0 : u.coverLetterContent);
                return;
              }
              shazamme.site().then((s) => $.get(`${s.documentUri}/${t}/${id}?mode=b64`)).then((b64) => {
                selected(b64);
              }).catch((ex) => {
                w.ex("error retrieving candidate file", ex);
                ux.showLoading(false);
                ux.el.find("[data-rel=dialog][data-dialog=file] [data-rel=list-files]").empty();
                el.parents("[data-rel=dialog][data-dialog=file]").fadeOut();
              });
            });
          }).trigger("change");
          if (docs.length > 0) {
            ux.el.find("[data-rel=dialog][data-dialog=file] .tab-bar").removeClass("hidden").on("click", "[data-rel=tab]", function() {
              let tab = $(this);
              ux.el.find(".tab-bar [data-rel=tab]").removeClass("active");
              tab.addClass("active");
              ux.el.find(`[data-rel=tab]`).hide();
              ux.el.find(`button[data-rel=tab], [data-rel=tab][data-tab=${tab.attr("data-tab")}]`).show().removeClass("hidden");
            }).find("[data-rel=tab]").first().trigger("click");
          }
          return Promise.resolve();
        });
      };
      shazamme.site().then(
        (s) => shazamme.submit({
          "action": "Get Candidate File Types",
          "siteID": s.siteID,
          "language": data.locale
        })
      ).then((t) => {
        defaultTypes = t.response.items || [];
        shazamme.bag("site-config-file-type", defaultTypes);
      });
    };
    const enableIconPicker = (w) => {
      if (this._iconPicker) {
        return;
      }
      this._iconPicker = 1;
      let search = (s, q) => {
        $.ajax({
          url: "https://api.fontawesome.com",
          type: "POST",
          data: {
            query: `query { search (query: "${q}", first: 10, version: "6.x") { id, label, unicode } }`
          }
        }).then((r) => {
          var _a, _b;
          ux.el.find("[data-rel=icon-list]").empty().append(
            (_b = (_a = r == null ? void 0 : r.data) == null ? void 0 : _a.search) == null ? void 0 : _b.map((i) => `<i class="${s} fa-${i.id}" title="${i.label}" data-id="${i.id}" data-code="${i.unicode}" data-set="${s}" />`)
          );
        });
      };
      w.sub(Message.iconPicker, () => {
        ux.el.find("[data-rel=icon-list]").empty().on("click", "i", function() {
          let icon = $(this);
          w.pub(Message.iconChanged, {
            id: icon.attr("data-id"),
            code: icon.attr("data-code"),
            set: icon.attr("data-set")
          });
          ux.el.find("[data-rel=icon-search]").off("keyup");
          ux.el.find("[data-rel=icon-list]").off("click");
          ux.el.find("[data-rel=dialog][data-dialog=icons]").fadeOut();
        });
        ux.el.find("[data-rel=icon-search]").val("").on("keyup", function() {
          if (this._debounce) {
            clearTimeout(this._debounce);
          }
          let value = $(this).val().trim();
          if (value.length < 3) {
            return;
          }
          this._debounce = setTimeout(function() {
            search(ux.el.find("[data-rel=icon-set]").val(), value);
          }, 2e3);
        });
        ux.el.find("[data-rel=icon-set]").on("change", function() {
          let s = $(this).val();
          ux.el.find("[data-rel=icon-list] i").each((_, i) => {
            let icon = $(i);
            i.className = `${s} fa-${icon.attr("data-id")}`;
            icon.attr("data-set", s);
          });
        });
        ux.el.find("[data-rel=dialog][data-dialog=icons] [data-rel=button-cancel]").on("click", function() {
          ux.el.find("[data-rel=dialog][data-dialog=icons]").fadeOut();
          ux.el.find("[data-rel=icon-search]").off("keyup");
          ux.el.find("[data-rel=icon-list]").off("click");
          w.pub(Message.iconCancelled);
        });
        ux.el.find("[data-rel=dialog][data-dialog=icons]").css({
          display: "block",
          opacity: 100
        }).removeClass("hidden").fadeIn();
      });
    };
    const loadingDialog = () => {
      let el = $(`
        <div class="dialog shazamme-dialog loading" data-rel="dialog" data-dialog="loading">
            <div class="dialog-content">
                <p class="title">${data.config.loadingDialogTitle}</p>

                <img src="${data.config.loadingDialogImage}" />
            </div>
        </div>
    `).copyCSS(_loadingDialogT, null, ["display"]);
      el.find(".dialog-content .title").copyCSS(_loadingDialogT == null ? void 0 : _loadingDialogT.find(".dialog-content .title"));
      el.find(".dialog-content").copyCSS(_loadingDialogT == null ? void 0 : _loadingDialogT.find(".dialog-content"));
      if (!_userEngaged && !data.inEditor) {
        el.css("display", "none");
      }
      return el;
    };
    const alertDialog = (o) => {
      let el = $(`
        <div class="dialog shazamme-dialog alert" data-rel="dialog" data-dialog="alert">
            <div class="dialog-content">
                <p class="title">${(o == null ? void 0 : o.title) || "Alert"}</p>
                <div class="message">${(o == null ? void 0 : o.message) || ""}</div>

                <div class="dialog-buttons">
                    <button class="button-main" data-rel="action-close"><span class="text">${(o == null ? void 0 : o.buttonText) || "OK"}</span></button>
                </div>
            </div>
        </div>
    `).copyCSS(_alertDialogT, null, ["display"]).on("click", "[data-rel=action-close]", function() {
        try {
          o == null ? void 0 : o.onClose();
        } catch (e) {
        }
        $(this).parents("[data-dialog=alert]").remove();
      });
      el.find(".dialog-content").copyCSS(_alertDialogT == null ? void 0 : _alertDialogT.find(".dialog-content"));
      el.find(".dialog-content .title").copyCSS(_alertDialogT == null ? void 0 : _alertDialogT.find(".dialog-content .title"));
      el.find(".dialog-content .message").copyCSS(_alertDialogT == null ? void 0 : _alertDialogT.find(".dialog-content .message"));
      el.find(".dialog-content .button-main").copyCSS(_alertDialogT == null ? void 0 : _alertDialogT.find(".dialog-content .button-main"));
      const _box = el.find(".dialog-content")[0];
      if (_box) {
        _box.style.setProperty("border-radius", "12px", "important");
        _box.style.setProperty("overflow", "hidden", "important");
      }
      el.find(".button-main").each((_, b) => b.style.setProperty("border-radius", "5px", "important"));
      return el;
    };
    const toast = (m, t = 2500) => new Promise((res, rej) => {
      let el = $(".shazamme-toast:gt(0)");
      if (el.length === 0) {
        el = $(`
            <div class="shazamme-toast" style="opacity: 0;">
                <span class="text"></span>
                <button class="close"><span class="text">X</span></button>
            </div>
        `).copyCSS(_toastT, null, ["display", "opacity"]).on("click", ".close", function() {
          clearTimeout(_toastTimeout);
          show(_toast.shift());
        }).appendTo($("body"));
      }
      const show = (t2) => {
        if (t2) {
          el.css({
            opacity: 100
          }).find(".text").first().text(t2.message);
          _toastTimeout = setTimeout(() => {
            show(_toast.shift());
          }, t2.to);
        } else {
          _toastTimeout = void 0;
          el.css({
            opacity: 0
          });
          setTimeout(() => el.remove(), 2e3);
        }
      };
      if (_toastTimeout) {
        _toast.push({
          message: m,
          to: t
        });
      } else {
        show({
          message: m,
          to: t
        });
      }
    });
    const PageFix = {
      trackPx: 6,
      centreTolerancePx: 4,
      labelGapPx: 8,
      stickyMaxWidth: "(max-width: 767px)",
      stickyClass: "sz-sticky-apply",
      stickyRetryMs: 500,
      stickyRetries: 40,
      stickyZ: 9998,
      settleMs: 100,
      watchSelector: ".control-salary-slider, input[type=checkbox]"
    };
    const centreOf = (r) => r.top + r.height / 2;
    const centredLabels = /* @__PURE__ */ new WeakSet();
    function thinSalaryTracks(root = document) {
      root.querySelectorAll(".control-salary-slider .slider").forEach((slider) => {
        const inputs = Array.from(slider.querySelectorAll("input[type=range]"));
        inputs.forEach((input) => {
          ["padding-block", "background-clip", "box-sizing"].forEach((p) => input.style.removeProperty(p));
        });
        const tall = inputs.filter((i) => i.getBoundingClientRect().height > PageFix.trackPx * 2);
        tall.forEach((input) => {
          const pad = (input.getBoundingClientRect().height - PageFix.trackPx) / 2;
          input.style.setProperty("box-sizing", "border-box");
          input.style.setProperty("padding-block", `${pad}px`);
          input.style.setProperty("background-clip", "content-box");
        });
        const bar = slider.querySelector(".section-color");
        const first = tall[0];
        if (bar && first && getComputedStyle(bar).position === "absolute" && bar.offsetParent === slider) {
          const box = first.getBoundingClientRect();
          const barBox = bar.getBoundingClientRect();
          if (Math.abs(centreOf(barBox) - centreOf(box)) > PageFix.centreTolerancePx / 2) {
            bar.style.setProperty("top", `${(box.height - barBox.height) / 2}px`);
          }
        }
      });
    }
    function centreCheckboxLabels(root = document) {
      const off = [];
      root.querySelectorAll(".dmCustomWidget label > input[type=checkbox]").forEach((box) => {
        const label = box.parentElement;
        if (centredLabels.has(label) || label.children.length !== 1) return;
        const text = document.createRange();
        text.selectNodeContents(label);
        const lines = Array.from(text.getClientRects()).filter((r) => r.width > 0 && r.height > 0 && r.height < box.getBoundingClientRect().height);
        if (lines.length !== 1 || Math.abs(centreOf(lines[0]) - centreOf(box.getBoundingClientRect())) <= PageFix.centreTolerancePx) return;
        off.push(label);
      });
      off.forEach((label) => {
        centredLabels.add(label);
        label.style.setProperty("display", getComputedStyle(label).display.startsWith("inline") ? "inline-flex" : "flex");
        label.style.setProperty("align-items", "center");
        label.style.setProperty("gap", `${PageFix.labelGapPx}px`);
      });
    }
    function installStickyApply() {
      var _a, _b;
      if (!document.querySelector(`.${PageFix.stickyClass}`) || typeof IntersectionObserver === "undefined") return;
      const phone = (_a = window.matchMedia) == null ? void 0 : _a.call(window, PageFix.stickyMaxWidth);
      const onScreen = /* @__PURE__ */ new Map();
      let attempts = 0;
      let bar = null;
      let button = null;
      let observer = null;
      let inlinePadding = null;
      let timer = null;
      const sources = () => Array.from(document.querySelectorAll(`.${PageFix.stickyClass}`)).map((host) => host.matches("a, button, [href]") ? host : host.querySelector("a, button, [href]")).filter((el) => el && el.getClientRects().length > 0);
      const modalOpen = () => !!document.querySelector("[aria-modal=true], dialog[open]");
      const refresh = () => {
        if (!bar) return;
        const live = sources();
        const showing = live.length > 0 && !live.some((el) => onScreen.get(el)) && !modalOpen();
        if (live.length === 0) {
          remove();
          start();
          return;
        }
        button.textContent = (live[0].textContent || "").trim();
        bar.style.setProperty("display", showing ? "block" : "none");
        if (showing && inlinePadding === null) {
          inlinePadding = document.body.style.paddingBottom;
          document.body.style.setProperty("padding-bottom", `calc(${getComputedStyle(document.body).paddingBottom} + ${bar.offsetHeight}px)`);
        } else if (!showing && inlinePadding !== null) {
          document.body.style.paddingBottom = inlinePadding;
          inlinePadding = null;
        }
      };
      const remove = () => {
        observer == null ? void 0 : observer.disconnect();
        observer = null;
        bar == null ? void 0 : bar.remove();
        bar = null;
        button = null;
        onScreen.clear();
        if (inlinePadding !== null) {
          document.body.style.paddingBottom = inlinePadding;
          inlinePadding = null;
        }
      };
      const style = (el) => {
        const css = getComputedStyle(el);
        const solid = /rgba?\(.*,\s*0\)$/.test(css.backgroundColor) || css.backgroundColor === "transparent" || css.backgroundImage !== "none";
        return [
          "width:100%",
          "min-height:48px",
          "cursor:pointer",
          "box-sizing:border-box",
          `background:${solid ? "#1a1a1a" : css.backgroundColor}`,
          `color:${solid ? "#fff" : css.color}`,
          `border:${solid ? "0" : css.border}`,
          `border-radius:${css.borderRadius}`,
          `font-family:${css.fontFamily}`,
          `font-size:${css.fontSize}`,
          `font-weight:${css.fontWeight}`,
          `line-height:${css.lineHeight}`,
          `text-transform:${css.textTransform}`,
          `letter-spacing:${css.letterSpacing}`
        ].join(";");
      };
      const build = (live) => {
        if (!document.getElementById("shz-sticky-apply-style")) {
          const sheet = document.createElement("style");
          sheet.id = "shz-sticky-apply-style";
          sheet.textContent = "[data-rel=sticky-apply] button:focus-visible{outline:3px solid currentColor;outline-offset:3px}";
          document.head.appendChild(sheet);
        }
        bar = document.createElement("div");
        bar.setAttribute("data-rel", "sticky-apply");
        bar.style.cssText = `position:fixed;left:0;right:0;bottom:0;z-index:${PageFix.stickyZ};display:none;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;box-shadow:0 -2px 12px rgba(0,0,0,.18);box-sizing:border-box`;
        button = document.createElement("button");
        button.type = "button";
        button.style.cssText = style(live[0]);
        button.textContent = (live[0].textContent || "").trim();
        button.addEventListener("click", () => (sources()[0] || live[0]).click());
        bar.appendChild(button);
        document.body.appendChild(bar);
        observer = new IntersectionObserver((entries) => {
          entries.forEach((e) => onScreen.set(e.target, e.isIntersecting));
          refresh();
        });
        live.forEach((el) => observer.observe(el));
      };
      const start = () => {
        clearTimeout(timer);
        if (!(phone == null ? void 0 : phone.matches) || bar) return;
        const live = sources();
        if (live.length > 0) {
          build(live);
        } else if (++attempts < PageFix.stickyRetries) {
          timer = setTimeout(start, PageFix.stickyRetryMs);
        }
      };
      (_b = phone == null ? void 0 : phone.addEventListener) == null ? void 0 : _b.call(phone, "change", () => {
        remove();
        attempts = 0;
        start();
      });
      start();
    }
    function installPageFixes() {
      if (window.__szPageFixes) return;
      window.__szPageFixes = true;
      const run = () => {
        if (!document.querySelector(PageFix.watchSelector)) return;
        thinSalaryTracks();
        centreCheckboxLabels();
      };
      installStickyApply();
      let queued = false;
      const again = () => {
        if (queued) return;
        queued = true;
        setTimeout(() => {
          queued = false;
          run();
        }, PageFix.settleMs);
      };
      const brings = (n) => n.nodeType === 1 && (n.matches(PageFix.watchSelector) || !!n.querySelector(PageFix.watchSelector));
      new MutationObserver((records) => {
        if (records.some((r) => Array.from(r.addedNodes).some(brings))) again();
      }).observe(document.body, { childList: true, subtree: true });
      window.addEventListener("resize", again);
      window.addEventListener("orientationchange", again);
      document.addEventListener("click", again);
      run();
    }
    let main = (w) => {
      if (!data.inEditor) installPageFixes();
      delete this._fileUploads;
      delete this._iconPicker;
      if (data.inEditor) {
        ux.el.find(".editor-only").removeClass("hidden").show();
        ux.el.find("button[data-rel=editor-message]").on("click", function() {
          let b = $(this);
          w.pub(b.attr("data-editor-message"));
        });
        ux.el.find("[data-rel=button-show-tools]").on("click", function() {
          ux.el.find(".site-configuration-toolbar").toggle().removeClass("hidden");
        });
        enableFileUploads(w);
        enableIconPicker(w);
        ux.el.find("[data-hide-message]").each((_, i) => {
          let el = $(i);
          shazamme.sub(el.attr("data-hide-message"), () => el.hide());
        });
        shazamme.site().then((s) => {
          ux.el.find("[data-info-site-id]").text(s.siteID).on("click", function() {
            navigator.clipboard.writeText(s.siteID).then(() => {
              toast("Site ID copied to clipboard");
            });
          });
        });
      }
      _alertDialogT = alertDialog().appendTo(ux.el).hide();
      _loadingDialogT = loadingDialog().appendTo(ux.el).hide();
      toast("", 300);
      _toastT = $(".shazamme-toast").css({
        opacity: 0
      }).clone().appendTo(ux.el).hide();
      const rootPath = (v) => /^([a-z][a-z0-9+.-]*:)?\/\//i.test(v) ? v : ("/" + v).replace(/^\/+/, "/");
      const toPath = (p, d) => {
        if ((p == null ? void 0 : p.type) === "dynamic_page") {
          let seg = p.href.split("/");
          seg.splice(-1, 1);
          let joined = seg.join("/");
          return joined ? rootPath(joined) : d;
        }
        return (p == null ? void 0 : p.href) ? rootPath(p.href) : d;
      };
      data.config.pathHome = toPath(data.config.pathHome, "/");
      data.config.pathLogin = toPath(data.config.pathLogin, "/login");
      data.config.pathAlerts = toPath(data.config.pathAlerts, "/job-alerts");
      data.config.pathRegister = toPath(data.config.pathRegister, "/register");
      data.config.pathDashboard = toPath(data.config.pathDashboard, "/dashboard");
      data.config.pathJobResults = toPath(data.config.pathJobResults, "/job-results");
      data.config.pathJobDetails = toPath(data.config.pathJobDetails, "/job-details");
      data.config.pathJobApply = toPath(data.config.pathJobApply, "/job-application");
      data.config.pathThankYou = toPath(data.config.pathThankYou, "/thank-you");
      data.config.pathVerify = toPath(data.config.pathVerify, "/forgot-password");
      data.config.pathPasswordReset = toPath(data.config.pathPasswordReset, "/forgot-password");
      if (data.config.jobFieldMap) {
        let m = data.config.jobFieldMap.filter((i) => i.jobFieldFrom && i.jobFieldTo).map((i) => `${i.jobFieldFrom}-${i.jobFieldTo}`);
        data.config.jobFieldMap = m.join(",");
      }
      for (let c in data.config) {
        shazamme.bag(`_site:${c}`, data.config[c]);
      }
      shazamme.bag("site-config", {
        configuration: data.config,
        message: Message,
        loadingDialog,
        alertDialog,
        toast
      });
      w.sub(Message.uploadSupport, () => {
        enableFileUploads(w);
      });
      w.sub(Message.addTool, (el) => {
        if (!el) {
          return;
        }
        ux.el.find(`.site-configuration-toolbar [data-config=${el.attr("data-config")}]`).remove();
        ux.el.find(".site-configuration-toolbar [data-rel=external-tool]").append($(el).addClass("button-config"));
      });
      w.sub(Message.loadingShow, () => {
        if (!_userEngaged && !data.inEditor) {
          return;
        }
        let dialog = ux.el.find("[data-rel=dialog][data-dialog=loading]:gt(0)");
        if (dialog.length > 0) {
          dialog.remove();
        }
        if (dialog.length === 0 || !data.inEditor) {
          ux.el.append(loadingDialog());
        }
      });
      w.sub(Message.loadingHide, () => {
        ux.el.find("[data-rel=dialog][data-dialog=loading]:gt(0)").remove();
      });
      w.sub(Message.alertShow, (m) => {
        let dialog = ux.el.find("[data-rel=dialog][data-dialog=alert]:gt(0)");
        if (dialog.length > 0) {
          dialog.remove();
        }
        if (dialog.length === 0 || !data.inEditor) {
          if (data.inEditor) {
            m = {
              title: "Test Alert",
              message: "This is a test alert"
            };
          }
          ux.el.append(alertDialog(m));
        }
      });
      w.sub(Message.toast, (m) => {
        if (data.inEditor) {
          toast("This is a toast message", 1e4);
        } else {
          toast((m == null ? void 0 : m.message) || "", (m == null ? void 0 : m.timeout) || 2500);
        }
      });
      w.pub(Message.ready, {}, true);
      shazamme.bag(Message.ready, true);
    };
    ux.el.addClass("site-config").children(":first").show();
    ux.loadScript("https://sdk.shazamme.io/js/shazamme-1.0.2.min.js").then(() => shazamme.ready(data.siteId, data.page)).then(() => shazamme.script("https://sdk.shazamme.io/js/plugin/jquery-copycss/jquery.copycss.min.js")).then(() => {
      main(shazamme.register("site-config", data));
    });
    if (data.inEditor) {
      let handle = ux.el.find(".draggable");
      if (handle.draggable) {
        handle.draggable({ handle: ".drag-handle" });
      } else {
        ux.loadScript("https://code.jquery.com/ui/1.13.2/jquery-ui.js").then(() => {
          ux.el.find(".draggable").draggable({ handle: ".drag-handle" });
        });
      }
    }
  }
  return __toCommonJS(site_config_index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["site-config"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
