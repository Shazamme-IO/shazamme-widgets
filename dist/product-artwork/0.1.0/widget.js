/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build a475682d3f1a. Registers window.ShazammeWidget["<name>"].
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

  // widgets/product-artwork/index.ts
  var index_exports = {};
  __export(index_exports, {
    LAYOUTS: () => LAYOUTS,
    THEMES: () => THEMES,
    artworkHtml: () => artworkHtml,
    default: () => productArtwork,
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

  // widgets/product-artwork/artworks.ts
  var ARTWORKS = {
    "crm-workspace": {
      "label": "CRM mock (marketing workspace and phone)",
      "kind": "atelier",
      "tone": "atelier-marketing",
      "night": false,
      "vars": "--tint:#42092c;--tone:#f621a4",
      "image": "",
      "texts": [
        "Marketing workspace",
        "Campaigns",
        "Contacts",
        "Workflows",
        "Messages",
        "Reporting",
        "Candidate reactivation",
        "Connect your database to relevant campaigns",
        "ATS activity",
        "\u2192",
        "Email",
        "\u2192",
        "SMS",
        "Candidate segment",
        "Selected",
        "Follow-up sequence",
        "Configured",
        "Campaign responses",
        "Review",
        "Talent conversation",
        "Hi! Are you open to your next opportunity?",
        "Yes, I'd love to hear more.",
        "Let's find the right role.",
        "Write a message\u2026",
        "Illustrative campaign experience"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><div class="scene-shadow"></div><div class="campaign-window"><div class="window-top"><i></i><i></i><i></i><b>\u27E60\u27E7</b></div><div class="workspace"><div class="sidebar"><strong>\u27E61\u27E7</strong><span>\u27E62\u27E7</span><span>\u27E63\u27E7</span><span>\u27E64\u27E7</span><span>\u27E65\u27E7</span></div><div class="board"><div class="board-title">\u27E66\u27E7</div><div class="board-sub">\u27E67\u27E7</div><div class="flowline"><span>\u27E68\u27E7</span><b>\u27E69\u27E7</b><span>\u27E610\u27E7</span><b>\u27E611\u27E7</b><span>\u27E612\u27E7</span></div><div class="list-row">\u27E613\u27E7<strong>\u27E614\u27E7</strong></div><div class="list-row">\u27E615\u27E7<strong>\u27E616\u27E7</strong></div><div class="list-row">\u27E617\u27E7<strong>\u27E618\u27E7</strong></div></div></div></div><div class="phone"><div class="phone-title">\u27E619\u27E7</div><div class="message">\u27E620\u27E7</div><div class="message answer">\u27E621\u27E7</div><div class="message">\u27E622\u27E7</div><div class="reply">\u27E623\u27E7</div></div></div><span class="art-credit">\u27E624\u27E7</span></div>'
    },
    "analytics-chart": {
      "label": "3D chart (source to outcome)",
      "kind": "atelier",
      "tone": "atelier-analytics",
      "night": true,
      "vars": "--tint:#16412a;--tone:#63c450",
      "image": "",
      "texts": [
        "Source to outcome",
        "Track interviews, hires and placements",
        "Concept visual \xB7 no actual performance data"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><div class="analytics-figure"><svg aria-hidden="true" viewBox="0 0 560 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="barfront" x1="0" x2="1" y1="1" y2="0"><stop stop-color="#173c29"></stop><stop offset="1" stop-color="#69d96d"></stop></linearGradient><linearGradient id="barside" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#b6ff9f"></stop><stop offset="1" stop-color="#205f3e"></stop></linearGradient><linearGradient id="glowline"><stop stop-color="#56c96f"></stop><stop offset="1" stop-color="#c3fca7"></stop></linearGradient><filter id="glow"><feGaussianBlur result="b" stdDeviation="4"></feGaussianBlur><feMerge><feMergeNode in="b"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge></filter></defs><g fill="none" stroke="#9ad5a3" stroke-opacity=".14"><path d="M63 213 L388 213 L500 151"></path><path d="M63 225 L388 225 L500 163"></path><path d="M63 237 L388 237 L500 175"></path><path d="M63 249 L388 249 L500 187"></path><path d="M63 261 L388 261 L500 199"></path><path d="M64 261 l110 -62"></path><path d="M109 261 l110 -62"></path><path d="M154 261 l110 -62"></path><path d="M199 261 l110 -62"></path><path d="M244 261 l110 -62"></path><path d="M289 261 l110 -62"></path><path d="M334 261 l110 -62"></path><path d="M379 261 l110 -62"></path></g><g><path d="M85 177 h33 v51 h-33z" fill="url(#barfront)" stroke="#a7f3ad" stroke-opacity=".34"></path><path d="M118 177 l15 -10 v51 l-15 10z" fill="url(#barside)" stroke="#8bd599" stroke-opacity=".4"></path><path d="M85 177 l15 -10 h33 l-15 10z" fill="#c1ffac" stroke="#d9ffd0" stroke-opacity=".6"></path></g><g><path d="M140 142 h33 v83 h-33z" fill="url(#barfront)" stroke="#a7f3ad" stroke-opacity=".34"></path><path d="M173 142 l15 -10 v83 l-15 10z" fill="url(#barside)" stroke="#8bd599" stroke-opacity=".4"></path><path d="M140 142 l15 -10 h33 l-15 10z" fill="#c1ffac" stroke="#d9ffd0" stroke-opacity=".6"></path></g><g><path d="M195 158 h33 v64 h-33z" fill="url(#barfront)" stroke="#a7f3ad" stroke-opacity=".34"></path><path d="M228 158 l15 -10 v64 l-15 10z" fill="url(#barside)" stroke="#8bd599" stroke-opacity=".4"></path><path d="M195 158 l15 -10 h33 l-15 10z" fill="#c1ffac" stroke="#d9ffd0" stroke-opacity=".6"></path></g><g><path d="M250 104 h33 v115 h-33z" fill="url(#barfront)" stroke="#a7f3ad" stroke-opacity=".34"></path><path d="M283 104 l15 -10 v115 l-15 10z" fill="url(#barside)" stroke="#8bd599" stroke-opacity=".4"></path><path d="M250 104 l15 -10 h33 l-15 10z" fill="#c1ffac" stroke="#d9ffd0" stroke-opacity=".6"></path></g><g><path d="M305 111 h33 v105 h-33z" fill="url(#barfront)" stroke="#a7f3ad" stroke-opacity=".34"></path><path d="M338 111 l15 -10 v105 l-15 10z" fill="url(#barside)" stroke="#8bd599" stroke-opacity=".4"></path><path d="M305 111 l15 -10 h33 l-15 10z" fill="#c1ffac" stroke="#d9ffd0" stroke-opacity=".6"></path></g><g><path d="M360 66 h33 v147 h-33z" fill="url(#barfront)" stroke="#a7f3ad" stroke-opacity=".34"></path><path d="M393 66 l15 -10 v147 l-15 10z" fill="url(#barside)" stroke="#8bd599" stroke-opacity=".4"></path><path d="M360 66 l15 -10 h33 l-15 10z" fill="#c1ffac" stroke="#d9ffd0" stroke-opacity=".6"></path></g><g><path d="M415 34 h33 v176 h-33z" fill="url(#barfront)" stroke="#a7f3ad" stroke-opacity=".34"></path><path d="M448 34 l15 -10 v176 l-15 10z" fill="url(#barside)" stroke="#8bd599" stroke-opacity=".4"></path><path d="M415 34 l15 -10 h33 l-15 10z" fill="#c1ffac" stroke="#d9ffd0" stroke-opacity=".6"></path></g><path d="M102 152 C145 120 178 144 212 115 S271 120 306 85 S370 80 435 36" fill="none" filter="url(#glow)" stroke="url(#glowline)" stroke-width="2.5"></path><circle cx="435" cy="36" fill="#e4ffd4" filter="url(#glow)" r="5"></circle></svg></div><div class="analytics-caption"><b>\u27E60\u27E7</b>\u27E61\u27E7</div></div><span class="art-credit">\u27E62\u27E7</span></div>'
    },
    "websites-photo": {
      "label": "Website designs photo",
      "kind": "atelier",
      "tone": "atelier-websites",
      "night": false,
      "vars": "--tint:#fff7fb;--tone:#f621a4",
      "image": "https://irp.cdn-website.com/aa27d590/dms3rep/multi/spatial.webp",
      "texts": [
        "Design concept \xB7 explore actual customer sites in Our work"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><img alt="" class="art-photo" src="\u27E6IMG\u27E7"></div><span class="art-credit">\u27E60\u27E7</span></div>'
    },
    "career-photo": {
      "label": "Career site designs photo",
      "kind": "atelier",
      "tone": "atelier-career",
      "night": false,
      "vars": "--tint:#dfece8;--tone:#008b70",
      "image": "https://irp.cdn-website.com/aa27d590/dms3rep/multi/career-atelier.webp",
      "texts": [
        "Design concept \xB7 explore actual customer sites in Our work"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><img alt="" class="art-photo" src="\u27E6IMG\u27E7"></div><span class="art-credit">\u27E60\u27E7</span></div>'
    },
    "ats-orbit": {
      "label": "ATS orbit (48+ platforms)",
      "kind": "atelier",
      "tone": "atelier-integrations",
      "night": true,
      "vars": "--tint:#12354d;--tone:#0097ff",
      "image": "",
      "texts": [
        "48+",
        "ATS platforms",
        "Workday",
        "Bullhorn",
        "JobAdder",
        "Salesforce",
        "Loxo",
        "Illustrative integration architecture \xB7 capabilities vary by ATS"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><div class="ats-orbit"></div><div class="ats-core"><div><b>\u27E60\u27E7</b>\u27E61\u27E7</div></div><div class="ats-name" style="top:12%;left:9%">\u27E62\u27E7</div><div class="ats-name" style="top:11%;right:9%">\u27E63\u27E7</div><div class="ats-name" style="bottom:20%;left:5%">\u27E64\u27E7</div><div class="ats-name" style="bottom:19%;right:5%">\u27E65\u27E7</div><div class="ats-name" style="bottom:8%;left:43%">\u27E66\u27E7</div></div><span class="art-credit">\u27E67\u27E7</span></div>'
    },
    "mcp-workspace": {
      "label": "MCP workspace (website preview and prompt)",
      "kind": "atelier",
      "tone": "atelier-mcp",
      "night": true,
      "vars": "--tint:#351c45;--tone:#f621a4",
      "image": "",
      "texts": [
        "Website preview",
        "CONNECTED AI ASSISTANT",
        "Create a landing page with relevant live jobs.",
        "Authorised website workflow",
        "Illustrative MCP workflow"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><div class="mcp-screen"><div class="window-top">\u27E60\u27E7</div><img alt="" src="\u27E6IMG\u27E7"></div><div class="mcp-prompt"><small>\u27E61\u27E7</small><strong>\u27E62\u27E7</strong><div class="prompt-status">\u27E63\u27E7</div></div></div><span class="art-credit">\u27E64\u27E7</span></div>'
    },
    "chat-phone": {
      "label": "Chat phone (candidate conversation)",
      "kind": "atelier",
      "tone": "atelier-agents",
      "night": false,
      "vars": "--tint:#261449;--tone:#9a35d8",
      "image": "",
      "texts": [
        "Recruitment assistant",
        "Hello! How can I help?",
        "I'm looking for engineering roles.",
        "Tell me your preferred location.",
        "Type a message\u2026",
        "Find relevant opportunities.",
        "Connect with the right team.",
        "Illustrative candidate conversation"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><div class="scene-shadow"></div><div class="phone"><div class="phone-title">\u27E60\u27E7</div><div class="message">\u27E61\u27E7</div><div class="message answer">\u27E62\u27E7</div><div class="message">\u27E63\u27E7</div><div class="reply">\u27E64\u27E7</div></div><div class="speech left">\u27E65\u27E7</div><div class="speech right">\u27E66\u27E7</div></div><span class="art-credit">\u27E67\u27E7</span></div>'
    },
    "reference-report": {
      "label": "Reference report",
      "kind": "atelier",
      "tone": "atelier-reference",
      "night": false,
      "vars": "--tint:#e6e5ee;--tone:#8a35d8",
      "image": "",
      "texts": [
        "Reference report",
        "\u2713 Questionnaire responses",
        "\u2713 Reference details",
        "\u2713 Structured report",
        "\u2713",
        "Illustrative reference checking report"
      ],
      "html": '<div aria-hidden="true" class="atelier-art"><div class="scene"><div class="scene-shadow"></div><div class="report-sheet back"></div><div class="report-sheet"><div class="report-top">\u27E60\u27E7</div><div class="report-line"></div><div class="report-line short"></div><div class="report-list"><div>\u27E61\u27E7</div><div>\u27E62\u27E7</div><div>\u27E63\u27E7</div></div><div class="report-line"></div><div class="report-line short"></div></div><div class="report-seal">\u27E64\u27E7</div></div><span class="art-credit">\u27E65\u27E7</span></div>'
    },
    "sig-shoutlab-1": {
      "label": "Signature: shoutlab 1 (channel, channel-core)",
      "kind": "sig",
      "tone": "atelier-marketing",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "\u2709",
        "Email",
        "\u2022\u2022\u2022",
        "SMS",
        "\u25D4",
        "WhatsApp",
        "\u2197",
        "Social",
        "One",
        "audience.",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-channel-orbit"></div><div class="sig-channel c1"><span>\u27E60\u27E7</span><b>\u27E61\u27E7</b></div><div class="sig-channel c2"><span>\u27E62\u27E7</span><b>\u27E63\u27E7</b></div><div class="sig-channel c3"><span>\u27E64\u27E7</span><b>\u27E65\u27E7</b></div><div class="sig-channel c4"><span>\u27E66\u27E7</span><b>\u27E67\u27E7</b></div><div class="sig-channel-core">\u27E68\u27E7<br>\u27E69\u27E7</div></div><span class="sig-concept">\u27E610\u27E7</span></div>'
    },
    "sig-shoutlab-2": {
      "label": "Signature: shoutlab 2 (flow, stage)",
      "kind": "sig",
      "tone": "atelier-marketing",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Discover",
        "Engage",
        "Connect",
        "Outcome",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><svg aria-hidden="true" class="sig-flow" viewBox="0 0 480 240" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sig-flow-grad"><stop stop-color="#f621a4"></stop><stop offset=".5" stop-color="#9a35d8"></stop><stop offset="1" stop-color="#63c450"></stop></linearGradient></defs><path d="M36 180 C100 180 89 70 172 70 S240 170 302 135 S355 34 444 34" fill="none" stroke="url(#sig-flow-grad)" stroke-linecap="round" stroke-width="8"></path><g fill="white" stroke="#f621a4" stroke-width="3"><circle cx="36" cy="180" r="9"></circle><circle cx="172" cy="70" r="9"></circle><circle cx="302" cy="135" r="9"></circle><circle cx="444" cy="34" r="9"></circle></g></svg><div class="sig-stage st1">\u27E60\u27E7</div><div class="sig-stage st2">\u27E61\u27E7</div><div class="sig-stage st3">\u27E62\u27E7</div><div class="sig-stage st4">\u27E63\u27E7</div></div><span class="sig-concept">\u27E64\u27E7</span></div>'
    },
    "sig-kaboomiq-1": {
      "label": "Signature: kaboomiq 1 (measure-center, measure-ring)",
      "kind": "sig",
      "tone": "atelier-analytics sig-tone-green",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Outcome",
        "focused.",
        "Interviews",
        "Placements",
        "Hires",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-measure-ring"><div class="sig-measure-center">\u27E60\u27E7<br><b>\u27E61\u27E7</b></div></div><div class="sig-metric m1">\u27E62\u27E7</div><div class="sig-metric m2">\u27E63\u27E7</div><div class="sig-metric m3">\u27E64\u27E7</div></div><span class="sig-concept">\u27E65\u27E7</span></div>'
    },
    "sig-kaboomiq-2": {
      "label": "Signature: kaboomiq 2 (bars, signal)",
      "kind": "sig",
      "tone": "atelier-analytics sig-tone-green",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Source \u2192 outcome",
        "Illustrative data visualisation",
        "Know what works.",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-signal"><div class="sig-signal-top">\u27E60\u27E7</div><div class="sig-bars"><i style="--h:30%"></i><i style="--h:52%"></i><i style="--h:43%"></i><i style="--h:75%"></i><i style="--h:63%"></i><i style="--h:94%"></i></div><span>\u27E61\u27E7</span></div><div class="sig-signal-label">\u27E62\u27E7</div></div><span class="sig-concept">\u27E63\u27E7</span></div>'
    },
    "sig-refme-1": {
      "label": "Signature: refme 1 (envelope, letter)",
      "kind": "sig",
      "tone": "atelier-reference sig-tone-blue",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "REFERENCE REQUEST",
        "You're invited.",
        "\u2197",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-envelope"><div class="sig-letter"><small>\u27E60\u27E7</small><b>\u27E61\u27E7</b><i></i><i></i><i></i></div></div><div class="sig-send">\u27E62\u27E7</div></div><span class="sig-concept">\u27E63\u27E7</span></div>'
    },
    "sig-refme-2": {
      "label": "Signature: refme 2 (review, review-ring)",
      "kind": "sig",
      "tone": "atelier-reference sig-tone-blue",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Reference review",
        "Questionnaire",
        "\u2713",
        "Response details",
        "\u2713",
        "Human review",
        "\u2197",
        "\u2713",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-review"><div class="sig-review-top">\u27E60\u27E7</div><div>\u27E61\u27E7<b>\u27E62\u27E7</b></div><div>\u27E63\u27E7<b>\u27E64\u27E7</b></div><div>\u27E65\u27E7<b>\u27E66\u27E7</b></div></div><div class="sig-review-ring">\u27E67\u27E7</div></div><span class="sig-concept">\u27E68\u27E7</span></div>'
    },
    "sig-chatbots-1": {
      "label": "Signature: chatbots 1 (book, knowledge-core)",
      "kind": "sig",
      "tone": "atelier-agents",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Approved knowledge",
        "Jobs & roles",
        "Employer information",
        "People & culture",
        "\u2726",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-book b1"><span>\u27E60\u27E7</span><b>\u27E61\u27E7</b><i></i><i></i><i></i></div><div class="sig-book b2"><span>\u27E62\u27E7</span><b>\u27E63\u27E7</b><i></i><i></i><i></i></div><div class="sig-knowledge-core">\u27E64\u27E7</div></div><span class="sig-concept">\u27E65\u27E7</span></div>'
    },
    "sig-chatbots-2": {
      "label": "Signature: chatbots 2 (flow, stage)",
      "kind": "sig",
      "tone": "atelier-agents",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Discover",
        "Engage",
        "Connect",
        "Outcome",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><svg aria-hidden="true" class="sig-flow" viewBox="0 0 480 240" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sig-flow-grad"><stop stop-color="#f621a4"></stop><stop offset=".5" stop-color="#9a35d8"></stop><stop offset="1" stop-color="#63c450"></stop></linearGradient></defs><path d="M36 180 C100 180 89 70 172 70 S240 170 302 135 S355 34 444 34" fill="none" stroke="url(#sig-flow-grad)" stroke-linecap="round" stroke-width="8"></path><g fill="white" stroke="#f621a4" stroke-width="3"><circle cx="36" cy="180" r="9"></circle><circle cx="172" cy="70" r="9"></circle><circle cx="302" cy="135" r="9"></circle><circle cx="444" cy="34" r="9"></circle></g></svg><div class="sig-stage st1">\u27E60\u27E7</div><div class="sig-stage st2">\u27E61\u27E7</div><div class="sig-stage st3">\u27E62\u27E7</div><div class="sig-stage st4">\u27E63\u27E7</div></div><span class="sig-concept">\u27E64\u27E7</span></div>'
    },
    "sig-ai-mcp-1": {
      "label": "Signature: ai-mcp 1 (canvas, canvas-line)",
      "kind": "sig",
      "tone": "atelier-mcp",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Page editor \xB7 concept",
        "\uFF0B",
        "T",
        "\u25A7",
        "\u2197",
        "YOUR BRAND",
        "Make a",
        "great first",
        "impression.",
        "\u2726 Edit with AI",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-editor"><div class="sig-editor-top"><i></i><i></i><i></i><span>\u27E60\u27E7</span></div><div class="sig-editor-body"><div class="sig-tool"><b>\u27E61\u27E7</b><b>\u27E62\u27E7</b><b>\u27E63\u27E7</b><b>\u27E64\u27E7</b></div><div class="sig-canvas"><span>\u27E65\u27E7</span><strong>\u27E66\u27E7<br>\u27E67\u27E7<br>\u27E68\u27E7</strong><em></em><div class="sig-canvas-line"></div><div class="sig-canvas-line short"></div></div></div></div><div class="sig-edit-chip">\u27E69\u27E7</div></div><span class="sig-concept">\u27E610\u27E7</span></div>'
    },
    "sig-ai-mcp-2": {
      "label": "Signature: ai-mcp 2 (lock, lock-body)",
      "kind": "sig",
      "tone": "atelier-mcp",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Approved actions",
        "Human oversight",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-lock-orbit"></div><div class="sig-lock"><div class="sig-shackle"></div><div class="sig-lock-body"><i></i></div></div><div class="sig-permission-label">\u27E60\u27E7<br><b>\u27E61\u27E7</b></div></div><span class="sig-concept">\u27E62\u27E7</span></div>'
    },
    "sig-integrations-1": {
      "label": "Signature: integrations 1 (connector, connector-core)",
      "kind": "sig",
      "tone": "",
      "night": true,
      "vars": "",
      "image": "",
      "texts": [
        "Integration",
        "Layer",
        "ATS",
        "Shazamme",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-connector-lines"><svg aria-hidden="true" viewBox="0 0 460 240"><path d="M40 45 Q230 45 230 120 Q230 195 420 195 M40 195 Q230 195 230 120 Q230 45 420 45" fill="none" stroke="#f621a4" stroke-width="3"></path><path d="M40 120H420" fill="none" stroke="#0097ff" stroke-width="3"></path></svg></div><div class="sig-connector-core">\u27E60\u27E7<br><b>\u27E61\u27E7</b></div><div class="sig-connector left">\u27E62\u27E7</div><div class="sig-connector right">\u27E63\u27E7</div></div><span class="sig-concept">\u27E64\u27E7</span></div>'
    },
    "sig-integrations-2": {
      "label": "Signature: integrations 2 (map-label, mapping)",
      "kind": "sig",
      "tone": "sig-tone-blue",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Job fields",
        "Title",
        "Location",
        "Reference",
        "\u21C4",
        "Website fields",
        "Title",
        "Location",
        "Reference",
        "Illustrative field mapping",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-mapping"><div><b>\u27E60\u27E7</b><i>\u27E61\u27E7</i><i>\u27E62\u27E7</i><i>\u27E63\u27E7</i></div><span>\u27E64\u27E7</span><div><b>\u27E65\u27E7</b><i>\u27E66\u27E7</i><i>\u27E67\u27E7</i><i>\u27E68\u27E7</i></div></div><div class="sig-map-label">\u27E69\u27E7</div></div><span class="sig-concept">\u27E610\u27E7</span></div>'
    },
    "sig-career-sites-1": {
      "label": "Signature: career-sites 1 (canvas, canvas-line)",
      "kind": "sig",
      "tone": "atelier-career",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Page editor \xB7 concept",
        "\uFF0B",
        "T",
        "\u25A7",
        "\u2197",
        "YOUR BRAND",
        "Make a",
        "great first",
        "impression.",
        "\u2726 Edit with AI",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-editor"><div class="sig-editor-top"><i></i><i></i><i></i><span>\u27E60\u27E7</span></div><div class="sig-editor-body"><div class="sig-tool"><b>\u27E61\u27E7</b><b>\u27E62\u27E7</b><b>\u27E63\u27E7</b><b>\u27E64\u27E7</b></div><div class="sig-canvas"><span>\u27E65\u27E7</span><strong>\u27E66\u27E7<br>\u27E67\u27E7<br>\u27E68\u27E7</strong><em></em><div class="sig-canvas-line"></div><div class="sig-canvas-line short"></div></div></div></div><div class="sig-edit-chip">\u27E69\u27E7</div></div><span class="sig-concept">\u27E610\u27E7</span></div>'
    },
    "sig-career-sites-2": {
      "label": "Signature: career-sites 2 (flow, stage)",
      "kind": "sig",
      "tone": "atelier-career",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Discover",
        "Engage",
        "Connect",
        "Outcome",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><svg aria-hidden="true" class="sig-flow" viewBox="0 0 480 240" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sig-flow-grad"><stop stop-color="#f621a4"></stop><stop offset=".5" stop-color="#9a35d8"></stop><stop offset="1" stop-color="#63c450"></stop></linearGradient></defs><path d="M36 180 C100 180 89 70 172 70 S240 170 302 135 S355 34 444 34" fill="none" stroke="url(#sig-flow-grad)" stroke-linecap="round" stroke-width="8"></path><g fill="white" stroke="#f621a4" stroke-width="3"><circle cx="36" cy="180" r="9"></circle><circle cx="172" cy="70" r="9"></circle><circle cx="302" cy="135" r="9"></circle><circle cx="444" cy="34" r="9"></circle></g></svg><div class="sig-stage st1">\u27E60\u27E7</div><div class="sig-stage st2">\u27E61\u27E7</div><div class="sig-stage st3">\u27E62\u27E7</div><div class="sig-stage st4">\u27E63\u27E7</div></div><span class="sig-concept">\u27E64\u27E7</span></div>'
    },
    "sig-websites-1": {
      "label": "Signature: websites 1 (canvas, canvas-line)",
      "kind": "sig",
      "tone": "atelier-websites",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "Page editor \xB7 concept",
        "\uFF0B",
        "T",
        "\u25A7",
        "\u2197",
        "YOUR BRAND",
        "Make a",
        "great first",
        "impression.",
        "\u2726 Edit with AI",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-editor"><div class="sig-editor-top"><i></i><i></i><i></i><span>\u27E60\u27E7</span></div><div class="sig-editor-body"><div class="sig-tool"><b>\u27E61\u27E7</b><b>\u27E62\u27E7</b><b>\u27E63\u27E7</b><b>\u27E64\u27E7</b></div><div class="sig-canvas"><span>\u27E65\u27E7</span><strong>\u27E66\u27E7<br>\u27E67\u27E7<br>\u27E68\u27E7</strong><em></em><div class="sig-canvas-line"></div><div class="sig-canvas-line short"></div></div></div></div><div class="sig-edit-chip">\u27E69\u27E7</div></div><span class="sig-concept">\u27E610\u27E7</span></div>'
    },
    "sig-websites-2": {
      "label": "Signature: websites 2 (canvas-line, result)",
      "kind": "sig",
      "tone": "atelier-websites",
      "night": false,
      "vars": "",
      "image": "",
      "texts": [
        "\u2315",
        "Specialist recruitment near me",
        "YOUR RECRUITMENT BRAND",
        "Explore relevant roles & expertise",
        "JOB CONTENT",
        "Searchable. Connected.",
        "\u2197",
        "Illustrative technology experience"
      ],
      "html": '<div aria-hidden="true" class="sig-art"><div class="sig-art-stage"><div class="sig-search"><div class="sig-searchbar"><span>\u27E60\u27E7</span>\u27E61\u27E7</div><div class="sig-result"><small>\u27E62\u27E7</small><strong>\u27E63\u27E7</strong><div class="sig-canvas-line"></div><div class="sig-canvas-line short"></div></div><div class="sig-result second"><small>\u27E64\u27E7</small><strong>\u27E65\u27E7</strong><div class="sig-canvas-line"></div></div></div><div aria-hidden="true" class="sig-search-orbit">\u27E66\u27E7</div></div><span class="sig-concept">\u27E67\u27E7</span></div>'
    }
  };

  // widgets/product-artwork/index.ts
  var LAYOUTS = ["editorial", "wide", "card", "art"];
  var THEMES = ["auto", "light", "dark"];
  var ARTWORK_KEYS = Object.keys(ARTWORKS);
  var TILT_MIN_WIDTH = 761;
  var SLOT = /⟦(\d+|IMG)⟧/g;
  var teardowns = /* @__PURE__ */ new WeakMap();
  var uid = 0;
  function readSettings(c, wordsFromHtml = "") {
    const typed = typeof c.artTexts === "string" && c.artTexts.trim() ? c.artTexts : wordsFromHtml;
    const words = typed.split(/\r?\n/).map((w) => w.trim());
    return {
      artwork: pick(c.artwork, ARTWORK_KEYS, "crm-workspace"),
      layout: pick(c.layout, LAYOUTS, "editorial"),
      theme: pick(c.theme, THEMES, "auto"),
      label: text(c.artLabel),
      words,
      image: safeUrl(mediaUrl(c.artImage)),
      hoverTilt: flag(c.hoverTilt, true),
      showPause: flag(c.showPause, true),
      pauseLabel: text(c.pauseLabel) || "Pause motion",
      resumeLabel: text(c.resumeLabel) || "Resume motion"
    };
  }
  function artworkHtml(art, words, image) {
    const n = ++uid;
    return art.html.replace(SLOT, (_, slot) => slot === "IMG" ? esc(image || art.image) : esc(words[Number(slot)] || art.texts[Number(slot)] || "")).replace(/\bid="([^"]+)"/g, (_, id) => `id="${id}-${n}"`).replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${id}-${n})`);
  }
  function isDark(art, s) {
    return s.theme === "auto" ? art.night : s.theme === "dark";
  }
  function applyLayout(root, art, s) {
    var _a, _b, _c, _d, _e;
    const frame = root.querySelector(".shm-pa-frame");
    const card = root.querySelector(".shm-pa-card");
    const copy = root.querySelector(".shm-pa-copy");
    if (!frame || !card || !copy) return;
    const dark = isDark(art, s);
    const tones = art.tone.split(" ").filter(Boolean);
    frame.className = "shm-pa-frame" + (s.layout === "editorial" ? " editorial-grid" : "");
    card.className = "shm-pa-card";
    card.removeAttribute("style");
    if (s.layout === "editorial") {
      card.classList.add("editorial-card", dark ? "night" : "light", ...tones);
      if (art.vars) card.setAttribute("style", art.vars);
      copy.className = "shm-pa-copy block-copy";
      (_a = copy.querySelector(".shm-pa-over")) == null ? void 0 : _a.setAttribute("class", "shm-pa-over block-kicker");
      (_b = copy.querySelector(".shm-pa-head")) == null ? void 0 : _b.setAttribute("class", "shm-pa-head");
    } else {
      card.classList.add("sig-panel", ...tones);
      if (s.layout === "wide") card.classList.add("sig-wide");
      if (dark) card.classList.add("sig-dark");
      copy.className = "shm-pa-copy sig-copy";
      (_c = copy.querySelector(".shm-pa-over")) == null ? void 0 : _c.setAttribute("class", "shm-pa-over sig-over");
      (_d = copy.querySelector(".shm-pa-head")) == null ? void 0 : _d.setAttribute("class", "shm-pa-head sig-head");
    }
    copy.hidden = s.layout === "art" || !((_e = copy.textContent) == null ? void 0 : _e.trim());
    const features = copy.querySelector(".sig-features");
    if (features) features.hidden = s.layout === "editorial" || !features.children.length;
  }
  function wireTilt(root, canTilt) {
    const win = root.ownerDocument.defaultView;
    const target = (e) => {
      const host = e.target instanceof Element ? e.target.closest(".atelier-art, .sig-art") : null;
      if (!host) return null;
      const isSig = host.classList.contains("sig-art");
      const stage = host.querySelector(isSig ? ".sig-art-stage" : ".scene");
      return stage ? { host, stage, prefix: isSig ? "--sig" : "--art", x: isSig ? 8 : 6, y: isSig ? 10 : 8 } : null;
    };
    const move = (e) => {
      const t = target(e);
      if (!t || !canTilt() || e.pointerType === "touch" || win && win.innerWidth < TILT_MIN_WIDTH) return;
      const r = t.host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      t.stage.style.setProperty(`${t.prefix}-ry`, `${(e.clientX - r.left - r.width / 2) / r.width * t.y}deg`);
      t.stage.style.setProperty(`${t.prefix}-rx`, `${-(e.clientY - r.top - r.height / 2) / r.height * t.x}deg`);
    };
    const reset = () => root.querySelectorAll(".scene, .sig-art-stage").forEach((st) => {
      ["--art-rx", "--art-ry", "--sig-rx", "--sig-ry"].forEach((p) => st.style.removeProperty(p));
    });
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", reset);
    return () => {
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", reset);
      reset();
    };
  }
  function productArtwork({ element, data }) {
    var _a, _b, _c, _d;
    (_a = teardowns.get(element)) == null ? void 0 : _a();
    teardowns.delete(element);
    const root = element.querySelector(".shm-pa");
    const slot = root == null ? void 0 : root.querySelector(".shm-pa-art");
    if (!root || !slot) return;
    const s = readSettings((_b = data == null ? void 0 : data.config) != null ? _b : {}, (_d = (_c = root.querySelector(".shm-pa-words")) == null ? void 0 : _c.textContent) != null ? _d : "");
    const art = ARTWORKS[s.artwork];
    root.dataset.artwork = s.artwork;
    root.dataset.layout = s.layout;
    slot.innerHTML = artworkHtml(art, s.words, s.image);
    const drawn = slot.firstElementChild;
    if (s.label && drawn) {
      slot.removeAttribute("aria-hidden");
      drawn.removeAttribute("aria-hidden");
      drawn.setAttribute("role", "img");
      drawn.setAttribute("aria-label", s.label);
    } else {
      slot.setAttribute("aria-hidden", "true");
    }
    applyLayout(root, art, s);
    root.querySelectorAll("a.shm-pa-link").forEach((a) => {
      cleanHref(a, safeUrl);
      glueArrow(a);
    });
    const stops = [];
    const button = root.querySelector(".shm-pa-pause");
    if (button) button.hidden = !s.showPause || !s.hoverTilt;
    const motion = wireMotion({ root, button, pauseLabel: s.pauseLabel, resumeLabel: s.resumeLabel });
    stops.push(motion.teardown);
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
    window.ShazammeWidget["product-artwork"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
