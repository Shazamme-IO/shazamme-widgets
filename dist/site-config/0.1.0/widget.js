/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build a08d622df728. Registers window.ShazammeWidget["<name>"].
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

  // core/cv-upload.ts
  var CV_EXTENSIONS = ["pdf", "doc", "docx"];
  var CV_MAX_MB = 10;
  var MIME_BY_EXTENSION = {
    pdf: ["application/pdf", "application/x-pdf", "application/acrobat", "applications/vnd.pdf", "text/pdf", "text/x-pdf"],
    doc: ["application/msword", "application/doc", "application/ms-doc", "application/vnd.ms-word", "application/x-msword"],
    docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
  };
  var UNKNOWN_MIME = ["", "application/octet-stream", "binary/octet-stream", "application/x-unknown"];
  var LABELS = { pdf: "PDF", doc: "Word document", docx: "Word document" };
  var fileExtension = (name) => {
    var _a, _b, _c;
    return (_c = (_b = (_a = /\.([a-z0-9]+)$/i.exec(String(name != null ? name : "").trim())) == null ? void 0 : _a[1]) == null ? void 0 : _b.toLowerCase()) != null ? _c : "";
  };
  function cvExtensions(siteList) {
    const asked = (Array.isArray(siteList) ? siteList : String(siteList != null ? siteList : "").split(/[,;\s]+/)).map((s) => String(s).trim().toLowerCase().replace(/^\./, "")).filter((s) => CV_EXTENSIONS.includes(s));
    const list = [...new Set(asked)];
    return list.length ? list : [...CV_EXTENSIONS];
  }
  function cvMaxMb(siteMb) {
    const n = Number(siteMb);
    return Number.isFinite(n) && n > 0 ? Math.min(n, CV_MAX_MB) : CV_MAX_MB;
  }
  var cvRule = (siteList, siteMb) => ({ extensions: cvExtensions(siteList), maxMb: cvMaxMb(siteMb) });
  function cvAccept(rule = cvRule()) {
    const mimes = rule.extensions.map((e) => {
      var _a;
      return (_a = MIME_BY_EXTENSION[e]) == null ? void 0 : _a[0];
    }).filter((m) => Boolean(m));
    return [...rule.extensions.map((e) => `.${e}`), ...new Set(mimes)].join(",");
  }
  var mimeFits = (ext, mime) => {
    var _a;
    return UNKNOWN_MIME.includes(mime) || ((_a = MIME_BY_EXTENSION[ext]) != null ? _a : []).includes(mime);
  };
  function cvFileProblem(file, rule = cvRule()) {
    var _a;
    if (!file) return "type";
    const ext = fileExtension(file.name);
    const mime = String((_a = file.type) != null ? _a : "").trim().toLowerCase().split(";")[0];
    if (!ext || !rule.extensions.includes(ext) || !mimeFits(ext, mime)) return "type";
    if (Number(file.size) > rule.maxMb * 1024 * 1024) return "size";
    return null;
  }
  function cvTypesText(rule = cvRule()) {
    var _a;
    const labels = [...new Set(rule.extensions.map((e) => {
      var _a2;
      return (_a2 = LABELS[e]) != null ? _a2 : e.toUpperCase();
    }))];
    return labels.length > 1 ? `${labels.slice(0, -1).join(", ")} or ${labels[labels.length - 1]}` : (_a = labels[0]) != null ? _a : "";
  }
  var NOUN = { cv: "CV", cover: "cover letter", document: "document" };
  function cvMessage(kind = "cv", rule = cvRule()) {
    var _a;
    const types = cvTypesText(rule);
    const article = /^[aeiou]/i.test(types) ? "an" : "a";
    return `Please upload your ${(_a = NOUN[kind]) != null ? _a : NOUN.cv} as ${article} ${types} (max ${rule.maxMb} MB)`;
  }

  // dist/.gen/site-config.index.js
  function legacyController(ctx) {
    ensureScriptLoader();
    var data = ctx.data, element = ctx.element, $ = ctx.$ || window.jQuery || window.$, shazamme = ctx.shazamme || window.shazamme;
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
      let cvOnly = false;
      const cvRule2 = cvRule("", data.config.maxUploadSize);
      const cvRefused = (f) => {
        if (!cvOnly || !cvFileProblem(f, cvRule2)) {
          return false;
        }
        alert(`${cvMessage("cv", cvRule2)}.`);
        return true;
      };
      ux.el.find("[data-rel=dialog][data-dialog=file]").parents("section").removeClass("hidden");
      w.sub(Message.uploadShow, (o) => {
        var _a;
        let t = (o == null ? void 0 : o.types) || defaultTypes;
        let d = (_a = (t == null ? void 0 : t.find((i) => i.siteCandidateFileTypeID === (o == null ? void 0 : o.defaultType))) || t[0]) == null ? void 0 : _a.siteCandidateFileTypeID;
        files = [];
        cvOnly = (o == null ? void 0 : o.allow) === "cv";
        const input = ux.el.find("[data-rel=dialog][data-dialog=file] input[type=file]");
        if (input.attr("data-shm-accept") === void 0) {
          input.attr("data-shm-accept", input.attr("accept") || "");
        }
        if (cvOnly) {
          input.attr("accept", cvAccept(cvRule2));
        } else if (input.attr("data-shm-accept")) {
          input.attr("accept", input.attr("data-shm-accept"));
        } else {
          input.removeAttr("accept");
        }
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
        if (!f) {
          return;
        }
        if (cvRefused(f)) {
          $(this).val("");
          return;
        }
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
          if (!f || cvRefused(f)) {
            return;
          }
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
    const UPLOAD_BUTTON_SRC = "data:image/svg+xml;utf8," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="52" viewBox="0 0 220 52"><rect width="220" height="52" rx="8" fill="#1f2937"/><path d="M32 33v-12m0 0l-6 6m6-6l6 6M24 37h16" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><text x="52" y="32" fill="#fff" font-family="Arial,Helvetica,sans-serif" font-size="16" font-weight="600">Upload a file</text></svg>'
    );
    function repairUploadButtonImage(img) {
      var _a, _b;
      if (!img || img.tagName !== "IMG" || !((_a = img.closest) == null ? void 0 : _a.call(img, ".file-button"))) return;
      if (img.getAttribute("src") === UPLOAD_BUTTON_SRC) return;
      img.removeAttribute("onerror");
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      (_b = img.closest("picture")) == null ? void 0 : _b.querySelectorAll("source").forEach((source) => source.remove());
      img.setAttribute("src", UPLOAD_BUTTON_SRC);
    }
    function installImageFallback() {
      if (window.__szImageFallback) return;
      window.__szImageFallback = true;
      if (typeof window.handleImageLoadError !== "function") {
        window.handleImageLoadError = (img) => {
          if (!img) return;
          img.onerror = null;
          repairUploadButtonImage(img);
        };
      }
      document.querySelectorAll(".file-button img").forEach((img) => {
        if (img.complete && img.naturalWidth === 0) repairUploadButtonImage(img);
      });
      document.addEventListener("error", (e) => repairUploadButtonImage(e.target), true);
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
      if (!data.inEditor) {
        installImageFallback();
        installPageFixes();
      }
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
