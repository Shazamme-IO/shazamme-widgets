/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 8749bb1bfa08. Registers window.ShazammeWidget["<name>"].
 */
(function(){
  if (typeof document === 'undefined') return;
  if (document.getElementById("shm-css-job-results-v2")) return;
  var s = document.createElement('style');
  s.id = "shm-css-job-results-v2";
  s.textContent = "/* ---------------------------------------------------------------------------\n * TOKENS — the entire public styling surface of this widget.\n *\n * Every rule below reads these and nothing else, so restyling a site means\n * setting values here (or from the settings panel, which writes them inline at\n * mount) instead of out-specifying our selectors. That is what the !important\n * sweeps used to be for.\n * ------------------------------------------------------------------------- */\n.shaz-job-results {\n  --sjr-surface: #fff;\n  --sjr-ink: #333;\n  --sjr-ink-strong: #000;\n  --sjr-muted: #666;\n  --sjr-faint: #a6a6a6;\n  --sjr-line: #ccc;\n  --sjr-line-soft: #ececec;\n  --sjr-accent: #2aa3b5;\n  --sjr-accent-ink: #fff;\n  --sjr-header-bg: #12181f;\n  --sjr-header-ink: #fff;\n  --sjr-radius: 10px;\n  --sjr-pad: 20px;\n  --sjr-gap: 14px;\n  --sjr-card-min: 280px;\n  --sjr-shadow: 0 1px 2px rgb(16 24 33 / 6%), 0 8px 24px rgb(16 24 33 / 9%);\n}\n\n/* ---------------------------------------------------------------------------\n * MODERN CARD — semantic markup (article > header + ul.sjr-meta + actions).\n * Rows carry data-field, so a site targets meaning, not a class name:\n *   .sjr-meta__item[data-field=\"salary\"] { … }\n * ------------------------------------------------------------------------- */\n.sjr-list {\n  display: grid;\n  gap: var(--sjr-gap);\n  grid-template-columns: repeat(auto-fill, minmax(var(--sjr-card-min), 1fr));\n}\n\n.sjr-card {\n  container-type: inline-size;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  background: var(--sjr-surface);\n  border-radius: var(--sjr-radius);\n  box-shadow: var(--sjr-shadow);\n}\n\n.sjr-card__header {\n  position: relative;\n  padding: var(--sjr-pad);\n  background: var(--sjr-header-bg);\n  color: var(--sjr-header-ink);\n}\n\n.sjr-card__eyebrow {\n  display: block;\n  font-size: 11px;\n  letter-spacing: 0.1em;\n  text-transform: uppercase;\n  opacity: 0.7;\n}\n\n.sjr-card__title {\n  margin: 6px 0 0;\n  font-size: 21px;\n  font-weight: 700;\n  line-height: 1.2;\n  text-wrap: balance;\n}\n\n/* Scoped through the header so the host theme's own `a { color: … }` — which beats\n * a bare `color: inherit` — cannot render the title dark-on-dark. */\n.sjr-card__header .sjr-card__title,\n.sjr-card__header .sjr-card__title a {\n  color: var(--sjr-header-ink);\n  text-decoration: none;\n}\n\n.sjr-card__title a:hover,\n.sjr-card__title a:focus-visible {\n  text-decoration: underline;\n}\n\n.sjr-tag {\n  position: absolute;\n  top: var(--sjr-pad);\n  right: var(--sjr-pad);\n  padding: 2px 9px;\n  border-radius: 999px;\n  background: var(--sjr-accent);\n  color: var(--sjr-accent-ink);\n  font-size: 11px;\n  letter-spacing: 0.06em;\n  text-transform: uppercase;\n}\n\n.sjr-card__body {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  gap: var(--sjr-gap);\n  padding: var(--sjr-pad);\n}\n\n.sjr-meta {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  gap: 9px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.sjr-meta__item {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  color: var(--sjr-ink);\n  font-size: 15px;\n}\n\n.sjr-meta__item svg {\n  width: 18px;\n  height: 18px;\n  flex: none;\n  fill: none;\n  stroke: var(--sjr-accent);\n  stroke-width: 1.6;\n  stroke-linecap: round;\n  stroke-linejoin: round;\n}\n\n.sjr-card__actions {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: var(--sjr-gap);\n  flex-wrap: wrap;\n}\n\n.sjr-actions-group {\n  display: flex;\n  gap: 8px;\n}\n\n/* Buttons follow BUTTONS.md section 3: 14px 32px padding (14px 24px on mobile),\n * 44px minimum, centred inline-flex. */\n.sjr-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  box-sizing: border-box;\n  min-height: 44px;\n  padding: 14px 32px;\n  border: 1.5px solid var(--sjr-accent);\n  border-radius: 999px;\n  background: none;\n  color: var(--sjr-accent);\n  font: inherit;\n  font-size: 14px;\n  line-height: 1.2;\n  white-space: nowrap;\n  text-decoration: none;\n  transition: background-color 0.15s ease, color 0.15s ease;\n}\n\n.sjr-btn--primary {\n  background: var(--sjr-accent);\n  color: var(--sjr-accent-ink);\n}\n\n/* Save stays a text button: a 44px tap area, with negative margins that hand\n * the extra height back (44 - 13 - 13 = 18, the text's own line) so the card\n * does not grow. */\n.sjr-save {\n  display: inline-flex;\n  align-items: center;\n  min-height: 44px;\n  margin: -13px 0;\n  padding: 0;\n  border: 0;\n  background: none;\n  color: var(--sjr-muted);\n  font: inherit;\n  font-size: 14px;\n  line-height: 1.2;\n  cursor: pointer;\n}\n\n.sjr-save:not(.active) .active,\n.sjr-save.active .inactive {\n  display: none;\n}\n\n.sjr-empty {\n  padding: var(--sjr-pad);\n  color: var(--sjr-muted);\n}\n\n/* A card in a narrow column stacks its actions rather than squeezing them. */\n@container (max-width: 320px) {\n  .sjr-card__actions {\n    align-items: stretch;\n    flex-direction: column;\n  }\n\n  .sjr-actions-group {\n    flex-direction: column;\n  }\n\n  .sjr-btn {\n    text-align: center;\n  }\n}\n\n/*\n * job-results — base / shared styles. Ported and cleaned from the 2026 +\n * proximity reference CSS. Google-map rules removed; the map container is styled\n * for a MapLibre GL canvas. Desktop-only and mobile-only rules live in\n * styles.desktop.css and styles.mobile.css.\n */\n\n.shmMainContainer {\n  display: flex;\n  align-items: flex-start;\n  gap: 15px;\n  color: var(--sjr-ink);\n  padding-top: 20px;\n  width: 100%;\n  box-sizing: border-box;\n  min-height: 840px;\n}\n\n.shmMainContainer .stack {\n  display: flex;\n  white-space: nowrap;\n  align-items: center;\n}\n\n.hide,\n[hidden] {\n  display: none !important;\n}\n\n/* ===================== FILTER SIDEBAR ===================== */\n\n.section-job-result-filter {\n  flex-shrink: 0;\n  width: var(--shaz-filter-pct, 22%);\n  min-width: var(--shaz-filter-pct, 22%);\n  max-width: var(--shaz-filter-pct, 22%);\n  min-height: 840px;\n  box-sizing: border-box;\n}\n\n.shmFiltersContainer {\n  background: none;\n  padding: 10px;\n}\n\n.section-job-result-filter .filter-title {\n  font-size: 22px;\n  font-weight: bold;\n  text-align: left;\n  border-bottom: 1px solid var(--sjr-faint);\n  padding: 8px 5px;\n  margin: 0 3px 10px;\n}\n\n.section-job-result-filter .filter-label {\n  display: block;\n  padding: 0 10px;\n  text-align: left;\n}\n\n.section-job-result-filter .section-keyword-search {\n  position: relative;\n  margin-bottom: 10px;\n}\n\n.section-job-result-filter .filter-field {\n  padding: 10px 52px 10px 10px;\n  width: 100%;\n  box-sizing: border-box;\n}\n\n.section-job-result-filter .filter-keyword-clear {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  right: 8px;\n  margin: auto 0;\n  cursor: pointer;\n  z-index: 2;\n  display: none;\n  background: transparent;\n  border: none;\n  padding: 0;\n  width: 44px;\n  height: 44px;\n  border-radius: 50%;\n  align-items: center;\n  justify-content: center;\n  color: #888;\n}\n\n.section-job-result-filter .filter-keyword-clear svg {\n  width: 24px;\n  height: 24px;\n}\n\n.section-job-result-filter .filter-field:not(:placeholder-shown) + .filter-keyword-clear {\n  display: flex;\n}\n\n.section-job-result-filter .filter-toggle {\n  display: flex;\n  align-items: center;\n  min-height: 44px;\n  box-sizing: border-box;\n  font-size: 16px;\n  border-bottom: 1px solid var(--sjr-faint);\n  padding: 5px;\n  margin: 0 5px;\n  text-align: left;\n  text-decoration: none;\n  color: inherit;\n  cursor: pointer;\n}\n\n.section-job-result-filter .filter-toggle.active {\n  font-weight: 500;\n  color: blue;\n}\n\n.section-job-result-filter .filter-toggle.filter-nested {\n  margin-left: 20px;\n  font-size: 0.95em;\n  border-bottom: 0;\n}\n\n.section-job-result-filter .filter-toggle input {\n  flex: none;\n  margin-right: 6px;\n}\n\n/* Radius slider */\n.section-job-result-filter .geo-range .field {\n  box-sizing: border-box;\n  appearance: none;\n  width: 100%;\n  height: 10px;\n  background-color: var(--sjr-faint);\n  border-radius: 50px;\n  margin: 10px 0;\n  border: 0;\n  outline: none;\n}\n\n.section-job-result-filter .geo-range .text {\n  margin-left: 10px;\n}\n\n/* Geo prediction dropdown */\n.prediction-result {\n  position: absolute;\n  width: 100%;\n  border: 1px solid var(--sjr-line);\n  display: none;\n  flex-direction: column;\n  overflow-y: auto;\n  box-shadow: rgba(0, 0, 0, 0.15) 0 2px 8px 0;\n  height: auto;\n  z-index: 99;\n  background: #fff;\n  padding: 10px 20px 20px;\n  text-align: left;\n  top: 100%;\n}\n\n.prediction-result .result-text {\n  display: block;\n  color: var(--sjr-ink-strong);\n  text-decoration: none;\n  padding: 4px 0;\n}\n\n.prediction-result .result-text.close {\n  text-align: right;\n  font-size: 0.7em;\n}\n\n/* ===================== RESULTS ===================== */\n\n.section-details {\n  flex: 1 1 0;\n  min-width: 0;\n  max-width: calc(100% - var(--shaz-filter-pct, 22%));\n  box-sizing: border-box;\n  min-height: 840px;\n}\n\n.shmResultCountContainer {\n  display: flex;\n  margin: 10px 0;\n}\n\n.shmResultCount {\n  font-weight: bold;\n  color: var(--sjr-ink);\n}\n\n/* !important throughout so the host theme (Duda) can't override the toolbar\n * layout — it was forcing .action-item to `block`, which stacked the List/Map\n * toggle buttons vertically and misaligned the bar. */\n.action-bar {\n  display: flex !important;\n  justify-content: flex-end !important;\n  align-items: center;\n  gap: 5px;\n}\n\n.action-bar .action-item {\n  display: inline-block;\n  position: relative;\n  margin: 5px;\n}\n\n/* The List/Map toggle holds two buttons — keep them side by side (Duda's\n * generic .action-item = block otherwise stacks them). */\n.action-bar .action-item.solid {\n  display: flex !important;\n  flex-direction: row !important;\n}\n\n.action-bar .action-item button {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n  gap: 8px;\n  box-sizing: border-box;\n  min-width: 60px;\n  min-height: 44px;\n  padding: 14px 32px;\n  font-family: inherit;\n  line-height: 1.2;\n  background: var(--sjr-ink);\n  color: white;\n  border: 0;\n}\n\n.action-bar .action-item.solid .toggle.active {\n  background: var(--sjr-ink-strong);\n}\n\n.menu {\n  display: none;\n  position: absolute;\n  top: 100%;\n  left: 0;\n  border: 1px solid var(--sjr-faint);\n  padding: 5px;\n  z-index: 3;\n  background: white;\n}\n\n.action-item:hover .menu {\n  display: block;\n}\n\n.menu-option {\n  text-transform: uppercase;\n  text-align: left;\n  text-decoration: none;\n  color: var(--sjr-ink);\n  margin: 5px 0;\n  white-space: nowrap;\n  display: flex;\n  align-items: center;\n  min-height: 44px;\n  padding: 0 12px;\n}\n\n.menu-option.active {\n  font-weight: 500;\n  color: blue;\n}\n\n.shmSearchResults.grid {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 0 15px;\n}\n\n/* ===================== JOB CARD (standard) ===================== */\n\n.shmJobResultStd {\n  position: relative;\n  padding: 20px;\n  margin: 10px 0;\n  min-height: 100px;\n  width: 100%;\n  box-sizing: border-box;\n  background-color: var(--sjr-line-soft);\n  transition: background 0.25s;\n}\n\n.shmJobResultStd .shmJobItemUpper {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n}\n\n.shmJobResultStd .shmJobtitle {\n  font-size: 25px;\n  color: var(--sjr-ink);\n  text-align: left;\n  text-decoration: none;\n  font-weight: bold;\n}\n\n.shmJobResultStd .shmTimePostedText {\n  text-align: left;\n  font-size: 14px;\n  color: var(--sjr-muted);\n}\n\n.shmJobResultStd .shmTag.job-new {\n  display: inline-block;\n  padding: 4px;\n  background-color: #00ffff;\n  font-size: 10px;\n  margin-bottom: 5px;\n}\n\n.shmJobResultStd .shmCTA {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 6px;\n}\n\n.shmJobResultStd .shmSaveJob,\n.shmJobResultStd .shmSendEmail {\n  cursor: pointer;\n  text-decoration: none;\n  color: var(--sjr-ink);\n  white-space: nowrap;\n}\n\n.shmJobResultStd .shmSaveJob:not(.active) .active {\n  display: none;\n}\n\n.shmJobResultStd .shmSaveJob.active .inactive {\n  display: none;\n}\n\n.shmJobResultStd .shmJobDetails {\n  display: block;\n  margin: 10px 0;\n}\n\n.shmJobResultStd .shmJobDetailsLeft {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  text-align: left;\n}\n\n.shmJobResultStd .shmDetailsDivider {\n  margin: 5px 10px;\n  color: inherit;\n}\n\n.shmJobResultStd .shmButtonLinks {\n  display: flex;\n  flex-wrap: nowrap;\n}\n\n.shmJobResultStd .shmButtonLinks a {\n  margin-right: 20px;\n  padding: 5px 15px;\n  border: 1px solid var(--sjr-ink-strong);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  text-decoration: none;\n}\n\n.shmJobResultStd .shmButtonLinks .shmGoReadMore {\n  background: #fff;\n  color: var(--sjr-ink-strong);\n}\n\n.shmJobResultStd .shmButtonLinks .shmGoApply {\n  background: var(--sjr-ink-strong);\n  color: #fff;\n  border: 0;\n}\n\n.shmNoResults {\n  padding: 40px 20px;\n  text-align: center;\n  color: var(--sjr-muted);\n}\n\n/* ===================== PAGINATION ===================== */\n\n.section-job-results-paging {\n  display: flex;\n  justify-content: center;\n  width: 100%;\n  margin: 20px 0;\n}\n\n.section-job-results-paging .button-paging {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  box-sizing: border-box;\n  min-width: 44px;\n  min-height: 44px;\n  padding: 14px 12px;\n  line-height: 1.2;\n  margin: 0 5px;\n  border: 0;\n  text-decoration: none;\n  color: var(--sjr-muted);\n  cursor: pointer;\n  background: none;\n}\n\n.section-job-results-paging .button-paging.active {\n  font-weight: 500;\n  background: var(--sjr-line-soft);\n}\n\n.section-job-results-paging .button-paging.disabled {\n  color: var(--sjr-ink-strong);\n  cursor: default;\n}\n\n/* ===================== MAP (MapLibre GL) ===================== */\n\n.shmSearchMapResults {\n  width: 100%;\n  height: 700px;\n  min-height: 500px;\n  max-height: 80vh;\n  box-sizing: border-box;\n  margin-top: 20px;\n}\n\n.shmMainContainer #shmMap {\n  position: relative;\n  width: 100%;\n  height: 100%;\n  min-height: 500px;\n}\n\n.gmapInfoContainer {\n  min-width: 200px;\n}\n\n.gmapTitle {\n  font-size: 18px;\n  font-weight: bold;\n}\n\n/* Job summary (Show Short Description). Plain text, already cut to the panel's length. */\n.sjr-card__desc,\n.shmShortDescription {\n  margin: 0;\n  color: var(--sjr-muted);\n  font-size: 14px;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n/* Mobile drawer \"Show results\" button. */\n.section-job-result-filter .toolbar .submit {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  box-sizing: border-box;\n  width: 100%;\n  min-height: 44px;\n  padding: 14px 32px;\n  border: 0;\n  border-radius: 0;\n  background: var(--sjr-ink-strong);\n  color: #fff;\n  font: inherit;\n  font-weight: 600;\n  line-height: 1.2;\n  cursor: pointer;\n}\n\n@media (min-width: 768px) {\n/*\n * job-results — desktop-only overrides (applied above the Duda mobile breakpoint).\n * Mirrors the reference `.desktop` visibility split.\n */\n\n.mobile {\n  display: none !important;\n}\n\n.section-tool-bar {\n  display: flex;\n  justify-content: right;\n  padding: 20px 0 10px;\n}\n\n.toolbar-main.mobile {\n  display: none !important;\n}\n\n/* Two-up card grid on wide viewports when grid view is active. */\n.shmSearchResults.shmResultView.grid {\n  grid-template-columns: 1fr;\n}\n\n.shmResultCountContainer.desktop {\n  display: flex;\n}\n\n}\n@media (max-width: 767px) {\n/*\n * job-results — mobile-only overrides (applied below the Duda mobile breakpoint).\n * Ported and cleaned from the reference mobile CSS: single-column results, the\n * filter sidebar becomes a slide-in drawer, cards stack.\n */\n\n.desktop {\n  display: none !important;\n}\n\n.shmMainContainer {\n  display: block;\n  text-align: center;\n  padding-top: 20px;\n  width: 100% !important;\n}\n\n/* Filter sidebar → slide-in drawer */\n.section-job-result-filter {\n  position: fixed;\n  display: block;\n  background-color: #fff;\n  z-index: 1;\n  bottom: 0;\n  left: -100%;\n  max-height: 100%;\n  max-width: 100%;\n  overflow: auto;\n  padding: 50px 20px;\n  transition: all 0.35s;\n  width: 100% !important;\n  height: auto;\n}\n\n.section-job-result-filter.active {\n  left: 0;\n  top: 50px;\n  z-index: 201;\n}\n\n.section-details {\n  width: 100% !important;\n}\n\n.action-bar {\n  flex-direction: column;\n  align-items: center;\n}\n\n/* Single-column results */\n.shmSearchResults.grid {\n  grid-template-columns: 100% !important;\n  column-gap: 0 !important;\n}\n\n.shmJobResultStd {\n  width: 100%;\n}\n\n.shmJobResultStd .shmJobItemUpper {\n  flex-direction: column-reverse;\n  align-items: flex-start;\n}\n\n.shmJobResultStd .shmJobtitle {\n  font-size: 22px;\n  text-align: center !important;\n  width: 100%;\n}\n\n.shmJobResultStd .shmButtonLinks {\n  display: flex;\n  justify-content: space-between;\n}\n\n.shmJobResultStd .shmButtonLinks a {\n  margin-right: 8px;\n}\n\n.shmLocation,\n.shmSalary,\n.jobCategory,\n.work-type,\n.work-model {\n  text-align: left;\n}\n\n.shmResultCountContainer {\n  justify-content: center !important;\n}\n\n.shmSearchResults,\n.shmSearchMapResults {\n  margin-top: 40px;\n}\n\n/* Buttons: 14px 24px padding on mobile (BUTTONS.md section 3). */\n.shaz-job-results .sjr-btn,\n.shaz-job-results .action-bar .action-item button,\n.shaz-job-results .section-job-result-filter .toolbar .submit {\n  padding: 14px 24px;\n}\n\n}";
  (document.head || document.documentElement).appendChild(s);
})();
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

  // widgets/job-results-v2/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => jobResults
  });

  // core/config.ts
  var DEFAULT_FILTER_KEYS = [
    ["defaultKeyword", "keyword"],
    ["defaultLocation", "location"],
    ["defaultCategory", "category"],
    ["defaultSubCategory", "subCategory"],
    ["defaultState", "state"],
    ["defaultCity", "city"],
    ["defaultAdvertiserID", "advertiserID"],
    ["defaultCountry", "country"],
    ["defaultWorkType", "workType"],
    ["defaultJobtype", "jobType"],
    ["defaultCustomField1", "customField1"],
    ["defaultCustomField2", "customField2"],
    ["defaultTags", "tags"],
    ["defaultIndustry", "industry"]
  ];
  var DEFAULT_PAGE_SIZE = 20;
  var DEFAULT_PROXIMITY = "6371";
  var DEFAULT_DETAILS_PAGE = "/job-details";
  var DEFAULT_APPLICATION_PAGE = "/job-application";
  var DEFAULT_SHORT_DESCRIPTION_LENGTH = 150;
  function coerceBool(value, fallback = false) {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      const v = value.trim().toLowerCase();
      if (v === "true" || v === "1" || v === "yes" || v === "on") return true;
      if (v === "false" || v === "0" || v === "no" || v === "off" || v === "") return false;
    }
    if (typeof value === "number") return value !== 0;
    return fallback;
  }
  function coerceInt(value, fallback) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const n = parseInt(value.trim(), 10);
      if (Number.isFinite(n)) return n;
    }
    return fallback;
  }
  function coerceLimit(value, fallback) {
    const n = coerceInt(value, fallback);
    return n < 0 ? fallback : n;
  }
  var TEXT_ALIGNS = ["left", "center", "right", "justify"];
  function coerceAlign(values) {
    for (const value of values) {
      const v = coerceStr(value).trim().toLowerCase();
      const align = TEXT_ALIGNS.find((a) => a === v);
      if (align) return align;
    }
    return "left";
  }
  function coerceLabel(value, fallback) {
    const v = coerceStr(value).trim();
    return v === "" ? fallback : v;
  }
  function coerceLength(value) {
    const v = coerceStr(value).trim();
    if (v === "") return "";
    return /^-?\d*\.?\d+$/.test(v) ? `${v}px` : v;
  }
  function coerceStr(value, fallback = "") {
    if (typeof value === "string") return value;
    if (value == null) return fallback;
    return String(value);
  }
  function coerceProximity(value) {
    return coerceStr(value) === "12756" ? "12756" : DEFAULT_PROXIMITY;
  }
  function coerceTemplate(value, legacyLayout) {
    const v = coerceStr(value).trim().toLowerCase();
    if (v === "") return legacyLayout === "standard" ? "classic" : "modern";
    return v === "classic" ? "classic" : "modern";
  }
  function coerceToggle(value) {
    return value === void 0 || value === null ? true : coerceBool(value);
  }
  function readDefaultFilters(c) {
    const out = {};
    for (const [key, field] of DEFAULT_FILTER_KEYS) {
      const values = coerceStr(c[key]).split(",").map((v) => v.trim()).filter((v) => v !== "");
      if (values.length > 0) out[field] = values;
    }
    return out;
  }
  function rootPath(value, fallback) {
    const raw = coerceStr(value).trim() || fallback;
    if (/^https?:\/\//i.test(raw)) return raw.replace(/\/+$/, "");
    return ("/" + raw).replace(/^\/+/, "/").replace(/\/+$/, "");
  }
  function readConfig(data) {
    const c = data && data.config || {};
    const legacyLayout = coerceStr(c.layout).trim().toLowerCase();
    return {
      jobCollection: coerceStr(c.JobCollection || c.jobCollection),
      applicationPage: rootPath(coerceStr(c.applicationPage), DEFAULT_APPLICATION_PAGE),
      detailsPage: rootPath(coerceStr(c.detailsPage), DEFAULT_DETAILS_PAGE),
      showJobTypeFilter: coerceBool(c.showJobTypeFilter),
      showClassificationFilter: coerceBool(c.showClassificationFilter),
      showSubClassificationFilter: coerceBool(c.showSubClassificationFilter),
      useSubFilters: coerceBool(c.useSubFilters),
      showLocationFilter: coerceBool(c.showLocationFilter),
      proximityDiameter: coerceProximity(c.proximityDiameter),
      geocodeApiKey: coerceStr(c.geocodeApiKey),
      pageSize: coerceInt(c.pageSize, DEFAULT_PAGE_SIZE),
      hideLeftNav: coerceBool(c.hideLeftNav),
      cardTemplate: coerceTemplate(c.cardTemplate, legacyLayout),
      applyNowLabel: coerceLabel(c.applyNowLabel, "Apply Now"),
      readMoreLabel: coerceLabel(c.readMoreLabel, "Read More"),
      saveJobText: coerceLabel(c.saveJobText, "save job"),
      unsaveJobText: coerceLabel(c.unsaveJobText, "unsave job"),
      postedText: coerceLabel(c.postedText, "Posted"),
      noResultsText: coerceLabel(c.resultMessageNone || c.noResultsText, "No jobs match your search."),
      accentColour: coerceStr(c.accentColour || c.accentColor),
      headerBackground: coerceStr(c.headerBackground),
      cardRadius: coerceLength(c.cardRadius),
      defaultFilters: readDefaultFilters(c),
      showResultsRow: coerceToggle(c.shmTopResultsRow),
      showActionBar: coerceToggle(c.showActionBar),
      showViewToggle: c.apikey === void 0 || c.apikey === null || coerceStr(c.apikey).trim() !== "",
      searchResultsText: coerceStr(c.searchResultsText).trim(),
      resultMessage: coerceStr(c.resultMessage).trim(),
      resultMessagePlural: coerceStr(c.resultMessagePlural).trim(),
      showApplyButton: coerceToggle(c.applybtn),
      showReadMoreButton: coerceToggle(c.readmorebtn),
      cardFields: {
        salary: coerceToggle(c.showSalary),
        workType: coerceToggle(c.showWorkType),
        workModel: coerceToggle(c.showWorkModel),
        category: coerceToggle(c.showCategory),
        city: coerceToggle(c.showCity),
        state: coerceToggle(c.showState),
        country: coerceToggle(c.showCountry),
        // The card shows relative time only, which legacy gated on this toggle alone.
        posted: coerceToggle(c.showTimeSincePosted),
        newTag: coerceToggle(c.showNewIcon)
      },
      legacyLayout,
      showShortDescription: coerceBool(c.showShortDescription),
      shortDescriptionLength: coerceLimit(c.shortDescriptionLength, DEFAULT_SHORT_DESCRIPTION_LENGTH),
      shortDescriptionAlign: coerceAlign([c.shortDescriptionAlign, c.shortDescriptionAlignment, c.alignShortDescription])
    };
  }

  // core/sdk.ts
  function jobsFetchDesc(siteID, name = "Get Jobs") {
    return {
      name,
      action: "Get Jobs",
      useCache: true,
      path: `/job-results/${siteID}`,
      isExternal: true
    };
  }
  var Sdk = class {
    constructor(client) {
      this.client = client;
    }
    /** Fetch the cached job collection for a site. Never passes `limit`. */
    fetchJobs(siteID) {
      return this.client.fetch(jobsFetchDesc(siteID));
    }
    /** Generic cached fetch (workModel / locationSeo lookups). */
    fetch(desc) {
      return this.client.fetch(desc);
    }
    submit(action, payload = {}) {
      return this.client.submit({ action, ...payload });
    }
    site() {
      return this.client.site();
    }
    pub(msg, payload) {
      this.client.pub(msg, payload);
    }
    sub(msg, cb) {
      this.client.sub(msg, cb);
    }
    unsub(msg, cb) {
      var _a, _b;
      (_b = (_a = this.client).unsub) == null ? void 0 : _b.call(_a, msg, cb);
    }
  };
  function wrapSdk(client) {
    return new Sdk(client);
  }

  // core/hierarchy.ts
  function toIndex(value, id, seo, parent) {
    return {
      value,
      id: id || value,
      seo: seo || id,
      parent: parent || void 0
    };
  }
  function readField(job, key) {
    const v = job[key];
    return v == null ? "" : String(v);
  }
  function resolveId(job, level) {
    return readField(job, String(level.idKey)) || readField(job, String(level.labelKey));
  }
  function buildHierarchy(jobs, opts) {
    var _a, _b;
    const { levels } = opts;
    const idKeyToLevel = /* @__PURE__ */ new Map();
    for (const l of levels) idKeyToLevel.set(String(l.idKey), l);
    const parentFieldMap = /* @__PURE__ */ new Map();
    const childFieldsMap = /* @__PURE__ */ new Map();
    for (const l of levels) {
      const parentLevel = l.parentField ? idKeyToLevel.get(String(l.parentField)) : void 0;
      parentFieldMap.set(l.field, parentLevel == null ? void 0 : parentLevel.field);
      if (parentLevel) {
        const arr = (_a = childFieldsMap.get(parentLevel.field)) != null ? _a : [];
        arr.push(l.field);
        childFieldsMap.set(parentLevel.field, arr);
      }
    }
    const index = {};
    const counts = {};
    const seen = {};
    for (const l of levels) {
      index[l.field] = [];
      counts[l.field] = {};
      seen[l.field] = /* @__PURE__ */ new Map();
    }
    for (const { data } of jobs) {
      for (const level of levels) {
        const id = resolveId(data, level);
        if (!id) continue;
        const value = readField(data, String(level.labelKey)) || id;
        const seo = level.seoKey ? readField(data, String(level.seoKey)) : "";
        let parent;
        if (level.parentField) {
          const parentLevel = idKeyToLevel.get(String(level.parentField));
          parent = parentLevel ? resolveId(data, parentLevel) || void 0 : readField(data, String(level.parentField)) || void 0;
        }
        counts[level.field][id] = ((_b = counts[level.field][id]) != null ? _b : 0) + 1;
        if (!seen[level.field].has(id)) {
          const node = toIndex(value, id, seo || void 0, parent);
          seen[level.field].set(id, node);
          index[level.field].push(node);
        }
      }
    }
    const nodeById = (field, id) => {
      var _a2;
      return (_a2 = seen[field]) == null ? void 0 : _a2.get(id);
    };
    const children = (field, parentId) => {
      var _a2;
      return ((_a2 = index[field]) != null ? _a2 : []).filter((n) => n.parent === parentId);
    };
    const roots = (field) => {
      var _a2;
      return ((_a2 = index[field]) != null ? _a2 : []).filter((n) => !n.parent);
    };
    return {
      index,
      counts,
      children,
      roots,
      levels,
      nodeById,
      parentField: (field) => parentFieldMap.get(field),
      childFields: (field) => {
        var _a2;
        return (_a2 = childFieldsMap.get(field)) != null ? _a2 : [];
      }
    };
  }
  function without(arr, id) {
    return arr.filter((x) => x !== id);
  }
  function withId(arr, id) {
    return arr.includes(id) ? arr : [...arr, id];
  }
  function toggleFacet(state, tree, field, id) {
    var _a, _b, _c;
    const next = {};
    for (const k of Object.keys(state)) next[k] = [...state[k]];
    const isSelected = ((_a = next[field]) != null ? _a : []).includes(id);
    if (isSelected) {
      next[field] = without((_b = next[field]) != null ? _b : [], id);
      cascadeRemove(next, tree, field, id);
    } else {
      next[field] = withId((_c = next[field]) != null ? _c : [], id);
      autoSelectAncestors(next, tree, field, id);
    }
    for (const k of Object.keys(next)) {
      if (next[k].length === 0) delete next[k];
    }
    return next;
  }
  function autoSelectAncestors(state, tree, field, id) {
    var _a;
    const node = tree.nodeById(field, id);
    if (!node || !node.parent) return;
    const pField = tree.parentField(field);
    if (!pField) return;
    state[pField] = withId((_a = state[pField]) != null ? _a : [], node.parent);
    autoSelectAncestors(state, tree, pField, node.parent);
  }
  function cascadeRemove(state, tree, field, id) {
    for (const childField of tree.childFields(field)) {
      const selected = state[childField];
      if (!selected || selected.length === 0) continue;
      const descendants = selected.filter(
        (childId) => {
          var _a;
          return ((_a = tree.nodeById(childField, childId)) == null ? void 0 : _a.parent) === id;
        }
      );
      for (const d of descendants) {
        state[childField] = without(state[childField], d);
        cascadeRemove(state, tree, childField, d);
      }
    }
  }

  // core/filters.ts
  var DEFAULT_KEYWORD_FIELDS = [
    "jobName",
    "title",
    "category",
    "subCategory",
    "city",
    "state",
    "country",
    "location",
    "fullDescription",
    "fullAddressForSearch",
    "referenceNumber",
    "tags"
  ];
  var LOCATION_FIELDS = [
    "fullAddress",
    "fullAddressForSearch",
    "city",
    "state",
    "country",
    "location"
  ];
  var MILES_TO_KM = 1.60934;
  var DEFAULT_RANGE = 50;
  var RESERVED = /* @__PURE__ */ new Set([
    "keyword",
    "geo",
    "geoRange",
    "geoAddress",
    "geoIn",
    "location",
    "salaryFrom",
    "salaryTo"
  ]);
  function includesCI(value, term) {
    if (typeof value !== "string") return false;
    return value.toLowerCase().includes(term);
  }
  function matchKeyword(job, term, fields = DEFAULT_KEYWORD_FIELDS) {
    const t = term.toLowerCase().trim();
    if (t === "") return true;
    return fields.some((f) => includesCI(job[f], t));
  }
  function matchLocation(job, term) {
    return matchKeyword(job, term, LOCATION_FIELDS);
  }
  function haversineKm(a, b) {
    const R = 6371;
    const toRad = (deg) => deg * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }
  function rangeToKm(rawRange, proximityDiameter) {
    const isMiles = (proximityDiameter || "6371") !== "12756";
    return isMiles ? rawRange * MILES_TO_KM : rawRange;
  }
  function jobPoint(job) {
    const lat = parseFloat(String(job.latitude));
    const lon = parseFloat(String(job.longitude));
    if (job.latitude == null || job.longitude == null || isNaN(lat) || isNaN(lon)) {
      return null;
    }
    return { lat, lon };
  }
  function withinRange(job, geo, rangeKm) {
    if (!geo || geo.length === 0) return true;
    const p = jobPoint(job);
    if (!p) return false;
    return geo.some((g) => haversineKm(g, p) <= rangeKm);
  }
  function asStrings(v) {
    return (v != null ? v : []).map((x) => String(x));
  }
  function applyFilters(jobs, state, opts = {}) {
    var _a, _b;
    const keys = Object.keys(state);
    if (keys.length === 0) return jobs.slice();
    const keywordTerms = asStrings(state.keyword);
    const locationTerms = asStrings(state.location);
    const geoPoints = (_a = state.geo) != null ? _a : [];
    const hasGeo = geoPoints.length > 0;
    const rawRange = state.geoRange && state.geoRange[0] != null ? parseFloat(String(state.geoRange[0])) : (_b = opts.defaultRange) != null ? _b : DEFAULT_RANGE;
    const rangeKm = rangeToKm(rawRange, opts.proximityDiameter);
    return jobs.filter((job) => {
      var _a2;
      if (keywordTerms.length > 0 && !keywordTerms.some((t) => matchKeyword(job, t, opts.keywordFields))) {
        return false;
      }
      if (locationTerms.length > 0 && !locationTerms.some((t) => matchLocation(job, t))) {
        return false;
      }
      if (hasGeo && !withinRange(job, geoPoints, rangeKm)) {
        return false;
      }
      for (const f of keys) {
        if (RESERVED.has(f)) continue;
        const vals = asStrings(state[f]);
        if (vals.length === 0) continue;
        const jobVal = String((_a2 = job[f]) != null ? _a2 : "");
        if (!vals.includes(jobVal)) return false;
      }
      return true;
    });
  }

  // core/jobs.ts
  var DEFAULT_LEVELS = [
    { field: "jobTypeID", labelKey: "jobType", idKey: "jobTypeID" },
    { field: "professionID", labelKey: "category", idKey: "professionID", seoKey: "professionSeo", parentField: "jobTypeID" },
    { field: "roleID", labelKey: "subCategory", idKey: "roleID", seoKey: "roleSeo", parentField: "professionID" }
  ];
  function extractJobs(raw) {
    if (Array.isArray(raw)) {
      return raw.map((v) => {
        var _a;
        return (_a = v == null ? void 0 : v.data) != null ? _a : v;
      });
    }
    const values = raw == null ? void 0 : raw.values;
    if (Array.isArray(values)) return values.map((v) => v.data);
    return [];
  }
  function sortJobs(jobs, sort) {
    const dir = sort.direction === "asc" ? 1 : -1;
    return jobs.slice().sort((x, y) => {
      const a = x[sort.field];
      const b = y[sort.field];
      if (a === b) return 0;
      if (a == null) return 1;
      if (b == null) return -1;
      return a > b ? dir : -dir;
    });
  }
  function memoKey(state, sort) {
    const parts = Object.keys(state).sort().map((k) => `${k}=${JSON.stringify(state[k])}`);
    return `${parts.join("&")}::${sort.field}:${sort.direction}`;
  }
  function buildModel(jobs, cfg, opts = {}) {
    var _a, _b;
    const levels = (_a = opts.levels) != null ? _a : DEFAULT_LEVELS;
    const filterFn = (_b = opts.filterFn) != null ? _b : applyFilters;
    const filterOpts = { proximityDiameter: cfg.proximityDiameter };
    const all = jobs.slice();
    let cacheKey = null;
    let cached = null;
    const compute = (state, sort) => {
      const filtered = filterFn(all, state, filterOpts);
      const sorted = sortJobs(filtered, sort);
      const facets = buildHierarchy(
        sorted.map((j) => ({ data: j })),
        { levels }
      );
      cached = { sorted, facets, total: sorted.length };
    };
    return {
      all: () => all,
      query(state, sort, page, pageSize) {
        const key = memoKey(state, sort);
        if (key !== cacheKey || cached === null) {
          cacheKey = key;
          compute(state, sort);
        }
        const c = cached;
        const start = pageSize > 0 ? page * pageSize : 0;
        const end = pageSize > 0 ? start + pageSize : void 0;
        return {
          page: c.sorted.slice(start, end),
          matching: c.sorted,
          total: c.total,
          facets: c.facets
        };
      }
    };
  }
  async function loadJobs(sdk, cfg, opts = {}) {
    const site = await sdk.site();
    const raw = await sdk.fetchJobs(site.siteID);
    return buildModel(extractJobs(raw), cfg, opts);
  }

  // core/geo.ts
  var GEOCODE_BASE = "https://geocode.maps.co/search";
  function geocodeUrl(term, apiKey) {
    return `${GEOCODE_BASE}?q=${encodeURIComponent(term)}&api_key=${apiKey}`;
  }
  async function geocode(term, apiKey, fetchImpl = fetch) {
    const q = term.trim();
    if (q === "") return [];
    const res = await fetchImpl(geocodeUrl(q, apiKey));
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    return rows.map((r) => {
      var _a;
      return {
        label: String((_a = r.display_name) != null ? _a : ""),
        lat: parseFloat(String(r.lat)),
        lon: parseFloat(String(r.lon))
      };
    }).filter((r) => !isNaN(r.lat) && !isNaN(r.lon));
  }
  function debounce(fn, delayMs) {
    let timer;
    return (...args) => {
      if (timer !== void 0) clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delayMs);
    };
  }

  // core/dom.ts
  function delegate(root, eventType, selector, handler) {
    const listener = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const matched = target.closest(selector);
      if (matched && root.contains(matched)) {
        handler(event, matched);
      }
    };
    root.addEventListener(eventType, listener);
    return () => root.removeEventListener(eventType, listener);
  }
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null) continue;
      if (key === "class") {
        node.className = String(value);
      } else if (key === "text") {
        node.textContent = String(value);
      } else if (key === "html") {
        node.innerHTML = String(value);
      } else if (key === "dataset") {
        for (const [dk, dv] of Object.entries(value)) {
          node.dataset[dk] = String(dv);
        }
      } else {
        node.setAttribute(key, String(value));
      }
    }
    for (const child of children) {
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  }
  function setHtml(node, html) {
    node.innerHTML = html;
  }
  var KEY_ATTR = "data-key";
  function renderList(container, items, keyOf, renderItem) {
    var _a;
    const existing = /* @__PURE__ */ new Map();
    for (const child of Array.from(container.children)) {
      const key = child.getAttribute(KEY_ATTR);
      if (key !== null) existing.set(key, child);
    }
    const nextKeys = /* @__PURE__ */ new Set();
    let ref = container.firstChild;
    for (const item of items) {
      const key = keyOf(item);
      nextKeys.add(key);
      const prev = (_a = existing.get(key)) != null ? _a : null;
      const node = renderItem(item, prev);
      node.setAttribute(KEY_ATTR, key);
      if (node === ref) {
        ref = node.nextSibling;
      } else {
        container.insertBefore(node, ref);
      }
    }
    for (const [key, node] of existing) {
      if (!nextKeys.has(key)) container.removeChild(node);
    }
  }

  // core/pubsub.ts
  var MESSAGES = Object.freeze({
    FILTER_CHANGE: "job-search-submit",
    RESULTS_READY: "shazamme:results-ready",
    LOGIN: "site-auth",
    SAVE_JOB: "job-results-save-job"
  });
  function defineChannel(message) {
    return {
      message,
      publish(sdk, payload) {
        sdk.pub(message, payload);
      },
      subscribe(sdk, cb) {
        const handler = (payload) => cb(payload);
        sdk.sub(message, handler);
        return () => sdk.unsub(message, handler);
      }
    };
  }
  var filterChangeChannel = defineChannel(MESSAGES.FILTER_CHANGE);
  var resultsReadyChannel = defineChannel(MESSAGES.RESULTS_READY);
  var loginChannel = defineChannel(MESSAGES.LOGIN);
  var saveJobChannel = defineChannel(MESSAGES.SAVE_JOB);
  function onFilterChange(sdk, cb) {
    return filterChangeChannel.subscribe(sdk, cb);
  }

  // core/salary.ts
  function str(v) {
    if (typeof v === "string") return v.trim();
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
    return "";
  }
  function amount(v) {
    const n = parseFloat(str(v).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
  var BARE_NUMBER_RE = /^-?\d+(\.\d+)?$/;
  function shownText(v) {
    const text = str(v);
    if (typeof v === "number" || BARE_NUMBER_RE.test(text)) return amount(text) ? text : "";
    return text;
  }
  function isSalaryHidden(f) {
    const v = f.isDisplaySalary;
    if (v == null || typeof v === "string" && v.trim() === "") return false;
    return !coerceBool(v, true);
  }

  // widgets/job-results-v2/salary-line.ts
  function cardSalary(job, { wording }) {
    const row = job;
    if (isSalaryHidden(row)) return "";
    const salary = shownText(row.salary);
    return wording ? shownText(row.salaryText) || salary : salary;
  }

  // widgets/job-results-v2/cards.ts
  var MS_PER_DAY = 864e5;
  var NEW_JOB_MAX_DAYS = 1;
  function str2(job, key) {
    const v = job[key];
    return v == null ? "" : String(v);
  }
  function jobKey(job) {
    return str2(job, "jobID") || str2(job, "referenceNumber") || str2(job, "jobName");
  }
  function slugOf(job) {
    const url = str2(job, "jobURL");
    if (url) {
      const parts = url.split("/").filter(Boolean);
      if (parts.length > 0) return parts[parts.length - 1];
    }
    return str2(job, "referenceNumber") || str2(job, "jobID");
  }
  function detailsHref(job, cfg) {
    return `${cfg.detailsPage}/${slugOf(job)}`;
  }
  function safeExternal(url) {
    return /^(https?:\/\/|\/)/i.test(url.trim()) ? url : "";
  }
  function applyHref(job, cfg) {
    const own = safeExternal(str2(job, "applicationURL"));
    if (own) return own;
    const joiner = cfg.applicationPage.includes("?") ? "&" : "?";
    return `${cfg.applicationPage}${joiner}jobID=${encodeURIComponent(str2(job, "jobID"))}`;
  }
  function postedDate(job) {
    const raw = str2(job, "changedOnUTC");
    const t = Date.parse(raw);
    return Number.isNaN(t) ? "" : new Date(t).toISOString().slice(0, 10);
  }
  function timeSince(job) {
    const raw = str2(job, "changedOnUTC");
    const then = Date.parse(raw);
    if (Number.isNaN(then)) return "";
    const days = Math.floor((Date.now() - then) / MS_PER_DAY);
    if (days <= 0) return "today";
    if (days === 1) return "1 day ago";
    if (days < 30) return `${days} days ago`;
    const months = Math.floor(days / 30);
    return months === 1 ? "1 month ago" : `${months} months ago`;
  }
  function isNew(job) {
    const then = Date.parse(str2(job, "changedOnUTC"));
    if (Number.isNaN(then)) return false;
    return Date.now() - then <= NEW_JOB_MAX_DAYS * MS_PER_DAY;
  }
  function locationText(job, cfg) {
    const { city, state, country } = cfg.cardFields;
    const parts = [city ? str2(job, "city") : "", state ? str2(job, "state") : ""].filter(Boolean);
    if (parts.length > 0) return parts.join(", ");
    if (!country) return "";
    return str2(job, "country") || (city && state ? str2(job, "location") : "");
  }
  function detailRows(job, cfg) {
    const show = cfg.cardFields;
    const rows = [];
    const loc = locationText(job, cfg);
    if (loc) rows.push(`<div class="shmLocation">${escapeHtml(loc)}</div>`);
    const salary = show.salary ? cardSalary(job, { wording: false }) : "";
    if (salary) rows.push(`<div class="shmSalary">${escapeHtml(salary)}</div>`);
    const workType = show.workType ? str2(job, "workType") : "";
    if (workType) rows.push(`<div class="work-type">${escapeHtml(workType)}</div>`);
    const workModel = show.workModel ? str2(job, "workModel") : "";
    if (workModel) rows.push(`<div class="work-model">${escapeHtml(workModel)}</div>`);
    const category = show.category ? str2(job, "category") : "";
    if (category) rows.push(`<div class="jobCategory">${escapeHtml(category)}</div>`);
    return rows.join('<div class="shmDetailsDivider shmDividerEnabled">|</div>');
  }
  function escapeHtml(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function decodeEntities(text) {
    if (!text.includes("&")) return text;
    const area = document.createElement("textarea");
    area.innerHTML = text;
    return area.value;
  }
  function plainText(html) {
    const text = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ").replace(/<\/?[a-z][^<>]*>|<!--[\s\S]*?-->/gi, " ");
    return decodeEntities(text).replace(/\s+/g, " ").trim();
  }
  function truncateText(text, max) {
    if (max <= 0 || text.length <= max) return text;
    const space = text.slice(0, max + 1).lastIndexOf(" ");
    const cut = space >= max / 2 ? text.slice(0, space) : text.slice(0, max);
    const kept = /[\uD800-\uDBFF]$/.test(cut) ? cut.slice(0, -1) : cut;
    return `${kept.replace(/[\s,;:.\-–—]+$/, "")}\u2026`;
  }
  function descriptionText(job, cfg) {
    if (!cfg.showShortDescription) return "";
    return truncateText(plainText(str2(job, "shortDescription")), cfg.shortDescriptionLength);
  }
  function descriptionStyle(cfg) {
    return `text-align: ${cfg.shortDescriptionAlign} !important`;
  }
  function classicCardHtml(job, cfg) {
    const details = escapeHtml(detailsHref(job, cfg));
    const apply = escapeHtml(applyHref(job, cfg));
    const name = escapeHtml(str2(job, "jobName") || str2(job, "title"));
    const posted = cfg.cardFields.posted ? timeSince(job) : "";
    const description = descriptionText(job, cfg);
    return `
    <div class="shmJobItemDetails">
      ${cfg.cardFields.newTag && isNew(job) ? '<span class="shmTag job-new">New</span>' : ""}
      ${posted ? `<div class="shmTimePostedText">${escapeHtml(cfg.postedText)} ${escapeHtml(posted)}</div>` : ""}
      <div class="shmJobItemUpper">
        <div class="shmJobtitle"><a href="${details}" class="shmJobtitle" data-rel="link-job-name">${name}</a></div>
        <div class="shmUpperRight">
          <div class="shmCTA">
            <div class="shmSaveJob" data-rel="action-save-job" data-save-id="">
              <span class="active">${escapeHtml(cfg.unsaveJobText)}</span>
              <span class="inactive">${escapeHtml(cfg.saveJobText)}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="shmJobDetails">
        <div class="shmJobDetailsPanel shmJobDetailsLeft">${detailRows(job, cfg)}</div>
      </div>
      ${description ? `<div class="shmShortDescription" data-rel="label-job-description" style="${descriptionStyle(cfg)}">${escapeHtml(description)}</div>` : ""}
    </div>
    <div class="shmButtonLinks">
      ${cfg.showApplyButton ? `<a class="shmGoApply" href="${apply}"><span class="text">${escapeHtml(cfg.applyNowLabel)}</span></a>` : ""}
      ${cfg.showReadMoreButton ? `<a class="shmGoReadMore" href="${details}"><span class="text">${escapeHtml(cfg.readMoreLabel)}</span></a>` : ""}
    </div>`;
  }
  var ICONS = {
    workType: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg>',
    salary: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5M4 19h16M8 15l3-4 3 3 5-7"/></svg>',
    location: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    category: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>'
  };
  var SIMPLE_META_CLASS = {
    workType: "workType",
    salary: "salaryText",
    location: "locationText",
    category: "jobCategory"
  };
  function simple(cfg, cls) {
    return cfg.legacyLayout === "simple" ? ` ${cls}` : "";
  }
  function metaRows(job, cfg) {
    const show = cfg.cardFields;
    const rows = [];
    const workBits = [show.workType ? str2(job, "workType") : "", show.workModel ? str2(job, "workModel") : ""].filter(Boolean);
    if (workBits.length > 0) rows.push(["workType", workBits.join(" \xB7 ")]);
    const salary = show.salary ? cardSalary(job, { wording: true }) : "";
    if (salary) rows.push(["salary", salary]);
    const loc = locationText(job, cfg);
    if (loc) rows.push(["location", loc]);
    const category = show.category ? str2(job, "category") : "";
    if (category) rows.push(["category", category]);
    return rows.map(
      ([field, value]) => `<li class="sjr-meta__item${simple(cfg, SIMPLE_META_CLASS[field])}" data-field="${field}">${ICONS[field] || ""}<span>${escapeHtml(value)}</span></li>`
    ).join("");
  }
  function modernCardHtml(job, cfg) {
    const details = escapeHtml(detailsHref(job, cfg));
    const apply = escapeHtml(applyHref(job, cfg));
    const name = escapeHtml(str2(job, "jobName") || str2(job, "title"));
    const posted = cfg.cardFields.posted ? timeSince(job) : "";
    const iso = postedDate(job);
    const description = descriptionText(job, cfg);
    return `
    <div class="sjr-card__header">
      ${cfg.cardFields.newTag && isNew(job) ? `<span class="sjr-tag${simple(cfg, "newTag")}" data-rel="tag-new">New</span>` : ""}
      ${posted ? `<time class="sjr-card__eyebrow${simple(cfg, "TimeSincePosted")}"${iso ? ` datetime="${iso}"` : ""}>${escapeHtml(cfg.postedText)} ${escapeHtml(posted)}</time>` : ""}
      <h3 class="sjr-card__title${simple(cfg, "jobResultTitle")}"><a href="${details}"${simple(cfg, "jobResultTitle") ? ' class="jobResultTitle"' : ""} data-rel="link-job-name">${name}</a></h3>
    </div>
    <div class="sjr-card__body">
      <ul class="sjr-meta">${metaRows(job, cfg)}</ul>
      ${description ? `<p class="sjr-card__desc" data-rel="label-job-description" style="${descriptionStyle(cfg)}">${escapeHtml(description)}</p>` : ""}
      <div class="sjr-card__actions">
        <button class="sjr-save" type="button" data-rel="action-save-job" data-save-id="">
          <span class="active">${escapeHtml(cfg.unsaveJobText)}</span>
          <span class="inactive">${escapeHtml(cfg.saveJobText)}</span>
        </button>
        <span class="sjr-actions-group">
          ${cfg.showApplyButton ? `<a class="sjr-btn sjr-btn--primary${simple(cfg, "applyActionButton")}" href="${apply}"><span class="text">${escapeHtml(cfg.applyNowLabel)}</span></a>` : ""}
          ${cfg.showReadMoreButton ? `<a class="sjr-btn${simple(cfg, "readMoreActionButton")}" href="${details}"><span class="text">${escapeHtml(cfg.readMoreLabel)}</span></a>` : ""}
        </span>
      </div>
    </div>`;
  }
  function buildCard(job, cfg) {
    const modern = cfg.cardTemplate === "modern";
    const card = el(modern ? "article" : "div", {
      class: modern ? `sjr-card${simple(cfg, "shmJobResultSimple")}` : "shmJobResultStd shmJobResult"
    });
    card.setAttribute("data-rel", "article-job-result");
    card.setAttribute("data-id", str2(job, "jobID"));
    setHtml(card, modern ? modernCardHtml(job, cfg) : classicCardHtml(job, cfg));
    return card;
  }
  function renderCards(container, result, cfg) {
    if (result.page.length === 0) {
      setHtml(container, `<div class="shmNoResults sjr-empty">${escapeHtml(cfg.noResultsText)}</div>`);
      return;
    }
    container.querySelectorAll(".sjr-empty").forEach((node) => node.remove());
    renderList(
      container,
      result.page,
      (job) => jobKey(job),
      (job, existing) => existing != null ? existing : buildCard(job, cfg)
    );
  }
  function renderCount(root, total, cfg) {
    const nodes = root.querySelectorAll('[data-rel="label-results-count"]');
    for (const node of Array.from(nodes)) node.textContent = String(total);
    if (cfg.resultMessage === "" && cfg.resultMessagePlural === "") return;
    const message = total === 1 ? cfg.resultMessage : cfg.resultMessagePlural || cfg.resultMessage;
    root.querySelectorAll('[data-rel="label-results-message"]').forEach((node) => {
      node.textContent = message;
    });
  }

  // widgets/job-results-v2/paging.ts
  var MAX_VISIBLE = 5;
  function windowBounds(page, totalPages) {
    const half = Math.floor(MAX_VISIBLE / 2);
    let start = Math.max(0, page - half);
    const end = Math.min(totalPages, start + MAX_VISIBLE);
    start = Math.max(0, end - MAX_VISIBLE);
    return [start, end];
  }
  function buildButtons(page, totalPages) {
    const buttons = [];
    buttons.push({ label: "<<", page: page - 1, active: false, disabled: page <= 0 });
    const [start, end] = windowBounds(page, totalPages);
    if (start > 0) {
      buttons.push({ label: "1", page: 0, active: page === 0, disabled: false });
      if (start > 1) buttons.push({ label: "...", page: null, active: false, disabled: true });
    }
    for (let i = start; i < end; i++) {
      buttons.push({ label: String(i + 1), page: i, active: i === page, disabled: false });
    }
    if (end < totalPages) {
      if (end < totalPages - 1) buttons.push({ label: "...", page: null, active: false, disabled: true });
      buttons.push({ label: String(totalPages), page: totalPages - 1, active: page === totalPages - 1, disabled: false });
    }
    buttons.push({ label: ">>", page: page + 1, active: false, disabled: page >= totalPages - 1 });
    return buttons;
  }
  function buttonHtml(b) {
    const classes = ["button-paging"];
    if (b.active) classes.push("active");
    if (b.disabled) classes.push("disabled");
    const rel = b.disabled || b.page === null ? "" : ' data-rel="paging-select"';
    const pageAttr = b.page === null ? "" : ` data-page-number="${b.page}"`;
    return `<a class="${classes.join(" ")}"${rel}${pageAttr}>${b.label}</a>`;
  }
  function renderPaging(container, total, pageSize, page) {
    const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 1;
    if (totalPages <= 1) {
      setHtml(container, "");
      return;
    }
    const html = buildButtons(page, totalPages).map(buttonHtml).join("");
    setHtml(container, html);
  }

  // widgets/job-results-v2/facets.ts
  var MASTER_LEVELS = [
    { field: "jobTypeID", labelKey: "jobType", idKey: "jobTypeID" },
    { field: "professionID", labelKey: "category", idKey: "professionID", seoKey: "professionSeo", parentField: "jobTypeID" },
    { field: "roleID", labelKey: "subCategory", idKey: "roleID", seoKey: "roleSeo", parentField: "professionID" },
    { field: "state", labelKey: "state", idKey: "state" },
    { field: "city", labelKey: "city", idKey: "city", parentField: "state" },
    { field: "workTypeID", labelKey: "workType", idKey: "workTypeID" },
    { field: "workModelID", labelKey: "workModel", idKey: "workModelID" },
    { field: "shiftType", labelKey: "shiftType", idKey: "shiftType" }
  ];
  function buildFacetTree(jobs) {
    return buildHierarchy(
      jobs.map((j) => ({ data: j })),
      { levels: MASTER_LEVELS }
    );
  }
  function groupsFor(cfg) {
    const groups = [];
    if (cfg.showJobTypeFilter) groups.push({ title: "Job Type", field: "jobTypeID" });
    if (cfg.showClassificationFilter) {
      const nest = cfg.useSubFilters && cfg.showSubClassificationFilter;
      groups.push({ title: "Classification", field: "professionID", childField: nest ? "roleID" : void 0 });
    }
    if (cfg.showSubClassificationFilter && !cfg.useSubFilters) {
      groups.push({ title: "Sub Classification", field: "roleID" });
    }
    if (cfg.showLocationFilter) {
      groups.push({ title: "Location", field: "state", childField: cfg.useSubFilters ? "city" : void 0 });
      if (!cfg.useSubFilters) groups.push({ title: "Area", field: "city" });
    }
    groups.push({ title: "Work Type", field: "workTypeID" });
    groups.push({ title: "Work Model", field: "workModelID" });
    groups.push({ title: "Shift", field: "shiftType" });
    return groups;
  }
  function isActive(state, field, id) {
    var _a;
    return ((_a = state[field]) != null ? _a : []).includes(id);
  }
  function toggleHtml(node, field, count, active, nested) {
    const tag = nested ? "a" : "div";
    const classes = ["filter-toggle"];
    if (nested) classes.push("filter-nested", "visible");
    if (active) classes.push("active");
    const seo = node.seo ? ` data-filter-path="${escapeHtml(node.seo)}"` : "";
    const parent = node.parent ? ` data-filter-parent-value="${escapeHtml(node.parent)}"` : "";
    const label = `${escapeHtml(node.value)} (${count})`;
    return `<${tag} class="${classes.join(" ")}" href="javascript:void(0)" data-rel="filter-toggle" data-filter-type="${escapeHtml(field)}" data-filter-value="${escapeHtml(node.id)}"${seo}${parent}><input type="checkbox"${active ? " checked" : ""} /> ${label}</${tag}>`;
  }
  function groupHtml(group, tree, state) {
    var _a, _b, _c, _d, _e;
    const nodes = (_a = tree.index[group.field]) != null ? _a : [];
    if (nodes.length === 0) return "";
    const parts = [
      `<p class="filter-title" data-rel="filter-group" data-filter-type="${escapeHtml(group.field)}">${escapeHtml(group.title)}</p>`
    ];
    for (const node of nodes) {
      const count = (_c = (_b = tree.counts[group.field]) == null ? void 0 : _b[node.id]) != null ? _c : 0;
      parts.push(toggleHtml(node, group.field, count, isActive(state, group.field, node.id), false));
      if (group.childField) {
        for (const child of tree.children(group.childField, node.id)) {
          const childCount = (_e = (_d = tree.counts[group.childField]) == null ? void 0 : _d[child.id]) != null ? _e : 0;
          parts.push(
            toggleHtml(child, group.childField, childCount, isActive(state, group.childField, child.id), true)
          );
        }
      }
    }
    return parts.join("");
  }
  function renderFacets(host, tree, cfg, state) {
    const html = groupsFor(cfg).map((g) => groupHtml(g, tree, state)).join("");
    setHtml(host, html);
  }

  // core/maps.ts
  function toLngLat(p) {
    return [p.lon, p.lat];
  }
  var MAPLIBRE_VERSION = "4.7.1";
  var CDN_BASE = `https://cdn.jsdelivr.net/npm/maplibre-gl@${MAPLIBRE_VERSION}/dist`;
  var MAPLIBRE_JS_URL = `${CDN_BASE}/maplibre-gl.js`;
  var MAPLIBRE_CSS_URL = `${CDN_BASE}/maplibre-gl.css`;
  var DEFAULT_STYLE_URL = "https://demotiles.maplibre.org/style.json";
  var loadPromise = null;
  function defaultLoadScript(url) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load ${url}`));
      document.head.appendChild(script);
    });
  }
  function defaultLoadCss(url) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    document.head.appendChild(link);
  }
  function loadMapLibre(loadScript = defaultLoadScript, loadCss = defaultLoadCss, win = window) {
    if (win.maplibregl) return Promise.resolve(win.maplibregl);
    if (loadPromise) return loadPromise;
    loadPromise = (async () => {
      loadCss(MAPLIBRE_CSS_URL);
      await loadScript(MAPLIBRE_JS_URL);
      const gl = win.maplibregl;
      if (!gl) {
        loadPromise = null;
        throw new Error("maplibregl not present on window after load");
      }
      return gl;
    })();
    return loadPromise;
  }
  var DEFAULT_ZOOM = 2;
  var FIT_PADDING = 40;
  function createMap(container, options = {}) {
    var _a, _b, _c;
    const gl = (_a = options.maplibre) != null ? _a : window.maplibregl;
    if (!gl) {
      throw new Error("MapLibre not loaded \u2014 call loadMapLibre() first");
    }
    const map = new gl.Map({
      container,
      style: (_b = options.style) != null ? _b : DEFAULT_STYLE_URL,
      center: options.center ? toLngLat(options.center) : [0, 0],
      zoom: (_c = options.zoom) != null ? _c : DEFAULT_ZOOM
    });
    let markers = [];
    let points = [];
    const clearMarkers = () => {
      for (const m of markers) m.remove();
      markers = [];
    };
    return {
      setMarkers(next) {
        clearMarkers();
        points = next.slice();
        markers = points.map((p) => {
          const marker = new gl.Marker().setLngLat(toLngLat({ lat: p.lat, lon: p.lon }));
          if (p.popupHtml && marker.setPopup) {
            marker.setPopup(new gl.Popup().setHTML(p.popupHtml));
          }
          marker.addTo(map);
          return marker;
        });
      },
      fitToMarkers() {
        if (points.length === 0) return;
        const bounds = new gl.LngLatBounds();
        for (const p of points) bounds.extend(toLngLat({ lat: p.lat, lon: p.lon }));
        map.fitBounds(bounds, { padding: FIT_PADDING });
      },
      on(event, cb) {
        map.on(event, cb);
      },
      destroy() {
        clearMarkers();
        points = [];
        map.remove();
      }
    };
  }

  // widgets/job-results-v2/map-view.ts
  function str3(job, key) {
    const v = job[key];
    return v == null ? "" : String(v);
  }
  function toPoint(job) {
    const lat = parseFloat(str3(job, "latitude"));
    const lon = parseFloat(str3(job, "longitude"));
    if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
    const name = escapeHtml(str3(job, "jobName") || str3(job, "title"));
    const loc = escapeHtml([str3(job, "city"), str3(job, "state")].filter(Boolean).join(", "));
    return {
      id: str3(job, "jobID") || str3(job, "referenceNumber") || name,
      lat,
      lon,
      popupHtml: `<div class="gmapInfoContainer"><div class="gmapTitle">${name}</div><div>${loc}</div></div>`
    };
  }
  var MapView = class {
    constructor(container) {
      this.container = container;
      this.adapter = null;
      this.pending = [];
    }
    get isReady() {
      return this.adapter !== null;
    }
    /** Load MapLibre (once) and create the map, then paint the pending markers. */
    async ensure() {
      if (this.adapter) return;
      await loadMapLibre();
      this.adapter = createMap(this.container);
      this.setJobs(this.pending);
    }
    /** Update markers from a set of jobs. Buffers until the map is ready. */
    setJobs(jobs) {
      this.pending = jobs.slice();
      if (!this.adapter) return;
      const points = jobs.map(toPoint).filter((p) => p !== null);
      this.adapter.setMarkers(points);
      this.adapter.fitToMarkers();
    }
    destroy() {
      var _a;
      (_a = this.adapter) == null ? void 0 : _a.destroy();
      this.adapter = null;
    }
  };

  // widgets/job-results-v2/defaults.ts
  var norm = (v) => (v == null ? "" : String(v)).trim().toLowerCase();
  function fieldMatches(job, field, values) {
    if (field === "keyword") return values.some((v) => matchKeyword(job, v));
    if (field === "location") return values.some((v) => matchLocation(job, v));
    const raw = job[field];
    const jobValues = field === "tags" ? String(raw != null ? raw : "").split(",").map(norm) : [norm(raw)];
    return values.some((v) => jobValues.includes(norm(v)));
  }
  function hasDefaults(defaults) {
    return Object.keys(defaults).length > 0;
  }
  function inDefaultScope(job, defaults) {
    return Object.entries(defaults).every(([field, values]) => fieldMatches(job, field, values));
  }

  // widgets/job-results-v2/state.ts
  var DEFAULT_SORT = { field: "changedOnUTC", direction: "desc" };
  var DEFAULT_GEO_RANGE = 50;
  function initialState() {
    return {
      facets: {},
      keyword: "",
      location: "",
      geo: null,
      geoAddress: "",
      geoRange: DEFAULT_GEO_RANGE,
      sort: DEFAULT_SORT,
      page: 0
    };
  }
  function patch(state, next) {
    return { ...state, ...next };
  }
  function toFilterInput(state) {
    const input = {};
    for (const [k, v] of Object.entries(state.facets)) {
      if (v.length > 0) input[k] = [...v];
    }
    const keyword = state.keyword.trim();
    if (keyword !== "") input.keyword = [keyword];
    if (state.geo) {
      input.geo = [state.geo];
      input.geoRange = [state.geoRange];
      if (state.geoAddress) input.geoAddress = [state.geoAddress];
    } else {
      const location = state.location.trim();
      if (location !== "") input.location = [location];
    }
    return input;
  }

  // widgets/job-results-v2/index.ts
  var GEOCODE_DEBOUNCE_MS = 500;
  var INPUT_DEBOUNCE_MS = 400;
  var SDK_READY_TIMEOUT_MS = 1200;
  var FAKE_JOBS = [
    { jobID: "1", jobName: "Senior Nurse", category: "Healthcare", jobType: "Permanent", jobTypeID: "perm", professionID: "health", city: "London", state: "England", workType: "Full Time", changedOnUTC: (/* @__PURE__ */ new Date()).toISOString() },
    { jobID: "2", jobName: "Site Engineer", category: "Construction", jobType: "Contract", jobTypeID: "contract", professionID: "build", city: "Manchester", state: "England", workType: "Contract", changedOnUTC: (/* @__PURE__ */ new Date()).toISOString() }
  ];
  function $one(root, sel) {
    return root.querySelector(sel);
  }
  function readHash() {
    var _a;
    try {
      const raw = window.location.hash.replace(/^#/, "");
      if (!raw) return {};
      const parsed = JSON.parse(decodeURIComponent(raw));
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      if (!("facets" in parsed) && !("keyword" in parsed)) return {};
      return { facets: (_a = parsed.facets) != null ? _a : {}, keyword: typeof parsed.keyword === "string" ? parsed.keyword : "" };
    } catch (e) {
      return {};
    }
  }
  function writeHash(state) {
    const payload = JSON.stringify({ facets: state.facets, keyword: state.keyword });
    window.history.replaceState(null, "", `#${encodeURIComponent(payload)}`);
  }
  async function ensureSdkReady(shazamme, data) {
    const s = shazamme;
    const d = data;
    const sid = s._sid || d.siteId || d.siteID;
    if (!sid) return;
    s._sid = s._sid || sid;
    if (s._site) return;
    if (typeof s.ready === "function") {
      try {
        await Promise.race([
          Promise.resolve(s.ready(s._sid, d.page)),
          new Promise((resolve) => setTimeout(resolve, SDK_READY_TIMEOUT_MS))
        ]);
      } catch (e) {
      }
    }
  }
  function jobResults(ctx) {
    var _a;
    const { element, data, shazamme } = ctx;
    const cfg = readConfig(data);
    const sdk = wrapSdk(shazamme);
    const proximityEnabled = cfg.showLocationFilter && cfg.geocodeApiKey.trim() !== "";
    const details = $one(element, ".section-details");
    const listEl = $one(element, '[data-rel="job-results-list"]');
    const pagingEl = $one(element, '[data-rel="job-results-paging"]');
    const facetHost = $one(element, '[data-rel="filter-attribute"]');
    const sidebar = $one(element, '[data-rel="filter-sidebar"]');
    const actionBar = $one(element, '[data-rel="action-bar"]');
    const mapWrap = $one(element, '[data-rel="job-results-map"]');
    const mapContainer = $one(element, "#shmMap");
    const listWrap = $one(element, ".shmResultViewPagination");
    if (!details || !listEl) return;
    let model;
    let tree;
    let state = { ...initialState(), ...readHash() };
    let lastPage = [];
    let lastMatching = [];
    let currentUser = null;
    const mapView = mapContainer ? new MapView(mapContainer) : null;
    const mainContainer = (_a = $one(element, "[data-shm-main]")) != null ? _a : element;
    mainContainer.style.visibility = "hidden";
    let revealed = false;
    let hideNav = false;
    const GRID_COLUMNS = "repeat(auto-fill, minmax(min(100%, max(var(--sjr-card-min, 190px), calc((100% - 60px) / 4))), 1fr))";
    const fillRow = (el2) => {
      if (!el2) return;
      el2.style.setProperty("flex", "1 1 100%", "important");
      el2.style.setProperty("max-width", "100%", "important");
      el2.style.setProperty("width", "100%", "important");
    };
    function applyGridLayout() {
      if (!hideNav) return;
      fillRow(element);
      fillRow(element.parentElement);
      fillRow(details);
      const list = listEl;
      list.style.setProperty("display", "grid", "important");
      list.style.setProperty("grid-template-columns", GRID_COLUMNS, "important");
      list.style.setProperty("gap", "20px", "important");
      list.querySelectorAll('[data-rel="article-job-result"]').forEach((card) => {
        card.style.setProperty("grid-column", "auto", "important");
        card.style.setProperty("width", "auto", "important");
        card.style.setProperty("margin", "0", "important");
      });
    }
    function syncKeywordInput() {
      const box = sidebar == null ? void 0 : sidebar.querySelector('[data-keyword-field="keyword"]');
      if (!box || box.value === state.keyword || document.activeElement === box) return;
      box.value = state.keyword;
    }
    function render() {
      const input = toFilterInput(state);
      const result = model.query(input, state.sort, state.page, cfg.pageSize);
      lastPage = result.page;
      lastMatching = result.matching;
      renderCards(listEl, result, cfg);
      applyGridLayout();
      renderCount(element, result.total, cfg);
      if (pagingEl) renderPaging(pagingEl, result.total, cfg.pageSize, state.page);
      element.classList.add("shaz-job-results");
      if (facetHost) renderFacets(facetHost, tree, cfg, state.facets);
      syncKeywordInput();
      if (mapView == null ? void 0 : mapView.isReady) mapView.setJobs(result.matching);
      writeHash(state);
      resultsReadyChannel.publish(sdk, { total: result.total });
      if (!revealed) {
        revealed = true;
        mainContainer.classList.add("shm-ready");
        mainContainer.style.setProperty("visibility", "visible", "important");
      }
    }
    function applyTokens() {
      element.classList.add("shaz-job-results");
      const tokens = [
        ["--sjr-accent", cfg.accentColour],
        ["--sjr-header-bg", cfg.headerBackground],
        ["--sjr-radius", cfg.cardRadius]
      ];
      for (const [name, value] of tokens) {
        if (value) element.style.setProperty(name, value);
      }
      element.setAttribute("data-card-template", cfg.cardTemplate);
      if (cfg.cardTemplate === "modern" && listEl) listEl.classList.add("sjr-list");
    }
    function applyResultsHeader() {
      var _a2;
      const countRow = $one(element, ".shmResultCountContainer");
      if (countRow && !cfg.showResultsRow) countRow.style.setProperty("display", "none", "important");
      if (actionBar && !cfg.showActionBar) actionBar.style.setProperty("display", "none", "important");
      const viewToggle = $one(element, '[data-rel="view-toggle"]');
      if (viewToggle && !cfg.showViewToggle) viewToggle.style.setProperty("display", "none", "important");
      const count = $one(element, '[data-rel="label-results-count"]');
      if (!count || cfg.searchResultsText === "" || $one(element, '[data-rel="label-results-prefix"]')) return;
      const prefix = document.createElement("span");
      prefix.setAttribute("data-rel", "label-results-prefix");
      prefix.textContent = `${cfg.searchResultsText} `;
      (_a2 = count.parentNode) == null ? void 0 : _a2.insertBefore(prefix, count);
    }
    function applyConfigVisibility() {
      applyResultsHeader();
      const locationBlock = $one(element, '[data-rel="filter-location-block"]');
      const proximityBlock = $one(element, '[data-rel="filter-proximity-block"]');
      if (locationBlock) locationBlock.hidden = !cfg.showLocationFilter;
      if (proximityBlock) proximityBlock.hidden = !proximityEnabled;
      const display = $one(element, '[data-rel="geo-range-display"]');
      if (display) display.textContent = `${state.geoRange} ${cfg.proximityDiameter === "6371" ? "mi" : "km"}`;
      const navAlreadyHidden = !!sidebar && getComputedStyle(sidebar).display === "none";
      if (cfg.hideLeftNav || navAlreadyHidden || !sidebar) {
        hideNav = true;
        if (sidebar) sidebar.style.setProperty("display", "none", "important");
        applyGridLayout();
      }
    }
    function setView(view) {
      const isMap = view === "Map";
      if (mapWrap) mapWrap.hidden = !isMap;
      if (listWrap) listWrap.hidden = isMap;
      actionBar == null ? void 0 : actionBar.querySelectorAll('[data-toggle="results-view"]').forEach((b) => b.classList.toggle("active", b.getAttribute("data-view") === view));
      if (isMap && mapView) {
        mapView.setJobs(lastMatching);
        mapView.ensure().catch(() => void 0);
      }
    }
    function showPredictions(results) {
      const host = $one(element, '[data-rel="geo-prediction"]');
      if (!host) return;
      if (results.length === 0) {
        setHtml(host, "");
        host.style.display = "none";
        return;
      }
      const rows = results.slice(0, 6).map(
        (r) => `<a href="javascript:void(0)" class="result-text" data-value="${r.lat},${r.lon}" data-label="${escapeHtml(r.label)}">${escapeHtml(r.label)}</a>`
      ).join("");
      setHtml(host, `${rows}<a href="javascript:void(0)" class="result-text close" data-value="" data-label="">close</a>`);
      host.style.display = "flex";
    }
    const runGeocode = debounce((term) => {
      geocode(term, cfg.geocodeApiKey).then(showPredictions).catch(() => void 0);
    }, GEOCODE_DEBOUNCE_MS);
    const applyKeyword = debounce((field, value) => {
      if (field === "keyword") {
        state = patch(state, { keyword: value, page: 0 });
      } else if (field === "location") {
        state = patch(state, { location: value, geo: null, geoAddress: "", page: 0 });
        if (proximityEnabled && value.trim() !== "") runGeocode(value);
      }
      render();
    }, INPUT_DEBOUNCE_MS);
    function wireEvents() {
      if (sidebar) {
        delegate(sidebar, "click", '[data-rel="filter-toggle"]', (ev, matched) => {
          ev.preventDefault();
          const field = matched.getAttribute("data-filter-type");
          const id = matched.getAttribute("data-filter-value");
          if (!field || !id) return;
          state = patch(state, { facets: toggleFacet(state.facets, tree, field, id), page: 0 });
          render();
        });
        delegate(sidebar, "input", '[data-rel="job-result-filter-keyword"]', (_ev, matched) => {
          var _a2;
          const field = (_a2 = matched.getAttribute("data-keyword-field")) != null ? _a2 : "";
          applyKeyword(field, matched.value);
        });
        delegate(sidebar, "click", '[data-rel="job-result-filter-keyword-clear"]', (_ev, matched) => {
          const field = matched.getAttribute("data-keyword-field");
          if (field === "keyword") state = patch(state, { keyword: "", page: 0 });
          else if (field === "location") state = patch(state, { location: "", geo: null, geoAddress: "", page: 0 });
          const input = sidebar.querySelector(`[data-keyword-field="${field}"]`);
          if (input) input.value = "";
          render();
        });
        delegate(sidebar, "click", '[data-rel="geo-prediction"] .result-text', (ev, matched) => {
          var _a2, _b;
          ev.preventDefault();
          const value = (_a2 = matched.getAttribute("data-value")) != null ? _a2 : "";
          const label = (_b = matched.getAttribute("data-label")) != null ? _b : "";
          const host = $one(element, '[data-rel="geo-prediction"]');
          if (host) host.style.display = "none";
          if (value === "") return;
          const [lat, lon] = value.split(",").map((n) => parseFloat(n));
          const input = sidebar.querySelector('[data-keyword-field="location"]');
          if (input) input.value = label;
          state = patch(state, { geo: { lat, lon }, geoAddress: label, location: "", page: 0 });
          render();
        });
        delegate(sidebar, "input", '[data-filter="geoRange"]', (_ev, matched) => {
          const val = parseInt(matched.value, 10) || DEFAULT_GEO_RANGE;
          const display = $one(element, '[data-rel="geo-range-display"]');
          if (display) display.textContent = `${val} ${cfg.proximityDiameter === "6371" ? "mi" : "km"}`;
          state = patch(state, { geoRange: val, page: 0 });
          if (state.geo) render();
        });
      }
      if (actionBar) {
        delegate(actionBar, "click", "[data-sort-field]", (ev, matched) => {
          ev.preventDefault();
          const field = matched.getAttribute("data-sort-field");
          const direction = matched.getAttribute("data-sort-direction");
          if (!field || !direction) return;
          actionBar.querySelectorAll("[data-sort-field]").forEach((n) => n.classList.remove("active"));
          matched.classList.add("active");
          state = patch(state, { sort: { field, direction: direction === "asc" ? "asc" : "desc" }, page: 0 });
          render();
        });
        delegate(actionBar, "click", '[data-toggle="results-view"]', (ev, matched) => {
          ev.preventDefault();
          setView(matched.getAttribute("data-view"));
        });
      }
      delegate(details, "click", '[data-rel="paging-select"]', (ev, matched) => {
        var _a2;
        ev.preventDefault();
        const p = parseInt((_a2 = matched.getAttribute("data-page-number")) != null ? _a2 : "0", 10);
        state = patch(state, { page: Number.isNaN(p) ? 0 : p });
        render();
      });
      delegate(details, "click", '[data-rel="action-save-job"], [data-rel="action-unsave-job"]', (ev, matched) => {
        var _a2;
        ev.preventDefault();
        const card = matched.closest('[data-rel="article-job-result"]');
        const jobID = (_a2 = card == null ? void 0 : card.getAttribute("data-id")) != null ? _a2 : "";
        if (jobID === "") return;
        const saving = matched.getAttribute("data-rel") === "action-save-job";
        matched.classList.toggle("active", saving);
        matched.setAttribute("data-rel", saving ? "action-unsave-job" : "action-save-job");
        const action = saving ? "Save Job" : "Delete Saved Job";
        sdk.submit(action, { jobID, candidateID: currentUser == null ? void 0 : currentUser.userID }).catch(() => void 0);
      });
    }
    function onHashChange() {
      var _a2;
      const next = readHash();
      if (next.facets === void 0) return;
      const keyword = (_a2 = next.keyword) != null ? _a2 : "";
      if (keyword === state.keyword && JSON.stringify(next.facets) === JSON.stringify(state.facets)) return;
      state = patch(state, { facets: next.facets, keyword, page: 0 });
      render();
    }
    function subscribe() {
      window.addEventListener("hashchange", onHashChange);
      onFilterChange(sdk, (payload) => {
        var _a2, _b, _c, _d;
        state = patch(state, {
          facets: (_a2 = payload.state) != null ? _a2 : {},
          keyword: (_b = payload.keyword) != null ? _b : "",
          geo: (_c = payload.geo) != null ? _c : null,
          geoRange: (_d = payload.geoRange) != null ? _d : state.geoRange,
          page: 0
        });
        render();
      });
      loginChannel.subscribe(sdk, (user) => {
        currentUser = user;
      });
    }
    (async () => {
      await ensureSdkReady(shazamme, data);
      let isSample = false;
      try {
        model = await loadJobs(sdk, cfg, { levels: MASTER_LEVELS });
      } catch (e) {
        isSample = true;
        model = buildModel(FAKE_JOBS, cfg, { levels: MASTER_LEVELS });
      }
      if (!isSample && hasDefaults(cfg.defaultFilters)) {
        const scoped = model.all().filter((job) => inDefaultScope(job, cfg.defaultFilters));
        model = buildModel(scoped, cfg, { levels: MASTER_LEVELS });
      }
      tree = buildFacetTree(model.all());
      applyTokens();
      applyConfigVisibility();
      wireEvents();
      subscribe();
      render();
    })();
  }
  return __toCommonJS(index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["job-results-v2"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
