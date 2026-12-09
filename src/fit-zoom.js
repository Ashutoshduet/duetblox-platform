// Build 28 – big classroom panels (65"/75" TFT, 1920×1080 … 3840×2160): the whole of DUET Jugnu grows with the screen, so
// nothing stays small in a corner. The layout is made for about 1422 × 800 CSS pixels; a bigger window zooms the page
// (CSS zoom on <body>) by min(width / 1422, height / 800), so text, buttons, blocks and the stage grow together and the
// screens still fit with no scrolling. A laptop or phone (smaller than that) is not zoomed.
// Viewport units in our CSS are written as calc(Nvh / var(--z)) because a zoomed element's vh/vw are zoomed too. The
// parts that measure the pointer themselves (Blockly, the KG picture course) cancel the zoom and grow on their own.
// Engines whose zoom does not scale vh (older web views) are not zoomed at all, so nothing can overflow there.
export const BASE_W = 1422, BASE_H = 800;
export function zoomFor(width, height) {
  const raw = Math.min(width / BASE_W, height / BASE_H);
  return raw >= 1.08 ? Math.round(raw * 20) / 20 : 1;
}
let current = 1, standard = null;
function standardZoom() {
  if (standard !== null) return standard;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:100vh;visibility:hidden;zoom:2';
  document.body.appendChild(probe);
  standard = probe.getBoundingClientRect().height > window.innerHeight * 1.5; // the standard CSS zoom (Chrome 128+, Safari, Firefox 126+)
  probe.remove();
  return standard;
}
export function applyFitZoom() {
  const z = standardZoom() ? zoomFor(window.innerWidth, window.innerHeight) : 1;
  if (z === current) return z;
  current = z;
  document.documentElement.style.setProperty('--z', String(z));
  document.body.style.zoom = z === 1 ? '' : String(z);
  document.documentElement.toggleAttribute('data-panel-zoom', z !== 1);
  return z;
}
export function startFitZoom() {
  applyFitZoom();
  window.addEventListener('resize', applyFitZoom);
}
export const pageZoom = () => current;
// the zoom that applies to an element (1 inside the parts that cancel it)
export const zoomOf = element => element?.currentCSSZoom || 1;
