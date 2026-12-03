// DOM side of the experience: badge, flavour titles, background tint, reveals and the sign-up form.
import { clamp } from './choreography.js';
import { FLAVORS } from './flavors.js';

const HERO_BG = '#FFFBF2';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mixRgb = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
const FLAVOR_RGB = FLAVORS.map((f) => hexToRgb(f.bg));
const HERO_RGB = hexToRgb(HERO_BG);

function flavorBg(f) {
  const i = Math.min(FLAVORS.length - 2, Math.floor(f));
  return mixRgb(FLAVOR_RGB[i], FLAVOR_RGB[i + 1], clamp(f - i));
}

/** Generates the scalloped sun outline for the hero badge. */
export function buildBadge() {
  const shape = document.querySelector('.badge__shape');
  if (!shape) return;
  const steps = 360;
  const d = Array.from({ length: steps }, (_, k) => {
    const a = (k / steps) * Math.PI * 2;
    const r = 92 + 3.4 * Math.cos(a * 30);
    return `${k === 0 ? 'M' : 'L'}${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join('') + 'Z';
  shape.setAttribute('d', d);
}

export function collectStoryUI() {
  const q = (sel) => document.querySelector(sel);
  const qa = (sel) => Array.from(document.querySelectorAll(sel));
  return {
    bg: q('.story__bg'),
    badge: q('.badge'),
    ring: q('.badge__ring'),
    shape: q('.badge__shape'),
    heroCopy: qa('.hero-copy'),
    titles: qa('.ftitle'),
    sides: qa('.side__item'),
    counter: q('.counter__num'),
    counterName: q('.counter__name'),
    progress: q('.progress__fill'),
    storyUI: q('.story__ui'),
  };
}

/** Puts the badge exactly behind the 3D wheel of bottles. */
export function placeBadge(ui, view, viewport) {
  if (!ui.badge) return;
  const px = view.pxPerUnit;
  ui.badge.style.setProperty('--bx', `${viewport.width / 2}px`);
  ui.badge.style.setProperty('--by', `${viewport.height / 2 - view.wheelCy * px}px`);
  ui.badge.style.setProperty('--bd', `${view.R * 2 * 0.98 * px}px`);
}

let lastIndex = -1;

export function updateStoryUI(ui, st, time) {
  const { p1, f, s } = st;
  if (ui.badge) {
    ui.badge.style.setProperty('--bs', (1 + p1 * 0.45).toFixed(4));
    ui.badge.style.setProperty('--bo', (1 - p1).toFixed(4));
    ui.ring?.setAttribute('transform', `rotate(${(time * 5 + s * 260).toFixed(2)})`);
    ui.shape?.setAttribute('transform', `rotate(${(-time * 2).toFixed(2)})`);
  }
  const heroOpacity = clamp(1 - p1 * 2.5);
  ui.heroCopy.forEach((el) => el.style.setProperty('--o', heroOpacity.toFixed(3)));

  ui.titles.forEach((el, i) => {
    const d = f - i;
    const o = clamp(1 - Math.abs(d) * 2.4) * p1;
    el.style.setProperty('--o', o.toFixed(3));
    el.style.setProperty('--ty', `${(-d * 70 + (1 - p1) * 60).toFixed(1)}px`);
    el.style.visibility = o < 0.005 ? 'hidden' : 'visible';
  });
  ui.sides.forEach((el) => {
    const d = f - Number(el.dataset.i);
    const o = clamp(1 - Math.abs(d) * 3) * p1;
    el.style.setProperty('--o', o.toFixed(3));
    el.style.setProperty('--ty', `${(-d * 30).toFixed(1)}px`);
    el.style.visibility = o < 0.005 ? 'hidden' : 'visible';
  });
  ui.storyUI?.style.setProperty('--o', p1.toFixed(3));

  const index = Math.round(f);
  if (index !== lastIndex && ui.counter) {
    lastIndex = index;
    ui.counter.textContent = String(index + 1).padStart(2, '0');
    if (ui.counterName) ui.counterName.textContent = FLAVORS[index].name;
  }
  ui.progress?.style.setProperty('--p', (f / (FLAVORS.length - 1)).toFixed(4));

  document.documentElement.classList.toggle('nav-solid', s >= 0.999);

  const rgb = mixRgb(HERO_RGB, flavorBg(f), p1);
  if (ui.bg) ui.bg.style.backgroundColor = `rgb(${rgb.join(',')})`;
}

export function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.2 });
  items.forEach((el) => io.observe(el));
}

/** Client-side only: validates the address and shows a confirmation. Nothing is sent anywhere. */
export function initForm() {
  const form = document.querySelector('.signup');
  if (!form) return;
  const input = form.querySelector('input[type="email"]');
  const msg = form.querySelector('.signup__msg');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = (input?.value ?? '').trim();
    if (!EMAIL_RE.test(value)) {
      form.dataset.state = 'error';
      msg.textContent = 'That email doesn’t look quite right. Mind checking it?';
      input?.focus();
      return;
    }
    form.dataset.state = 'ok';
    msg.textContent = 'You’re on the list. We’ll write when the next batch is bottled.';
    form.reset();
  });
}
