const SVG_NS = 'http://www.w3.org/2000/svg';

const STEPS = [0, 1, 2, 3, 4, 5];
const X0 = 76;
const X_STEP = 92;
const Y_MID = 148;
const Y_SCALE = 114;
const Y_TICKS = [
  { val: 1.0, label: '+1.0' },
  { val: 0.5, label: '+0.5' },
  { val: 0.0, label: '0' },
  { val: -0.5, label: '-0.5' },
  { val: -1.0, label: '-1.0' }
];

// Normalized state-space trajectories in sigma units across rollout steps t=0..5
const TRUE_S = [0.00, 0.16, 0.28, 0.22, 0.36, 0.42];
const BRANCH_OFFSETS = [-0.82, -0.42, 0, 0.42, 0.82];

const PARADIGMS = [
  {
    id: 'pixels',
    label: 'Pixels',
    ghostLabel: 'Pixels',
    ghostY: 216,
    mean: [0.00, 0.08, 0.02, -0.14, -0.34, -0.52],
    spread: [0.03, 0.14, 0.27, 0.43, 0.60, 0.76],
    note: 'Pixel prediction accumulates fine-grained texture drift and rapidly widens rollout uncertainty.'
  },
  {
    id: 'jepa',
    label: 'Latent (JEPA)',
    ghostLabel: 'Latent',
    ghostY: 92,
    mean: [0.00, 0.15, 0.26, 0.21, 0.34, 0.39],
    spread: [0.03, 0.06, 0.09, 0.12, 0.15, 0.18],
    note: 'Abstract latent prediction drops unpredictable pixel noise and keeps error tightly bounded.'
  },
  {
    id: 'dino',
    label: 'Pretrained (DINO)',
    ghostLabel: 'Pretrained',
    ghostY: 136,
    mean: [0.00, 0.13, 0.21, 0.12, 0.19, 0.20],
    spread: [0.03, 0.09, 0.16, 0.24, 0.32, 0.41],
    note: 'Frozen semantic features preserve object structure with moderate rollout divergence.'
  }
];

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function yOf(sigma) {
  return Math.max(22, Math.min(274, Y_MID - sigma * Y_SCALE));
}

function linePath(points) {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
}

function conePath(mean, spread, horizon) {
  const count = Math.max(2, Math.ceil(horizon) + 1);
  const upper = [];
  const lower = [];
  for (let i = 0; i < count; i += 1) {
    const t = Math.min(i, horizon);
    const lo = Math.floor(t);
    const hi = Math.min(5, Math.ceil(t));
    const f = t - lo;
    const x = X0 + t * X_STEP;
    const m = mean[lo] + (mean[hi] - mean[lo]) * f;
    const s = spread[lo] + (spread[hi] - spread[lo]) * f;
    upper.push([x, yOf(m + s)]);
    lower.push([x, yOf(m - s)]);
  }
  return `${linePath(upper.concat(lower.reverse()))} Z`;
}

function curvePoints(mean, spread, factor, horizon) {
  const count = Math.max(2, Math.ceil(horizon) + 1);
  const pts = [];
  for (let i = 0; i < count; i += 1) {
    const t = Math.min(i, horizon);
    const lo = Math.floor(t);
    const hi = Math.min(5, Math.ceil(t));
    const f = t - lo;
    const x = X0 + t * X_STEP;
    const m = mean[lo] + (mean[hi] - mean[lo]) * f;
    const s = spread[lo] + (spread[hi] - spread[lo]) * f;
    pts.push([x, yOf(m + s * factor)]);
  }
  return pts;
}

export function mountInstrument(root, options = {}) {
  if (!root) return { pause() {}, resume() {}, destroy() {} };

  const canvasEl = root.querySelector('[data-instrument-canvas]') || root;
  const controlsEl = root.querySelector('[data-instrument-controls]');
  const readoutEl = root.querySelector('[data-instrument-readout]');
  const onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : () => {};
  const reducedQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const isReducedMotion = () => Boolean(options.reducedMotion) || Boolean(reducedQuery && reducedQuery.matches);

  let activeParadigm = PARADIGMS[0];
  let activeStep = 4;
  let paused = false;
  let playing = false;
  let rafId = 0;
  let playTimer = 0;

  let curMean = activeParadigm.mean.slice();
  let curSpread = activeParadigm.spread.slice();
  let curHorizon = activeStep;

  const svg = svgEl('svg', {
    viewBox: '0 0 640 308',
    role: 'img',
    'aria-label': 'Multi-step world model rollout across Pixels, Latent JEPA, and Pretrained DINO paradigms',
    width: '640',
    height: '308'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';

  // Horizontal reference ticks (relative units) and vertical horizon grid
  const unitLbl = svgEl('text', {
    x: 8,
    y: 16,
    'text-anchor': 'start',
    fill: 'var(--muted)',
    'font-family': 'var(--font-mono)',
    'font-size': '12'
  });
  unitLbl.textContent = 'rel. units';
  svg.appendChild(unitLbl);

  const gridGroup = svgEl('g', { class: 'wm-guide-line', stroke: 'var(--border-ui)', 'stroke-width': '1' });
  for (const tick of Y_TICKS) {
    const gy = yOf(tick.val);
    gridGroup.appendChild(svgEl('line', {
      x1: X0 - 8,
      y1: gy.toFixed(1),
      x2: X0 + 5 * X_STEP,
      y2: gy.toFixed(1),
      'stroke-opacity': tick.val === 0 ? '0.52' : '0.32'
    }));
    const ylbl = svgEl('text', {
      x: X0 - 14,
      y: (gy + 4).toFixed(1),
      'text-anchor': 'end',
      fill: 'var(--muted)',
      'font-family': 'var(--font-mono)',
      'font-size': '12.5'
    });
    ylbl.textContent = tick.label;
    svg.appendChild(ylbl);
  }

  for (const t of STEPS) {
    const x = X0 + t * X_STEP;
    gridGroup.appendChild(svgEl('line', {
      x1: x,
      y1: 24,
      x2: x,
      y2: 270,
      'stroke-opacity': t === 0 ? '0.55' : '0.34',
      'stroke-dasharray': t === 0 ? 'none' : '3 4'
    }));
    const xlbl = svgEl('text', {
      x,
      y: 294,
      'text-anchor': 'middle',
      fill: 'var(--muted)',
      'font-family': 'var(--font-mono)',
      'font-size': '13'
    });
    xlbl.textContent = `t=${t}`;
    svg.appendChild(xlbl);
  }
  svg.appendChild(gridGroup);

  // Inactive paradigm ghost cones with muted labels
  const ghostGroup = svgEl('g', {
    class: 'wm-guide-line',
    fill: 'none',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.1',
    'stroke-dasharray': '4 4'
  });
  const ghostMap = new Map();
  for (const p of PARADIGMS) {
    const g = svgEl('g');
    g.appendChild(svgEl('path', { d: conePath(p.mean, p.spread, 5) }));
    const glbl = svgEl('text', {
      x: X0 + 5 * X_STEP + 8,
      y: p.ghostY,
      fill: 'var(--muted)',
      stroke: 'none',
      'font-family': 'var(--font-mono)',
      'font-size': '12.5'
    });
    glbl.textContent = p.ghostLabel;
    g.appendChild(glbl);
    ghostGroup.appendChild(g);
    ghostMap.set(p.id, g);
  }
  svg.appendChild(ghostGroup);

  // Ground-truth trajectory s*_t
  const truePts = STEPS.map(t => [X0 + t * X_STEP, yOf(TRUE_S[t])]);
  svg.appendChild(svgEl('path', {
    d: linePath(truePts),
    fill: 'none',
    stroke: 'var(--ink)',
    'stroke-width': '1.6',
    'stroke-dasharray': '6 4',
    opacity: '0.78'
  }));
  for (const [tx, ty] of truePts) {
    svg.appendChild(svgEl('circle', {
      cx: tx,
      cy: ty,
      r: 3.2,
      fill: 'var(--reading-paper)',
      stroke: 'var(--ink)',
      'stroke-width': '1.4',
      opacity: '0.85'
    }));
  }

  // Active error cone, rollout branches, predicted mean curve, nodes, and horizon reticle
  const coneEl = svgEl('path', {
    class: 'wm-cone-fill',
    fill: 'var(--accent)',
    'fill-opacity': '0.18',
    stroke: 'var(--accent)',
    'stroke-width': '1.3',
    'stroke-opacity': '0.68'
  });
  svg.appendChild(coneEl);

  const branchEls = BRANCH_OFFSETS.map(() => {
    const bp = svgEl('path', {
      fill: 'none',
      stroke: 'var(--accent)',
      'stroke-width': '1.1',
      opacity: '0.48'
    });
    svg.appendChild(bp);
    return bp;
  });

  const meanPathEl = svgEl('path', {
    fill: 'none',
    stroke: 'var(--accent)',
    'stroke-width': '2.5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round'
  });
  svg.appendChild(meanPathEl);

  const nodeEls = STEPS.map(() => {
    const c = svgEl('circle', {
      r: 4.2,
      fill: 'var(--accent)',
      stroke: 'var(--reading-paper)',
      'stroke-width': '1.5'
    });
    svg.appendChild(c);
    return c;
  });

  const reticleLine = svgEl('line', {
    x1: 0,
    y1: 24,
    x2: 0,
    y2: 270,
    stroke: 'var(--accent)',
    'stroke-width': '1.3',
    'stroke-dasharray': '2 3'
  });
  svg.appendChild(reticleLine);

  let sliderEl = null;
  let stepBadgeEl = null;
  let playBtnEl = null;

  function formatReadout() {
    const spread = activeParadigm.spread[activeStep].toFixed(2);
    const drift = Math.abs(activeParadigm.mean[activeStep] - TRUE_S[activeStep]).toFixed(2);
    return `${activeParadigm.label} · t = ${activeStep}/5 · spread ±${spread} · drift ${drift} rel. units`;
  }

  function updateReadout(announce) {
    const line = formatReadout();
    if (readoutEl) readoutEl.textContent = line;
    if (stepBadgeEl) stepBadgeEl.textContent = `t = ${activeStep}`;
    if (sliderEl && Number(sliderEl.value) !== activeStep) {
      sliderEl.value = String(activeStep);
    }
    if (announce) {
      onStatusChange(`${line}. ${activeParadigm.note}`);
    }
  }

  function renderFrame(mean, spread, horizon) {
    coneEl.setAttribute('d', conePath(mean, spread, horizon));
    BRANCH_OFFSETS.forEach((factor, idx) => {
      branchEls[idx].setAttribute('d', linePath(curvePoints(mean, spread, factor, horizon)));
    });
    meanPathEl.setAttribute('d', linePath(curvePoints(mean, spread, 0, horizon)));

    STEPS.forEach(t => {
      const node = nodeEls[t];
      const x = X0 + t * X_STEP;
      const y = yOf(mean[t]);
      node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      node.setAttribute('opacity', t <= horizon + 0.01 ? '1' : '0');
    });

    const rx = X0 + horizon * X_STEP;
    reticleLine.setAttribute('transform', `translate(${rx.toFixed(1)} 0)`);

    for (const [id, g] of ghostMap.entries()) {
      g.setAttribute('opacity', id === activeParadigm.id ? '0' : '0.46');
    }
  }

  function cancelAnim() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function stopPlayback() {
    playing = false;
    if (playTimer) {
      window.clearTimeout(playTimer);
      playTimer = 0;
    }
    syncPlayButton();
  }

  function syncPlayButton() {
    if (!playBtnEl) return;
    playBtnEl.setAttribute('aria-pressed', playing ? 'true' : 'false');
    playBtnEl.classList.toggle('is-active', playing);
    playBtnEl.textContent = playing ? 'Pause' : 'Play';
  }

  function scheduleNextPlayStep() {
    if (!playing || paused || isReducedMotion()) {
      stopPlayback();
      return;
    }
    playTimer = window.setTimeout(() => {
      playTimer = 0;
      if (!playing || paused || isReducedMotion()) {
        stopPlayback();
        return;
      }
      activeStep = activeStep >= 5 ? 1 : activeStep + 1;
      transitionToTarget();
      updateReadout(false);
      scheduleNextPlayStep();
    }, 900);
  }

  function snapToTarget() {
    cancelAnim();
    curMean = activeParadigm.mean.slice();
    curSpread = activeParadigm.spread.slice();
    curHorizon = activeStep;
    renderFrame(curMean, curSpread, curHorizon);
  }

  function transitionToTarget() {
    if (paused || isReducedMotion()) {
      snapToTarget();
      return;
    }
    cancelAnim();
    const startMean = curMean.slice();
    const startSpread = curSpread.slice();
    const startHorizon = curHorizon;
    const targetMean = activeParadigm.mean;
    const targetSpread = activeParadigm.spread;
    const targetHorizon = activeStep;
    const duration = 220;
    const startTime = performance.now();

    function stepAnim(now) {
      const raw = Math.min(1, (now - startTime) / duration);
      const u = 1 - Math.pow(1 - raw, 3);
      for (let i = 0; i < 6; i += 1) {
        curMean[i] = startMean[i] + (targetMean[i] - startMean[i]) * u;
        curSpread[i] = startSpread[i] + (targetSpread[i] - startSpread[i]) * u;
      }
      curHorizon = startHorizon + (targetHorizon - startHorizon) * u;
      renderFrame(curMean, curSpread, curHorizon);

      if (raw < 1 && !paused) {
        rafId = window.requestAnimationFrame(stepAnim);
      } else {
        rafId = 0;
        if (raw >= 1) snapToTarget();
      }
    }

    rafId = window.requestAnimationFrame(stepAnim);
  }

  const cleanupFns = [];
  const paradigmButtons = [];

  function syncParadigmButtons() {
    paradigmButtons.forEach(btn => {
      const selected = btn.dataset.wmParadigm === activeParadigm.id;
      btn.setAttribute('aria-checked', selected ? 'true' : 'false');
      btn.classList.toggle('is-active', selected);
      btn.tabIndex = selected ? 0 : -1;
    });
  }

  function selectParadigm(id, moveFocus = false) {
    const next = PARADIGMS.find(p => p.id === id);
    if (!next) return;
    activeParadigm = next;
    syncParadigmButtons();
    transitionToTarget();
    updateReadout(true);
    if (moveFocus) {
      const btn = paradigmButtons.find(b => b.dataset.wmParadigm === id);
      if (btn) btn.focus();
    }
  }

  function selectStep(step, fromManual = false) {
    if (fromManual) stopPlayback();
    activeStep = Math.max(1, Math.min(5, step));
    transitionToTarget();
    updateReadout(true);
  }

  const onReducedMotionChange = () => {
    if (isReducedMotion()) {
      stopPlayback();
      snapToTarget();
    }
  };
  if (reducedQuery && typeof reducedQuery.addEventListener === 'function') {
    reducedQuery.addEventListener('change', onReducedMotionChange);
    cleanupFns.push(() => reducedQuery.removeEventListener('change', onReducedMotionChange));
  }

  if (controlsEl) {
    controlsEl.textContent = '';

    const paradigmGroup = document.createElement('div');
    paradigmGroup.className = 'instrument-control-group';
    paradigmGroup.setAttribute('role', 'radiogroup');
    paradigmGroup.setAttribute('aria-label', 'World model paradigm');
    paradigmGroup.style.display = 'flex';
    paradigmGroup.style.flexWrap = 'wrap';
    paradigmGroup.style.gap = '0.5rem';

    PARADIGMS.forEach(p => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'instrument-btn';
      btn.setAttribute('role', 'radio');
      btn.dataset.wmParadigm = p.id;
      btn.textContent = p.label;
      btn.style.minWidth = '44px';
      btn.style.minHeight = '44px';
      const onClick = () => selectParadigm(p.id, false);
      btn.addEventListener('click', onClick);
      cleanupFns.push(() => btn.removeEventListener('click', onClick));
      paradigmGroup.appendChild(btn);
      paradigmButtons.push(btn);
    });

    const onParadigmKeydown = event => {
      const idx = PARADIGMS.findIndex(p => p.id === activeParadigm.id);
      let nextIdx = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIdx = (idx + 1) % PARADIGMS.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIdx = (idx - 1 + PARADIGMS.length) % PARADIGMS.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = PARADIGMS.length - 1;
      if (nextIdx !== null) {
        event.preventDefault();
        selectParadigm(PARADIGMS[nextIdx].id, true);
      }
    };
    paradigmGroup.addEventListener('keydown', onParadigmKeydown);
    cleanupFns.push(() => paradigmGroup.removeEventListener('keydown', onParadigmKeydown));

    const horizonGroup = document.createElement('div');
    horizonGroup.className = 'instrument-control-group instrument-horizon';
    horizonGroup.style.display = 'flex';
    horizonGroup.style.flexWrap = 'wrap';
    horizonGroup.style.alignItems = 'center';
    horizonGroup.style.gap = '0.75rem';

    const sliderLabel = document.createElement('label');
    sliderLabel.className = 'instrument-range-wrap';
    sliderLabel.style.display = 'inline-flex';
    sliderLabel.style.alignItems = 'center';
    sliderLabel.style.gap = '0.5rem';
    sliderLabel.style.minHeight = '44px';
    sliderLabel.style.minWidth = '0';
    sliderLabel.style.flex = '1 1 9rem';

    stepBadgeEl = document.createElement('span');
    stepBadgeEl.className = 'instrument-step-value';
    stepBadgeEl.style.fontFamily = 'var(--font-mono)';
    stepBadgeEl.style.fontVariantNumeric = 'tabular-nums';
    stepBadgeEl.style.minWidth = '3.5ch';
    stepBadgeEl.style.whiteSpace = 'nowrap';
    stepBadgeEl.style.flex = 'none';
    stepBadgeEl.textContent = `t = ${activeStep}`;

    sliderEl = document.createElement('input');
    sliderEl.type = 'range';
    sliderEl.className = 'instrument-range';
    sliderEl.min = '1';
    sliderEl.max = '5';
    sliderEl.step = '1';
    sliderEl.value = String(activeStep);
    sliderEl.setAttribute('aria-label', 'Rollout horizon step t');
    sliderEl.style.minHeight = '44px';
    sliderEl.style.minWidth = '0';
    sliderEl.style.flex = '1 1 6rem';

    const onSliderInput = () => selectStep(Number(sliderEl.value), true);
    sliderEl.addEventListener('input', onSliderInput);
    cleanupFns.push(() => sliderEl.removeEventListener('input', onSliderInput));

    sliderLabel.append(stepBadgeEl, sliderEl);

    playBtnEl = document.createElement('button');
    playBtnEl.type = 'button';
    playBtnEl.className = 'instrument-btn instrument-btn--action';
    playBtnEl.setAttribute('aria-pressed', 'false');
    playBtnEl.textContent = 'Play';
    playBtnEl.style.minWidth = '64px';
    playBtnEl.style.minHeight = '44px';

    const onPlayClick = () => {
      if (isReducedMotion()) {
        selectStep(activeStep >= 5 ? 1 : activeStep + 1, true);
        return;
      }
      if (playing) {
        stopPlayback();
        onStatusChange(`Paused rollout playback at t = ${activeStep}.`);
      } else {
        playing = true;
        syncPlayButton();
        onStatusChange(`Playing rollout steps for ${activeParadigm.label}.`);
        scheduleNextPlayStep();
      }
    };
    playBtnEl.addEventListener('click', onPlayClick);
    cleanupFns.push(() => playBtnEl.removeEventListener('click', onPlayClick));

    horizonGroup.append(sliderLabel, playBtnEl);
    controlsEl.append(paradigmGroup, horizonGroup);
  }

  syncParadigmButtons();
  syncPlayButton();
  snapToTarget();
  canvasEl.replaceChildren(svg);
  updateReadout(false);

  return {
    pause() {
      paused = true;
      stopPlayback();
      snapToTarget();
    },
    resume() {
      paused = false;
    },
    destroy() {
      stopPlayback();
      cancelAnim();
      for (const fn of cleanupFns) fn();
      cleanupFns.length = 0;
    }
  };
}
