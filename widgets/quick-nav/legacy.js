// A link setting is an object, a plain string, or (when the widget HTML renders it) "{value=..., href=/x, ...}" text.
function linkHref(link) {
    if (typeof link === 'string') {
        const text = link.trim();

        if (!text.startsWith('{')) return text;

        return text.match(/(?:^|[{,]\s*)href=([^,}]*)/)?.[1].trim() ?? '';
    }

    return typeof link?.href === 'string' ? link.href.trim() : '';
}

const Path = {
    home: data.config.pathHome || 'home',
    register: linkHref(data.config.registerURL) || '/register',
}

const NAV = '.uqlMainContainer';

const LIFTED = 'data-uql-lifted';
const LIFT_Z = '100';

const lowerNav = () => {
    document.querySelectorAll(`[${LIFTED}]`).forEach((el) => {
        el.style.zIndex = el.getAttribute(LIFTED);
        el.removeAttribute(LIFTED);
    });
};

// The hamburger drawer is a stack of sections, each its own stacking context, so the dropdown (z-index 99)
// can only sit above its own section: the sections drawn after it cover the lower part of the dropdown and
// swallow the tap on Signout. When that happens, raise the dropdown's positioned ancestors until it closes.
const isCovered = (menu) => {
    const link = menu.querySelector('.uqlSignOut') || menu;
    const box = link.getBoundingClientRect();

    if (!box.width || !box.height) return false;

    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);

    return !!hit && !menu.contains(hit);
};

const liftNav = (menu) => {
    let el = menu.parentElement;

    while (el && el !== document.body) {
        if (!el.hasAttribute(LIFTED) && getComputedStyle(el).position !== 'static') {
            el.setAttribute(LIFTED, el.style.zIndex);
            el.style.zIndex = LIFT_Z;
        }

        el = el.parentElement;
    }
};

const showSignedOut = ($root) => {
    lowerNav();
    $root.find('.uqlItem,.uqlDivider').removeClass('uqlHideLink');
    $root.find('.uqlControlLinks').addClass('uqlHideLink');
    $root.find('.uqlLoggedInItemsContainer').addClass('uqlHideLink');
};

// Duda renders the header again inside the hamburger menu, and can re-clone it, so a handler bound to
// one element never reaches those copies. These listen once per page on the document (capture phase, so
// a menu that stops propagation cannot swallow them) and read the latest instance's w, $ and shazamme from window.
const bindNavClicks = () => {
    if (window.__uqlQuickNav?.bound) return;

    window.__uqlQuickNav = { ...window.__uqlQuickNav, bound: true };

    document.addEventListener('click', (e) => {
        const target = e.target instanceof Element ? e.target : e.target?.parentElement;
        const current = window.__uqlQuickNav;

        if (!target || !current?.w) return;

        if (target.closest('.uqlSignOut')) {
            new Promise(resolve => resolve(current.shazamme.firebase().signOut()))
                .then(() => showSignedOut(current.$(NAV)))
                .catch(err => console.error('quick-nav sign out failed', err));

            return;
        }

        const profile = target.closest('.uqlProfileContainer');

        if (profile) {
            const copy = current.$(profile).closest(NAV);

            const menus = (copy.length ? copy : current.$(document)).find('.uqlLoggedInItemsContainer').toggleClass('uqlHideLink');

            lowerNav();
            menus.not('.uqlHideLink').each((_, menu) => isCovered(menu) && liftNav(menu));

            return;
        }

        if (target.closest('.uqlLoginBtn') && current.shazamme.bag('login-dialog-ready')) {
            e.preventDefault();
            e.stopPropagation();
            current.w.pub('login-dialog-show', { title: current.loginDialogTitle });
        }
    }, true);
};

function UX() {
    this.el = $(element);
    this.uri = new URL(window.location.href);

    this.loadScript = (src) => new Promise( (res, rej) => {
            $.getScript(
                src,
                function() { res() },
                function() { rej() }
            );
        });

    this.greet = (name) => {
        let decoder = document.createElement('textarea');

        decoder.innerHTML = name ?? '';

        this.el.find('.uqlCandidateInfo')
            .text(` ${decoder.value} `)
            .append('<b class="boardy-caret"></b>');
    };
}

const ux = new UX();

let main = (w) => {
    shazamme.user().then(u => {
        const manage = (u) => {
            if (u?.isVerified) {
                let ttl = new Date();

                ttl.setMinutes(ttl.getMinutes() + 2);

                let user = {
                    photo: `data:image/jpeg;base64,${u.candidate?.photo}`,
                    greeting: u?.candidate?.firstName || u?.firstName || 'Welcome',
                    is: u.is,
                    ttl: ttl,
                }

                shazamme.store(data.elementId, btoa(unescape(encodeURIComponent(JSON.stringify(user)))));

                ux.el.find('.uqlItem,.uqlDivider').addClass('uqlHideLink');
                ux.el.find('.uqlControlLinks').removeClass('uqlHideLink');

                ux.el.find('.uqprofilePic').attr('src',user.photo);
                ux.greet(user.greeting);

                ux.el.find('[data-user-role]').hide();

                user.is?.forEach(r => {
                    ux.el.find(`[data-user-role]`).each( (_, i) => {
                        let el = $(i);

                        if (r.startsWith(el.attr('data-user-role'))) {
                            el.show();
                        }
                    })
                });

            } else {
                shazamme.store(data.elementId, null);

                showSignedOut(ux.el);
            }
        }

        w.sub('site-auth', u => {
            manage(u);
        });

        manage(u);
    });

    window.__uqlQuickNav = { ...window.__uqlQuickNav, w, $, shazamme, loginDialogTitle: data.config.loginDialogTitle };
    bindNavClicks();

    ux.el.find('.loggedInContainer')
        .on('mouseenter', function() {
            $(this).find('.uqlLoginBtn').addClass('uqlLoginBtnActive');
        })
        .on('mouseleave', function(){
            $(this).find('.uqlLoginBtn').removeClass('uqlLoginBtnActive');
        });

    ux.el.find('.registerContainer')
        .on('mouseenter', function() {
            $(this).find('.uqlRegisterBtn').addClass('uqlRegisterBtnActive');
        })
        .on('mouseleave', function() {
            $(this).find('.uqlRegisterBtn').removeClass('uqlRegisterBtnActive');
        });

    ux.el.find('[data-href]').each( (_, i) => {
        let a = $(i);
        let link = data.config[a.attr('data-href')];

        const href = linkHref(link);

        if (href && typeof link === 'object') {
            a.attr({
                href,
                label: link.label,
                raw_url: link.raw_url,
                type: link.type,
                page: link.page,
            });
        } else if (href) {
            a.attr('href', href);
        }
    })

    // The widget HTML renders this href as link-object text (400) or empty (home page).
    ux.el.find('.uqlRegisterBtn').attr('href', Path.register);

}

try {
    let user = JSON.parse(decodeURIComponent(escape(atob(localStorage[data.elementId]))));

    if (new Date(user.ttl) > new Date()) {
        ux.el.find('.uqlItem,.uqlDivider').addClass('uqlHideLink');
        ux.el.find('.uqlControlLinks').removeClass('uqlHideLink');

        ux.el.find('.uqprofilePic').attr('src', user.photo);
        ux.greet(user.greeting);

        ux.el.find('[data-user-role]').hide();

        user.is?.forEach(r => {
            ux.el.find(`[data-user-role]`).each( (_, i) => {
                let el = $(i);

                if (r.startsWith(el.attr('data-user-role'))) {
                    el.show();
                }
            })
        });
    }
} catch {}

ux.el.find('.uqlMainContainer').show();

ux.loadScript('https://sdk.shazamme.io/js/shazamme-1.0.2.min.js')
    .then( () => shazamme.ready(data.siteId, data.page) )
    .then( () => {
        main(shazamme.register('quick-nav', data))
    });

