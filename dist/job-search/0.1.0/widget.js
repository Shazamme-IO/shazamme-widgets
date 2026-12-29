/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 05ad51b36f7a. Registers window.ShazammeWidget["<name>"].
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

  // dist/.gen/job-search.index.js
  var job_search_index_exports = {};
  __export(job_search_index_exports, {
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

  // dist/.gen/job-search.index.js
  function legacyController(ctx) {
    ensureScriptLoader();
    var data = ctx.data, element = ctx.element, $ = ctx.$ || window.jQuery || window.$, shazamme = ctx.shazamme || window.shazamme;
    const Path = {
      jobResults: data.config.customPageLink && data.config.searchResultPage || "job-results"
    };
    const Collection = {
      jobResults: {
        name: "Jobs",
        action: "Get Jobs",
        endpoint: data.config.jobResultsCollection,
        useCache: true,
        debug: data.inEditor && data.config.debugMode
      }
    };
    function ShApi() {
      this.getJobs = (pageNumber, pageSize, filters = {}, sort = {
        field: "changedOnUTC",
        direction: "desc"
      }) => new Promise((resolve, reject) => {
        shazamme.fetch(Collection.jobResults).then((jobs) => {
          let filtered = [];
          if (filters) {
            filtered = jobs.filter((j) => {
              let ok = true;
              let isMatch = (v) => {
                if (typeof v !== "string") {
                  return false;
                }
                return filters[f].map((i) => i == null ? void 0 : i.trim().toLowerCase()).filter((i) => i).some((i) => v.toLowerCase().includes(i));
              };
              for (f in filters) {
                switch (f) {
                  case "salaryFrom":
                    ok = ok && j.data[f] >= filters[f];
                    break;
                  case "salaryTo":
                    ok = ok && j.data[f] <= filters[f];
                    break;
                  case "keyword": {
                    ok = ok && (data.config.toggleCategorys === true && isMatch(j.data.category) || data.config.toggleSubCategory === true && isMatch(j.data.subCategory) || data.config.toggleContact === true && isMatch(j.data.contactName) || isMatch(j.data.contactEmail) || isMatch(j.data.contactPhone) || data.config.toggleLocation === true && isMatch(j.data.location) || data.config.toggleArea === true && isMatch(j.data.city) || data.config.toggleCountry === true && isMatch(j.data.country) || data.config.toggleDescription === true && isMatch(j.data.fullDescription) || data.config.toggleReferenceNumber === true && isMatch(j.data.referenceNumber) || data.config.toggleJobName === true && isMatch(j.data.jobName) || isMatch(j.data.tags));
                    break;
                  }
                  case "location": {
                    ok = ok && isMatch(j.data.fullAddress);
                    break;
                  }
                  case "geo":
                    break;
                  case "geoRange":
                    break;
                  case "geoAddress":
                    break;
                  default:
                    ok = ok && (filters[f].length === 0 || filters[f].indexOf(j.data[f]) >= 0);
                    break;
                }
              }
              return ok;
            });
          } else {
            filtered.push(...jobs);
          }
          const sorted = pageSize > 0 ? filtered.sort((x, y) => {
            if (x.data[sort.field] > y.data[sort.field]) return sort.direction === "asc" ? 1 : -1;
            if (x.data[sort.field] < y.data[sort.field]) return sort.direction === "asc" ? -1 : 1;
            return 0;
          }).slice(pageNumber * pageSize, pageNumber * pageSize + pageSize) : filtered;
          resolve({
            values: sorted,
            page: {
              pageNumber,
              totalPages: parseInt(Math.ceil(filtered.length / pageSize)),
              totalItems: filtered.length
            }
          });
        });
      });
    }
    function UX() {
      this.el = $(element);
      this.uri = new URL(window.location.href);
      this.reveal = () => {
        let root = this.el.find(".job-search-root");
        let target = root.length > 0 ? root : this.el;
        target.addClass("shm-ready");
        target.each((i, node) => {
          node.style.setProperty("visibility", "visible", "important");
          if (node.style.opacity === "0") {
            node.style.opacity = "1";
          }
        });
      };
      this.showLoading = (showing = true) => {
        if (showing) {
          $(element).find(".client-answers-loading").show();
        } else {
          $(element).find(".client-answers-loading").hide();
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
    }
    const LOCATION_FILTERS = ["state", "city", "country"];
    const NO_JOBS_TEXT = data.config.NoJobsPlaceholder || "No jobs available";
    const GEO_RESOLVE_TIMEOUT_MS = 4e3;
    const logPlacesStatus = (status) => {
      if (status && status !== "OK" && status !== "ZERO_RESULTS") {
        console.warn("[job-search] Google Places lookup failed", status);
      }
    };
    const shApi = new ShApi();
    const ux = new UX();
    const main = (w) => {
      let activeFilter = {};
      let fuseSettings = {
        default: {
          caseSensitive: false,
          shouldSort: true,
          threshold: 0.2,
          tokenize: true,
          matchAllTokens: true,
          location: 0,
          distance: 1e3,
          maxPatternLength: 32,
          minMatchCharLength: 2,
          includeMatches: true
        },
        keys: {
          keyword: [
            data.config.togglePredictiveJobName ? "jobName" : void 0,
            data.config.togglePredictiveCategory ? "category" : void 0,
            data.config.togglePredictiveSubCategory ? "subCategory" : void 0,
            data.config.togglePredictiveContact ? "contactName" : void 0,
            data.config.togglePredictiveLocation ? "location" : void 0,
            data.config.togglePredictiveLocation ? "city" : void 0,
            data.config.togglePredictiveDescription ? "shortDescription" : void 0,
            data.config.togglePredictiveReferenceNumber ? "referenceNumber" : void 0,
            data.config.togglePredictiveCountry === true ? "country" : void 0
          ],
          location: [
            "country",
            "state",
            "city",
            "postalCode"
          ],
          city: [
            "city"
          ]
        }
      };
      const typedLocation = (text) => text.length > 0 && !activeFilter.location ? { location: [text] } : {};
      let resolveTypedGeo = () => Promise.resolve(
        data.config.showGeoSearch ? typedLocation((ux.el.find("[data-gapi]").first().val() || "").trim()) : {}
      );
      let pendingSearch = null;
      let pendingText = null;
      let search = () => {
        let text = (ux.el.find("[data-gapi]").first().val() || "").trim();
        if (pendingSearch && pendingText === text) {
          return pendingSearch;
        }
        pendingText = text;
        pendingSearch = resolveTypedGeo().catch((e) => {
          console.warn("[job-search] geo lookup failed", e);
          return {};
        }).then(submitSearch).catch((e) => console.warn("[job-search] search failed", e)).finally(() => {
          pendingSearch = null;
          pendingText = null;
        });
        return pendingSearch;
      };
      ux.el.find(".searchBtn").click(function() {
        search();
      });
      ux.el.find("[data-filter]").on("change", function() {
        var _a;
        let field = $(this);
        let filterKey = field.attr("data-filter");
        if (((_a = field.val()) == null ? void 0 : _a.length) > 0) {
          activeFilter[filterKey] = [field.val()];
        } else {
          delete activeFilter[filterKey];
        }
        if (filterKey === "professionID" || filterKey === "category") {
          let subFilterKey = filterKey === "professionID" ? "roleID" : "subCategory";
          delete activeFilter[subFilterKey];
          ux.el.find(`[data-filter=${subFilterKey}]`).val("");
        }
        updateSubCategoryLock();
        fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
      });
      if (data.config.googleApiKey && data.config.showGeoSearch) {
        const places = new google.maps.places.PlacesService(document.querySelector(".gapi-map"));
        const autocomplete = new google.maps.places.AutocompleteService();
        ux.el.find("[data-gapi]").on("keyup", function() {
          const field = $(this);
          const range = field.siblings("[data-filter=geoRange]");
          const menu = field.siblings("[data-prediction]");
          clearTimeout(this._debounce);
          field.siblings("[data-prediction]").hide();
          if (field.val() !== field.attr("_last")) {
            field.attr("_last", "");
          }
          this._debounce = setTimeout(() => {
            let value = field.val();
            delete activeFilter[field.attr("data-gapi")];
            delete activeFilter[range.attr("data-filter")];
            delete activeFilter[field.attr("data-gapi-text")];
            field.attr("_last", "");
            if (value.length == 0) {
              fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
              return;
            }
            autocomplete.getPlacePredictions({ input: value }, (r) => {
              if ((r == null ? void 0 : r.length) > 0) {
                menu.empty().append(`<a href="javascript: void(0);" class="resultText close" data-value="">x</a>`).show().on("click", "[data-value]", function() {
                  let opt = $(this);
                  let value2 = opt.attr("data-value");
                  field.val(opt.text());
                  opt.parents("[data-prediction]").hide();
                  if (value2.length > 0) {
                    activeFilter[field.attr("data-gapi")] = [value2];
                    activeFilter[field.attr("data-gapi-text")] = [opt.text()];
                    activeFilter[range.attr("data-filter")] = [range.val()];
                    field.attr("_last", opt.text());
                  }
                  fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
                });
                r.forEach((p) => {
                  places.getDetails({ placeId: p.place_id, fields: ["geometry"] }, (d) => {
                    menu.append(`<a href="javascript: void(0);" class="resultText" data-value="${d.geometry.location.lat()},${d.geometry.location.lng()}">${p.description}</a>`);
                  });
                });
              }
            });
          }, 500);
        }).on("blur", function() {
          let field = $(this);
          setTimeout(() => {
            if (field.attr("_last")) {
              field.val(field.attr("_last"));
            } else {
              clearGeo(field);
            }
            field.siblings("[data-prediction]").hide();
            fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
          }, 300);
        }).not("[data-submit]").on("keypress", function(e) {
          if (e.which === 13) {
            $(this).blur().siblings("[data-prediction]").hide();
            search();
          }
        });
        const clearGeo = (field) => {
          const range = field.siblings("[data-filter=geoRange]");
          delete activeFilter[field.attr("data-gapi")];
          delete activeFilter[field.attr("data-gapi-text")];
          delete activeFilter[range.attr("data-filter")];
          field.attr("_last", "");
        };
        resolveTypedGeo = () => new Promise((resolve) => {
          const field = ux.el.find("[data-gapi]").first();
          const range = field.siblings("[data-filter=geoRange]");
          const text = (field.val() || "").trim();
          if (field.length === 0 || text.length === 0) {
            resolve({});
            return;
          }
          if (activeFilter[field.attr("data-gapi")] && text === field.attr("_last")) {
            resolve({});
            return;
          }
          clearTimeout(field[0]._debounce);
          clearGeo(field);
          let done = false;
          const finish = (geo, label) => {
            if (done) return;
            done = true;
            if (!geo) {
              resolve(typedLocation(text));
              return;
            }
            let extra = {
              [field.attr("data-gapi")]: [geo],
              [field.attr("data-gapi-text")]: [label]
            };
            if (range.length > 0) {
              extra[range.attr("data-filter")] = [range.val()];
            }
            if ((field.val() || "").trim() === text) {
              Object.assign(activeFilter, extra);
              field.val(label).attr("_last", label);
            }
            resolve(extra);
          };
          setTimeout(() => finish(), GEO_RESOLVE_TIMEOUT_MS);
          try {
            autocomplete.getPlacePredictions({ input: text }, (r, status) => {
              const p = r == null ? void 0 : r[0];
              if (!p) {
                logPlacesStatus(status);
                finish();
                return;
              }
              places.getDetails({ placeId: p.place_id, fields: ["geometry"] }, (d, detailStatus) => {
                var _a;
                const loc = (_a = d == null ? void 0 : d.geometry) == null ? void 0 : _a.location;
                if (!loc) logPlacesStatus(detailStatus);
                finish(loc && `${loc.lat()},${loc.lng()}`, p.description);
              });
            });
          } catch (e) {
            console.warn("[job-search] geo lookup failed", e);
            finish();
          }
        });
      }
      ux.el.find("[data-autocomplete]").on("keyup", function() {
        let field = $(this);
        let filter = field.attr("data-autocomplete");
        if (field.val().length == 0) {
          delete activeFilter[filter];
          fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
          return;
        }
        let keys = fuseSettings.keys[filter];
        let unique = (value, index, self) => self.indexOf(value) === index;
        let settings = {
          ...fuseSettings.default,
          keys: keys.filter((k) => (k == null ? void 0 : k.length) > 0)
        };
        let matches = [];
        new Fuse(jobs.map((j) => j.data), settings).search(field.val()).forEach((m) => {
          matches.push(...m.matches.map((i) => {
            let last = 0;
            let v = [];
            i.indices.forEach((x) => {
              v.push(i.value.slice(last, x[0]));
              v.push(`<b>${i.value.slice(x[0], x[1])}</b>`);
              last = x[1];
            });
            v.push(i.value.slice(last));
            return `<a href="javascript: void(0);" class="resultText" data-value="${i.value}">${v.join("")}</a>`;
          }));
        });
        if (matches.length > 0) {
          field.siblings("[data-prediction]").empty().append(`<a href="javascript: void(0);" class="resultText close" data-value="">x</a>`).append(matches.filter(unique).join("")).show().on("click", "[data-value]", function() {
            let opt = $(this);
            let value = opt.attr("data-value");
            field.val(value);
            opt.parents("[data-prediction]").hide();
          });
        } else {
          field.siblings("[data-prediction]").hide();
        }
      }).on("blur", function() {
        let field = $(this);
        setTimeout(() => {
          field.siblings("[data-prediction]").hide();
          let value = field.val();
          if (value.length > 0) {
            activeFilter[field.attr("data-autocomplete")] = value.split(",");
          } else {
            delete activeFilter[field.attr("data-autocomplete")];
          }
          fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
        }, 250);
      }).on("change", function() {
        let field = $(this);
        if (field.val().length > 0) {
          activeFilter[field.attr("data-autocomplete")] = field.val().split(",");
        } else {
          delete activeFilter[field.attr("data-autocomplete")];
        }
        fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
      });
      ux.el.find("input[data-submit]").on("keypress", function(e) {
        switch (e.which) {
          case 13:
            let field = $(this);
            let filter = field.attr("data-autocomplete") || field.attr("data-filter");
            let value = field.val();
            if (!filter) {
            } else if (value.length > 0) {
              activeFilter[filter] = value.split(",");
            } else {
              delete activeFilter[filter];
            }
            field.blur();
            field.siblings("[data-prediction]").hide();
            search();
            break;
        }
      });
      let updateSubCategoryLock = () => {
        let hasCategoryFilter = activeFilter["professionID"] && activeFilter["professionID"][0] || activeFilter["category"] && activeFilter["category"][0];
        let subSelects = ux.el.find("[data-filter=roleID], [data-filter=subCategory]");
        if (hasCategoryFilter) {
          subSelects.removeClass("subcategory-disabled").prop("disabled", false);
        } else {
          subSelects.addClass("subcategory-disabled").prop("disabled", true);
        }
      };
      let fetchDebounceTimer = null;
      let debouncedCallers = [];
      let pendingFetchResolvers = [];
      let isFetching = false;
      let allJobsCache = null;
      let fetchValues = () => new Promise((resolve, reject) => {
        debouncedCallers.push({ resolve, reject });
        if (fetchDebounceTimer) {
          clearTimeout(fetchDebounceTimer);
        }
        fetchDebounceTimer = setTimeout(() => {
          fetchDebounceTimer = null;
          let waiting = debouncedCallers.splice(0);
          _doFetch().then((v) => waiting.forEach((c) => c.resolve(v))).catch((e) => waiting.forEach((c) => c.reject(e)));
        }, 80);
      });
      let _doFetch = () => new Promise((resolve, reject) => {
        if (isFetching) {
          pendingFetchResolvers.push(resolve);
          return;
        }
        isFetching = true;
        let values = {
          professionID: {
            all: data.config.ClassificationPlaceholder || "All Categories",
            list: []
          },
          roleID: {
            all: data.config.SubClassificationsPlaceholder || "All Sub Categories",
            list: []
          },
          workTypeID: {
            all: data.config.WorkTypesPlaceholder || "All Work Types",
            list: []
          },
          workModelID: {
            all: data.config.WorkModelsPlaceholder || "All Work Models",
            list: []
          },
          state: {
            all: data.config.LocationsPlaceholder || "All Locations",
            list: []
          },
          city: {
            all: data.config.CityPlaceholder || "All Cities",
            list: []
          },
          country: {
            all: data.config.CountryPlaceholder || "All Countries",
            list: []
          },
          category: {
            all: data.config.ClassificationPlaceholder || "All Categories",
            list: []
          },
          subCategory: {
            all: data.config.SubClassificationsPlaceholder || "All Sub Categories",
            list: []
          },
          workType: {
            all: data.config.WorkTypesPlaceholder || "All Work Types",
            list: []
          },
          workModel: {
            all: data.config.WorkModelsPlaceholder || "All Work Models",
            list: []
          }
        };
        let unique = (value, index, self) => self.indexOf(value) === index;
        let sort = (x, y) => x.text.toLowerCase() < y.text.toLowerCase() ? -1 : 1;
        let push = (l, vl) => {
          vl.map((i) => i.id).filter((i) => i).filter(unique).forEach((id) => {
            var _a;
            l[id] = {
              text: vl.find((i) => i.id === id).text,
              count: (((_a = l[id]) == null ? void 0 : _a.count) || 0) + vl.filter((i) => i.id === id).length
            };
          });
        };
        jobs = [];
        let selectedProfessionID = (activeFilter["professionID"] || [])[0] || null;
        let selectedCategory = (activeFilter["category"] || [])[0] || null;
        let _flushResolvers = () => {
          isFetching = false;
          resolve();
          let pending = pendingFetchResolvers.splice(0);
          if (pending.length > 0) {
            _doFetch().then(() => pending.forEach((r) => r())).catch((e) => {
              console.warn("[job-search] refresh failed", e);
              pending.forEach((r) => r());
            });
          }
        };
        let processJobs = (j) => {
          var _a;
          push(values.professionID.list, j.map((i) => {
            var _a2;
            return new Object({ id: i.data.professionID, text: (_a2 = i.data.category) != null ? _a2 : "" });
          }));
          let subCategorySource = j;
          if (selectedProfessionID) {
            subCategorySource = subCategorySource.filter((i) => i.data.professionID === selectedProfessionID);
          }
          push(values.roleID.list, subCategorySource.map((i) => {
            var _a2;
            return new Object({ id: i.data.roleID, text: (_a2 = i.data.subCategory) != null ? _a2 : "" });
          }));
          push(values.workTypeID.list, j.map((i) => {
            var _a2;
            return new Object({ id: i.data.workTypeID, text: (_a2 = i.data.workType) != null ? _a2 : "" });
          }));
          push(values.workModelID.list, j.map((i) => {
            var _a2;
            return new Object({ id: i.data.workModelID, text: (_a2 = i.data.workModel) != null ? _a2 : "" });
          }));
          push(values.state.list, j.map((i) => {
            var _a2;
            return new Object({ id: i.data.state, text: (_a2 = i.data.state) != null ? _a2 : "" });
          }));
          push(values.city.list, j.map((i) => {
            var _a2;
            return new Object({ id: i.data.city, text: (_a2 = i.data.city) != null ? _a2 : "" });
          }));
          push(values.country.list, j.map((i) => {
            var _a2;
            return new Object({ id: i.data.country, text: (_a2 = i.data.country) != null ? _a2 : "" });
          }));
          if (data.config.legacyMode) {
            push(values.category.list, j.map((i) => {
              var _a2;
              return new Object({ id: i.data.category, text: (_a2 = i.data.category) != null ? _a2 : "" });
            }));
            let legacySubSource = j;
            if (selectedCategory) {
              legacySubSource = legacySubSource.filter((i) => i.data.category === selectedCategory);
            }
            push(values.subCategory.list, legacySubSource.map((i) => {
              var _a2;
              return new Object({ id: i.data.subCategory, text: (_a2 = i.data.subCategory) != null ? _a2 : "" });
            }));
            push(values.workType.list, j.map((i) => {
              var _a2;
              return new Object({ id: i.data.workType, text: (_a2 = i.data.workType) != null ? _a2 : "" });
            }));
            push(values.workModel.list, j.map((i) => {
              var _a2;
              return new Object({ id: i.data.workModel, text: (_a2 = i.data.workModel) != null ? _a2 : "" });
            }));
          }
          jobs.push(...j);
          let hasNoKeywordMatches = j.length === 0 && ((_a = activeFilter.keyword) == null ? void 0 : _a.some((k) => k.trim().length > 0));
          for (let v in values) {
            let l = values[v].list;
            let opt = [];
            for (let i in l) {
              if (typeof l[i] === "object") {
                opt.push({
                  id: i,
                  text: l[i].text,
                  count: l[i].count
                });
              }
            }
            ux.el.find(`[data-filter=${v}]`).empty().append(`<option value="">${hasNoKeywordMatches && LOCATION_FILTERS.includes(v) ? NO_JOBS_TEXT : values[v].all}</option`).append(opt.sort(sort).map((o) => `<option value="${o.id}">${o.text} (${o.count})</option>`)).val(activeFilter[v] || "");
          }
          for (let i in fuseSettings.keys) {
            jobs.forEach((j2) => fuseSettings.keys[i].forEach((k) => j2.data[k] = j2.data[k] || ""));
          }
          _flushResolvers();
        };
        updateSubCategoryLock();
        let _failFetch = (e) => {
          isFetching = false;
          pendingFetchResolvers.splice(0).forEach((r) => r());
          reject(e);
        };
        if (allJobsCache) {
          shApi.getJobs(0, 0, activeFilter, { field: "changedOnUTC", direction: "desc" }).then((j) => processJobs(j.values)).catch(_failFetch);
        } else {
          shazamme.fetch(Collection.jobResults).then((rawJobs) => {
            allJobsCache = rawJobs;
            return shApi.getJobs(0, 0, activeFilter, { field: "changedOnUTC", direction: "desc" }).then((j) => processJobs(j.values));
          }).catch(_failFetch);
        }
      });
      let submitSearch = (extra = {}) => {
        let push = (p, n, v) => {
          if ((v == null ? void 0 : v.length) > 0) {
            if (data.config.useRedirect) {
              p.push(`${n}=${encodeURIComponent(v)}`);
            } else {
              p[n] = v;
            }
          }
        };
        let params = [];
        let filters = { ...activeFilter, ...extra };
        for (let i in filters) {
          push(params, i, filters[i]);
        }
        if (params.length == 0) {
          push(params, "keyword", data.config.txt_KeywordFilter);
          push(params, "category", data.config.txt_ClassificationFilter);
          push(params, "subcategory", data.config.txt_SubClassifyFilter);
          push(params, "workType", data.config.txt_WorkTypeFilter);
          push(params, "workModel", data.config.txt_WorkModelFilter);
          push(params, "location", data.config.txt_LocationFilter);
          push(params, "country", data.config.txt_CountryFilter);
          push(params, "advertiserID", data.config.txt_Advertisers);
        }
        if (data.config.useRedirect) {
          window.location = ux.buildHref(Path.jobResults, params.join("&"));
        } else {
          w.pub("job-search-submit", params);
        }
      };
      let jobs = [];
      w.log("widget ready", w).sub("job-search-set", (p) => {
        var _a, _b, _c;
        for (let i in p) {
          ux.el.find(`[data-filter=${i}]`).val(p[i][0] || "");
          ux.el.find(`[data-autocomplete=${i}]`).val(p[i].join(", "));
          ux.el.find(`[data-gapi-text=${i}]`).val(p[i].join(", "));
        }
        if (!(((_a = p == null ? void 0 : p.keyword) == null ? void 0 : _a.length) > 0)) {
          ux.el.find(`[data-autocomplete=keyword]`).val("");
        }
        if (!(((_b = p == null ? void 0 : p.geo) == null ? void 0 : _b.length) > 0) && !(((_c = p == null ? void 0 : p.geoAddress) == null ? void 0 : _c.length) > 0)) {
          ux.el.find(`[data-gapi=geo]`).each((i, el) => {
            let field = $(el);
            if (field.attr("_last")) {
              field.val("").attr("_last", "");
            }
          });
        }
        ux.el.find("[data-filter], [data-autocomplete]").trigger("change");
      });
      w.sub("site-config-ready", () => {
        var _a, _b;
        const site = shazamme.bag("site-config");
        if (((_a = site == null ? void 0 : site.configuration) == null ? void 0 : _a.jobLocalization) || ((_b = site == null ? void 0 : site.configuration) == null ? void 0 : _b.jobFieldMap)) {
          shazamme.site().then((s) => {
            var _a2, _b2;
            Collection.jobResults = {
              path: `/job-results/${s.siteID}`,
              useCache: true,
              isExternal: true,
              lang: ((_a2 = site == null ? void 0 : site.configuration) == null ? void 0 : _a2.jobLocalization) && data.locale,
              fieldMap: (_b2 = site == null ? void 0 : site.configuration) == null ? void 0 : _b2.jobFieldMap
            };
            allJobsCache = null;
            fetchValues().catch((e) => console.warn("[job-search] refresh failed", e));
          });
        }
      });
      return shazamme.site().then((s) => {
        Collection.jobResults = {
          path: `/job-results/${s.siteID}`,
          useCache: true,
          isExternal: true
        };
        return Promise.resolve({ fetchValues });
      });
    };
    setTimeout(() => ux.reveal(), 5e3);
    Promise.all([
      ux.loadScript("https://cdn.jsdelivr.net/npm/fuse.js@6.4.0").then(),
      ux.loadScript("https://sdk.shazamme.io/js/shazamme-1.0.3.min.js")
    ]).then(() => shazamme.ready(data.inEditor && data.config.debugSiteID || data.siteId, data.page)).then(() => data.config.googleApiKey && data.config.showGeoSearch && shazamme.gapi(data.config.googleApiKey).maps(["places"]) || Promise.resolve()).then(() => {
      main(shazamme.register("job-search", data)).then((w) => w.fetchValues()).then(() => {
        ux.el.find("[data-filter=roleID], [data-filter=subCategory]").addClass("subcategory-disabled").prop("disabled", true);
        ux.el.find("#searchBox").val(ux.uri.searchParams.get("keyword"));
        ux.el.find("#jobCategories").val(ux.uri.searchParams.get("category"));
        ux.el.find("#location").val(ux.uri.searchParams.get("location"));
        ux.el.find("#city").val(ux.uri.searchParams.get("city"));
        ux.el.find("#country").val(ux.uri.searchParams.get("country"));
        ux.el.find("#jobWorkType").val(ux.uri.searchParams.get("workType"));
        ux.el.find("#jobWorkModel").val(ux.uri.searchParams.get("workModel"));
        ux.el.find("#jobSubCategories").val(ux.uri.searchParams.get("subcategory"));
        ux.el.find("[data-filter=keyword]").val(ux.uri.searchParams.get("keyword"));
        ux.el.find("[data-filter=professionID]").val(ux.uri.searchParams.get("professionID"));
        ux.el.find("[data-filter=state]").val(ux.uri.searchParams.get("state"));
        ux.el.find("[data-filter=city]").val(ux.uri.searchParams.get("city"));
        ux.el.find("[data-filter=country]").val(ux.uri.searchParams.get("country"));
        ux.el.find("[data-filter=workTypeID]").val(ux.uri.searchParams.get("workTypeID"));
        ux.el.find("[data-filter=workModelID]").val(ux.uri.searchParams.get("workModelID"));
        ux.el.find("[data-filter=roleID]").val(ux.uri.searchParams.get("roleID"));
        ux.el.find("[data-filter=category]").val(ux.uri.searchParams.get("category"));
        ux.el.find("[data-filter=subCategory]").val(ux.uri.searchParams.get("subCategory"));
        ux.el.find("[data-filter=workType]").val(ux.uri.searchParams.get("workType"));
        ux.el.find("[data-filter=workModel]").val(ux.uri.searchParams.get("workModel"));
        ux.el.find("[data-autocomplete=keyword]").val(ux.uri.searchParams.get("keyword"));
        ux.el.find("[data-autocomplete=professionID]").val(ux.uri.searchParams.get("professionID"));
        ux.el.find("[data-autocomplete=state]").val(ux.uri.searchParams.get("state"));
        ux.el.find("[data-autocomplete=city]").val(ux.uri.searchParams.get("city"));
        ux.el.find("[data-autocomplete=country]").val(ux.uri.searchParams.get("country"));
        ux.el.find("[data-autocomplete=workTypeID]").val(ux.uri.searchParams.get("workTypeID"));
        ux.el.find("[data-autocomplete=workModelID]").val(ux.uri.searchParams.get("workModelID"));
        ux.el.find("[data-autocomplete=roleID]").val(ux.uri.searchParams.get("roleID"));
        ux.el.find("[data-filter], [data-autocomplete]").trigger("change");
      }).then(() => ux.reveal()).catch((e) => {
        console.warn("[job-search] boot failed", e);
        ux.reveal();
      });
    }).catch((e) => {
      console.warn("[job-search] boot failed", e);
      ux.reveal();
    });
  }
  return __toCommonJS(job_search_index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["job-search"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
