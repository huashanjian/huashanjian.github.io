const SVG_NS = 'http://www.w3.org/2000/svg';
const SAFE = '#1f7a5a';
const HAZARD = '#c4552d';
const ANIM_MS = 180;
const BAR_X = 28;
const BAR_W = 584;

let instSeq = 0;

const SYSTEMS = [
  { key: 'vla', name: 'Hybrid VLA (train-only future)', loop: '35 Hz (28 ms)' },
  { key: 'latent', name: 'Latent WAM (LaWAM-style)', loop: '5.4 Hz (185 ms)' },
  { key: 'pixel', name: 'Pixel WAM (video rollout)', loop: '1.1 Hz (920 ms)' }
];

const SLIDER_SPECS = [
  { key: 'hazard', label: 'Irreversible hazard', init: 60 },
  { key: 'speed', label: 'Scene speed', init: 35 },
  { key: 'cf', label: 'Counterfactual data', init: 65 }
];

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
    'font-size': '11.5',
    ...attrs
  });
  node.textContent = text;
  return node;
}

function clampPct(v) {
  return Math.max(12, Math.min(96, Math.round(v)));
}

function evaluate(hazard, speed, cf) {
  const h = hazard / 100;
  const s = speed / 100;
  const c = cf / 100;

  const vla = clampPct(87 + 3 * c - 46 * Math.pow(h, 1.1) - 4 * s);
  const latent = clampPct(83 + 5 * c - 44 * h * (1 - 0.8 * c) - 18 * Math.pow(s, 1.2));
  const pixel = clampPct(76 + 8 * c - 48 * h * (1 - 0.88 * c) - 44 * Math.pow(s, 1.05) + 9 * h * c * Math.pow(1 - s, 1.6));

  const bottleneck = cf < 35 && hazard >= 50;
  let winner = 'vla';
  let verdict = 'Hybrid VLA wins';
  let margin = '';

  if (bottleneck) {
    winner = null;
    verdict = 'Data bottleneck: collect counterfactuals first';
    margin = 'CF < 35% & Hazard ≥ 50%';
  } else if (vla >= latent && vla >= pixel) {
    winner = 'vla';
    verdict = 'Hybrid VLA wins';
    const d = vla - Math.max(latent, pixel);
    margin = d > 0 ? `+${d} pp over runner-up` : 'Tied on score · faster loop';
  } else if (latent >= pixel) {
    winner = 'latent';
    verdict = 'Latent WAM wins';
    const d = latent - Math.max(vla, pixel);
    margin = d > 0 ? `+${d} pp over runner-up` : 'Tied on score · 5× faster';
  } else {
    winner = 'pixel';
    verdict = 'Pixel WAM wins';
    margin = `+${pixel - Math.max(vla, latent)} pp · low-speed edge`;
  }

  return { hazard, speed, cf, scores: [vla, latent, pixel], bottleneck, winner, verdict, margin };
}

export function mountInstrument(rootEl, options = {}) {
  if (!rootEl) return { pause() {}, resume() {}, destroy() {} };

  const uid = `wt-${++instSeq}`;
  const canvasEl = rootEl.querySelector('[data-instrument-canvas]') || rootEl;
  const controlsEl = rootEl.querySelector('[data-instrument-controls]');
  const readoutEl = rootEl.querySelector('[data-instrument-readout]');
  const onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : () => {};
  const mq = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const isReducedMotion = () => Boolean(options.reducedMotion) || Boolean(mq && mq.matches);

  const state = { hazard: 60, speed: 35, cf: 65 };
  let target = evaluate(state.hazard, state.speed, state.cf);
  let curWidths = target.scores.map(p => (p / 100) * BAR_W);
  let paused = false;
  let rafId = 0;

  const svg = el('svg', {
    viewBox: '0 0 640 300',
    role: 'img',
    'aria-label': 'Interactive benchmark comparing Hybrid VLA, Latent WAM, and Pixel WAM effective success rate and control loop frequency across hazard, scene speed, and counterfactual data',
    width: '640',
    height: '300'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';

  const defs = el('defs');
  const warnPat = el('pattern', {
    id: `${uid}-warn`,
    width: '8',
    height: '8',
    patternUnits: 'userSpaceOnUse',
    patternTransform: 'rotate(45)'
  });
  warnPat.append(
    el('rect', { width: '8', height: '8', fill: HAZARD, 'fill-opacity': '0.26' }),
    el('line', { x1: '0', y1: '0', x2: '0', y2: '8', stroke: HAZARD, 'stroke-width': '2', 'stroke-opacity': '0.45' })
  );
  defs.appendChild(warnPat);
  svg.appendChild(defs);

  const arm = 10;
  svg.appendChild(el('path', {
    d: [
      `M14 ${14 + arm}V14H${14 + arm}`,
      `M${626 - arm} 14H626V${14 + arm}`,
      `M14 ${286 - arm}V286H${14 + arm}`,
      `M${626 - arm} 286H626V${286 - arm}`
    ].join(' '),
    fill: 'none',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.3'
  }));

  const headerRight = txt(BAR_X + BAR_W, 34, '', { 'text-anchor': 'end', fill: 'var(--ink)' });
  svg.append(
    txt(BAR_X, 34, 'SAME DATA, SAME BUDGET · EFFECTIVE SUCCESS (%)', { fill: 'var(--muted)', 'font-weight': '600' }),
    headerRight
  );

  // Percentage vertical gridlines (0..100%)
  const grid = el('g', { stroke: 'var(--rule)', 'stroke-width': '1', fill: 'none' });
  [0, 25, 50, 75, 100].forEach(pct => {
    const gx = BAR_X + (pct / 100) * BAR_W;
    grid.appendChild(el('line', { x1: gx.toFixed(1), y1: 48, x2: gx.toFixed(1), y2: 196, 'stroke-dasharray': pct ? '2 4' : 'none' }));
    svg.appendChild(txt(gx.toFixed(1), 211, `${pct}%`, {
      'text-anchor': pct === 0 ? 'start' : (pct === 100 ? 'end' : 'middle'),
      'font-size': '11'
    }));
  });
  grid.appendChild(el('line', { x1: BAR_X, y1: 196, x2: BAR_X + BAR_W, y2: 196, stroke: 'var(--border-ui)' }));
  svg.appendChild(grid);

  // 3 architecture rows
  const rows = SYSTEMS.map((sys, i) => {
    const y = 60 + i * 50;
    const nameEl = txt(BAR_X, y, sys.name, { fill: 'var(--ink)', 'font-size': '12' });
    const loopEl = txt(554, y, sys.loop, { 'text-anchor': 'end', fill: 'var(--muted)', 'font-size': '11' });
    const pctEl = txt(BAR_X + BAR_W, y, '0%', { 'text-anchor': 'end', fill: 'var(--ink)', 'font-size': '12.5', 'font-weight': '600' });
    const track = el('rect', { x: BAR_X, y: y + 7, width: BAR_W, height: 18, rx: 2, fill: 'var(--surface)', stroke: 'var(--rule)' });
    const fill = el('rect', { x: BAR_X, y: y + 7, width: curWidths[i].toFixed(1), height: 18, rx: 2, fill: 'var(--border-ui)' });
    svg.append(nameEl, loopEl, pctEl, track, fill);
    return { key: sys.key, nameEl, loopEl, pctEl, fill };
  });

  // Bottom Regime Verdict strip
  const verdictRect = el('rect', { x: BAR_X, y: 224, width: BAR_W, height: 48, rx: 2, fill: 'var(--surface)', stroke: 'var(--border-ui)', 'stroke-width': '1.2' });
  const verdictCap = txt(BAR_X + 14, 241, 'REGIME VERDICT', { 'font-size': '10.5', 'font-weight': '600' });
  const verdictDot = el('circle', { cx: BAR_X + 18, cy: 258, r: 4, fill: SAFE });
  const verdictText = txt(BAR_X + 29, 262, '', { fill: 'var(--ink)', 'font-size': '12.5', 'font-weight': '600' });
  const verdictMargin = txt(BAR_X + BAR_W - 14, 253, '', { 'text-anchor': 'end', fill: 'var(--muted)', 'font-size': '11' });
  svg.append(verdictRect, verdictCap, verdictDot, verdictText, verdictMargin);

  function cancelAnim() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function renderBars(widths, res) {
    rows.forEach((row, i) => {
      const isWin = !res.bottleneck && res.winner === row.key;
      row.fill.setAttribute('width', Math.max(4, widths[i]).toFixed(1));
      row.fill.setAttribute('fill', res.bottleneck ? `url(#${uid}-warn)` : (isWin ? 'var(--accent)' : 'var(--border-ui)'));
      row.fill.setAttribute('stroke', res.bottleneck ? HAZARD : 'none');
      row.fill.setAttribute('stroke-width', res.bottleneck ? '0.8' : '0');
    });
  }

  function buildReadout(res) {
    return `Hazard ${res.hazard}% · Speed ${res.speed}% · Counterfactuals ${res.cf}% · Hybrid VLA ${res.scores[0]}% · Latent WAM ${res.scores[1]}% · Pixel WAM ${res.scores[2]}% · ${res.verdict}`;
  }

  function renderMeta(res, announce) {
    headerRight.textContent = `H ${res.hazard}% · S ${res.speed}% · CF ${res.cf}%`;
    rows.forEach((row, i) => {
      const isWin = !res.bottleneck && res.winner === row.key;
      row.pctEl.textContent = `${res.scores[i]}%`;
      row.pctEl.setAttribute('fill', res.bottleneck ? HAZARD : (isWin ? 'var(--accent)' : 'var(--muted)'));
      row.nameEl.setAttribute('font-weight', isWin ? '600' : '400');
    });

    const tone = res.bottleneck ? HAZARD : SAFE;
    verdictRect.setAttribute('stroke', tone);
    verdictRect.setAttribute('fill', tone);
    verdictRect.setAttribute('fill-opacity', res.bottleneck ? '0.1' : '0.08');
    verdictDot.setAttribute('fill', tone);
    verdictText.textContent = res.verdict;
    verdictText.setAttribute('fill', res.bottleneck ? HAZARD : 'var(--ink)');
    verdictMargin.textContent = res.margin;

    const text = buildReadout(res);
    if (readoutEl) readoutEl.textContent = text;
    if (announce) onStatusChange(text);
  }

  function snapToTarget() {
    cancelAnim();
    curWidths = target.scores.map(p => (p / 100) * BAR_W);
    renderBars(curWidths, target);
  }

  function update(announce) {
    target = evaluate(state.hazard, state.speed, state.cf);
    renderMeta(target, announce);

    if (paused || isReducedMotion()) {
      snapToTarget();
      return;
    }

    cancelAnim();
    const starts = curWidths.slice();
    const goals = target.scores.map(p => (p / 100) * BAR_W);
    const t0 = performance.now();

    function step(now) {
      if (paused) {
        rafId = 0;
        return;
      }
      const raw = Math.min(1, (now - t0) / ANIM_MS);
      const u = 1 - Math.pow(1 - raw, 3);
      curWidths = starts.map((s, i) => s + (goals[i] - s) * u);
      renderBars(curWidths, target);
      if (raw < 1) rafId = window.requestAnimationFrame(step);
      else rafId = 0;
    }

    rafId = window.requestAnimationFrame(step);
  }

  const cleanup = [];
  if (mq && typeof mq.addEventListener === 'function') {
    const onMotion = () => {
      if (isReducedMotion()) snapToTarget();
    };
    mq.addEventListener('change', onMotion);
    cleanup.push(() => mq.removeEventListener('change', onMotion));
  }

  if (controlsEl) {
    controlsEl.textContent = '';
    const sliderGrid = document.createElement('div');
    sliderGrid.className = 'instrument-sliders';
    sliderGrid.style.display = 'grid';
    sliderGrid.style.gridTemplateColumns = 'repeat(auto-fit, minmax(168px, 1fr))';
    sliderGrid.style.columnGap = '1.5rem';
    sliderGrid.style.rowGap = '0.75rem';
    sliderGrid.style.width = '100%';

    SLIDER_SPECS.forEach(spec => {
      const wrap = document.createElement('label');
      wrap.className = 'instrument-slider';

      const head = document.createElement('span');
      head.className = 'instrument-slider__head';

      const lbl = document.createElement('span');
      lbl.className = 'instrument-slider__label';
      lbl.textContent = spec.label;

      const val = document.createElement('span');
      val.className = 'instrument-slider__value';
      val.textContent = `${spec.init}%`;

      head.append(lbl, val);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = '0';
      input.max = '100';
      input.step = '5';
      input.value = String(spec.init);
      input.setAttribute('aria-label', spec.label);
      input.setAttribute('aria-valuetext', `${spec.init}%`);
      input.style.width = '100%';
      input.style.minHeight = '44px';

      const onInput = () => {
        const v = Number(input.value);
        state[spec.key] = v;
        val.textContent = `${v}%`;
        input.setAttribute('aria-valuetext', `${v}%`);
        update(false);
      };
      const onChange = () => {
        const v = Number(input.value);
        state[spec.key] = v;
        val.textContent = `${v}%`;
        input.setAttribute('aria-valuetext', `${v}%`);
        update(true);
      };

      input.addEventListener('input', onInput);
      input.addEventListener('change', onChange);
      cleanup.push(() => {
        input.removeEventListener('input', onInput);
        input.removeEventListener('change', onChange);
      });

      wrap.append(head, input);
      sliderGrid.appendChild(wrap);
    });

    controlsEl.appendChild(sliderGrid);
  }

  renderBars(curWidths, target);
  renderMeta(target, false);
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
      for (const fn of cleanup) fn();
      cleanup.length = 0;
    }
  };
}
