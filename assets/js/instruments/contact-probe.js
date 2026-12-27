const SVG_NS = 'http://www.w3.org/2000/svg';

const PLOT = { x0: 282, x1: 466, y0: 54, y1: 236, maxX: 6, maxF: 26 };
const SWEEP_MS = 650;
const SAMPLES = 56;
const BAR_X = 498;
const BAR_W = 122;

const JAM_KNOTS = [
  [0, 0], [0.7, 2.6], [1.4, 7.6], [2.0, 14.0], [2.45, 9.0],
  [2.9, 7.0], [3.55, 11.8], [4.2, 17.0], [4.65, 12.6], [5.0, 13.8]
];

const STATES = [
  {
    id: 'locked',
    label: 'Locked',
    summary: 'Peak 24 N @ 1.2 mm (zero slip)',
    action: 'Release & unlock latch',
    maxDx: 1.2,
    deflectPx: 2.2,
    sample(u) {
      const dx = 1.2 * Math.min(1, u / 0.88);
      const f = 24 * Math.pow(dx / 1.2, 1.55) + (u > 0.88 ? 0.25 * Math.sin((u - 0.88) * 28) : 0);
      return [dx, Math.min(25, Math.max(0, f))];
    }
  },
  {
    id: 'jam',
    label: 'Jam',
    summary: 'Catch-slip 14→7→17 N @ 2.0–4.2 mm',
    action: 'Lift 3° & realign rail',
    maxDx: 5.0,
    deflectPx: 5.5,
    sample(u) {
      const s = Math.max(0, Math.min(1, u)) * (JAM_KNOTS.length - 1);
      const i = Math.min(JAM_KNOTS.length - 2, Math.floor(s));
      const f = s - i;
      const [x0, y0] = JAM_KNOTS[i];
      const [x1, y1] = JAM_KNOTS[i + 1];
      return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
    }
  },
  {
    id: 'friction',
    label: 'Friction',
    summary: 'Linear ramp 0→19 N @ 5.5 mm',
    action: 'Sustain compliant pull',
    maxDx: 5.5,
    deflectPx: 8.5,
    sample(u) {
      const dx = 5.5 * u;
      return [dx, Math.max(0, 19 * u + 0.28 * Math.sin(u * 22) * Math.min(1, u * 3))];
    }
  }
];

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

function posteriorAt(stateIdx, u) {
  if (u < 0.08) return [1 / 3, 1 / 3, 1 / 3];
  if (stateIdx === 0) {
    const p = 1 / 3 + (0.96 - 1 / 3) * sigmoid(11 * (u - 0.36));
    const r = (1 - p) / 2;
    return [p, r, r];
  }
  // Early motion eliminates Locked first; subsequent catch-slip vs. linear ramp separates Jam and Friction
  const dropL = sigmoid(10 * (u - 0.33));
  const resolve = sigmoid(11 * (u - (stateIdx === 1 ? 0.54 : 0.6)));
  const pL = (1 / 3) * (1 - dropL) + 0.02 * dropL;
  const win = (1 - pL) * (0.5 + (0.96 / 0.98 - 0.5) * resolve);
  const lose = Math.max(0.02, 1 - pL - win);
  const sum = pL + win + lose;
  return stateIdx === 1 ? [pL / sum, win / sum, lose / sum] : [pL / sum, lose / sum, win / sum];
}

function entropyBits(probs) {
  let h = 0;
  for (const p of probs) if (p > 1e-9) h -= p * Math.log2(p);
  return h;
}

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function txt(x, y, text, attrs = {}) {
  const node = el('text', {
    x,
    y,
    fill: 'var(--muted)',
    'font-family': 'var(--font-mono)',
    'font-size': '12',
    ...attrs
  });
  node.textContent = text;
  return node;
}

function pxX(dx) {
  return PLOT.x0 + (dx / PLOT.maxX) * (PLOT.x1 - PLOT.x0);
}

function pxY(force) {
  return PLOT.y1 - (force / PLOT.maxF) * (PLOT.y1 - PLOT.y0);
}

function brackets(x0, y0, x1, y1, a = 9) {
  return `M${x0} ${y0 + a}V${y0}H${x0 + a} M${x1 - a} ${y0}H${x1}V${y0 + a} M${x0} ${y1 - a}V${y1}H${x0 + a} M${x1 - a} ${y1}H${x1}V${y1 - a}`;
}

export function mountInstrument(rootEl, options = {}) {
  if (!rootEl) return { pause() {}, resume() {}, destroy() {} };

  const canvasEl = rootEl.querySelector('[data-instrument-canvas]') || rootEl;
  const controlsEl = rootEl.querySelector('[data-instrument-controls]');
  const readoutEl = rootEl.querySelector('[data-instrument-readout]');
  const onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : () => {};
  const mq = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const isReducedMotion = () => Boolean(options.reducedMotion) || Boolean(mq && mq.matches);

  let selectedMode = 'locked';
  let stateIdx = 0;
  let probed = false;
  let sweeping = false;
  let sweepProgress = 0;
  let sweepStart = 0;
  let paused = false;
  let rafId = 0;

  const svg = el('svg', {
    viewBox: '0 0 640 300',
    role: 'img',
    'aria-label': 'Interactive contact probe comparing identical RGB camera view against force-displacement probing and Bayesian state posterior',
    width: '640',
    height: '300'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';

  // Optical corner L-brackets framing the 3 instrumentation zones
  svg.appendChild(el('path', {
    d: `${brackets(16, 16, 226, 284)} ${brackets(244, 16, 476, 284)} ${brackets(492, 16, 626, 284)}`,
    fill: 'none',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.3'
  }));

  // ── Left (x: 16..226): Shared Camera View ──
  svg.append(
    txt(121, 36, 'IDENTICAL RGB FRAME', { 'text-anchor': 'middle', fill: 'var(--ink)', 'font-weight': '600' }),
    el('rect', { x: 26, y: 48, width: 190, height: 188, rx: 2, fill: 'var(--surface)', 'fill-opacity': '0.55', stroke: 'var(--rule)' }),
    el('rect', { x: 132, y: 84, width: 72, height: 116, rx: 2, fill: 'var(--reading-paper)', stroke: 'var(--ink)', 'stroke-width': '1.5' }),
    el('path', { d: 'M72 96H132 M72 188H132 M132 104H204 M132 180H204', fill: 'none', stroke: 'var(--border-ui)', 'stroke-width': '1.2' }),
    el('rect', { x: 138, y: 114, width: 56, height: 56, rx: 2, fill: 'var(--surface)', stroke: 'var(--border-ui)', 'stroke-dasharray': '3 3' })
  );

  const hiddenMark = txt(166, 147, '?', { 'text-anchor': 'middle', 'font-size': '14', 'font-weight': '600' });
  const probeGroup = el('g');
  probeGroup.append(
    el('rect', { x: 68, y: 106, width: 64, height: 72, rx: 2, fill: 'var(--reading-paper)', stroke: 'var(--ink)', 'stroke-width': '1.5' }),
    el('rect', { x: 54, y: 126, width: 14, height: 32, rx: 1.5, fill: 'var(--surface)', stroke: 'var(--ink)', 'stroke-width': '1.4' }),
    el('path', { d: 'M34 142H54 M48 136L54 142L48 148', fill: 'none', stroke: 'var(--accent)', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
  );

  const arrowLine = el('line', { x1: 56, y1: 214, x2: 76, y2: 214, stroke: 'var(--accent)', 'stroke-width': '2', 'stroke-linecap': 'round', opacity: '0.4' });
  const arrowHead = el('path', { d: 'M71 209L78 214L71 219', fill: 'none', stroke: 'var(--accent)', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '0.4' });
  const arrowLabel = txt(121, 219, 'Δx = 0.0 mm');
  const camStatus = txt(121, 266, 'Camera: RGB unchanged', { 'text-anchor': 'middle' });

  svg.append(
    hiddenMark,
    probeGroup,
    el('line', { x1: 132, y1: 80, x2: 132, y2: 204, stroke: 'var(--accent)', 'stroke-width': '1.2', 'stroke-dasharray': '3 3', opacity: '0.7' }),
    arrowLine,
    arrowHead,
    arrowLabel,
    camStatus
  );

  // ── Center (x: 244..476): Force-Displacement Oscilloscope ──
  svg.append(
    txt(254, 36, 'F(t) vs. Δx', { fill: 'var(--ink)', 'font-weight': '600' }),
    txt(466, 36, '0–26 N', { 'text-anchor': 'end' })
  );

  const grid = el('g', { stroke: 'var(--rule)', 'stroke-width': '1', fill: 'none' });
  for (const f of [0, 10, 20, 26]) {
    const gy = pxY(f);
    grid.appendChild(el('line', {
      x1: PLOT.x0, y1: gy.toFixed(1), x2: PLOT.x1, y2: gy.toFixed(1),
      stroke: f ? 'var(--rule)' : 'var(--border-ui)',
      'stroke-dasharray': f ? '2 4' : 'none'
    }));
    svg.appendChild(txt(PLOT.x0 - 7, (gy + 4).toFixed(1), String(f), { 'text-anchor': 'end' }));
  }
  for (const dx of [0, 2, 4, 6]) {
    const gx = pxX(dx);
    grid.appendChild(el('line', {
      x1: gx.toFixed(1), y1: PLOT.y0, x2: gx.toFixed(1), y2: PLOT.y1,
      stroke: dx ? 'var(--rule)' : 'var(--border-ui)',
      'stroke-dasharray': dx ? '2 4' : 'none'
    }));
    svg.appendChild(txt(gx.toFixed(1), 254, String(dx), { 'text-anchor': 'middle' }));
  }
  svg.append(grid, txt((PLOT.x0 + PLOT.x1) / 2, 274, 'Δx (mm)', { 'text-anchor': 'middle' }));

  const flatLine = el('line', { x1: PLOT.x0, y1: PLOT.y1, x2: PLOT.x1, y2: PLOT.y1, stroke: 'var(--muted)', 'stroke-width': '1.6', 'stroke-dasharray': '4 4', opacity: '0.65' });
  const traceFill = el('path', { fill: 'var(--accent)', 'fill-opacity': '0.14', stroke: 'none', d: '' });
  const tracePath = el('path', { fill: 'none', stroke: 'var(--accent)', 'stroke-width': '2.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: '' });
  const beamDot = el('circle', { cx: 0, cy: 0, r: 4, fill: 'var(--accent)', stroke: 'var(--reading-paper)', 'stroke-width': '1.5', opacity: '0' });
  svg.append(flatLine, traceFill, tracePath, beamDot);

  // ── Right (x: 492..626): Live Bayesian Posterior Bars ──
  svg.appendChild(txt(BAR_X, 36, 'POSTERIOR', { fill: 'var(--ink)', 'font-weight': '600' }));
  const barRows = STATES.map((s, i) => {
    const y = 76 + i * 58;
    const nameEl = txt(BAR_X, y, s.label, { fill: 'var(--ink)' });
    const pctEl = txt(BAR_X + BAR_W, y, '33%', { 'text-anchor': 'end' });
    const track = el('rect', { x: BAR_X, y: y + 8, width: BAR_W, height: 16, rx: 2, fill: 'var(--surface)', stroke: 'var(--rule)' });
    const fill = el('rect', { x: BAR_X, y: y + 8, width: (BAR_W / 3).toFixed(1), height: 16, rx: 2, fill: 'var(--border-ui)' });
    svg.append(nameEl, pctEl, track, fill);
    return { nameEl, pctEl, fill };
  });

  svg.appendChild(el('line', { x1: BAR_X, y1: 236, x2: BAR_X + BAR_W, y2: 236, stroke: 'var(--rule)' }));
  const entropyEl = txt(BAR_X, 262, 'H = 1.58 bits');
  svg.appendChild(entropyEl);

  function cancelAnim() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function renderPosterior(probs, highlight) {
    const maxP = Math.max(...probs);
    barRows.forEach((row, i) => {
      const win = highlight && probs[i] === maxP && probs[i] > 0.5;
      row.fill.setAttribute('width', Math.max(2, probs[i] * BAR_W).toFixed(1));
      row.fill.setAttribute('fill', win ? 'var(--accent)' : 'var(--border-ui)');
      row.pctEl.textContent = `${Math.round(probs[i] * 100)}%`;
      row.pctEl.setAttribute('fill', win ? 'var(--accent)' : 'var(--muted)');
      row.nameEl.setAttribute('font-weight', win ? '600' : '400');
    });
    entropyEl.textContent = `H = ${entropyBits(probs).toFixed(2)} bits`;
  }

  function renderSweep(u) {
    flatLine.setAttribute('opacity', u > 0 ? '0.2' : '0.65');
    if (u <= 0) {
      tracePath.setAttribute('d', '');
      traceFill.setAttribute('d', '');
      beamDot.setAttribute('opacity', '0');
      probeGroup.setAttribute('transform', 'translate(0 0)');
      arrowLine.setAttribute('x2', '76');
      arrowLine.setAttribute('opacity', '0.4');
      arrowHead.setAttribute('d', 'M71 209L78 214L71 219');
      arrowHead.setAttribute('opacity', '0.4');
      arrowLabel.textContent = 'Δx = 0.0 mm';
      hiddenMark.textContent = '?';
      camStatus.textContent = 'Camera: RGB unchanged';
      renderPosterior([1 / 3, 1 / 3, 1 / 3], false);
      return;
    }

    const st = STATES[stateIdx];
    const pts = [];
    const steps = Math.max(2, Math.ceil(u * SAMPLES));
    for (let i = 0; i <= steps; i += 1) {
      const [dx, f] = st.sample((i / steps) * u);
      pts.push([pxX(dx), pxY(f), dx]);
    }
    const lineD = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const last = pts[pts.length - 1];
    tracePath.setAttribute('d', lineD);
    traceFill.setAttribute('d', `${lineD} L${last[0].toFixed(1)} ${PLOT.y1} L${pts[0][0].toFixed(1)} ${PLOT.y1} Z`);
    beamDot.setAttribute('transform', `translate(${last[0].toFixed(1)} ${last[1].toFixed(1)})`);
    beamDot.setAttribute('opacity', '1');

    const shift = (last[2] / st.maxDx) * st.deflectPx;
    const jitter = st.id === 'jam' ? Math.sin(u * 24) * 1.4 : 0;
    probeGroup.setAttribute('transform', `translate(${shift.toFixed(1)} ${jitter.toFixed(1)})`);

    const tipX = 76 + shift * 3.4;
    arrowLine.setAttribute('x2', tipX.toFixed(1));
    arrowLine.setAttribute('opacity', '1');
    arrowHead.setAttribute('d', `M${(tipX - 5).toFixed(1)} 209L${(tipX + 2).toFixed(1)} 214L${(tipX - 5).toFixed(1)} 219`);
    arrowHead.setAttribute('opacity', '1');
    arrowLabel.textContent = `Δx = ${last[2].toFixed(1)} mm`;
    hiddenMark.textContent = u >= 0.99 ? st.label[0] : '?';
    camStatus.textContent = u >= 0.99 ? 'RGB same · force resolves' : 'Probing contact…';

    renderPosterior(posteriorAt(stateIdx, u), u >= 0.55);
  }

  function updateReadout(finalized, announce) {
    let text;
    if (!probed && !sweeping) {
      text = 'Camera only · Posterior: 33% Locked · 33% Jam · 33% Friction · H = 1.58 bits';
    } else if (!finalized) {
      const p = posteriorAt(stateIdx, sweepProgress);
      const r = p.map(v => Math.round(v * 100));
      text = `Probing · Posterior: ${r[0]}% Locked · ${r[1]}% Jam · ${r[2]}% Friction · H = ${entropyBits(p).toFixed(2)} bits`;
    } else {
      const st = STATES[stateIdx];
      const tag = selectedMode === 'mystery' ? `Mystery → ${st.label}` : st.label;
      text = `Probed (${tag}, 96%) · ${st.summary} · Action: ${st.action}`;
    }
    if (readoutEl) readoutEl.textContent = text;
    if (announce) onStatusChange(text);
  }

  function tick(now) {
    if (paused || !sweeping) {
      rafId = 0;
      return;
    }
    sweepProgress = Math.min(1, (now - sweepStart) / SWEEP_MS);
    renderSweep(sweepProgress);
    if (sweepProgress >= 1) {
      sweeping = false;
      probed = true;
      rafId = 0;
      syncActions();
      updateReadout(true, true);
    } else {
      updateReadout(false, false);
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function observeCamera(announce = true) {
    cancelAnim();
    sweeping = false;
    probed = false;
    sweepProgress = 0;
    renderSweep(0);
    syncActions();
    updateReadout(false, announce);
  }

  function runMicroProbe() {
    cancelAnim();
    if (isReducedMotion() || paused) {
      sweeping = false;
      probed = true;
      sweepProgress = 1;
      renderSweep(1);
      syncActions();
      updateReadout(true, true);
      return;
    }
    probed = false;
    sweeping = true;
    sweepProgress = 0;
    sweepStart = performance.now();
    renderSweep(0);
    syncActions();
    updateReadout(false, false);
    rafId = window.requestAnimationFrame(tick);
  }

  const cleanup = [];
  if (mq && typeof mq.addEventListener === 'function') {
    const onMotionChange = () => {
      if (isReducedMotion() && sweeping) {
        cancelAnim();
        sweeping = false;
        probed = true;
        sweepProgress = 1;
        renderSweep(1);
        syncActions();
        updateReadout(true, true);
      }
    };
    mq.addEventListener('change', onMotionChange);
    cleanup.push(() => mq.removeEventListener('change', onMotionChange));
  }
  const modeBtns = [];
  let observeBtn = null;
  let probeBtn = null;

  function mkBtn(label, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.style.minWidth = '44px';
    b.style.minHeight = '44px';
    b.addEventListener('click', onClick);
    cleanup.push(() => b.removeEventListener('click', onClick));
    return b;
  }

  function syncModes() {
    modeBtns.forEach(b => {
      const on = b.dataset.cpState === selectedMode;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.classList.toggle('is-active', on);
      b.tabIndex = on ? 0 : -1;
    });
  }

  function syncActions() {
    if (observeBtn) {
      const isCam = !probed && !sweeping;
      observeBtn.setAttribute('aria-pressed', isCam ? 'true' : 'false');
      observeBtn.classList.toggle('is-active', isCam);
    }
    if (probeBtn) probeBtn.setAttribute('aria-pressed', probed || sweeping ? 'true' : 'false');
  }

  function selectMode(modeId, moveFocus = false) {
    selectedMode = modeId;
    if (modeId === 'mystery') {
      const pool = [0, 1, 2].filter(i => i !== stateIdx);
      stateIdx = pool[Math.floor(Math.random() * pool.length)];
    } else {
      stateIdx = Math.max(0, STATES.findIndex(s => s.id === modeId));
    }
    syncModes();
    observeCamera(true);
    if (moveFocus) {
      const b = modeBtns.find(x => x.dataset.cpState === modeId);
      if (b) b.focus();
    }
  }

  if (controlsEl) {
    controlsEl.textContent = '';
    const modes = ['locked', 'jam', 'friction', 'mystery'];
    const labels = ['Locked', 'Jam', 'Friction', 'Mystery'];

    const stateGroup = document.createElement('div');
    stateGroup.className = 'instrument-control-group';
    stateGroup.setAttribute('role', 'radiogroup');
    stateGroup.setAttribute('aria-label', 'Hidden contact state');

    modes.forEach((id, i) => {
      const b = mkBtn(labels[i], 'instrument-btn', () => selectMode(id, false));
      b.setAttribute('role', 'radio');
      b.dataset.cpState = id;
      stateGroup.appendChild(b);
      modeBtns.push(b);
    });

    const onKey = ev => {
      const idx = modes.indexOf(selectedMode);
      let next = null;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = (idx + 1) % modes.length;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = (idx + modes.length - 1) % modes.length;
      else if (ev.key === 'Home') next = 0;
      else if (ev.key === 'End') next = modes.length - 1;
      if (next !== null) {
        ev.preventDefault();
        selectMode(modes[next], true);
      }
    };
    stateGroup.addEventListener('keydown', onKey);
    cleanup.push(() => stateGroup.removeEventListener('keydown', onKey));

    const actGroup = document.createElement('div');
    actGroup.className = 'instrument-control-group';
    actGroup.setAttribute('role', 'group');
    actGroup.setAttribute('aria-label', 'Sensing actions');
    observeBtn = mkBtn('Observe (Camera)', 'instrument-btn', () => observeCamera(true));
    probeBtn = mkBtn('Run Micro-Probe', 'instrument-btn instrument-btn--action', () => runMicroProbe());
    actGroup.append(observeBtn, probeBtn);

    controlsEl.append(stateGroup, actGroup);
  }

  syncModes();
  syncActions();
  renderSweep(0);
  canvasEl.replaceChildren(svg);
  updateReadout(false, false);

  return {
    pause() {
      paused = true;
      cancelAnim();
    },
    resume() {
      paused = false;
      if (sweeping && !isReducedMotion()) {
        sweepStart = performance.now() - sweepProgress * SWEEP_MS;
        rafId = window.requestAnimationFrame(tick);
      }
    },
    destroy() {
      cancelAnim();
      for (const fn of cleanup) fn();
      cleanup.length = 0;
    }
  };
}
