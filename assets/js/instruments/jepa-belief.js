const SVG_NS = 'http://www.w3.org/2000/svg';
const SAFE = 'var(--signal-safe)';
const HAZARD = 'var(--signal-hazard)';
const ANIM_MS = 950;
const BAR_X = 404;
const BAR_W = 208;
const GLASS = { x: 198, y: 146, r: 17 };

let instSeq = 0;

const MODES = [
  { id: 'direct', label: 'Direct' },
  { id: 'short', label: 'Short-horizon' },
  { id: 'belief', label: 'Belief-guided' }
];

const SHORT_TRAP = {
  probed: false,
  belief: 50,
  clearance: 0,
  outcome: 'Corner wedged',
  safe: false,
  route: 'Greedy upper route',
  note: 'Blocked by walls',
  pts: [[72, 152, 0], [142, 92, 0], [244, 80, 0], [330, 75, 0]],
  clip: false,
  wedge: true
};

const SCENARIOS = {
  'direct:heavy': {
    probed: false,
    belief: 50,
    clearance: 0,
    outcome: 'Glass clipped',
    safe: false,
    route: 'Uncompensated yaw drift',
    note: 'Contact impact',
    pts: [[72, 152, 0], [126, 160, -6], [164, 156, -24]],
    clip: true,
    wedge: false
  },
  'direct:balanced': {
    probed: false,
    belief: 50,
    clearance: 34,
    outcome: 'Safe arrival',
    safe: true,
    route: 'Straight lower push',
    note: 'Min gap to glass',
    pts: [[72, 152, 0], [136, 198, 0], [234, 224, 0], [326, 228, 0]],
    clip: false,
    wedge: false
  },
  'short:heavy': SHORT_TRAP,
  'short:balanced': SHORT_TRAP,
  'belief:heavy': {
    probed: true,
    belief: 94,
    clearance: 38,
    outcome: 'Safe arrival',
    safe: true,
    route: 'Lower compensated detour',
    note: 'Min gap to glass',
    pts: [[72, 152, 0], [128, 220, 6], [228, 240, 2], [326, 228, 0]],
    clip: false,
    wedge: false
  },
  'belief:balanced': {
    probed: true,
    belief: 8,
    clearance: 42,
    outcome: 'Safe arrival',
    safe: true,
    route: 'Direct lower path',
    note: 'Min gap to glass',
    pts: [[72, 152, 0], [138, 208, 0], [234, 228, 0], [326, 228, 0]],
    clip: false,
    wedge: false
  }
};

function set(node, attrs) {
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function el(tag, attrs = {}) {
  return set(document.createElementNS(SVG_NS, tag), attrs);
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

function brackets(x0, y0, x1, y1, a = 9) {
  return `M${x0} ${y0 + a}V${y0}H${x0 + a} M${x1 - a} ${y0}H${x1}V${y0 + a} M${x0} ${y1 - a}V${y1}H${x0 + a} M${x1 - a} ${y1}H${x1}V${y1 - a}`;
}

function samplePath(pts, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const segs = pts.length - 1;
  const scaled = clamped * segs;
  const i = Math.min(segs - 1, Math.floor(scaled));
  const f = scaled - i;
  const p0 = pts[i];
  const p1 = pts[i + 1];
  return [
    p0[0] + (p1[0] - p0[0]) * f,
    p0[1] + (p1[1] - p0[1]) * f,
    p0[2] + (p1[2] - p0[2]) * f
  ];
}

function traceD(pts, t) {
  const steps = Math.max(2, Math.ceil(t * 28));
  const out = [];
  for (let i = 0; i <= steps; i += 1) {
    const [x, y] = samplePath(pts, (i / steps) * t);
    out.push(`${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return out.join(' ');
}

export function mountInstrument(rootEl, options = {}) {
  if (!rootEl) return { pause() {}, resume() {}, destroy() {} };

  const uid = `jb-${++instSeq}`;
  const canvasEl = rootEl.querySelector('[data-instrument-canvas]') || rootEl;
  const controlsEl = rootEl.querySelector('[data-instrument-controls]');
  const readoutEl = rootEl.querySelector('[data-instrument-readout]');
  const onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : () => {};
  const mq = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const isReducedMotion = () => Boolean(mq && mq.matches);

  let mode = 'belief';
  let rightHeavy = true;
  let progress = 1;
  let running = false;
  let startTime = 0;
  let paused = false;
  let rafId = 0;

  const getScenario = () => SCENARIOS[`${mode}:${rightHeavy ? 'heavy' : 'balanced'}`];

  const svg = el('svg', {
    viewBox: '0 0 640 300',
    role: 'img',
    'aria-label': 'Interactive heavy-corner box and water glass tabletop comparing direct push, short-horizon upper trap, and belief-guided micro-lift detour',
    width: '640',
    height: '300'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';

  const defs = el('defs');
  const wallPat = el('pattern', {
    id: `${uid}-wall`,
    width: '6',
    height: '6',
    patternUnits: 'userSpaceOnUse',
    patternTransform: 'rotate(45)'
  });
  wallPat.append(
    el('rect', { width: '6', height: '6', fill: 'var(--surface)' }),
    el('line', { x1: '0', y1: '0', x2: '0', y2: '6', stroke: 'var(--border-ui)', 'stroke-width': '2' })
  );
  defs.appendChild(wallPat);
  svg.appendChild(defs);

  svg.appendChild(el('path', {
    d: `${brackets(14, 14, 380, 286)} ${brackets(392, 14, 626, 286)}`,
    fill: 'none',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.3'
  }));

  // Left Tabletop Map (x: 20..374, y: 22..276)
  svg.append(
    el('rect', { x: 20, y: 22, width: 354, height: 254, rx: 2, fill: 'var(--surface)', 'fill-opacity': '0.42', stroke: 'var(--rule)' }),
    txt(28, 38, 'TABLETOP · HIDDEN COM + CORNER TRAP', { fill: 'var(--ink)', 'font-weight': '600', 'font-size': '11' })
  );

  // Ghost candidate corridors
  svg.append(
    el('path', { d: 'M72 152 L142 92 L244 80 L330 75', fill: 'none', stroke: 'var(--border-ui)', 'stroke-width': '1.2', 'stroke-dasharray': '3 4', opacity: '0.65' }),
    el('path', { d: 'M72 152 L128 220 L228 240 L326 228', fill: 'none', stroke: 'var(--border-ui)', 'stroke-width': '1.2', 'stroke-dasharray': '3 4', opacity: '0.65' })
  );

  // Upper-right wedge boundary walls
  svg.append(
    el('rect', { x: 236, y: 48, width: 128, height: 10, fill: `url(#${uid}-wall)`, stroke: 'var(--ink)', 'stroke-width': '1.3' }),
    el('rect', { x: 354, y: 48, width: 10, height: 102, fill: `url(#${uid}-wall)`, stroke: 'var(--ink)', 'stroke-width': '1.3' }),
    el('rect', { x: 296, y: 58, width: 58, height: 50, fill: HAZARD, 'fill-opacity': '0.07', stroke: HAZARD, 'stroke-width': '1', 'stroke-dasharray': '3 3' }),
    txt(315, 121, 'CORNER TRAP', { 'text-anchor': 'middle', fill: HAZARD, 'font-size': '9.5', 'font-weight': '600' })
  );

  // Lower-right green goal zone
  svg.append(
    el('rect', { x: 292, y: 196, width: 68, height: 64, rx: 3, fill: SAFE, 'fill-opacity': '0.13', stroke: SAFE, 'stroke-width': '1.4', 'stroke-dasharray': '4 3' }),
    txt(326, 232, 'GOAL', { 'text-anchor': 'middle', fill: SAFE, 'font-weight': '600', 'font-size': '11.5' })
  );

  // Full water glass in center-mid
  const glassHalo = el('circle', { cx: GLASS.x, cy: GLASS.y, r: GLASS.r + 6, fill: HAZARD, 'fill-opacity': '0', stroke: HAZARD, 'stroke-width': '1.6', opacity: '0' });
  const glassOuter = el('circle', { cx: GLASS.x, cy: GLASS.y, r: GLASS.r, fill: 'var(--reading-paper)', stroke: 'var(--ink)', 'stroke-width': '1.6' });
  const glassWater = el('circle', { cx: GLASS.x, cy: GLASS.y, r: GLASS.r - 4, fill: 'var(--accent)', 'fill-opacity': '0.24', stroke: 'var(--accent)', 'stroke-width': '1' });
  svg.append(
    glassHalo,
    glassOuter,
    glassWater,
    txt(GLASS.x, GLASS.y + 30, 'GLASS', { 'text-anchor': 'middle', fill: 'var(--ink)', 'font-size': '10', 'font-weight': '600' })
  );

  // Active trajectory trace
  const activeTrace = el('path', { fill: 'none', stroke: 'var(--accent)', 'stroke-width': '2.3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: '' });
  svg.appendChild(activeTrace);

  // Sealed box group with hidden COM marker and gripper
  const boxGroup = el('g');
  const boxBody = el('rect', { x: -24, y: -17, width: 48, height: 34, rx: 2, fill: 'var(--reading-paper)', stroke: 'var(--ink)', 'stroke-width': '1.6' });
  const boxSeam = el('line', { x1: -24, y1: 0, x2: 24, y2: 0, stroke: 'var(--rule)', 'stroke-width': '1' });
  const boxTag = txt(-18, -5, 'BOX', { fill: 'var(--muted)', 'font-size': '9', 'font-weight': '600' });
  const comUnknown = txt(0, 5, '?', { 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': '12', 'font-weight': '600' });
  const comDot = el('circle', { cx: 13, cy: 0, r: 4.5, fill: HAZARD, stroke: 'var(--reading-paper)', 'stroke-width': '1.2', opacity: '0' });
  const comCross = el('path', { d: 'M13 -7 V7 M6 0 H20', stroke: HAZARD, 'stroke-width': '1.1', opacity: '0' });
  const gripper = el('path', { d: 'M-33 -9 H-27 V9 H-33 M-38 0 H-27', fill: 'none', stroke: 'var(--accent)', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const probePulse = el('path', { d: 'M14 -21 V-31 M10 -27 L14 -32 L18 -27', fill: 'none', stroke: 'var(--accent)', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '0' });
  boxGroup.append(boxBody, boxSeam, boxTag, comUnknown, comCross, comDot, gripper, probePulse);
  svg.appendChild(boxGroup);

  // Wedge and clip alerts (rendered above box so wall-contact lock stays crisp)
  const impactRing = el('path', {
    d: 'M179 140 L185 146 L179 152 M191 140 L185 146 L191 152',
    fill: 'none',
    stroke: HAZARD,
    'stroke-width': '2.2',
    'stroke-linecap': 'round',
    opacity: '0'
  });
  const wedgeLock = el('path', {
    d: 'M304 58 H354 V94',
    fill: 'none',
    stroke: HAZARD,
    'stroke-width': '2.6',
    'stroke-linecap': 'square',
    opacity: '0'
  });
  svg.append(impactRing, wedgeLock);

  const probeBadge = txt(28, 266, '', { fill: 'var(--accent)', 'font-size': '10.5', 'font-weight': '600' });
  svg.appendChild(probeBadge);

  // Right Telemetry Panel (x: 392..626)
  svg.append(
    txt(BAR_X, 38, 'TELEMETRY & BELIEF', { fill: 'var(--ink)', 'font-weight': '600', 'font-size': '11' }),
    txt(BAR_X, 66, 'Belief P(Right-heavy)', { fill: 'var(--ink)', 'font-size': '11.5' })
  );
  const beliefVal = txt(BAR_X + BAR_W, 66, '94%', { 'text-anchor': 'end', fill: 'var(--accent)', 'font-weight': '600', 'font-size': '12' });
  const beliefTrack = el('rect', { x: BAR_X, y: 76, width: BAR_W, height: 18, rx: 2, fill: 'var(--surface)', stroke: 'var(--rule)' });
  const beliefFill = el('rect', { x: BAR_X, y: 76, width: 104, height: 18, rx: 2, fill: 'var(--accent)' });
  const priorTick = el('line', { x1: BAR_X + BAR_W / 2, y1: 73, x2: BAR_X + BAR_W / 2, y2: 97, stroke: 'var(--muted)', 'stroke-width': '1', 'stroke-dasharray': '2 2' });
  const beliefSub = txt(BAR_X, 111, 'Probed via micro-lift', { 'font-size': '10.5' });

  svg.append(
    beliefVal,
    beliefTrack,
    beliefFill,
    priorTick,
    beliefSub,
    el('line', { x1: BAR_X, y1: 125, x2: BAR_X + BAR_W, y2: 125, stroke: 'var(--rule)' }),
    txt(BAR_X, 146, 'Gripper clearance', { fill: 'var(--ink)', 'font-size': '11.5' })
  );

  const clearVal = txt(BAR_X, 174, '+38 mm', { fill: SAFE, 'font-size': '20', 'font-weight': '600' });
  const clearNote = txt(BAR_X + BAR_W, 172, 'Min gap to glass', { 'text-anchor': 'end', 'font-size': '10.5' });

  svg.append(
    clearVal,
    clearNote,
    el('line', { x1: BAR_X, y1: 192, x2: BAR_X + BAR_W, y2: 192, stroke: 'var(--rule)' }),
    txt(BAR_X, 212, 'Outcome', { fill: 'var(--ink)', 'font-size': '11.5' })
  );

  const outcomeBox = el('rect', { x: BAR_X, y: 222, width: BAR_W, height: 32, rx: 3, fill: SAFE, 'fill-opacity': '0.13', stroke: SAFE, 'stroke-width': '1.3' });
  const outcomeDot = el('circle', { cx: BAR_X + 14, cy: 238, r: 4.5, fill: SAFE });
  const outcomeText = txt(BAR_X + 26, 242, 'Safe arrival', { fill: SAFE, 'font-size': '12.5', 'font-weight': '600' });
  const routeSub = txt(BAR_X, 272, 'Lower compensated detour', { 'font-size': '10.5' });
  svg.append(outcomeBox, outcomeDot, outcomeText, routeSub);

  function buildReadout(sc) {
    const modeLabel = MODES.find(m => m.id === mode).label;
    const loadLabel = rightHeavy ? 'Right-heavy' : 'Balanced';
    const beliefTag = sc.probed ? `probed ${sc.belief}%` : 'unprobed 50%';
    const clearStr = sc.clearance > 0 ? `+${sc.clearance} mm` : '0 mm';
    return `${modeLabel} · ${loadLabel} (${beliefTag}) · ${sc.route} · Clearance ${clearStr} · ${sc.outcome}`;
  }

  function renderFrame(u) {
    const sc = getScenario();
    const probeEnd = sc.probed ? 0.28 : 0;
    const moveU = sc.probed ? Math.max(0, (u - probeEnd) / (1 - probeEnd)) : u;
    const probingNow = sc.probed && u > 0 && u < probeEnd;
    const probedDone = sc.probed && u >= probeEnd;

    let [bx, by, rot] = samplePath(sc.pts, moveU);
    if (probingNow) {
      const pulse = Math.sin((u / probeEnd) * Math.PI);
      rot = rightHeavy ? -2.2 * pulse : -5.5 * pulse;
    }
    boxGroup.setAttribute('transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${rot.toFixed(1)})`);

    const revealCom = probedDone || u >= 0.99;
    const comX = rightHeavy ? 13 : 0;
    const comColor = rightHeavy ? HAZARD : SAFE;
    comUnknown.setAttribute('opacity', revealCom ? '0' : '1');
    set(comDot, { cx: comX, fill: comColor, opacity: revealCom ? 1 : 0 });
    set(comCross, { d: `M${comX} -7 V7 M${comX - 7} 0 H${comX + 7}`, stroke: comColor, opacity: revealCom ? 0.85 : 0 });

    probePulse.setAttribute('opacity', probingNow ? '1' : '0');
    probeBadge.textContent = probingNow
      ? 'Micro-lift probe: measuring corner torque…'
      : (probedDone ? `COM resolved (${rightHeavy ? 'right-heavy' : 'balanced'})` : (u >= 0.99 ? 'No probe · acted on 50% prior' : ''));

    const traceColor = sc.safe ? (sc.probed ? SAFE : 'var(--accent)') : HAZARD;
    set(activeTrace, { stroke: traceColor, d: moveU > 0.01 ? traceD(sc.pts, moveU) : '' });

    const hitNow = u >= 0.96 && sc.clip;
    const wedgeNow = u >= 0.96 && sc.wedge;
    set(glassHalo, { opacity: hitNow ? 1 : 0, 'fill-opacity': hitNow ? 0.18 : 0 });
    set(glassWater, { fill: hitNow ? HAZARD : 'var(--accent)', stroke: hitNow ? HAZARD : 'var(--accent)' });
    impactRing.setAttribute('opacity', hitNow ? '1' : '0');
    wedgeLock.setAttribute('opacity', wedgeNow ? '1' : '0');

    const shownBelief = sc.probed
      ? (probingNow ? Math.round(50 + (sc.belief - 50) * (u / probeEnd)) : (probedDone ? sc.belief : 50))
      : 50;
    const activeBelief = sc.probed && (probingNow || probedDone);
    beliefVal.textContent = `${shownBelief}%`;
    beliefVal.setAttribute('fill', activeBelief ? 'var(--accent)' : 'var(--muted)');
    set(beliefFill, { width: Math.max(4, (shownBelief / 100) * BAR_W).toFixed(1), fill: activeBelief ? 'var(--accent)' : 'var(--border-ui)' });
    beliefSub.textContent = sc.probed ? (probingNow ? 'Sampling micro-lift…' : 'Probed via micro-lift') : 'Unprobed prior (50%)';

    const done = u >= 0.99;
    const tone = !done ? 'var(--muted)' : (sc.safe ? SAFE : HAZARD);
    clearVal.textContent = !done ? '…' : (sc.clearance > 0 ? `+${sc.clearance} mm` : '0 mm');
    clearVal.setAttribute('fill', tone);
    clearNote.textContent = done ? sc.note : 'Executing path';

    set(outcomeBox, { stroke: tone, fill: tone, 'fill-opacity': done ? 0.13 : 0.05 });
    outcomeDot.setAttribute('fill', tone);
    outcomeText.setAttribute('fill', tone);
    outcomeText.textContent = done ? sc.outcome : (probingNow ? 'Probing COM…' : 'Rolling out…');
    routeSub.textContent = sc.route;
  }

  function cancelAnim() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function finishState(announce) {
    cancelAnim();
    running = false;
    progress = 1;
    renderFrame(1);
    const text = buildReadout(getScenario());
    if (readoutEl) readoutEl.textContent = text;
    if (announce) onStatusChange(text);
  }

  function tick(now) {
    if (paused || !running) {
      rafId = 0;
      return;
    }
    progress = Math.min(1, (now - startTime) / ANIM_MS);
    renderFrame(progress);
    if (progress >= 1) {
      finishState(true);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function runScenario(announce = true) {
    cancelAnim();
    if (paused || isReducedMotion()) {
      finishState(announce);
      return;
    }
    running = true;
    progress = 0;
    startTime = performance.now();
    renderFrame(0);
    rafId = window.requestAnimationFrame(tick);
  }

  const cleanup = [];
  if (mq && typeof mq.addEventListener === 'function') {
    const onMotion = () => {
      if (isReducedMotion() && running) finishState(true);
    };
    mq.addEventListener('change', onMotion);
    cleanup.push(() => mq.removeEventListener('change', onMotion));
  }

  const modeBtns = [];
  let loadBtn = null;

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

  function syncControls() {
    modeBtns.forEach(b => {
      const on = b.dataset.jbMode === mode;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.classList.toggle('is-active', on);
      b.tabIndex = on ? 0 : -1;
    });
    if (loadBtn) {
      loadBtn.setAttribute('aria-pressed', rightHeavy ? 'true' : 'false');
      loadBtn.classList.toggle('is-active', rightHeavy);
      loadBtn.textContent = rightHeavy ? 'Load: Right-heavy' : 'Load: Balanced';
    }
  }

  function selectMode(nextMode, focusBtn = false) {
    mode = nextMode;
    syncControls();
    runScenario(true);
    if (focusBtn) {
      const target = modeBtns.find(b => b.dataset.jbMode === nextMode);
      if (target) target.focus();
    }
  }

  if (controlsEl) {
    controlsEl.textContent = '';
    const modeGroup = document.createElement('div');
    modeGroup.className = 'instrument-control-group';
    modeGroup.setAttribute('role', 'radiogroup');
    modeGroup.setAttribute('aria-label', 'Planning mode');

    MODES.forEach(m => {
      const b = mkBtn(m.label, 'instrument-btn', () => selectMode(m.id, false));
      b.setAttribute('role', 'radio');
      b.dataset.jbMode = m.id;
      modeGroup.appendChild(b);
      modeBtns.push(b);
    });

    const onKey = ev => {
      const idx = MODES.findIndex(m => m.id === mode);
      let next = null;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = (idx + 1) % MODES.length;
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = (idx + MODES.length - 1) % MODES.length;
      else if (ev.key === 'Home') next = 0;
      else if (ev.key === 'End') next = MODES.length - 1;
      if (next !== null) {
        ev.preventDefault();
        selectMode(MODES[next].id, true);
      }
    };
    modeGroup.addEventListener('keydown', onKey);
    cleanup.push(() => modeGroup.removeEventListener('keydown', onKey));

    const actGroup = document.createElement('div');
    actGroup.className = 'instrument-control-group';
    actGroup.setAttribute('role', 'group');
    actGroup.setAttribute('aria-label', 'Box load and rollout controls');

    loadBtn = mkBtn('Load: Right-heavy', 'instrument-btn', () => {
      rightHeavy = !rightHeavy;
      syncControls();
      runScenario(true);
    });
    const runBtn = mkBtn('Run', 'instrument-btn instrument-btn--action', () => runScenario(true));
    actGroup.append(loadBtn, runBtn);

    controlsEl.append(modeGroup, actGroup);
  }

  syncControls();
  finishState(false);
  canvasEl.replaceChildren(svg);

  return {
    pause() {
      paused = true;
      if (running) finishState(false);
      else cancelAnim();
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
