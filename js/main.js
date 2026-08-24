/* =========================================================
   Macoyosh Builders — Main Script
   Canvas image-sequence hero + site interactions
   ========================================================= */

(function () {
    'use strict';

    /* =====================================================
       HERO — scroll-driven canvas image sequence
       ===================================================== */

    var FRAME_COUNT  = 75;
    var FRAME_PATH   = 'frames/frame_';
    var LERP_FACTOR  = 0.1;

    var hero        = document.getElementById('home');
    var canvas      = document.getElementById('heroCanvas');
    var ctx         = canvas.getContext('2d');
    var heroContent = document.getElementById('heroContent');
    var scrollCue   = document.getElementById('scrollCue');
    var progressBar = document.getElementById('heroProgress');
    var overlay     = document.getElementById('heroOverlay');
    var loader      = document.getElementById('heroLoader');
    var loaderFill  = document.getElementById('heroLoaderFill');
    var loaderPct   = document.getElementById('heroLoaderPct');

    var frames       = new Array(FRAME_COUNT);
    var loadedCount  = 0;
    var allLoaded    = false;
    var currentFrame = 0;
    var targetFrame  = 0;
    var lastDrawn    = -1;
    var heroInView   = true;
    var rafId        = null;

    /* --- Frame preloading ------------------------------- */

    function frameSrc(i) {
        var num = String(i + 1);
        while (num.length < 3) num = '0' + num;
        return FRAME_PATH + num + '.jpg';
    }

    function preloadFrames() {
        for (var i = 0; i < FRAME_COUNT; i++) {
            (function (idx) {
                var img = new Image();
                img.onload = function () {
                    loadedCount++;
                    var pct = Math.round((loadedCount / FRAME_COUNT) * 100);
                    loaderFill.style.width = pct + '%';
                    loaderPct.textContent = pct + '%';

                    if (loadedCount === FRAME_COUNT) {
                        allLoaded = true;
                        sizeCanvas();
                        drawFrame(0);
                        loader.classList.add('done');
                    }
                };
                img.onerror = img.onload;
                img.src = frameSrc(idx);
                frames[idx] = img;
            })(i);
        }
    }

    /* --- Canvas sizing (match CSS pixel dimensions) ----- */

    function sizeCanvas() {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = canvas.clientWidth;
        var h = canvas.clientHeight;
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width  = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            lastDrawn = -1;
        }
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            sizeCanvas();
            if (allLoaded) drawFrame(Math.round(currentFrame));
        }, 100);
    });

    /* --- Draw a frame (cover-fit) ----------------------- */

    function drawFrame(index) {
        if (index < 0) index = 0;
        if (index >= FRAME_COUNT) index = FRAME_COUNT - 1;
        if (index === lastDrawn) return;

        var img = frames[index];
        if (!img || !img.naturalWidth) return;

        var cw = canvas.width;
        var ch = canvas.height;
        var iw = img.naturalWidth;
        var ih = img.naturalHeight;

        var scale = Math.max(cw / iw, ch / ih);
        var dw = iw * scale;
        var dh = ih * scale;
        var dx = (cw - dw) * 0.5;
        var dy = (ch - dh) * 0.5;

        ctx.clearRect(0, 0, cw, ch);
        ctx.drawImage(img, dx, dy, dw, dh);
        lastDrawn = index;
    }

    /* --- Scroll progress through the hero section ------- */

    function getHeroProgress() {
        var rect = hero.getBoundingClientRect();
        var scrollable = hero.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return 0;
        var p = -rect.top / scrollable;
        if (p < 0) return 0;
        if (p > 1) return 1;
        return p;
    }

    /* --- RAF tick loop ---------------------------------- */

    function tick() {
        rafId = requestAnimationFrame(tick);

        if (!heroInView || !allLoaded) return;

        var progress = getHeroProgress();
        targetFrame  = progress * (FRAME_COUNT - 1);

        var delta = targetFrame - currentFrame;
        if (Math.abs(delta) < 0.05) {
            currentFrame = targetFrame;
        } else {
            currentFrame += delta * LERP_FACTOR;
        }

        drawFrame(Math.round(currentFrame));

        progressBar.style.width = (progress * 100) + '%';

        var contentFade  = 1 - Math.min(Math.max((progress - 0.12) / 0.25, 0), 1);
        var contentShift = Math.max(progress - 0.12, 0) * 60;
        heroContent.style.opacity   = contentFade;
        heroContent.style.transform = 'translateY(' + (-contentShift) + 'px)';

        scrollCue.style.opacity = (1 - Math.min(progress / 0.15, 1)) * 0.5;

        for (var m = 0; m < milestones.length; m++) {
            var ms     = milestones[m];
            var enter  = ms._enter;
            var leave  = ms._leave;
            var range  = leave - enter;
            var fadeIn  = range * 0.20;
            var fadeOut = range * 0.20;

            var o;
            if (progress < enter || progress > leave) {
                o = 0;
            } else if (progress < enter + fadeIn) {
                o = (progress - enter) / fadeIn;
            } else if (progress > leave - fadeOut) {
                o = (leave - progress) / fadeOut;
            } else {
                o = 1;
            }

            var shift = (1 - o) * 16;
            ms.el.style.opacity = o;
            ms.el.style.transform = 'translateY(' + shift + 'px)';
            ms.el.style.background = 'rgba(28,23,20,' + ms._bg + ')';
        }

    }

    /* --- Milestone elements ------------------------------ */

    var milestoneEls = document.querySelectorAll('.hero-milestone');
    var milestones = [];
    milestoneEls.forEach(function (el) {
        milestones.push({
            el: el,
            _enter: parseFloat(el.getAttribute('data-enter')),
            _leave: parseFloat(el.getAttribute('data-leave')),
            _bg:    parseFloat(el.getAttribute('data-bg')) || 0.35
        });
    });

    /* --- IntersectionObserver — only tick while visible -- */

    if ('IntersectionObserver' in window) {
        var heroObs = new IntersectionObserver(function (entries) {
            heroInView = entries[0].isIntersecting;
        }, { threshold: 0 });
        heroObs.observe(hero);
    }

    /* --- Boot ------------------------------------------- */

    preloadFrames();
    rafId = requestAnimationFrame(tick);


    /* =====================================================
       SITE-WIDE INTERACTIONS
       ===================================================== */

    /* --- Navbar scroll behaviour ------------------------ */
    var nav = document.getElementById('mainNav');

    function onScroll() {
        nav.classList.toggle('scrolled', window.scrollY > 60);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* --- Mobile menu toggle ----------------------------- */
    var toggle = document.getElementById('navToggle');
    var links  = document.getElementById('navLinks');

    toggle.addEventListener('click', function () {
        toggle.classList.toggle('open');
        links.classList.toggle('open');
        document.body.style.overflow = links.classList.contains('open') ? 'hidden' : '';
    });

    links.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
            toggle.classList.remove('open');
            links.classList.remove('open');
            document.body.style.overflow = '';
        });
    });

    /* --- Smooth scroll for anchor links ----------------- */
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            var target = document.querySelector(this.getAttribute('href'));
            if (!target) return;
            e.preventDefault();
            var offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 80;
            var top = target.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top: top, behavior: 'smooth' });
        });
    });

    /* --- Scroll reveal (IntersectionObserver) ----------- */

    var STAGGER_DELAY = 120;
    var isMobile = window.matchMedia('(max-width: 768px)').matches;
    if (isMobile) STAGGER_DELAY = 80;

    /* Stagger containers — observe the parent, reveal children in sequence */
    var staggerParents = document.querySelectorAll('[data-stagger]');

    if ('IntersectionObserver' in window) {

        var staggerObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var children = entry.target.querySelectorAll('.reveal');
                children.forEach(function (child, i) {
                    var delay = i * STAGGER_DELAY;
                    child.style.transitionDelay = delay + 'ms';
                    child.classList.add('visible');
                    (function (el, d) {
                        setTimeout(function () { el.style.transitionDelay = ''; }, d + 1000);
                    })(child, delay);
                });
                staggerObs.unobserve(entry.target);
            });
        }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

        staggerParents.forEach(function (el) {
            staggerObs.observe(el);
        });

        /* Standard reveals — elements NOT inside a stagger parent */
        var soloReveals = document.querySelectorAll('.reveal');
        var revealObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    revealObs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

        soloReveals.forEach(function (el) {
            if (!el.closest('[data-stagger]')) {
                revealObs.observe(el);
            }
        });

    } else {
        document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('visible'); });
    }

    /* --- FAQ accordion ---------------------------------- */
    document.querySelectorAll('.faq-q').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var expanded = this.getAttribute('aria-expanded') === 'true';
            var answer = this.nextElementSibling;

            document.querySelectorAll('.faq-q').forEach(function (other) {
                if (other !== btn) {
                    other.setAttribute('aria-expanded', 'false');
                    other.nextElementSibling.style.maxHeight = null;
                }
            });

            this.setAttribute('aria-expanded', String(!expanded));
            if (!expanded) {
                answer.style.maxHeight = answer.scrollHeight + 'px';
            } else {
                answer.style.maxHeight = null;
            }
        });
    });

    /* --- Method accordion -------------------------------- */
    document.querySelectorAll('.method-q').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var expanded = this.getAttribute('aria-expanded') === 'true';
            var answer = this.nextElementSibling;
            var parent = this.closest('.method-accordion');

            parent.querySelectorAll('.method-q').forEach(function (other) {
                if (other !== btn) {
                    other.setAttribute('aria-expanded', 'false');
                    other.nextElementSibling.style.maxHeight = null;
                }
            });

            this.setAttribute('aria-expanded', String(!expanded));
            if (!expanded) {
                answer.style.maxHeight = answer.scrollHeight + 'px';
            } else {
                answer.style.maxHeight = null;
            }
        });
    });

    /* --- Expand All toggle (Building Methods) ----------- */
    var expandAllBtn = document.getElementById('methodsExpandAll');
    if (expandAllBtn) {
        expandAllBtn.addEventListener('click', function () {
            var allBtns = document.querySelectorAll('.method-accordion .method-q');
            var isExpanded = this.getAttribute('aria-pressed') === 'true';
            var newState = !isExpanded;

            allBtns.forEach(function (btn) {
                var answer = btn.nextElementSibling;
                btn.setAttribute('aria-expanded', String(newState));
                if (newState) {
                    answer.style.maxHeight = answer.scrollHeight + 'px';
                } else {
                    answer.style.maxHeight = null;
                }
            });

            this.setAttribute('aria-pressed', String(newState));
            this.textContent = newState ? '− Collapse All' : '+ Expand All';
        });
    }

    /* --- Gallery lightbox ------------------------------- */
    var lightbox = document.getElementById('lightbox');
    var lbImg = document.getElementById('lbImg');
    var lbCaption = document.getElementById('lbCaption');
    var galleryCells = document.querySelectorAll('.gallery-cell');
    var lbItems = [];
    var lbIndex = 0;

    galleryCells.forEach(function (cell) {
        var img = cell.querySelector('img');
        var ph = cell.querySelector('.gallery-ph');
        var caption = cell.getAttribute('data-caption') || '';

        if (img) {
            lbItems.push({ src: img.src, caption: caption });
        } else if (ph) {
            lbItems.push({ src: null, caption: caption });
        }
    });

    function openLightbox(index) {
        if (!lbItems[index] || !lbItems[index].src) return;
        lbIndex = index;
        lbImg.src = lbItems[index].src;
        lbImg.alt = lbItems[index].caption;
        lbCaption.textContent = lbItems[index].caption;
        lightbox.classList.add('active');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
        lightbox.classList.remove('active');
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    function lbNav(dir) {
        var next = lbIndex + dir;
        while (next >= 0 && next < lbItems.length && !lbItems[next].src) {
            next += dir;
        }
        if (next >= 0 && next < lbItems.length && lbItems[next].src) {
            openLightbox(next);
        }
    }

    galleryCells.forEach(function (cell, i) {
        cell.addEventListener('click', function () { openLightbox(i); });
    });

    document.querySelector('.lb-close').addEventListener('click', closeLightbox);
    document.querySelector('.lb-prev').addEventListener('click', function () { lbNav(-1); });
    document.querySelector('.lb-next').addEventListener('click', function () { lbNav(1); });

    lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
        if (!lightbox.classList.contains('active')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') lbNav(-1);
        if (e.key === 'ArrowRight') lbNav(1);
    });

    /* --- Contact form (FormSubmit) ----------------------- */
    var form = document.getElementById('contactForm');

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        var name = form.querySelector('[name="name"]').value.trim();
        var email = form.querySelector('[name="email"]').value.trim();

        if (!name || !email) {
            alert('Please provide your name and email.');
            return;
        }

        var btn = form.querySelector('.btn--submit');
        var original = btn.textContent;
        btn.textContent = 'Sending…';
        btn.disabled = true;
        btn.style.opacity = '.6';

        var payload = {
            name: name,
            email: email,
            phone: form.querySelector('[name="phone"]').value.trim(),
            message: form.querySelector('[name="message"]').value.trim(),
            _subject: form.querySelector('[name="_subject"]').value,
            _template: form.querySelector('[name="_template"]').value
        };

        fetch('https://formsubmit.co/ajax/michelle.builder@gmail.com', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(payload)
        })
            .then(function (response) {
                if (!response.ok) throw new Error('Submission failed');
                btn.textContent = 'Thank you — we will be in touch.';
                setTimeout(function () {
                    btn.textContent = original;
                    btn.disabled = false;
                    btn.style.opacity = '';
                    form.reset();
                }, 4000);
            })
            .catch(function () {
                btn.textContent = 'Something went wrong — please try again.';
                setTimeout(function () {
                    btn.textContent = original;
                    btn.disabled = false;
                    btn.style.opacity = '';
                }, 4000);
            });
    });

})();
