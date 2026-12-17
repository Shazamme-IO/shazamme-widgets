/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 7fd39ab3edf6. Registers window.ShazammeWidget["<name>"].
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

  // dist/.gen/quick-nav.index.js
  var quick_nav_index_exports = {};
  __export(quick_nav_index_exports, {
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

  // dist/.gen/quick-nav.index.js
  function legacyController(ctx) {
    var _a;
    ensureScriptLoader();
    var data = ctx.data, element = ctx.element, $ = ctx.$ || window.jQuery || window.$, shazamme = ctx.shazamme || window.shazamme;
    function linkHref(link) {
      var _a2, _b;
      if (typeof link === "string") {
        const text = link.trim();
        if (!text.startsWith("{")) return text;
        return (_b = (_a2 = text.match(/(?:^|[{,]\s*)href=([^,}]*)/)) == null ? void 0 : _a2[1].trim()) != null ? _b : "";
      }
      return typeof (link == null ? void 0 : link.href) === "string" ? link.href.trim() : "";
    }
    const Path = {
      home: data.config.pathHome || "home",
      register: linkHref(data.config.registerURL) || "/register"
    };
    const NAV = ".uqlMainContainer";
    const LIFTED = "data-uql-lifted";
    const LIFT_Z = "100";
    const lowerNav = () => {
      document.querySelectorAll(`[${LIFTED}]`).forEach((el) => {
        el.style.zIndex = el.getAttribute(LIFTED);
        el.removeAttribute(LIFTED);
      });
    };
    const isCovered = (menu) => {
      const link = menu.querySelector(".uqlSignOut") || menu;
      const box = link.getBoundingClientRect();
      if (!box.width || !box.height) return false;
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return !!hit && !menu.contains(hit);
    };
    const liftNav = (menu) => {
      let el = menu.parentElement;
      while (el && el !== document.body) {
        if (!el.hasAttribute(LIFTED) && getComputedStyle(el).position !== "static") {
          el.setAttribute(LIFTED, el.style.zIndex);
          el.style.zIndex = LIFT_Z;
        }
        el = el.parentElement;
      }
    };
    const showSignedOut = ($root) => {
      lowerNav();
      $root.find(".uqlItem,.uqlDivider").removeClass("uqlHideLink");
      $root.find(".uqlControlLinks").addClass("uqlHideLink");
      $root.find(".uqlLoggedInItemsContainer").addClass("uqlHideLink");
    };
    const bindNavClicks = () => {
      var _a2;
      if ((_a2 = window.__uqlQuickNav) == null ? void 0 : _a2.bound) return;
      window.__uqlQuickNav = { ...window.__uqlQuickNav, bound: true };
      document.addEventListener("click", (e) => {
        var _a3;
        const target = e.target instanceof Element ? e.target : (_a3 = e.target) == null ? void 0 : _a3.parentElement;
        const current = window.__uqlQuickNav;
        if (!target || !(current == null ? void 0 : current.w)) return;
        if (target.closest(".uqlSignOut")) {
          new Promise((resolve) => resolve(current.shazamme.firebase().signOut())).then(() => showSignedOut(current.$(NAV))).catch((err) => console.error("quick-nav sign out failed", err));
          return;
        }
        const profile = target.closest(".uqlProfileContainer");
        if (profile) {
          const copy = current.$(profile).closest(NAV);
          const menus = (copy.length ? copy : current.$(document)).find(".uqlLoggedInItemsContainer").toggleClass("uqlHideLink");
          lowerNav();
          menus.not(".uqlHideLink").each((_, menu) => isCovered(menu) && liftNav(menu));
          return;
        }
        if (target.closest(".uqlLoginBtn") && current.shazamme.bag("login-dialog-ready")) {
          e.preventDefault();
          e.stopPropagation();
          current.w.pub("login-dialog-show", { title: current.loginDialogTitle });
        }
      }, true);
    };
    function UX() {
      this.el = $(element);
      this.uri = new URL(window.location.href);
      this.loadScript = (src) => window.__shazLoadScript(src);
      ;
      this.greet = (name) => {
        let decoder = document.createElement("textarea");
        decoder.innerHTML = name != null ? name : "";
        this.el.find(".uqlCandidateInfo").text(` ${decoder.value} `).append('<b class="boardy-caret"></b>');
      };
    }
    const ux = new UX();
    let main = (w) => {
      shazamme.user().then((u) => {
        const manage = (u2) => {
          var _a2, _b, _c;
          if (u2 == null ? void 0 : u2.isVerified) {
            let ttl = /* @__PURE__ */ new Date();
            ttl.setMinutes(ttl.getMinutes() + 2);
            let user = {
              photo: `data:image/jpeg;base64,${(_a2 = u2.candidate) == null ? void 0 : _a2.photo}`,
              greeting: ((_b = u2 == null ? void 0 : u2.candidate) == null ? void 0 : _b.firstName) || (u2 == null ? void 0 : u2.firstName) || "Welcome",
              is: u2.is,
              ttl
            };
            shazamme.store(data.elementId, btoa(unescape(encodeURIComponent(JSON.stringify(user)))));
            ux.el.find(".uqlItem,.uqlDivider").addClass("uqlHideLink");
            ux.el.find(".uqlControlLinks").removeClass("uqlHideLink");
            ux.el.find(".uqprofilePic").attr("src", user.photo);
            ux.greet(user.greeting);
            ux.el.find("[data-user-role]").hide();
            (_c = user.is) == null ? void 0 : _c.forEach((r) => {
              ux.el.find(`[data-user-role]`).each((_, i) => {
                let el = $(i);
                if (r.startsWith(el.attr("data-user-role"))) {
                  el.show();
                }
              });
            });
          } else {
            shazamme.store(data.elementId, null);
            showSignedOut(ux.el);
          }
        };
        w.sub("site-auth", (u2) => {
          manage(u2);
        });
        manage(u);
      });
      window.__uqlQuickNav = { ...window.__uqlQuickNav, w, $, shazamme, loginDialogTitle: data.config.loginDialogTitle };
      bindNavClicks();
      ux.el.find(".loggedInContainer").on("mouseenter", function() {
        $(this).find(".uqlLoginBtn").addClass("uqlLoginBtnActive");
      }).on("mouseleave", function() {
        $(this).find(".uqlLoginBtn").removeClass("uqlLoginBtnActive");
      });
      ux.el.find(".registerContainer").on("mouseenter", function() {
        $(this).find(".uqlRegisterBtn").addClass("uqlRegisterBtnActive");
      }).on("mouseleave", function() {
        $(this).find(".uqlRegisterBtn").removeClass("uqlRegisterBtnActive");
      });
      ux.el.find("[data-href]").each((_, i) => {
        let a = $(i);
        let link = data.config[a.attr("data-href")];
        const href = linkHref(link);
        if (href && typeof link === "object") {
          a.attr({
            href,
            label: link.label,
            raw_url: link.raw_url,
            type: link.type,
            page: link.page
          });
        } else if (href) {
          a.attr("href", href);
        }
      });
      ux.el.find(".uqlRegisterBtn").attr("href", Path.register);
    };
    try {
      let user = JSON.parse(decodeURIComponent(escape(atob(localStorage[data.elementId]))));
      if (new Date(user.ttl) > /* @__PURE__ */ new Date()) {
        ux.el.find(".uqlItem,.uqlDivider").addClass("uqlHideLink");
        ux.el.find(".uqlControlLinks").removeClass("uqlHideLink");
        ux.el.find(".uqprofilePic").attr("src", user.photo);
        ux.greet(user.greeting);
        ux.el.find("[data-user-role]").hide();
        (_a = user.is) == null ? void 0 : _a.forEach((r) => {
          ux.el.find(`[data-user-role]`).each((_, i) => {
            let el = $(i);
            if (r.startsWith(el.attr("data-user-role"))) {
              el.show();
            }
          });
        });
      }
    } catch (e) {
    }
    ux.el.find(".uqlMainContainer").show();
    ux.loadScript("https://sdk.shazamme.io/js/shazamme-1.0.2.min.js").then(() => shazamme.ready(data.siteId, data.page)).then(() => {
      main(shazamme.register("quick-nav", data));
    });
  }
  return __toCommonJS(quick_nav_index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["quick-nav"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
