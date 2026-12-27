const SVG_NS = 'http://www.w3.org/2000/svg';

let instanceSeq = 0;
const PARTICLE_COUNT = 36;
const BOUNDS = { xMin: 24, xMax: 616, yMin: 18, yMax: 254 };

// Bimodal action manifold M (two rotated Gaussian ridges in action space)
const MODES = [
  { name: 'Mode A', cx: 204, cy: 102, rx: 92, ry: 27, angle: -0.26, lx: 112, ly: 44 },
  { name: 'Mode B', cx: 438, cy: 180, rx: 94, ry: 27, angle: -0.22, lx: 522, ly: 234 }
];

// Keep score arrows strictly outside label zones to prevent text collision
const LABEL_BOXES = [
  { x0: 30, y0: 22, x1: 215, y1: 60 },
  { x0: 462, y0: 212, x1: 604, y1: 250 }
];

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng) {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function modeDistSq(x, y, m) {
  const dx = x - m.cx;
  const dy = y - m.cy;
  const ca = Math.cos(m.angle);
  const sa = Math.sin(m.angle);
  const lx = dx * ca + dy * sa;
  const ly = -dx * sa + dy * ca;
  return (lx * lx) / (m.rx * m.rx) + (ly * ly) / (m.ry * m.ry);
}

function isOnManifold(x, y) {
  return modeDistSq(x, y, MODES[0]) <= 1.25 || modeDistSq(x, y, MODES[1]) <= 1.25;
}

function inLabelBox(x, y) {
  for (const b of LABEL_BOXES) {
    if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return true;
  }
  return false;
}

// Analytical score field grad_x log p(x) of the bimodal mixture
function scoreField(x, y) {
  let wSum = 0;
  let gx = 0;
  let gy = 0;
  const scale = 1.65;
  for (const m of MODES) {
    const dx = x - m.cx;
    const dy = y - m.cy;
    const ca = Math.cos(m.angle);
    const sa = Math.sin(m.angle);
    const lx = dx * ca + dy * sa;
    const ly = -dx * sa + dy * ca;
    const vx = (m.rx * scale) * (m.rx * scale);
    const vy = (m.ry * scale) * (m.ry * scale);
    const q = (lx * lx) / vx + (ly * ly) / vy;
    const w = Math.exp(-0.5 * q) + 1e-12;
    const glx = -lx / vx;
    const gly = -ly / vy;
    wSum += w;
    gx += w * (glx * ca - gly * sa);
    gy += w * (glx * sa + gly * ca);
  }
  return [gx / wSum, gy / wSum];
}

function clampPoint(x, y) {
  return [
    Math.max(BOUNDS.xMin + 14, Math.min(BOUNDS.xMax - 14, x)),
    Math.max(BOUNDS.yMin + 14, Math.min(BOUNDS.yMax - 14, y))
  ];
}

function generateBatch(mode, batchNum) {
  const seed = 104729 + batchNum * 7919 + (mode === 'diffusion' ? 37 : 11);
  const rng = mulberry32(seed);
  const particles = [];

  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const [x0, y0] = clampPoint(
      320 + randNormal(rng) * 142,
      140 + randNormal(rng) * 70
    );

    let x = x0;
    let y = y0;
    let xm = x0;
    let ym = y0;

    if (mode === 'random') {
      const dx = randNormal(rng) * 74;
      const dy = randNormal(rng) * 52;
      [xm, ym] = clampPoint(x0 + dx * 0.52, y0 + dy * 0.52);
      [x, y] = clampPoint(x0 + dx, y0 + dy);
    } else {
      // Score-guided denoising with stratified tangent & ridge-band spread to avoid dot clumping
      const targetTangent = (((i % 18) + 0.5) / 18 * 1.72 - 0.86) + randNormal(rng) * 0.05;
      const targetNormal = ((i % 3) - 1) * 0.36 + randNormal(rng) * 0.06;
      const steps = 18;
      for (let s = 0; s < steps; s += 1) {
        const [sx, sy] = scoreField(x, y);
        const mag = Math.hypot(sx, sy);
        const stepSize = mag > 1e-6 ? Math.min(20, 1020 * mag) : 0;
        const ux = mag > 1e-6 ? sx / mag : 0;
        const uy = mag > 1e-6 ? sy / mag : 0;

        const m = modeDistSq(x, y, MODES[0]) <= modeDistSq(x, y, MODES[1]) ? MODES[0] : MODES[1];
        const ca = Math.cos(m.angle);
        const sa = Math.sin(m.angle);
        const dxm = x - m.cx;
        const dym = y - m.cy;
        const curTan = (dxm * ca + dym * sa) / m.rx;
        const curNorm = (-dxm * sa + dym * ca) / m.ry;
        const tanPull = (targetTangent - curTan) * m.rx * 0.18;
        const normPull = (targetNormal - curNorm) * m.ry * 0.16;
        const jitter = (1 - s / steps) * 2.2;

        [x, y] = clampPoint(
          x + ux * stepSize + ca * tanPull - sa * normPull + randNormal(rng) * jitter,
          y + uy * stepSize + sa * tanPull + ca * normPull + randNormal(rng) * jitter
        );
        if (s === 6) {
          xm = x;
          ym = y;
        }
      }
    }

    particles.push({ x0, y0, xm, ym, sx1: x, sy1: y, x1: x, y1: y, hit: isOnManifold(x, y) });
  }

  if (mode === 'diffusion') {
    // Gentle display-only spacing relaxation; hit status stays fixed to pre-relaxation samples
    const minGap = 10.5;
    for (let iter = 0; iter < 8; iter += 1) {
      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const a = particles[i];
          const b = particles[j];
          const dx = b.x1 - a.x1;
          const dy = b.y1 - a.y1;
          const dist = Math.hypot(dx, dy) || 0.01;
          if (dist < minGap) {
            const push = (minGap - dist) * 0.52;
            const ux = dx / dist;
            const uy = dy / dist;
            [a.x1, a.y1] = clampPoint(a.x1 - ux * push, a.y1 - uy * push);
            [b.x1, b.y1] = clampPoint(b.x1 + ux * push, b.y1 + uy * push);
          }
        }
      }
    }
  }

  return particles;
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

  let mode = 'diffusion';
  let batch = 1;
  let paused = false;
  let rafId = 0;
  let animProgress = 1;
  let animStartTime = 0;
  let lastShownHits = -1;
  let particles = generateBatch(mode, batch);

  const svg = svgEl('svg', {
    viewBox: '0 0 640 292',
    role: 'img',
    'aria-label': 'Bimodal action manifold and score vector field comparing Random RL against Diffusion plus RL exploration',
    width: '640',
    height: '292'
  });
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';

  const defs = svgEl('defs');
  instanceSeq += 1;
  const marker = svgEl('marker', {
    id: `dp-arrow-${instanceSeq}`,
    viewBox: '0 0 8 8',
    refX: '6.5',
    refY: '4',
    markerWidth: '5.5',
    markerHeight: '5.5',
    orient: 'auto-start-reverse'
  });
  marker.appendChild(svgEl('path', {
    d: 'M1 1.5 L6.5 4 L1 6.5',
    fill: 'none',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.3'
  }));
  defs.appendChild(marker);
  svg.appendChild(defs);

  // Optical corner crosshair L-brackets framing the action space
  const arm = 10;
  const { xMin, xMax, yMin, yMax } = BOUNDS;
  const bracketPath = [
    `M${xMin} ${yMin + arm} V${yMin} H${xMin + arm}`,
    `M${xMax - arm} ${yMin} H${xMax} V${yMin + arm}`,
    `M${xMin} ${yMax - arm} V${yMax} H${xMin + arm}`,
    `M${xMax - arm} ${yMax} H${xMax} V${yMax - arm}`
  ].join(' ');
  svg.appendChild(svgEl('path', {
    d: bracketPath,
    fill: 'none',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.4',
    'stroke-linecap': 'square'
  }));

  // Bimodal manifold density contours and ridge curves
  const manifoldGroup = svgEl('g');
  for (const m of MODES) {
    const deg = (m.angle * 180) / Math.PI;
    const xform = `translate(${m.cx} ${m.cy}) rotate(${deg.toFixed(1)})`;
    for (const [scale, op, dash] of [[1.42, '0.05', '3 4'], [1.08, '0.12', 'none'], [0.64, '0.18', 'none']]) {
      manifoldGroup.appendChild(svgEl('ellipse', {
        cx: 0,
        cy: 0,
        rx: (m.rx * scale).toFixed(1),
        ry: (m.ry * scale).toFixed(1),
        transform: xform,
        fill: 'var(--accent)',
        'fill-opacity': op,
        stroke: 'var(--accent)',
        'stroke-width': scale === 1.08 ? '1.6' : '1',
        'stroke-opacity': scale === 1.08 ? '0.72' : '0.4',
        'stroke-dasharray': dash
      }));
    }
    manifoldGroup.appendChild(svgEl('path', {
      d: `M ${(-m.rx * 0.76).toFixed(1)} 4 Q 0 -6 ${(m.rx * 0.76).toFixed(1)} 2`,
      transform: xform,
      fill: 'none',
      stroke: 'var(--accent)',
      'stroke-width': '2.3',
      'stroke-linecap': 'round'
    }));
  }
  svg.appendChild(manifoldGroup);

  // Score vector field arrows strictly avoiding label zones
  const vectorGroup = svgEl('g', {
    stroke: 'var(--border-ui)',
    'stroke-width': '1.25',
    opacity: '0.74'
  });
  for (let gx = 54; gx <= 586; gx += 58) {
    for (let gy = 46; gy <= 232; gy += 46) {
      if (isOnManifold(gx, gy) || inLabelBox(gx, gy)) continue;
      const [sx, sy] = scoreField(gx, gy);
      const mag = Math.hypot(sx, sy);
      if (mag < 1e-6) continue;
      const d = Math.min(Math.sqrt(modeDistSq(gx, gy, MODES[0])), Math.sqrt(modeDistSq(gx, gy, MODES[1])));
      const len = Math.max(11, Math.min(28, d * 9.5));
      const x2 = gx + (sx / mag) * len;
      const y2 = gy + (sy / mag) * len;
      if (inLabelBox(x2, y2)) continue;
      vectorGroup.appendChild(svgEl('line', {
        x1: gx,
        y1: gy,
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        'marker-end': `url(#${marker.id})`
      }));
    }
  }
  svg.appendChild(vectorGroup);

  // Clear open-space labels (>= 13px, zero overlap with score arrows)
  for (const m of MODES) {
    const mlbl = svgEl('text', {
      x: m.lx,
      y: m.ly,
      'text-anchor': 'middle',
      fill: 'var(--accent)',
      'font-family': 'var(--font-mono)',
      'font-size': '13',
      'font-weight': '600'
    });
    mlbl.textContent = m.name;
    svg.appendChild(mlbl);
  }

  // 36 particle nodes (animated purely via transform & opacity)
  const particleGroup = svgEl('g');
  const particleEls = [];
  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const dot = svgEl('circle', {
      cx: 0,
      cy: 0,
      r: 3.3,
      fill: 'var(--accent)',
      stroke: 'var(--reading-paper)',
      'stroke-width': '1.1',
      opacity: '0.92'
    });
    particleGroup.appendChild(dot);
    particleEls.push(dot);
  }
  svg.appendChild(particleGroup);

  // Bottom horizontal legend (>= 13px)
  const legendGroup = svgEl('g', { 'font-family': 'var(--font-mono)', 'font-size': '13' });
  legendGroup.appendChild(svgEl('circle', { cx: 34, cy: 276, r: 3.5, fill: 'var(--accent)' }));
  const leg1 = svgEl('text', { x: 46, y: 280, fill: 'var(--ink)' });
  leg1.textContent = 'On manifold M';
  legendGroup.appendChild(leg1);

  legendGroup.appendChild(svgEl('circle', {
    cx: 214,
    cy: 276,
    r: 3.5,
    fill: 'var(--reading-paper)',
    stroke: 'var(--border-ui)',
    'stroke-width': '1.5'
  }));
  const leg2 = svgEl('text', { x: 226, y: 280, fill: 'var(--muted)' });
  leg2.textContent = 'Off manifold';
  legendGroup.appendChild(leg2);

  legendGroup.appendChild(svgEl('line', {
    x1: 374,
    y1: 276,
    x2: 392,
    y2: 276,
    stroke: 'var(--border-ui)',
    'stroke-width': '1.5',
    'marker-end': `url(#${marker.id})`
  }));
  const leg3 = svgEl('text', { x: 402, y: 280, fill: 'var(--muted)' });
  leg3.textContent = 'Score ∇ₓ log pₜ(x)';
  legendGroup.appendChild(leg3);

  svg.appendChild(legendGroup);

  function cancelAnim() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  const particleOnState = new Int8Array(PARTICLE_COUNT).fill(-1);

  function applyParticleStyle(dot, hit, idx) {
    const next = hit ? 1 : 0;
    if (particleOnState[idx] === next) return;
    particleOnState[idx] = next;
    dot.setAttribute('opacity', hit ? '0.96' : '0.7');
    if (hit) {
      dot.setAttribute('fill', 'var(--accent)');
      dot.setAttribute('stroke', 'var(--reading-paper)');
      dot.setAttribute('stroke-width', '1.1');
    } else {
      dot.setAttribute('fill', 'var(--reading-paper)');
      dot.setAttribute('stroke', 'var(--border-ui)');
      dot.setAttribute('stroke-width', '1.4');
    }
  }

  function updateReadout(hits, settled, announce) {
    const pct = Math.round((hits / PARTICLE_COUNT) * 100);
    const label = mode === 'diffusion' ? 'Diffusion + RL' : 'Random RL';
    const batchTag = `Batch #${String(batch).padStart(2, '0')}`;

    if (readoutEl && (hits !== lastShownHits || settled)) {
      lastShownHits = hits;
      readoutEl.textContent = `${label} · ${batchTag} · ${hits}/${PARTICLE_COUNT} (${pct}%) on manifold`;
    }

    if (announce) {
      onStatusChange(
        `${label}, batch ${batch}: ${hits} of ${PARTICLE_COUNT} sampled actions (${pct}%) converged on the bimodal action manifold.`
      );
    }
  }

  function renderParticles(progress) {
    const u = 1 - Math.pow(1 - progress, 3);
    const inv = 1 - u;
    const settled = progress >= 1;
    let liveHits = 0;

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const p = particles[i];
      const x = inv * inv * p.x0 + 2 * inv * u * p.xm + u * u * p.x1;
      const y = inv * inv * p.y0 + 2 * inv * u * p.ym + u * u * p.y1;
      const currentlyOn = settled ? p.hit : isOnManifold(x, y);
      if (currentlyOn) liveHits += 1;

      const dot = particleEls[i];
      dot.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      applyParticleStyle(dot, currentlyOn, i);
    }

    return liveHits;
  }

  const DURATION = 720;

  function tick(now) {
    if (paused) {
      rafId = 0;
      return;
    }
    animProgress = Math.min(1, (now - animStartTime) / DURATION);
    const liveHits = renderParticles(animProgress);
    const settled = animProgress >= 1;
    updateReadout(liveHits, settled, settled);

    if (!settled) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function runRollout(announceNow = true) {
    cancelAnim();
    lastShownHits = -1;
    particles = generateBatch(mode, batch);
    vectorGroup.setAttribute('opacity', mode === 'diffusion' ? '0.74' : '0.22');

    if (isReducedMotion() || paused) {
      animProgress = 1;
      const finalHits = renderParticles(1);
      updateReadout(finalHits, true, announceNow);
      return;
    }

    animProgress = 0;
    const initHits = renderParticles(0);
    updateReadout(initHits, false, false);
    animStartTime = performance.now();
    rafId = window.requestAnimationFrame(tick);
  }

  const cleanupFns = [];
  if (reducedQuery && typeof reducedQuery.addEventListener === 'function') {
    const onMotionChange = () => {
      if (isReducedMotion() && animProgress < 1) {
        cancelAnim();
        animProgress = 1;
        const finalHits = renderParticles(1);
        updateReadout(finalHits, true, true);
      }
    };
    reducedQuery.addEventListener('change', onMotionChange);
    cleanupFns.push(() => reducedQuery.removeEventListener('change', onMotionChange));
  }
  const modeButtons = [];

  function syncControls() {
    modeButtons.forEach(btn => {
      const selected = btn.dataset.dpMode === mode;
      btn.setAttribute('aria-checked', selected ? 'true' : 'false');
      btn.classList.toggle('is-active', selected);
      btn.tabIndex = selected ? 0 : -1;
    });
  }

  function setMode(nextMode, moveFocus = false) {
    mode = nextMode === 'random' ? 'random' : 'diffusion';
    syncControls();
    runRollout(true);
    if (moveFocus) {
      const btn = modeButtons.find(b => b.dataset.dpMode === mode);
      if (btn) btn.focus();
    }
  }

  if (controlsEl) {
    controlsEl.textContent = '';

    const modeGroup = document.createElement('div');
    modeGroup.className = 'instrument-control-group';
    modeGroup.setAttribute('role', 'radiogroup');
    modeGroup.setAttribute('aria-label', 'Exploration mode');
    modeGroup.style.display = 'flex';
    modeGroup.style.flexWrap = 'wrap';
    modeGroup.style.gap = '0.5rem';

    const modes = [
      { id: 'random', label: 'Random RL' },
      { id: 'diffusion', label: 'Diffusion + RL' }
    ];

    modes.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'instrument-btn';
      btn.setAttribute('role', 'radio');
      btn.dataset.dpMode = item.id;
      btn.textContent = item.label;
      btn.style.minWidth = '44px';
      btn.style.minHeight = '44px';
      const onClick = () => setMode(item.id, false);
      btn.addEventListener('click', onClick);
      cleanupFns.push(() => btn.removeEventListener('click', onClick));
      modeGroup.appendChild(btn);
      modeButtons.push(btn);
    });

    const onModeKeydown = event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        setMode(mode === 'random' ? 'diffusion' : 'random', true);
      }
    };
    modeGroup.addEventListener('keydown', onModeKeydown);
    cleanupFns.push(() => modeGroup.removeEventListener('keydown', onModeKeydown));

    const sampleBtn = document.createElement('button');
    sampleBtn.type = 'button';
    sampleBtn.className = 'instrument-btn instrument-btn--action';
    sampleBtn.textContent = 'Sample actions';
    sampleBtn.style.minWidth = '44px';
    sampleBtn.style.minHeight = '44px';
    const onSample = () => {
      batch += 1;
      runRollout(true);
    };
    sampleBtn.addEventListener('click', onSample);
    cleanupFns.push(() => sampleBtn.removeEventListener('click', onSample));

    controlsEl.append(modeGroup, sampleBtn);
  }

  syncControls();
  const initialHits = renderParticles(1);
  canvasEl.replaceChildren(svg);
  updateReadout(initialHits, true, false);

  return {
    pause() {
      paused = true;
      cancelAnim();
    },
    resume() {
      paused = false;
      if (animProgress < 1 && !isReducedMotion()) {
        animStartTime = performance.now() - animProgress * DURATION;
        rafId = window.requestAnimationFrame(tick);
      }
    },
    destroy() {
      cancelAnim();
      for (const fn of cleanupFns) fn();
      cleanupFns.length = 0;
    }
  };
}
