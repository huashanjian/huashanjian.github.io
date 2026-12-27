(() => {
  const RF_VIEW_KEY = 'rf-view';
  const RF_TAB_KEY = 'rf-tab';

  function readSession(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeSession(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch (error) {
      // Ignore storage quota or privacy-mode errors
    }
  }

  // 1. Anchor navigation & current-section highlight (preserving 6 compatible anchors)
  const links = [...document.querySelectorAll('.homepage [data-section-link]')];
  const sections = [...document.querySelectorAll('.homepage [data-nav-section]')];

  function selectSection(id) {
    for (const link of links) {
      if (link.dataset.sectionLink === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  for (const link of links) {
    link.addEventListener('click', () => selectSection(link.dataset.sectionLink));
  }

  function parseResearchHash() {
    const raw = window.location.hash.slice(1);
    if (raw.startsWith('research-')) {
      return raw.slice('research-'.length) || null;
    }
    return null;
  }

  function selectHashSection() {
    const id = window.location.hash.slice(1);
    if (id.startsWith('research-')) selectSection('research');
    else if (sections.some(section => section.id === id)) selectSection(id);
    else if (id === 'resources') selectSection('outputs');
    else if (id === 'experience') selectSection('intro');
  }

  window.addEventListener('hashchange', selectHashSection);
  selectHashSection();

  if (typeof IntersectionObserver === 'function') {
    const visible = new Set();
    const sectionOrder = new Map(sections.map((section, index) => [section.id, index]));
    const navigationObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      const current = [...visible].sort((a, b) => sectionOrder.get(b) - sectionOrder.get(a))[0];
      if (current) selectSection(current);
    }, { rootMargin: '-12% 0px -50% 0px', threshold: 0 });
    for (const section of sections) navigationObserver.observe(section);

    setupHeaderSentinel();
  }

  // 2. Top optical header scrolled state via sentinel
  function setupHeaderSentinel() {
    const sentinel = document.querySelector('[data-header-sentinel]');
    const header = document.querySelector('[data-site-header]');
    if (!sentinel || !header) return;

    const sentinelObserver = new IntersectionObserver(([entry]) => {
      header.classList.toggle('is-scrolled', !entry.isIntersecting);
    }, { threshold: 0 });
    sentinelObserver.observe(sentinel);
  }

  // 3. Deferred image activation for inactive research tabs / collapsed groups
  function activateLazyImages(rootNode) {
    if (!rootNode) return;
    for (const img of rootNode.querySelectorAll('img[data-lazy-src]')) {
      const lazySrc = img.dataset.lazySrc;
      if (!lazySrc) continue;
      img.setAttribute('src', lazySrc);
      img.removeAttribute('data-lazy-src');
    }
  }

  // 4. Research field dual-view observatory (Inspector | Matrix)
  const researchField = document.querySelector('[data-research-field]');
  let selectResearchGroup = null;

  function updateResearchUrl(groupId, push = true) {
    if (!groupId || !push) return;
    const nextHash = `#research-${groupId}`;
    if (window.location.hash === nextHash) return;
    try {
      window.history.pushState(null, '', nextHash);
    } catch (error) {
      // Ignore history restriction in opaque origins
    }
  }

  if (researchField) {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const facetedApi = setupFacetedInspector(researchField, reducedMotionQuery, updateResearchUrl);
    const viewApi = setupResearchViewSwitch(researchField, facetedApi, reducedMotionQuery);
    setupMatrixFilters(researchField);
    setupMatrixCrosshair(researchField);

    selectResearchGroup = (groupId, { scroll = false, pushUrl = false } = {}) => {
      if (!groupId) return;
      if (viewApi) viewApi.setView('faceted', { persist: true, instantPill: false });
      if (facetedApi) facetedApi.selectGroup(groupId, true, pushUrl);
      if (pushUrl) selectSection('research');
      if (scroll) {
        const target = document.getElementById('research');
        if (target) {
          target.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
            block: 'start'
          });
        }
      }
    };

    const initialHashGroup = parseResearchHash();
    if (initialHashGroup) {
      selectResearchGroup(initialHashGroup, { scroll: false, pushUrl: false });
      window.requestAnimationFrame(() => {
        const target = document.getElementById('research');
        if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }

    function syncFromHash() {
      const hashGroup = parseResearchHash();
      if (hashGroup) selectResearchGroup(hashGroup, { scroll: true, pushUrl: false });
    }
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', () => {
      selectHashSection();
      syncFromHash();
    });
  }

  // 5. Observatory Index jump links in #intro
  const jumpLinks = [...document.querySelectorAll('a[data-jump-rf]')];
  if (jumpLinks.length) {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    for (const link of jumpLinks) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
          return;
        }
        const groupId = link.dataset.jumpRf;
        const target = document.getElementById('research');
        if (!groupId || !target) return;
        event.preventDefault();
        if (typeof selectResearchGroup === 'function') {
          selectResearchGroup(groupId, { scroll: true, pushUrl: true });
        } else {
          target.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
            block: 'start'
          });
        }
      });
    }
  }

  function stripDuplicateIds(node) {
    if (node.hasAttribute && node.hasAttribute('id')) node.removeAttribute('id');
    for (const el of node.querySelectorAll('[id]')) {
      el.removeAttribute('id');
    }
  }

  function setupResearchViewSwitch(field, facetedApi, reducedMotionQuery) {
    const switcher = field.querySelector('[data-rf-view-switch]');
    const facetedPanel = field.querySelector('[data-rf-view-panel="faceted"]');
    const matrixPanel = field.querySelector('[data-rf-view-panel="matrix"]');
    if (!switcher || !facetedPanel || !matrixPanel) return null;

    const buttons = [...switcher.querySelectorAll('[data-rf-view]')];
    const pill = switcher.querySelector('[data-segmented-pill]');
    if (!buttons.length) return null;

    let currentView = field.dataset.researchLayout === 'matrix' ? 'matrix' : 'faceted';

    function syncPill(instant = false) {
      if (!pill) return;
      const activeBtn = buttons.find(btn => btn.dataset.rfView === currentView);
      if (!activeBtn || !activeBtn.offsetWidth) return;
      if (instant || reducedMotionQuery.matches) {
        pill.style.transition = 'none';
        pill.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
        pill.style.width = `${activeBtn.offsetWidth}px`;
        void pill.offsetWidth;
        pill.style.transition = '';
      } else {
        pill.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
        pill.style.width = `${activeBtn.offsetWidth}px`;
      }
    }

    function setView(nextView, { persist = false, instantPill = false } = {}) {
      const normalized = nextView === 'matrix' ? 'matrix' : 'faceted';
      currentView = normalized;
      field.dataset.researchLayout = normalized;
      facetedPanel.hidden = normalized !== 'faceted';
      matrixPanel.hidden = normalized !== 'matrix';

      for (const btn of buttons) {
        const active = btn.dataset.rfView === normalized;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.classList.toggle('is-active', active);
      }

      syncPill(instantPill);
      if (normalized === 'faceted' && facetedApi) {
        facetedApi.syncRail(true);
      }
      if (persist) writeSession(RF_VIEW_KEY, normalized);
    }

    for (const btn of buttons) {
      btn.addEventListener('click', () => setView(btn.dataset.rfView, { persist: true, instantPill: false }));
    }

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => syncPill(true));
      observer.observe(switcher);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncPill(true));
    }

    const savedView = readSession(RF_VIEW_KEY);
    const initialView = parseResearchHash()
      ? 'faceted'
      : (savedView === 'faceted' || savedView === 'matrix' ? savedView : currentView);
    setView(initialView, { persist: false, instantPill: true });

    return { setView };
  }

  function setupFacetedInspector(field, reducedMotionQuery, onUrlSync) {
    const fallback = field.querySelector('[data-rf-fallback]');
    const interactive = field.querySelector('[data-rf-interactive]');
    if (!fallback || !interactive) return null;

    const groups = [...fallback.querySelectorAll('details.rf-group')];
    if (!groups.length) return null;

    const tablist = document.createElement('div');
    tablist.className = 'rf-tablist';
    tablist.setAttribute('role', 'tablist');
    tablist.setAttribute('aria-label', 'Research questions and tracks');
    tablist.setAttribute('aria-orientation', 'vertical');

    const rail = document.createElement('span');
    rail.className = 'rf-tablist__rail';
    rail.setAttribute('aria-hidden', 'true');
    tablist.appendChild(rail);

    const panelsWrap = document.createElement('div');
    panelsWrap.className = 'rf-panels';

    const tabs = [];
    const panels = [];
    const preferredTabId = parseResearchHash() || readSession(RF_TAB_KEY);
    const preferredIdx = preferredTabId
      ? groups.findIndex(group => group.dataset.rfGroupId === preferredTabId)
      : -1;
    let activeIndex = preferredIdx !== -1
      ? preferredIdx
      : Math.max(0, groups.findIndex(group => group.hasAttribute('open')));
    let activeGroupId = groups[activeIndex]?.dataset.rfGroupId || `group-${activeIndex + 1}`;
    let syncingMobileToggle = false;

    groups.forEach((group, idx) => {
      const groupId = group.dataset.rfGroupId || `group-${idx + 1}`;
      const label = group.dataset.rfLabel || group.querySelector('summary')?.textContent?.trim() || groupId;
      const countRaw = group.dataset.rfCount;
      const countNum = countRaw !== undefined && countRaw !== '' ? Number(countRaw) : null;
      const isOpenInquiry = countNum === 0;
      const indexMatch = /^q(\d+)$/i.exec(groupId);
      const indexText = group.dataset.rfIndex || (indexMatch ? indexMatch[1].padStart(2, '0') : '—');

      const tabId = `rf-tab-${groupId}`;
      const panelId = `rf-panel-${groupId}`;

      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'rf-tab';
      if (isOpenInquiry) tab.classList.add('rf-tab--open-inquiry');
      tab.id = tabId;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panelId);
      tab.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false');
      tab.tabIndex = idx === activeIndex ? 0 : -1;
      tab.dataset.rfGroupId = groupId;

      const idxSpan = document.createElement('span');
      idxSpan.className = 'rf-tab__index';
      idxSpan.setAttribute('aria-hidden', 'true');
      idxSpan.textContent = indexText;

      const labelSpan = document.createElement('span');
      labelSpan.className = 'rf-tab__label';
      labelSpan.textContent = label;

      const metaSpan = document.createElement('span');
      metaSpan.className = 'rf-tab__meta';
      if (isOpenInquiry) {
        const ring = document.createElement('span');
        ring.className = 'rf-open-ring';
        ring.setAttribute('aria-hidden', 'true');
        const note = document.createElement('span');
        note.className = 'rf-tab__count';
        note.textContent = 'Open inquiry';
        metaSpan.append(ring, note);
      } else if (countRaw !== undefined && countRaw !== '') {
        const countSpan = document.createElement('span');
        countSpan.className = 'rf-tab__count';
        countSpan.textContent = countNum === 1 ? '1 item' : `${countRaw} items`;
        metaSpan.appendChild(countSpan);
      }

      tab.append(idxSpan, labelSpan, metaSpan);
      tablist.appendChild(tab);
      tabs.push(tab);

      const panel = document.createElement('div');
      panel.className = 'rf-tabpanel';
      panel.id = panelId;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tabId);
      panel.tabIndex = 0;
      panel.hidden = idx !== activeIndex;

      const source = group.querySelector('[data-rf-panel-source]');
      if (source) {
        const clone = source.cloneNode(true);
        stripDuplicateIds(clone);
        panel.appendChild(clone);
      }

      panelsWrap.appendChild(panel);
      panels.push(panel);

      group.addEventListener('toggle', () => {
        if (syncingMobileToggle) return;
        if (group.open) {
          activeGroupId = groupId;
          activeIndex = idx;
          activateLazyImages(group);
          writeSession(RF_TAB_KEY, groupId);
          if (typeof onUrlSync === 'function') onUrlSync(groupId, true);
        }
      });
    });

    function syncRail(instant = false) {
      const activeTab = tabs[activeIndex];
      if (!activeTab || interactive.hidden || !activeTab.offsetHeight) return;
      if (instant || reducedMotionQuery.matches) {
        rail.style.transition = 'none';
        rail.style.transform = `translate3d(0, ${activeTab.offsetTop}px, 0)`;
        rail.style.height = `${activeTab.offsetHeight}px`;
        void rail.offsetHeight;
        rail.style.transition = '';
      } else {
        rail.style.transform = `translate3d(0, ${activeTab.offsetTop}px, 0)`;
        rail.style.height = `${activeTab.offsetHeight}px`;
      }
    }

    function applyDesktopSelection(idx, instantRail = false) {
      activeIndex = idx;
      activeGroupId = tabs[activeIndex]?.dataset.rfGroupId || activeGroupId;
      tabs.forEach((tab, i) => {
        const selected = i === activeIndex;
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.tabIndex = selected ? 0 : -1;
        panels[i].hidden = !selected;
      });
      activateLazyImages(panels[activeIndex]);
      syncRail(instantRail);
    }

    function activateTab(nextIndex, moveFocus = false, persist = true, pushUrl = true) {
      const normalized = ((nextIndex % tabs.length) + tabs.length) % tabs.length;
      applyDesktopSelection(normalized, false);
      if (persist && activeGroupId) {
        writeSession(RF_TAB_KEY, activeGroupId);
      }
      if (pushUrl && activeGroupId && typeof onUrlSync === 'function') {
        onUrlSync(activeGroupId, true);
      }
      if (moveFocus) tabs[activeIndex].focus();
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activateTab(idx, false, true, true));
    });

    tablist.addEventListener('keydown', event => {
      let targetIndex = null;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        targetIndex = activeIndex + 1;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        targetIndex = activeIndex - 1;
      } else if (event.key === 'Home') {
        targetIndex = 0;
      } else if (event.key === 'End') {
        targetIndex = tabs.length - 1;
      }
      if (targetIndex !== null) {
        event.preventDefault();
        activateTab(targetIndex, true, true, true);
      }
    });

    interactive.textContent = '';
    interactive.append(tablist, panelsWrap);

    if (typeof ResizeObserver === 'function') {
      const railObserver = new ResizeObserver(() => syncRail(true));
      railObserver.observe(tablist);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncRail(true));
    }

    const desktopQuery = window.matchMedia('(min-width: 48rem)');
    function syncFacetedView() {
      const isDesktop = desktopQuery.matches;
      fallback.hidden = isDesktop;
      interactive.hidden = !isDesktop;

      const syncedIdx = Math.max(0, tabs.findIndex(tab => tab.dataset.rfGroupId === activeGroupId));
      if (isDesktop) {
        applyDesktopSelection(syncedIdx, true);
      } else {
        syncingMobileToggle = true;
        groups.forEach((group, idx) => {
          const shouldOpen = idx === syncedIdx;
          group.open = shouldOpen;
          if (shouldOpen) activateLazyImages(group);
        });
        syncingMobileToggle = false;
      }
    }

    syncFacetedView();
    desktopQuery.addEventListener('change', syncFacetedView);

    return {
      syncRail,
      selectGroup(groupId, persist = true, pushUrl = false) {
        const idx = tabs.findIndex(tab => tab.dataset.rfGroupId === groupId);
        if (idx === -1) return;
        activeGroupId = groupId;
        activeIndex = idx;
        if (desktopQuery.matches) {
          activateTab(idx, false, persist, pushUrl);
        } else {
          syncingMobileToggle = true;
          groups.forEach((group, i) => {
            const shouldOpen = i === idx;
            group.open = shouldOpen;
            if (shouldOpen) activateLazyImages(group);
          });
          syncingMobileToggle = false;
          if (persist) writeSession(RF_TAB_KEY, groupId);
          if (pushUrl && typeof onUrlSync === 'function') onUrlSync(groupId, true);
        }
      }
    };
  }

  function setupMatrixFilters(field) {
    const filterButtons = [...field.querySelectorAll('[data-rf-filter]')];
    const table = field.querySelector('table.rf-matrix-table');
    if (!filterButtons.length || !table) return;

    const rows = [...table.querySelectorAll('tbody tr[data-rf-kind]')];
    const statusEl = field.querySelector('[data-rf-status]');

    function formatStatus(filter, count) {
      if (filter === 'paper') return `Showing ${count} mapped ${count === 1 ? 'paper' : 'papers'}`;
      if (filter === 'essay') return `Showing ${count} mapped ${count === 1 ? 'essay' : 'essays'}`;
      if (filter === 'slide') return `Showing ${count} mapped ${count === 1 ? 'slide deck' : 'slide decks'}`;
      return `Showing ${count} mapped ${count === 1 ? 'output' : 'outputs'}`;
    }

    function applyFilter(filter, announce) {
      const normalized = filter === 'paper' || filter === 'essay' || filter === 'slide' ? filter : 'all';
      let visibleCount = 0;

      for (const row of rows) {
        const show = normalized === 'all' || row.dataset.rfKind === normalized;
        row.hidden = !show;
        if (show) visibleCount += 1;
      }

      for (const btn of filterButtons) {
        const active = btn.dataset.rfFilter === normalized;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.classList.toggle('is-active', active);
      }

      if (announce && statusEl) {
        statusEl.textContent = formatStatus(normalized, visibleCount);
      }
    }

    for (const btn of filterButtons) {
      btn.addEventListener('click', () => applyFilter(btn.dataset.rfFilter, true));
    }

    const initialBtn = filterButtons.find(btn => btn.getAttribute('aria-pressed') === 'true');
    applyFilter(initialBtn ? initialBtn.dataset.rfFilter : 'all', false);
  }

  function setupMatrixCrosshair(field) {
    const table = field.querySelector('table.rf-matrix-table');
    if (!table) return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let hoveredCol = -1;
    let hoveredCells = [];

    function clearHover() {
      for (const cell of hoveredCells) cell.classList.remove('is-col-hover');
      hoveredCells = [];
      hoveredCol = -1;
    }

    table.addEventListener('pointerover', event => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      const cell = event.target instanceof Element ? event.target.closest('td, th') : null;
      if (!cell || !table.contains(cell)) {
        clearHover();
        return;
      }
      const colIdx = cell.cellIndex;
      if (colIdx === hoveredCol) return;
      clearHover();
      hoveredCol = colIdx;
      for (const row of table.rows) {
        const targetCell = row.cells[colIdx];
        if (targetCell) {
          targetCell.classList.add('is-col-hover');
          hoveredCells.push(targetCell);
        }
      }
    });

    table.addEventListener('pointerleave', clearHover);
  }
})();
