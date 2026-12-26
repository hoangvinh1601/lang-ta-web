export const $ = (q) => document.querySelector(q);
export const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// How large something lies in the page, told now and after every change; the answer asks again. The one place sizes come from: innerWidth is only what
// a zoom leaves in sight on an iPhone, and zooming back out tells nobody. What is hidden has no size and keeps the one it had.
export function onSize(el, f) {
  const ask = () => { const { width, height } = el.getBoundingClientRect(); if (width && height) f(width, height); };
  new ResizeObserver(ask).observe(el); ask();
  return ask;
}
