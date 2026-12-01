// Pretext is vendored with its license in ./pretext.LICENSE.txt.
import { prepare, layout } from './pretext.js';

await document.fonts.ready;
const elements = [...document.querySelectorAll('.homepage [data-pretext]')];
const records = new Map();
let pending = false;

function relayout() {
  pending = false;
  for (const element of elements) {
    const style = getComputedStyle(element);
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const text = element.textContent.trim();
    const signature = `${font}\n${text}`;
    let record = records.get(element);
    if (!record || record.signature !== signature) {
      record = { signature, handle: prepare(text, font) };
      records.set(element, record);
    }
    const result = layout(record.handle, element.clientWidth, parseFloat(style.lineHeight));
    // Keep the browser's native paragraph flow. Canvas line estimates can
    // differ from the loaded font's wrapping and must not reserve blank lines.
    element.style.removeProperty('min-height');
    element.dataset.pretextLines = String(result.lineCount);
    element.dataset.pretextReady = 'true';
  }
}
function schedule() {
  if (!pending) { pending = true; requestAnimationFrame(relayout); }
}
if (typeof ResizeObserver === 'function') {
  const observer = new ResizeObserver(schedule);
  for (const element of elements) observer.observe(element);
}
document.fonts.addEventListener('loadingdone', () => { records.clear(); schedule(); });
window.addEventListener('resize', schedule, { passive: true });
relayout();
