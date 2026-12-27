const SVG_NS = 'http://www.w3.org/2000/svg';

const TRIAL_MIN = 1.5;
const LLM_TRIAL_SEC = 10;
const LLM_WORKERS = 10000;
const PLAN_OVERHEAD = 0.06;

const SPEEDUPS = [1, 2, 5, 10, 25, 50, 100];
const FLEETS = [1, 4, 8, 25, 100, 500];
const FAILURE_RATES = [
  { label: '10%', n: 430 },
  { label: '2%', n: 2300 },
  { label: '1%', n: 4600 },
  { label: '0.1%', n: 47000 }
];
const PRESETS = [
  { label: 'Lab (1)', fleetIdx: 0 },
  { label: 'ENPIRE (8)', fleetIdx: 2 },
  { label: 'Factory (100)', fleetIdx: 4 }
];

// Log10 timeline from 10 ms (1/6000 min) to 100 days (144,000 min) so LLM RL collapse and physical wall stay legible
const LOG_MIN = Math.log10(1 / 6000);
const LOG_MAX = Math.log10(100 * 1440);
const CHART = { x0: 28, x1: 612, w: 584 };
const TICKS = [
  { min: 1 / 600, label: '0.1s' },
  { min: 1 / 60, label: '1s' },
  { min: 1, label: '1m' },
  { min: 60, label: '1h' },
  { min: 1440, label: '1d' },
  { min: 144000, label: '100d' }
];
const FLOOR_COLOR = 'var(--signal-hazard)';
const ANIM_MS = 180;

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function logWidth(minutes) {
  const clamped = Math.max(1 / 6000, Math.min(144000, minutes));
  const frac = (Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN);
  return Math.max(4, Math.min(CHART.w, frac * CHART.w));
}

function fmtTime(minutes) {
  const secs = minutes * 60;
  if (secs < 0.1) return `${Math.max(1, Math.round(secs * 1000))}ms`;
  if (secs < 60) return `${secs < 10 ? secs.toFixed(1) : Math.round(secs)}s`;
  if (minutes < 60) return `${minutes < 10 ? minutes.toFixed(1) : Math.round(minutes)}m`;
  const hrs = minutes / 60;
  if (hrs < 24) return `${hrs.toFixed(1)}h`;
  return `${(hrs / 24).toFixed(1)}d`;
}

function computeMetrics(speedupIdx, fleetIdx, rateIdx) {
  const speedup = SPEEDUPS[speedupIdx];
  const fleet = FLEETS[fleetIdx];
  const rate = FAILURE_RATES[rateIdx];
  const n = rate.n;

  // Discrete batch wall-clock time: digital LLM RL batches vs. real-robot physical floor + shrinking compute slice
  const tLlmMin = ((Math.ceil(n / LLM_WORKERS) * LLM_TRIAL_SEC) / 60) / speedup;
  const tPhysMin = Math.ceil(n / fleet) * TRIAL_MIN;
  const tPlanMin = (PLAN_OVERHEAD * tPhysMin) / speedup;
  const tRobotMin = tPhysMin + tPlanMin;
  const netSpeedup = ((1 + PLAN_OVERHEAD) * tPhysMin) / tRobotMin;
  const physPct = (tPhysMin / tRobotMin) * 100;

  const llmW = logWidth(tLlmMin);
  const physW = logWidth(tPhysMin);
  // Exact log-axis delta so the stacked bar endpoint sits directly on the log scale
  const planW = Math.max(0, logWidth(tRobotMin) - physW);

  return {
    speedup,
    fleet,
    pLabel: rate.label,
    n,
    tLlmMin,
    tPhysMin,
    tPlanMin,
    tRobotMin,
    netSpeedup,
    physPct,
    llmW,
    physW,
    planW
  };
}

function fmtPct(pct) {
  return pct >= 99.5 ? pct.toFixed(1) : String(Math.round(pct));
}

export function mountInstrument(rootEl, options = {}) {
  if (!rootEl) return { pause() {}, resume() {}, destroy() {} };

  const canvasEl = rootEl.querySelector('[data-instrument-canvas]') || rootEl;
  const controlsEl = rootEl.querySelector('[data-instrument-controls]');
  const readoutEl = rootEl.querySelector('[data-instrument-readout]');
  const onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : () => {};
  const reducedQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const isReducedMotion = () => Boolean(reducedQuery && reducedQuery.matches);

  // Default: 1x compute, ENPIRE (8) robots, p = 1% (N = 4,600)
  let speedupIdx = 0;
  let fleetIdx = 2;
  let rateIdx = 2;
  let paused = false;
  let rafId = 0;

  let target = computeMetrics(speedupIdx, fleetIdx, rateIdx);
  let curLlmW = target.llmW;
  let curPhysW = target.physW;
  let curPlanW = target.planW;

  const svg = svgEl('svg', {
    viewBox: '0 0 640 300',
    role: 'img',
    'aria-label': 'Log-scale comparison of LLM RL compute clock against physical robot wall-clock evaluation floor and Amdahl speedup ceiling',
    width: '640',
    height: '300'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';

  // Optical corner L-brackets
  const arm = 10;
  svg.appendChild(svgEl('path', {
    d: [
      `M14 ${14 + arm} V14 H${14 + arm}`,
      `M${626 - arm} 14 H626 V${14 + arm}`,
      `M14 ${286 - arm} V286 H${14 + arm}`,
      `M${626 - arm} 286 H626 V${286 - arm}`
    ].join(' '),
    fill: 'none',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.3',
    'stroke-linecap': 'square'
  }));

  // Header strip
  const headerLeft = svgEl('text', {
    x: CHART.x0,
    y: 34,
    fill: 'var(--muted)',
    'font-family': 'var(--font-mono)',
    'font-size': '12',
    'font-weight': '600'
  });
  headerLeft.textContent = 'LOG-SCALE WALL CLOCK (10ms → 100d)';
  svg.appendChild(headerLeft);

  const headerRight = svgEl('text', {
    x: CHART.x1,
    y: 34,
    'text-anchor': 'end',
    fill: 'var(--ink)',
    'font-family': 'var(--font-mono)',
    'font-size': '12'
  });
  svg.appendChild(headerRight);

  // Vertical log-scale gridlines and bottom axis ticks
  const gridGroup = svgEl('g', { stroke: 'var(--rule)', 'stroke-width': '1', fill: 'none' });
  TICKS.forEach((tick, idx) => {
    const gx = CHART.x0 + logWidth(tick.min);
    gridGroup.appendChild(svgEl('line', {
      x1: gx.toFixed(1),
      y1: 48,
      x2: gx.toFixed(1),
      y2: 192,
      'stroke-dasharray': '2 4'
    }));
    const tlbl = svgEl('text', {
      x: gx.toFixed(1),
      y: 209,
      'text-anchor': idx === TICKS.length - 1 ? 'end' : 'middle',
      fill: 'var(--muted)',
      'font-family': 'var(--font-mono)',
      'font-size': '12'
    });
    tlbl.textContent = tick.label;
    svg.appendChild(tlbl);
  });
  gridGroup.appendChild(svgEl('line', {
    x1: CHART.x0,
    y1: 192,
    x2: CHART.x1,
    y2: 192,
    stroke: 'var(--border-ui)'
  }));
  svg.appendChild(gridGroup);

  // ── Bar 1: LLM RL · compute clock ──
  const llmLabel = svgEl('text', {
    x: CHART.x0,
    y: 62,
    fill: 'var(--accent)',
    'font-family': 'var(--font-mono)',
    'font-size': '12.5',
    'font-weight': '600'
  });
  llmLabel.textContent = 'LLM RL · compute clock';
  svg.appendChild(llmLabel);

  const llmValText = svgEl('text', {
    x: CHART.x1,
    y: 62,
    'text-anchor': 'end',
    fill: 'var(--accent)',
    'font-family': 'var(--font-mono)',
    'font-size': '12.5',
    'font-weight': '600'
  });
  svg.appendChild(llmValText);

  svg.appendChild(svgEl('rect', {
    x: CHART.x0,
    y: 70,
    width: CHART.w,
    height: 22,
    rx: 2,
    fill: 'var(--surface)',
    stroke: 'var(--rule)',
    'stroke-width': '1'
  }));
  const llmBar = svgEl('rect', {
    x: CHART.x0,
    y: 70,
    width: curLlmW.toFixed(1),
    height: 22,
    rx: 2,
    fill: 'var(--accent)'
  });
  svg.appendChild(llmBar);

  // ── Bar 2: Real robot · wall clock (Physical floor + shrinking compute slice) ──
  const robotLabel = svgEl('text', {
    x: CHART.x0,
    y: 118,
    fill: 'var(--ink)',
    'font-family': 'var(--font-mono)',
    'font-size': '12.5',
    'font-weight': '600'
  });
  robotLabel.textContent = 'Real robot · wall clock';
  svg.appendChild(robotLabel);

  const robotValText = svgEl('text', {
    x: CHART.x1,
    y: 118,
    'text-anchor': 'end',
    fill: 'var(--ink)',
    'font-family': 'var(--font-mono)',
    'font-size': '12.5',
    'font-weight': '600'
  });
  svg.appendChild(robotValText);

  svg.appendChild(svgEl('rect', {
    x: CHART.x0,
    y: 126,
    width: CHART.w,
    height: 28,
    rx: 2,
    fill: 'var(--surface)',
    stroke: 'var(--rule)',
    'stroke-width': '1'
  }));

  const physBar = svgEl('rect', {
    x: CHART.x0,
    y: 126,
    width: curPhysW.toFixed(1),
    height: 28,
    rx: 2,
    fill: FLOOR_COLOR
  });
  const planBar = svgEl('rect', {
    x: (CHART.x0 + curPhysW).toFixed(1),
    y: 126,
    width: curPlanW.toFixed(1),
    height: 28,
    fill: 'var(--accent)',
    'fill-opacity': '0.78'
  });
  const floorLabel = svgEl('text', {
    x: CHART.x0 + 8,
    y: 144,
    fill: 'var(--reading-paper)',
    'font-family': 'var(--font-mono)',
    'font-size': '12',
    'font-weight': '600'
  });
  floorLabel.textContent = 'Physical floor';

  const wallMarker = svgEl('line', {
    x1: (CHART.x0 + curPhysW).toFixed(1),
    y1: 122,
    x2: (CHART.x0 + curPhysW).toFixed(1),
    y2: 160,
    stroke: FLOOR_COLOR,
    'stroke-width': '1.6',
    'stroke-dasharray': '3 2'
  });
  svg.append(physBar, planBar, floorLabel, wallMarker);

  // Compact inline legend beneath Bar 2
  svg.appendChild(svgEl('rect', { x: CHART.x0, y: 168, width: 10, height: 10, rx: 1, fill: FLOOR_COLOR }));
  const leg1 = svgEl('text', { x: CHART.x0 + 16, y: 177, fill: 'var(--muted)', 'font-family': 'var(--font-mono)', 'font-size': '12' });
  leg1.textContent = 'Physical floor (⌈N/R⌉ · 1.5m)';
  svg.appendChild(leg1);

  svg.appendChild(svgEl('rect', { x: 274, y: 168, width: 10, height: 10, rx: 1, fill: 'var(--accent)', 'fill-opacity': '0.78' }));
  const leg2 = svgEl('text', { x: 290, y: 177, fill: 'var(--muted)', 'font-family': 'var(--font-mono)', 'font-size': '12' });
  leg2.textContent = 'Compute slice (shrinks with speedup)';
  svg.appendChild(leg2);

  // ── Bottom compact Amdahl Speedup Ceiling panel ──
  svg.appendChild(svgEl('rect', {
    x: CHART.x0,
    y: 222,
    width: CHART.w,
    height: 52,
    rx: 2,
    fill: 'var(--surface)',
    stroke: 'var(--border-ui)',
    'stroke-width': '1'
  }));
  const amdahlTitle = svgEl('text', {
    x: CHART.x0 + 14,
    y: 242,
    fill: 'var(--muted)',
    'font-family': 'var(--font-mono)',
    'font-size': '12',
    'font-weight': '600'
  });
  amdahlTitle.textContent = 'AMDAHL SPEEDUP CEILING';
  svg.appendChild(amdahlTitle);

  const amdahlSpeedup = svgEl('text', {
    x: CHART.x0 + 14,
    y: 263,
    fill: 'var(--ink)',
    'font-family': 'var(--font-mono)',
    'font-size': '13',
    'font-weight': '600'
  });
  svg.appendChild(amdahlSpeedup);

  const amdahlDot = svgEl('circle', { cx: 432, cy: 248, r: 4.5, fill: FLOOR_COLOR });
  const amdahlBound = svgEl('text', {
    x: CHART.x1 - 14,
    y: 253,
    'text-anchor': 'end',
    fill: 'var(--ink)',
    'font-family': 'var(--font-mono)',
    'font-size': '13',
    'font-weight': '600'
  });
  svg.append(amdahlDot, amdahlBound);

  function cancelAnim() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function renderBars(llmW, physW, planW) {
    llmBar.setAttribute('width', llmW.toFixed(1));
    physBar.setAttribute('width', physW.toFixed(1));
    planBar.setAttribute('x', (CHART.x0 + physW).toFixed(1));
    planBar.setAttribute('width', planW.toFixed(1));

    const wx = (CHART.x0 + physW).toFixed(1);
    wallMarker.setAttribute('x1', wx);
    wallMarker.setAttribute('x2', wx);

    if (physW >= 118) {
      floorLabel.setAttribute('x', String(CHART.x0 + 8));
      floorLabel.setAttribute('fill', 'var(--reading-paper)');
    } else {
      floorLabel.setAttribute('x', (CHART.x0 + physW + planW + 8).toFixed(1));
      floorLabel.setAttribute('fill', 'var(--ink)');
    }
  }

  function renderText(m, announce) {
    const pctStr = fmtPct(m.physPct);
    const llmStr = fmtTime(m.tLlmMin);
    const robotStr = fmtTime(m.tRobotMin);
    const floorStr = fmtTime(m.tPhysMin);

    headerRight.textContent = `N = ${m.n.toLocaleString('en-US')} trials · R = ${m.fleet}`;
    llmValText.textContent = `${llmStr} (${m.speedup}×)`;
    robotValText.textContent = `${robotStr} (floor ${floorStr})`;
    amdahlSpeedup.textContent = `Compute ${m.speedup}× → Net Robot ${m.netSpeedup.toFixed(2)}×`;
    amdahlBound.textContent = `${pctStr}% physics-bound`;

    // Keep terracotta indicator dot cleanly left of the right-aligned text
    const boundChars = amdahlBound.textContent.length;
    amdahlDot.setAttribute('cx', String(Math.max(360, CHART.x1 - 24 - boundChars * 8)));

    const readout = `${m.speedup}× compute · ${m.fleet} ${m.fleet === 1 ? 'robot' : 'robots'} · p = ${m.pLabel} (N = ${m.n.toLocaleString('en-US')}) · LLM RL ${llmStr} vs. Robot ${robotStr} (${pctStr}% physics-bound)`;
    if (readoutEl) readoutEl.textContent = readout;
    if (announce) onStatusChange(readout);
  }

  function snapToTarget() {
    cancelAnim();
    curLlmW = target.llmW;
    curPhysW = target.physW;
    curPlanW = target.planW;
    renderBars(curLlmW, curPhysW, curPlanW);
  }

  function applyUpdate(announce) {
    target = computeMetrics(speedupIdx, fleetIdx, rateIdx);
    renderText(target, announce);
    syncControls();

    if (paused || isReducedMotion()) {
      snapToTarget();
      return;
    }

    cancelAnim();
    const sLlm = curLlmW;
    const sPhys = curPhysW;
    const sPlan = curPlanW;
    const t0 = performance.now();

    function step(now) {
      if (paused) {
        rafId = 0;
        return;
      }
      const raw = Math.min(1, (now - t0) / ANIM_MS);
      const u = 1 - Math.pow(1 - raw, 3);
      curLlmW = sLlm + (target.llmW - sLlm) * u;
      curPhysW = sPhys + (target.physW - sPhys) * u;
      curPlanW = sPlan + (target.planW - sPlan) * u;
      renderBars(curLlmW, curPhysW, curPlanW);
      if (raw < 1) rafId = window.requestAnimationFrame(step);
      else rafId = 0;
    }

    rafId = window.requestAnimationFrame(step);
  }

  const cleanupFns = [];
  if (reducedQuery && typeof reducedQuery.addEventListener === 'function') {
    const onMotionChange = () => {
      if (isReducedMotion()) snapToTarget();
    };
    reducedQuery.addEventListener('change', onMotionChange);
    cleanupFns.push(() => reducedQuery.removeEventListener('change', onMotionChange));
  }
  const presetBtns = [];
  let speedupSlider = null;
  let speedupValEl = null;
  let fleetSlider = null;
  let fleetValEl = null;
  let rateSlider = null;
  let rateValEl = null;

  function syncControls() {
    presetBtns.forEach(btn => {
      const active = Number(btn.dataset.rsiPreset) === fleetIdx;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.classList.toggle('is-active', active);
    });
    if (speedupSlider) {
      speedupSlider.value = String(speedupIdx);
      speedupSlider.setAttribute('aria-valuetext', `${SPEEDUPS[speedupIdx]} times compute speedup`);
    }
    if (speedupValEl) speedupValEl.textContent = `${SPEEDUPS[speedupIdx]}×`;

    if (fleetSlider) {
      fleetSlider.value = String(fleetIdx);
      fleetSlider.setAttribute('aria-valuetext', `${FLEETS[fleetIdx]} robots`);
    }
    if (fleetValEl) fleetValEl.textContent = String(FLEETS[fleetIdx]);

    if (rateSlider) {
      rateSlider.value = String(rateIdx);
      const r = FAILURE_RATES[rateIdx];
      rateSlider.setAttribute('aria-valuetext', `${r.label} target failure rate, ${r.n} trials`);
    }
    if (rateValEl) rateValEl.textContent = FAILURE_RATES[rateIdx].label;
  }

  function makeSlider(labelText, max, initIdx, onUpdate) {
    const wrap = document.createElement('label');
    wrap.className = 'instrument-slider';
    wrap.style.display = 'grid';
    wrap.style.gap = '0.25rem';
    wrap.style.minWidth = '0';

    const top = document.createElement('span');
    top.style.display = 'flex';
    top.style.justifyContent = 'space-between';
    top.style.alignItems = 'baseline';
    top.style.gap = '0.5rem';
    top.style.fontFamily = 'var(--font-mono)';
    top.style.fontSize = '0.78rem';

    const lbl = document.createElement('span');
    lbl.className = 'instrument-controls__label';
    lbl.style.marginInlineEnd = '0';
    lbl.textContent = labelText;

    const val = document.createElement('span');
    val.style.color = 'var(--ink)';
    val.style.fontWeight = '600';
    val.style.fontVariantNumeric = 'tabular-nums';

    top.append(lbl, val);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = String(max);
    input.step = '1';
    input.value = String(initIdx);
    input.setAttribute('aria-label', labelText);
    input.style.width = '100%';
    input.style.minHeight = '44px';

    const onInput = () => onUpdate(Number(input.value), false);
    const onChange = () => onUpdate(Number(input.value), true);
    input.addEventListener('input', onInput);
    input.addEventListener('change', onChange);
    cleanupFns.push(() => {
      input.removeEventListener('input', onInput);
      input.removeEventListener('change', onChange);
    });

    wrap.append(top, input);
    return { wrap, input, val };
  }

  if (controlsEl) {
    controlsEl.textContent = '';

    const presetRow = document.createElement('div');
    presetRow.className = 'instrument-control-group';
    presetRow.setAttribute('role', 'group');
    presetRow.setAttribute('aria-label', 'Deployment presets');

    PRESETS.forEach(p => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'instrument-btn';
      btn.dataset.rsiPreset = String(p.fleetIdx);
      btn.textContent = p.label;
      btn.style.minWidth = '44px';
      btn.style.minHeight = '44px';
      const onClick = () => {
        fleetIdx = p.fleetIdx;
        applyUpdate(true);
      };
      btn.addEventListener('click', onClick);
      cleanupFns.push(() => btn.removeEventListener('click', onClick));
      presetRow.appendChild(btn);
      presetBtns.push(btn);
    });

    const sliderGrid = document.createElement('div');
    sliderGrid.className = 'instrument-sliders';
    sliderGrid.style.display = 'grid';
    sliderGrid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(168px, 1fr))';
    sliderGrid.style.columnGap = '1.5rem';
    sliderGrid.style.rowGap = '0.75rem';
    sliderGrid.style.width = '100%';

    const s1 = makeSlider('Compute speedup', SPEEDUPS.length - 1, speedupIdx, (v, announce) => {
      speedupIdx = v;
      applyUpdate(announce);
    });
    speedupSlider = s1.input;
    speedupValEl = s1.val;

    const s2 = makeSlider('Robot fleet R', FLEETS.length - 1, fleetIdx, (v, announce) => {
      fleetIdx = v;
      applyUpdate(announce);
    });
    fleetSlider = s2.input;
    fleetValEl = s2.val;

    const s3 = makeSlider('Target failure rate p', FAILURE_RATES.length - 1, rateIdx, (v, announce) => {
      rateIdx = v;
      applyUpdate(announce);
    });
    rateSlider = s3.input;
    rateValEl = s3.val;

    sliderGrid.append(s1.wrap, s2.wrap, s3.wrap);
    controlsEl.append(presetRow, sliderGrid);
  }

  renderBars(curLlmW, curPhysW, curPlanW);
  renderText(target, false);
  syncControls();
  canvasEl.replaceChildren(svg);

  return {
    pause() {
      paused = true;
      snapToTarget();
    },
    resume() {
      paused = false;
    },
    destroy() {
      cancelAnim();
      for (const fn of cleanupFns) fn();
      cleanupFns.length = 0;
    }
  };
}
