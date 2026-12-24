document.addEventListener('DOMContentLoaded', () => {

    // Ambient scenes follow system preferences without playback controls.
    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motionScenes = document.querySelectorAll('[data-motion-scene]');

    // Ignore the previous version's saved pause setting: there is no longer a
    // playback button, so returning visitors must not get stuck in that state.
    const motionIsPaused = () => reducedMotion.matches;
    const finishCounters = () => {
        document.querySelectorAll('.stat-num').forEach(stat => {
            stat.textContent = stat.dataset.target;
        });
    };

    const syncMotion = () => {
        const paused = motionIsPaused();
        root.classList.toggle('motion-paused', paused);
        if (paused) {
            document.querySelectorAll('.scroll-reveal').forEach(el => el.classList.add('active'));
            finishCounters();
        }
    };

    reducedMotion.addEventListener('change', syncMotion);
    syncMotion();

    const syncPageVisibility = () => root.classList.toggle('page-hidden', document.hidden);
    document.addEventListener('visibilitychange', syncPageVisibility);
    syncPageVisibility();

    if ('IntersectionObserver' in window) {
        const motionObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                entry.target.querySelectorAll('[data-motion]').forEach(layer => {
                    layer.classList.toggle('is-in-view', entry.isIntersecting);
                });
            });
        }, { threshold: 0 });
        // Observe the stable scene boundary, not its moving/oversized layers.
        motionScenes.forEach(scene => motionObserver.observe(scene));
        root.classList.add('motion-ready');
    }

    const syncOverlayState = () => {
        const hasOverlay = !!document.querySelector('.mobile-drawer.open, .lightbox-modal.open, .modal-overlay.open');
        document.body.classList.toggle('no-scroll', hasOverlay);
        root.classList.toggle('overlay-open', hasOverlay);
    };

    // 1. Sticky Header scroll styling
    const header = document.getElementById('main-header');
    
    const handleScroll = () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    };
    
    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check

    // 2. Mobile Drawer Navigation toggle
    const mobileToggle = document.getElementById('mobile-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');
    const drawerLinks = document.querySelectorAll('.drawer-link');

    const setDrawerOpen = (open) => {
        mobileToggle.classList.toggle('open', open);
        mobileDrawer.classList.toggle('open', open);
        mobileDrawer.inert = !open;
        mobileToggle.setAttribute('aria-expanded', String(open));
        mobileToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
        syncOverlayState();
    };

    mobileToggle.addEventListener('click', () => setDrawerOpen(!mobileDrawer.classList.contains('open')));

    window.matchMedia('(min-width: 769px)').addEventListener('change', event => {
        if (event.matches) setDrawerOpen(false);
    });

    drawerLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (mobileDrawer.classList.contains('open')) {
                setDrawerOpen(false);
            }
        });
    });

    // 3. Scroll spy - active menu links highlighting
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-menu a');

    const updateActiveNavLink = () => {
        let currentSectionId = '';
        const scrollPosition = window.scrollY + 150; // offset for header

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            if (scrollPosition >= sectionTop && scrollPosition < (sectionTop + sectionHeight)) {
                currentSectionId = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${currentSectionId}`) {
                link.classList.add('active');
            }
        });
    };

    window.addEventListener('scroll', updateActiveNavLink);

    // 4. Scroll Reveal Animations (Intersection Observer)
    const revealElements = document.querySelectorAll('.scroll-reveal');
    
    const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                
                // If it contains a stat card, trigger count up
                const stats = entry.target.querySelectorAll('.stat-num');
                if (stats.length > 0) {
                    stats.forEach(stat => animateValue(stat));
                }
                
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -50px 0px'
    }) : null;

    if (revealObserver && !motionIsPaused()) {
        root.classList.add('reveal-ready');
        revealElements.forEach(el => revealObserver.observe(el));
    } else {
        revealElements.forEach(el => el.classList.add('active'));
        finishCounters();
    }

    // 5. Stat Counter Ticking Animation
    function animateValue(obj) {
        const start = 0;
        const end = parseInt(obj.getAttribute('data-target'), 10);
        const duration = 1500; // ms
        let startTimestamp = null;
        
        const step = (timestamp) => {
            if (motionIsPaused() || document.hidden) {
                obj.textContent = end;
                return;
            }
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            } else {
                obj.innerHTML = end;
            }
        };
        
        window.requestAnimationFrame(step);
    }

    // 6. FAQ Accordion toggle
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach((item, index) => {
        const questionButton = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        answer.id = `faq-answer-${index + 1}`;
        questionButton.setAttribute('aria-controls', answer.id);
        questionButton.setAttribute('aria-expanded', 'false');
        questionButton.addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            
            // Close all items
            faqItems.forEach(otherItem => {
                otherItem.classList.remove('active');
                otherItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
            });
            
            // Toggle clicked item
            if (!isActive) {
                item.classList.add('active');
                questionButton.setAttribute('aria-expanded', 'true');
            }
        });
    });

    // 7. Franchise inquiries
    const form = document.getElementById('franchise-form');
    const submitBtn = form.querySelector('.btn-submit');
    const successModal = document.getElementById('success-modal');
    const modalCloseBtn = document.getElementById('modal-close-btn');

    // Auto-format phone number input (010-XXXX-XXXX)
    const phoneInput = document.getElementById('userphone');
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            let val = e.target.value.replace(/[^0-9]/g, '');
            if (val.length > 3 && val.length <= 7) {
                val = val.substr(0, 3) + '-' + val.substr(3);
            } else if (val.length > 7) {
                val = val.substr(0, 3) + '-' + val.substr(3, 4) + '-' + val.substr(7, 4);
            }
            e.target.value = val;
        });
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (submitBtn.disabled) return;

        const fields = new FormData(form);
        const inquiry = {
            site: 'hairlove',
            name: fields.get('username').trim(),
            phone: fields.get('userphone').trim(),
            location: fields.get('location').trim(),
            budget: fields.get('budget'),
            message: fields.get('message').trim(),
            consent: fields.has('privacy')
        };
        if (!inquiry.name || !inquiry.location || !inquiry.consent || inquiry.phone.replace(/\D/g, '').length < 3) {
            alert('성함과 연락처, 희망 지역, 개인정보 동의 여부를 확인해 주세요.');
            return;
        }

        const originalBtnText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '신청서 전송 중... <i class="fa-solid fa-spinner fa-spin"></i>';
        try {
            const response = await fetch('https://api.floen.co.kr/api/v1/inquiries/websites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                credentials: 'omit',
                redirect: 'error',
                signal: AbortSignal.timeout(30000),
                body: JSON.stringify(inquiry)
            });
            if (response.status === 429) {
                alert('잠시 후 다시 신청해 주세요. info@hairlove.kr로도 문의하실 수 있습니다.');
                return;
            }
            if (response.status === 422) {
                alert('성함과 연락처, 희망 지역을 확인해 주세요. info@hairlove.kr로도 문의하실 수 있습니다.');
                return;
            }
            const receipt = await response.json();
            if (response.status !== 201 || receipt?.success !== true || receipt.site !== inquiry.site) {
                throw new Error('Unconfirmed inquiry');
            }
            form.reset();
            successModal.classList.add('open');
            syncOverlayState();
        } catch {
            alert('전송 오류로 접수 여부를 확인하지 못했습니다. 입력한 내용은 유지됩니다. 잠시 후 다시 시도하거나 info@hairlove.kr로 문의해 주세요.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
        }
    });

    modalCloseBtn.addEventListener('click', () => {
        successModal.classList.remove('open');
        syncOverlayState();
    });

    // Close modal on click outside
    successModal.addEventListener('click', (e) => {
        if (e.target === successModal) {
            successModal.classList.remove('open');
            syncOverlayState();
        }
    });

    // 8. Lightbox Modal functions
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxClose = lightbox.querySelector('.lightbox-close');
    let lightboxTrigger = null;

    window.openLightbox = (imageSrc, trigger = document.activeElement) => {
        if (lightbox && lightboxImg) {
            lightboxTrigger = trigger;
            lightboxImg.src = imageSrc;
            lightboxImg.alt = trigger?.querySelector('img')?.alt || '확대 이미지';
            lightbox.classList.add('open');
            syncOverlayState();
            lightboxClose.focus();
        }
    };

    window.closeLightbox = () => {
        if (lightbox) {
            lightbox.classList.remove('open');
            syncOverlayState();
            lightboxImg.removeAttribute('src');
            lightboxTrigger?.focus({ preventScroll: true });
        }
    };

    document.querySelectorAll('[data-lightbox]').forEach(button => {
        button.addEventListener('click', () => window.openLightbox(button.dataset.lightbox, button));
    });
    lightboxClose.addEventListener('click', window.closeLightbox);

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            if (lightbox.classList.contains('open')) window.closeLightbox();
            if (mobileDrawer.classList.contains('open')) {
                setDrawerOpen(false);
                mobileToggle.focus();
            }
        }
        if (event.key === 'Tab' && lightbox.classList.contains('open')) {
            event.preventDefault();
            lightboxClose.focus();
        } else if (event.key === 'Tab' && mobileDrawer.classList.contains('open')) {
            const lastLink = mobileDrawer.querySelector('.btn-drawer-cta');
            if (event.shiftKey && document.activeElement === mobileToggle) {
                event.preventDefault();
                lastLink.focus();
            } else if (!event.shiftKey && document.activeElement === lastLink) {
                event.preventDefault();
                mobileToggle.focus();
            }
        }
    });

    // Close lightbox on overlay click
    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) {
                window.closeLightbox();
            }
        });
    }

});
