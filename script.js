(() => {
  'use strict';

  const reducedMotionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  const supportsCssScrollProgress =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: scroll()');

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function normalizePath(path) {
    const clean = (path || '/').replace(/\/+$/, '') || '/';
    if (clean === '/index.html') return '/';
    if (clean === '/store.html') return '/store';
    if (clean === '/attendance-reconciliation-guide.html') return '/attendance-reconciliation-guide';
    return clean;
  }

  function parseHref(href) {
    if (!href) return { pathname: '', hash: '', search: '' };
    const hashIdx = href.indexOf('#');
    const beforeHash = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
    const hashPart = hashIdx >= 0 ? href.slice(hashIdx) : '';
    const queryIdx = beforeHash.indexOf('?');
    const pathPart = queryIdx >= 0 ? beforeHash.slice(0, queryIdx) : beforeHash;
    const searchPart = queryIdx >= 0 ? beforeHash.slice(queryIdx + 1) : '';
    return {
      pathname: normalizePath(pathPart || window.location.pathname),
      hash: hashPart,
      search: searchPart
    };
  }

  function getCombinedQueryParams() {
    const params = new URLSearchParams(window.location.search || '');
    const hash = window.location.hash || '';
    const queryIdx = hash.indexOf('?');
    if (queryIdx !== -1) {
      const hashParams = new URLSearchParams(hash.slice(queryIdx + 1));
      hashParams.forEach((val, key) => {
        if (!params.has(key)) {
          params.set(key, val);
        }
      });
    }
    return params;
  }

  function cloneChildNodes(el) {
    return Array.from(el.childNodes, (node) => node.cloneNode(true));
  }

  function restoreChildNodes(el, savedNodes) {
    el.replaceChildren(...savedNodes.map((node) => node.cloneNode(true)));
  }

  /* ==========================================================================
     1. SCROLL PROGRESS & NAVIGATION ACTIVE STATE
     ========================================================================== */
  function initScrollAndNav() {
    const progressBar = document.getElementById('scroll-progress');
    const header = document.querySelector('.site-header');
    const navLinks = Array.from(document.querySelectorAll('.site-nav a, .drawer-nav a'));
    const currentPath = normalizePath(window.location.pathname);
    const sectionIds = ['apify-tools', 'process', 'services', 'track-record'];
    const sections = [];
    const intersectingMap = {};
    let activeSectionId = '';
    let rafPending = false;

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        sections.push({ id, el });
      }
    });

    function applyNavActiveState() {
      navLinks.forEach((link) => {
        const parsed = parseHref(link.getAttribute('href'));
        let isMatch = false;

        if (currentPath === '/store') {
          isMatch = parsed.pathname === '/store';
          if (isMatch) {
            link.setAttribute('aria-current', 'page');
          } else {
            link.removeAttribute('aria-current');
          }
        } else if (currentPath === '/attendance-reconciliation-guide') {
          isMatch = parsed.pathname === '/attendance-reconciliation-guide';
          if (isMatch) {
            link.setAttribute('aria-current', 'page');
          } else {
            link.removeAttribute('aria-current');
          }
        } else if (currentPath === '/') {
          link.removeAttribute('aria-current');
          if (parsed.pathname === '/' && parsed.hash && activeSectionId) {
            isMatch = parsed.hash === '#' + activeSectionId;
          }
        } else {
          link.removeAttribute('aria-current');
        }

        link.classList.toggle('is-active', isMatch);
      });
    }

    function pickActiveSectionFromRects() {
      const viewportH = window.innerHeight || document.documentElement.clientHeight || 800;
      let bestId = '';
      let bestVisible = 0;

      sections.forEach((item) => {
        const rect = item.el.getBoundingClientRect();
        const top = Math.max(rect.top, 72);
        const bottom = Math.min(rect.bottom, viewportH * 0.85);
        const visible = Math.max(0, bottom - top);
        if (visible > bestVisible) {
          bestVisible = visible;
          bestId = item.id;
        }
      });

      return bestId;
    }

    function updateScrollMetrics() {
      rafPending = false;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;

      if (progressBar && (!supportsCssScrollProgress || prefersReducedMotion())) {
        const maxScroll = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scale = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
        const scaleVal = scale === 0 ? '0' : scale === 1 ? '1' : scale.toFixed(4);
        progressBar.style.setProperty('--scroll-scale', scaleVal);
      }

      if (header) {
        header.classList.toggle('is-scrolled', scrollTop > 8);
      }

      if (currentPath === '/' && sections.length && typeof IntersectionObserver === 'undefined') {
        const nextId = pickActiveSectionFromRects();
        if (nextId !== activeSectionId) {
          activeSectionId = nextId;
          applyNavActiveState();
        }
      }
    }

    function scheduleScrollUpdate() {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateScrollMetrics);
      }
    }

    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', scheduleScrollUpdate, { passive: true });

    if (currentPath === '/' && sections.length && typeof IntersectionObserver !== 'undefined') {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            intersectingMap[entry.target.id] = entry.isIntersecting
              ? entry.intersectionRatio || 0.01
              : 0;
          });

          let bestId = '';
          let bestRatio = 0;
          sectionIds.forEach((id) => {
            const ratio = intersectingMap[id] || 0;
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestId = id;
            }
          });

          if (!bestId) {
            bestId = pickActiveSectionFromRects();
          }

          if (bestId !== activeSectionId) {
            activeSectionId = bestId;
            applyNavActiveState();
          }
        },
        {
          rootMargin: '-72px 0px -25% 0px',
          threshold: [0, 0.1, 0.25, 0.5]
        }
      );

      sections.forEach((item) => {
        navObserver.observe(item.el);
      });
    }

    if (currentPath === '/' && sections.length && typeof IntersectionObserver === 'undefined') {
      activeSectionId = pickActiveSectionFromRects();
    }

    applyNavActiveState();
    scheduleScrollUpdate();
  }

  /* ==========================================================================
     2. NATIVE <dialog> MOBILE NAVIGATION DRAWER
     ========================================================================== */
  function initMobileDrawer() {
    const menuBtn = document.getElementById('mobile-menu-btn');
    const drawer = document.getElementById('mobile-menu');
    if (!menuBtn || !drawer) return;

    const closeBtn = document.getElementById('drawer-close');
    const dismissLinks = drawer.querySelectorAll('.drawer-nav a, .drawer-foot a, .drawer-head a');

    function openDrawer() {
      if (drawer.open) return;
      if (typeof drawer.showModal === 'function') {
        drawer.showModal();
      } else {
        drawer.setAttribute('open', '');
      }
      menuBtn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('is-drawer-open');
      if (closeBtn) {
        closeBtn.focus();
      }
    }

    function closeDrawer(reason = 'dismiss') {
      if (!drawer.open) return;
      if (typeof drawer.close === 'function') {
        drawer.close(reason);
      } else {
        drawer.removeAttribute('open');
        handleDrawerClosed(reason);
      }
    }

    function handleDrawerClosed(reason) {
      menuBtn.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('is-drawer-open');
      if (reason !== 'nav-link' && reason !== 'desktop') {
        menuBtn.focus();
      }
    }

    menuBtn.addEventListener('click', () => {
      if (drawer.open) {
        closeDrawer('toggle');
      } else {
        openDrawer();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => closeDrawer('close-btn'));
    }

    // Light-dismiss fallback when clicking the backdrop outside .drawer-panel.
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) {
        closeDrawer('backdrop');
      }
    });

    dismissLinks.forEach((link) => {
      link.addEventListener('click', () => closeDrawer('nav-link'));
    });

    drawer.addEventListener('close', () => {
      handleDrawerClosed(drawer.returnValue || 'escape');
    });

    if (typeof window.matchMedia === 'function') {
      const desktopMq = window.matchMedia('(min-width: 1024px)');
      desktopMq.addEventListener('change', (e) => {
        if (e.matches && drawer.open) {
          closeDrawer('desktop');
        }
      });
    }
  }

  /* ==========================================================================
     3. POWER QUERY WORKFLOW SIMULATOR
     ========================================================================== */
  function initSimulator() {
    const slider = document.getElementById('sim-rows');
    const rowsOutput = document.getElementById('sim-rows-val');
    const manualOutput = document.getElementById('sim-manual-val');
    const autoOutput = document.getElementById('sim-auto-val');
    const runBtn = document.getElementById('sim-run');
    const statusEl = document.getElementById('sim-status');
    const presetBtns = Array.from(document.querySelectorAll('[data-sim-preset]'));
    const stepEls = Array.from(document.querySelectorAll('[data-sim-step]'));

    if (!slider || !rowsOutput || !manualOutput || !autoOutput) return;

    const minRows = Number(slider.min) || 10;
    const maxRows = Number(slider.max) || 5000;
    const runBtnOriginalNodes = runBtn ? cloneChildNodes(runBtn) : [];
    let stepTimers = [];

    function clampRows(val) {
      const n = Math.round(Number(val));
      if (!Number.isFinite(n)) return 250;
      return Math.min(maxRows, Math.max(minRows, n));
    }

    function formatManualTime(rows) {
      const mins = Math.round(rows * 0.14 + 25);
      if (mins < 60) {
        return mins + ' min';
      }
      const hours = Math.floor(mins / 60);
      const rem = mins % 60;
      return hours + 'h ' + (rem < 10 ? '0' + rem : rem) + 'm';
    }

    function formatAutoTime(rows) {
      const secs = Math.max(5, Math.round(rows * 0.045 + 5));
      if (secs < 60) {
        return secs + ' sec';
      }
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      return mins + 'm ' + (rem < 10 ? '0' + rem : rem) + 's';
    }

    function clearRunTimers() {
      stepTimers.forEach((id) => clearTimeout(id));
      stepTimers = [];
    }

    function resetSteps() {
      stepEls.forEach((step) => {
        step.classList.remove('is-active', 'is-done');
      });
    }

    function restoreRunButton() {
      if (!runBtn) return;
      runBtn.disabled = false;
      restoreChildNodes(runBtn, runBtnOriginalNodes);
    }

    function renderEstimate(rowsValue) {
      const rows = clampRows(rowsValue);
      const fillPct = ((rows - minRows) / (maxRows - minRows)) * 100;

      slider.value = String(rows);
      slider.style.setProperty('--fill', fillPct.toFixed(2) + '%');
      rowsOutput.textContent = rows.toLocaleString('en-US') + ' records';
      manualOutput.textContent = formatManualTime(rows);
      autoOutput.textContent = formatAutoTime(rows);

      presetBtns.forEach((btn) => {
        const presetVal = Number(btn.getAttribute('data-sim-preset'));
        btn.setAttribute('aria-pressed', presetVal === rows ? 'true' : 'false');
      });

      return rows;
    }

    function handleVolumeChange(rowsValue) {
      clearRunTimers();
      resetSteps();
      restoreRunButton();
      renderEstimate(rowsValue);
      if (statusEl) {
        statusEl.textContent = 'Ready — adjust record volume or run a sample ETL pass.';
      }
    }

    function runSamplePass() {
      clearRunTimers();
      resetSteps();

      const rows = renderEstimate(slider.value);
      const formattedRows = rows.toLocaleString('en-US');
      const manualStr = formatManualTime(rows);
      const autoStr = formatAutoTime(rows);
      const doneMessage =
        'Sample ETL pass complete for ' +
        formattedRows +
        ' records: ' +
        autoStr +
        ' automated vs. ' +
        manualStr +
        ' manual.';

      if (prefersReducedMotion() || !stepEls.length) {
        stepEls.forEach((step) => step.classList.add('is-done'));
        restoreRunButton();
        if (statusEl) {
          statusEl.textContent = doneMessage;
        }
        return;
      }

      if (runBtn) {
        runBtn.disabled = true;
        runBtn.textContent = 'Running...';
      }
      if (statusEl) {
        statusEl.textContent = 'Running sample ETL pass for ' + formattedRows + ' records...';
      }

      const orderedSteps = stepEls.toSorted((a, b) =>
        Number(a.getAttribute('data-sim-step')) - Number(b.getAttribute('data-sim-step'))
      );

      orderedSteps[0].classList.add('is-active');

      orderedSteps.forEach((step, index) => {
        const timerId = setTimeout(() => {
          step.classList.remove('is-active');
          step.classList.add('is-done');

          if (index + 1 < orderedSteps.length) {
            orderedSteps[index + 1].classList.add('is-active');
          } else {
            restoreRunButton();
            if (statusEl) {
              statusEl.textContent = doneMessage;
            }
          }
        }, 220 * (index + 1));

        stepTimers.push(timerId);
      });
    }

    slider.addEventListener('input', () => handleVolumeChange(slider.value));
    slider.addEventListener('change', () => handleVolumeChange(slider.value));

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => handleVolumeChange(btn.getAttribute('data-sim-preset')));
    });

    if (runBtn) {
      runBtn.addEventListener('click', runSamplePass);
    }

    // Initialize values synchronously without auto-running the step animation.
    renderEstimate(slider.value);
  }

  /* ==========================================================================
     4. PARAMETERIZED TABS CONTROLLER
     ========================================================================== */
  function initTabs(tablist) {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;

    const panels = tabs.map((tab) => {
      const panelId = tab.getAttribute('aria-controls');
      return panelId ? document.getElementById(panelId) : null;
    });

    function selectTab(index, moveFocus) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.setAttribute('tabindex', active ? '0' : '-1');
        if (panels[i]) {
          panels[i].hidden = !active;
        }
      });

      if (tablist.classList.contains('timeline') || tablist.closest('.timeline')) {
        const ratio = tabs.length > 1 ? index / (tabs.length - 1) : 0;
        tablist.style.setProperty('--progress-ratio', String(ratio));
      }

      if (moveFocus && tabs[index]) {
        tabs[index].focus();
      }
    }

    let initialIndex = 0;
    tabs.forEach((tab, i) => {
      if (tab.getAttribute('aria-selected') === 'true') {
        initialIndex = i;
      }

      tab.addEventListener('click', () => selectTab(i, false));

      tab.addEventListener('keydown', (e) => {
        const last = tabs.length - 1;
        let next = null;

        if (e.key === 'ArrowRight') {
          next = i === last ? 0 : i + 1;
        } else if (e.key === 'ArrowLeft') {
          next = i === 0 ? last : i - 1;
        } else if (e.key === 'Home') {
          next = 0;
        } else if (e.key === 'End') {
          next = last;
        }

        if (next !== null) {
          e.preventDefault();
          selectTab(next, true);
        }
      });
    });

    selectTab(initialIndex, false);
  }

  /* ==========================================================================
     5. CONTACT PRE-FILL & WEB3FORMS AJAX WITH MAILTO FALLBACK
     ========================================================================== */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const contactSection = document.getElementById('contact');
    const nameEl = document.getElementById('contact-name');
    const emailEl = document.getElementById('contact-email');
    const topicEl = document.getElementById('topic');
    const messageEl = document.getElementById('message');
    const consentEl = document.getElementById('contact-consent');
    const submitBtn = document.getElementById('contact-submit');
    const statusEl = document.getElementById('form-status');
    const honeyEl = form.querySelector('input[name="botcheck"]');
    const subjectEl = form.querySelector('input[name="subject"]');
    const accessKeyEl = form.querySelector('input[name="access_key"]');
    const prefillLinks = Array.from(document.querySelectorAll('[data-prefill-topic]'));

    const submitBtnOriginalNodes = submitBtn ? cloneChildNodes(submitBtn) : [];
    let isSubmitting = false;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function setFieldValidity(el, valid) {
      if (!el) return;
      el.setAttribute('aria-invalid', valid ? 'false' : 'true');
    }

    function clearFormStatus() {
      if (!statusEl) return;
      statusEl.textContent = '';
      statusEl.className = 'form-status';
    }

    function setSuccessStatus(text) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = 'form-status is-success';
    }

    function setErrorStatusText(text) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = 'form-status is-error';
    }

    function getTopicLabel(topicValue) {
      if (!topicEl) return topicValue || '';
      for (let i = 0; i < topicEl.options.length; i += 1) {
        if (topicEl.options[i].value === topicValue && topicValue !== '') {
          return topicEl.options[i].textContent.trim();
        }
      }
      return '';
    }

    function applyPrefill(topicValue, itemCode) {
      let matchedTopic = '';
      if (topicEl && topicValue) {
        for (let i = 0; i < topicEl.options.length; i += 1) {
          if (topicEl.options[i].value === topicValue) {
            topicEl.value = topicValue;
            setFieldValidity(topicEl, true);
            matchedTopic = topicValue;
            break;
          }
        }
      }

      if (messageEl && messageEl.value.trim() === '' && !itemCode && matchedTopic === 'tco-audit') {
        messageEl.value =
          'Workflow & TCO Diagnostic brief:\n' +
          '- Team size & industry: \n' +
          '- Systems / exports involved (e.g. HRIS, attendance logs, finance CSVs): \n' +
          '- Current SaaS tools & approx. monthly cost: \n' +
          '- Most time-consuming manual report or month-end task: ';
      }

      if (messageEl && messageEl.value.trim() === '' && itemCode) {
        const topicLabel = getTopicLabel(matchedTopic || (topicEl ? topicEl.value : ''));
        if (itemCode === 'XL-05') {
          messageEl.value =
            'Inquiry for XL-05 (Multi-Branch Payroll Attendance Verification Template + Guided Setup):\n' +
            '- Windows Excel version: \n' +
            '- Branch / employee count: \n' +
            '- Biometric export format & shift rules: ';
        } else if (matchedTopic === 'power-query') {
          messageEl.value =
            'Inquiry for ' +
            itemCode +
            ' (Google Sheets / Mac adaptation or custom build):\n' +
            '- Current OS & spreadsheet app: \n' +
            '- Workflow requirements: ';
        } else {
          messageEl.value =
            'Inquiry regarding ' +
            itemCode +
            (topicLabel ? ' (' + topicLabel + ')' : '') +
            ': ';
        }
      }
    }

    function applyUrlPrefill() {
      const params = getCombinedQueryParams();
      const topicParam = (params.get('topic') || '').trim();
      const itemParam = (params.get('item') || '').trim();
      const submittedParam = (params.get('submitted') || '').trim();

      if (topicParam || itemParam) {
        applyPrefill(topicParam, itemParam);
      }

      if (submittedParam === '1') {
        setSuccessStatus(
          'Thank you — your inquiry was submitted. The Data Lab Solutions team will reply by email within one business day.'
        );
      }
    }

    function buildMailtoHref(nameVal, emailVal, topicLabel, messageVal) {
      const subjectText = 'Resource Inquiry: ' + (topicLabel || 'Workflow Request');
      const rawBody = [
        'Name: ' + nameVal,
        'Email: ' + emailVal,
        'Topic: ' + topicLabel,
        '',
        'Project Details:',
        messageVal
      ].join('\n');

      const prefix =
        'mailto:federico.dumagpi.jr@gmail.com?subject=' +
        encodeURIComponent(subjectText) +
        '&body=';
      const maxBodyEncoded = Math.max(200, 1800 - prefix.length);
      let encodedBody = encodeURIComponent(rawBody);

      if (encodedBody.length > maxBodyEncoded) {
        let truncated = rawBody.slice(0, 900).replace(/[\uD800-\uDBFF]$/, '');
        const suffix = '\n[Message truncated due to URL length limit]';
        while (
          truncated.length > 0 &&
          encodeURIComponent(truncated + suffix).length > maxBodyEncoded
        ) {
          truncated = truncated
            .slice(0, Math.floor(truncated.length * 0.85))
            .replace(/[\uD800-\uDBFF]$/, '');
        }
        encodedBody = encodeURIComponent(truncated + suffix);
      }

      return prefix + encodedBody;
    }

    function renderMailtoFallback(isTimeout, nameVal, emailVal, topicLabel, messageVal) {
      if (!statusEl) return;
      statusEl.className = 'form-status is-error';

      const lead = isTimeout
        ? 'The submission timed out after 12 seconds, so your message is preserved above. Please '
        : 'Automatic submission could not be completed, so your message is preserved above. Please ';

      const link = document.createElement('a');
      link.href = buildMailtoHref(nameVal, emailVal, topicLabel, messageVal);
      link.textContent = 'send your inquiry via your email app';

      statusEl.replaceChildren(
        document.createTextNode(lead),
        link,
        document.createTextNode(' or use the direct support link in the footer.')
      );
    }

    function validateField(el) {
      if (!el) return true;
      if (el.type === 'checkbox') return Boolean(el.checked);
      const val = el.value.trim();
      if (el === emailEl) return emailPattern.test(val);
      return val.length > 0;
    }

    [nameEl, emailEl, topicEl, messageEl, consentEl].forEach((fieldEl) => {
      if (!fieldEl) return;
      const eventName = fieldEl.tagName === 'SELECT' || fieldEl.type === 'checkbox' ? 'change' : 'input';
      fieldEl.addEventListener(eventName, () => {
        if (fieldEl.getAttribute('aria-invalid') === 'true' && validateField(fieldEl)) {
          setFieldValidity(fieldEl, true);
        }
      });
    });

    prefillLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
          return;
        }
        e.preventDefault();
        const topicVal = (link.getAttribute('data-prefill-topic') || '').trim();
        let itemVal = (link.getAttribute('data-prefill-item') || '').trim();
        if (!itemVal) {
          const parsed = parseHref(link.getAttribute('href'));
          if (parsed.search) {
            itemVal = (new URLSearchParams(parsed.search).get('item') || '').trim();
          }
        }

        applyPrefill(topicVal, itemVal);

        if (contactSection) {
          contactSection.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'start'
          });
        }

        if (messageEl) {
          try {
            messageEl.focus({ preventScroll: true });
          } catch {
            messageEl.focus();
          }
        }
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Silently ignore bot submissions via honeypot field.
      if (honeyEl && (honeyEl.type === 'checkbox' ? honeyEl.checked : honeyEl.value.trim() !== '')) {
        return;
      }

      if (isSubmitting) return;

      const nameValid = validateField(nameEl);
      const emailValid = validateField(emailEl);
      const topicValid = validateField(topicEl);
      const messageValid = validateField(messageEl);
      const consentValid = validateField(consentEl);

      setFieldValidity(nameEl, nameValid);
      setFieldValidity(emailEl, emailValid);
      setFieldValidity(topicEl, topicValid);
      setFieldValidity(messageEl, messageValid);
      setFieldValidity(consentEl, consentValid);

      const missing = [];
      let firstInvalid = null;

      if (!nameValid) {
        missing.push('your name');
        firstInvalid = firstInvalid || nameEl;
      }
      if (!emailValid) {
        missing.push('a valid email address');
        firstInvalid = firstInvalid || emailEl;
      }
      if (!topicValid) {
        missing.push('a topic of interest');
        firstInvalid = firstInvalid || topicEl;
      }
      if (!messageValid) {
        missing.push('your project details');
        firstInvalid = firstInvalid || messageEl;
      }
      if (!consentValid) {
        missing.push('consent to the Privacy Policy');
        firstInvalid = firstInvalid || consentEl;
      }

      if (firstInvalid) {
        setErrorStatusText('Please provide ' + missing.join(', ') + '.');
        firstInvalid.focus();
        return;
      }

      const nameVal = nameEl.value.trim();
      const emailVal = emailEl.value.trim();
      const topicVal = topicEl.value.trim();
      const topicLabel = getTopicLabel(topicVal) || topicVal;
      const messageVal = messageEl.value.trim();

      isSubmitting = true;
      clearFormStatus();

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      let signal;
      let timeoutId = null;
      let timedOut = false;

      if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
        signal = AbortSignal.timeout(12000);
      } else if (typeof AbortController !== 'undefined') {
        const controller = new AbortController();
        signal = controller.signal;
        timeoutId = setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, 12000);
      }

      try {
        const response = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            access_key: accessKeyEl ? accessKeyEl.value : '07f11a8f-8644-425c-b5e7-c9ce2e19c98e',
            subject:
              subjectEl && subjectEl.value
                ? subjectEl.value
                : 'Resource Inquiry — Data Lab Solutions',
            from_name: 'Data Lab Solutions',
            name: nameVal,
            email: emailVal,
            replyto: emailVal,
            topic: topicLabel,
            message: messageVal,
            privacy_consent: consentEl && consentEl.checked ? 'yes' : 'no',
            botcheck: false
          }),
          signal
        });

        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }

        if (
          !response.ok ||
          !data ||
          data.success === false ||
          data.success === 'false'
        ) {
          throw new Error('Submission failed');
        }

        form.reset();
        [nameEl, emailEl, topicEl, messageEl, consentEl].forEach((fieldEl) => {
          if (fieldEl) fieldEl.removeAttribute('aria-invalid');
        });
        setSuccessStatus(
          'Inquiry received — thank you, ' +
            nameVal +
            '. The Data Lab Solutions team will reply to ' +
            emailVal +
            ' within one business day.'
        );
      } catch (err) {
        const isTimeout =
          timedOut ||
          (err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
        renderMailtoFallback(isTimeout, nameVal, emailVal, topicLabel, messageVal);
      } finally {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          restoreChildNodes(submitBtn, submitBtnOriginalNodes);
        }
      }
    });

    applyUrlPrefill();
    window.addEventListener('hashchange', applyUrlPrefill);
  }

  /* ==========================================================================
     6. STORE CATALOG FILTERS, DYNAMIC COUNTS & HASH DRAWER EXPANDER
     ========================================================================== */
  function initStoreCatalog() {
    const filterBtns = Array.from(document.querySelectorAll('.filter-btn[data-filter]'));
    const categoryGroups = Array.from(document.querySelectorAll('.store-category-group[data-category]'));
    const skuCards = Array.from(document.querySelectorAll('[data-sku-card]'));
    const specToggles = Array.from(document.querySelectorAll('[data-spec-toggle]'));
    const totalCountEl = document.getElementById('store-total-count');

    if (!skuCards.length && !filterBtns.length && !specToggles.length) return;

    const countsByCat = {};
    skuCards.forEach((card) => {
      const cat = card.getAttribute('data-category');
      if (cat) {
        countsByCat[cat] = (countsByCat[cat] || 0) + 1;
      }
    });

    const totalCount = skuCards.length;
    const validCategories = { all: true };
    categoryGroups.forEach((group) => {
      const cat = group.getAttribute('data-category');
      if (cat) {
        validCategories[cat] = true;
        const groupBadge = group.querySelector('.category-head .badge');
        if (groupBadge) {
          const catCount = countsByCat[cat] || 0;
          groupBadge.textContent = catCount + ' ' + (catCount === 1 ? 'Toolkit' : 'Toolkits');
        }
      }
    });

    filterBtns.forEach((btn) => {
      const filter = btn.getAttribute('data-filter');
      const countEl = btn.querySelector('.filter-count');
      if (countEl) {
        countEl.textContent = String(
          filter === 'all' ? totalCount : countsByCat[filter] || 0
        );
      }
    });

    function getCategoryLabel(category) {
      for (let i = 0; i < categoryGroups.length; i += 1) {
        if (categoryGroups[i].getAttribute('data-category') === category) {
          const heading = categoryGroups[i].querySelector('h2');
          if (heading) return heading.textContent.trim();
        }
      }
      return category;
    }

    function applyCategoryFilter(rawCategory) {
      const activeCat = validCategories[rawCategory] ? rawCategory : 'all';

      filterBtns.forEach((btn) => {
        const matches = btn.getAttribute('data-filter') === activeCat;
        btn.setAttribute('aria-pressed', matches ? 'true' : 'false');
      });

      categoryGroups.forEach((group) => {
        const groupCat = group.getAttribute('data-category');
        group.hidden = activeCat !== 'all' && groupCat !== activeCat;
      });

      const visibleCount = activeCat === 'all' ? totalCount : countsByCat[activeCat] || 0;
      if (totalCountEl) {
        const unit = visibleCount === 1 ? 'toolkit' : 'toolkits';
        totalCountEl.textContent =
          activeCat === 'all'
            ? 'Showing ' + visibleCount + ' ' + unit
            : 'Showing ' + visibleCount + ' ' + unit + ' in ' + getCategoryLabel(activeCat);
      }
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => applyCategoryFilter(btn.getAttribute('data-filter')));
    });

    function setSpecExpanded(btn, expanded) {
      const targetId = btn.getAttribute('aria-controls');
      const panel = targetId ? document.getElementById(targetId) : null;
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      if (panel) {
        panel.hidden = !expanded;
      }
    }

    specToggles.forEach((btn) => {
      btn.addEventListener('click', () => {
        const currentlyExpanded = btn.getAttribute('aria-expanded') === 'true';
        setSpecExpanded(btn, !currentlyExpanded);
      });
    });

    function openCardFromHash() {
      let rawHash = window.location.hash ? window.location.hash.slice(1) : '';
      const qIdx = rawHash.indexOf('?');
      if (qIdx !== -1) {
        rawHash = rawHash.slice(0, qIdx);
      }
      if (!rawHash) return;

      let slug = rawHash;
      try {
        slug = decodeURIComponent(rawHash);
      } catch {
        slug = rawHash;
      }

      const target = document.getElementById(slug);
      if (!target) return;

      const card = target.hasAttribute('data-sku-card')
        ? target
        : target.closest('[data-sku-card]');
      if (!card) return;

      const parentGroup = card.closest('.store-category-group');
      if (parentGroup && parentGroup.hidden) {
        applyCategoryFilter('all');
      }

      const detailsEl = card.querySelector('details.sku-specs-details');
      const specsPanel = document.getElementById('specs-' + card.id);
      const toggleBtn = card.querySelector('[data-spec-toggle]');
      if (detailsEl) {
        detailsEl.open = true;
      } else if (toggleBtn) {
        setSpecExpanded(toggleBtn, true);
      } else if (specsPanel) {
        specsPanel.hidden = false;
      }

      window.requestAnimationFrame(() => {
        card.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'center'
        });
      });
    }

    const params = getCombinedQueryParams();
    const initialCategory = (params.get('category') || '').trim();
    applyCategoryFilter(initialCategory || 'all');

    openCardFromHash();
    window.addEventListener('hashchange', openCardFromHash);
  }

  /* ==========================================================================
     INITIALIZE ALL MODULES
     ========================================================================== */
  function init() {
    initScrollAndNav();
    initMobileDrawer();
    initSimulator();

    document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
      initTabs(tablist);
    });

    initContactForm();
    initStoreCatalog();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
