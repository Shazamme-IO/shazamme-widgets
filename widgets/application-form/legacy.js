// Job Application (application-form.js) — existing-account email fix (duda-widget #25) on top of resume file-type check + typed resume — built 2026-11-20 14:48 AEDT (03:48 UTC)
let action = new Action();

// Email checks (#25): only auth/invalid-email means the address is wrong; an
// existing Shazamme login (often from another Shazamme site) is not an invalid email.
const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase();
const isInvalidEmailError = (err) => err?.code === 'auth/invalid-email';
const isEmailInUseError = (err) => err?.code === 'auth/email-already-in-use';

function promptExistingAccount(email) {
    const el = $(element);

    el.find('.submitApplicationBtn, .applyText').css('pointer-events', 'auto');
    el.find('.applyText').show();
    setSubmitting(false);
    el.find('#emailLogin').val(email);
    el.find('.shmLoginContainer').show();

    if (data.config.useSmartLogin) {
        el.find('.smart-login-register').hide();
        el.find('.smart-login-login').show();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    alert(data.config.warningEmailExists || 'You already have an account with this email address. Please log in, or use "Forgot password" to reset your password, then apply again.');
}

//THIS WILL HOLD THE UPLOADED FILES
let uploadedFiles = {};

let isRequiredResume = false;
let isRequiredCover = false;//true
let dudaAlias = data.siteId;//data.siteId;
let importData = {};
let thankYouPage = "thank-you";
let dashboardPage = "dashboard";
let registerPage = "register";
let loginFrom;
if(data.config.toggleThankyouPage)
{
    thankYouPage=data.config.txt_Thankyoupageurl;
}
//If the layout is the layout 2 we dont need the resume to be uploaded so we need to set it to false;
let shouldUploadResume = data.config.showResume === true;
let shouldUploadCover = data.config.applicationLayout !== "simpleForm" && data.config.showCoverLetter;
let showSubscription = data.config.showSubscription === 'true';

const uri = new URL(window.location.href);

let isAcceptedPassword = false;
let passwordInput = document.getElementById('passwordInput');

const maxUploadSize = (parseInt(data.config.maxUploadSize) || 10) * 1024 * 1024;

// Resume file types (support ticket 14215). A site can narrow the list with the
// `allowedResumeTypes` setting, e.g. "pdf,docx,rtf,txt"; empty = the default list.
const DEFAULT_RESUME_EXTENSIONS = ['pdf', 'doc', 'docx', 'rtf', 'txt', 'odt'];
const BLOCKED_MIME_PREFIXES = ['image/', 'video/', 'audio/'];
const TYPED_RESUME_MIN_CHARS = 50;
const TYPED_RESUME_MAX_CHARS = 20000;
const allowedResumeTypes = parseExtensionList(data.config.allowedResumeTypes, DEFAULT_RESUME_EXTENSIONS);
const allowTypedResume = data.config.allowTypedResume === true;
let isTypingResume = false;
let uploadReadTokens = { resume: 0, cover: 0 };

$(element).find('input#resume, input#cover').attr('accept', allowedResumeTypes.map( e => `.${e}` ).join(','));
setupTypedResume();
installApplyLoader();

if (data.config.showScreeningQuestions) {
    showScreeningQuestions();
}

// EVENTS
$('#passwordInput').focus(function(){
    $('#passwordMessage,.arrow-bottom').css("display","flex");
});

$('#passwordInput').blur(function(){
    if (isAcceptedPassword) {
        $('#passwordMessage, .arrow-bottom').css("display","none");
    }
});

if (data.config.useSmartLogin && !hasLoggedInUser()) {
    var loginTimeout = null;

    $(element).find(".smart-login-login, .smart-login-register").hide();

    $("#emailLogin").keyup(function() {
        if (loginTimeout) {
            clearTimeout(loginTimeout);
        }

        loginTimeout = setTimeout( () => {
            let id = $(this).val().trim();

            if (id.length === 0) {
                $(element).find(".smart-login-login, .smart-login-register").hide();
                return;
            }

            firebase.auth().fetchSignInMethodsForEmail(id)
                .then( res => {
                    $(element).find(".smart-login-login, .smart-login-register").hide();

                    if (res.length > 0) {
                        $(element).find(".smart-login-login").show();
                    } else {
                        $(element).find(".smart-login-register").show();
                        $("#emailAddress").val(id);
                    }
                }).catch( () => {
                    $(element).find(".smart-login-login").hide();
                    $(element).find(".smart-login-register").show();
                });

            loginTimeout = null;
        }, 500);
    });
}

if (passwordInput) {
    let capitalChecker = document.getElementById("capital");
    let numberChecker = document.getElementById("number");
    let lenthChecker = document.getElementById("length");
    let specialCharChecker = document.getElementById("specialChar");

    passwordInput.onkeyup = function(){
        let statusCount = 0;
        //lowercase
        if (!(passwordInput.value.length < 8)) {
            lenthChecker.classList.remove("invalid");
            lenthChecker.classList.add("valid");
            statusCount += 1;
        }else{
            lenthChecker.classList.remove("valid");
            lenthChecker.classList.add("invalid");
            statusCount -=1;
        }

        //Uppercase
        if(passwordInput.value.search(/(?=.*[A-Z])/) != -1){
            capitalChecker.classList.remove("invalid");
            capitalChecker.classList.add("valid");
            status = true;
            statusCount += 1;
        }else{
            capitalChecker.classList.remove("valid");
            capitalChecker.classList.add("invalid");
            statusCount -= 1;
        }

        //Number
        if (passwordInput.value.search(/\d/) != -1) {
            numberChecker.classList.remove("invalid");
            numberChecker.classList.add("valid");
            statusCount += 1;
        } else {
            numberChecker.classList.remove("valid");
            numberChecker.classList.add("invalid");
            statusCount -= 1;
        }

        //special chars
        if (passwordInput.value.search(/(?=.*[!@#$%^&*])/) != -1) {
            specialCharChecker.classList.remove("invalid");
            specialCharChecker.classList.add("valid");
            statusCount += 1;
        }else{
            specialCharChecker.classList.remove("valid");
            specialCharChecker.classList.add("invalid");
            statusCount -= 1;
        }
        //if 4 checkers are acceptable
        if(statusCount === 4){
            $('.passwordErrorTitle').text("Your password is acceptable!");
            $('#passwordMessage').css("background-color","#59db5d");
            $('.valid,.passwordErrorTitle').css("color","#fff");
            $('.arrow-bottom').css({
                "border-top":"15px solid #59db5d"
            });
            isAcceptedPassword = true;
            return ;
        }else{
            $('.passwordErrorTitle').text("Password must contain the following");
            $('#passwordMessage').css('background-color',"#ffa1a1");
            $('#passwordMessage,.passwordErrorTitle, .invalid').css("color","red");
            $('.arrow-bottom').css({
                "border-top":"15px solid #ffa1a1"
            });
            isAcceptedPassword = false;
            return false;
        }
    }
}

// Incomplete applications ("abandoned carts"), v2 sites only. The form is saved as
// the candidate fills it in, so a started application is kept even if it is never
// submitted. The v2 backend keeps that candidate out of the ATS (and Vinyl) until
// they submit; the real Apply Job carries the same draftID and completes the draft.
const DRAFT_SAVE_DELAY_MS = 1500;
const DRAFT_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Marks a file slot whose last save failed: matches no content, so it is resent.
const DRAFT_FILE_UNKNOWN = {};

// Off unless the widget turns it on, and never on the legacy (1.x, PHP/Vinyl) SDK.
function isDraftTrackingOn(d, sdk) {
    return !!d.config.trackIncomplete
        && !d.inEditor
        && parseInt(String((sdk && sdk._v) || '0'), 10) >= 2;
}

function createDraftSaver(opts) {
    const { sdk, siteID, jobID, collect, onError, delay = DRAFT_SAVE_DELAY_MS } = opts;
    const key = `applicationDraft:${jobID}`;
    const report = (err) => { if (onError) onError(err); };
    let draftID = sdk.store(key) || null;
    let timer = null;
    let inFlight = Promise.resolve();
    let closed = false;
    // The file content last handed to the server per slot ('resume'/'cover').
    let sentFiles = {};

    const send = () => {
        timer = null;
        if (closed) return inFlight;

        // A failed draft save must never get in the way of the application itself,
        // including a throw while reading the form.
        let body;
        let sending;
        try {
            const form = collect();
            if (!DRAFT_EMAIL.test(form.candidate.eMail || '')) return inFlight;

            if (!draftID) {
                draftID = sdk.uuid();
                sdk.store(key, draftID);
            }

            // A file travels only when it changes, and a removed one is cleared.
            const application = { ...form.application, jobID };
            sending = {};
            [['resume', 'resumeFile', 'resumeFileName', 'resumeRemoved'], ['cover', 'coverLetterFile', 'coverLetterFileName', 'coverLetterRemoved']].forEach(([k, content, name, removed]) => {
                const f = form.files[k];
                if (f && f.content) {
                    if (sentFiles[k] === f.content) return;
                    application[content] = f.content;
                    application[name] = f.name;
                    sending[k] = f.content;
                } else if (sentFiles[k]) {
                    application[removed] = true;
                    sending[k] = null;
                }
            });

            body = { action: 'Save Draft Application', dudaSiteID: siteID, draftID, application, candidate: form.candidate };
        } catch (err) {
            report(err);
            return inFlight;
        }

        // Recorded as sent when queued, so a save queued behind this one does not
        // resend the file. If this one fails, what the server holds for those slots
        // is unknown: the next save resends the file (or the removal), which is safe.
        sentFiles = { ...sentFiles, ...sending };

        inFlight = inFlight
            .then(() => sdk.submit(body))
            .then((r) => {
                if (r && r.status === false) throw new Error(r.message || r.response || 'Save Draft Application returned status false');
            })
            .catch((err) => {
                Object.keys(sending).forEach((k) => {
                    sentFiles = { ...sentFiles, [k]: DRAFT_FILE_UNKNOWN };
                });
                report(err);
            });

        return inFlight;
    };

    return {
        jobID,
        id: () => draftID,
        schedule() {
            if (closed) return;
            clearTimeout(timer);
            timer = setTimeout(send, delay);
        },
        flush() {
            if (!timer) return inFlight;
            clearTimeout(timer);
            return send();
        },
        // Before the real Apply Job: no save may start, and one in flight must land
        // first, so the submit always completes the draft rather than racing it.
        close() {
            clearTimeout(timer);
            timer = null;
            closed = true;
            return inFlight;
        },
        // The apply failed and the form is still open: keep saving.
        reopen() {
            closed = false;
        },
        forget() {
            sdk.store(key, null);
            draftID = null;
        },
    };
}

// Apply button loader. The template carries a hidden .loaderSpinner inside the
// button that nothing switched on, and the legacy .fcLoader page overlay most
// sites hide in CSS. setSubmitting() drives both from every start/stop point:
// label swaps for the spinner, button ignores clicks until the flow ends.
function installApplyLoader() {
    if (document.getElementById('shm-apply-loader-style')) {
        return;
    }

    $('<style id="shm-apply-loader-style"></style>')
        .text(
            '.submitApplicationBtn .loaderSpinner{display:none}' +
            '.submitApplicationBtn.shm-submitting .applyText{display:none!important}' +
            '.submitApplicationBtn.shm-submitting .loaderSpinner{display:inline-block;font-family:inherit}' +
            '.submitApplicationBtn.shm-submitting{pointer-events:none;opacity:.8;cursor:progress}' +
            '.submitApplicationBtn.shm-submitting .loaderSpinner i{display:inline-block;width:1em;height:1em;margin-right:.5em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;vertical-align:-.15em;animation:shmApplySpin .7s linear infinite}' +
            '.submitApplicationBtn.shm-submitting .loaderSpinner i::before{content:none}' +
            '@keyframes shmApplySpin{to{transform:rotate(360deg)}}'
        )
        .appendTo(document.head);
}

function setSubmitting(on) {
    const el = $(element);
    const button = el.find('.submitApplicationBtn');

    if (on && !button.find('.loaderSpinner').length) {
        button.append('<span class="loaderSpinner"><i></i> Submitting application...</span>');
    }

    if (on) {
        const spinner = button.find('.loaderSpinner');
        const current = spinner.text().trim().replace(/^Submiting/, 'Submitting');

        spinner.empty().append('<i></i> ').append(document.createTextNode(data.config.submittingText || current || 'Submitting application...'));
    }

    button.toggleClass('shm-submitting', on);
    el.find('.fcLoader').toggleClass('fcLoadingSeek', on);
}

function isSubmitting() {
    return $(element).find('.submitApplicationBtn').hasClass('shm-submitting');
}

function parseExtensionList(value, fallback) {
    const list = String(value || '')
        .split(/[,;\s]+/)
        .map( s => s.trim().toLowerCase().replace(/^\./, '') )
        .filter( s => /^[a-z0-9]+$/.test(s) );

    return list.length ? list : fallback;
}

function fileExtension(name) {
    const m = /\.([a-z0-9]+)$/i.exec(String(name || '').trim());

    return m ? m[1].toLowerCase() : '';
}

function isAllowedResumeFile(file, allowed) {
    const list = allowed || allowedResumeTypes;
    const ext = fileExtension(file?.name);

    if (!ext || !list.includes(ext)) {
        return false;
    }

    const mime = String(file.type || '').toLowerCase();

    return !BLOCKED_MIME_PREFIXES.some( p => mime.startsWith(p) );
}

function allowedListText() {
    return allowedResumeTypes.map( e => e.toUpperCase() ).join(', ');
}

function resumeTypeWarning(type) {
    const isCover = type == "cover";
    const base = (isCover ? data.config.coverTypeWarning : data.config.resumeTypeWarning)
        || `This file format is not supported. Please upload your ${isCover ? 'cover letter' : 'resume'} in one of these formats: ${allowedListText()}.`;
    const offer = data.config.typedResumeOffer || 'Don\'t have your resume in one of these formats? Select "Type your resume" and enter it as text instead.';

    return allowTypedResume && !isCover ? `${base}\n\n${offer}` : base;
}

const UPLOAD_KEYS = { resume: ['resumeFile', 'resumeName'], cover: ['coverLetterFile', 'coverLetterFileName'] };

// A rejected or replaced file must not leave the previous one queued for submit.
function withoutUpload(files, type) {
    const drop = UPLOAD_KEYS[type] || [];

    return Object.fromEntries(Object.entries(files).filter( ([k]) => !drop.includes(k) ));
}

function nextReadToken(type) {
    uploadReadTokens = { ...uploadReadTokens, [type]: (uploadReadTokens[type] || 0) + 1 };

    return uploadReadTokens[type];
}

// Drops the queued file and invalidates any read still in flight for it.
function clearUpload(type) {
    nextReadToken(type);
    uploadedFiles = withoutUpload(uploadedFiles, type);
}

// Shared by the resume and cover letter inputs: type check, then size check,
// then read the file. Returns true when the file was accepted.
function acceptUpload(input, type) {
    const file = input.files?.[0];

    showFieldError(input, '');

    if (!file) {
        return false;
    }

    if (!isAllowedResumeFile(file)) {
        clearUpload(type);
        $(input).val('');
        rejectUpload(input, resumeTypeWarning(type), data.config.resumeTypeTitle || 'File not supported');

        return false;
    }

    if (file.size > maxUploadSize) {
        clearUpload(type);
        $(input).val('');
        rejectUpload(input, (type == "cover" && data.config.coverSizeWarning) || data.config.resumeSizeWarning || `Error! File too large, Should not exceed ${data.config.maxUploadSize || ''}mb`, data.config.resumeSizeTitle || 'File too large');

        return false;
    }

    const radio = type == "resume"
        ? $('input[type=radio][name=uploadTypeResume][value=uploadResume]')
        : $('input[type=radio][name=uploadTypeCover][value=uploadCover]');
    // Switching resume mode re-reads the input itself; only read here when no switch happens.
    const alreadyUploading = type != "resume" || shouldUploadResume;

    if (radio.length) {
        radio.get(0).checked = true;
        radio.trigger('change');
    } else if (type == "resume") {
        // Layout without an "Upload a Resume" radio: picking a file is the way back out of typed mode.
        leaveTypedResume();
    }

    if (alreadyUploading) {
        convertBinaryString(input, type);
    }

    return true;
}

// Back in upload mode the input may still hold the file that was cleared from the queue.
function rereadResumeInput() {
    const input = $(element).find('input#resume').get(0);

    if (input?.files?.length) {
        convertBinaryString(input, "resume");
    }
}

// A red line under the field, visible even where popups are blocked (Duda's
// editor preview blocks alert()); cleared on the next pick.
function showFieldError(input, message) {
    if (!document.getElementById('shm-field-error-style')) {
        $('<style id="shm-field-error-style"></style>')
            .text('.label-hint.shm-field-error{display:block;width:100%;color:#c62828;margin:8px 0 0;white-space:pre-line}')
            .appendTo(document.head);
    }

    // The line sits after the input's container, so it is full width and below
    // the field whatever the container's flex direction.
    const field = $(input);
    const key = field.attr('id') || field.attr('name') || 'file';
    const holder = field.parent();
    let line = holder.next('.shm-field-error').filter( (_, e) => e.getAttribute('data-for') === key );

    if (!message) {
        line.remove();

        return;
    }

    if (!line.length) {
        line = $('<div class="label-hint shm-field-error" role="alert"></div>').attr('data-for', key).insertAfter(holder);
    }

    line.text(message);
}

// Site-config's alertDialog builds a detached element; the caller must append
// it. Message is escaped (it is interpolated as HTML there) with line breaks kept.
function notify(message, title) {
    const dialog = window.shazamme?.bag?.('site-config')?.alertDialog;

    if (typeof dialog === 'function') {
        const escape = text => $('<div></div>').text(text).html();
        const el = dialog({ title: escape(title), message: escape(message).replace(/\n/g, '<br>') });

        if (el && typeof el.appendTo === 'function') {
            el.appendTo($(element));

            return;
        }
    }

    alert(message);
}

function rejectUpload(input, message, title) {
    showFieldError(input, message);
    notify(message, title);
}

function leaveTypedResume() {
    if (!isTypingResume && shouldUploadResume) {
        return;
    }

    isTypingResume = false;
    shouldUploadResume = true;
    showFieldError($(element).find('input#resume').get(0), '');
    $(element).find('#radioTypedResume').prop('checked', false);
    $(element).find('.typedResumeContainer').css('display', 'none');
    $('.fileUploadContainer').css('display', 'flex');
    rereadResumeInput();
}

// "Use existing Resume" re-sends the CV already stored on the candidate; refuse
// it when that file is in a format the site does not accept.
function existingResumeBlocked(candidate) {
    if (isTypingResume || !$(element).find('#uploadExisting').is(':checked')) {
        return false;
    }

    // No stored file name means nothing to judge; leave that to the server.
    if (!candidate?.cVFileName || isAllowedResumeFile({ name: candidate?.cVFileName })) {
        return false;
    }

    buttonAction("hide");
    setSubmitting(false);
    showFieldError($(element).find('input#resume').get(0), data.config.existingResumeWarning || `The resume saved on your profile is not in a supported format (${allowedListText()}). Please upload a new one.`);
    notify(data.config.existingResumeWarning || `The resume saved on your profile is not in a supported format (${allowedListText()}). Please upload a new one.`, data.config.resumeTypeTitle || 'File not supported');

    return true;
}

// Optional "Type your resume" choice (setting `allowTypedResume`). Plain text
// only: paste and drop are blocked, control characters are stripped, length is
// capped, and the text is sent as a .txt resume file.
function setupTypedResume() {
    if (!allowTypedResume) {
        return;
    }

    const el = $(element);
    const radioRow = el.find('#radioResume, .fileUploadContainer').first().closest('.radioBtnContainer');
    const anchor = radioRow.length ? radioRow : el.find('input#resume').parent();

    if (!anchor.length) {
        return;
    }

    const row = $(
        '<div class="radioBtnContainer typedResume" style="margin-top:16px">' +
            '<div class="shmApplyRadio"><input type="radio" id="radioTypedResume" name="uploadTypeResume" value="typeResume"/> <label for="radioTypedResume"></label></div>' +
        '</div>'
    );
    const box = $(
        '<div class="typedResumeContainer" style="display:none;flex-direction:column;width:100%;box-sizing:border-box;margin:0 0 16px">' +
            '<textarea id="resumeText" rows="12" autocomplete="off" spellcheck="true" style="width:100%;box-sizing:border-box;min-height:220px;resize:vertical;font-family:inherit"></textarea>' +
            '<div class="label-hint typedResume"></div>' +
        '</div>'
    );

    row.find('label').text(data.config.typedResumeLabelText || 'Type your resume');
    box.find('.label-hint').text(data.config.typedResumeHint || `Type your work history, skills and qualifications (at least ${TYPED_RESUME_MIN_CHARS} characters). Pasting is not allowed.`);
    box.find('textarea')
        .attr('maxlength', TYPED_RESUME_MAX_CHARS)
        .attr('placeholder', data.config.typedResumePlaceholder || 'Type your resume here. Pasting is not allowed.')
        .on('paste drop dragover', e => e.preventDefault())
        .on('beforeinput', e => {
            if (/insertFromPaste|insertFromDrop|insertFromYank/.test(e.originalEvent?.inputType || '')) {
                e.preventDefault();
            }
        });

    if (!radioRow.length) {
        // No "Upload a Resume" radio to switch back with: offer a link instead.
        $('<a href="#" class="typedResumeBack" style="display:block;margin-top:8px"></a>')
            .text(data.config.typedResumeBackText || 'Upload a file instead')
            .on('click', e => {
                e.preventDefault();
                leaveTypedResume();
            })
            .appendTo(box);
    }

    anchor.after(row);

    // The upload column is half the form on desktop; the box goes below the
    // whole upload row at full width, styled like the form's own text inputs.
    const uploadRow = anchor.closest('.nativeApplyNowContainer');

    (uploadRow.length ? uploadRow : row).after(box);
    matchInputStyle(box.find('textarea'), el.find('input#firstName, input#lastName, input#emailAddress').first());
}

function matchInputStyle(textarea, input) {
    // Readable defaults first; a 16px floor stops iOS zooming into the box on focus.
    textarea.css({ border: '1px solid #cfcfcf', 'border-radius': '6px', padding: '10px 12px', 'font-size': '16px', 'line-height': '1.5', background: '#fff', color: 'inherit' });

    if (!input.length || !input.get(0).offsetParent) {
        return;
    }

    const from = window.getComputedStyle(input.get(0));
    const sides = ['top', 'right', 'bottom', 'left'];
    const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

    if (!/solid|double|dashed/.test(from.getPropertyValue('border-top-style'))) {
        return;
    }

    const copied = Object.fromEntries([
        ...sides.flatMap( side => ['width', 'style', 'color'].map( part => [`border-${side}-${part}`, from.getPropertyValue(`border-${side}-${part}`)] ) ),
        ...sides.map( side => [`padding-${side}`, from.getPropertyValue(`padding-${side}`)] ),
        ...corners.map( corner => [`border-${corner}-radius`, `${Math.min(parseFloat(from.getPropertyValue(`border-${corner}-radius`)) || 0, 8)}px`] ),
        ['font-family', from.getPropertyValue('font-family')],
        ['font-weight', from.getPropertyValue('font-weight')],
        ['font-size', `${Math.max(parseFloat(from.getPropertyValue('font-size')) || 16, 16)}px`],
        ['color', from.getPropertyValue('color')],
        ['background-color', from.getPropertyValue('background-color')],
    ]);

    textarea.css(copied);
}

function sanitizeTypedResume(value) {
    return String(value || '')
        .replace(/\r\n?/g, '\n')
        .replace(/[^\P{Cc}\n\t]|[‪-‮⁦-⁩]/gu, '')
        .trim()
        .slice(0, TYPED_RESUME_MAX_CHARS);
}

function typedResumeFileName(firstName, lastName) {
    const stem = `${firstName || ''} ${lastName || ''}`
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '');

    return stem ? `${stem}-resume.txt` : 'typed-resume.txt';
}

// Same shape as FileReader.readAsBinaryString, so btoa() can encode it.
function toBinaryString(text) {
    return Array.from(new TextEncoder().encode(text), b => String.fromCharCode(b)).join('');
}

function typedResumeFile() {
    const el = $(element);
    const footer = `\n\n--\nTyped by the candidate on the website, ${new Date().toLocaleDateString('en-CA')}`;
    const text = Array.from(sanitizeTypedResume(el.find('#resumeText').val())).slice(0, TYPED_RESUME_MAX_CHARS - footer.length).join('');

    if (text.length < TYPED_RESUME_MIN_CHARS) {
        return null;
    }

    return {
        name: typedResumeFileName(el.find('#firstName').val(), el.find('#lastName').val()),
        content: toBinaryString(`${text}${footer}`),
    };
}

function convertBinaryString(fileUpload,type){
    var file = fileUpload.files[0];
    let fileName = file.name.replace(/[^a-z0-9-_.]/gi, '-').replace(/-{2,}/gi, '-');
    var reader = new FileReader();
    let fileType = type == "resume" ? "resumeFile":"coverLetterFile";
    let name = type == "resume" ? "resumeName":"coverLetterFileName";
    const token = nextReadToken(type);
    reader.addEventListener("load", function () {
        // A later rejection or mode switch cleared this slot; drop the stale read.
        if (token !== uploadReadTokens[type]) {
            return;
        }

        uploadedFiles[fileType] = reader.result;
        uploadedFiles[name] = fileName;
    }, false);
    if (file) {
        reader.readAsBinaryString(file);
    }
}

// Bound before the file inputs so a restored file on page load reaches the mode switch.
$('input[type=radio][name=uploadTypeResume]').change(function(){
    const wasUploading = shouldUploadResume;

    isTypingResume = this.value == 'typeResume';
    shouldUploadResume = this.value == 'uploadResume';

    showFieldError($(element).find('input#resume').get(0), '');

    if (!shouldUploadResume) {
        // Leaving upload mode: the chosen file must not ride along with a typed or existing resume.
        clearUpload('resume');
    } else if (!wasUploading) {
        rereadResumeInput();
    }

    $('.fileUploadContainer').css('display', shouldUploadResume ? 'flex' : 'none');
    $(element).find('.typedResumeContainer').css('display', isTypingResume ? 'flex' : 'none');
});

$(element).find("input#resume").on('change', function(){
    acceptUpload(this, "resume");
}).each(function() {
    acceptUpload(this, "resume");
});

$(element).find("input#cover").on('change', function(){
    acceptUpload(this, "cover");
}).each(function() {
    acceptUpload(this, "cover");
});

$('input[type=radio][name=uploadTypeCover]').change(function(){
    showFieldError($(element).find('input#cover').get(0), '');

    if (this.value == 'uploadCover'){
        $('.coverUploadContainer').css('display','flex');
        shouldUploadCover = true;
    }else{
        $('.coverUploadContainer').css('display','none');
        shouldUploadCover = false;
    }
});

$('#loginBtn').click(function(){
    let email = $('#emailLogin').val();
    let password = $('#passwordLogin').val();
    loginFrom = "loginForm";
    action.nativeLogin(email,password);
});

$('.container-item').click(function(){
    $('.registerTxt').hide();

    switch ($(this).attr('data-provider')) {
        case 'facebook': {
            action.loginOrRegisterUsingProvider(facebookProvider);
            break;
        }

        case 'google': {
            action.loginOrRegisterUsingProvider(googleProvider);
            break;
        }

        case 'linkedin': {
            shazamme.oauth('linkedinProvider');
            break;
        }

        case 'seek': {
            shazamme.oauth('seekProvider');
            break;
        }
    }
});

// END EVENTS

function checkFileUploaded(element,shouldUpload,file){
    //If the layout is the simple layout we dont need the resume file
    if(shouldUpload){

        let notif = file == "resume"? data.config.warningResume || 'Please upload your resume' : data.config.warningCoverLetter || 'Please upload your cover letter, or tick the "I don\'t have cover letter"';
        //GET THE FILE
        let fileToBeUploaded = element.files[0];
        if(fileToBeUploaded == undefined){
            buttonAction("stop");
            setSubmitting(false);
            alert(notif);
            throw new Error(notif)
            return null;
        }
        //RETURN THE FILE WHICH IS UPLOADED
        return element.files[0];
    }
    return null;
}

function addUploadedToGlobal(file,key){
    if(!file) return;
    //GLOBAL var to be added EITHER RESUME || COVER LETTER;
    uploadedFiles[key] = file;
}


function Action(){
    this.clearKeys = ()=>{
        //We create an array so we can loop through each key and delete it in local Storage
        let keysToDelete = [
            "seekAuthorizationCode",
            "authProvider",
            "currentJobViewed",
            "linkedIncode",
            "jobID",
        ];

        for(const key of keysToDelete) {
            shazamme.store(key, null);
        }
    };

    this.nativeLogin = (uid, secret) => {
        shazamme.firebase().auth(uid, secret).then( () => {
            if (data.inEditor) {
                return;
            }

            if (loginFrom == "loginForm"){
                window.location.reload();
                return;
            }

            if (loginFrom == "registrationForm"){
                let link = window.location.href.includes(dudaAlias) ? `/site/${dudaAlias}/${thankYouPage}?preview=true&insitepreview=true&dm_device=desktop`:`/${thankYouPage}`;
                window.location.href = link;
                return;
            }

            let previousApplicationPage = shazamme.store('previousApplicationPage');

            if (previousApplicationPage){
               window.location.href = previousApplicationPage;
               return;
            }

            window.location.href = window.location.href.includes(dudaAlias) ? `/site/${dudaAlias}/${thankYouPage}?preview=true&insitepreview=true&dm_device=desktop`:`/${thankYouPage}`;
        }).catch( error => {
            alert(error.msg);
        });
    };

    this.loginOrRegisterUsingProvider = (p) => {
        shazamme.firebase().oauth(p).then( u => {
            if (u.isNew) {
                shazamme.submit({
                    action: 'Register Candidate',
                    salutation: ' ',
                    firstName: u.firstName,
                    surname: u.lastName,
                    eMail: u.email,
                    password: shazamme.uuid(),
                    candidateID:  shazamme.uuid(),
                    firebaseUserID:  u.firebaseUserID,
                    isActive: true,
                    isValidated: true,
                    isSubscribed: showSubscription && $(element).find('[data-rel=checkbox-subscribe]:checked').length > 0,
                    dudaSiteID: data.siteId,
                }).then( r => {
                    r.status && !data.inEditor && shazamme.auth(u.email, u.firebaseUserID, true).then( () => {
                        window.location.reload() ;
                    });
                });
            } else {
                window.location.reload() ;
            }
        }).catch( (err) => {
            alert(err.msg);
        });
    }
}

function showOrHideForms(s) {
    const el = $(element);

    if(s){
        el.find('#salutation').val(s.salutation || '');
        el.find('#firstName').val(s.firstName || '');
        el.find('#lastName').val(s.surname || '');
        el.find('#emailAddress').val(s.eMail || '').attr('readonly', 'readonly');
        el.find('#phoneNumber').val(s.phone || '');
        el.find('#mobileNumber').val(s.mobile || '');

        if (s.isNew) {
            el.find('.shmLoginContainer,.applyMainSocial,.subscriptionContainer').show();
            el.find('.greeting-message').hide();
        } else {
            el.find('.shmLoginContainer,.applyMainSocial,.subscriptionContainer').hide();

            el.find('.greeting-message')
                .show()
                .text(`${data.config.greeting || 'Welcome back'} ${s.firstName || ''} ${s.surname || ''}!`);
        }
    } else {
        el.find('.shmregistrationContainer,.shmLoginContainer,.applyMainSocial,.subscriptionContainer').show();
        el.find('.greeting-message')
            .hide()
            .text('');

        el.find('#salutation').val('');
        el.find('#firstName').val('');
        el.find('#lastName').val('');
        el.find('#emailAddress').val('').removeAttr('readonly');
        el.find('#phoneNumber').val('');
        el.find('#mobileNumber').val('');
    }

    if (data.inEditor) {
        el.find('.greeting-message')
            .show()
            .text(`${data.config.greeting || 'Welcome back'}!`);
    }

    if(!s?.cVFileContent){
        $(element).find('.uploadExisting').css('display',"none");
    }

    if (data.config.showScreeningQuestions) {
        showScreeningQuestions();
    }
}

function hasLoggedInUser(){
    return window.localStorage.vinylResponse;
}

function getJobID(){
    let getURL = new URL(window.location.href);

    return getURL.searchParams.get("jobID") || (data.config.useSingleJob && data.config.jobID) || shazamme.store('jobID');
}

function isObjectComplete(object) {
     if (typeof (object) !== 'object') console.warn('not object by objectChecker');

     for (const property in object) {
         if (object[property] === '') {
             return false;
         }
     }
     return true;
 }

function buttonAction(action){
    if(action == "apply"){
        $('.submitApplicationBtn, .applyText').css('pointer-events',"none");
        //$('.applyText').hide();
        return;
    }
    $('.submitApplicationBtn, .applyText').css('pointer-events',"auto");
    $('.applyText').show();
}

function showScreeningQuestions() {
        if (!getJobID()) return;

        shazamme.site()
            .then( s => shazamme.fetch({
                path: `/job-results/${s.siteID}/${getJobID()}`,
                isExternal: true,
                useCache: true,
            }) )
            .then( j => {
                if (j?.data?.screeningTemplateID) {
                    shazamme.submit({
                        action: "Get Screening Questions",
                        templateID: j?.data?.screeningTemplateID,
                    }).then( res => {
                        const questions = screeningQuestionList(res);

                        if (!questions.length) {
                            return;
                        }

                        let el = questions.map( q => questionElement(q) );

                        $(element).find('[data-rel=screening-fields]')
                            .attr('data-template-id', j.data.screeningTemplateID)
                            .empty()
                            .append(el);
                    });
                }
            });
}

// V2 answers with the website collection shape (a bare array of {page_item_url, data});
// the legacy API answers {status, response}.
function screeningQuestionList(res) {
    if (Array.isArray(res)) {
        return res.map( r => r?.data ?? r ).filter( q => q?.screeningQuestionID );
    }

    return res?.status && Array.isArray(res.response) ? res.response.filter( q => q?.screeningQuestionID ) : [];
}

const escapeQuestionText = text => $('<div></div>').text(text ?? '').html();

// Blank, or not a number: the validator and the answer payload both use this.
// Questions are required unless the form marks them isMandatory: false.
const screeningNumber = val => (val === '' || isNaN(Number(val)) ? null : Number(val));

// A page without the Firebase script throws synchronously; turn that into a rejection so the caller skips the check.
function checkEmailSignInMethods(email) {
    return Promise.resolve().then( () => shazamme.firebase().validateEmail(email) );
}

function questionElement(q) {
    switch (q.questionType) {
        case 'Text':
            return `
                 <div class="input-field-container">
                    <label>
                        ${escapeQuestionText(q.question)}
                        <input type="text" autocomplete="nope" data-qtype="text" data-qid="${q.screeningQuestionID}"${q.isMandatory === false ? '' : ' data-required'} />
                    </label>
                </div>
            `;

        case 'Number':
            return `
                 <div class="input-field-container">
                    <label>
                        ${escapeQuestionText(q.question)}
                        <input type="number" autocomplete="nope" data-qtype="number" data-qid="${q.screeningQuestionID}"${q.isMandatory === false ? '' : ' data-required'} />
                    </label>
                </div>
            `;

        case 'Date':
            return `
                 <div class="input-field-container">
                    <label>
                        ${escapeQuestionText(q.question)}
                        <input type="date" autocomplete="nope" data-qtype="date" data-qid="${q.screeningQuestionID}"${q.isMandatory === false ? '' : ' data-required'} />
                    </label>
                </div>
            `;

        case 'Boolean':
            return `
                 <div class="input-field-container">
                    <label>
                        ${escapeQuestionText(q.question)}
                        <input type="checkbox" autocomplete="nope" data-qtype="bool" data-qid="${q.screeningQuestionID}"${q.isMandatory === false ? '' : ' data-required'} />
                    </label>
                </div>
            `;

        case 'List': {
            let opts = (q.options || []).map( o => `<option value="${o.screeningQuestionOptionsID}">${escapeQuestionText(o.option)}</option>`);

            return `
                 <div class="input-field-container">
                    <p>${escapeQuestionText(q.question)}</p>
                    <select data-qtype="list" data-qid="${q.screeningQuestionID}"${q.isMandatory === false ? '' : ' data-required'}><option value=""></option>${opts.join('')}</select>
                 </div>
            `;
        }

        case 'Radio': {
            let opts = (q.options || []).map( o => `<label><input type="radio" data-qtype="radio" name="${q.screeningQuestionID}" data-qid="${q.screeningQuestionID}"${q.isMandatory === false ? '' : ' data-required'} value="${o.screeningQuestionOptionsID}" />${escapeQuestionText(o.option)}</label>`);

            return `
                 <div class="input-field-container">
                    <p> ${escapeQuestionText(q.question)}</p>
                    ${opts.join('')}
                 </div>
            `;
        }

        default: return '';

    }
}

function validateScreeningQuestions() {
    let isOk = true;

    $(element).find('[data-rel=screening-fields] input, [data-rel=screening-fields] select').each( (i, el) => {
        let field = $(el);

        if (!field.is('[data-required]')) {
            return;
        }

        switch (field.attr('data-qtype')) {
            case 'text':
            case 'list': {
                let val = field.val();

                isOk = isOk && !!val && val.trim().length > 0;
                break;
            }

            case 'number': {
                isOk = isOk && screeningNumber(field.val()) !== null;
                break;
            }

            case 'radio': {
                isOk = isOk && $(element).find(`[data-rel=screening-fields] input[data-qtype=radio][data-qid="${field.attr('data-qid')}"]:checked`).length > 0;
                break;
            }

            case 'date': {
                let val = Date.parse(field.val());

                isOk = isOk && !isNaN(val);
                break;
            }
        }
    });

    return isOk;
}

// The shape Apply Job reads: { screeningTemplateID, values: [{ screeningQuestionID, answer… }] }.
function screeningAnswers() {
    const container = $(element).find('[data-rel=screening-fields]');
    const values = [];

    container.find('[data-qid]').each( (i, el) => {
        const field = $(el);
        const screeningQuestionID = field.attr('data-qid');
        const val = (field.val() || '').trim();

        switch (field.attr('data-qtype')) {
            case 'text':
                val && values.push({ screeningQuestionID, answerText: val });
                break;

            case 'number':
                screeningNumber(val) !== null && values.push({ screeningQuestionID, answerNum: screeningNumber(val) });
                break;

            case 'date':
                val && values.push({ screeningQuestionID, answerDate: val });
                break;

            case 'bool':
                values.push({ screeningQuestionID, answerBoolean: field.is(':checked') ? 1 : 0 });
                break;

            case 'list':
                val && values.push({ screeningQuestionID, answerUUID: val });
                break;

            case 'radio':
                field.is(':checked') && values.push({ screeningQuestionID, answerUUID: val });
                break;
        }
    });

    return values.length ? { screeningTemplateID: container.attr('data-template-id'), values } : undefined;
}

function checkForDuplicate(candidateID) {
    return shazamme.site().then( s =>
        s.isLive
            && shazamme.submit({
                action: "Get Job Applications",
                candidateID,
            }).then( r => r?.status && r?.response?.items?.find( x => x.jobID === getJobID() ) )
            || Promise.resolve(false)
    );

}


// Opened without ?jobID= (and no job remembered from an earlier visit) there is
// nothing to apply for, so no job lookup is made and the form gives way to the
// "no longer available" message.
function showNoJob() {
    $('.shmApplicationMainContainer').hide();
    $('.section-no-job-message').show();
}

// Native radios and file buttons keep the browser's look. These rules style them
// with zero specificity (the whole selector sits in :where) at the top of <head>,
// so any site or Design Editor rule beats them.
// Set styleNativeInputs to false to leave them as the browser draws them.
function installNativeInputStyles() {
    if (data.config.styleNativeInputs === false || document.getElementById('shz-apply-native-inputs')) return;

    const css = `
        :where(.shmApplicationMainContainer input[type=radio], .shmApplicationMainContainer input[type=checkbox]) { accent-color: currentColor; }
        :where(.shmApplicationMainContainer input[type=file])::file-selector-button {
            font: inherit; color: inherit; background: transparent; cursor: pointer;
            border: 1px solid currentColor; border-radius: 6px; padding: .5em 1em; margin-right: 12px;
        }`;

    $('<style id="shz-apply-native-inputs">').text(css).prependTo('head');
}

const main = (w) => {
    const register = () => {
        //COLLECT INFO FROM FORM
        let candidateInfo = collectRegisterFormValues()

        //CHECK IF ALL FIELDS HAS VALUE
        let isCompleteFields = isObjectComplete(candidateInfo);
        //IS PASSWORD 8
        let acceptablePassword = isAcceptedPassword;

        if(!isCompleteFields){
            buttonAction("hide");
            alert(data.config.warningFields || 'Please complete all required fields');
            setSubmitting(false);

          return Promise.reject();
        }

        if (shouldUploadResume && !candidateInfo.cVFileContent) {
            alert(data.config.warningResume || 'Please upload your resume');

            return Promise.reject();
        }

        if(!acceptablePassword){
            //TODO add alert and remove loading seek
            buttonAction("hide");
            setSubmitting(false);
            alert(data.config.warningPassword || 'Please follow the password pattern!');

            return Promise.reject();
        }

        candidateInfo = { ...candidateInfo, eMail: normalizeEmail(candidateInfo.eMail) };
        $(element).find('#emailAddress').val(candidateInfo.eMail);

        return checkEmailSignInMethods(candidateInfo.eMail)
            .catch( err => {
                if (isInvalidEmailError(err)) {
                    return Promise.reject(err);
                }

                // Not a verdict on the address (rate limit, network): the create step decides.
                w.warn('Email check skipped', err?.code);

                return Promise.resolve([]);
            })
            .then( signInMethods => {
                //If complete na yung details ng candidate add candidate ID
                candidateInfo = { ...candidateInfo, candidateID: shazamme.uuid() };

                if (data.config.showPassword || !data.config.useAnonymous) {
                    if (signInMethods?.length > 0) {
                        promptExistingAccount(candidateInfo.eMail);

                        return Promise.reject({ code: 'auth/email-already-in-use', handled: true });
                    }

                    //REGISTER
                    return shazamme.firebase()
                        .create(candidateInfo.eMail, candidateInfo.password)
                        .then( u => Promise.resolve({
                                ...candidateInfo,
                                firebaseUserID: u.uid,
                          }))
                        .catch( err => {
                            if (isEmailInUseError(err)) {
                                promptExistingAccount(candidateInfo.eMail);

                                return Promise.reject({ ...err, handled: true });
                            }

                            return Promise.reject(err);
                        });
                } else {
                    //APPLY ANONYMOUSLY
                    return Promise.resolve({
                        ...candidateInfo,
                        isValidated: false,
                    });
                }
            })
            .catch( err => {
                buttonAction("hide");
                setSubmitting(false);

                if (!err?.handled) {
                    w.warn('Register failed', err?.code);

                    alert(isInvalidEmailError(err)
                        ? (data.config.warningEmail || 'Please supply a valid email.')
                        : (data.config.warningRegister || err?.msg || err?.message || 'We could not create your account. Please try again.'));
                }

                return Promise.reject();
            });

    }

    const collectRegisterFormValues = () => {
        let password = $('#passwordInput').val() || "";

        const el = $(element);

        if (!data.config.showPassword) {
            password = shazamme.uuid();
            isAcceptedPassword = true;
        }

        let r = {
            salutation: $(element).find('#salutation').val() || ' ',
            firstName: el.find('#firstName').val()?.trim()?.replace(/["«»‘’‚‛“”„‟‹›❛❜❝❞❮❯〝〞〟＂❟❠⹂🙶🙷🙸＇]/g, '') || '',
            surname: el.find('#lastName').val()?.trim()?.replace(/["«»‘’‚‛“”„‟‹›❛❜❝❞❮❯〝〞〟＂❟❠⹂🙶🙷🙸＇]/g, '') || '',
            eMail: el.find('#emailAddress').val()?.trim() || '',
            phone: (data.config.showPhoneNumber && el.find('#phoneNumber').val()?.trim()) || (!data.config.requirePhone ? undefined : ''),
            mobile: (data.config.showMobileNumber && el.find('#mobileNumber').val()?.trim()) || (!data.config.requireMobile ? undefined : ''),
            password: password,
            isActive:true,
            isValidated: true,
            isSubscribed: showSubscription && el.find('[data-rel=checkbox-subscribe]:checked').length > 0,
            dudaSiteID: data.siteId,
            cVFileContent: uploadedFiles.resumeFile && btoa(uploadedFiles.resumeFile),
            cVFileName:uploadedFiles.resumeName,
        }

        if (w && data.config.enableTracing && (!uploadedFiles.resumeFile || !uploadedFiles.coverLetterFile)) {
            w.warn('file(s) missing', r);
            w.warn('file(s) missing (contains uploads)', uploadedFiles);
        }

        if (data.config.validatePhoneNumber) {
            r.defaultPhoneCountry = data.config.defaultPhoneCountry || 'AU';
            r.validatePhone = true;
        }

        return r;
    }

    const referralFields = () => ({
        referralSource: uri.searchParams.get("utm_source") || shazamme.session('referralSource'),
        referralMedium: uri.searchParams.get("utm_medium") || shazamme.session('referralMedium'),
        referralTerm: uri.searchParams.get("utm_term") || shazamme.session('referralTerm'),
        referralCampaign: uri.searchParams.get("utm_campaign") || shazamme.session('referralCampaign'),
        referralContent: uri.searchParams.get("utm_content") || shazamme.session('referralContent'),
    });

    // Read straight from the inputs: never the password, and none of the
    // validation side effects or tracing collectRegisterFormValues carries.
    const collectDraftForm = () => {
        const el = $(element);
        const val = (sel) => (el.find(sel).val() || '').trim() || undefined;

        return {
            candidate: {
                salutation: val('#salutation'),
                firstName: val('#firstName'),
                surname: val('#lastName'),
                eMail: val('#emailAddress'),
                phone: data.config.showPhoneNumber ? val('#phoneNumber') : undefined,
                mobile: data.config.showMobileNumber ? val('#mobileNumber') : undefined,
            },
            application: {
                ...referralFields(),
                screeningAnswers: (data.config.showScreeningQuestions && screeningAnswers()) || undefined,
            },
            files: {
                resume: !isTypingResume && uploadedFiles.resumeFile ? { name: uploadedFiles.resumeName, content: btoa(uploadedFiles.resumeFile) } : null,
                cover: uploadedFiles.coverLetterFile ? { name: uploadedFiles.coverLetterFileName, content: btoa(uploadedFiles.coverLetterFile) } : null,
            },
        };
    };

    // Made once the job is known (it can resolve after load), and again if it changes.
    let draftSaver = null;
    const drafts = () => {
        const jobID = isDraftTrackingOn(data, window.shazamme) && getJobID();
        if (!jobID) {
            return null;
        }
        if (!draftSaver || draftSaver.jobID !== jobID) {
            draftSaver = createDraftSaver({
                sdk: shazamme,
                siteID: data.siteId,
                jobID,
                collect: collectDraftForm,
                onError: (err) => w && w.warn('draft save failed', err),
            });
        }
        return draftSaver;
    };

    if (isDraftTrackingOn(data, window.shazamme)) {
        // 'input' as well as 'change', so a tab closed mid-field still has a save pending to flush.
        $(element).off('.shmDraft').on('input.shmDraft change.shmDraft', 'input, select, textarea', () => {
            const d = drafts();
            if (d) {
                d.schedule();
            }
        });
        $(document).off('visibilitychange.shmDraft').on('visibilitychange.shmDraft', () => {
            if (document.visibilityState === 'hidden' && draftSaver) {
                draftSaver.flush();
            }
        });
    }

    $(element).find('.submitApplicationBtn').click(function() {
        if (isSubmitting()) {
            return;
        }

        if(!getJobID()){
            alert(data.config.warningNoJob || 'No job selected!');
            return;
        }

        if (isTypingResume) {
            const typed = typedResumeFile();

            if (!typed) {
                alert(data.config.typedResumeWarning || `Please type your resume (at least ${TYPED_RESUME_MIN_CHARS} characters), or upload a file instead.`);
                return;
            }

            uploadedFiles = { ...uploadedFiles, resumeFile: typed.content, resumeName: typed.name };
        }

        //EITHER OF THE TWO SHOULD BE UPLOADED IF NOT RETURN NULL SO WE CANT PUSH IT TO GLOBAL FILE OBJECT
        let hasResumeFileElement = document.querySelector('input#resume[type=file]');//123
        let hasCoverFileElement = document.querySelector('input#cover[type=file]');//123

        //CHECK FIRST IF GLOBAL FILE HAS SOMETHING IN IT.
        let hasItemsTobeUploaded = isTypingResume
            || shouldUploadResume
            || shouldUploadCover
            || Object.keys(uploadedFiles).length
            || $(element).find('#uploadExisting').is(':checked');

        //$(element).find(".shmApplicationMainContainer").addClass("loading-seek-profile");
        //loading
        setSubmitting(true);
        shazamme.store('previousApplicationPage', null);

        if (data.config.showScreeningQuestions && !validateScreeningQuestions()) {
            buttonAction("hide");
            alert(data.config.warningQuestions || 'Please complete all of the screening questions');
            setSubmitting(false);

            return;
        }

        if (data.config.requireApproval === true && !$(element).find('[data-rel=field-approve]').is(':checked')) {
            buttonAction("hide");
            alert(data.config.approvalWarning || 'Please confirm approval of the terms');
            setSubmitting(false);

            return;
        }

        const invalidName = (n, p) => (p?.length > 0 && p) || (n?.length > 0 && n) || '';

        let invalid = $(element)
            .find('input.invalid')
            .map( (_, e) => `- ${invalidName($(e).attr('data-name'), $(e).attr('placeholder'))}` )
            .toArray();

        if (invalid.length > 0) {
            buttonAction("hide");
            alert(`${data.config.warningValidation || 'Please correct the following:'}\n${invalid.join('\n')}`);
            setSubmitting(false);

            return;
        }

        let updateCandidate = (u) => {
            let c = collectRegisterFormValues();

            //CHECK IF ALL FIELDS HAS VALUE
            if (!isObjectComplete(c)) {
                buttonAction("hide");
                alert(data.config.warningFields || 'Please complete all required fields');
                setSubmitting(false);

              return Promise.reject();
            }

            if (isTypingResume) {
                // The typed text goes to this application only; the profile keeps its saved CV.
                c.cVFileContent = u.candidate.cVFileContent;
                c.cVFileName = u.candidate.cVFileName;
            } else if (shouldUploadResume && !c.cVFileContent) {
                buttonAction("hide");
                alert(data.config.warningResume || 'Please upload your resume');
                setSubmitting(false);

                return Promise.reject();
            } else {
                c.cVFileContent = c.cVFileContent ?? u.candidate.cVFileContent;
                c.cVFileName = c.cVFileName ?? u.candidate.cVFileName;
            }

            c.phone = c.phone || u.candidate.phone || null;
            c.mobile = c.mobile || u.candidate.mobile || null;

            delete c.dudaSiteID;
            delete c.defaultPhoneCountry;
            delete c.validatePhone;

            return shazamme.submit({
                action: 'Edit Candidate Info',
                ...u.candidate,
                ...c,
            })
            .then( r => r.status && shazamme.user(true) || Promise.reject() );
        }

        let apply = (u) => {
            let a = {
                jobID: getJobID(),
                screeningAnswers: (data.config.showScreeningQuestions && screeningAnswers()) || undefined,
                ...referralFields(),
            };

            if (hasItemsTobeUploaded) {
                if (isTypingResume && uploadedFiles.resumeFile) {
                    a.resumeFile = btoa(uploadedFiles.resumeFile);
                    a.resumeFileName = uploadedFiles.resumeName;
                } else if($('#uploadExisting').is(':checked') && u?.candidate?.cVFileContent) {
                    a.resumeFile = u?.candidate?.cVFileContent;
                    a.resumeFileName =u?.candidate?.cVFileName;
                } else {
                    try {
                        let resume = checkFileUploaded(hasResumeFileElement,shouldUploadResume,"resume");

                        a.resumeFile = resume && btoa(uploadedFiles.resumeFile);
                        a.resumeFileName = resume && uploadedFiles.resumeName;
                    } catch {
                        setSubmitting(false);
                        return;
                    }
                }

                try {
                    let cover = checkFileUploaded(hasCoverFileElement,shouldUploadCover,"coverLetter");

                    a.coverLetterFile = cover && btoa(uploadedFiles.coverLetterFile);
                    a.coverLetterFileName = cover && uploadedFiles.coverLetterFileName;
                } catch {
                    setSubmitting(false);
                    return;
                }

                if (hasResumeFileElement && shouldUploadResume && !a.resumeFile) {
                    setSubmitting(false);
                    buttonAction("hide");
                    alert(data.config.warningResume || 'Please upload your resume');
                    return;
                }

                if (hasCoverFileElement && shouldUploadCover && !a.coverLetterFile) {
                    setSubmitting(false);
                    buttonAction("hide");
                    alert(data.config.warningCoverLetter || 'Please upload your cover letter, or tick the "I don\'t have cover letter"');
                    return;
                }
            }

            if (data.config.showGender) {
                a.customField1 = $('#gender').val();
            }

            if (data.config.showAboriginal) {
                a.customField2 = $('#aboriginal').is(':checked');
            }

            if (data.config.enableTracing) {
                a.session = shazamme.uuid(),

                w.log('apply', {
                    candidate: u,
                    application: a,
                });
            }

            const draft = drafts();

            return (draft ? draft.close() : Promise.resolve()).then( () => {
                if (draft && draft.id()) {
                    a.draftID = draft.id();
                }

                return shazamme.submit({
                    action: 'Apply Job',
                    dudaSiteID: data.siteId,
                    application: a,
                    candidate: u,
                });
            }).then( r => {
                if (r && r.status === false) {
                    return Promise.reject(new Error(r.message || 'Apply Job returned status false'));
                }

                buttonAction("stop");

                action.clearKeys();

                if (draft) {
                    draft.forget();
                }

                let path = `/${thankYouPage}`;

                if (data.config.includeLastSearch) {
                    shazamme.site()
                        .then( s => shazamme.fetch({
                            path: `/job-results/${s.siteID}/${getJobID()}`,
                            isExternal: true,
                            useCache: true,
                        }))
                        .then( j => {
                            let query = [];

                            let push = (n) => {
                                let v = j?.data[n];

                                if (v?.length > 0) {
                                    query.push(`${n}=${encodeURIComponent(v)}`);
                                }
                            }

                            (data.config.redirectJobField || []).forEach( i => {
                                push(i.field);
                            });

                            window.location.href = `/${thankYouPage}?${query.join('&')}`;
                        })
                        .catch( () => {
                            window.location.href = path;
                        });
                } else {
                    window.location.href = path;
                }
            }).catch( err => {
                if (draft) {
                    draft.reopen();
                }

                setSubmitting(false);
                buttonAction("hide");
                alert(data.config.warningSubmitFailed || 'Sorry, your application could not be submitted. Please try again.');

                if (w) {
                    w.warn('apply failed', err);
                }
            });
        }

        shazamme.user().then( u => {
            if (u?.candidate) {
                if (existingResumeBlocked(u.candidate)) {
                    return;
                }

                checkForDuplicate(u.candidate.candidateID).then( exists => {
                    if (exists) {
                        if (confirm(data.config.duplicateWarning || 'DUPLICATE WARNING MESSAGE')) {
                            let link = window.location.href.includes(dudaAlias) ? `/site/${dudaAlias}/${dashboardPage}?preview=true&insitepreview=true&dm_device=desktop`:`/${dashboardPage}`;

                            window.location.href = link;
                        } else {
                            window.location.reload();
                        }
                        return;
                    }

                    updateCandidate(u)
                        .then( () => apply(u.candidate) )
                        .catch( () => {
                            setSubmitting(false);
                        });
                }).catch( () => {
                    setSubmitting(false);
                    buttonAction("hide");
                });
            } else {
                buttonAction("apply");
                //register then login the candidate
                register().then( u => {
                    if (!u) {
                        setSubmitting(false);
                        buttonAction("hide");
                        return;
                    }

                    loginFrom = "registrationForm";
                    buttonAction("hide");

                    return apply(u);
                }).catch( () => {
                    setSubmitting(false);
                    buttonAction("hide");
                });

                return;
            }
        }).catch( () => {
            setSubmitting(false);
            buttonAction("hide");
        });
    });

    $(element).find('.eye').on('click', function() {
        let i = $(this);

        i
            .toggleClass('fa-eye-slash')
            .toggleClass('fa-eye')
            .siblings('input')
            .attr('type', function(i, v) {
                return v === 'text' ? 'password' : 'text';
            });
    });

    if (data.config.validatePhoneNumber && typeof libphonenumber === 'object') {
        $(element).find('input[type=telephone]').on('change', function() {
            const f = $(this);

            f.removeClass('invalid');

            if (f.val().trim().length === 0) {
                return;
            }

            try {
                const tel = libphonenumber.parsePhoneNumber(f.val(), data.config.defaultPhoneCountry || 'AU');

                if (!tel.country || !tel.isValid()) {
                    f.addClass('invalid');
                } else {
                    f.val(tel.formatInternational());
                }
            } catch {
                f.addClass('invalid');
            }
        });
    }

    shazamme.store('applicationURL', window.location.href);
    getJobID() && shazamme.store("jobID", getJobID());

    installNativeInputStyles();

    if (!data.inEditor && !getJobID()) {
        showNoJob();
    } else if (!data.inEditor) {
        shazamme.site()
            .then( s => shazamme.fetch({
                path: `/job-results/${s.siteID}/${getJobID()}`,
                isExternal: true,
                useCache: true,
            }))
            .then( j => {
                if (j?.data) {
                    shazamme.store('currentJobViewed', JSON.stringify(j));

                    if (j.data.applicationURL?.length > 0) {
                        window.location = j.data.applicationURL;
                    } else if (j.data.jobID === data.config.jobID) {
                        w.pub('job-application-fixed-job', j.data.jobID, true);
                    }
                } else {
                    showNoJob();
                }
            });
    }

    const handleUser = (u) => {
        if (u?.isNew) {
            showOrHideForms({
                salutation: ' ',
                firstName: u.firstName,
                surname: u.lastName,
                eMail: u.email,
                phone: '',
                mobile: '',
                isNew: true,
            });

            return;
        }

        let session = u?.candidate;

        showOrHideForms(session);

        session?.candidateID && checkForDuplicate(session.candidateID).then( exists => {
            if (exists) {
                if (confirm(data.config.duplicateWarning || 'DUPLICATE WARNING MESSAGE')) {
                    let link = window.location.href.includes(dudaAlias) ? `/site/${dudaAlias}/${dashboardPage}?preview=true&insitepreview=true&dm_device=desktop`:`/${dashboardPage}`;

                    window.location.href = link;
                } else {
                    window.location.reload();
                }
            }
        });
    }

    shazamme.user().then( u => {
        handleUser(u);
    });

    w.sub('site-auth', (u) => {
        handleUser(u);
    });
}

$('head')
    .append($('<link rel="stylesheet" type="text/css" href="https://sdk.shazamme.io/css/fontawesome/css/fontawesome.min.css" crossorigin="anonymous" />'))
    .append($('<link rel="stylesheet" type="text/css" href="https://sdk.shazamme.io/css/fontawesome/css/regular.min.css" crossorigin="anonymous" />'));

$.getScript(
    'https://sdk.shazamme.io/js/shazamme-1.0.3.min.js',

    function() {
        Promise.all([
            shazamme.ready(data.siteId, data.page),
            shazamme.script('https://sdk.shazamme.io/js/plugin/libphonenumber/1.10.54/plugin.min.js'),
        ]).then( () => {
            main(shazamme.register('application-form', data, true));
        });
    }
);
