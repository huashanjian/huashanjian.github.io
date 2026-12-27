(() => {
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const THEME_KEY = 'site-theme';
  const ARCHIVE_VIEW_KEY = 'site-archive-view';
  const ARCHIVE_STATE_KEY = 'site-archive-state';
  const copyStatus = document.querySelector('[data-copy-status]');

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      if (error && error.name !== 'SecurityError') throw error;
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      if (error && error.name !== 'SecurityError') throw error;
    }
  }

  function readSession(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (error) {
      if (error && error.name !== 'SecurityError') throw error;
      return null;
    }
  }

  function writeSession(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch (error) {
      if (error && error.name !== 'SecurityError') throw error;
    }
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return;
    }
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    helper.remove();
    if (!ok) throw new Error('copy-failed');
  }

  // 1. Paper / Ink theme switcher (zero-smear double-rAF transition lock)
  function applyTheme(theme, persist = false) {
    const normalized = theme === 'dark' ? 'dark' : 'light';
    if (persist) {
      root.classList.add('is-theme-switching');
      void root.offsetWidth;
    }
    root.dataset.theme = normalized;
    if (themeMeta) {
      themeMeta.content = normalized === 'dark' ? '#0d1322' : '#eef2f6';
    }
    for (const button of document.querySelectorAll('[data-theme-toggle]')) {
      const isDark = normalized === 'dark';
      button.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }
    if (persist) {
      writeStorage(THEME_KEY, normalized);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          root.classList.remove('is-theme-switching');
        });
      });
    }
    window.dispatchEvent(new CustomEvent('site:themechange', { detail: { theme: normalized } }));
  }

  applyTheme(root.dataset.theme || readStorage(THEME_KEY) || 'light');

  for (const button of document.querySelectorAll('[data-theme-toggle]')) {
    button.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
    });
  }

  window.addEventListener('storage', event => {
    if (event.key === THEME_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
      applyTheme(event.newValue);
    }
  });

  // 2. Reading progress hairline & sticky TOC telemetry (GPU transform + rAF)
  const progressBar = document.querySelector('[data-reading-progress]');
  const tocProgressEl = document.querySelector('[data-toc-progress]');
  const articleCopy = document.querySelector('[data-article-copy]');

  if (progressBar || tocProgressEl) {
    let progressPending = false;
    const totalWords = articleCopy
      ? (articleCopy.textContent || '').trim().split(/\s+/).filter(Boolean).length
      : 0;
    const totalMinutes = totalWords > 0 ? Math.max(1, Math.round(totalWords / 220)) : 0;

    function updateProgress() {
      progressPending = false;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 24 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      if (progressBar) {
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (tocProgressEl) {
        const pct = Math.round(ratio * 100);
        if (pct >= 99) {
          tocProgressEl.textContent = '100% · Done';
        } else if (totalMinutes > 0) {
          const left = Math.max(1, Math.ceil(totalMinutes * (1 - ratio)));
          tocProgressEl.textContent = `${pct}% · ~${left} min left`;
        } else {
          tocProgressEl.textContent = `${pct}%`;
        }
      }
    }

    function scheduleProgress() {
      if (!progressPending) {
        progressPending = true;
        window.requestAnimationFrame(updateProgress);
      }
    }

    window.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress, { passive: true });
    updateProgress();
  }

  // 3. Site-wide Command Palette (Cmd+K / Ctrl+K / /)
  const dialog = document.getElementById('site-search');
  const indexNode = document.getElementById('site-search-index');
  if (dialog && indexNode) {
    const input = dialog.querySelector('[data-site-search-input]');
    const resultsBox = dialog.querySelector('[data-site-search-results]');
    const statusBox = dialog.querySelector('[data-site-search-status]');
    const emptyBox = dialog.querySelector('[data-site-search-empty]');
    const emptyQueryEl = dialog.querySelector('[data-site-search-query]');
    const emptyClearBtn = dialog.querySelector('[data-site-search-clear]');
    const closeBtn = dialog.querySelector('[data-site-search-close]');
    const openBtns = [...document.querySelectorAll('[data-site-search-open], [data-search-open]')];

    let entries = [];
    try {
      const parsed = JSON.parse(indexNode.textContent || '[]');
      if (Array.isArray(parsed)) entries = parsed;
    } catch (error) {
      console.error('Failed to parse site search index:', error);
    }

    function resolveEmailAddress() {
      const mailLink = document.querySelector('a[href^="mailto:"]');
      if (mailLink) {
        const raw = mailLink.getAttribute('href').replace(/^mailto:/i, '').split('?')[0].trim();
        if (raw) return raw;
      }
      return 'junhuayao41@gmail.com';
    }

    function resolveFeedUrl() {
      const feedLink = document.querySelector('link[rel="alternate"][type="application/atom+xml"]');
      return (feedLink && feedLink.getAttribute('href')) || '/feed.xml';
    }

    const quickActions = [
      {
        actionId: 'toggle-theme',
        title: 'Toggle Paper / Ink theme',
        kind: 'Action',
        keywords: 'theme dark light paper ink reading mode appearance',
        run() {
          const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
          applyTheme(next, true);
          closeSearch(true);
        }
      },
      {
        actionId: 'copy-email',
        title: 'Copy email address',
        kind: 'Action',
        keywords: `email contact mail ${resolveEmailAddress()}`,
        async run() {
          const email = resolveEmailAddress();
          try {
            await copyText(email);
            if (copyStatus) copyStatus.textContent = `Copied ${email} to clipboard.`;
          } catch (error) {
            if (copyStatus) copyStatus.textContent = 'Copy failed.';
          }
          closeSearch(true);
        }
      },
      {
        actionId: 'open-rss',
        title: 'Open RSS feed',
        kind: 'Action',
        keywords: 'rss atom feed subscribe xml syndicate',
        run() {
          const href = resolveFeedUrl();
          closeSearch(false);
          window.location.assign(href);
        }
      }
    ];

    const actionById = new Map(quickActions.map(action => [action.actionId, action]));
    let activeIndex = 0;
    let lastFocused = null;

    function isEditableTarget(target) {
      if (!target || !(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    }

    function appendHighlightedText(parent, text, tokens) {
      const value = String(text || '');
      if (!tokens.length || !value) {
        parent.appendChild(document.createTextNode(value));
        return;
      }
      const lower = value.toLowerCase();
      const ranges = [];
      for (const token of tokens) {
        if (!token) continue;
        let from = 0;
        while (from < lower.length) {
          const idx = lower.indexOf(token, from);
          if (idx === -1) break;
          ranges.push([idx, idx + token.length]);
          from = idx + token.length;
        }
      }
      if (!ranges.length) {
        parent.appendChild(document.createTextNode(value));
        return;
      }
      ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      const merged = [ranges[0]];
      for (let i = 1; i < ranges.length; i += 1) {
        const prev = merged[merged.length - 1];
        const curr = ranges[i];
        if (curr[0] <= prev[1]) {
          prev[1] = Math.max(prev[1], curr[1]);
        } else {
          merged.push(curr);
        }
      }
      let cursor = 0;
      for (const [start, end] of merged) {
        if (start > cursor) {
          parent.appendChild(document.createTextNode(value.slice(cursor, start)));
        }
        const mark = document.createElement('mark');
        mark.textContent = value.slice(start, end);
        parent.appendChild(mark);
        cursor = end;
      }
      if (cursor < value.length) {
        parent.appendChild(document.createTextNode(value.slice(cursor)));
      }
    }

    function matchesTokens(item, tokens) {
      if (!tokens.length) return true;
      const qList = Array.isArray(item.questions) ? item.questions.join(' ') : (item.questions || '');
      const haystack = `${item.title || ''} ${item.kind || ''} ${item.keywords || ''} ${qList} ${item.date || ''} ${item.track || ''} ${item.url || ''}`.toLowerCase();
      return tokens.every(token => haystack.includes(token));
    }

    function updateSelection(nextIndex) {
      const items = [...resultsBox.querySelectorAll('.site-search__result')];
      if (!items.length) {
        activeIndex = -1;
        input.removeAttribute('aria-activedescendant');
        return;
      }
      activeIndex = ((nextIndex % items.length) + items.length) % items.length;
      items.forEach((item, idx) => {
        const selected = idx === activeIndex;
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
        if (selected) {
          input.setAttribute('aria-activedescendant', item.id);
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    function renderResults(query) {
      const trimmed = (query || '').trim();
      const tokens = trimmed ? trimmed.toLowerCase().split(/\s+/).filter(Boolean) : [];

      const essayItems = entries.filter(
        item => (item.kind === 'Essay' || item.kind === 'Paper') && matchesTokens(item, tokens)
      );
      const actionItems = quickActions.filter(item => matchesTokens(item, tokens));
      const sectionItems = entries.filter(
        item => item.kind !== 'Essay' && item.kind !== 'Paper' && matchesTokens(item, tokens)
      );

      const groups = [
        { heading: 'Essays', items: essayItems },
        { heading: 'Quick Actions', items: actionItems },
        { heading: 'Sections & Resources', items: sectionItems }
      ].filter(group => group.items.length > 0);

      resultsBox.textContent = '';
      const fragment = document.createDocumentFragment();
      let optionIdx = 0;

      for (const group of groups) {
        const groupLabel = document.createElement('p');
        groupLabel.className = 'site-search__group-label';
        groupLabel.setAttribute('role', 'presentation');
        groupLabel.textContent = group.heading;
        fragment.appendChild(groupLabel);

        for (const item of group.items) {
          const currentIdx = optionIdx;
          optionIdx += 1;

          const isAction = Boolean(item.actionId);
          const row = document.createElement(isAction ? 'button' : 'a');
          row.className = 'site-search__result';
          row.id = `site-search-option-${currentIdx}`;
          row.tabIndex = -1;
          row.setAttribute('role', 'option');
          row.setAttribute('aria-selected', currentIdx === 0 ? 'true' : 'false');

          if (isAction) {
            row.type = 'button';
            row.dataset.actionId = item.actionId;
            row.addEventListener('click', () => item.run());
          } else {
            row.href = item.url || '#';
            row.addEventListener('click', () => closeSearch(false));
          }

          const mainWrap = document.createElement('span');
          mainWrap.className = 'site-search__result-main';

          const titleSpan = document.createElement('span');
          titleSpan.className = 'site-search__result-title';
          appendHighlightedText(titleSpan, item.title || '', tokens);
          mainWrap.appendChild(titleSpan);

          const qTags = Array.isArray(item.questions) ? item.questions.filter(Boolean) : [];
          if (item.date || qTags.length) {
            const metaSpan = document.createElement('span');
            metaSpan.className = 'site-search__result-meta';
            const metaParts = [];
            if (item.date) metaParts.push(String(item.date));
            for (const qid of qTags) metaParts.push(String(qid).toUpperCase());
            metaSpan.textContent = metaParts.join(' · ');
            mainWrap.appendChild(metaSpan);
          }

          const kindSpan = document.createElement('span');
          kindSpan.className = 'site-search__kind';
          kindSpan.textContent = item.kind || '';

          row.append(mainWrap, kindSpan);
          row.addEventListener('mouseenter', () => updateSelection(currentIdx));
          fragment.appendChild(row);
        }
      }

      resultsBox.appendChild(fragment);
      const totalCount = optionIdx;
      input.setAttribute('aria-expanded', totalCount > 0 ? 'true' : 'false');

      if (emptyBox) {
        emptyBox.hidden = totalCount > 0;
        if (emptyQueryEl) emptyQueryEl.textContent = trimmed;
      }

      if (statusBox) {
        statusBox.textContent = totalCount === 0
          ? 'No matching entries.'
          : `${totalCount} ${totalCount === 1 ? 'entry' : 'entries'}`;
      }

      updateSelection(0);
    }

    function openSearch() {
      if (dialog.open) return;
      lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      input.value = '';
      renderResults('');
      input.focus();
    }

    function closeSearch(restoreFocus = true) {
      if (!dialog.open) return;
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      if (restoreFocus && lastFocused && lastFocused.isConnected) {
        lastFocused.focus();
      }
    }

    for (const btn of openBtns) {
      btn.addEventListener('click', openSearch);
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => closeSearch(true));
    }

    if (emptyClearBtn) {
      emptyClearBtn.addEventListener('click', () => {
        input.value = '';
        renderResults('');
        input.focus();
      });
    }

    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeSearch(true);
    });

    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeSearch(true);
    });

    input.addEventListener('input', () => renderResults(input.value));

    input.addEventListener('keydown', event => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSearch(true);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        updateSelection(activeIndex + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        updateSelection(activeIndex - 1);
      } else if (event.key === 'Enter') {
        const selected = resultsBox.querySelector('.site-search__result[aria-selected="true"]');
        if (selected) {
          event.preventDefault();
          const actionId = selected.dataset.actionId;
          if (actionId && actionById.has(actionId)) {
            actionById.get(actionId).run();
            return;
          }
          const targetHref = selected.getAttribute('href');
          closeSearch(false);
          if (targetHref) window.location.assign(targetHref);
        }
      }
    });

    document.addEventListener('keydown', event => {
      if (event.isComposing || event.keyCode === 229) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.open) closeSearch(true);
        else openSearch();
      } else if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !dialog.open && !isEditableTarget(event.target)) {
        event.preventDefault();
        openSearch();
      }
    });
  }

  // 3b. Native <details> mobile navigation drawer progressive enhancement
  const navDrawer = document.querySelector('[data-nav-drawer]');
  if (navDrawer) {
    const navSummary = navDrawer.querySelector('summary');
    const desktopNavQuery = window.matchMedia('(min-width: 48rem)');

    function closeNavDrawer(restoreFocus = false) {
      if (!navDrawer.open) return;
      navDrawer.removeAttribute('open');
      if (restoreFocus && navSummary && navSummary.isConnected) {
        navSummary.focus();
      }
    }

    function syncNavDrawerBreakpoint() {
      if (desktopNavQuery.matches) closeNavDrawer(false);
    }

    syncNavDrawerBreakpoint();
    desktopNavQuery.addEventListener('change', syncNavDrawerBreakpoint);

    navDrawer.addEventListener('click', event => {
      if (event.target instanceof Element && event.target.closest('a[href]')) {
        closeNavDrawer(false);
      }
    });

    document.addEventListener('click', event => {
      if (navDrawer.open && event.target instanceof Node && !navDrawer.contains(event.target)) {
        closeNavDrawer(false);
      }
    });

    document.addEventListener('keydown', event => {
      if (
        event.key === 'Escape' &&
        navDrawer.open &&
        navDrawer.contains(document.activeElement) &&
        !(dialog && dialog.open)
      ) {
        event.preventDefault();
        closeNavDrawer(true);
      }
    });
  }

  // 4. Archive search, topic filters, segmented view pill & Back state restoration
  const archiveList = document.querySelector('[data-jottings-list]');
  if (archiveList) {
    const searchInput = document.querySelector('[data-jottings-search]');
    const noResults = document.querySelector('[data-jottings-no-results]');
    const cards = [...archiveList.querySelectorAll('[data-jotting-card]')];
    const yearHeadings = [...archiveList.querySelectorAll('.archive-year-heading')];
    const viewButtons = [...document.querySelectorAll('[data-archive-view]')];
    const topicButtons = [...document.querySelectorAll('[data-archive-topic]')];
    const viewWrap = viewButtons[0] ? viewButtons[0].parentElement : null;
    const viewPill = viewWrap ? viewWrap.querySelector('[data-segmented-pill]') : null;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const validTopics = new Set(topicButtons.map(btn => btn.dataset.archiveTopic));

    let activeView = 'editorial';
    let activeTopic = 'all';

    function syncArchivePill(instant = false) {
      if (!viewPill) return;
      const activeBtn = viewButtons.find(btn => btn.dataset.archiveView === activeView);
      if (!activeBtn || !activeBtn.offsetWidth) return;
      if (instant || reducedMotionQuery.matches) {
        viewPill.style.transition = 'none';
        viewPill.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
        viewPill.style.width = `${activeBtn.offsetWidth}px`;
        void viewPill.offsetWidth;
        viewPill.style.transition = '';
      } else {
        viewPill.style.transform = `translate3d(${activeBtn.offsetLeft}px, 0, 0)`;
        viewPill.style.width = `${activeBtn.offsetWidth}px`;
      }
    }

    function persistArchiveState() {
      const q = searchInput ? searchInput.value.trim() : '';
      const state = { q, topic: activeTopic, view: activeView };
      writeSession(ARCHIVE_STATE_KEY, JSON.stringify(state));
      try {
        const url = new URL(window.location.href);
        if (q) url.searchParams.set('q', q);
        else url.searchParams.delete('q');
        if (activeTopic && activeTopic !== 'all') url.searchParams.set('topic', activeTopic);
        else url.searchParams.delete('topic');
        if (activeView && activeView !== 'editorial') url.searchParams.set('view', activeView);
        else url.searchParams.delete('view');
        window.history.replaceState(state, '', url.pathname + url.search + url.hash);
      } catch (error) {
        // Ignore history restriction in opaque origins
      }
    }

    function setArchiveView(view, persist = false, instantPill = false) {
      activeView = view === 'index' ? 'index' : 'editorial';
      archiveList.dataset.view = activeView;
      for (const btn of viewButtons) {
        btn.setAttribute('aria-pressed', btn.dataset.archiveView === activeView ? 'true' : 'false');
      }
      syncArchivePill(instantPill);
      if (persist) {
        writeStorage(ARCHIVE_VIEW_KEY, activeView);
        persistArchiveState();
      }
    }

    function filterArchive(persist = false) {
      const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
      let visibleCount = 0;
      const visibleYears = new Set();

      for (const card of cards) {
        const title = card.dataset.title || '';
        const content = card.dataset.content || '';
        const year = card.dataset.year || '';
        const track = card.dataset.track || '';
        const questions = (card.dataset.questions || '')
          .split(',')
          .map(s => s.trim().toLowerCase())
          .filter(Boolean);

        const matchesQuery = !query || title.includes(query) || content.includes(query);
        let matchesTopic = true;
        if (activeTopic === 'practice') {
          matchesTopic = questions.length === 0 || track !== 'research';
        } else if (activeTopic !== 'all') {
          matchesTopic = questions.includes(activeTopic);
        }

        const matches = matchesQuery && matchesTopic;
        card.hidden = !matches;
        if (matches) {
          visibleCount += 1;
          visibleYears.add(year);
        }
      }

      for (const heading of yearHeadings) {
        heading.hidden = !visibleYears.has(heading.dataset.year);
      }

      if (noResults) {
        noResults.hidden = visibleCount > 0;
      }

      for (const btn of topicButtons) {
        const selected = btn.dataset.archiveTopic === activeTopic;
        btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
        btn.classList.toggle('is-active', selected);
      }

      if (persist) persistArchiveState();
    }

    function restoreArchiveState() {
      const hasExplicitQuery = window.location.search.length > 1;
      let nextQuery = '';
      let nextTopic = 'all';
      let nextView = 'editorial';

      if (hasExplicitQuery) {
        // 显式查询串以 URL 参数为唯一来源，缺失键回到默认值，避免串用旧 sessionStorage。
        const params = new URLSearchParams(window.location.search);
        nextQuery = params.get('q') || '';
        const paramTopic = params.get('topic');
        if (paramTopic && validTopics.has(paramTopic)) nextTopic = paramTopic;
        const paramView = params.get('view');
        if (paramView === 'index' || paramView === 'editorial') nextView = paramView;
      } else {
        let restored = null;
        if (window.history.state && typeof window.history.state === 'object' && 'topic' in window.history.state) {
          restored = window.history.state;
        } else {
          try {
            const rawSession = readSession(ARCHIVE_STATE_KEY);
            if (rawSession) restored = JSON.parse(rawSession);
          } catch (error) {
            restored = null;
          }
        }

        if (restored) {
          if (typeof restored.q === 'string') nextQuery = restored.q;
          if (restored.topic && validTopics.has(restored.topic)) nextTopic = restored.topic;
          if (restored.view === 'index' || restored.view === 'editorial') nextView = restored.view;
        } else {
          const storedView = readStorage(ARCHIVE_VIEW_KEY);
          if (storedView === 'index' || storedView === 'editorial') nextView = storedView;
        }
      }

      activeTopic = nextTopic;
      if (searchInput) searchInput.value = nextQuery;
      setArchiveView(nextView, false, true);
      filterArchive(false);
    }

    restoreArchiveState();
    window.addEventListener('pageshow', restoreArchiveState);

    for (const btn of viewButtons) {
      btn.addEventListener('click', () => setArchiveView(btn.dataset.archiveView, true, false));
    }

    for (const btn of topicButtons) {
      btn.addEventListener('click', () => {
        activeTopic = btn.dataset.archiveTopic || 'all';
        filterArchive(true);
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', () => filterArchive(true));
    }

    if (viewWrap && typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => syncArchivePill(true));
      observer.observe(viewWrap);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => syncArchivePill(true));
    }
  }

  // 5. Article TOC generation, cached-offset scroll spy & mobile drawer
  const articleLayout = document.querySelector('[data-article-layout]');
  const toc = document.querySelector('[data-article-toc]');
  const tocList = document.querySelector('[data-article-toc-list]');
  const tocToggle = document.querySelector('[data-article-toc-toggle]');

  if (articleLayout && articleCopy && toc && tocList) {
    const tocSetting = articleLayout.dataset.hasToc || 'auto';
    if (tocSetting === 'false') {
      toc.hidden = true;
    } else {
      const headings = [...articleCopy.querySelectorAll('h2, h3')].filter(
        heading => heading.textContent && heading.textContent.trim().length > 0
      );
      const minHeadings = tocSetting === 'auto' ? 3 : 2;

      if (headings.length < minHeadings) {
        articleLayout.dataset.hasToc = 'false';
        toc.hidden = true;
      } else {
        const slugCounts = Object.create(null);
        function slugify(value) {
          return value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
            .replace(/^-+|-+$/g, '');
        }

        const fragment = document.createDocumentFragment();
        headings.forEach(heading => {
          if (!heading.id) {
            const base = slugify(heading.textContent) || 'section';
            slugCounts[base] = (slugCounts[base] || 0) + 1;
            heading.id = slugCounts[base] === 1 ? base : `${base}-${slugCounts[base]}`;
          }

          const item = document.createElement('li');
          item.className = `article-toc__item article-toc__item--depth-${heading.tagName === 'H3' ? '3' : '2'}`;

          const link = document.createElement('a');
          link.className = 'article-toc__link';
          link.href = `#${heading.id}`;
          link.textContent = heading.textContent.trim();

          item.appendChild(link);
          fragment.appendChild(item);
        });

        tocList.appendChild(fragment);
        articleLayout.dataset.hasToc = 'true';
        toc.hidden = false;

        const tocLinks = [...tocList.querySelectorAll('.article-toc__link')];
        const mobileQuery = window.matchMedia('(max-width: 900px)');
        let headingOffsets = [];
        let activeTocIdx = -1;
        let tocTicking = false;

        function computeHeadingOffsets() {
          const scrollY = window.scrollY || window.pageYOffset || 0;
          headingOffsets = headings.map(heading => heading.getBoundingClientRect().top + scrollY);
        }

        function syncTocToggle() {
          if (!tocToggle) return;
          const isOpen = !mobileQuery.matches || toc.classList.contains('is-open');
          tocToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          tocToggle.textContent = isOpen ? 'Close contents' : 'Open contents';
        }

        function applyResponsiveToc() {
          if (mobileQuery.matches) toc.classList.remove('is-open');
          else toc.classList.add('is-open');
          syncTocToggle();
        }

        function updateActiveToc() {
          tocTicking = false;
          if (!headingOffsets.length) computeHeadingOffsets();
          const threshold = (window.scrollY || window.pageYOffset || 0) + 140;
          let nextIdx = 0;
          for (let i = 0; i < headingOffsets.length; i += 1) {
            if (headingOffsets[i] <= threshold) nextIdx = i;
            else break;
          }
          if (nextIdx === activeTocIdx) return;

          if (activeTocIdx >= 0 && tocLinks[activeTocIdx]) {
            tocLinks[activeTocIdx].classList.remove('is-active');
            tocLinks[activeTocIdx].removeAttribute('aria-current');
          }
          if (tocLinks[nextIdx]) {
            tocLinks[nextIdx].classList.add('is-active');
            tocLinks[nextIdx].setAttribute('aria-current', 'location');
          }
          activeTocIdx = nextIdx;
        }

        function scheduleTocUpdate() {
          if (!tocTicking) {
            tocTicking = true;
            window.requestAnimationFrame(updateActiveToc);
          }
        }

        if (tocToggle) {
          tocToggle.addEventListener('click', () => {
            toc.classList.toggle('is-open');
            syncTocToggle();
          });
        }

        for (const link of tocLinks) {
          link.addEventListener('click', () => {
            if (mobileQuery.matches) {
              toc.classList.remove('is-open');
              syncTocToggle();
            }
          });
        }

        document.addEventListener('keydown', event => {
          if (event.key === 'Escape' && mobileQuery.matches && toc.classList.contains('is-open')) {
            toc.classList.remove('is-open');
            syncTocToggle();
          }
        });

        if (typeof ResizeObserver === 'function') {
          const offsetObserver = new ResizeObserver(() => {
            computeHeadingOffsets();
            scheduleTocUpdate();
          });
          offsetObserver.observe(articleCopy);
        }
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => {
            computeHeadingOffsets();
            updateActiveToc();
          });
        }
        window.addEventListener('load', () => {
          computeHeadingOffsets();
          updateActiveToc();
        });

        window.addEventListener('scroll', scheduleTocUpdate, { passive: true });
        window.addEventListener('resize', () => {
          applyResponsiveToc();
          computeHeadingOffsets();
          scheduleTocUpdate();
        }, { passive: true });

        applyResponsiveToc();
        computeHeadingOffsets();
        updateActiveToc();
      }
    }
  }

  // 6. Heading # anchor copy buttons (attached after TOC reads clean heading text)
  if (articleCopy) {
    for (const heading of articleCopy.querySelectorAll('h2[id], h3[id]')) {
      if (heading.querySelector('.heading-anchor')) continue;
      const headingLabel = (heading.textContent || '').trim();
      const anchorBtn = document.createElement('button');
      anchorBtn.type = 'button';
      anchorBtn.className = 'heading-anchor';
      anchorBtn.textContent = '#';
      anchorBtn.setAttribute('aria-label', `Copy link to section ${headingLabel}`);

      let resetTimer = 0;
      anchorBtn.addEventListener('click', async () => {
        const targetUrl = `${window.location.origin}${window.location.pathname}#${heading.id}`;
        try {
          await copyText(targetUrl);
          anchorBtn.textContent = '✓';
          if (copyStatus) copyStatus.textContent = `Copied link to ${headingLabel}.`;
          if (resetTimer) window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(() => {
            resetTimer = 0;
            anchorBtn.textContent = '#';
          }, 1500);
        } catch (error) {
          if (copyStatus) copyStatus.textContent = 'Copy failed.';
        }
      });

      heading.appendChild(anchorBtn);
    }
  }

  // 7. Optical Figure Lightbox for article illustrations
  const lightbox = document.getElementById('figure-lightbox');
  const articleScope = document.querySelector('.editorial-copy--article') || articleCopy;
  if (lightbox && articleScope) {
    const lightboxImg = lightbox.querySelector('[data-lightbox-img]');
    const lightboxCaption = lightbox.querySelector('[data-lightbox-caption]');
    const lightboxZoomBtn = lightbox.querySelector('[data-lightbox-zoom]');
    const lightboxCloseBtn = lightbox.querySelector('[data-lightbox-close]');
    const lightboxStage = lightbox.querySelector('[data-lightbox-stage]');

    let triggerImg = null;
    let zoomed = false;

    function setZoom(nextZoomed) {
      zoomed = Boolean(nextZoomed);
      if (lightboxImg) lightboxImg.classList.toggle('is-zoomed', zoomed);
      if (lightboxStage) lightboxStage.classList.toggle('is-zoomed', zoomed);
      if (lightboxZoomBtn) lightboxZoomBtn.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
    }

    function resolveFigureCaption(img) {
      const figure = img.closest('figure');
      if (figure) {
        const cap = figure.querySelector('figcaption');
        if (cap && cap.textContent.trim()) return cap.textContent.trim();
      }
      const parentP = img.closest('p');
      if (parentP) {
        const inlineEm = parentP.querySelector('em');
        if (inlineEm && inlineEm.textContent.trim()) return inlineEm.textContent.trim();
        const nextEl = parentP.nextElementSibling;
        if (nextEl && nextEl.tagName === 'P') {
          const nextEm = nextEl.querySelector('em');
          if (nextEm && nextEm.textContent.trim() === nextEl.textContent.trim()) {
            return nextEm.textContent.trim();
          }
        }
      }
      return (img.alt || '').trim();
    }

    function openLightbox(img) {
      if (!lightboxImg) return;
      triggerImg = img;
      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt || '';
      lightboxImg.dataset.lightboxSource = img.getAttribute('src') || img.currentSrc || '';
      if (lightboxCaption) lightboxCaption.textContent = resolveFigureCaption(img);
      setZoom(false);
      if (lightboxStage) {
        lightboxStage.scrollTop = 0;
        lightboxStage.scrollLeft = 0;
      }
      if (typeof lightbox.showModal === 'function') lightbox.showModal();
      else lightbox.setAttribute('open', '');
    }

    function closeLightbox() {
      if (!lightbox.open) return;
      if (typeof lightbox.close === 'function') lightbox.close();
      else lightbox.removeAttribute('open');
      setZoom(false);
      if (triggerImg && triggerImg.isConnected) {
        triggerImg.focus();
      }
    }

    for (const img of articleScope.querySelectorAll('img')) {
      if (img.closest('.instrument-canvas')) continue;
      img.classList.add('article-zoomable-img');
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Inspect figure: ${(img.alt || 'illustration').trim()}`);
      img.addEventListener('click', () => openLightbox(img));
      img.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openLightbox(img);
        }
      });
    }

    if (lightboxZoomBtn) {
      lightboxZoomBtn.addEventListener('click', () => setZoom(!zoomed));
    }
    if (lightboxImg) {
      lightboxImg.addEventListener('click', () => setZoom(!zoomed));
    }
    if (lightboxCloseBtn) {
      lightboxCloseBtn.addEventListener('click', closeLightbox);
    }
    lightbox.addEventListener('click', event => {
      if (event.target === lightbox) closeLightbox();
    });
    lightbox.addEventListener('cancel', event => {
      event.preventDefault();
      closeLightbox();
    });
  }

  // 8. Code block & BibTeX one-click copy
  function bindCopyButton(button, getText, defaultLabel) {
    let resetTimer = null;
    button.addEventListener('click', async () => {
      const value = getText();
      if (!value) return;
      try {
        await copyText(value);
        button.textContent = 'Copied';
        if (copyStatus) copyStatus.textContent = 'Copied to clipboard.';
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          button.textContent = defaultLabel;
        }, 1500);
      } catch (error) {
        if (copyStatus) copyStatus.textContent = 'Copy failed.';
      }
    });
  }

  if (articleCopy) {
    for (const pre of articleCopy.querySelectorAll('pre')) {
      if (pre.closest('.code-copy-wrap')) continue;
      const wrapper = document.createElement('div');
      wrapper.className = 'code-copy-wrap';
      const button = document.createElement('button');
      button.className = 'copy-button';
      button.type = 'button';
      button.textContent = 'Copy';
      button.setAttribute('aria-label', 'Copy code block');

      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.append(button, pre);
      bindCopyButton(button, () => pre.textContent.trimEnd(), 'Copy');
    }
  }

  for (const button of document.querySelectorAll('[data-copy-target]')) {
    const targetId = button.dataset.copyTarget;
    const defaultLabel = button.textContent.trim() || 'Copy';
    bindCopyButton(
      button,
      () => {
        const node = document.getElementById(targetId);
        return node ? node.textContent.trim() : '';
      },
      defaultLabel
    );
  }
})();
