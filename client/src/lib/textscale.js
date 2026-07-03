// Her own text-size control — a per-device zoom so she can make the whole app
// bigger or smaller to suit her eyes, without a developer font pass.
// Persisted in localStorage and applied to <html> as a zoom factor (media
// queries still evaluate against the real viewport, so the side panels don't
// vanish when she scales up).

const KEY = 'dj_text_scale';
export const MIN = 1.0;
export const MAX = 1.6;
export const STEP = 0.1;

const clamp = (n) => Math.min(MAX, Math.max(MIN, Math.round(n * 10) / 10));

export function getTextScale() {
  const v = parseFloat(localStorage.getItem(KEY));
  return Number.isFinite(v) ? clamp(v) : 1.0;
}

export function applyTextScale(scale) {
  const s = clamp(scale);
  // `zoom` scales rendering (incl. layout) but not the media-query viewport,
  // so the Timeline rails stay visible while text grows.
  document.documentElement.style.zoom = s === 1 ? '' : String(s);
  return s;
}

export function setTextScale(scale) {
  const s = clamp(scale);
  localStorage.setItem(KEY, String(s));
  applyTextScale(s);
  return s;
}
