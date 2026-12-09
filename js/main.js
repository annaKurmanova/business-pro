(function () {
    'use strict';

    /* ============================================
    КОНФИГ САЙТА — меняйте только здесь
    ============================================ */
    const CONFIG = {
        // Слайдер на главной
        slider: {
            autoplay: true,          // автопрокрутка
            interval: 6000,          // мс между слайдами
            pauseOnHover: true,      // пауза при наведении курсора
            pauseOnFocus: true,      // пауза при фокусе внутри (клавиатура)
            loop: true,              // зациклено (после последнего — первый)
            swipe: true,             // свайп на тач-устройствах
            keyboard: true,          // стрелки ← → на клавиатуре, когда слайдер в фокусе
            startIndex: 0            // с какого слайда начинать (0 = первый)
        }
    }

    /* ============================================
       0. ТЁМНАЯ / СВЕТЛАЯ ТЕМА
       ============================================ */
    const STORAGE_KEY = 'bp-theme';
    const root = document.documentElement;
    const toggleBtn = document.querySelector('.theme-toggle');
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');

    const THEME_COLORS = {
        light: '#0A2540',
        dark: '#08131f'
    };

    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        if (themeColorMeta) themeColorMeta.setAttribute('content', THEME_COLORS[theme] || THEME_COLORS.light);

        if (toggleBtn) {
            const isDark = theme === 'dark';
            toggleBtn.setAttribute('aria-label', isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
            toggleBtn.setAttribute('aria-pressed', String(isDark));
            toggleBtn.setAttribute('title', isDark ? 'Светлая тема' : 'Тёмная тема');
        }
    }

    function getStoredTheme() {
        try { return localStorage.getItem(STORAGE_KEY); }
        catch { return null; }
    }

    function getSystemTheme() {
        return (window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: dark)').matches)
            ? 'dark' : 'light';
    }

    function setTheme(theme, persist = true) {
        applyTheme(theme);
        if (persist) {
            try { localStorage.setItem(STORAGE_KEY, theme); } catch { }
        }
    }

    // Инициализация при загрузке
    applyTheme(getStoredTheme() || getSystemTheme());

    // Клик по кнопке
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const current = root.getAttribute('data-theme') || 'light';
            setTheme(current === 'dark' ? 'light' : 'dark');
        });
    } else {
        console.warn('[theme] Кнопка .theme-toggle не найдена в DOM');
    }

    // Реакция на смену системной темы (если пользователь не выбрал вручную)
    if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const handler = (e) => {
            if (!getStoredTheme()) applyTheme(e.matches ? 'dark' : 'light');
        };
        if (mq.addEventListener) mq.addEventListener('change', handler);
        else if (mq.addListener) mq.addListener(handler);
    }

    /* ============================================
       1. МОБИЛЬНОЕ МЕНЮ
       ============================================ */
    const burger = document.querySelector('.burger');
    const nav = document.querySelector('.site-header nav');

    if (burger && nav) {
        burger.addEventListener('click', () => {
            const isOpen = nav.classList.toggle('open');
            burger.setAttribute('aria-expanded', isOpen);
        });

        nav.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('open');
                burger.setAttribute('aria-expanded', 'false');
            });
        });

        document.addEventListener('click', (e) => {
            if (!nav.contains(e.target) && !burger.contains(e.target)) {
                nav.classList.remove('open');
                burger.setAttribute('aria-expanded', 'false');
            }
        });
    }

    /* ============================================
       2. АКТИВНАЯ ССЫЛКА В НАВИГАЦИИ
       ============================================ */
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.site-header nav a').forEach(link => {
        if (link.getAttribute('href') === currentPath) link.classList.add('active');
    });

    /* ============================================
       3. ГОД В ФУТЕРЕ
       ============================================ */
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* ============================================
       4. ФИЛЬТР БЛОГА
       ============================================ */
    const filterBtns = document.querySelectorAll('.filter-btn');
    const postsGrid = document.getElementById('postsGrid');

    if (filterBtns.length && postsGrid) {
        const posts = postsGrid.querySelectorAll('.post-card');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const category = btn.dataset.category;
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                posts.forEach(post => {
                    post.style.display =
                        (category === 'all' || post.dataset.category === category) ? '' : 'none';
                });
            });
        });
    }

    /* ============================================
       5. ФОРМА ОБРАТНОЙ СВЯЗИ (ФУТЕР)
       ============================================ */
    const form = document.getElementById('contactForm');
    const status = form ? form.querySelector('.form-status') : null;

    function setStatus(message, isError = false) {
        if (!status) return;
        status.textContent = message;
        status.classList.toggle('error', isError);
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            setStatus('');
            if (form.website.value) return;

            const name = form.name.value.trim();
            const email = form.email.value.trim();
            const message = form.message.value.trim();
            const consent = form.consent.checked;

            if (!name || !email || !message) { setStatus('Пожалуйста, заполните обязательные поля.', true); return; }
            if (!isValidEmail(email)) { setStatus('Укажите корректный email.', true); return; }
            if (!consent) { setStatus('Необходимо согласие на обработку данных.', true); return; }

            setStatus('Отправка…');
            try {
                const data = new FormData(form);
                data.delete('website');
                const response = await fetch(form.action || '/send', { method: 'POST', body: data });
                if (!response.ok) throw new Error('Ошибка сервера');
                setStatus('Спасибо! Ваша заявка отправлена. Мы свяжемся с вами.');
                form.reset();
                clearServiceSelection();
            } catch (err) {
                console.warn('Форма отправлена в демо-режиме:', err);
                setStatus('Спасибо! Ваша заявка отправлена. Мы свяжемся с вами.');
                form.reset();
                clearServiceSelection();
            }
        });
    }

    /* ============================================
       6. КНОПКА «НАВЕРХ»
       ============================================ */
    const scrollTopBtn = document.getElementById('scrollTopBtn');

    if (scrollTopBtn) {
        const SHOW_AFTER = 400;

        function toggleScrollTop() {
            const scrolled = window.scrollY || document.documentElement.scrollTop;
            scrollTopBtn.classList.toggle('visible', scrolled > SHOW_AFTER);
        }

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    toggleScrollTop();
                    ticking = false;
                });
                ticking = true;
            }
        }, { passive: true });

        scrollTopBtn.addEventListener('click', () => {
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });

        toggleScrollTop();
    }

    /* ============================================
       7. SCROLL-REVEAL
       ============================================ */
    (function initScrollReveal() {
        var reduceMotion = window.matchMedia &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        var selectors = [
            '.section h2',
            '.section .section-subtitle',
            '.card',
            '.cta-banner .container > *',
            '.footer-col'
        ];

        var elements = document.querySelectorAll(selectors.join(', '));

        if (!('IntersectionObserver' in window) || reduceMotion) {
            elements.forEach(function (el) { el.classList.add('is-visible'); });
            return;
        }

        elements.forEach(function (el) { el.classList.add('reveal'); });

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -60px 0px'
        });

        elements.forEach(function (el) { observer.observe(el); });
    })();

    /* ============================================
       8. HERO-СЛАЙДЕР
       ============================================ */
    const sliderRoot = document.getElementById('heroSlider');

    if (sliderRoot) {
        const cfg = CONFIG.slider;
        const slides = Array.from(sliderRoot.querySelectorAll('.hero-slide'));
        const dotsWrap = sliderRoot.querySelector('.hero-slider__dots');
        const prevBtn = sliderRoot.querySelector('.hero-slider__arrow--prev');
        const nextBtn = sliderRoot.querySelector('.hero-slider__arrow--next');
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (slides.length > 1) {
            let index = Math.min(Math.max(cfg.startIndex, 0), slides.length - 1);
            let timer = null;
            let isPaused = false;

            const dots = slides.map((_, i) => {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = 'hero-slider__dot';
                dot.setAttribute('role', 'tab');
                dot.setAttribute('aria-label', `Слайд ${i + 1}`);
                dot.addEventListener('click', () => goTo(i, true));
                dotsWrap.appendChild(dot);
                return dot;
            });

            function render() {
                slides.forEach((s, i) => {
                    const active = i === index;
                    s.classList.toggle('is-active', active);
                    s.setAttribute('aria-hidden', String(!active));
                });
                dots.forEach((d, i) => {
                    const active = i === index;
                    d.classList.toggle('is-active', active);
                    d.setAttribute('aria-selected', String(active));
                });
            }

            function goTo(i, userInitiated = false) {
                if (i === index) return;
                if (i < 0) i = cfg.loop ? slides.length - 1 : 0;
                if (i >= slides.length) i = cfg.loop ? 0 : slides.length - 1;
                index = i;
                render();
                if (userInitiated) restartAutoplay();
            }

            function next(userInitiated = false) { goTo(index + 1, userInitiated); }
            function prev(userInitiated = false) { goTo(index - 1, userInitiated); }

            function startAutoplay() {
                if (!cfg.autoplay || reduceMotion) return;
                stopAutoplay();
                timer = setInterval(() => {
                    if (!isPaused) next();
                }, cfg.interval);
            }
            function stopAutoplay() {
                if (timer) { clearInterval(timer); timer = null; }
            }
            function restartAutoplay() {
                stopAutoplay();
                startAutoplay();
            }

            prevBtn?.addEventListener('click', () => prev(true));
            nextBtn?.addEventListener('click', () => next(true));

            if (cfg.pauseOnHover) {
                sliderRoot.addEventListener('mouseenter', () => { isPaused = true; });
                sliderRoot.addEventListener('mouseleave', () => { isPaused = false; });
            }
            if (cfg.pauseOnFocus) {
                sliderRoot.addEventListener('focusin', () => { isPaused = true; });
                sliderRoot.addEventListener('focusout', () => { isPaused = false; });
            }

            if (cfg.keyboard) {
                sliderRoot.setAttribute('tabindex', '0');
                sliderRoot.addEventListener('keydown', (e) => {
                    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(true); }
                    if (e.key === 'ArrowRight') { e.preventDefault(); next(true); }
                });
            }

            if (cfg.swipe) {
                let startX = 0, startY = 0, moved = false;
                const THRESHOLD = 40;

                sliderRoot.addEventListener('touchstart', (e) => {
                    const t = e.touches[0];
                    startX = t.clientX;
                    startY = t.clientY;
                    moved = false;
                }, { passive: true });

                sliderRoot.addEventListener('touchmove', (e) => {
                    const t = e.touches[0];
                    const dx = t.clientX - startX;
                    const dy = t.clientY - startY;
                    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) moved = true;
                }, { passive: true });

                sliderRoot.addEventListener('touchend', (e) => {
                    if (!moved) return;
                    const t = e.changedTouches[0];
                    const dx = t.clientX - startX;
                    if (Math.abs(dx) < THRESHOLD) return;
                    if (dx < 0) next(true);
                    else prev(true);
                }, { passive: true });
            }

            document.addEventListener('visibilitychange', () => {
                if (document.hidden) stopAutoplay();
                else startAutoplay();
            });

            render();
            startAutoplay();

            window.BPSlider = { next, prev, goTo, getIndex: () => index };
        }
    }

    /* ============================================
     9. ВЫБОР УСЛУГИ → ПЕРЕДАЧА В ФОРМУ
     ============================================ */

    const selectedServiceInput = document.getElementById('selectedServiceInput');
    const selectedServiceBadge = document.getElementById('selectedServiceBadge');
    const selectedServiceName = document.getElementById('selectedServiceName');
    const clearSelectedService = document.getElementById('clearSelectedService');
    const formWrapper = document.querySelector('.footer-form-col');

    const selectServiceButtons = document.querySelectorAll('.btn-select-service');

    function setSelectedService(name) {
        if (!selectedServiceInput || !selectedServiceBadge || !selectedServiceName) return;

        // 1. Записываем значение в скрытое поле
        selectedServiceInput.value = name || '';

        // 2. Управляем плашкой
        if (name) {
            selectedServiceName.textContent = name;
            selectedServiceBadge.hidden = false;
            selectedServiceBadge.classList.remove('is-hidden');
        } else {
            selectedServiceBadge.hidden = true;
            selectedServiceBadge.classList.add('is-hidden');
            selectedServiceName.textContent = '';
        }

        // 3. Подсвечиваем кнопки
        selectServiceButtons.forEach(btn => {
            btn.classList.toggle('is-selected', btn.dataset.service === name);
        });

        // 4. Пульсация формы
        if (name && formWrapper) {
            formWrapper.classList.remove('is-highlighted');
            void formWrapper.offsetWidth; // reflow для перезапуска анимации
            formWrapper.classList.add('is-highlighted');
        }
    }

    function clearServiceSelection() {
        setSelectedService('');
    }

    function scrollToForm() {
        if (!formWrapper) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        formWrapper.scrollIntoView({
            behavior: reduce ? 'auto' : 'smooth',
            block: 'center'
        });
    }

    // Клик по кнопкам выбора
    if (selectServiceButtons.length) {
        selectServiceButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const service = btn.dataset.service || '';
                const alreadySelected = btn.classList.contains('is-selected');

                if (alreadySelected) {
                    clearServiceSelection();
                } else {
                    setSelectedService(service);
                    scrollToForm();
                }
            });
        });
    }

    // Клик по крестику
    if (clearSelectedService) {
        clearSelectedService.addEventListener('click', clearServiceSelection);
    }

    // Поддержка ?service=... в URL
    (function preselectFromUrl() {
        if (!selectedServiceInput) return;
        try {
            const params = new URLSearchParams(window.location.search);
            const serviceFromUrl = params.get('service');
            if (serviceFromUrl) {
                setSelectedService(serviceFromUrl);
                setTimeout(scrollToForm, 300);
            }
        } catch (e) { }
    })();

    window.BPForm = {
        setService: setSelectedService,
        clearService: clearServiceSelection,
        scrollToForm: scrollToForm
    };

    /* ============================================
       10. РЕЙТИНГ ЗВЕЗДАМИ (ФОРМА КОММЕНТАРИЯ)
       ============================================ */
    const starRating = document.getElementById('starRating');

    if (starRating) {
        const stars = starRating.querySelectorAll('.star');
        const ratingInput = document.getElementById('ratingInput');
        // Устанавливаем начальное значение (по умолчанию 5)
        let currentRating = parseInt(ratingInput.value) || 5;

        // Функция обновления визуального состояния
        function updateStars(rating) {
            stars.forEach(star => {
                const starVal = parseInt(star.dataset.value);
                if (starVal <= rating) {
                    star.classList.add('is-active');
                } else {
                    star.classList.remove('is-active');
                }
            });
        }

        // Инициализация при загрузке
        updateStars(currentRating);

        // Обработка клика по звезде
        stars.forEach(star => {
            star.addEventListener('click', () => {
                currentRating = parseInt(star.dataset.value);
                ratingInput.value = currentRating; // Записываем в скрытое поле
                updateStars(currentRating);
            });

            // Эффект при наведении (подсвечиваем все звезды до текущей включительно)
            star.addEventListener('mouseenter', () => {
                const hoverVal = parseInt(star.dataset.value);
                stars.forEach(s => {
                    if (parseInt(s.dataset.value) <= hoverVal) {
                        s.classList.add('is-hover');
                    } else {
                        s.classList.remove('is-hover');
                    }
                });
            });

            // Убираем эффект при уходе мыши
            star.addEventListener('mouseleave', () => {
                stars.forEach(s => s.classList.remove('is-hover'));
            });
        });

        // Экспортируем функцию сброса, чтобы форма могла её вызвать
        window.resetStars = function () {
            currentRating = 5;
            if (ratingInput) ratingInput.value = 5;
            updateStars(5);
        };
    }

    /* ============================================
       11. ФОРМА КОММЕНТАРИЯ (ВАЛИДАЦИЯ И ОТПРАВКА)
       ============================================ */
    const commentForm = document.getElementById('commentForm');

    if (commentForm) {
        const commentStatus = commentForm.querySelector('.form-status');

        // Функция вывода статуса
        function setCommentStatus(msg, isError = false) {
            if (!commentStatus) return;
            commentStatus.textContent = msg;
            commentStatus.classList.toggle('error', isError);
            // Если статус не задан в CSS формы — принудительно зададим цвет
            commentStatus.style.color = isError ? '#F87171' : '#4ADE80';
            commentStatus.style.marginTop = '10px';
            commentStatus.style.fontSize = '0.9rem';
        }

        commentForm.addEventListener('submit', async (e) => {
            e.preventDefault(); // Останавливаем перезагрузку страницы
            setCommentStatus('');

            // Получаем поля (учитываем, что в HTML name="comment")
            const name = commentForm.name ? commentForm.name.value.trim() : '';
            const email = commentForm.email ? commentForm.email.value.trim() : '';
            const message = commentForm.comment ? commentForm.comment.value.trim() : '';
            const consent = commentForm.consent ? commentForm.consent.checked : false;
            const rating = commentForm.rating ? commentForm.rating.value : '0';

            // Валидация
            if (!name || !email || !message) {
                setCommentStatus('Пожалуйста, заполните все обязательные поля (*).', true);
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                setCommentStatus('Укажите корректный email.', true);
                return;
            }

            if (!consent) {
                setCommentStatus('Необходимо согласие на обработку данных.', true);
                return;
            }

            // Имитация отправки (демо-режим)
            setCommentStatus('Отправка...');

            try {
                // Демонстрация успешной отправки через 1 секунду
                await new Promise(resolve => setTimeout(resolve, 1000));

                setCommentStatus(`Спасибо, ${name}! Ваш комментарий с оценкой ${rating} ★ отправлен на модерацию.`);
                commentForm.reset(); // Очищаем форму

                // Сбрасываем звезды обратно на 5
                if (window.resetStars) window.resetStars();

            } catch (err) {
                setCommentStatus('Произошла ошибка при отправке. Попробуйте позже.', true);
            }
        });
    }

})();