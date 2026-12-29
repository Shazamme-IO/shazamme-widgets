const Path = {
    jobResults: (data.config.customPageLink && data.config.searchResultPage) || 'job-results',
};

const Collection = {
    jobResults: {
        name: 'Jobs',
        action: 'Get Jobs',
        endpoint: data.config.jobResultsCollection,
        useCache: true,
        debug: data.inEditor && data.config.debugMode,
    },
}

function ShApi(){
    this.getJobs = (
        pageNumber
        , pageSize
        , filters={}
        , sort={
            field: 'changedOnUTC',
            direction: 'desc',
        }) => new Promise( (resolve, reject) => {
            shazamme.fetch(Collection.jobResults).then( jobs => {
                let filtered = [];

                if (filters) {
                    filtered = jobs.filter( j => {
                        let ok = true;

                        let isMatch = (v) => {
                            if (typeof(v) !== 'string') {
                                return false;
                            }

                            return filters[f]
                                .map( i => i?.trim().toLowerCase() )
                                .filter( i => i )
                                .some( i => v.toLowerCase().includes(i) );
                        }

                        for (f in filters) {
                            switch (f) {
                                case 'salaryFrom': ok = ok && j.data[f] >= filters[f]; break;

                                case 'salaryTo': ok = ok && j.data[f] <= filters[f]; break;

                                case 'keyword': {
                                    ok = ok && (
                                        (data.config.toggleCategorys === true && isMatch(j.data.category))
                                        || (data.config.toggleSubCategory === true && isMatch(j.data.subCategory))
                                        || (data.config.toggleContact === true && isMatch(j.data.contactName))
                                        || isMatch(j.data.contactEmail)
                                        || isMatch(j.data.contactPhone)
                                        || (data.config.toggleLocation === true && isMatch(j.data.location))
                                        || (data.config.toggleArea === true && isMatch(j.data.city))
                                        || (data.config.toggleCountry === true && isMatch(j.data.country))
                                        || (data.config.toggleDescription === true && isMatch(j.data.fullDescription))
                                        || (data.config.toggleReferenceNumber === true && isMatch(j.data.referenceNumber))
                                        || (data.config.toggleJobName === true && isMatch(j.data.jobName))
                                        || isMatch(j.data.tags)
                                    );

                                    break;
                                }

                                case 'location': {
                                    ok = ok && isMatch(j.data.fullAddress);
                                    break;
                                }

                                case 'geo': break;
                                case 'geoRange': break;
                                case 'geoAddress': break;

                                default: ok = ok && (filters[f].length === 0 || filters[f].indexOf(j.data[f]) >= 0); break;
                            }
                        }

                        return ok;
                    });
                } else {
                    filtered.push(...jobs);
                }

                const sorted = pageSize > 0 ? filtered.sort( (x, y) => {
                        if (x.data[sort.field] > y.data[sort.field]) return sort.direction === 'asc' ? 1 : -1;
                        if (x.data[sort.field] < y.data[sort.field]) return sort.direction === 'asc' ? -1 : 1;
                        return 0;
                    }).slice(pageNumber * pageSize, pageNumber * pageSize + pageSize)
                    : filtered;

                resolve({
                    values: sorted,
                    page: {
                        pageNumber: pageNumber,
                        totalPages: parseInt(Math.ceil(filtered.length / pageSize)),
                        totalItems: filtered.length,
                    }
                });
            });
    });
}

function UX() {
    this.el = $(element);
    this.uri = new URL(window.location.href);

    // The widget's Duda CSS tab hides the search bar until it is populated
    // (`.job-search-root:not(.shm-ready){visibility:hidden!important}`) to kill the
    // template FOUC. Nothing else removes that hide, so the reveal must run on every
    // exit path — including failures — or a fully rendered widget stays invisible.
    // The inline `!important` survives Duda re-asserting the root's class attribute.
    this.reveal = () => {
        let root = this.el.find('.job-search-root');
        let target = root.length > 0 ? root : this.el;

        target.addClass('shm-ready');
        target.each( (i, node) => {
            node.style.setProperty('visibility', 'visible', 'important');

            if (node.style.opacity === '0') {
                node.style.opacity = '1';
            }
        });
    };

    this.showLoading = (showing = true) => {
        if (showing) {
            $(element).find(".client-answers-loading").show();
        } else {
            $(element).find(".client-answers-loading").hide();
        }
    }

    this.buildHref = (path, query) => {
        // A query appended after a fragment lands inside it (…#form?jobID=1), losing the
        // parameter — split the fragment off first.
        const addQuery = (href, q) => {
            let hash = href.indexOf('#');
            let base = hash === -1 ? href : href.slice(0, hash);
            let frag = hash === -1 ? '' : href.slice(hash);

            return `${base}${base.includes('?') ? '&' : '?'}${q}${frag}`;
        };

        // Without this, a caller passing "job-results" builds https://site.comjob-results.
        // An http(s) href is already a destination and passes through untouched. Only
        // http(s): any other scheme (javascript:, data:) must stay neutralised.
        if (/^https?:\/\//i.test(path || '')) {
            return query ? addQuery(path, query) : path;
        }

        path = path ? ('/' + path).replace(/^\/+/, '/') : path;

        // Same fragment/existing-query hazard on this branch: a configured path may
        // carry '#' or '?' of its own.
        return data.inEditor
            ? addQuery(`/site/${data.siteId}${path}`, `preview=true&insitepreview=true&dm_device=desktop${query ? '&' + query : ''}`)
            : (query ? addQuery(`https://${window.location.hostname}${path}`, query) : `https://${window.location.hostname}${path}`);
    }

    this.loadScript = (src) => {
        return new Promise( (res, rej) => {
            $.getScript(
                src,
                function() { res() },
                function() { rej() }
            );
        });
    }
}

const LOCATION_FILTERS = ['state', 'city', 'country'];
const NO_JOBS_TEXT = data.config.NoJobsPlaceholder || 'No jobs available';
const GEO_RESOLVE_TIMEOUT_MS = 4000;

// ZERO_RESULTS is a normal no-match; anything else (REQUEST_DENIED, OVER_QUERY_LIMIT)
// is a key or quota problem worth seeing in the console.
const logPlacesStatus = (status) => {
    if (status && status !== 'OK' && status !== 'ZERO_RESULTS') {
        console.warn('[job-search] Google Places lookup failed', status);
    }
};

const shApi = new ShApi();
const ux = new UX();

const main = (w) => {
    let activeFilter = {}

    let fuseSettings = {
        default: {
            caseSensitive: false,
            shouldSort: true,
            threshold: 0.2,
            tokenize: true,
            matchAllTokens: true,
            location: 0,
            distance: 1000,
            maxPatternLength: 32,
            minMatchCharLength: 2,
            includeMatches: true,
        },

        keys: {
            keyword: [
                data.config.togglePredictiveJobName ? 'jobName' : undefined,
                data.config.togglePredictiveCategory ? 'category' : undefined,
                data.config.togglePredictiveSubCategory ? 'subCategory' : undefined,
                data.config.togglePredictiveContact ? 'contactName' : undefined,
                data.config.togglePredictiveLocation ? 'location' : undefined,
                data.config.togglePredictiveLocation ? 'city' : undefined,
                data.config.togglePredictiveDescription ? 'shortDescription' : undefined,
                data.config.togglePredictiveReferenceNumber ? 'referenceNumber' : undefined,
                data.config.togglePredictiveCountry === true ? 'country' : undefined
            ],

            location: [
                'country',
                'state',
                'city',
                'postalCode'
            ],

            city: [
                'city',
            ],
        },
    }

    // Typed geo text Google can't resolve is sent as a location keyword, unless another
    // control already set the location.
    const typedLocation = (text) => (text.length > 0 && !activeFilter.location ? { location: [text] } : {});

    // Replaced below when the geo field is on with a Google key: it turns typed geo text
    // into a geo filter. Without a key the field still shows, so its text is a location.
    let resolveTypedGeo = () => Promise.resolve(
        data.config.showGeoSearch ? typedLocation((ux.el.find('[data-gapi]').first().val() || '').trim()) : {}
    );
    // A second tap for the same text while its geo lookup runs joins the first; edited
    // text starts a new search.
    let pendingSearch = null;
    let pendingText = null;
    let search = () => {
        let text = (ux.el.find('[data-gapi]').first().val() || '').trim();

        if (pendingSearch && pendingText === text) {
            return pendingSearch;
        }

        pendingText = text;
        pendingSearch = resolveTypedGeo()
            .catch( e => { console.warn('[job-search] geo lookup failed', e); return {}; } )
            .then(submitSearch)
            .catch( e => console.warn('[job-search] search failed', e) )
            .finally( () => { pendingSearch = null; pendingText = null; } );

        return pendingSearch;
    };

    ux.el.find('.searchBtn').click(function() {
        search();
    });

    ux.el.find('[data-filter]').on('change', function() {
        let field = $(this);
        let filterKey = field.attr('data-filter');

        if (field.val()?.length > 0) {
            activeFilter[filterKey] = [field.val()];
        } else {
            delete activeFilter[filterKey];
        }

        // When the category changes, reset and re-filter the sub-category dropdown
        if (filterKey === 'professionID' || filterKey === 'category') {
            let subFilterKey = filterKey === 'professionID' ? 'roleID' : 'subCategory';
            delete activeFilter[subFilterKey];
            ux.el.find(`[data-filter=${subFilterKey}]`).val('');
        }

        updateSubCategoryLock();
        fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );
    });

    if (data.config.googleApiKey && data.config.showGeoSearch) {
        const places = new google.maps.places.PlacesService(document.querySelector('.gapi-map'));
        const autocomplete = new google.maps.places.AutocompleteService();

        ux.el.find('[data-gapi]').on('keyup', function() {
            const field = $(this);
            const range = field.siblings('[data-filter=geoRange]');
            const menu = field.siblings('[data-prediction]');

            clearTimeout(this._debounce);
            field.siblings('[data-prediction]').hide();

            // Edited away from a picked suggestion: forget it now, not after the debounce,
            // so a quick blur can't restore it.
            if (field.val() !== field.attr('_last')) {
                field.attr('_last', '');
            }

            this._debounce = setTimeout( () => {
                let value = field.val();

                delete activeFilter[field.attr('data-gapi')];
                delete activeFilter[range.attr('data-filter')];
                delete activeFilter[field.attr('data-gapi-text')];

                field.attr('_last', '');

                if (value.length == 0) {
                    fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );
                    return;
                }

                autocomplete.getPlacePredictions({ input: value }, r => {
                    if (r?.length > 0) {
                        menu.empty()
                            .append(`<a href="javascript: void(0);" class="resultText close" data-value="">x</a>`)
                            .show()
                            .on('click', '[data-value]', function() {
                                let opt = $(this);
                                let value = opt.attr('data-value');

                                field.val(opt.text());
                                opt.parents('[data-prediction]').hide();

                                if (value.length > 0) {
                                    activeFilter[field.attr('data-gapi')] = [value];
                                    activeFilter[field.attr('data-gapi-text')] = [opt.text()];
                                    activeFilter[range.attr('data-filter')] = [range.val()];
                                    field.attr('_last', opt.text());
                                }

                                fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );
                            });

                        r.forEach( p => {
                            places.getDetails({ placeId: p.place_id, fields: ['geometry' ]}, d => {
                                menu.append(`<a href="javascript: void(0);" class="resultText" data-value="${d.geometry.location.lat()},${d.geometry.location.lng()}">${p.description}</a>`);
                            });
                        });
                    }
                });
            }, 500);

        })
        .on('blur', function() {
            let field = $(this);

            setTimeout( () => {
                // _last is a picked suggestion. With none picked, keep the typed text so
                // submit can resolve it — blanking it sent the search with no location —
                // and drop a pick it replaced, so option counts don't use the old place.
                if (field.attr('_last')) {
                    field.val(field.attr('_last'));
                } else {
                    clearGeo(field);
                }

                field.siblings('[data-prediction]').hide();

                fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );
            }, 300);
        })
        .not('[data-submit]')
        .on('keypress', function(e) {
            if (e.which === 13) {
                $(this).blur().siblings('[data-prediction]').hide();
                search();
            }
        });

        const clearGeo = (field) => {
            const range = field.siblings('[data-filter=geoRange]');

            delete activeFilter[field.attr('data-gapi')];
            delete activeFilter[field.attr('data-gapi-text')];
            delete activeFilter[range.attr('data-filter')];
            field.attr('_last', '');
        };

        // Typed text with no suggestion picked resolves to the first suggestion, the one
        // the visitor would most likely have tapped. If Google returns nothing in time the
        // text goes through as a plain location keyword.
        resolveTypedGeo = () => new Promise( resolve => {
            const field = ux.el.find('[data-gapi]').first();
            const range = field.siblings('[data-filter=geoRange]');
            const text = (field.val() || '').trim();

            if (field.length === 0 || text.length === 0) {
                resolve({});
                return;
            }

            // A picked suggestion still showing in the field is already the filter.
            if (activeFilter[field.attr('data-gapi')] && text === field.attr('_last')) {
                resolve({});
                return;
            }

            // Edited after a pick: the old pick is stale. Clear it here because the keyup
            // debounce that would have cleared it is cancelled.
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
                    [field.attr('data-gapi')]: [geo],
                    [field.attr('data-gapi-text')]: [label],
                };

                if (range.length > 0) {
                    extra[range.attr('data-filter')] = [range.val()];
                }

                // Search the text the visitor searched. If they have typed on since, leave
                // the field and filter alone so their new text resolves next time.
                if ((field.val() || '').trim() === text) {
                    Object.assign(activeFilter, extra);
                    field.val(label).attr('_last', label);
                }

                resolve(extra);
            };

            setTimeout( () => finish(), GEO_RESOLVE_TIMEOUT_MS );

            try {
                autocomplete.getPlacePredictions({ input: text }, (r, status) => {
                    const p = r?.[0];

                    if (!p) {
                        logPlacesStatus(status);
                        finish();
                        return;
                    }

                    places.getDetails({ placeId: p.place_id, fields: ['geometry'] }, (d, detailStatus) => {
                        const loc = d?.geometry?.location;

                        if (!loc) logPlacesStatus(detailStatus);
                        finish(loc && `${loc.lat()},${loc.lng()}`, p.description);
                    });
                });
            } catch (e) {
                console.warn('[job-search] geo lookup failed', e);
                finish();
            }
        });
    }

    ux.el.find('[data-autocomplete]').on('keyup', function() {
        let field = $(this);
        let filter = field.attr('data-autocomplete');

        if (field.val().length == 0) {
            delete activeFilter[filter];
            fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );

            return;
        }

        let keys = fuseSettings.keys[filter];
        let unique = (value, index, self) => self.indexOf(value) === index;
        let settings = {
            ...fuseSettings.default,
            keys: keys.filter( k => k?.length > 0 ),
        }

        let matches = [];

        new Fuse(jobs.map( j => j.data ), settings).search(field.val()).forEach( m => {
            matches.push(...m.matches.map( i => {
                let last = 0;
                let v = [];

                i.indices.forEach( x => {
                    v.push(i.value.slice(last, x[0]));
                    v.push(`<b>${i.value.slice(x[0], x[1])}</b>`);

                    last = x[1];
                });

                v.push(i.value.slice(last));

                return `<a href="javascript: void(0);" class="resultText" data-value="${i.value}">${v.join('')}</a>`;
            }));
        });

        if (matches.length > 0) {
            field.siblings('[data-prediction]')
                .empty()
                .append(`<a href="javascript: void(0);" class="resultText close" data-value="">x</a>`)
                .append(matches.filter(unique).join(''))
                .show()
                .on('click', '[data-value]', function() {
                    let opt = $(this);
                    let value = opt.attr('data-value');

                    field.val(value);
                    opt.parents('[data-prediction]').hide();
                });
        } else {
            field.siblings('[data-prediction]').hide();
        }
    }).on('blur', function() {
        let field = $(this);

        setTimeout( () => {
            field
                .siblings('[data-prediction]')
                .hide();

            let value = field.val();

            if (value.length > 0) {
                activeFilter[field.attr('data-autocomplete')] = value.split(',');
            } else {
                delete activeFilter[field.attr('data-autocomplete')];
            }

            fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );
        }, 250);
    }).on('change', function() {
        let field = $(this);

        if (field.val().length > 0) {
            activeFilter[field.attr('data-autocomplete')] = field.val().split(',');
        } else {
            delete activeFilter[field.attr('data-autocomplete')];

        }

        fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );
    });

    ux.el.find('input[data-submit]')
        .on('keypress', function(e) {
            switch (e.which) {
                case 13 : // Enter key
                    let field = $(this);
                    let filter = field.attr('data-autocomplete') || field.attr('data-filter');
                    let value = field.val();

                    if (!filter) {
                        // the geo field: search() resolves it
                    } else if (value.length > 0) {
                        activeFilter[filter] = value.split(',');
                    } else {
                        delete activeFilter[filter];
                    }

                    field.blur();
                    field.siblings('[data-prediction]').hide();

                    search();
                    break;
            }
        })

    // Lock/unlock the sub-category dropdown based on whether a category is selected
    let updateSubCategoryLock = () => {
        let hasCategoryFilter =
            (activeFilter['professionID'] && activeFilter['professionID'][0]) ||
            (activeFilter['category']     && activeFilter['category'][0]);

        let subSelects = ux.el.find('[data-filter=roleID], [data-filter=subCategory]');

        if (hasCategoryFilter) {
            subSelects.removeClass('subcategory-disabled').prop('disabled', false);
        } else {
            subSelects.addClass('subcategory-disabled').prop('disabled', true);
        }
    };

    let fetchDebounceTimer = null;
    let debouncedCallers = [];
    let pendingFetchResolvers = [];
    let isFetching = false;
    let allJobsCache = null;  // in-memory cache of the full unfiltered job list

    let fetchValues = () => new Promise( (resolve, reject) => {
        // Debounce: cancel any pending fetch and wait 80ms before running. A caller whose
        // timer is cancelled still settles off the winning fetch — dropping it left the
        // boot chain (and with it the reveal) pending forever on a same-tick second call.
        debouncedCallers.push({ resolve, reject });

        if (fetchDebounceTimer) {
            clearTimeout(fetchDebounceTimer);
        }

        fetchDebounceTimer = setTimeout( () => {
            fetchDebounceTimer = null;

            let waiting = debouncedCallers.splice(0);

            _doFetch()
                .then( v => waiting.forEach( c => c.resolve(v) ) )
                .catch( e => waiting.forEach( c => c.reject(e) ) );
        }, 80);
    });

    let _doFetch = () => new Promise( (resolve, reject) => {
        // If a fetch is already in flight, queue this resolve to fire when it completes
        if (isFetching) {
            pendingFetchResolvers.push(resolve);
            return;
        }
        isFetching = true;

        let values = {
            professionID: {
                all: data.config.ClassificationPlaceholder || 'All Categories',
                list: [],
            },

            roleID: {
                all: data.config.SubClassificationsPlaceholder || 'All Sub Categories',
                list: [],
            },

            workTypeID: {
                all: data.config.WorkTypesPlaceholder || 'All Work Types',
                list: [],
            },

            workModelID: {
                all: data.config.WorkModelsPlaceholder || 'All Work Models',
                list: [],
            },

            state: {
                all: data.config.LocationsPlaceholder || 'All Locations',
                list: [],
            },

            city: {
                all: data.config.CityPlaceholder || 'All Cities',
                list: [],
            },

            country: {
                all: data.config.CountryPlaceholder || 'All Countries',
                list: [],
            },


            category: {
                all: data.config.ClassificationPlaceholder || 'All Categories',
                list: [],
            },

            subCategory: {
                all: data.config.SubClassificationsPlaceholder || 'All Sub Categories',
                list: [],
            },

            workType: {
                all: data.config.WorkTypesPlaceholder || 'All Work Types',
                list: [],
            },

            workModel: {
                all: data.config.WorkModelsPlaceholder || 'All Work Models',
                list: [],
            },
        }

        let unique = (value, index, self) => self.indexOf(value) === index;
        let sort = (x, y) => x.text.toLowerCase() < y.text.toLowerCase() ? -1 : 1;

        let push = (l, vl) => {

            vl
                .map( i => i.id )
                .filter( i => i )
                .filter(unique)
                .forEach( id => {
                    l[id] = {
                        text: vl.find( i => i.id === id ).text,
                        count: (l[id]?.count || 0)  + vl.filter( i => i.id === id ).length
                    };
                });
        }

        jobs = [];

        // Determine the selected category/profession so we can filter sub-categories
        let selectedProfessionID = (activeFilter['professionID'] || [])[0] || null;
        let selectedCategory     = (activeFilter['category']    || [])[0] || null;

        let _flushResolvers = () => {
            isFetching = false;
            resolve();
            // drain any resolvers that queued while this fetch was in flight
            let pending = pendingFetchResolvers.splice(0);
            if (pending.length > 0) {
                _doFetch()
                    .then( () => pending.forEach( r => r() ) )
                    .catch( e => { console.warn('[job-search] refresh failed', e); pending.forEach( r => r() ); } );
            }
        };

        let processJobs = (j) => {
            push(values.professionID.list, j.map( i => new Object({ id: i.data.professionID, text: i.data.category ?? '' })));

            // Sub-category: only show options whose parent category matches the current category filter
            let subCategorySource = j;
            if (selectedProfessionID) {
                subCategorySource = subCategorySource.filter( i => i.data.professionID === selectedProfessionID );
            }
            push(values.roleID.list, subCategorySource.map( i => new Object({ id: i.data.roleID, text: i.data.subCategory ?? '' })));

            push(values.workTypeID.list, j.map( i => new Object({ id: i.data.workTypeID, text: i.data.workType ?? '' })));
            push(values.workModelID.list, j.map( i => new Object({ id: i.data.workModelID, text: i.data.workModel ?? '' })));
            push(values.state.list, j.map( i => new Object({ id: i.data.state, text: i.data.state ?? '' })));
            push(values.city.list, j.map( i => new Object({ id: i.data.city, text: i.data.city ?? '' })));
            push(values.country.list, j.map( i => new Object({ id: i.data.country, text: i.data.country ?? '' })));

            if (data.config.legacyMode) {
                push(values.category.list, j.map( i => new Object({ id: i.data.category, text: i.data.category ?? '' })));

                // Legacy sub-category: filter by selected category text
                let legacySubSource = j;
                if (selectedCategory) {
                    legacySubSource = legacySubSource.filter( i => i.data.category === selectedCategory );
                }
                push(values.subCategory.list, legacySubSource.map( i => new Object({ id: i.data.subCategory, text: i.data.subCategory ?? '' })));

                push(values.workType.list, j.map( i => new Object({ id: i.data.workType, text: i.data.workType ?? '' })));
                push(values.workModel.list, j.map( i => new Object({ id: i.data.workModel, text: i.data.workModel ?? '' })));
            }

            jobs.push(...j);

            let hasNoKeywordMatches = j.length === 0 && activeFilter.keyword?.some( k => k.trim().length > 0 );

            for (let v in values) {
                let l = values[v].list;
                let opt = [];

                for (let i in l) {
                    if (typeof(l[i]) === 'object') {
                        opt.push({
                            id: i,
                            text: l[i].text,
                            count: l[i].count,
                        });
                    }
                }

                ux.el.find(`[data-filter=${v}]`)
                    .empty()
                    .append(`<option value="">${hasNoKeywordMatches && LOCATION_FILTERS.includes(v) ? NO_JOBS_TEXT : values[v].all}</option`)
                    .append(opt.sort(sort).map( o => `<option value="${o.id}">${o.text} (${o.count})</option>`))
                    .val(activeFilter[v] || '');
            }

            for (let i in fuseSettings.keys) {
                jobs.forEach( j => fuseSettings.keys[i].forEach( k => j.data[k] = j.data[k] || '' ));
            }

            _flushResolvers();
        };

        // Apply sub-category lock state after each render
        updateSubCategoryLock();

        // Use the in-memory cache when only filters have changed — avoids a network round-trip
        // A failed fetch must settle this promise and clear the in-flight flag, or every
        // later filter change queues a resolver behind a fetch that already died.
        let _failFetch = (e) => {
            isFetching = false;

            // Callers that queued behind this fetch must still settle — dropping them
            // is the same hang this fix exists to remove. Callers still waiting on a
            // debounce timer settle when that timer fires, so leave them armed.
            pendingFetchResolvers.splice(0).forEach( r => r() );

            reject(e);
        };

        if (allJobsCache) {
            // Filter the cached full list locally, no fetch needed
            shApi.getJobs(0, 0, activeFilter, { field: 'changedOnUTC', direction: 'desc' })
                .then( j => processJobs(j.values) )
                .catch(_failFetch);
        } else {
            // First load: fetch from network, populate cache
            shazamme.fetch(Collection.jobResults).then( rawJobs => {
                allJobsCache = rawJobs;

                return shApi.getJobs(0, 0, activeFilter, { field: 'changedOnUTC', direction: 'desc' })
                    .then( j => processJobs(j.values) );
            }).catch(_failFetch);
        }
    });

    let submitSearch = (extra = {}) => {
        let push = (p, n, v) => {
            if (v?.length > 0) {
                if (data.config.useRedirect) {
                    p.push(`${n}=${encodeURIComponent(v)}`);
                } else {
                    p[n] = v;
                }
            }
        }

        let params = [];
        let filters = { ...activeFilter, ...extra };

        for (let i in filters) {
            push(params, i, filters[i]);
        }

        if(params.length == 0) {
            push(params, 'keyword', data.config.txt_KeywordFilter);
            push(params, 'category', data.config.txt_ClassificationFilter);
            push(params, 'subcategory', data.config.txt_SubClassifyFilter);
            push(params, 'workType', data.config.txt_WorkTypeFilter);
            push(params, 'workModel', data.config.txt_WorkModelFilter);
            push(params, 'location', data.config.txt_LocationFilter);
            push(params, 'country', data.config.txt_CountryFilter);
            push(params, 'advertiserID', data.config.txt_Advertisers);
        }

        if (data.config.useRedirect) {
            // buildHref normalizes the leading slash itself; pre-prefixing one hid an
            // absolute searchResultPage from its scheme check and produced
            // https://site.com/https://careers.example.com/jobs.
            window.location = ux.buildHref(Path.jobResults, params.join('&'));
        } else {
            w.pub('job-search-submit', params);

        }
    }

    let jobs = [];

    w
        .log('widget ready', w)
        .sub('job-search-set', p => {
            for (let i in p) {
                ux.el.find(`[data-filter=${i}]`).val(p[i][0] || '');
                ux.el.find(`[data-autocomplete=${i}]`).val(p[i].join(', '));
                ux.el.find(`[data-gapi-text=${i}]`).val(p[i].join(', '));
            }

            if (!(p?.keyword?.length > 0)) {
                ux.el.find(`[data-autocomplete=keyword]`).val('');
            }

            // Clear an address a filter put there, never text the visitor is typing: Job
            // Results publishes its first (empty) filter only once its feed loads, which can
            // land seconds into typing on a phone.
            if (!(p?.geo?.length > 0) && !(p?.geoAddress?.length > 0)) {
                ux.el.find(`[data-gapi=geo]`).each( (i, el) => {
                    let field = $(el);

                    if (field.attr('_last')) {
                        field.val('').attr('_last', '');
                    }
                });
            }

            ux.el.find("[data-filter], [data-autocomplete]").trigger('change');
        });

    w.sub('site-config-ready', () => {
        const site = shazamme.bag('site-config');

        if (site?.configuration?.jobLocalization || site?.configuration?.jobFieldMap) {
            shazamme.site().then( s => {
                Collection.jobResults = {
                    path: `/job-results/${s.siteID}`,
                    useCache: true,
                    isExternal: true,
                    lang: site?.configuration?.jobLocalization && data.locale,
                    fieldMap: site?.configuration?.jobFieldMap,
                }

                allJobsCache = null; // invalidate cache — collection endpoint changed
                fetchValues().catch( e => console.warn('[job-search] refresh failed', e) );
            });
        }
    })

    return shazamme.site().then( s => {
        Collection.jobResults = {
            path: `/job-results/${s.siteID}`,
            useCache: true,
            isExternal: true,
        }

        return Promise.resolve({ fetchValues, })
    });
}

// Fail-safe: if the SDK or the option fetch never completes, the FOUC hide must still
// lift — a blank widget is worse than a brief flash of the unpopulated search bar.
setTimeout( () => ux.reveal(), 5000 );

Promise.all([
    ux.loadScript('https://cdn.jsdelivr.net/npm/fuse.js@6.4.0').then(),
    ux.loadScript('https://sdk.shazamme.io/js/shazamme-1.0.3.min.js'),
])
    .then( () => shazamme.ready((data.inEditor && data.config.debugSiteID) || data.siteId, data.page) )
    .then( () => (data.config.googleApiKey && data.config.showGeoSearch && shazamme.gapi(data.config.googleApiKey).maps(['places'])) || Promise.resolve() )
    .then( () => {
        main(shazamme.register('job-search', data))
            .then( w => w.fetchValues() )
            .then( () => {
                // Apply initial sub-category lock on page load
                ux.el.find('[data-filter=roleID], [data-filter=subCategory]').addClass('subcategory-disabled').prop('disabled', true);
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

                ux.el.find("[data-filter], [data-autocomplete]").trigger('change');
            })
            .then( () => ux.reveal() )
            .catch( e => { console.warn('[job-search] boot failed', e); ux.reveal(); } );
    })
    .catch( e => { console.warn('[job-search] boot failed', e); ux.reveal(); } );
