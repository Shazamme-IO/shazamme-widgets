/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build a32981d48809. Registers window.ShazammeWidget["<name>"].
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

  // dist/.gen/upload-dialog.index.js
  var upload_dialog_index_exports = {};
  __export(upload_dialog_index_exports, {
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

  // dist/.gen/upload-dialog.index.js
  function legacyController(ctx) {
    ensureScriptLoader();
    var data = ctx.data, element = ctx.element, $ = ctx.$ || window.jQuery || window.$, shazamme = ctx.shazamme || window.shazamme;
    const Message = {
      uploadShow: "upload-dialog-file-show",
      uploadSubmit: "upload-dialog-file-submit",
      uploadCancel: "upload-dialog-file-cancel",
      ready: "upload-dialog-ready"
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
    const dialog = ux.el.find("[data-rel=dialog][data-dialog=file]");
    let main = (w) => {
      const maxUploadSize = (parseInt(data.config.maxUploadSize) || 10) * 1024 * 1024;
      const cvRule2 = cvRule("", data.config.maxUploadSize);
      let defaultTypes = [];
      let shownTypes = [];
      let cvOnly = false;
      let cvCover = false;
      let files = [];
      let site = null;
      const typeId = (i) => (i == null ? void 0 : i.candidateFileTypeID) || (i == null ? void 0 : i.siteCandidateFileTypeID);
      const isCvType = (t) => cvOnly || Boolean(t && (t === data.config.resumeFileType || t === data.config.coverLetterFileType)) || Boolean(shownTypes.find((i) => typeId(i) === t && (i.isResume || i.isCover)));
      const selectedType = () => dialog.find("[data-rel=candidate-file-type]").val();
      const cvMode = () => isCvType(selectedType());
      const cvKind = () => {
        const t = selectedType();
        const isCover = t === data.config.coverLetterFileType || Boolean(shownTypes.find((i) => typeId(i) === t && i.isCover));
        return cvCover || isCover && !cvOnly ? "cover" : "cv";
      };
      const warnFile = (title, message) => {
        var _a;
        return ((_a = site == null ? void 0 : site.alertDialog({ title, message })) == null ? void 0 : _a.appendTo(ux.el)) || alert($(`<div>${message}</div>`).text());
      };
      const setAccept = () => {
        const input = dialog.find("input[type=file]");
        if (input.attr("data-shm-accept") === void 0) {
          input.attr("data-shm-accept", input.attr("accept") || "");
        }
        if (cvMode()) {
          input.attr("accept", cvAccept(cvRule2));
        } else if (input.attr("data-shm-accept")) {
          input.attr("accept", input.attr("data-shm-accept"));
        } else {
          input.removeAttr("accept");
        }
      };
      const cvRefused = (f) => {
        const problem = cvMode() ? cvFileProblem(f, cvRule2) : null;
        if (problem) {
          warnFile("File not supported", `${cvMessage(cvKind(), cvRule2)}.`);
        }
        return Boolean(problem);
      };
      dialog.parents("section").removeClass("hidden");
      w.sub(Message.uploadShow, (o) => {
        var _a;
        let t = (o == null ? void 0 : o.types) || defaultTypes;
        let d = (_a = (t == null ? void 0 : t.find((i) => i.siteCandidateFileTypeID === (o == null ? void 0 : o.defaultType))) || t[0]) == null ? void 0 : _a.siteCandidateFileTypeID;
        files = [];
        shownTypes = t || [];
        cvOnly = false;
        cvOnly = (o == null ? void 0 : o.allow) === "cv" || !(o == null ? void 0 : o.types) && isCvType(o == null ? void 0 : o.defaultType);
        cvCover = cvOnly && (o == null ? void 0 : o.allow) !== "cv" && (o == null ? void 0 : o.defaultType) === data.config.coverLetterFileType;
        showTypes(t);
        if (data.inEditor || (o == null ? void 0 : o.showFiles)) {
          shazamme.user().then((u) => showFiles(u == null ? void 0 : u.candidate)).then();
        } else {
          dialog.find(".tab-bar").addClass("hidden");
        }
        dialog.find("[data-rel=candidate-file-type]").val(d);
        setAccept();
        dialog.fadeIn().css("display", "flex");
      });
      dialog.on("change", "[data-rel=candidate-file-type]", setAccept);
      dialog.find("input[type=file]").on("change", function() {
        var _a;
        let f = this.files[0];
        if (!f) {
          return;
        }
        if (cvRefused(f)) {
          $(this).val("");
          return;
        }
        if (f.size > maxUploadSize) {
          let warning = data.config.warningFileSize || `Error! File too large, Should not exceed ${data.config.maxUploadSize || ""}mb`;
          ((_a = site == null ? void 0 : site.alertDialog({
            title: data.config.warningFileSizeTitle || "File Too Large",
            message: warning
          })) == null ? void 0 : _a.appendTo(ux.el)) || alert($(`<div>${warning}</div>`).text());
          $(this).val("");
          return;
        }
        files.push(f);
        dialog.find("[data-rel=list-files]").append(
          fileEl(f).on("click", "[data-rel=action-remove]", function() {
            let el = $(this).parents("article");
            files.splice(el.index(), 1);
            el.remove();
            if (files.length === 0) {
              dialog.find("[data-rel=button-save]").addClass("disabled");
            }
          })
        );
        dialog.find("[data-rel=button-save]").removeClass("disabled");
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
          var _a;
          let f = i.getAsFile() || i;
          if (!f || cvRefused(f)) {
            return;
          }
          if (f.size > maxUploadSize) {
            let warning = data.config.warningFileSize || `Error! File too large, Should not exceed ${data.config.maxUploadSize || ""}mb`;
            ((_a = site == null ? void 0 : site.alertDialog({
              title: data.config.warningFileSizeTitle || "File Too Large",
              message: warning
            })) == null ? void 0 : _a.appendTo(ux.el)) || alert($(`<div>${warning}</div>`).text());
            return;
          }
          files.push(f);
          dialog.find("[data-rel=list-files]").append(
            fileEl(f).on("click", "[data-rel=action-remove]", function() {
              let el = $(this).parents("article");
              files.splice(el.index(), 1);
              el.remove();
              if (files.length === 0) {
                dialog.find("[data-rel=button-save]").addClass("disabled");
              }
            })
          );
          dialog.find("[data-rel=button-save]").removeClass("disabled");
        });
      });
      dialog.on("click", "[data-rel=button-save]", function() {
        if (files.length > 0) {
          if (files.some((f) => cvRefused(f))) {
            return;
          }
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
            dialog.find("[data-rel=list-files]").empty();
            dialog.find("[data-rel=button-save]").addClass("disabled");
            dialog.fadeOut();
          });
        }
      }).on("click", "[data-rel=button-cancel]", function() {
        let field = dialog.find("input[type=file]");
        w.pub(Message.uploadCancel);
        files = [];
        dialog.fadeOut();
        field.val("");
        dialog.find("[data-rel=list-files]").empty();
        dialog.find("[data-rel=button-save]").addClass("disabled");
        if (data.inEditor) {
          setTimeout(() => {
            var _a;
            $((_a = parent == null ? void 0 : parent.document) == null ? void 0 : _a.body).find(".widgetCloseBtn").click();
          }, 1e3);
        }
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
        let el = dialog.find("[data-rel=candidate-file-type]").empty().append(t == null ? void 0 : t.map((i) => `<option value="${i.candidateFileTypeID || i.siteCandidateFileTypeID}" ${i.candidateFileTypeID && 'data-tab="files"' || ""}>${i.candidateFileType}</option>`));
        if ((t == null ? void 0 : t.length) > 1) {
          el.parent().show();
        }
      };
      let fileEl = (f) => $(`
            <article class="item-file">
                <span class="text">${$("<div>").text(f.name || "(unknown)").html()}</span>
                <button class="action-remove" data-rel="action-remove"><span class="text">X</span></button>
            </article>
        `);
      let showFiles = (u) => {
        if (!data.inEditor && !u) {
          let activeTab = ux.el.find("[data-rel=tab][data-tab]:visible").attr("data-tab");
          dialog.find("[data-rel=candidate-file-type] option[data-tab]").hide();
          dialog.find(`[data-rel=candidate-file-type] option:not([data-tab]), [data-rel=candidate-file-type] option[data-tab=${activeTab}]`).show();
          return Promise.resolve();
        }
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
          dialog.find("[data-rel=candidate-file-type]").on("change", function() {
            const t = $(this).val();
            dialog.find("[data-rel=candidate-file-collection]").empty().append(
              docs.filter((i) => data.inEditor || i.candidateFileTypeID === t || i.siteCandidateFileTypeID === t).map((i) => $(`
                                    <button class="item-file" title="${data.config.selectFile || "Select file"}" data-id="${i.candidateFileID}" data-name="${i.candidateFileName}">
                                        <span class="text">${i.candidateFileName}</span>
                                    </button>
                                `))
            ).off("click").on("click", ".item-file", function() {
              let el = $(this);
              let id = el.attr("data-id");
              if (!data.inEditor && fileExtension(el.attr("data-name")) && cvRefused({ name: el.attr("data-name"), size: 0 })) {
                return;
              }
              if (data.inEditor) {
                dialog.find("[data-rel=list-files]").empty();
                dialog.fadeOut();
                dialog.find("[data-rel=list-files]").empty();
                dialog.find("[data-rel=button-save]").addClass("disabled");
                dialog.find(".tab-bar [data-rel=tab]").first().trigger("click");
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
                dialog.find("[data-rel=list-files]").empty();
                dialog.find("[data-rel=button-save]").addClass("disabled");
                dialog.fadeOut();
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
                dialog.find("[data-rel=list-files]").empty();
                dialog.fadeOut();
              });
            });
          }).trigger("change");
          if (docs.length > 0) {
            let tabs = dialog.find(".tab-bar");
            tabs.removeClass("hidden").on("click", "[data-rel=tab]", function() {
              let tab = $(this);
              dialog.find(".tab-bar [data-rel=tab]").removeClass("active");
              tab.addClass("active");
              dialog.find(`[data-tab]`).hide();
              dialog.find(`button[data-rel=tab], [data-tab=${tab.attr("data-tab")}]`).show().removeClass("hidden");
              dialog.find("[data-rel=candidate-file-type] option[data-tab]").hide();
              dialog.find(`[data-rel=candidate-file-type] option:not([data-tab]), [data-rel=candidate-file-type] option[data-tab=${tab.attr("data-tab")}]`).show();
              if (!data.inEditor && tab.is("[data-tab-limit-type]")) {
                dialog.find("[data-rel=candidate-file-type] option").each((_, i) => {
                  let option = $(i);
                  let v = option.attr("value");
                  if (!docs.find((x) => x.candidateFileTypeID === v || x.siteCandidateFileTypeID === v)) {
                    option.hide();
                  }
                });
              }
            });
            if (!data.inEditor) {
              tabs.find("[data-rel=tab]").first().trigger("click");
            }
          }
          return Promise.resolve();
        });
      };
      let enableEditor = () => {
        let editButton = ux.el.find("[data-rel=button-edit]");
        ux.el.find(".editor-only").removeClass("hidden").show();
        editButton.on("click", function() {
          w.bag("showInEditor", true);
          dialog.show();
        });
        ux.el.on("click", "[data-rel=button-dismiss]", function() {
          dialog.hide();
          w.bag("showInEditor", null);
        });
        if (w.bag("showInEditor")) {
          dialog.show();
        }
        ux.el.find("[data-rel=preview]").on("click", function() {
          w.bag("preview", $(this).attr("data-preview"));
          editButton.trigger("click");
        });
        showFiles();
        w.sub("site-config-ready", () => {
          site = shazamme.bag("site-config");
          let editButton2 = ux.el.find("[data-rel=button-edit]").hide().clone().show();
          shazamme.pub(site.message.addTool, editButton2);
          editButton2.on("click", function() {
            w.bag("showInEditor", true);
            dialog.show();
            setTimeout(() => {
              var _a;
              $((_a = parent == null ? void 0 : parent.document) == null ? void 0 : _a.body).find(".widgetCloseBtn").click();
            }, 1e3);
          });
        });
      };
      shazamme.site().then(
        (s) => shazamme.submit({
          "action": "Get Candidate File Types",
          "siteID": s.siteID,
          "language": data.locale
        })
      ).then((t) => {
        var _a;
        defaultTypes = ((_a = t == null ? void 0 : t.response) == null ? void 0 : _a.items) || [];
        shazamme.bag("upload-dialog-file-type", defaultTypes);
        if (data.inEditor) {
          showTypes(defaultTypes);
        }
      });
      if (data.inEditor) {
        enableEditor();
      }
      w.pub(Message.ready, {}, true);
      shazamme.bag(Message.ready, true);
      shazamme.bag("upload-dialog", {
        message: Message,
        configuration: {
          resumeFileType: data.config.resumeFileType,
          coverLetterFileType: data.config.coverLetterFileType
        }
      });
    };
    ux.el.addClass("upload-dialog").css({
      "--shaz-button-submit-background": data.config.buttonSubmitBackground || "#000000",
      "--shaz-button-cancel-background": data.config.buttonCancelBackground || "#000000",
      "--shaz-button-submit-background-disabled": `${data.config.buttonSubmitBackground || "#000000"}60`,
      "--shaz-button-cancel-background-disabled": `${data.config.buttonCancelBackground || "#000000"}60`,
      "--shaz-tab-bar-corner-radius": `${data.config.TabCorner || "0"}px`,
      "--shaz-dialog-placement": data.config.DialogPlacement || "center"
    });
    ux.loadScript("https://sdk.shazamme.io/js/shazamme-1.0.1.min.js").then(() => shazamme.ready(data.siteId, data.page)).then(() => {
      main(shazamme.register("upload-dialog", data));
    });
  }
  return __toCommonJS(upload_dialog_index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["upload-dialog"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
