(() => {
  const optic = document.querySelector('[data-portrait-optic]');
  if (!optic || optic.dataset.opticReady !== 'true') return;

  const frameEl = optic.querySelector('[data-portrait-frame]');
  const baseImg = optic.querySelector('[data-portrait-base]');
  const lensEl = optic.querySelector('[data-portrait-lens]');
  const rawImgEl = optic.querySelector('[data-portrait-lens-raw]');
  const controlsEl = optic.querySelector('[data-portrait-controls]');
  const pillEl = controlsEl ? controlsEl.querySelector('[data-segmented-pill]') : null;
  const telemetryEl = optic.querySelector('[data-portrait-telemetry]');
  const lockBtn = optic.querySelector('[data-portrait-lock]');
  if (!frameEl || !baseImg) return;

  const root = document.documentElement;
  const bakedBase = optic.dataset.bakedBase || '/assets/images/portrait/portrait';
  const fallbackSrc = optic.dataset.fallbackSrc || '/images/self.jpg';
  const portraitSizes = root.dataset.portraitSizes || '(min-width: 80rem) 400px, 320px';
  const LENS_RADIUS = 84;

  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function normalizeInitialMode(rawMode) {
    if (rawMode === 'dither' || rawMode === 'ascii') return rawMode;
    if (rawMode === 'raw' || rawMode === 'photo') return 'photo';
    return 'photo';
  }

  function resolveTheme(themeValue) {
    if (themeValue === 'dark' || themeValue === 'ink') return 'ink';
    return 'paper';
  }

  let mode = normalizeInitialMode(root.dataset.portraitMode);
  let theme = resolveTheme(root.dataset.theme || root.dataset.portraitTheme);
  let swapSeq = 0;

  const radioButtons = controlsEl
    ? [...controlsEl.querySelectorAll('[role="radio"][data-portrait-mode]')]
    : [];

  baseImg.addEventListener('error', () => {
    if (baseImg.getAttribute('src') === fallbackSrc) return;
    baseImg.removeAttribute('srcset');
    baseImg.removeAttribute('sizes');
    baseImg.setAttribute('src', fallbackSrc);
  });

  function buildAssetSource(targetMode, targetTheme) {
    if (targetMode === 'dither') {
      return {
        src: `${bakedBase}-dither-${targetTheme}-800.webp`,
        srcset: `${bakedBase}-dither-${targetTheme}-400.webp 400w, ${bakedBase}-dither-${targetTheme}-800.webp 800w`
      };
    }
    if (targetMode === 'ascii') {
      return {
        src: `${bakedBase}-ascii-${targetTheme}-800.webp`,
        srcset: `${bakedBase}-ascii-${targetTheme}-400.webp 400w, ${bakedBase}-ascii-${targetTheme}-800.webp 800w`
      };
    }
    return {
      src: `${bakedBase}-raw-800.webp`,
      srcset: `${bakedBase}-raw-400.webp 400w, ${bakedBase}-raw-800.webp 800w`
    };
  }

  function commitBaseImage(asset) {
    if (baseImg.getAttribute('sizes') !== portraitSizes) {
      baseImg.setAttribute('sizes', portraitSizes);
    }
    if (baseImg.getAttribute('srcset') !== asset.srcset) {
      baseImg.setAttribute('srcset', asset.srcset);
    }
    if (baseImg.getAttribute('src') !== asset.src) {
      baseImg.setAttribute('src', asset.src);
    }
    root.dataset.portraitMode = mode === 'photo' ? 'raw' : mode;
    root.dataset.portraitTheme = theme;
    optic.dataset.mode = mode;
  }

  function syncBaseImage(decodeFirst = false) {
    swapSeq += 1;
    const mySeq = swapSeq;
    const asset = buildAssetSource(mode, theme);
    if (!decodeFirst || (baseImg.getAttribute('src') === asset.src && baseImg.getAttribute('srcset') === asset.srcset)) {
      commitBaseImage(asset);
      return;
    }

    const preloader = new Image();
    preloader.sizes = portraitSizes;
    preloader.srcset = asset.srcset;
    preloader.src = asset.src;

    const applyIfLatest = () => {
      if (mySeq !== swapSeq) return;
      commitBaseImage(asset);
    };

    if (typeof preloader.decode === 'function') {
      preloader.decode().then(applyIfLatest, () => {});
    } else {
      preloader.addEventListener('load', applyIfLatest, { once: true });
    }
  }

  function syncPill(instant = false) {
    if (!pillEl || !radioButtons.length) return;
    const activeBtn = radioButtons.find(btn => btn.dataset.portraitMode === mode);
    if (!activeBtn || !activeBtn.offsetWidth) return;
    if (instant || reducedMotionQuery.matches) {
      pillEl.style.transition = 'none';
      pillEl.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
      pillEl.style.width = `${activeBtn.offsetWidth}px`;
      void pillEl.offsetWidth;
      pillEl.style.transition = '';
    } else {
      pillEl.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
      pillEl.style.width = `${activeBtn.offsetWidth}px`;
    }
  }

  function syncRadios(instantPill = false) {
    for (const button of radioButtons) {
      const checked = button.dataset.portraitMode === mode;
      button.setAttribute('aria-checked', checked ? 'true' : 'false');
      button.tabIndex = checked ? 0 : -1;
    }
    syncPill(instantPill);
  }

  function lensAllowed() {
    return Boolean(lensEl && rawImgEl && finePointerQuery.matches && !reducedMotionQuery.matches);
  }

  let rectDirty = true;
  let frameLeft = 0;
  let frameTop = 0;
  let frameWidth = 0;
  let frameHeight = 0;
  let lastClientX = 0;
  let lastClientY = 0;
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;
  let hasSpringPos = false;
  let lastFrameTime = 0;
  let rafId = 0;
  let pointerActive = false;
  let locked = false;
  let lockNormX = 0.5;
  let lockNormY = 0.42;
  let lastPointerType = 'mouse';
  let lastTelemetryText = '';

  optic.dataset.lensLocked = 'false';

  function syncLockButton() {
    if (!lockBtn) return;
    const canShow = mode !== 'photo' && lensAllowed();
    lockBtn.hidden = !canShow;
    lockBtn.setAttribute('aria-pressed', locked ? 'true' : 'false');
    lockBtn.setAttribute('aria-label', locked ? 'Unlock inspection lens' : 'Lock inspection lens');
    lockBtn.textContent = locked ? 'Unlock' : 'Lock';
  }

  function updateTelemetry(nx, ny) {
    if (!telemetryEl) return;
    let nextText = '';
    if (mode === 'photo') {
      nextText = 'Original 4:5 portrait';
    } else if (locked) {
      nextText = `Locked · X ${nx.toFixed(2)} Y ${ny.toFixed(2)} · Click or Esc`;
    } else if (pointerActive && lensAllowed()) {
      nextText = `X ${nx.toFixed(2)} Y ${ny.toFixed(2)} · Click to lock`;
    } else {
      nextText = 'Hover or click to inspect';
    }
    if (nextText !== lastTelemetryText) {
      lastTelemetryText = nextText;
      telemetryEl.textContent = nextText;
    }
  }

  // 仅在桌面精确指针首次悬停或主动锁定时按需加载光圈原照，首屏零预取。
  let rawLoadStarted = Boolean(rawImgEl && rawImgEl.getAttribute('src') && !rawImgEl.dataset.src);
  let rawReady = Boolean(rawLoadStarted && rawImgEl.complete && rawImgEl.naturalWidth > 0);

  function markRawReady() {
    if (rawReady) return;
    rawReady = true;
    if ((pointerActive || locked) && mode !== 'photo' && lensAllowed()) {
      rectDirty = true;
      scheduleFrame();
    }
  }

  function ensureRawLoaded() {
    if (!lensEl || !rawImgEl || rawLoadStarted) return;
    rawLoadStarted = true;

    const picture = lensEl.querySelector('.portrait-lens__picture') || rawImgEl.closest('picture');
    if (picture) {
      for (const source of picture.querySelectorAll('source')) {
        if (source.dataset.sizes) {
          source.setAttribute('sizes', source.dataset.sizes);
          source.removeAttribute('data-sizes');
        }
        if (source.dataset.srcset) {
          source.setAttribute('srcset', source.dataset.srcset);
          source.removeAttribute('data-srcset');
        }
      }
    }

    if (rawImgEl.dataset.src) {
      rawImgEl.setAttribute('src', rawImgEl.dataset.src);
      rawImgEl.removeAttribute('data-src');
    }

    const decodeAndMark = () => {
      if (typeof rawImgEl.decode === 'function') {
        rawImgEl.decode().then(markRawReady, () => {
          if (rawImgEl.complete && rawImgEl.naturalWidth > 0) markRawReady();
        });
      } else {
        markRawReady();
      }
    };

    if (rawImgEl.complete && rawImgEl.naturalWidth > 0) {
      decodeAndMark();
    } else {
      rawImgEl.addEventListener('load', decodeAndMark, { once: true });
      if (typeof rawImgEl.decode === 'function') {
        rawImgEl.decode().then(markRawReady, () => {});
      }
    }
  }

  function cancelPendingFrame() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrameTime = 0;
  }

  function hideLens() {
    pointerActive = false;
    locked = false;
    hasSpringPos = false;
    optic.dataset.lensLocked = 'false';
    cancelPendingFrame();
    if (lensEl) lensEl.style.opacity = '0';
    syncLockButton();
    updateTelemetry(lockNormX, lockNormY);
  }

  function unlockLens() {
    if (!locked) return;
    locked = false;
    optic.dataset.lensLocked = 'false';
    syncLockButton();
    if (!pointerActive) {
      hasSpringPos = false;
      cancelPendingFrame();
      if (lensEl) lensEl.style.opacity = '0';
      updateTelemetry(lockNormX, lockNormY);
    } else {
      rectDirty = true;
      scheduleFrame();
    }
  }

  function lockAtNormalized(nx, ny) {
    lockNormX = Math.min(1, Math.max(0, nx));
    lockNormY = Math.min(1, Math.max(0, ny));
    locked = true;
    optic.dataset.lensLocked = 'true';
    syncLockButton();
    ensureRawLoaded();
    rectDirty = true;
    updateTelemetry(lockNormX, lockNormY);
    scheduleFrame();
  }

  function commitTransform(now) {
    rafId = 0;
    if ((!pointerActive && !locked) || mode === 'photo' || !lensAllowed()) {
      if (lensEl) lensEl.style.opacity = '0';
      lastFrameTime = 0;
      return;
    }

    if (rectDirty || frameWidth <= 0 || frameHeight <= 0) {
      const rect = frameEl.getBoundingClientRect();
      frameLeft = rect.left;
      frameTop = rect.top;
      frameWidth = rect.width;
      frameHeight = rect.height;
      lensEl.style.setProperty('--frame-w', `${frameWidth}px`);
      lensEl.style.setProperty('--frame-h', `${frameHeight}px`);
      rectDirty = false;
    }

    if (frameWidth <= 0 || frameHeight <= 0) return;

    if (locked) {
      targetX = lockNormX * frameWidth;
      targetY = lockNormY * frameHeight;
    } else {
      targetX = Math.min(frameWidth, Math.max(0, lastClientX - frameLeft));
      targetY = Math.min(frameHeight, Math.max(0, lastClientY - frameTop));
    }

    if (!hasSpringPos || reducedMotionQuery.matches) {
      curX = targetX;
      curY = targetY;
      hasSpringPos = true;
    } else {
      const rawDt = lastFrameTime ? (now - lastFrameTime) / 1000 : 1 / 60;
      const dt = Math.min(0.05, Math.max(0.004, rawDt));
      const alpha = 1 - Math.exp(-24 * dt);
      curX += (targetX - curX) * alpha;
      curY += (targetY - curY) * alpha;
    }
    lastFrameTime = now;

    const remaining = Math.hypot(targetX - curX, targetY - curY);
    if (remaining < 0.15) {
      curX = targetX;
      curY = targetY;
    }

    const dpr = window.devicePixelRatio || 1;
    const dx = Math.round((curX - LENS_RADIUS) * dpr) / dpr;
    const dy = Math.round((curY - LENS_RADIUS) * dpr) / dpr;

    lensEl.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    rawImgEl.style.transform = `translate3d(${-dx}px, ${-dy}px, 0)`;
    lensEl.style.opacity = rawReady ? '1' : '0';

    const nx = Math.min(1, Math.max(0, curX / frameWidth));
    const ny = Math.min(1, Math.max(0, curY / frameHeight));
    updateTelemetry(nx, ny);

    if (remaining >= 0.15 && !reducedMotionQuery.matches) {
      rafId = window.requestAnimationFrame(commitTransform);
    } else {
      lastFrameTime = 0;
    }
  }

  function scheduleFrame() {
    if (!rafId) {
      rafId = window.requestAnimationFrame(commitTransform);
    }
  }

  function setMode(nextMode, moveFocus = false) {
    const normalized = nextMode === 'dither' || nextMode === 'ascii' ? nextMode : 'photo';
    const changed = normalized !== mode;
    mode = normalized;
    syncRadios(false);
    syncLockButton();
    syncBaseImage(changed);
    if (mode === 'photo') {
      hideLens();
    } else if ((pointerActive || locked) && lensAllowed()) {
      ensureRawLoaded();
      rectDirty = true;
      scheduleFrame();
    } else {
      updateTelemetry(lockNormX, lockNormY);
    }
    if (moveFocus) {
      const activeBtn = radioButtons.find(btn => btn.dataset.portraitMode === mode);
      if (activeBtn) activeBtn.focus();
    }
  }

  if (controlsEl && radioButtons.length) {
    for (const button of radioButtons) {
      button.addEventListener('click', () => setMode(button.dataset.portraitMode, false));
    }

    controlsEl.addEventListener('keydown', event => {
      const currentIdx = radioButtons.findIndex(btn => btn.dataset.portraitMode === mode);
      if (currentIdx === -1) return;

      let nextIdx = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        nextIdx = (currentIdx + 1) % radioButtons.length;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        nextIdx = (currentIdx - 1 + radioButtons.length) % radioButtons.length;
      } else if (event.key === 'Home') {
        nextIdx = 0;
      } else if (event.key === 'End') {
        nextIdx = radioButtons.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        setMode(radioButtons[nextIdx].dataset.portraitMode, true);
      }
    });

    if (typeof ResizeObserver === 'function') {
      const pillObserver = new ResizeObserver(() => syncPill(true));
      pillObserver.observe(controlsEl);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncPill(true));
    }
  }

  window.addEventListener('site:themechange', event => {
    const nextTheme = resolveTheme(event.detail && event.detail.theme);
    if (nextTheme === theme) return;
    theme = nextTheme;
    if (mode === 'dither' || mode === 'ascii') {
      syncBaseImage(true);
    } else {
      root.dataset.portraitTheme = theme;
    }
  });

  if (lensEl && rawImgEl) {
    // 尺寸与滚动事件只置脏标记，绝不在回调中读取布局属性，防止同步回流。
    function markRectDirty() {
      rectDirty = true;
      if ((pointerActive || locked) && mode !== 'photo' && lensAllowed()) {
        scheduleFrame();
      }
    }

    if (typeof ResizeObserver === 'function') {
      const resizeObserver = new ResizeObserver(markRectDirty);
      resizeObserver.observe(frameEl);
    }

    window.addEventListener('scroll', markRectDirty, { passive: true });
    window.addEventListener('resize', markRectDirty, { passive: true });

    frameEl.addEventListener('pointerenter', event => {
      lastPointerType = event.pointerType || 'mouse';
      if (event.pointerType === 'touch') {
        hideLens();
        return;
      }
      if (mode === 'photo' || !lensAllowed()) return;
      ensureRawLoaded();
      rectDirty = true;
      pointerActive = true;
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      if (!locked) {
        hasSpringPos = false;
        scheduleFrame();
      }
    });

    frameEl.addEventListener('pointermove', event => {
      lastPointerType = event.pointerType || 'mouse';
      if (event.pointerType === 'touch') {
        hideLens();
        return;
      }
      if (mode === 'photo' || !lensAllowed()) return;
      ensureRawLoaded();
      pointerActive = true;
      lastClientX = event.clientX;
      lastClientY = event.clientY;
      if (!locked) scheduleFrame();
    }, { passive: true });

    frameEl.addEventListener('pointerdown', event => {
      lastPointerType = event.pointerType || 'mouse';
      if (event.pointerType === 'touch') hideLens();
    }, { passive: true });

    frameEl.addEventListener('click', event => {
      if (lastPointerType === 'touch') return;
      if (mode === 'photo' || !lensAllowed()) return;
      if (locked) {
        lastClientX = event.clientX;
        lastClientY = event.clientY;
        unlockLens();
        return;
      }
      const rect = frameEl.getBoundingClientRect();
      frameLeft = rect.left;
      frameTop = rect.top;
      frameWidth = rect.width;
      frameHeight = rect.height;
      lensEl.style.setProperty('--frame-w', `${frameWidth}px`);
      lensEl.style.setProperty('--frame-h', `${frameHeight}px`);
      rectDirty = false;

      const nx = frameWidth > 0 ? Math.min(1, Math.max(0, (event.clientX - frameLeft) / frameWidth)) : 0.5;
      const ny = frameHeight > 0 ? Math.min(1, Math.max(0, (event.clientY - frameTop) / frameHeight)) : 0.42;
      lockAtNormalized(nx, ny);
    });

    if (lockBtn) {
      lockBtn.addEventListener('click', () => {
        if (mode === 'photo' || !lensAllowed()) return;
        if (locked) unlockLens();
        else lockAtNormalized(lockNormX, lockNormY);
      });

      lockBtn.addEventListener('keydown', event => {
        if (!locked || mode === 'photo' || !lensAllowed()) return;
        let dx = 0;
        let dy = 0;
        if (event.key === 'ArrowLeft') dx = -0.05;
        else if (event.key === 'ArrowRight') dx = 0.05;
        else if (event.key === 'ArrowUp') dy = -0.05;
        else if (event.key === 'ArrowDown') dy = 0.05;
        else return;
        event.preventDefault();
        lockNormX = Math.min(1, Math.max(0, +(lockNormX + dx).toFixed(2)));
        lockNormY = Math.min(1, Math.max(0, +(lockNormY + dy).toFixed(2)));
        rectDirty = true;
        scheduleFrame();
      });
    }

    frameEl.addEventListener('pointerleave', () => {
      pointerActive = false;
      if (locked) return;
      hasSpringPos = false;
      cancelPendingFrame();
      lensEl.style.opacity = '0';
      updateTelemetry(lockNormX, lockNormY);
    });

    frameEl.addEventListener('pointercancel', () => {
      if (!locked) hideLens();
    });

    document.addEventListener('keydown', event => {
      const searchDialog = document.getElementById('site-search');
      if (event.key === 'Escape' && locked && !(searchDialog && searchDialog.open)) {
        unlockLens();
      }
    });

    function syncCapability() {
      syncLockButton();
      if (!lensAllowed()) hideLens();
    }
    finePointerQuery.addEventListener('change', syncCapability);
    reducedMotionQuery.addEventListener('change', syncCapability);
  }

  syncRadios(true);
  syncBaseImage(false);
  syncLockButton();
  if (mode === 'photo' || !lensAllowed()) hideLens();
  else updateTelemetry(lockNormX, lockNormY);
})();
