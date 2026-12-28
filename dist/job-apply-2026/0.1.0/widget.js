/* shazamme-widgets — shazamme-widgets v0.1.0
 * Build 87a4e8f3d1c0. Registers window.ShazammeWidget["<name>"].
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

  // widgets/job-apply-2026/index.ts
  var index_exports = {};
  __export(index_exports, {
    default: () => jobApply2026,
    fillRow: () => fillRow,
    filledCount: () => filledCount,
    sitePath: () => sitePath
  });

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
    const asked = (Array.isArray(siteList) ? siteList : String(siteList != null ? siteList : "").split(/[,;\s]+/)).map((s2) => String(s2).trim().toLowerCase().replace(/^\./, "")).filter((s2) => CV_EXTENSIONS.includes(s2));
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

  // widgets/job-apply-2026/cv.ts
  var MAX_READ_BYTES = 3 * 1024 * 1024;
  var PARSE_TIMEOUT_MS = 35e3;
  var IMAGE_TYPES = ["png", "jpg", "jpeg", "webp"];
  var extensionOf = (name) => fileExtension(name);
  function checkFile(file, allowed, maxMb) {
    return cvFileProblem(file, cvRule(allowed, maxMb));
  }
  var safeFileName = (name) => name.replace(/[^a-z0-9-_.]/gi, "-").replace(/-{2,}/g, "-").slice(-120);
  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        var _a;
        const url = String((_a = reader.result) != null ? _a : "");
        const comma = url.indexOf(",");
        resolve({ name: safeFileName(file.name), base64: comma >= 0 ? url.slice(comma + 1) : "", size: file.size });
      };
      reader.onerror = () => {
        var _a;
        return reject((_a = reader.error) != null ? _a : new Error("The file could not be read"));
      };
      reader.readAsDataURL(file);
    });
  }
  function canRead(cv) {
    return cv.size <= MAX_READ_BYTES && ["pdf", "docx", "doc", "rtf", "txt", "odt", ...IMAGE_TYPES].includes(extensionOf(cv.name));
  }
  async function parseCv(apiBase, siteId, cv, f = fetch) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PARSE_TIMEOUT_MS);
    try {
      const res = await f(`${apiBase}/api/cv-parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, fileName: cv.name, contentBase64: cv.base64 }),
        signal: controller.signal
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.fields) throw new Error(body.error || `CV reading failed (${res.status})`);
      return body.fields;
    } finally {
      clearTimeout(timer);
    }
  }

  // widgets/job-apply-2026/form.ts
  var FIELD_NAMES = ["firstName", "lastName", "email", "confirmEmail", "phone", "country", "city", "linkedIn", "coverText"];
  function emptyFields() {
    return Object.fromEntries(FIELD_NAMES.map((n) => [n, ""]));
  }
  function emptyState() {
    return { fields: emptyFields(), headline: "", summary: "", skills: [], experience: [], education: [] };
  }
  var emptyJob = () => ({ title: "", company: "", location: "", startDate: "", endDate: "", current: false, description: "" });
  var emptyStudy = () => ({ qualification: "", institution: "", fieldOfStudy: "", startDate: "", endDate: "" });
  var s = (v, max) => typeof v === "string" ? v.slice(0, max) : "";
  function pickJob(j) {
    return {
      title: s(j.title, 120),
      company: s(j.company, 120),
      location: s(j.location, 80),
      startDate: s(j.startDate, 10),
      endDate: s(j.endDate, 10),
      current: j.current === true,
      description: s(j.description, 600)
    };
  }
  function pickStudy(e) {
    return {
      qualification: s(e.qualification, 120),
      institution: s(e.institution, 120),
      fieldOfStudy: s(e.fieldOfStudy, 120),
      startDate: s(e.startDate, 10),
      endDate: s(e.endDate, 10)
    };
  }
  function mergeParsed(state, cv) {
    const filled = [];
    const fields = { ...state.fields };
    const take = (name, value) => {
      const v = s(value, 254).trim();
      if (v && !fields[name].trim()) {
        fields[name] = v;
        filled.push(name);
      }
    };
    take("firstName", cv.firstName);
    take("lastName", cv.lastName);
    take("email", cv.email);
    take("phone", cv.phone);
    take("country", cv.country);
    take("city", cv.city);
    take("linkedIn", cv.linkedIn);
    const next = { ...state, fields };
    if (!state.headline && cv.headline) {
      next.headline = s(cv.headline, 120);
      filled.push("headline");
    }
    if (!state.summary && cv.summary) {
      next.summary = s(cv.summary, 600);
      filled.push("summary");
    }
    if (state.skills.length === 0 && Array.isArray(cv.skills) && cv.skills.length) {
      next.skills = cv.skills.map((x) => s(x, 50)).filter(Boolean).slice(0, 30);
      filled.push("skills");
    }
    if (state.experience.length === 0 && Array.isArray(cv.experience) && cv.experience.length) {
      next.experience = cv.experience.slice(0, 15).map((j) => pickJob(j));
      filled.push("experience");
    }
    if (state.education.length === 0 && Array.isArray(cv.education) && cv.education.length) {
      next.education = cv.education.slice(0, 15).map((e) => pickStudy(e));
      filled.push("education");
    }
    return { state: next, filled };
  }
  function hasContent(state) {
    return Object.values(state.fields).some((v) => v.trim()) || state.experience.length > 0 || state.education.length > 0 || state.skills.length > 0;
  }
  function stateFromStored(raw) {
    var _a;
    const base = emptyState();
    if (!raw || typeof raw !== "object") return base;
    const r = raw;
    const f = (_a = r.fields) != null ? _a : {};
    for (const n of FIELD_NAMES) base.fields[n] = s(f[n], n === "coverText" ? 5e3 : 254);
    base.headline = s(r.headline, 120);
    base.summary = s(r.summary, 600);
    base.skills = Array.isArray(r.skills) ? r.skills.map((x) => s(x, 50)).filter(Boolean).slice(0, 30) : [];
    base.experience = Array.isArray(r.experience) ? r.experience.slice(0, 15).map((j) => pickJob(j != null ? j : {})) : [];
    base.education = Array.isArray(r.education) ? r.education.slice(0, 15).map((e) => pickStudy(e != null ? e : {})) : [];
    return base;
  }
  var range = (a, b, current = false) => [a, current ? "present" : b].filter(Boolean).join(" to ");
  function profileSummary(state) {
    const parts = [];
    if (state.headline) parts.push(state.headline);
    if (state.summary) parts.push(state.summary);
    if (state.experience.length) {
      parts.push(["Work history:", ...state.experience.map((j) => {
        const when = range(j.startDate, j.endDate, j.current);
        return `- ${[j.title, j.company].filter(Boolean).join(", ")}${when ? ` (${when})` : ""}`;
      })].join("\n"));
    }
    if (state.education.length) {
      parts.push(["Education:", ...state.education.map((e) => {
        const when = range(e.startDate, e.endDate);
        return `- ${[e.qualification, e.fieldOfStudy, e.institution].filter(Boolean).join(", ")}${when ? ` (${when})` : ""}`;
      })].join("\n"));
    }
    return parts.join("\n\n").slice(0, 4e3);
  }
  var isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  var cleanName = (v) => v.trim().replace(/["«»‘’‚‛“”„‟‹›❛❜❝❞❮❯〝〞〟＂❟❠⹂🙶🙷🙸＇]/g, "");
  function linkedInUrl(v) {
    const t = v.trim();
    if (!t) return "";
    const u = /^https?:\/\//i.test(t) ? t.replace(/^http:/i, "https:") : `https://${t}`;
    return /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\//i.test(u) ? u : "";
  }

  // widgets/job-apply-2026/recovery.ts
  var LOCAL_TTL_MS = 7 * 24 * 60 * 60 * 1e3;
  var draftKey = (siteId, jobId) => `shm-ja26-draft:${siteId}:${jobId}`;
  function storage() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  function loadLocal(siteId, jobId, now = Date.now()) {
    const store = storage();
    try {
      const raw = store == null ? void 0 : store.getItem(draftKey(siteId, jobId));
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (d.v !== 1 || typeof d.savedAt !== "number" || now - d.savedAt > LOCAL_TTL_MS) {
        store == null ? void 0 : store.removeItem(draftKey(siteId, jobId));
        return null;
      }
      return {
        savedAt: d.savedAt,
        state: stateFromStored(d.state)
      };
    } catch (e) {
      return null;
    }
  }
  function saveLocal(siteId, jobId, draft, now = Date.now()) {
    const store = storage();
    if (!store) return;
    try {
      if (!hasContent(draft.state)) store.removeItem(draftKey(siteId, jobId));
      else store.setItem(draftKey(siteId, jobId), JSON.stringify({ v: 1, savedAt: now, state: draft.state }));
    } catch (e) {
    }
  }
  function clearLocal(siteId, jobId) {
    var _a;
    try {
      (_a = storage()) == null ? void 0 : _a.removeItem(draftKey(siteId, jobId));
    } catch (e) {
    }
  }

  // widgets/job-apply-2026/v2-draft.ts
  var V2_DRAFT_DELAY_MS = 1500;
  function isV2(sdk) {
    var _a;
    return parseInt(String((_a = sdk == null ? void 0 : sdk._v) != null ? _a : "0"), 10) >= 2;
  }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var UNKNOWN = "\0unknown";
  function v2Drafts(sdk, siteId, jobId, collect, delay = V2_DRAFT_DELAY_MS) {
    const key = `applicationDraft:${jobId}`;
    const stored = sdk.store(key);
    let draftID = typeof stored === "string" && stored ? stored : null;
    let timer = null;
    let inFlight = Promise.resolve();
    let closed = false;
    let sentFiles = {};
    const send = () => {
      var _a;
      timer = null;
      if (closed) return inFlight;
      let body;
      let sending;
      try {
        const form = collect();
        if (!EMAIL.test(String((_a = form.candidate.eMail) != null ? _a : ""))) return inFlight;
        if (!draftID) {
          draftID = sdk.uuid();
          sdk.store(key, draftID);
        }
        const application2 = { ...form.application, jobID: jobId };
        sending = {};
        const slots = [
          ["resume", "resumeFile", "resumeFileName", "resumeRemoved"],
          ["cover", "coverLetterFile", "coverLetterFileName", "coverLetterRemoved"]
        ];
        for (const [slot, content, name, removed] of slots) {
          const f = form.files[slot];
          if (f == null ? void 0 : f.content) {
            if (sentFiles[slot] === f.content) continue;
            application2[content] = f.content;
            application2[name] = f.name;
            sending[slot] = f.content;
          } else if (sentFiles[slot]) {
            application2[removed] = true;
            sending[slot] = null;
          }
        }
        body = { action: "Save Draft Application", dudaSiteID: siteId, draftID, application: application2, candidate: form.candidate };
      } catch (err) {
        console.warn("[job-apply-2026] draft not saved", err);
        return inFlight;
      }
      sentFiles = { ...sentFiles, ...sending };
      inFlight = inFlight.then(() => sdk.submit(body)).then((r) => {
        if (r && r.status === false) throw new Error(r.message || "Save Draft Application returned status false");
      }).catch((err) => {
        for (const k of Object.keys(sending)) sentFiles = { ...sentFiles, [k]: UNKNOWN };
        console.warn("[job-apply-2026] draft not saved", err instanceof Error ? err.message : err);
      });
      return inFlight;
    };
    return {
      id: () => draftID,
      schedule() {
        if (closed) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(send, delay);
      },
      flush() {
        if (!timer) return inFlight;
        clearTimeout(timer);
        return send();
      },
      // Before the real Apply Job: a pending save goes first, then no more may start.
      close() {
        if (timer) {
          clearTimeout(timer);
          void send();
        }
        closed = true;
        return inFlight;
      },
      // The apply failed and the form is still open: keep saving, starting with what changed.
      reopen() {
        closed = false;
        this.schedule();
      },
      forget() {
        if (timer) clearTimeout(timer);
        timer = null;
        sdk.store(key, null);
        draftID = null;
        sentFiles = {};
      }
    };
  }

  // widgets/job-apply-2026/render.ts
  function esc(v) {
    return String(v != null ? v : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  var ICON = {
    upload: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M12 3l5 5h-3v6h-4V8H7l5-5zm-7 14h14v2H5v-2z"/></svg>',
    file: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 2h8l6 6v14H6V2zm7 1.5V9h5.5L13 3.5z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zm17.7-10.2a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
    remove: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M6 19a2 2 0 002 2h8a2 2 0 002-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.5-1.5z"/></svg>'
  };
  var LABELS2 = {
    firstName: "First name",
    lastName: "Last name",
    email: "Email",
    confirmEmail: "Confirm your email",
    phone: "Phone",
    country: "Country",
    city: "City or suburb",
    linkedIn: "LinkedIn profile",
    coverText: "Cover letter"
  };
  var AUTOCOMPLETE = {
    firstName: "given-name",
    lastName: "family-name",
    email: "email",
    confirmEmail: "off",
    phone: "tel",
    country: "country-name",
    city: "address-level2",
    linkedIn: "url"
  };
  var TYPES = { email: "email", confirmEmail: "email", phone: "tel", linkedIn: "url" };
  function field(name, value, required, wide = false) {
    var _a, _b;
    const id = `shm-ja26-${name}`;
    return `<div class="shm-ja26-field${wide ? " is-wide" : ""}" data-field-wrap="${name}">
    <label for="${id}">${LABELS2[name]}${required ? '<span class="shm-ja26-req" aria-hidden="true">*</span>' : ""}</label>
    <input id="${id}" name="${name}" data-field="${name}" type="${(_a = TYPES[name]) != null ? _a : "text"}" autocomplete="${(_b = AUTOCOMPLETE[name]) != null ? _b : "on"}"${required ? ' required aria-required="true"' : ""} aria-describedby="${id}-error" value="${esc(value)}" maxlength="254" />
    <p class="shm-ja26-error" id="${id}-error" hidden></p>
  </div>`;
  }
  function heading(s2, jobTitle) {
    return esc(s2.heading.replace("{job}", jobTitle || "this role"));
  }
  function jobLine(job) {
    if (!job) return "";
    const bits = [job.location, job.workType].filter(Boolean).map(esc);
    return bits.length ? `<p class="shm-ja26-jobline">${bits.join('<span aria-hidden="true"> \xB7 </span>')}</p>` : "";
  }
  var iconButtons = (label) => `<div class="shm-ja26-item-icons">
      <button type="button" class="shm-ja26-icon" data-action="item-edit" aria-label="Edit ${esc(label)}">${ICON.edit}</button>
      <button type="button" class="shm-ja26-icon" data-action="item-remove" aria-label="Remove ${esc(label)}">${ICON.remove}</button>
    </div>`;
  var doneButton = '<div class="shm-ja26-item-actions"><button type="button" class="shm-ja26-button is-small" data-action="item-done">Done</button></div>';
  function experienceItem(j, i, editing) {
    if (editing) {
      return `<li class="shm-ja26-item is-editing" data-index="${i}">
      <div class="shm-ja26-grid">
        <div class="shm-ja26-field"><label>Job title<input data-item="title" value="${esc(j.title)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>Company<input data-item="company" value="${esc(j.company)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>From<input data-item="startDate" value="${esc(j.startDate)}" placeholder="2019-03" maxlength="10" /></label></div>
        <div class="shm-ja26-field"><label>To<input data-item="endDate" value="${esc(j.endDate)}" placeholder="2023-08" maxlength="10"${j.current ? " disabled" : ""} /></label></div>
        <label class="shm-ja26-check is-wide"><input type="checkbox" data-item="current"${j.current ? " checked" : ""} /> I work here now</label>
        <div class="shm-ja26-field is-wide"><label>What you did<textarea data-item="description" rows="3" maxlength="600">${esc(j.description)}</textarea></label></div>
      </div>
      ${doneButton}
    </li>`;
    }
    const when = [j.startDate, j.current ? "Present" : j.endDate].filter(Boolean).join(" - ");
    return `<li class="shm-ja26-item" data-index="${i}">
    <div class="shm-ja26-item-body">
      <p class="shm-ja26-item-title">${esc(j.title || "Untitled role")}${when ? ` <span class="shm-ja26-item-when">${esc(when)}</span>` : ""}</p>
      ${j.company ? `<p class="shm-ja26-item-sub">${esc(j.company)}</p>` : ""}
      ${j.description ? `<p class="shm-ja26-item-desc">${esc(j.description)}</p>` : ""}
    </div>
    ${iconButtons(j.title || "role")}
  </li>`;
  }
  function educationItem(e, i, editing) {
    if (editing) {
      return `<li class="shm-ja26-item is-editing" data-index="${i}">
      <div class="shm-ja26-grid">
        <div class="shm-ja26-field"><label>Qualification<input data-item="qualification" value="${esc(e.qualification)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>School or institution<input data-item="institution" value="${esc(e.institution)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field is-wide"><label>Field of study<input data-item="fieldOfStudy" value="${esc(e.fieldOfStudy)}" maxlength="120" /></label></div>
        <div class="shm-ja26-field"><label>From<input data-item="startDate" value="${esc(e.startDate)}" placeholder="2012" maxlength="10" /></label></div>
        <div class="shm-ja26-field"><label>To<input data-item="endDate" value="${esc(e.endDate)}" placeholder="2015" maxlength="10" /></label></div>
      </div>
      ${doneButton}
    </li>`;
    }
    const when = [e.startDate, e.endDate].filter(Boolean).join(" - ");
    const sub = [e.fieldOfStudy, e.qualification ? e.institution : ""].filter(Boolean).join(", ");
    return `<li class="shm-ja26-item" data-index="${i}">
    <div class="shm-ja26-item-body">
      <p class="shm-ja26-item-title">${esc(e.qualification || e.institution || "Untitled")}${when ? ` <span class="shm-ja26-item-when">${esc(when)}</span>` : ""}</p>
      ${sub ? `<p class="shm-ja26-item-sub">${esc(sub)}</p>` : ""}
    </div>
    ${iconButtons(e.qualification || "education")}
  </li>`;
  }
  function skillChips(skills) {
    return skills.map((k, i) => `<li class="shm-ja26-chip">${esc(k)}<button type="button" data-action="skill-remove" data-index="${i}" aria-label="Remove ${esc(k)}">&times;</button></li>`).join("");
  }
  var PROVIDERS = [
    { key: "showGoogleSignIn", provider: "googleProvider", label: "Google" },
    { key: "showLinkedInSignIn", provider: "linkedinProvider", label: "LinkedIn" },
    { key: "showFacebookSignIn", provider: "facebookProvider", label: "Facebook" }
  ];
  function socialButtons(s2) {
    const on = PROVIDERS.filter((p) => s2[p.key]);
    if (!on.length) return "";
    return `<div class="shm-ja26-social" data-rel="social"><span class="shm-ja26-social-or">or apply with</span>${on.map((p) => `<button type="button" class="shm-ja26-button is-outline is-small shm-ja26-provider" data-action="provider" data-provider="${p.provider}">${p.label}</button>`).join("")}</div>`;
  }
  function section(key, title, body, action = "") {
    return `<section class="shm-ja26-section" data-section="${key}">
    <div class="shm-ja26-section-head"><h3 class="shm-ja26-section-title">${title}</h3>${action}</div>
    ${body}
  </section>`;
  }
  function formHtml(s2, state, jobTitle, jobLineHtml) {
    const f = state.fields;
    const types = cvAccept(cvRule(s2.allowedResumeTypes, s2.maxUploadSize));
    const quick = `<section class="shm-ja26-section shm-ja26-quick" data-section="quick">
    <div class="shm-ja26-drop" data-rel="drop" tabindex="0" role="button" aria-describedby="shm-ja26-drop-hint">
      <span class="shm-ja26-drop-icon">${ICON.upload}</span>
      <span class="shm-ja26-drop-title">${esc(s2.dropTitle)}</span>
      <span class="shm-ja26-drop-hint" id="shm-ja26-drop-hint">${esc(s2.dropHint.replace("{size}", String(s2.maxUploadSize)))}</span>
    </div>
    <input type="file" class="shm-ja26-file" data-rel="cv-input" accept="${esc(types)}" tabindex="-1" aria-hidden="true" />
    <div class="shm-ja26-cv" data-rel="cv-status" aria-live="polite"></div>
    ${socialButtons(s2)}
    <div class="shm-ja26-alt" data-rel="alt">
      ${s2.showSeek ? '<a class="shm-ja26-seek" data-rel="seek" hidden></a>' : ""}
      ${s2.showSignIn ? '<button type="button" class="shm-ja26-link" data-action="sign-in" data-rel="sign-in">Already have an account? Sign in</button>' : ""}
    </div>
  </section>`;
    const personal = section("personal", "Your details", `<div class="shm-ja26-grid">
      ${field("firstName", f.firstName, true)}
      ${field("lastName", f.lastName, true)}
      ${field("email", f.email, true)}
      ${s2.showConfirmEmail ? field("confirmEmail", f.confirmEmail, true) : ""}
      ${s2.showPhone ? field("phone", f.phone, s2.requirePhone) : ""}
      ${s2.showLocation ? field("country", f.country, false) + field("city", f.city, false) : ""}
      ${s2.showLinkedIn ? field("linkedIn", f.linkedIn, false, true) : ""}
    </div>`);
    const add = (what) => `<button type="button" class="shm-ja26-button is-outline is-small" data-action="add-${what}">${ICON.plus}<span>Add</span></button>`;
    const experience = s2.showExperience ? section("experience", "Experience", '<ul class="shm-ja26-list" data-rel="experience"></ul>', add("experience")) : "";
    const education = s2.showEducation ? section("education", "Education", '<ul class="shm-ja26-list" data-rel="education"></ul>', add("education")) : "";
    const skills = s2.showSkills ? section("skills", "Skills", `<ul class="shm-ja26-chips" data-rel="skills"></ul>
      <div class="shm-ja26-skill-add"><label class="shm-ja26-visually-hidden" for="shm-ja26-skill">Add a skill</label><input id="shm-ja26-skill" data-rel="skill-input" placeholder="Add a skill and press Enter" maxlength="50" /></div>`) : "";
    const resume = section("resume", `Resume${s2.requireResume ? '<span class="shm-ja26-req" aria-hidden="true">*</span>' : ""}`, `<div data-rel="resume-slot"></div>
      <p class="shm-ja26-error" data-rel="resume-error" hidden></p>`);
    const cover = s2.showCoverLetter ? section("cover", 'Cover letter <span class="shm-ja26-optional">(optional)</span>', `
      <div class="shm-ja26-field is-wide"><label class="shm-ja26-visually-hidden" for="shm-ja26-coverText">Cover letter</label>
      <textarea id="shm-ja26-coverText" data-field="coverText" rows="5" maxlength="5000" placeholder="Tell us why you're interested in this role">${esc(f.coverText)}</textarea></div>
      <div class="shm-ja26-cover-file"><button type="button" class="shm-ja26-link" data-action="cover-choose">Or upload a cover letter file</button>
      <span class="shm-ja26-cover-name" data-rel="cover-name"></span></div>
      <input type="file" class="shm-ja26-file" data-rel="cover-input" accept="${esc(types)}" tabindex="-1" aria-hidden="true" />`) : "";
    const screening = s2.showScreeningQuestions ? '<section class="shm-ja26-section" data-section="screening" hidden><h3 class="shm-ja26-section-title">A few questions</h3><div data-rel="screening"></div></section>' : "";
    const privacy = s2.privacyPolicyLink ? `<a href="${esc(s2.privacyPolicyLink)}" target="_blank" rel="noopener">${esc(s2.privacyText)}</a>` : esc(s2.privacyText);
    const finish = `<section class="shm-ja26-section shm-ja26-finish" data-section="finish">
      ${s2.showSubscription ? `<label class="shm-ja26-check"><input type="checkbox" data-rel="subscribe" /> ${esc(s2.subscriptionText)}</label>` : ""}
      ${s2.requireApproval ? `<label class="shm-ja26-check"><input type="checkbox" data-rel="approve" /> ${esc(s2.approvalText)}<span class="shm-ja26-req" aria-hidden="true">*</span></label>` : ""}
      <p class="shm-ja26-privacy">${privacy}</p>
      <div class="shm-ja26-message" data-rel="message" role="alert" hidden></div>
      <button type="submit" class="shm-ja26-button shm-ja26-submit" data-rel="submit"><span class="shm-ja26-spinner" aria-hidden="true"></span><span class="shm-ja26-submit-text">${esc(s2.applyButtonText)}</span></button>
    </section>`;
    return `<form class="shm-ja26-form" novalidate>
    <header class="shm-ja26-header">
      <h2 class="shm-ja26-heading">${heading(s2, jobTitle)}</h2>
      ${jobLineHtml}
      <p class="shm-ja26-greeting" data-rel="greeting" hidden></p>
      <p class="shm-ja26-intro">${esc(s2.intro)}</p>
      <div class="shm-ja26-banner" data-rel="banner" role="status" hidden></div>
    </header>
    ${quick}${personal}${experience}${education}${skills}${resume}${cover}${screening}${finish}
  </form>`;
  }
  function cvStatus(kind, name, detail = "") {
    if (kind === "reading") {
      return `<div class="shm-ja26-cv-row is-reading"><span class="shm-ja26-spinner is-dark" aria-hidden="true"></span><span>Reading <strong>${esc(name)}</strong> and filling in the form...</span></div>`;
    }
    const tone = kind === "error" ? " is-warn" : kind === "filled" ? " is-ok" : "";
    return `<div class="shm-ja26-cv-row${tone}">${kind === "filled" ? ICON.check : ICON.file}<span>${esc(detail || name)}</span></div>`;
  }
  function resumeSlot(cvName, savedName, usingSaved) {
    if (cvName) {
      return `<div class="shm-ja26-attached">${ICON.file}<span class="shm-ja26-attached-name">${esc(cvName)}</span>
      <button type="button" class="shm-ja26-link" data-action="cv-replace">Replace</button>
      <button type="button" class="shm-ja26-icon" data-action="cv-remove" aria-label="Remove ${esc(cvName)}">${ICON.remove}</button></div>`;
    }
    const saved = savedName ? `<label class="shm-ja26-check"><input type="checkbox" data-rel="use-saved"${usingSaved ? " checked" : ""} /> Use the resume saved on my profile (${esc(savedName)})</label>` : "";
    return `${saved}<button type="button" class="shm-ja26-button is-outline is-small" data-action="cv-replace">Choose a file</button>`;
  }

  // widgets/job-apply-2026/settings.ts
  var str = (c, k, d = "") => {
    const v = c == null ? void 0 : c[k];
    if (typeof v === "string") return v.trim() || d;
    if (typeof v === "number") return String(v);
    return d;
  };
  var bool = (c, k, d) => {
    const v = c == null ? void 0 : c[k];
    if (v === true || v === "true") return true;
    if (v === false || v === "false") return false;
    return d;
  };
  var num = (c, k, d, min, max) => {
    const n = Number(c == null ? void 0 : c[k]);
    return Number.isFinite(n) && n >= min && n <= max ? n : d;
  };
  function localPath(v, d) {
    const p = v.trim();
    if (!p) return d;
    if (/^[a-z]+:/i.test(p) || p.startsWith("//") || /[<>"'\s\\]/.test(p)) return d;
    return p.startsWith("/") ? p : `/${p}`;
  }
  var extensionList = (v) => cvExtensions(v);
  var httpsUrl = (v) => /^https:\/\/[^\s<>"'\\]+$/i.test(v) ? v.replace(/\/+$/, "") : "";
  function readSettings(c) {
    const privacy = str(c, "privacyPolicyLink");
    return {
      thankYouPage: localPath(str(c, "thankYouPage"), "/thank-you"),
      dashboardPage: localPath(str(c, "dashboardPage"), "/dashboard"),
      jobId: str(c, "jobID"),
      useSingleJob: bool(c, "useSingleJob", false),
      readCv: bool(c, "readCv", true),
      apiBase: httpsUrl(str(c, "apiBase")) || "https://shazamme-widgets-api.vercel.app",
      useAnonymous: bool(c, "useAnonymous", false),
      showPhone: bool(c, "showPhone", true),
      requirePhone: bool(c, "requirePhone", true),
      validatePhoneNumber: bool(c, "validatePhoneNumber", true),
      defaultPhoneCountry: /^[A-Za-z]{2}$/.test(str(c, "defaultPhoneCountry")) ? str(c, "defaultPhoneCountry").toUpperCase() : "AU",
      showConfirmEmail: bool(c, "showConfirmEmail", false),
      showLocation: bool(c, "showLocation", true),
      showLinkedIn: bool(c, "showLinkedIn", true),
      showExperience: bool(c, "showExperience", true),
      showEducation: bool(c, "showEducation", true),
      showSkills: bool(c, "showSkills", true),
      requireResume: bool(c, "requireResume", true),
      showCoverLetter: bool(c, "showCoverLetter", true),
      allowedResumeTypes: extensionList(str(c, "allowedResumeTypes")),
      maxUploadSize: cvMaxMb(num(c, "maxUploadSize", CV_MAX_MB, 1, CV_MAX_MB)),
      showScreeningQuestions: bool(c, "showScreeningQuestions", true),
      profileToSummary: bool(c, "profileToSummary", true),
      privacyPolicyLink: httpsUrl(privacy) || localPath(privacy, ""),
      privacyText: str(c, "privacyText", "By applying you agree to our privacy policy."),
      requireApproval: bool(c, "requireApproval", false),
      approvalText: str(c, "approvalText", "I confirm the information I have given is true and correct."),
      showSubscription: bool(c, "showSubscription", true),
      subscriptionText: str(c, "subscriptionText", "Send me job alerts and news."),
      saveProgress: bool(c, "saveProgress", true),
      trackIncomplete: bool(c, "trackIncomplete", true),
      showSeek: bool(c, "showSeek", false),
      showSignIn: bool(c, "showSignIn", true),
      showGoogleSignIn: bool(c, "showGoogleSignIn", true),
      showLinkedInSignIn: bool(c, "showLinkedInSignIn", true),
      showFacebookSignIn: bool(c, "showFacebookSignIn", false),
      heading: str(c, "heading", "Apply for {job}"),
      intro: str(c, "intro", "Add your CV and we will fill in the form for you. You can check and change everything before you apply."),
      dropTitle: str(c, "dropTitle", "Drop your CV here or choose a file"),
      dropHint: str(c, "dropHint", "PDF or Word, up to {size} MB"),
      applyButtonText: str(c, "applyButtonText", "Submit application"),
      greeting: str(c, "greeting", "Welcome back")
    };
  }

  // widgets/job-apply-2026/submit.ts
  var text = (v) => typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
  function jobIdFrom(href, s2, sdk) {
    var _a;
    const fromUrl = (_a = new URL(href).searchParams.get("jobID")) != null ? _a : "";
    const id = fromUrl || s2.useSingleJob && s2.jobId || text(sdk == null ? void 0 : sdk.store("jobID"));
    return /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : "";
  }
  async function loadJob(sdk, jobId) {
    const site = await sdk.site();
    const j = await sdk.fetch({ path: `/job-results/${site.siteID}/${jobId}`, isExternal: true, useCache: true });
    const d = j == null ? void 0 : j.data;
    if (!d) return null;
    return {
      jobID: text(d.jobID) || jobId,
      title: text(d.jobName) || text(d.jobTitle) || text(d.title),
      location: [text(d.city) || text(d.location), text(d.state)].filter(Boolean).join(", "),
      workType: text(d.workType),
      screeningTemplateID: text(d.screeningTemplateID),
      applicationURL: text(d.applicationURL),
      advertiser: text(d.advertiserName) || text(d.companyName)
    };
  }
  async function alreadyApplied(sdk, candidateID, jobId) {
    var _a, _b;
    const site = await sdk.site();
    if (!site.isLive) return false;
    const r = await sdk.submit({ action: "Get Job Applications", candidateID });
    return Boolean((r == null ? void 0 : r.status) && ((_b = (_a = r == null ? void 0 : r.response) == null ? void 0 : _a.items) == null ? void 0 : _b.some((x) => x.jobID === jobId)));
  }
  var UTM = ["Source", "Medium", "Term", "Campaign", "Content"];
  function referral(href, sdk) {
    const q = new URL(href).searchParams;
    return Object.fromEntries(UTM.map((k) => [`referral${k}`, q.get(`utm_${k.toLowerCase()}`) || sdk.session(`referral${k}`) || void 0]));
  }
  function textFile(content) {
    const bytes = new TextEncoder().encode(content);
    let bin = "";
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin);
  }
  function candidateFields(state, s2, extras, siteId) {
    const f = state.fields;
    const c = {
      salutation: " ",
      firstName: cleanName(f.firstName),
      surname: cleanName(f.lastName),
      eMail: f.email.trim().toLowerCase(),
      phone: s2.showPhone && f.phone.trim() || void 0,
      isActive: true,
      isValidated: true,
      isSubscribed: s2.showSubscription ? extras.subscribe : void 0,
      dudaSiteID: siteId
    };
    if (extras.cv) {
      c.cVFileContent = extras.cv.base64;
      c.cVFileName = extras.cv.name;
    }
    if (s2.showLocation) {
      if (f.city.trim()) c.city = f.city.trim();
      if (f.country.trim()) c.country = f.country.trim();
    }
    if (s2.profileToSummary) {
      const li = s2.showLinkedIn ? linkedInUrl(f.linkedIn) : "";
      const summary = [profileSummary(state), li && `LinkedIn: ${li}`].filter(Boolean).join("\n\n");
      if (summary) c.summary = summary;
      if (s2.showSkills && state.skills.length) c.skillTags = state.skills.join(", ");
    }
    if (s2.validatePhoneNumber && s2.showPhone) {
      c.defaultPhoneCountry = s2.defaultPhoneCountry;
      c.validatePhone = true;
    }
    return c;
  }
  function application(sdk, a) {
    const out = {
      jobID: a.jobId,
      ...referral(a.href, sdk),
      screeningAnswers: a.screeningAnswers || void 0,
      JobScreeningTemplateID: a.screeningTemplateID || void 0,
      SEEKUserSessionToken: new URL(a.href).searchParams.get("seek-token") || sdk.session("seek-token") || void 0
    };
    if (a.cv) {
      out.resumeFile = a.cv.base64;
      out.resumeFileName = a.cv.name;
    } else if (a.savedCv) {
      out.resumeFile = a.savedCv.content;
      out.resumeFileName = a.savedCv.name;
    }
    if (a.s.showCoverLetter) {
      if (a.coverFile) {
        out.coverLetterFile = a.coverFile.base64;
        out.coverLetterFileName = a.coverFile.name;
      } else if (a.state.fields.coverText.trim()) {
        const stem = `${a.state.fields.firstName} ${a.state.fields.lastName}`.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "");
        out.coverLetterFile = textFile(a.state.fields.coverText.trim());
        out.coverLetterFileName = `${stem || "candidate"}-cover-letter.txt`;
      }
    }
    return out;
  }
  var isCode = (err, code) => (err == null ? void 0 : err.code) === code;
  async function apply(sdk, user, c, app, s2, siteId) {
    var _a;
    try {
      if (user == null ? void 0 : user.candidate) {
        const candidateID = text(user.candidate.candidateID);
        if (candidateID && await alreadyApplied(sdk, candidateID, text(app.jobID))) return { ok: false, reason: "duplicate" };
        const edit = Object.fromEntries(Object.entries(c).filter(([k, v]) => v !== void 0 && !["dudaSiteID", "defaultPhoneCountry", "validatePhone", "eMail", "salutation"].includes(k) && !(k === "isSubscribed" && v !== true)));
        const merged = { ...user.candidate, ...edit };
        if (!edit.cVFileContent) {
          merged.cVFileContent = user.candidate.cVFileContent;
          merged.cVFileName = user.candidate.cVFileName;
        }
        const r = await sdk.submit({ action: "Edit Candidate Info", ...merged });
        if (!(r == null ? void 0 : r.status)) return { ok: false, reason: "failed" };
        const fresh = await sdk.user(true);
        const done2 = await sdk.submit({ action: "Apply Job", dudaSiteID: siteId, application: app, candidate: (_a = fresh == null ? void 0 : fresh.candidate) != null ? _a : merged });
        return (done2 == null ? void 0 : done2.status) === false ? { ok: false, reason: "failed", message: text(done2 == null ? void 0 : done2.message) } : { ok: true };
      }
      const email = text(c.eMail);
      let candidate = { ...c, isSubscribed: c.isSubscribed === true, candidateID: sdk.uuid(), password: sdk.uuid() };
      const methods = await sdk.firebase().validateEmail(email).catch((err) => {
        if (isCode(err, "auth/invalid-email")) throw err;
        return [];
      });
      if (!s2.useAnonymous) {
        if ((methods == null ? void 0 : methods.length) > 0) return { ok: false, reason: "account-exists" };
        const fb = await sdk.firebase().create(email, text(candidate.password));
        candidate = { ...candidate, firebaseUserID: fb.uid };
      } else {
        candidate = { ...candidate, isValidated: false };
      }
      const done = await sdk.submit({ action: "Apply Job", dudaSiteID: siteId, application: app, candidate });
      return (done == null ? void 0 : done.status) === false ? { ok: false, reason: "failed", message: text(done == null ? void 0 : done.message) } : { ok: true };
    } catch (err) {
      if (isCode(err, "auth/invalid-email")) return { ok: false, reason: "invalid-email" };
      if (isCode(err, "auth/email-already-in-use")) return { ok: false, reason: "account-exists" };
      console.error("[job-apply-2026] apply failed", err);
      return { ok: false, reason: "failed" };
    }
  }
  function clearApplyKeys(sdk) {
    for (const k of ["seekAuthorizationCode", "authProvider", "currentJobViewed", "linkedIncode", "jobID"]) sdk.store(k, null);
    sdk.session("seek-token", null);
  }

  // widgets/job-apply-2026/index.ts
  var WIDGET_NAME = "job-apply-2026";
  var SCREENING_PLUGIN = "https://sdk.shazamme.io/js/plugin/screening-question/1.0.10/plugin.min.js";
  var PHONE_PLUGIN = "https://sdk.shazamme.io/js/plugin/libphonenumber/1.10.54/plugin.min.js";
  var SEEK_RESUME = "SEEK-resume";
  var LOCAL_SAVE_DELAY_MS = 600;
  var FLASH_MS = 2400;
  function fillRow(element) {
    const targets = [element, element.parentElement, element.closest(".widget-wrapper")];
    for (const el of targets) {
      if (!el || el === document.body) continue;
      el.style.setProperty("flex", "1 1 100%", "important");
      el.style.setProperty("width", "100%", "important");
      el.style.setProperty("max-width", "100%", "important");
      el.style.setProperty("min-width", "0", "important");
    }
  }
  function ensureRoot(element) {
    fillRow(element);
    let root = element.querySelector(".shm-ja26");
    if (!root) {
      root = document.createElement("div");
      root.className = "shm-ja26";
      element.appendChild(root);
    }
    return root;
  }
  function sitePath(path, siteId, loc = window.location) {
    const prefix = `/site/${siteId}`;
    if (!siteId || !loc.pathname.startsWith(`${prefix}/`)) return path;
    const q = new URLSearchParams(loc.search);
    const keep = ["preview", "insitepreview", "dm_device"].filter((k) => q.has(k)).map((k) => `${k}=${encodeURIComponent(q.get(k))}`);
    return `${prefix}${path}${keep.length ? `?${keep.join("&")}` : ""}`;
  }
  var day = (t) => new Date(t).toLocaleDateString("en-AU", { day: "numeric", month: "long" });
  function filledCount(filled, state) {
    return filled.reduce((n, k) => n + (k === "experience" ? state.experience.length : k === "education" ? state.education.length : 1), 0);
  }
  var JobApplyForm = class {
    constructor(root, s2, sdk, w, siteId, jobId, job, inEditor, $) {
      this.root = root;
      this.s = s2;
      this.sdk = sdk;
      this.w = w;
      this.siteId = siteId;
      this.jobId = jobId;
      this.job = job;
      this.inEditor = inEditor;
      this.$ = $;
      this.state = emptyState();
      this.cv = null;
      this.cover = null;
      this.savedCv = null;
      this.useSaved = false;
      this.user = null;
      this.v2 = false;
      this.done = false;
      this.alive = true;
      this.editing = null;
      this.screening = null;
      this.parseToken = 0;
      this.submitting = false;
      this.cleanups = [];
      this.drafts = null;
    }
    destroy() {
      this.alive = false;
      clearTimeout(this.saveTimer);
      this.cleanups.forEach((c) => c());
      this.cleanups = [];
    }
    mount() {
      var _a, _b;
      this.v2 = !this.inEditor && Boolean(this.sdk) && isV2(this.sdk);
      const restored = this.v2 ? this.restore() : "";
      this.root.innerHTML = formHtml(this.s, this.state, (_b = (_a = this.job) == null ? void 0 : _a.title) != null ? _b : "", jobLine(this.job));
      this.form = this.root.querySelector("form");
      this.renderLists();
      this.renderResume();
      if (this.cv) this.status("attached", this.cv.name, `${this.cv.name} is attached.`);
      if (restored) this.banner(restored, true);
      this.bind();
      if (this.inEditor) {
        this.message("Preview: applications are only sent from the live site.", "info");
        return;
      }
      if (this.v2 && this.s.trackIncomplete) {
        this.drafts = v2Drafts(this.sdk, this.siteId, this.jobId, () => this.draftForm());
        this.cleanups.push(() => {
          var _a2;
          void ((_a2 = this.drafts) == null ? void 0 : _a2.flush());
        });
      }
      this.loadUser();
      this.loadSeek();
      this.loadScreening();
      this.loadPhone();
    }
    // ---- incomplete applications (v2 sites only) ------------------------------------------------
    restore() {
      if (!this.s.saveProgress) return "";
      const local = loadLocal(this.siteId, this.jobId);
      if (!local || !hasContent(local.state)) return "";
      this.state = local.state;
      return `We kept your answers from ${day(local.savedAt)}. Add your CV again and carry on where you left off.`;
    }
    scheduleSave() {
      var _a;
      if (!this.v2 || this.done) return;
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => this.saveNow(), LOCAL_SAVE_DELAY_MS);
      (_a = this.drafts) == null ? void 0 : _a.schedule();
    }
    /** The form as the v2 draft wants it: no password, no side effects. */
    draftForm() {
      var _a;
      const candidate = candidateFields(this.state, this.s, { subscribe: Boolean((_a = this.q("[data-rel=subscribe]")) == null ? void 0 : _a.checked), cv: null }, this.siteId);
      const resume = this.cv ? { name: this.cv.name, content: this.cv.base64 } : null;
      const cover = this.cover ? { name: this.cover.name, content: this.cover.base64 } : null;
      return { candidate, application: { jobID: this.jobId, ...referral(window.location.href, this.sdk) }, files: { resume, cover } };
    }
    saveNow() {
      if (!this.v2 || this.done || !this.s.saveProgress) return;
      saveLocal(this.siteId, this.jobId, { state: this.state });
    }
    startAgain() {
      var _a, _b;
      clearLocal(this.siteId, this.jobId);
      (_a = this.drafts) == null ? void 0 : _a.forget();
      this.state = emptyState();
      this.cv = null;
      this.cover = null;
      this.editing = null;
      this.parseToken++;
      for (const n of FIELD_NAMES) this.setField(n, "");
      this.renderLists();
      this.renderResume();
      this.status(null);
      this.banner("", false);
      if ((_b = this.user) == null ? void 0 : _b.candidate) this.fillFromCandidate(this.user.candidate);
    }
    // ---- rendering -------------------------------------------------------------------------------
    q(sel) {
      return this.form.querySelector(sel);
    }
    banner(text2, offerRestart, attention = false) {
      const el = this.q("[data-rel=banner]");
      if (!el) return;
      el.hidden = !text2;
      el.classList.toggle("is-attention", attention);
      el.innerHTML = text2 ? `<span>${esc(text2)}</span>${offerRestart ? ' <button type="button" class="shm-ja26-link" data-action="start-again">Start again</button>' : ""}` : "";
    }
    message(text2, tone = "error", actionHtml = "") {
      const el = this.q("[data-rel=message]");
      if (!el) return;
      el.hidden = !text2;
      el.className = `shm-ja26-message is-${tone}`;
      el.innerHTML = text2 ? `<p>${esc(text2)}</p>${actionHtml}` : "";
    }
    status(kind, name = "", detail = "") {
      const el = this.q("[data-rel=cv-status]");
      if (el) el.innerHTML = kind ? cvStatus(kind, name, detail) : "";
    }
    renderLists() {
      const exp = this.q("[data-rel=experience]");
      if (exp) {
        exp.innerHTML = this.state.experience.map((j, i) => {
          var _a;
          return experienceItem(j, i, ((_a = this.editing) == null ? void 0 : _a.list) === "experience" && this.editing.index === i);
        }).join("") || '<li class="shm-ja26-empty">Add your recent roles, or drop in your CV to fill them in.</li>';
      }
      const edu = this.q("[data-rel=education]");
      if (edu) {
        edu.innerHTML = this.state.education.map((e, i) => {
          var _a;
          return educationItem(e, i, ((_a = this.editing) == null ? void 0 : _a.list) === "education" && this.editing.index === i);
        }).join("") || '<li class="shm-ja26-empty">Add your qualifications.</li>';
      }
      const skills = this.q("[data-rel=skills]");
      if (skills) skills.innerHTML = skillChips(this.state.skills);
    }
    renderResume() {
      var _a, _b, _c, _d, _e;
      const slot = this.q("[data-rel=resume-slot]");
      if (slot) slot.innerHTML = resumeSlot((_b = (_a = this.cv) == null ? void 0 : _a.name) != null ? _b : "", (_d = (_c = this.savedCv) == null ? void 0 : _c.name) != null ? _d : "", this.useSaved);
      (_e = this.q("[data-rel=drop]")) == null ? void 0 : _e.classList.toggle("has-file", Boolean(this.cv));
    }
    setField(name, value, flash = false) {
      this.state = { ...this.state, fields: { ...this.state.fields, [name]: value } };
      const input = this.q(`[data-field=${name}]`);
      if (!input) return;
      input.value = value;
      if (flash) {
        input.classList.add("is-filled");
        setTimeout(() => input.classList.remove("is-filled"), FLASH_MS);
      }
    }
    fieldError(name, text2) {
      var _a;
      const input = this.q(`[data-field=${name}]`);
      const err = this.q(`#shm-ja26-${name}-error`);
      input == null ? void 0 : input.setAttribute("aria-invalid", text2 ? "true" : "false");
      (_a = input == null ? void 0 : input.closest(".shm-ja26-field")) == null ? void 0 : _a.classList.toggle("is-invalid", Boolean(text2));
      if (err) {
        err.hidden = !text2;
        err.textContent = text2;
      }
    }
    resumeError(text2) {
      const el = this.q("[data-rel=resume-error]");
      if (el) {
        el.hidden = !text2;
        el.textContent = text2;
      }
    }
    // ---- CV and cover letter -----------------------------------------------------------------------
    async takeCv(file) {
      if (!file) return;
      if (checkFile(file, this.s.allowedResumeTypes, this.s.maxUploadSize)) {
        this.status("error", file.name, `${file.name} can't be used. ${this.uploadMessage("cv")}.`);
        return;
      }
      const token = ++this.parseToken;
      let cv;
      try {
        cv = await readFile(file);
      } catch (e) {
        this.status("error", file.name, `${file.name} could not be opened. Please try another file.`);
        return;
      }
      if (token !== this.parseToken) return;
      this.cv = cv;
      this.useSaved = false;
      this.renderResume();
      this.resumeError("");
      this.scheduleSave();
      if (!this.s.readCv || this.inEditor || !canRead(cv)) {
        this.status("attached", cv.name, `${cv.name} is attached.`);
        return;
      }
      this.status("reading", cv.name);
      this.root.classList.add("is-reading");
      try {
        const fields = await parseCv(this.s.apiBase, this.siteId, cv);
        if (token === this.parseToken) this.applyParsed(fields, cv.name);
      } catch (err) {
        if (token !== this.parseToken) return;
        console.warn("[job-apply-2026] CV not read", err instanceof Error ? err.message : err);
        this.status("error", cv.name, `${cv.name} is attached, but we couldn't read it. Please fill in the form below.`);
      } finally {
        if (token === this.parseToken) this.root.classList.remove("is-reading");
      }
    }
    uploadMessage(kind) {
      return cvMessage(kind, cvRule(this.s.allowedResumeTypes, this.s.maxUploadSize));
    }
    /** Checked again on submit: the CV saved on the candidate's profile may predate the rule. SEEK's CV and a
     *  profile CV with no file extension are left to the server, as before. */
    uploadProblem() {
      var _a, _b;
      const fits = (name, size) => !checkFile({ name, size }, this.s.allowedResumeTypes, this.s.maxUploadSize);
      if (this.cv && this.cv.name !== SEEK_RESUME && !fits(this.cv.name, this.cv.size)) return `${this.cv.name} can't be used. ${this.uploadMessage("cv")}.`;
      const saved = (_b = (_a = this.savedCv) == null ? void 0 : _a.name) != null ? _b : "";
      if (!this.cv && this.useSaved && fileExtension(saved) && !fits(saved, 0)) {
        return `The resume saved on your profile (${saved}) can't be sent. ${this.uploadMessage("cv")}.`;
      }
      if (this.cover && !fits(this.cover.name, this.cover.size)) return `${this.cover.name} can't be used. ${this.uploadMessage("cover")}.`;
      return "";
    }
    applyParsed(fields, name) {
      const { state, filled } = mergeParsed(this.state, fields);
      this.state = state;
      for (const n of FIELD_NAMES) {
        if (filled.includes(n)) this.setField(n, state.fields[n], true);
      }
      this.renderLists();
      const count = filledCount(filled, state);
      this.status(count ? "filled" : "attached", name, count ? `We filled in ${count} ${count === 1 ? "detail" : "details"} from ${name}. Please check them before you apply.` : `${name} is attached. Everything it has was already filled in.`);
      this.scheduleSave();
    }
    async takeCover(file) {
      if (!file) return;
      const label = this.q("[data-rel=cover-name]");
      if (checkFile(file, this.s.allowedResumeTypes, this.s.maxUploadSize)) {
        this.cover = null;
        if (label) label.textContent = `${this.uploadMessage("cover")}.`;
        return;
      }
      this.cover = await readFile(file).catch(() => null);
      if (label) label.innerHTML = this.cover ? `${esc(this.cover.name)} <button type="button" class="shm-ja26-link" data-action="cover-remove">Remove</button>` : "";
    }
    // ---- work history and education -----------------------------------------------------------------
    listOf(el) {
      var _a;
      const rel = (_a = el.closest("[data-rel=experience], [data-rel=education]")) == null ? void 0 : _a.getAttribute("data-rel");
      return rel === "experience" || rel === "education" ? rel : null;
    }
    updateItem(list, index, key, value) {
      this.state = list === "experience" ? { ...this.state, experience: this.state.experience.map((j, i) => i === index ? { ...j, [key]: value } : j) } : { ...this.state, education: this.state.education.map((e, i) => i === index ? { ...e, [key]: value } : e) };
      this.scheduleSave();
    }
    removeItem(list, index) {
      this.state = list === "experience" ? { ...this.state, experience: this.state.experience.filter((_, i) => i !== index) } : { ...this.state, education: this.state.education.filter((_, i) => i !== index) };
    }
    /** Closes the open editor; an entry left completely blank is dropped. */
    finishEditing() {
      if (!this.editing) return;
      const { list, index } = this.editing;
      const item = list === "experience" ? this.state.experience[index] : this.state.education[index];
      const blank = !Object.entries(item != null ? item : {}).some(([k, v]) => k !== "current" && typeof v === "string" && v.trim());
      if (blank) this.removeItem(list, index);
      this.editing = null;
    }
    openEditor(list, index) {
      var _a;
      this.editing = { list, index };
      this.renderLists();
      (_a = this.q(`[data-rel=${list}] .is-editing input`)) == null ? void 0 : _a.focus();
    }
    // ---- events --------------------------------------------------------------------------------------
    on(target, type, fn) {
      target.addEventListener(type, fn);
      this.cleanups.push(() => target.removeEventListener(type, fn));
    }
    onInput(t) {
      var _a, _b;
      const name = t.getAttribute("data-field");
      if (name) {
        this.state = { ...this.state, fields: { ...this.state.fields, [name]: t.value } };
        this.fieldError(name, "");
        this.scheduleSave();
        return;
      }
      const key = t.getAttribute("data-item");
      const list = this.listOf(t);
      const index = Number((_a = t.closest("[data-index]")) == null ? void 0 : _a.getAttribute("data-index"));
      if (!key || !list || !Number.isInteger(index)) return;
      this.updateItem(list, index, key, t.type === "checkbox" ? t.checked : t.value);
      if (key === "current") {
        const end = (_b = t.closest(".shm-ja26-item")) == null ? void 0 : _b.querySelector("[data-item=endDate]");
        if (end) end.disabled = t.checked;
      }
    }
    addSkill(t) {
      const v = t.value.replace(/,/g, "").trim().slice(0, 50);
      t.value = "";
      if (!v || this.state.skills.length >= 30 || this.state.skills.some((k) => k.toLowerCase() === v.toLowerCase())) return;
      this.state = { ...this.state, skills: [...this.state.skills, v] };
      this.renderLists();
      this.scheduleSave();
    }
    bind() {
      var _a, _b;
      const form = this.form;
      const cvInput = this.q("[data-rel=cv-input]");
      const drop = this.q("[data-rel=drop]");
      this.on(form, "input", (e) => this.onInput(e.target));
      this.on(form, "change", (e) => {
        var _a2, _b2;
        const t = e.target;
        const rel = t.getAttribute("data-rel");
        if (rel === "cv-input") this.takeCv((_a2 = t.files) == null ? void 0 : _a2[0]).finally(() => {
          t.value = "";
        });
        else if (rel === "cover-input") this.takeCover((_b2 = t.files) == null ? void 0 : _b2[0]).finally(() => {
          t.value = "";
        });
        else if (rel === "use-saved") {
          this.useSaved = t.checked;
          this.resumeError("");
        }
      });
      this.on(form, "focusout", (e) => {
        const name = e.target.getAttribute("data-field");
        if (name === "email" || name === "firstName") this.saveNow();
        if (name === "phone" && !this.formatPhone() && this.state.fields.phone.trim()) {
          this.fieldError("phone", "Please check your phone number, including the country code if you are outside Australia.");
        }
      });
      this.on(form, "click", (e) => {
        const btn = e.target.closest("[data-action], [data-rel=drop]");
        if (!btn) return;
        const action = btn.getAttribute("data-action");
        if (btn.getAttribute("data-rel") === "drop" || action === "cv-replace") {
          cvInput == null ? void 0 : cvInput.click();
          return;
        }
        e.preventDefault();
        this.action(action != null ? action : "", btn);
      });
      this.on(form, "keydown", (e) => {
        const t = e.target;
        if (t.getAttribute("data-rel") === "skill-input" && (e.key === "Enter" || e.key === ",")) {
          e.preventDefault();
          this.addSkill(t);
        }
      });
      this.on(form, "submit", (e) => {
        e.preventDefault();
        void this.submit();
      });
      if (drop) {
        this.on(drop, "keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            cvInput == null ? void 0 : cvInput.click();
          }
        });
        this.on(drop, "dragover", (e) => {
          e.preventDefault();
          drop.classList.add("is-over");
        });
        this.on(drop, "dragleave", () => drop.classList.remove("is-over"));
        this.on(drop, "drop", (e) => {
          var _a2, _b2;
          e.preventDefault();
          drop.classList.remove("is-over");
          void this.takeCv((_b2 = (_a2 = e.dataTransfer) == null ? void 0 : _a2.files) == null ? void 0 : _b2[0]);
        });
      }
      if (!this.inEditor) {
        const onHide = () => {
          var _a2;
          if (document.visibilityState !== "hidden") return;
          clearTimeout(this.saveTimer);
          this.saveNow();
          void ((_a2 = this.drafts) == null ? void 0 : _a2.flush());
        };
        document.addEventListener("visibilitychange", onHide);
        this.cleanups.push(() => document.removeEventListener("visibilitychange", onHide));
      }
      (_b = (_a = this.w) == null ? void 0 : _a.sub) == null ? void 0 : _b.call(_a, "site-auth", (u) => this.handleUser(u != null ? u : null));
    }
    action(action, btn) {
      var _a, _b, _c, _d, _e, _f;
      const list = this.listOf(btn);
      const index = Number((_a = btn.closest("[data-index]")) == null ? void 0 : _a.getAttribute("data-index"));
      const hasItem = list !== null && Number.isInteger(index);
      switch (action) {
        case "sign-in":
          this.saveNow();
          (_b = this.w) == null ? void 0 : _b.pub("login-dialog-show");
          return;
        case "provider": {
          const provider = (_c = btn.getAttribute("data-provider")) != null ? _c : "";
          if (!/^(google|linkedin|facebook)Provider$/.test(provider)) return;
          this.saveNow();
          if (this.w) this.w.pub("login-dialog-show", { provider, useSoftReg: true });
          else if (provider === "linkedinProvider") (_e = (_d = this.sdk) == null ? void 0 : _d.oauth) == null ? void 0 : _e.call(_d, provider);
          return;
        }
        case "start-again":
          this.startAgain();
          return;
        case "cv-remove":
          this.cv = null;
          this.parseToken++;
          this.useSaved = Boolean(this.savedCv);
          this.renderResume();
          this.status(null);
          this.scheduleSave();
          return;
        case "cover-choose":
          (_f = this.q("[data-rel=cover-input]")) == null ? void 0 : _f.click();
          return;
        case "cover-remove": {
          this.cover = null;
          const label = this.q("[data-rel=cover-name]");
          if (label) label.innerHTML = "";
          return;
        }
        case "add-experience":
        case "add-education": {
          this.finishEditing();
          const which = action === "add-experience" ? "experience" : "education";
          this.state = which === "experience" ? { ...this.state, experience: [emptyJob(), ...this.state.experience] } : { ...this.state, education: [emptyStudy(), ...this.state.education] };
          this.openEditor(which, 0);
          return;
        }
        case "item-edit":
          if (!hasItem) return;
          this.finishEditing();
          this.openEditor(list, index);
          return;
        case "item-done":
          this.finishEditing();
          this.renderLists();
          this.scheduleSave();
          return;
        case "item-remove":
          if (!hasItem) return;
          this.editing = null;
          this.removeItem(list, index);
          this.renderLists();
          this.scheduleSave();
          return;
        case "skill-remove": {
          const i = Number(btn.getAttribute("data-index"));
          this.state = { ...this.state, skills: this.state.skills.filter((_, k) => k !== i) };
          this.renderLists();
          this.scheduleSave();
          return;
        }
      }
    }
    // ---- signed-in candidate, SEEK, screening questions, phone ------------------------------------
    loadUser() {
      var _a;
      (_a = this.sdk) == null ? void 0 : _a.user().then((u) => this.handleUser(u != null ? u : null)).catch(() => void 0);
    }
    fillFromCandidate(c) {
      const pairs = [["firstName", c.firstName], ["lastName", c.surname], ["phone", c.phone], ["city", c.city], ["country", c.country]];
      for (const [name, v] of pairs) {
        if (typeof v === "string" && v.trim() && !this.state.fields[name].trim()) this.setField(name, v.trim());
      }
      if (typeof c.eMail === "string" && c.eMail.trim()) this.setField("email", c.eMail.trim());
    }
    handleUser(u) {
      if (!this.alive) return;
      this.user = u;
      const email = this.q("[data-field=email]");
      const greeting = this.q("[data-rel=greeting]");
      const signIn = this.q("[data-rel=sign-in]");
      if (u == null ? void 0 : u.candidate) {
        const c = u.candidate;
        this.fillFromCandidate(c);
        email == null ? void 0 : email.setAttribute("readonly", "readonly");
        if (greeting) {
          greeting.hidden = false;
          greeting.textContent = `${this.s.greeting}${c.firstName ? ` ${String(c.firstName)}` : ""}!`;
        }
        if (signIn) signIn.hidden = true;
        const social2 = this.q("[data-rel=social]");
        if (social2) social2.hidden = true;
        this.savedCv = typeof c.cVFileContent === "string" && c.cVFileContent ? { name: String(c.cVFileName || "Resume"), content: c.cVFileContent } : null;
        this.useSaved = Boolean(this.savedCv) && !this.cv;
        this.renderResume();
        this.message("");
        return;
      }
      if (u == null ? void 0 : u.isNew) {
        if (u.firstName && !this.state.fields.firstName) this.setField("firstName", u.firstName);
        if (u.lastName && !this.state.fields.lastName) this.setField("lastName", u.lastName);
        if (u.email && !this.state.fields.email) this.setField("email", u.email);
      }
      email == null ? void 0 : email.removeAttribute("readonly");
      if (greeting) greeting.hidden = true;
      if (signIn) signIn.hidden = false;
      const social = this.q("[data-rel=social]");
      if (social) social.hidden = false;
      this.savedCv = null;
      this.useSaved = false;
      this.renderResume();
    }
    loadSeek() {
      const link = this.q("[data-rel=seek]");
      const sdk = this.sdk;
      if (!this.s.showSeek || !link || !(sdk == null ? void 0 : sdk.seek)) return;
      const params = new URL(window.location.href).searchParams;
      sdk.seek().then((seek) => seek.getButton()).then((b) => {
        var _a;
        const r = b == null ? void 0 : b.response;
        if (!(b == null ? void 0 : b.status) || typeof (r == null ? void 0 : r.authUri) !== "string" || !/^https:\/\//.test(r.authUri)) return;
        const label = String((_a = r.label) != null ? _a : "Apply with SEEK");
        link.href = r.authUri;
        link.title = label;
        link.innerHTML = typeof r.imageUri === "string" && /^https:\/\//.test(r.imageUri) ? `<img src="${esc(r.imageUri)}" alt="${esc(label)}" />` : esc(label);
        link.hidden = false;
        sdk.session("seek-token", params.get("seek-token") || void 0);
      }).catch(() => void 0);
      if (!params.get("seek-prefill-id")) return;
      sdk.seek().then((seek) => seek.getProfile()).then((p) => {
        if (!(p == null ? void 0 : p.status) || !p.response) return;
        const r = p.response;
        const take = (name, ...keys) => {
          const v = keys.map((k) => r[k]).find((x) => typeof x === "string" && x.trim());
          if (typeof v === "string" && !this.state.fields[name].trim()) this.setField(name, v.trim(), true);
        };
        take("firstName", "firstName");
        take("lastName", "surname", "lastName");
        take("email", "eMail", "email");
        take("phone", "phone", "mobile");
        if (typeof r.resume === "string" && r.resume && !this.cv) {
          this.cv = { name: SEEK_RESUME, base64: r.resume, size: Math.round(r.resume.length * 0.75) };
          this.renderResume();
          this.status("filled", "SEEK", "We added your SEEK profile and resume. Please check your details.");
        }
        this.scheduleSave();
      }).catch(() => void 0);
    }
    loadScreening() {
      var _a;
      const sdk = this.sdk;
      const w = this.w;
      const tid = (_a = this.job) == null ? void 0 : _a.screeningTemplateID;
      const box = this.q("[data-rel=screening]");
      if (!this.s.showScreeningQuestions || !tid || !box || !(sdk == null ? void 0 : sdk.script) || !w) return;
      sdk.script(SCREENING_PLUGIN).then(() => {
        var _a2, _b;
        return (_b = (_a2 = sdk.plugin) == null ? void 0 : _a2.screeningQuestions) == null ? void 0 : _b.call(_a2, w, {
          config: { screeningTemplateId: tid },
          collection: { questions: { name: "Screening Questions", action: "Get Screening Questions", useCache: true } },
          editing: this.inEditor,
          container: this.$ ? this.$(box) : box,
          tid
        });
      }).then((sq) => {
        if (!sq) return;
        this.screening = sq;
        const section2 = box.closest("[data-section=screening]");
        if (section2) section2.hidden = false;
      }).catch((err) => console.warn("[job-apply-2026] screening questions unavailable", err));
    }
    loadPhone() {
      var _a;
      if (!this.s.showPhone || !this.s.validatePhoneNumber || !((_a = this.sdk) == null ? void 0 : _a.script)) return;
      this.sdk.script(PHONE_PLUGIN).catch(() => void 0);
    }
    /** Formats the number when it is valid; false only when the plugin is loaded and says it can't be real. */
    formatPhone() {
      const v = this.state.fields.phone.trim();
      const lib = window.libphonenumber;
      if (!v || !this.s.validatePhoneNumber || typeof (lib == null ? void 0 : lib.parsePhoneNumber) !== "function") return true;
      try {
        const tel = lib.parsePhoneNumber(v, this.s.defaultPhoneCountry);
        if (!tel.country || !tel.isValid()) return false;
        this.setField("phone", tel.formatInternational());
        return true;
      } catch (e) {
        return false;
      }
    }
    // ---- submit ------------------------------------------------------------------------------------
    validate() {
      var _a, _b;
      const f = this.state.fields;
      const errors = [];
      if (!f.firstName.trim()) errors.push(["firstName", "Please enter your first name."]);
      if (!f.lastName.trim()) errors.push(["lastName", "Please enter your last name."]);
      if (!isEmail(f.email)) errors.push(["email", "Please enter a valid email address."]);
      if (this.s.showConfirmEmail && !((_a = this.user) == null ? void 0 : _a.candidate) && f.confirmEmail.trim().toLowerCase() !== f.email.trim().toLowerCase()) {
        errors.push(["confirmEmail", "The two email addresses don't match."]);
      }
      if (this.s.showPhone && this.s.requirePhone && !f.phone.trim()) errors.push(["phone", "Please enter your phone number."]);
      else if (this.s.showPhone && f.phone.trim() && !this.formatPhone()) errors.push(["phone", "Please check your phone number, including the country code if you are outside Australia."]);
      for (const n of FIELD_NAMES) this.fieldError(n, "");
      for (const [n, m] of errors) this.fieldError(n, m);
      const badUpload = this.uploadProblem();
      const needsResume = Boolean(badUpload) || this.s.requireResume && !this.cv && !(this.useSaved && this.savedCv);
      this.resumeError(badUpload || (needsResume ? "Please add your resume." : ""));
      const approve = this.q("[data-rel=approve]");
      const notApproved = Boolean(approve && !approve.checked);
      const screeningOk = !this.screening || this.screening.knockout() && this.screening.validate();
      if (!errors.length && !needsResume && !notApproved && screeningOk) return true;
      const onlyApproval = notApproved && !errors.length && !needsResume && screeningOk;
      const onlyScreening = !screeningOk && !errors.length && !needsResume;
      this.message(onlyApproval ? "Please confirm the declaration before you apply." : onlyScreening ? "Please answer the questions above." : "Please check the highlighted details.");
      const first = errors.length ? this.q(`[data-field=${errors[0][0]}]`) : needsResume ? this.q("[data-section=resume]") : null;
      (_b = first == null ? void 0 : first.scrollIntoView) == null ? void 0 : _b.call(first, { behavior: "smooth", block: "center" });
      if (first instanceof HTMLInputElement) first.focus({ preventScroll: true });
      return false;
    }
    busy(on) {
      this.submitting = on;
      const btn = this.q("[data-rel=submit]");
      if (!btn) return;
      btn.disabled = on;
      btn.classList.toggle("is-loading", on);
    }
    failed(reason, message) {
      switch (reason) {
        case "account-exists":
          this.message(
            `You already have an account with ${this.state.fields.email.trim()}. Please sign in to apply. Your answers are saved.`,
            "error",
            '<button type="button" class="shm-ja26-button is-small" data-action="sign-in">Sign in</button>'
          );
          return;
        case "duplicate":
          this.message(
            "You've already applied for this job.",
            "info",
            `<a class="shm-ja26-button is-small" href="${esc(sitePath(this.s.dashboardPage, this.siteId))}">View my applications</a>`
          );
          return;
        case "invalid-email":
          this.fieldError("email", "Please enter a valid email address.");
          this.message("Please check the highlighted details.");
          return;
        default:
          this.message(message || "Something went wrong and your application was not sent. Your answers are saved, so please try again.");
      }
    }
    async submit() {
      var _a, _b, _c, _d, _e, _f;
      if (this.submitting) return;
      this.finishEditing();
      this.renderLists();
      if (this.inEditor) {
        this.message("Preview: applications are only sent from the live site.", "info");
        return;
      }
      if (!this.sdk || !this.jobId) {
        this.message("No job is selected, so this application cannot be sent.");
        return;
      }
      if (!this.validate()) return;
      this.message("");
      this.busy(true);
      const sdk = this.sdk;
      const candidate = candidateFields(this.state, this.s, { subscribe: Boolean((_a = this.q("[data-rel=subscribe]")) == null ? void 0 : _a.checked), cv: this.cv }, this.siteId);
      const app = application(sdk, {
        jobId: this.jobId,
        href: window.location.href,
        state: this.state,
        s: this.s,
        cv: this.cv,
        savedCv: this.useSaved ? this.savedCv : null,
        coverFile: this.cover,
        screeningAnswers: (_b = this.screening) == null ? void 0 : _b.answers(),
        screeningTemplateID: (_d = (_c = this.job) == null ? void 0 : _c.screeningTemplateID) != null ? _d : ""
      });
      if (this.drafts) {
        await this.drafts.close();
        const draftID = this.drafts.id();
        if (draftID) app.draftID = draftID;
      }
      const result = await apply(sdk, this.user, candidate, app, this.s, this.siteId);
      if (result.ok) {
        this.done = true;
        (_e = this.drafts) == null ? void 0 : _e.forget();
        clearTimeout(this.saveTimer);
        clearLocal(this.siteId, this.jobId);
        clearApplyKeys(sdk);
        window.location.href = sitePath(this.s.thankYouPage, this.siteId);
        return;
      }
      this.busy(false);
      (_f = this.drafts) == null ? void 0 : _f.reopen();
      this.saveNow();
      this.failed(result.reason, result.message);
    }
  };
  function showNote(root, text2) {
    root.innerHTML = text2 ? `<p class="shm-ja26-unavailable">${esc(text2)}</p>` : "";
    root.hidden = !text2;
  }
  var PREVIEW_JOB = { jobID: "preview", title: "Senior Payroll Officer", location: "Sydney, NSW", workType: "Full time", screeningTemplateID: "", applicationURL: "", advertiser: "" };
  async function jobApply2026(ctx) {
    var _a, _b, _c, _d, _e, _f;
    const element = ctx == null ? void 0 : ctx.element;
    if (!element || typeof element.querySelector !== "function") return;
    (_a = element.__shmJa26Destroy) == null ? void 0 : _a.call(element);
    const data = (_b = ctx.data) != null ? _b : {};
    const inEditor = Boolean(data.inEditor);
    const s2 = readSettings(data.config);
    const root = ensureRoot(element);
    root.hidden = false;
    const siteId = String((_c = data.siteId) != null ? _c : "");
    const jq = typeof ctx.$ === "function" ? ctx.$ : null;
    let form = null;
    let alive = true;
    element.__shmJa26Destroy = () => {
      alive = false;
      form == null ? void 0 : form.destroy();
      root.innerHTML = "";
    };
    const sdk = (_d = ctx.shazamme) != null ? _d : window.shazamme;
    if (inEditor) {
      form = new JobApplyForm(root, s2, sdk != null ? sdk : null, void 0, siteId, "preview", PREVIEW_JOB, true, jq);
      form.mount();
      return;
    }
    if (!sdk) {
      console.error("[job-apply-2026] The Shazamme SDK did not load.");
      showNote(root, "The application form could not load. Please refresh the page.");
      return;
    }
    try {
      await Promise.resolve((_e = sdk.ready) == null ? void 0 : _e.call(sdk, siteId, data.page));
      const w = (_f = sdk.register) == null ? void 0 : _f.call(sdk, WIDGET_NAME, data, true);
      if (!alive) return;
      const jobId = jobIdFrom(window.location.href, s2, sdk);
      if (!jobId) {
        showNote(root, "No job is selected. Please choose a job to apply for.");
        return;
      }
      const job = await loadJob(sdk, jobId).catch(() => null);
      if (!alive) return;
      if (!job) {
        showNote(root, "This job is no longer available.");
        return;
      }
      if (/^https?:\/\//i.test(job.applicationURL)) {
        window.location.href = job.applicationURL;
        return;
      }
      sdk.store("applicationURL", window.location.href);
      sdk.store("jobID", jobId);
      form = new JobApplyForm(root, s2, sdk, w, siteId, jobId, job, false, jq);
      form.mount();
    } catch (err) {
      if (!alive) return;
      console.error("[job-apply-2026]", err);
      showNote(root, "The application form could not load. Please refresh the page.");
    }
  }
  return __toCommonJS(index_exports);
})();
(function(){
  var reg = (typeof window !== 'undefined' && window.__shazWidgetExport) || {};
  var controller = reg.default || reg;
  if (typeof window !== 'undefined') {
    window.ShazammeWidget = window.ShazammeWidget || {};
    window.ShazammeWidget["job-apply-2026"] = controller;
    window.__shazWidgetExport = void 0;
  }
})();
