// Native anchor navigation with a visible current-section indicator.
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

function selectHashSection() {
  const id = window.location.hash.slice(1);
  if (sections.some(section => section.id === id)) selectSection(id);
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
}
