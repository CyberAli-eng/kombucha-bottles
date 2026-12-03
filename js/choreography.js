// Pure layout maths: where each bottle sits for a given scroll state. No Three.js objects are mutated here.
import { BOTTLE_H } from './bottle.js';

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const POSE_KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'];
const BOTTLE_W = 1.78;

export function lerpPose(a, b, t) {
  return Object.fromEntries(POSE_KEYS.map((k) => [k, lerp(a[k], b[k], t)]));
}

export function dampPose(current, target, factor) {
  return lerpPose(current, target, factor);
}

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Visible world size at z = 0 and the derived layout constants. */
export function computeView(fovDeg, distance, aspect, viewportHeight) {
  const h = 2 * Math.tan((fovDeg * Math.PI) / 360) * distance;
  const w = h * aspect;
  const portrait = aspect < 1;
  const R = portrait ? w * 0.75 : clamp(Math.min(w * 0.42, h * 0.75), 2.6, 6.6);
  const focusScale = Math.min((h * 0.78) / BOTTLE_H, (w * 0.62) / BOTTLE_W);
  return Object.freeze({
    w,
    h,
    R,
    wheelCy: h * (portrait ? 0.05 : 0.1) - R,
    heroScale: clamp((R / 6.4) * 1.08, portrait ? 0.74 : 0.62, 1.12),
    focusScale,
    focusY: -h / 2 + focusScale * 1.42,
    pxPerUnit: viewportHeight / h,
  });
}

/** Scroll progress through the pinned story section mapped to animation phases. */
export function storyPhases(s) {
  return {
    s,
    p1: easeInOut(range(s, 0.05, 0.2)),
    f: range(s, 0.24, 0.93) * 3,
  };
}

/** Bottles riding a slow wheel around the sun badge, like rays. */
export function heroPose(i, count, spin, view, radiusMul = 1) {
  const a = Math.PI / 2 - (i * Math.PI * 2) / count + spin;
  const R = view.R * radiusMul;
  const tilt = wrapAngle(a - Math.PI / 2);
  const depth = 1 - Math.min(1, Math.abs(tilt) / Math.PI) * 0.18;
  return {
    x: Math.cos(a) * R,
    y: view.wheelCy + Math.sin(a) * R,
    z: 0,
    rx: 0.05,
    ry: Math.sin(spin * 4 + i * 1.7) * 0.45,
    rz: tilt * 0.5,
    s: view.heroScale * depth,
  };
}

/** Extra hero bottles fly outward and shrink when the story starts. */
export function awayPose(i, count, spin, view) {
  const base = heroPose(i, count, spin, view, 2.4);
  return { ...base, ry: base.ry + 3, s: base.s * 0.5 };
}

/** Vertical carousel: the active flavour is centred, the next waits below, the past exits above. */
export function focusPose(i, f, view, time) {
  const d = f - i;
  const e = (Math.sign(d) * Math.max(0, Math.abs(d) - 0.22)) / 0.78;
  return {
    x: 0,
    y: view.focusY + e * view.h * 1.15,
    z: 0,
    rx: 0.07,
    ry: e * Math.PI * 1.6 + Math.sin(time * 0.6) * 0.3,
    rz: -e * 0.22,
    s: view.focusScale,
  };
}

/** Bottle pinned to a DOM slot so it scrolls with the page. */
export function lineupPose(i, rect, view, time, viewport) {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const s = Math.min(rect.height / view.pxPerUnit / BOTTLE_H, (rect.width * 0.9) / view.pxPerUnit / BOTTLE_W) * 0.96;
  return {
    x: (cx / viewport.width - 0.5) * view.w,
    y: -(cy / viewport.height - 0.5) * view.h,
    z: 0,
    rx: 0.04,
    ry: Math.sin(time * 0.55 + i * 1.4) * 0.42,
    rz: 0,
    s,
  };
}
