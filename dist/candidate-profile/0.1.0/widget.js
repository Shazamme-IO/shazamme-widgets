/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 44997a1516e9. Registers window.ShazammeWidget["<name>"].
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

  // dist/.gen/candidate-profile.index.js
  var candidate_profile_index_exports = {};
  __export(candidate_profile_index_exports, {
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

  // dist/.gen/candidate-profile.index.js
  function legacyController(ctx) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    ensureScriptLoader();
    var data = ctx.data, element = ctx.element, $ = ctx.$ || window.jQuery || window.$, shazamme = ctx.shazamme || window.shazamme;
    const itemsOf = (res) => {
      var _a2;
      const body = (_a2 = res == null ? void 0 : res.response) != null ? _a2 : res;
      if (Array.isArray(body)) return body;
      return Array.isArray(body == null ? void 0 : body.items) ? body.items : [];
    };
    const fileRecordOf = (res) => {
      var _a2;
      if (!(res == null ? void 0 : res.status)) return null;
      const record = ((_a2 = res.response) == null ? void 0 : _a2.item) || res.response;
      return (record == null ? void 0 : record.candidateFileID) ? record : null;
    };
    const Path = {
      home: ((_a = data.config.LinkHome) == null ? void 0 : _a.href) || "/",
      deletedCandidate: ((_b = data.config.LinkDeleted) == null ? void 0 : _b.href) || "/deleted-candidate",
      jobAlerts: ((_c = data.config.LinkAlert) == null ? void 0 : _c.href) || "/job-alerts",
      login: ((_d = data.config.LinkLogin) == null ? void 0 : _d.href) || "/login",
      searchResults: ((_e = data.config.LinkJobResults) == null ? void 0 : _e.href) || "/job-results",
      jobDetails: ((_f = data.config.LinkJobDetails) == null ? void 0 : _f.href) || "/job-details",
      screeningAnswers: ((_g = data.config.LinkAnswers) == null ? void 0 : _g.href) || "/screening-answers",
      editApplication: ((_h = data.config.LinkJobApplicaiton) == null ? void 0 : _h.href) || "/job-application"
    };
    const Collection = {
      jobs: {
        name: data.config.jobCollection || "Jobs",
        action: "Get Jobs",
        useCache: true,
        debug: data.inEditor && data.config.debugMode,
        endpoint: data.config.debugJobCollection
      },
      questions: {
        name: data.config.questionCollection || "Screening Questions",
        action: "Get Screening Questions",
        useCache: true,
        debug: data.inEditor && data.config.debugMode,
        endpoint: data.config.debugQuestionCollection
      }
    };
    const Subscribe = {
      loginCancel: "login-dialog-cancel",
      loginConfirm: "login-dialog-confirm",
      loginReady: "login-dialog-ready",
      siteReady: "site-config-ready",
      uploadReady: "upload-dialog-ready"
    };
    const Message = {
      loginShow: "login-dialog-show"
    };
    const isAlertOn = (v) => v === true || v === 1 || v === "1" || String(v).toLowerCase() === "true";
    const attrEscape = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const pendingAlerts = /* @__PURE__ */ new Set();
    const maxUploadSize = (parseInt(data.config.maxUploadSize) || 10) * 1024 * 1024;
    function ShApi() {
      this.getSiteID = () => {
        if (data.inEditor && data.config.debugSiteID) {
          return Promise.resolve(data.config.debugSiteID);
        }
        return shazamme.site().then((s) => Promise.resolve(s.siteID));
      };
      this.jobs = (ids) => shazamme.site().then(
        (s) => shazamme.fetch({
          path: `/job-results/${s.siteID}`,
          isExternal: true
        }).then((c) => Promise.resolve(c.filter((i2) => ids.indexOf(i2.data.jobID) >= 0)))
      );
      this.savedJobs = (candidateId) => shazamme.submit({
        "action": "Get Saved Jobs",
        "candidateID": candidateId
      }, false);
      this.jobApplications = (candidateId) => this.getSiteID().then((sid) => shazamme.submit({
        "action": "Get Job Applications",
        "candidateID": candidateId,
        "siteID": sid
      }));
      this.jobAlerts = (candidateId) => this.getSiteID().then((sid) => shazamme.submit({
        "action": "Get Job Alerts",
        "candidateID": candidateId,
        "siteID": sid
      }));
      this.deleteSavedJob = (id) => this.getSiteID().then((sid) => shazamme.submit({
        "action": "Delete Saved Job",
        "candidateSavedJobID": id,
        "siteID": sid
      }, false));
      this.deleteJobAlert = (id) => this.getSiteID().then((sid) => shazamme.submit({
        "action": "Delete Job Alert",
        "candidateSearchID": id,
        "siteID": sid
      }));
      this.updateAlert = (alert2) => shazamme.submit({
        "action": "Edit Job Alerts",
        ...alert2
      });
      this.screeningTemplate = (screeningTemplateID) => {
        if ((screeningTemplateID == null ? void 0 : screeningTemplateID.length) > 0) {
          return shazamme.fetch(Collection.questions).then(
            (q) => Promise.resolve(q.filter((i2) => i2.data.screeningTemplateID === screeningTemplateID))
          );
        }
        return Promise.resolve([]);
      };
      this.getScreeningAnswers = (jobApplicationID) => this.getSiteID().then((sid) => shazamme.submit({
        action: "Get Screening Answers",
        jobApplicationID,
        siteID: sid
      }));
      this.requestExport = (c, answers) => {
        return new Promise((resolve, reject) => {
          shazamme.submit({
            action: "Export Screening Answers",
            templateID: data.config.exportTemplateID,
            responses: answers,
            ...c
          }).then((res) => {
            if (res.status && res.response.document && res.response.document.id) {
              let documentID = res.response.document.id;
              let tries = 0;
              let fetch = setInterval(
                () => shazamme.submit({
                  action: "Get Screening Answers Export",
                  documentID
                }).then((res2) => {
                  if (res2.status && res2.response.document && res2.response.document.status === "success") {
                    clearInterval(fetch);
                    resolve(res2.response.document.download_url);
                  } else if (!res2.status) {
                    clearInterval(fetch);
                    reject(res2);
                  } else if (tries > 5) {
                    clearInterval(fetch);
                    resolve();
                  } else {
                    tries++;
                  }
                }),
                3e3
              );
            } else {
              reject(res);
            }
          });
        });
      };
      this.getCandidateFiles = (candidateId) => this.getSiteID().then(
        (sid) => shazamme.submit({
          "action": "Get Candidate Files",
          "candidateID": candidateId,
          "siteID": sid
        })
      );
      this.getCandidateFileTypes = () => this.getSiteID().then(
        (sid) => shazamme.submit({
          "action": "Get Candidate File Types",
          "siteID": sid,
          "language": data.locale
        })
      );
      this.addCandidateFile = (candidateId, name, content, type) => this.getSiteID().then(
        (sid) => shazamme.submit({
          "action": "Add Candidate File",
          "candidateID": candidateId,
          "siteID": sid,
          "candidateFileName": name,
          "candidateFileContent": content,
          "siteCandidateFileTypeID": type
        })
      );
      this.deleteCandidateFile = (id) => this.getSiteID().then((sid) => shazamme.submit({
        "action": "Delete Candidate File",
        "candidateFileID": id,
        "siteID": sid
      }));
    }
    function UX() {
      this.el = $(element);
      this.uri = new URL(window.location.href);
      this.dateFormat = Intl.DateTimeFormat(navigator.language, { day: "numeric", month: "numeric", year: "numeric" });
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
      this.savedJobEl = (save, j, a) => {
        var _a2, _b2, _c2, _d2;
        if ((_a2 = j == null ? void 0 : j.data) == null ? void 0 : _a2.jobURL) {
          let uri = new URL(j.data.jobURL);
          let path = uri.pathname.split("/").pop();
          j.data.regionPath = this.buildHref(`${Path.jobDetails}/${path}`);
        }
        return `
            <article class="entry-saved-job" data-rel="item-saved-job" data-id="${save.candidateSavedJobID}">
                <a class="title" href="${(_b2 = j == null ? void 0 : j.data) == null ? void 0 : _b2.regionPath}" target="${data.config.newTab ? "_blank" : "_self"}">${(_c2 = j == null ? void 0 : j.data) == null ? void 0 : _c2.jobName}</a>

                <div class="section-icons">
                    <a href="${j && ((_d2 = j == null ? void 0 : j.data) == null ? void 0 : _d2.regionPath)}" target="${data.config.newTab ? "_blank" : "_self"}" class="button-view"><i class="far fa-eye"></i></a>
                    <i class="icon-status far ${a && data.config.AppliedIcon || j && data.config.JobOpenIcon || data.config.JobClosedIcon}"></i>
                    <i class="button-delete far fa-trash-alt" data-rel="button-delete"></i>
                </div>
            </article>
        `;
      };
      this.applicationEl = (app, j) => {
        var _a2, _b2, _c2;
        if (j && j.data.jobURL) {
          let uri = new URL(j.data.jobURL);
          let path = uri.pathname.split("/").pop();
          j.data.regionPath = this.buildHref(`${Path.jobDetails}/${path}`);
        }
        return `
            <article class="entry-application" data-rel="item-application" data-id="${app.jobApplicationID}" data-job-id="${app.jobID}">
                <a class="title" href="${j && ((_a2 = j == null ? void 0 : j.data) == null ? void 0 : _a2.regionPath)}" target="${data.config.newTab ? "_blank" : "_self"}" name="${(_b2 = j == null ? void 0 : j.data) == null ? void 0 : _b2.jobName}">${(_c2 = j == null ? void 0 : j.data) == null ? void 0 : _c2.jobName}</a>
                <div class="date">${this.dateFormat.format(new Date(app.appliedOn))}</div>

                <div class="section-icons">
                    ${data.config.enableApplicationEdit && `<a href="javascript: void(0);" class="button-edit far fa-edit" data-rel="button-edit" title="${data.config.EditApplication || "Edit"}"></a>` || ""}
                    <i class="icon-status far ${j && data.config.JobOpenIcon || data.config.JobClosedIcon}"></i>
                    ${data.config.enableApplicationExport && `<a href="javascript: void(0);" class="button-export fas fa-file-download" data-rel="button-export" title="${data.config.ExportApplication || "Export"}"></a>` || ""}
                </div>
            </article>
        `;
      };
      this.alertEl = (a) => {
        const toggleLabel = attrEscape(data.config.AlertEmailsLabel || "Send email alerts");
        let m = JSON.parse(a.meta || "{}");
        let query = [];
        let push = (f, v) => {
          (a[f] || v) && query.push(`${f}=${encodeURI(a[f] || v)}`);
        };
        push("professionID");
        push("keyword");
        push("location", a.address || m.address);
        push("roleID");
        push("salaryFrom");
        push("salaryTo");
        push("workTypeID");
        push("city", a.city || m.city);
        push("state");
        push("postalCode");
        push("radius");
        push("radiusIn");
        if (a.latitude || a.longitude) {
          let pos = [];
          a.latitude && pos.push(a.latitude);
          a.longitude && pos.push(a.longitude);
          push("geo", pos.join(","));
          push("geoRange", a.radius);
          push("geoAddress", a.address);
          push("geoIn", a.radiusIn);
        }
        return `
        <article class="entry-job-alert" data-rel="item-job-alert" data-id="${a.candidateSearchID}">
            <a class="title" href="${this.buildHref(Path.searchResults, query.join("&"))}" name="${a.searchName}">${a.searchName}</a>
            <div class="date">${this.dateFormat.format(new Date(a.changedOn))}</div>

            <div class="section-icons">
                <i class="far fa-edit" data-rel="button-edit"></i>
                <i class="far ${isAlertOn(a.isNeedAlert) ? "fa-check-square" : "fa-square"}" data-rel="button-toggle" role="checkbox" aria-checked="${isAlertOn(a.isNeedAlert)}" aria-label="${toggleLabel}" title="${toggleLabel}" tabindex="0"></i>
                <i class="far fa-trash-alt" data-rel="button-delete"></i>
            </div>
        </article>
        `;
      };
      this.candidateFileTypeEl = (t) => {
        return `
            <button
                class="button-navigation ${t.isActive && "active" || ""} ${t.disabled && "disabled" || ""}"
                data-rel="navigation-section"
                data-navigation="${t.candidateFileTypeID || t.siteCandidateFileTypeID}"
                ${t.isResume ? "data-file-type-option-resume=1" : ""}
                ${t.isCover ? "data-file-type-option-cover=1" : ""}>
                <span class="text">${t.candidateFileType}</span>
                ${data.inEditor && '<a href="javascript: void(0);" class="editor-only edit" title="Edit" data-rel="action-menu" data-menu="file-navigation"><i class="fas fa-chevron-square-down"></i></a>' || ""}
            </button>
        `;
      };
      this.candidateFileSectionEl = (t) => {
        return `
            <div
                class="section-display"
                data-rel="sub-section"
                data-navigation="${t.candidateFileTypeID || t.siteCandidateFileTypeID}">

                <h2 class="section-heading">${t.candidateFileType}</h2>

                <div
                    class="grid
                    grid-standard"
                    data-rel="collection-file"
                    data-collection-file="${t.candidateFileTypeID || t.siteCandidateFileTypeID}"
                    ${t.isResume ? 'data-file-type-option-resume="1"' : ""}
                    ${t.isCover ? 'data-file-type-option-cover="1"' : ""}>
                </div>

                <div class="message empty hidden" data-rel="message-empty">${data.config.EmptyFile || "No files available"}</div>

                ${t.siteCandidateFileTypeID && `
                <button
                    class="button-standard button-add button-file"
                    data-rel="button-file"
                    data-file="${t.siteCandidateFileTypeID}"
                    ${t.isResume ? 'data-file-type-option-resume="1"' : ""}
                    ${t.isCover ? 'data-file-type-option-cover="1"' : ""}>
                    <span class="text">${data.config.uploadTitle || "Upload"}</span>
                </button>
                ` || ""}
            </div>
        `;
      };
      this.candidateFileEl = (f, enableDelete = true) => {
        return `
            <div class="grid-entry entry-candidate-file" data-rel="item-candidate-file" data-id="${f.candidateFileID}">
                <a href="${f.fileUri}" target="_blank" download="${f.candidateFileName}" class="link-title column-left">${f.candidateFileName}</a>
                <span class="text-type column">${f.type || ""}</span>
                <div class="section-actions column-right">
                ${enableDelete && `<i class="button-delete far fa-trash-alt" data-rel="button-delete"></i>` || ""}
                </div>
            </div>
        `;
      };
      this.enablePasswordValidation = (on = true) => {
        let sender = this;
        if (!on) {
          this.el.find("#newPass").off();
          return;
        }
        this.el.find("#newPass").on("focus", function() {
          $("#passwordMessage,.arrow-bottom").css("display", "flex");
        }).on("blur", function() {
          if ($(this).is(":not([invalid])")) {
            $("#passwordMessage, .arrow-bottom").css("display", "none");
          }
        }).on("keyup", function() {
          if (sender.passwordKeyupTimeout) {
            clearTimeout(sender.passwordKeyupTimeout);
          }
          sender.passwordKeyupTimeout = setTimeout(() => {
            let errorCount = 0;
            let val = $(this).val();
            let passwordInput = sender.el.find("#newPass");
            let capital = sender.el.find("#capital");
            let number = sender.el.find("#number");
            let length = sender.el.find("#length");
            let specialChar = sender.el.find("#specialChar");
            if (!(val.length < 8)) {
              length.removeClass("invalid").addClass("valid");
            } else {
              length.removeClass("valid").addClass("invalid");
              errorCount++;
            }
            if (val.search(/(?=.*[A-Z])/) != -1) {
              capital.removeClass("invalid").addClass("valid");
              status = true;
            } else {
              capital.removeClass("valid").addClass("invalid");
              errorCount++;
            }
            if (val.search(/\d/) != -1) {
              number.removeClass("invalid").addClass("valid");
            } else {
              number.removeClass("valid").addClass("invalid");
              errorCount++;
            }
            if (val.search(/(?=.*[!@#$%^&*])/) != -1) {
              specialChar.removeClass("invalid").addClass("valid");
            } else {
              specialChar.removeClass("valid").addClass("invalid");
              errorCount++;
            }
            if (errorCount === 0) {
              sender.el.find(".passwordErrorTitle").text("Your password is acceptable!");
              sender.el.find("#passwordMessage").css("background-color", "#59db5d");
              sender.el.find(".valid,.passwordErrorTitle").css("color", "#fff");
              sender.el.find(".arrow-bottom").css({
                "border-top": "15px solid #59db5d"
              });
              $(this).removeAttr("invalid");
            } else {
              sender.el.find(".passwordErrorTitle").text("Password must contain the following");
              sender.el.find("#passwordMessage").css("background-color", "#ffa1a1");
              sender.el.find("#passwordMessage,.passwordErrorTitle, .invalid").css("color", "red");
              sender.el.find(".arrow-bottom").css({
                "border-top": "15px solid #ffa1a1"
              });
              $(this).attr("invalid", "");
            }
          }, 350);
        });
      };
      this.enableGApi = (key) => (key && shazamme.gapi(key).maps(["places"]) || Promise.resolve()).then((l) => {
        if ((l == null ? void 0 : l.length) > 0) {
          this.el.find("[data-autocomplete=address]").each((_2, f) => {
            const g = new google.maps.places.Autocomplete(f, {
              fields: ["address_components", "geometry"],
              types: ["address"]
            });
            const section = $(f).parents("[data-rel=sub-section]");
            f.onkeypress = (k) => {
              switch ((k == null ? void 0 : k.keyCode) || (k == null ? void 0 : k.charCode) || 0) {
                case 13:
                  k.preventDefault();
                  break;
              }
            };
            g.addListener("place_changed", () => {
              const place = g.getPlace();
              let address1 = "";
              let postcode = "";
              place.address_components.forEach((component) => {
                switch (component.types[0]) {
                  case "street_number":
                    address1 = `${component.long_name} ${address1}`;
                    break;
                  case "route":
                    address1 += component.short_name;
                    break;
                  case "postal_code":
                    postcode = `${component.long_name}${postcode}`;
                    break;
                  case "postal_code_suffix":
                    postcode = `${postcode}-${component.long_name}`;
                    break;
                  case "locality":
                    section.find("[data-autocomplete-address=city]").val(component.long_name);
                    break;
                  case "administrative_area_level_1":
                    section.find("[data-autocomplete-address=state]").val(component.short_name);
                    break;
                  case "country":
                    section.find("[data-autocomplete-address=country]").val(component.long_name).attr("data-value", component.short_name);
                    break;
                }
              });
              $(f).val(address1).focus();
              section.find("[data-autocomplete-address=postal]").val(postcode);
            });
          });
        }
        return Promise.resolve();
      });
      this.showCountryDropdown = (c) => {
        if (c.length > 0) {
          const js = "https://shazamme.io/resource/country-select/js/countrySelect.min.js";
          const css = "https://shazamme.io/resource/country-select/css/countrySelect.min.css";
          return Promise.all([
            shazamme.script(js),
            shazamme.style(css),
            shazamme.geoLocate().then((p) => {
              var _a2, _b2, _c2;
              return shazamme.geoCode(
                (_a2 = site == null ? void 0 : site.configuration) == null ? void 0 : _a2.gApiMapsKey,
                (_b2 = p == null ? void 0 : p.coords) == null ? void 0 : _b2.latitude,
                (_c2 = p == null ? void 0 : p.coords) == null ? void 0 : _c2.longitude
              );
            })
          ]).then((p) => {
            c.each((_2, i2) => {
              let el2 = $(i2);
              if (el2.length > 0) {
                const ob = new IntersectionObserver(() => {
                  var _a2, _b2;
                  if (el2.is(":visible")) {
                    let preferred = ["au", "us"];
                    if (((_a2 = data.config.preferredCountry) == null ? void 0 : _a2.length) > 0) {
                      preferred = data.config.preferredCountry.map((x) => x.countryCode.trim().toLowerCase());
                    }
                    let v = el2.val().trim();
                    if (v.length > 0) {
                      el2.attr("data-value", v).val("");
                    }
                    el2.countrySelect({
                      responsiveDropdown: true,
                      preferredCountries: preferred
                    }).on("change", function() {
                      let f = $(this);
                      let v2 = f.countrySelect("getSelectedCountryData");
                      f.val(v2.name).attr("data-value", v2.iso2);
                      return true;
                    }).attr("data-country-select", "");
                    el2.countrySelect("selectCountry", el2.attr("data-value") || ((_b2 = p == null ? void 0 : p.at(2)) == null ? void 0 : _b2.country) || preferred[0]);
                    ob.disconnect();
                  }
                }, { root: document.documentElement });
                ob.observe(i2);
              }
            });
          });
        }
        return Promise.resolve();
      };
      this.activateTab = (tab) => {
        this.el.find("[data-rel=dashboard-tab]").hide();
        this.el.find(`[data-rel=dashboard-tab data-tab=${tab}]`).show();
      };
      this.loadScript = (src) => window.__shazLoadScript(src);
      this.enablePasswordValidation();
    }
    const shApi = new ShApi();
    const ux = new UX();
    let site = void 0;
    let exportAnswers = (answers) => data.inEditor && Promise.resolve() || shazamme.user().then((u2) => {
      var _a2;
      if (((_a2 = u2.candidate.customText13) == null ? void 0 : _a2.length) > 0) {
        answers.push({
          sortOrder: 30,
          question: "Video Link",
          answer: u2.candidate.customText13
        });
        answers = answers.sort((x, y) => x.sortOrder > y.sortOrder ? 1 : x.sortOrder < y.sortOrder ? -1 : 0);
      }
      return shApi.requestExport(u2.candidate, answers).then((link) => {
        if (link && link.length > 0) {
          return Promise.resolve(link);
        } else {
          return Promise.reject();
        }
      });
    });
    let answerValue = (question, answer) => {
      let text = answer.answerText || answer.answerNum || answer.answerFileName;
      if (text && (text.length > 0 || !isNaN(text))) {
        return text;
      }
      if (answer.answerDate && answer.answerDate.length > 0) {
        let date = new Date(answer.answerDate);
        return date.toLocaleDateString();
      }
      if (answer.answerUUID && answer.answerUUID.length > 0) {
        if (question) {
          let o = question.options.find((x) => x.screeningQuestionOptionsID === answer.answerUUID);
          return o && (o.option || o.label) || answer.answerUUID;
        }
        return answer.answerUUID;
      }
      if (answer.answerBoolean) {
        return "Yes";
      }
      return "";
    };
    let enableExports = (jobApplicationID) => {
      jobApplicationID.forEach((id) => {
        shApi.getScreeningAnswers(id).then((answers) => {
          if (itemsOf(answers).length == 0) {
            return;
          }
          let templateID = (itemsOf(answers).find((x) => x.screeningTemplateID) || {}).screeningTemplateID;
          shApi.screeningTemplate(templateID).then((questions) => {
            let items = itemsOf(answers).map((a) => {
              let q = questions.find((x) => x.data.screeningQuestionID === a.screeningQuestionID);
              return {
                sortOrder: q && q.data.sortOrder || 999,
                question: q && q.data.question,
                answer: q && answerValue(q.data, a)
              };
            });
            ux.el.find(`[data-rel=item-application][data-id=${id}] [data-rel=button-export]`).css({
              visibility: "visible"
            }).click(function() {
              let button = $(this);
              let exp = [];
              if (button.is("[ready]")) {
                return true;
              }
              button.addClass("fa-spinner").addClass("wait");
              items.forEach((a) => exp = exp.concat(answerWordBreak(a)));
              exportAnswers(exp).then((href) => {
                button.removeClass("fa-spinner").removeClass("wait");
                if (!href) return;
                button.attr("ready", "1").attr("href", href).attr("target", "_blank");
                window.open(href, "_blank");
              }, () => {
                button.removeClass("fa-spinner").removeClass("wait");
                alert("We are sorry. We ran into an issue exporting this document. Please try again.");
              });
            });
            ux.el.find(`[data-rel=item-application][data-id=${id}] [data-rel=button-edit]`).css({
              visibility: "visible"
            }).click(function() {
              let jobID = $(this).parents("[data-rel=item-application]").attr("data-job-id");
              window.open(ux.buildHref(Path.editApplication, `jobID=${jobID}&jobApplicationID=${id}`), "_blank");
            });
          });
        });
      });
    };
    let answerWordBreak = (v, maxLength = 1500) => {
      if (typeof v.answer !== "string") {
        return [v];
      }
      if (v.answer.length <= maxLength) {
        return [v];
      }
      let question = v.question;
      let broken = [];
      let words = v.answer.match(/\b(\w+)\b/g);
      let chunk = [];
      let read = 0;
      while (true) {
        let word = words.shift();
        if (!word) {
          break;
        }
        read += word.length;
        if (read >= maxLength) {
          broken.push({
            question,
            answer: chunk.join(" "),
            sortOrder: v.sortOrder,
            pageBreak: true
          });
          chunk = [];
          read = word.length;
          question = v.question + " (Cont)";
        }
        chunk.push(word);
      }
      broken.push({
        question,
        answer: chunk.join(" "),
        sortOrder: v.sortOrder,
        pageBreak: true
      });
      return broken;
    };
    function matchesNavigation(navigation) {
      return (i2, el2) => $(el2).attr("data-navigation") === navigation;
    }
    ux.el.find("[data-rel=navigation]").on("click", function() {
      let button = $(this);
      ux.el.find("[data-rel=navigation]").removeClass("active");
      button.addClass("active");
      ux.el.find("[data-rel=section]").hide();
      ux.el.find("[data-rel=section]").filter(matchesNavigation(button.attr("data-navigation"))).show().find("[data-rel=navigation-section]").first().click();
      ux.el.find("[data-rel=menu]").hide();
      if (data.device === "mobile") {
        window.location.hash = encodeURIComponent(button.attr("data-navigation"));
      }
    });
    ux.el.find("[data-rel=navigation-section]").on("click", function() {
      let button = $(this);
      let section = button.parents("section");
      section.find("[data-rel=navigation-section]").removeClass("active");
      button.addClass("active");
      section.find("[data-rel=sub-section]").hide();
      section.find("[data-rel=sub-section]").filter(matchesNavigation(button.attr("data-navigation"))).show();
      ux.el.find("[data-rel=menu]").hide();
    });
    if (!data.inEditor) {
      ux.el.find("[data-rel=navigation]").first().trigger("click");
    } else {
      ux.el.find("[data-rel=section]").hide().first().show();
    }
    const showProfile = (u2) => {
      var _a2;
      ux.el.find("[data-rel=profile]").each((_2, el2) => {
        let f = $(el2);
        let v = u2 && u2[f.attr("data-profile")] || "";
        if (f.attr("type") === "file") {
          return;
        }
        if (f.is("[data-country-select]")) {
          try {
            f.countrySelect("selectCountry", v).attr("data-value", v);
            retun;
          } catch (e) {
          }
        }
        f.val(v).text(v);
      });
      ux.el.find("[data-rel=profile][data-profile=avatar]").attr("src", ((_a2 = u2 == null ? void 0 : u2.photo) == null ? void 0 : _a2.length) > 0 && `data:image/jpeg;base64,${u2.photo}` || "https://shazamme.io/Job-Listing/src/img/profile-placeholder.png?fit=1000%2C1000&ssl=1");
    };
    const updateProfile = (u2, w2) => {
      let loading = site == null ? void 0 : site.loadingDialog();
      ux.el.append(loading);
      const fVal = (f) => {
        let v = f.attr("data-value");
        if ((v == null ? void 0 : v.length) > 0) {
          return v;
        }
        return f.val();
      };
      ux.el.find("input[data-rel=profile], select[data-rel=profile]").each((_2, el2) => {
        let f = $(el2);
        if (f.attr("type") === "file") {
          return;
        }
        u2[f.attr("data-profile")] = fVal(f);
      });
      shazamme.submit({
        action: "Edit Candidate Info",
        ...u2
      }).then(() => shazamme.user(true)).then((u3) => {
        showProfile(u3 == null ? void 0 : u3.candidate);
        loading == null ? void 0 : loading.remove();
        site == null ? void 0 : site.toast(data.config.messageProfileSaved || "Profile saved");
      }).catch(() => {
        loading == null ? void 0 : loading.remove();
      });
    };
    const updateEmail = (candidate2, w2) => {
      var _a2, _b2;
      const f = ux.el.find("[data-rel=email][data-email=email]");
      let loading = site == null ? void 0 : site.loadingDialog();
      ux.el.append(loading);
      let email = (_a2 = f.val()) == null ? void 0 : _a2.trim();
      if (!(email == null ? void 0 : email.length) > 0) {
        let warning = data.config.warnEmailMissingMessage || "Please provide a new email address";
        ((_b2 = site == null ? void 0 : site.alertDialog({
          title: data.config.warnEmailTitle || "Could Not Change Email",
          message: warning
        })) == null ? void 0 : _b2.appendTo(ux.el)) || alert(warning);
        loading == null ? void 0 : loading.remove();
        return;
      }
      let submit = (c) => shazamme.submit({
        action: "Set User Email",
        clientUserID: c.id,
        candidateID: c.candidate.candidateID,
        email,
        siteID: c.siteID
      }).then(() => shazamme.auth(email, c.candidate.firebaseUserID)).then((u2) => {
        showProfile(u2 == null ? void 0 : u2.candidate);
        candidate2.eMail = u2.emal;
        f.val("");
        loading == null ? void 0 : loading.remove();
        site == null ? void 0 : site.toast(data.config.messageEmailChange || "Your email has been updated");
      }).catch(() => {
        loading == null ? void 0 : loading.remove();
      });
      shazamme.user().then((c) => {
        w2.sub(Subscribe.loginConfirm, (user) => {
          user.updateEmail(email).then(() => {
            submit(c);
          }).catch((ex) => {
            var _a3;
            f.blur();
            loading == null ? void 0 : loading.remove();
            let warning = data.config.warnEmailMessage || "We ran into a problem updating your email";
            switch (ex == null ? void 0 : ex.code) {
              case "auth/email-already-in-use":
                warning = data.config.warnEmailUsed || "This email address is already in use";
                break;
              case "auth/invalid-email":
                warning = data.config.warnEmailInvalid || "This is not a valid email address";
                break;
            }
            ((_a3 = site == null ? void 0 : site.alertDialog({
              title: data.config.warnEmailTitle || "Could Not Change Email",
              message: warning
            })) == null ? void 0 : _a3.appendTo(ux.el)) || alert($("<div />").html(warning).text());
          });
          w2.unsub(Subscribe.loginConfirm);
          w2.unsub(Subscribe.loginCancel);
        });
        w2.sub(Subscribe.loginCancel, () => {
          u = { ...c.candidate };
          showProfile(u);
          f.val("");
          loading == null ? void 0 : loading.remove();
          w2.unsub(Subscribe.loginConfirm);
          w2.unsub(Subscribe.loginCancel);
        });
        w2.pub(Message.loginShow, { confirm: true, title: data.config.loginConfirm || "Confirm Your Account" });
      });
    };
    const updatePassword = (u2, w2) => {
      var _a2;
      const f = ux.el.find("[data-rel=password][data-password=new]");
      let loading = site == null ? void 0 : site.loadingDialog();
      ux.el.append(loading);
      let submit = () => shazamme.submit({
        action: "Edit Candidate Info",
        ...u2
      }).then(() => shazamme.user()).then((u3) => {
        showProfile(u3 == null ? void 0 : u3.candidate);
        f.val("");
        loading == null ? void 0 : loading.remove();
        site == null ? void 0 : site.toast(data.config.messagePasswordChange || "Your password has been updated");
      }).catch(() => {
        loading == null ? void 0 : loading.remove();
      });
      if (!/^(?=.*[A-Z])(?=.*[!@#$%^&?*])(?=.*[0-9])(?=.*[a-z]).{8,}$/.test(f.val())) {
        const warning = data.config.warnPasswordMessage || `
            <p>Provide a password that matches the following:</p>
            <ul>
                <li no_space_b="true" no_space_e="true">At least eight characters long</li>
                <li no_space_b="true" no_space_e="true">Includes one or more uppercase characters</li>
                <li no_space_b="true" no_space_e="true">Includes one or more lowercase characters</li>
                <li no_space_b="true" no_space_e="true">Includes a number</li>
                <li no_space_b="true" no_space_e="true">Includes a special character (!@#$%^&amp;?*)</li>
            </ul>
        `;
        f.blur();
        loading == null ? void 0 : loading.remove();
        ((_a2 = site == null ? void 0 : site.alertDialog({
          title: data.config.warnPasswordTitle || "Invalid Password",
          message: warning
        })) == null ? void 0 : _a2.appendTo(ux.el)) || alert($("<div />").html(warning).text());
        return;
      }
      u2.password = f.val();
      shazamme.user().then((c) => {
        w2.sub(Subscribe.loginConfirm, (user) => {
          user.updatePassword(u2.password).then(() => {
            submit();
          });
          w2.unsub(Subscribe.loginConfirm);
          w2.unsub(Subscribe.loginCancel);
        });
        w2.sub(Subscribe.loginCancel, () => {
          u2 = { ...c.candidate };
          showProfile(u2);
          f.val("");
          loading == null ? void 0 : loading.remove();
          w2.unsub(Subscribe.loginConfirm);
          w2.unsub(Subscribe.loginCancel);
        });
        w2.pub(Message.loginShow, { confirm: true, title: data.config.loginConfirm || "Confirm Your Account" });
      });
    };
    const deleteAccount = (u2, w2) => {
      let loading = site == null ? void 0 : site.loadingDialog();
      ux.el.append(loading);
      let submit = (user) => user.getIdToken(true).then((idToken) => shazamme.site().then(
        (s) => shazamme.submit({
          "action": "Delete Candidate",
          "siteID": s.siteID,
          "candidateID": u2.candidateID,
          "uid": u2.firebaseUserID,
          "idToken": idToken
        })
      )).then((r) => {
        if (!JSON.parse(r.status)) {
          return Promise.reject(r);
        }
        return user.delete().catch((err) => console.warn("Firebase user already removed or not deletable", err));
      }).then(() => {
        shazamme.endSession();
        loading == null ? void 0 : loading.remove();
        site == null ? void 0 : site.toast(data.config.messageDeleted || "Your account has been deleted");
        setTimeout(() => {
          window.location = ux.buildHref(Path.home);
        }, 2500);
      }).catch(() => {
        loading == null ? void 0 : loading.remove();
      });
      w2.sub(Subscribe.loginConfirm, (user) => {
        submit(user);
        w2.unsub(Subscribe.loginConfirm);
        w2.unsub(Subscribe.loginCancel);
      });
      w2.sub(Subscribe.loginCancel, () => {
        showProfile(u2);
        loading == null ? void 0 : loading.remove();
        w2.unsub(Subscribe.loginConfirm);
        w2.unsub(Subscribe.loginCancel);
      });
      w2.pub(Message.loginShow, { confirm: true, title: data.config.loginConfirm || "Confirm Your Account" });
    };
    const showJobs = (cid) => {
      if (!cid) {
        ux.el.find("[data-rel=collection-job]").empty();
        ux.el.find("[data-rel=collection-application]").empty();
        ux.el.find("[data-rel=collection-alert]").empty();
        return;
      }
      let savedJobs = shApi.savedJobs(cid);
      let jobApplications = shApi.jobApplications(cid);
      let jobAlerts = shApi.jobAlerts(cid);
      savedJobs.then(
        (saved) => jobApplications.then(
          (apps) => jobAlerts.then((alerts) => {
            shApi.jobs([
              ...itemsOf(saved).map((i2) => i2.jobID),
              ...itemsOf(apps).map((i2) => i2.jobID)
            ]).then((jobs) => {
              let appList = itemsOf(apps).map((i2) => ux.applicationEl(i2, jobs == null ? void 0 : jobs.find((j) => j.data.jobID === i2.jobID)));
              let savedList = itemsOf(saved).map((i2) => ux.savedJobEl(i2, jobs == null ? void 0 : jobs.find((j) => j.data.jobID === i2.jobID), itemsOf(apps).find((a) => a.jobID === i2.jobID)));
              ux.el.find("[data-rel=collection-job]").empty().append(savedList);
              ux.el.find("[data-rel=collection-application]").empty().append(appList);
              ux.el.find("[data-rel=item-saved-job]").on("click", "[data-rel=button-delete]", function() {
                let item = $(this).parents("[data-rel=item-saved-job]");
                shApi.deleteSavedJob(item.attr("data-id")).then((r) => {
                  if (r.status) {
                    item.remove();
                  }
                });
              });
              itemsOf(apps).forEach((a) => {
                if (jobs == null ? void 0 : jobs.find((j) => j.data.jobID = a.jobID && j.data.screeningTemplateID && j.data.screeningTemplateID.length > 0)) {
                  ux.el.find(`[data-rel=item-application][data-id=${a.jobApplicationID}] [data-rel=button-export], [data-rel=item-application][data-id=${a.jobApplicationID}] [data-rel=button-edit]`).css({
                    visibility: "visible"
                  });
                }
              });
              enableExports(itemsOf(apps).map((i2) => i2.jobApplicationID));
              ux.el.find("[data-rel^=collection-]:is(:empty)").next("[data-rel=message-empty]").removeClass("hidden");
            });
            ux.el.find("[data-rel=collection-alert]").empty().append(itemsOf(alerts).map((i2) => ux.alertEl(i2)));
            ux.el.find("[data-rel=item-job-alert]").on("click", "[data-rel=button-delete]", function() {
              let item = $(this).parents("[data-rel=item-job-alert]");
              let alert2 = itemsOf(alerts).find((i2) => i2.candidateSearchID == item.attr("data-id"));
              shApi.deleteJobAlert(item.attr("data-id")).then((r) => {
                if (r.status) {
                  ux.el.find(`[data-rel=item-job-alert][data-id="${item.attr("data-id")}"]`).remove();
                }
              });
            });
            ux.el.find("[data-rel=item-job-alert]").on("click", "[data-rel=button-edit]", function() {
              let item = $(this).parents("[data-rel=item-job-alert]");
              let alert2 = itemsOf(alerts).find((i2) => i2.candidateSearchID == item.attr("data-id"));
              localStorage.createAlert = JSON.stringify(alert2);
              window.location = ux.buildHref(Path.jobAlerts);
            });
            const paintAlert = (id, on) => {
              ux.el.find(`[data-rel=item-job-alert][data-id="${id}"]`).each(function() {
                $(this).find("[data-rel=button-toggle]").toggleClass("fa-check-square", on).toggleClass("fa-square", !on).attr("aria-checked", String(on));
              });
            };
            const setAlert = (id) => {
              let entry = itemsOf(alerts).find((i2) => i2.candidateSearchID == id);
              if (!entry || pendingAlerts.has(id)) {
                return;
              }
              const original = entry.isNeedAlert;
              const previous = isAlertOn(original);
              const next = !previous;
              entry.isNeedAlert = next;
              paintAlert(id, next);
              pendingAlerts.add(id);
              shApi.updateAlert({ ...entry, candidateID: entry.candidateID || cid, isNeedAlert: next }).then((r) => {
                if (!(r == null ? void 0 : r.status)) {
                  throw new Error("Edit Job Alerts refused");
                }
              }).catch((e) => {
                console.error("Job alert on/off was not saved", id, e);
                entry.isNeedAlert = original;
                paintAlert(id, previous);
              }).finally(() => pendingAlerts.delete(id));
            };
            ux.el.find("[data-rel=item-job-alert]").on("click", "[data-rel=button-toggle]", function() {
              setAlert($(this).parents("[data-rel=item-job-alert]").attr("data-id"));
            }).on("keydown", "[data-rel=button-toggle]", function(e) {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                setAlert($(this).parents("[data-rel=item-job-alert]").attr("data-id"));
              }
            });
          })
        )
      );
    };
    const showFiles = (w2, u2) => {
      var _a2, _b2, _c2, _d2;
      const resumeFileType = (_b2 = (_a2 = shazamme.bag("upload-dialog")) == null ? void 0 : _a2.configuration) == null ? void 0 : _b2.resumeFileType;
      const coverLetterFileType = (_d2 = (_c2 = shazamme.bag("upload-dialog")) == null ? void 0 : _c2.configuration) == null ? void 0 : _d2.coverLetterFileType;
      const deleteItem = () => {
        let item = $(this).parents("[data-rel=item-candidate-file]");
        let id = item.attr("data-id");
        let collection = item.parents("[data-rel=collection-file]");
        if (id === "resume" || id === "cover") {
          return;
        }
        shApi.deleteCandidateFile(id).then((r) => {
          if (r.status) {
            item.remove();
            if (collection.is(":empty")) {
              collection.next("[data-rel=message-empty]").removeClass("hidden");
            }
          }
        });
      };
      shApi.getCandidateFiles(u2.candidateID).then((f) => {
        shApi.getCandidateFileTypes().then((t) => {
          w2.config().then((c) => {
            var _a3, _b3, _c3, _d3;
            const uploadFile = (f2, cid) => {
              shazamme.site().then(
                (s) => shazamme.submit({
                  "action": "Add Candidate File",
                  "candidateID": cid,
                  "siteID": s.siteID,
                  "candidateFileName": f2.name,
                  "candidateFileContent": f2.content,
                  "siteCandidateFileTypeID": f2.type
                })
              ).then((r) => {
                if (!(r == null ? void 0 : r.status)) {
                  console.error("Add Candidate File failed", r);
                  site == null ? void 0 : site.toast(data.config.messageUploadFailed || `Upload failed (${f2.name})`);
                  return;
                }
                let i2 = fileRecordOf(r);
                if (!i2) {
                  console.warn("Add Candidate File saved without a file record", r);
                  site == null ? void 0 : site.toast(`${data.config.messageUploaded || "File saved"} (${f2.name})`);
                  return;
                }
                shazamme.site().then((s) => {
                  var _a4;
                  const typeID = i2.siteCandidateFileTypeID || f2.type;
                  const keys = [...new Set([i2.candidateFileTypeID, i2.siteCandidateFileTypeID, f2.type].filter(Boolean))];
                  ux.el.find(keys.map((k) => `[data-rel=collection-file][data-collection-file=${k}]`).join(",")).append(ux.candidateFileEl({
                    ...i2,
                    candidateFileName: i2.candidateFileName || f2.name,
                    fileUri: `${s.documentUri}/${typeID}/${i2.candidateFileID}`,
                    type: ((_a4 = fTypes.find((x) => x.siteCandidateFileTypeID === typeID)) == null ? void 0 : _a4.candidateFileType) || ""
                  })).next("[data-rel=message-empty]").addClass("hidden");
                  ux.el.find("[data-rel=item-candidate-file]").off("click").on("click", "[data-rel=button-delete]", function() {
                    let item = $(this).parents("[data-rel=item-candidate-file]");
                    let id = item.attr("data-id");
                    let collection = item.parents("[data-rel=collection-file]");
                    if (id === "resume" || id === "cover") {
                      return;
                    }
                    shApi.deleteCandidateFile(id).then((r2) => {
                      if (r2.status) {
                        item.remove();
                        if (collection.is(":empty")) {
                          collection.next("[data-rel=message-empty]").removeClass("hidden");
                        }
                      }
                    });
                  });
                });
                site == null ? void 0 : site.toast(`${data.config.messageUploaded || "File saved"} (${f2.name})`);
              }).catch((err) => {
                console.error("Add Candidate File failed", err);
                site == null ? void 0 : site.toast(data.config.messageUploadFailed || `Upload failed (${f2.name})`);
              });
            };
            let fTypes = itemsOf(t).map((i2) => {
              let config = (c == null ? void 0 : c.fileType) && ((c == null ? void 0 : c.fileType[i2.candidateFileTypeID]) || (c == null ? void 0 : c.fileType[i2.siteCandidateFileTypeID]));
              return {
                ...i2,
                ...config
              };
            }).filter((i2) => data.inEditor || (!i2.disabled && i2.siteCandidateFileTypeID || itemsOf(f).find((d) => d.data.candidateFileTypeID === i2.candidateFileTypeID)));
            ux.el.find("[data-rel=collection-file-type]").empty().append(fTypes.map((i2) => ux.candidateFileTypeEl(i2))).find("[data-rel=navigation-section]:not(.disabled)").first().addClass("active");
            ux.el.find("[data-rel=section][data-navigation=file] [data-rel=sub-section]").remove();
            ux.el.find("[data-rel=section][data-navigation=file]").append(fTypes.map((i2) => ux.candidateFileSectionEl(i2)));
            if (((_a3 = u2.cVFileContent) == null ? void 0 : _a3.length) > 0) {
              ux.el.find(`[data-rel=collection-file][data-collection-file=${resumeFileType}]`).append(ux.candidateFileEl({
                fileUri: `data:;base64,${u2.cVFileContent}`,
                candidateFileID: "resume",
                candidateFileName: u2.cVFileName,
                type: ((_b3 = fTypes.find((x) => x.siteCandidateFileTypeID === resumeFileType)) == null ? void 0 : _b3.candidateFileType) || ""
              }, false));
            }
            if (((_c3 = u2.coverLetterContent) == null ? void 0 : _c3.length) > 0) {
              ux.el.find(`[data-rel=collection-file][data-collection-file=${coverLetterFileType}]`).append(ux.candidateFileEl({
                fileUri: `data:;base64,${u2.coverLetterContent}`,
                candidateFileID: "cover",
                candidateFileName: u2.coverLetterFileName,
                type: ((_d3 = fTypes.find((x) => x.siteCandidateFileTypeID === coverLetterFileType)) == null ? void 0 : _d3.candidateFileType) || ""
              }, false));
            }
            shazamme.site().then((s) => {
              itemsOf(f).forEach((i2) => {
                var _a4, _b4;
                ux.el.find(`[data-rel=collection-file][data-collection-file=${i2.data.candidateFileTypeID}]`).append(ux.candidateFileEl({
                  fileUri: `${s.documentUri}/${i2.data.candidateFileTypeID}/${i2.data.candidateFileID}`,
                  type: ((_a4 = fTypes.find((x) => x.candidateFileTypeID === i2.data.candidateFileTypeID)) == null ? void 0 : _a4.candidateFileType) || "",
                  ...i2.data
                }));
                ux.el.find(`[data-rel=collection-file][data-collection-file=${i2.data.siteCandidateFileTypeID}]`).append(ux.candidateFileEl({
                  fileUri: `${s.documentUri}/${i2.data.siteCandidateFileTypeID}/${i2.data.candidateFileID}`,
                  type: ((_b4 = fTypes.find((x) => x.siteCandidateFileTypeID === i2.data.siteCandidateFileTypeID)) == null ? void 0 : _b4.candidateFileType) || "",
                  ...i2.data
                }));
              });
              ux.el.find("[data-navigation=file] [data-rel^=collection-]:not(:empty)").next("[data-rel=message-empty]").addClass("hidden");
              ux.el.find("[data-navigation=file] [data-rel^=collection-]:is(:empty)").next("[data-rel=message-empty]").removeClass("hidden");
              ux.el.find("[data-rel=item-candidate-file]").on("click", "[data-rel=button-delete]", function() {
                let item = $(this).parents("[data-rel=item-candidate-file]");
                let id = item.attr("data-id");
                let collection = item.parents("[data-rel=collection-file]");
                if (id === "resume" || id === "cover") {
                  return;
                }
                shApi.deleteCandidateFile(id).then((r) => {
                  if (r.status) {
                    item.remove();
                    if (collection.is(":empty")) {
                      collection.next("[data-rel=message-empty]").removeClass("hidden");
                    }
                  }
                });
              });
            });
            ux.el.find("[data-rel=collection-file-type] [data-rel=navigation-section]").on("click", function() {
              let button = $(this);
              let section = button.parents("section");
              section.find("[data-rel=navigation-section]").removeClass("active");
              button.addClass("active");
              section.find("[data-rel=sub-section]").hide();
              section.find("[data-rel=sub-section]").filter(matchesNavigation(button.attr("data-navigation"))).show();
              ux.el.find("[data-rel=menu]").hide();
            });
            ux.el.find("[data-rel=collection-file-type] [data-rel=navigation]").first().trigger("click");
            ux.el.find("[data-rel=button-file]").on("click", function() {
              var _a4, _b4, _c4;
              let button = $(this);
              let dialog = shazamme.bag("upload-dialog");
              w2.pub((_a4 = dialog == null ? void 0 : dialog.message) == null ? void 0 : _a4.uploadShow, {
                types: fTypes,
                defaultType: button.attr("data-file")
              });
              w2.sub((_b4 = dialog == null ? void 0 : dialog.message) == null ? void 0 : _b4.uploadSubmit, (upload) => {
                var _a5, _b5;
                w2.unsub((_a5 = dialog == null ? void 0 : dialog.message) == null ? void 0 : _a5.uploadSubmit);
                w2.unsub((_b5 = dialog == null ? void 0 : dialog.message) == null ? void 0 : _b5.uploadCancel);
                let setResume = false;
                let setCover = false;
                upload.forEach((f2) => {
                  uploadFile(f2, u2.candidateID);
                });
                button.prev("[data-rel=message-empty]").addClass("hidden");
              });
              w2.sub((_c4 = dialog == null ? void 0 : dialog.message) == null ? void 0 : _c4.uploadCancel, () => {
                var _a5, _b5;
                w2.unsub((_a5 = dialog == null ? void 0 : dialog.message) == null ? void 0 : _a5.uploadSubmit);
                w2.unsub((_b5 = dialog == null ? void 0 : dialog.message) == null ? void 0 : _b5.uploadCancel);
              });
            });
          });
        });
      });
    };
    const enableIconEditing = (w2) => {
      ux.el.find("[data-rel=action-set-icon]").off("click").on("click", function() {
        var _a2, _b2, _c2;
        let button = $(this).parents("button");
        let icon = button.find("i").get(0);
        w2.sub((_a2 = site == null ? void 0 : site.message) == null ? void 0 : _a2.iconChanged, (i2) => {
          w2.config().then((c) => {
            var _a3, _b3;
            let icons = (c == null ? void 0 : c.navigationIcon) || {};
            icons[button.attr("data-navigation")] = icon.className = `navigation-icon ${i2.set} fa-${i2.id}`;
            w2.config({
              ...c,
              navigationIcon: icons
            }).then();
            w2.unsub((_a3 = site == null ? void 0 : site.message) == null ? void 0 : _a3.iconChanged);
            w2.unsub((_b3 = site == null ? void 0 : site.message) == null ? void 0 : _b3.iconCancelled);
          });
        });
        w2.sub((_b2 = site == null ? void 0 : site.message) == null ? void 0 : _b2.iconCancelled, () => {
          var _a3, _b3;
          w2.unsub((_a3 = site == null ? void 0 : site.message) == null ? void 0 : _a3.iconChanged);
          w2.unsub((_b3 = site == null ? void 0 : site.message) == null ? void 0 : _b3.iconCancelled);
        });
        w2.pub((_c2 = site == null ? void 0 : site.message) == null ? void 0 : _c2.iconPicker);
        return false;
      });
    };
    const enableFileOptions = (w2) => {
      shApi.getCandidateFileTypes().then((t) => {
        w2.config().then((c) => {
          let fTypes = itemsOf(t).map((i2) => {
            let config = (c == null ? void 0 : c.fileType) && ((c == null ? void 0 : c.fileType[i2.candidateFileTypeID]) || (c == null ? void 0 : c.fileType[i2.siteCandidateFileTypeID]));
            return {
              ...i2,
              ...config
            };
          });
          ux.el.find("[data-rel=collection-file-type]").empty().append(fTypes.map((i2) => ux.candidateFileTypeEl(i2))).find("[data-rel=navigation-section]:not(.disabled)").first().addClass("active");
          ux.el.find("[data-rel=section][data-navigation=file] [data-rel=sub-section]").remove();
          ux.el.find("[data-rel=section][data-navigation=file]").append(fTypes.map((i2) => ux.candidateFileSectionEl(i2)));
          ux.el.find("[data-rel=collection-file-type] [data-rel=navigation-section]").on("click", function() {
            let button = $(this);
            let section = button.parents("section");
            section.find("[data-rel=navigation-section]").removeClass("active");
            button.addClass("active");
            section.find("[data-rel=sub-section]").hide();
            section.find("[data-rel=sub-section]").filter(matchesNavigation(button.attr("data-navigation"))).show();
            ux.el.find("[data-rel=menu]").hide();
          });
          ux.el.find("[data-rel=action-menu]").off("click").on("click", function() {
            let edit = $(this);
            let button = edit.parents("button");
            let menu = ux.el.find(`[data-rel=menu][data-menu=${edit.attr("data-menu")}]`);
            menu.removeClass("hidden");
            menu.find("[data-rel=option-show]").get(0).checked = !button.is(".disabled");
            menu.find("[data-rel=option-resume]").get(0).checked = button.is("[data-file-type-option-resume]");
            menu.find("[data-rel=option-cover]").get(0).checked = button.is("[data-file-type-option-cover]");
            if (button.has(menu).length > 0) {
              menu.toggle();
            } else {
              button.append(menu);
              menu.show();
            }
            return false;
          });
          ux.el.find("[data-rel=menu][data-menu=file-navigation] .menu-entry").off("click").on("click", function() {
            let opt = $(this).find("input");
            let button = opt.parents("[data-rel=navigation-section]");
            let menu = opt.parents("[data-rel=menu]");
            menu.hide();
            switch (opt.attr("data-rel")) {
              case "option-show": {
                button.toggleClass("disabled");
                break;
              }
              case "option-resume":
              case "option-cover": {
                let a = `data-file-type-${opt.attr("data-rel")}`;
                button.attr(a, function(_2, v) {
                  if (v) {
                    ux.el.find("[data-rel=sub-section]").filter(matchesNavigation(button.attr("data-navigation"))).find("[data-rel=button-file]").removeAttr(a);
                    return null;
                  } else {
                    ux.el.find("[data-rel=navigation-section], [data-rel=sub-section] [data-rel=button-file]").removeAttr(a);
                    ux.el.find("[data-rel=sub-section]").filter(matchesNavigation(button.attr("data-navigation"))).find("[data-rel=button-file]").attr(a, "1");
                    return 1;
                  }
                });
                break;
              }
              default:
                break;
            }
            w2.config().then((c2) => {
              let fileType = (c2 == null ? void 0 : c2.fileType) || {};
              fileType[button.attr("data-navigation")] = {
                disabled: button.is(".disabled"),
                isResume: button.is("[data-file-type-option-resume]"),
                isCover: button.is("[data-file-type-option-cover]")
              };
              w2.config({
                ...c2,
                fileType
              }).then();
            });
          });
        });
      });
    };
    const showProfileQuestions = (w2, u2) => {
      let el2 = ux.el.find("[data-rel=data-screening-questions]");
      if (el2.length > 0) {
        let js = data.config.screeningVersion || "https://sdk.shazamme.io/js/plugin/screening-question/1.0.0/plugin.min.js";
        return shazamme.site().then((s) => s.candidateProfileDetailsSQTemplateID && shazamme.script(js).then(() => s) || Promise.resolve()).then(
          (s) => {
            var _a2, _b2;
            return ((_a2 = shazamme.plugin) == null ? void 0 : _a2.screeningQuestions) && shazamme.plugin.screeningQuestions(w2, {
              config: {
                ...data.config,
                readMoreAlign: data.config.profileReadMoreAlign,
                helpTextLines: data.config.profileHelpTextLines,
                showMoreHelpText: data.config.profileShowMoreHelpText,
                uploadButtonText: data.config.profileUploadButtonText,
                nextPageButton: data.config.profileNextPageButton,
                prevPageButton: data.config.profilePrevPageButton,
                pagingButtonAlignment: data.config.profilePagingButtonAlignment,
                showMoreShadowColor: data.config.profileShowMoreShadowColor,
                warningScreeningQuestionsTitle: data.config.profileWarningScreeningQuestionsTitle,
                warningScreeningQuestions: data.config.profileWarningScreeningQuestions,
                showApply: true,
                applyButton: data.config.profileApplyButton
              },
              collection: Collection,
              editing: data.inEditor,
              container: el2,
              tid: s.candidateProfileDetailsSQTemplateID,
              cid: (_b2 = u2 == null ? void 0 : u2.candidate) == null ? void 0 : _b2.candidateID
            });
          }
        ).then((sq) => {
          if (sq) {
            const submit = () => {
              var _a2;
              if (!sq.validate()) {
                let warning = data.config.warningScreeningQuestions || "Please answer all questions";
                ((_a2 = site == null ? void 0 : site.alertDialog({
                  title: data.config.warningScreeningQuestionTitle || "Please Answer All Questions",
                  message: warning
                })) == null ? void 0 : _a2.appendTo(ux.el)) || alert(warning);
                return;
              }
              let loading = site == null ? void 0 : site.loadingDialog();
              ux.el.append(loading);
              shazamme.site().then((s) => shazamme.submit({
                action: "Submit Screening Answers",
                siteID: s.siteID,
                answers: sq.answers()
              })).then(() => {
                showProfile(u2 == null ? void 0 : u2.candidate);
                loading == null ? void 0 : loading.remove();
                site == null ? void 0 : site.toast(data.config.messageProfileSaved || "Profile saved");
              }).catch(() => {
                loading == null ? void 0 : loading.remove();
              });
            };
            sq.loadAnswers().then();
            ux.el.find("[data-rel=navigation][data-navigation=profile-question]").on("click", function() {
              sq.loadAnswers().then();
            });
            w2.sub(sq.message.submit, () => {
              submit();
            });
          }
          return Promise.resolve(sq !== void 0);
        });
      }
      return Promise.resolve(false);
    };
    const main = (w) => {
      let _r = false;
      let ready = (u) => {
        let candidate = u == null ? void 0 : u.candidate;
        w.unsub(Subscribe.loginCancel);
        if (data.inEditor) {
          enableFileOptions(w);
        }
        if (!candidate) {
          if (!data.inEditor) {
            let _pending = null;
            try {
              _pending = JSON.parse(localStorage.getItem("_pendingAuth") || "null");
            } catch (e) {
            }
            if (_pending) {
              _r = false;
              return;
            }
            w.sub(Subscribe.loginReady, () => {
              shazamme.pub(Message.loginShow);
            });
            if (shazamme.bag(Subscribe.loginReady)) {
              shazamme.pub(Message.loginShow);
            }
            w.sub(Subscribe.loginCancel, () => {
              window.location = ux.buildHref(Path.home);
            });
            showProfile(null);
            showJobs(null);
          }
          _r = false;
          return;
        }
        if (_r) return;
        _r = true;
        showProfile(candidate);
        showJobs(candidate.candidateID);
        w.sub(Subscribe.uploadReady, () => {
          showFiles(w, candidate);
        });
        if (data.config.ShowProfileQuestions) {
          showProfileQuestions(w, u).then((ok) => {
            if (!ok) {
              ux.el.find("[data-navigation=profile-question]").hide();
            }
          });
        }
        let avatarRollOver = null;
        ux.el.find(".avatar").off("mouseenter").off("mouseleave").on("mouseenter", function() {
          if (avatarRollOver) {
            clearTimeout(avatarRollOver);
          }
          $(this).find(".roll-over").css({
            opacity: 100
          }).fadeIn();
        }).on("mouseleave", function() {
          if (avatarRollOver) {
            clearTimeout(avatarRollOver);
          }
          avatarRollOver = setTimeout(() => $(this).find(".roll-over").fadeOut(), 500);
        });
        ux.el.find("[data-rel=action-remvove-photo]").off("click").on("click", function() {
          if (confirm(data.config.messageDeletePhoto || "Are you sure you would like to remove your photo?")) {
            if (!data.inEditor) {
              candidate.photo = null;
              updateProfile(candidate, w);
            }
          }
        });
        if (!data.inEditor) {
          ux.el.find("[data-rel=profile][data-profile=photo]").off("change").on("change", function() {
            let readFile = (file2) => new Promise((resolve) => {
              let reader = new FileReader();
              reader.addEventListener("load", function() {
                resolve(reader.result);
              }, false);
              if (file2) {
                reader.readAsBinaryString(file2);
              }
            });
            let field = $(this);
            let file = field.get(0).files[0];
            file && readFile(file).then((b) => {
              candidate.photo = btoa(b);
              updateProfile(candidate, w);
            });
          });
          ux.el.find("form").off("submit").on("submit", function() {
            let f = $(this);
            switch (f.attr("data-rel")) {
              case "form-profile":
                updateProfile(candidate, w);
                break;
              case "form-password":
                updatePassword(candidate, w);
                break;
              case "form-email":
                updateEmail(candidate, w);
                break;
              case "form-delete":
                deleteAccount(candidate, w);
                break;
            }
            return false;
          });
          ux.el.find("[data-oauth]").each((_, i) => {
            let el = $(i);
            if (u.isOAuth !== eval(el.attr("data-oauth"))) {
              el.hide();
            }
          });
        }
        ux.el.find("[data-rel=navigation]").first().trigger("click");
      };
      site = shazamme.bag("site-config");
      let _pendingReg = null;
      try {
        _pendingReg = JSON.parse(localStorage.getItem("_pendingAuth") || "null");
      } catch (e) {
      }
      if (_pendingReg && !data.inEditor) {
        let _t = 0;
        (function _wait() {
          shazamme.auth(_pendingReg.email, _pendingReg.uid, _pendingReg.isOAuth).then((u2) => {
            if ((u2 == null ? void 0 : u2.candidate) || _t >= 20) {
              localStorage.removeItem("_pendingAuth");
              if (u2) shazamme.pub(shazamme.message.auth, u2);
              ready(u2);
            } else {
              _t++;
              setTimeout(_wait, 1500);
            }
          }).catch(() => {
            if (_t >= 20) {
              localStorage.removeItem("_pendingAuth");
              ready(null);
            } else {
              _t++;
              setTimeout(_wait, 1500);
            }
          });
        })();
      } else {
        shazamme.user(true).then((u2) => {
          ready(u2 || data.inEditor && JSON.parse(data.config.debugSession || null));
        });
      }
      shazamme.sub(shazamme.message.auth, (u2) => {
        ready(u2 || data.inEditor && JSON.parse(data.config.debugSession || null));
      });
      w.config().then((c) => {
        let icons = (c == null ? void 0 : c.navigationIcon) || {};
        ux.el.find("[data-rel=navigation] i").each((_2, i2) => {
          i2.className = icons[$(i2).parents("button").attr("data-navigation")] || i2.className;
        });
      });
      w.sub(Subscribe.siteReady, () => {
        var _a2, _b2, _c2, _d2, _e2, _f2, _g2, _h2, _i;
        site = shazamme.bag("site-config");
        if (data.inEditor) {
          ux.el.find(".editor-only").show();
          enableIconEditing(w);
        }
        Path.home = ((_a2 = site == null ? void 0 : site.configuration) == null ? void 0 : _a2.pathHome) || Path.home;
        Path.deletedCandidate = ((_b2 = site == null ? void 0 : site.configuration) == null ? void 0 : _b2.pathDeletedCandidate) || Path.deletedCandidate;
        Path.jobAlerts = ((_c2 = site == null ? void 0 : site.configuration) == null ? void 0 : _c2.pathAlerts) || Path.jobAlerts;
        Path.login = ((_d2 = site == null ? void 0 : site.configuration) == null ? void 0 : _d2.pathLogin) || Path.login;
        Path.searchResults = ((_e2 = site == null ? void 0 : site.configuration) == null ? void 0 : _e2.pathJobResults) || Path.searchResults;
        Path.jobDetails = ((_f2 = site == null ? void 0 : site.configuration) == null ? void 0 : _f2.pathJobDetails) || Path.jobDetails;
        Path.screeningAnswers = ((_g2 = site == null ? void 0 : site.configuration) == null ? void 0 : _g2.pathScreeningAnswers) || Path.screeningAnswers;
        Path.editApplication = ((_h2 = site == null ? void 0 : site.configuration) == null ? void 0 : _h2.pathJobApply) || Path.editApplication;
        data.config.AutoCompleteCountry && ux.enableGApi((_i = site == null ? void 0 : site.configuration) == null ? void 0 : _i.gApiPlacesKey).then();
        ux.showCountryDropdown(ux.el.find("[data-rel=profile][data-profile=country]:not([data-autocomplete-address])")).then();
      });
      if (data.inEditor) {
        ux.el.find(".editor-only").show();
        enableIconEditing(w);
      } else {
        ux.el.find(".editor-only").remove();
      }
      ux.el.find(".main-content").show();
      ux.el.find("[data-ral=loading]").remove();
    };
    ux.el.addClass("candidate-profile").attr("style", "height: auto !important");
    ux.loadScript("https://sdk.shazamme.io/js/shazamme-1.0.3.min.js").then(() => shazamme.ready(data.siteId, data.page)).then(() => {
      main(shazamme.register("candidate-profile", data));
    });
  }
  return __toCommonJS(candidate_profile_index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["candidate-profile"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
