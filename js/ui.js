import { SITE_CONFIG } from './config.js';

/**
 * Gestione header sticky e drawer mobile accessibile.
 */
export function initHeader() {
  const header = document.querySelector('.site-header');
  const toggleBtn = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  if (header) {
    let isScrolled = false;
    let rafPending = false;

    const syncScrollState = () => {
      rafPending = false;
      const nextScrolled = window.scrollY > 12;
      if (nextScrolled !== isScrolled) {
        isScrolled = nextScrolled;
        header.classList.toggle('is-scrolled', isScrolled);
      }
    };

    syncScrollState();
    window.addEventListener(
      'scroll',
      () => {
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(syncScrollState);
      },
      { passive: true }
    );
  }

  if (!toggleBtn || !mobileNav) return;

  let isMenuOpen = toggleBtn.getAttribute('aria-expanded') === 'true';

  const setMenuOpen = (isOpen, { restoreFocus = false } = {}) => {
    isMenuOpen = isOpen;
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    toggleBtn.setAttribute(
      'aria-label',
      isOpen ? 'Chiudi menu di navigazione' : 'Apri menu di navigazione'
    );
    mobileNav.hidden = !isOpen;
    if (!isOpen && restoreFocus) {
      toggleBtn.focus();
    }
  };

  toggleBtn.addEventListener('click', () => {
    setMenuOpen(!isMenuOpen);
  });

  mobileNav.addEventListener(
    'click',
    (event) => {
      if (event.target.closest('a[href]')) {
        setMenuOpen(false);
      }
    },
    { capture: true }
  );

  document.addEventListener('keydown', (event) => {
    if (isMenuOpen && event.key === 'Escape') {
      setMenuOpen(false, { restoreFocus: true });
    }
  });

  document.addEventListener('click', (event) => {
    if (!isMenuOpen) return;
    if (header && !header.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  const desktopQuery = window.matchMedia(
    `(min-width: ${SITE_CONFIG.desktopBreakpointPx}px)`
  );
  const handleBreakpointChange = (event) => {
    if (event.matches && isMenuOpen) {
      setMenuOpen(false);
    }
  };
  desktopQuery.addEventListener('change', handleBreakpointChange);
}

/**
 * Selettore tab accessibile (WAI-ARIA Tabs) per i benchmark PMI nella sezione #dati,
 * con pillola scorrevole fluida e transizione direzionale dei pannelli/barre.
 */
export function initBenchmarkTabs() {
  const tablist = document.querySelector('.benchmark-tabs');
  if (!tablist) return;

  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return;

  const indicator = document.createElement('span');
  indicator.className = 'benchmark-tab-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  tablist.prepend(indicator);

  let activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true')
  );

  const syncIndicator = (targetTab, { animate = false } = {}) => {
    if (!targetTab) return;
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = targetTab;
    if (!offsetWidth || !offsetHeight) return;

    tablist.classList.toggle('is-indicator-animated', animate);
    indicator.style.width = `${offsetWidth}px`;
    indicator.style.height = `${offsetHeight}px`;
    indicator.style.transform = `translate3d(${offsetLeft}px, ${offsetTop}px, 0)`;
    tablist.classList.add('is-indicator-ready');
  };

  const activateTab = (targetTab, { moveFocus = false } = {}) => {
    const nextIndex = tabs.indexOf(targetTab);
    if (nextIndex === -1) return;

    const isSameTab = nextIndex === activeIndex;
    const enterClass = nextIndex >= activeIndex ? 'is-entering-right' : 'is-entering-left';
    activeIndex = nextIndex;

    tabs.forEach((tab) => {
      const isSelected = tab === targetTab;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.setAttribute('tabindex', isSelected ? '0' : '-1');

      const panelId = tab.getAttribute('aria-controls');
      if (!panelId) return;
      const panel = document.getElementById(panelId);
      if (!panel) return;

      panel.classList.remove('is-entering-right', 'is-entering-left');
      panel.hidden = !isSelected;

      if (isSelected && !isSameTab) {
        void panel.offsetWidth;
        panel.classList.add(enterClass);
      }
    });

    syncIndicator(targetTab, { animate: true });

    if (moveFocus) {
      targetTab.focus();
    }
  };

  // Posizionamento iniziale della pillola (e riallineamento su font/resize)
  syncIndicator(tabs[activeIndex], { animate: false });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncIndicator(tabs[activeIndex], { animate: false }));
  }

  let resizeRaf = 0;
  const handleResize = () => {
    if (resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = 0;
      syncIndicator(tabs[activeIndex], { animate: false });
    });
  };

  if (typeof window.ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(handleResize);
    ro.observe(tablist);
  } else {
    window.addEventListener('resize', handleResize, { passive: true });
  }

  tablist.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || !tablist.contains(tab)) return;
    activateTab(tab);
  });

  tablist.addEventListener('keydown', (event) => {
    const currentTab = event.target.closest('[role="tab"]');
    if (!currentTab || !tablist.contains(currentTab)) return;

    const currentIndex = tabs.indexOf(currentTab);
    if (currentIndex === -1) return;

    let nextIndex = -1;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      activateTab(tabs[nextIndex], { moveFocus: true });
    }
  });
}

/**
 * Accordion FAQ accessibile con aria-expanded, attributo hidden e delega eventi.
 */
export function initFaq() {
  const faqList = document.querySelector('.faq-list');
  if (!faqList) return;

  faqList.addEventListener('click', (event) => {
    const trigger = event.target.closest('.faq-trigger');
    if (!trigger) return;

    const panelId = trigger.getAttribute('aria-controls');
    if (!panelId) return;

    const panel = document.getElementById(panelId);
    if (!panel) return;

    const nextExpanded = trigger.getAttribute('aria-expanded') !== 'true';
    trigger.setAttribute('aria-expanded', String(nextExpanded));
    panel.hidden = !nextExpanded;
  });
}

/**
 * Collegamento CTA pacchetti/servizi -> pre-selezione #subject e focus form.
 */
export function initPackageSelectors() {
  const selectors = document.querySelectorAll('[data-select-package]');
  const subjectField = document.getElementById('subject');
  const nameField = document.getElementById('name');
  const contactSection = document.getElementById('contatti');

  if (!selectors.length || !subjectField) return;

  const validPackages = new Set(Array.from(subjectField.options, (opt) => opt.value));
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let highlightTimer = null;

  selectors.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      const packageValue = trigger.getAttribute('data-select-package');
      if (!packageValue) return;

      if (validPackages.has(packageValue)) {
        subjectField.value = packageValue;
        subjectField.dispatchEvent(new Event('change', { bubbles: true }));

        subjectField.classList.remove('is-highlighted');
        // Forza reflow per riavviare la transizione se cliccato ripetutamente
        void subjectField.offsetWidth;
        subjectField.classList.add('is-highlighted');

        if (highlightTimer) window.clearTimeout(highlightTimer);
        highlightTimer = window.setTimeout(() => {
          subjectField.classList.remove('is-highlighted');
        }, 1600);
      }

      if (contactSection) {
        event.preventDefault();
        const reducedMotion = reducedMotionQuery.matches;
        contactSection.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });

        const targetFocus = nameField && !nameField.value.trim() ? nameField : subjectField;
        window.setTimeout(() => {
          targetFocus.focus({ preventScroll: true });
        }, reducedMotion ? 0 : 280);
      }
    });
  });
}

/**
 * Scroll reveal progressivo e sicuro:
 * attivo solo con IntersectionObserver e senza prefers-reduced-motion.
 */
export function initReveal() {
  const elements = Array.from(document.querySelectorAll('[data-reveal]'));
  if (!elements.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || typeof window.IntersectionObserver === 'undefined') {
    return;
  }

  document.documentElement.classList.add('js-reveal');

  // Batching letture DOM prima delle scritture per evitare layout thrashing
  const viewportThreshold = window.innerHeight * 0.96;
  const initiallyVisible = [];
  const toObserve = [];

  elements.forEach((el) => {
    if (el.getBoundingClientRect().top < viewportThreshold) {
      initiallyVisible.push(el);
    } else {
      toObserve.push(el);
    }
  });

  initiallyVisible.forEach((el) => el.classList.add('is-visible'));
  if (!toObserve.length) return;

  let remaining = toObserve.length;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
        remaining -= 1;
        if (remaining <= 0) {
          observer.disconnect();
        }
      });
    },
    {
      threshold: 0.06,
      rootMargin: '0px 0px -24px 0px',
    }
  );

  toObserve.forEach((el) => observer.observe(el));
}
