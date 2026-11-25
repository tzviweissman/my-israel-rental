import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await p.goto('http://127.0.0.1:8993/cakes-by-tova/contact.html', { waitUntil: 'load' });
const r = await p.evaluate(async () => {
  const el = [...document.querySelectorAll('.fbrand p')][0]; el.scrollIntoView({ block: 'end' }); await new Promise((r) => setTimeout(r, 600));
  const q = el.getBoundingClientRect(); const top = document.elementFromPoint(q.left + 20, q.top + 5);
  return { box: [q.top, q.bottom], top: top && (top.tagName + '.' + top.className + '#' + top.id), color: getComputedStyle(el).color, bg: getComputedStyle(el.closest('footer')).backgroundColor };
});
console.log(r); await b.close();
