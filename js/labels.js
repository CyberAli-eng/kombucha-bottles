// Draws each bottle label on a 2D canvas and returns it as a Three.js texture.
import * as THREE from 'three';

const W = 1536;
const H = 512;
const CX = W / 2;

function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintPaper(ctx, flavor) {
  ctx.fillStyle = flavor.label;
  ctx.fillRect(0, 0, W, H);
  const rand = seeded(flavor.batch.charCodeAt(1) * 97);
  ctx.fillStyle = 'rgba(80, 50, 20, 0.05)';
  for (let k = 0; k < 2200; k += 1) {
    ctx.fillRect(rand() * W, rand() * H, 1.6, 1.6);
  }
}

function paintFrame(ctx, flavor) {
  ctx.strokeStyle = flavor.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(25, 25, W - 50, H - 50);
}

function paintSun(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = r * 0.16;
  for (let k = 0; k <= 6; k += 1) {
    const a = Math.PI + (k / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35);
    ctx.lineTo(x + Math.cos(a) * r * 1.95, y + Math.sin(a) * r * 1.95);
    ctx.stroke();
  }
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.moveTo(x - r * 1.9, y + r * 0.25);
  ctx.lineTo(x + r * 1.9, y + r * 0.25);
  ctx.stroke();
  ctx.restore();
}

function paintBrand(ctx, flavor) {
  paintSun(ctx, CX, 78, 20, flavor.ink);
  ctx.fillStyle = flavor.ink;
  ctx.textAlign = 'center';
  ctx.font = '600 28px "Instrument Sans", sans-serif';
  ctx.letterSpacing = '9px';
  ctx.fillText('DAYBREAK', CX + 4, 132);
}

function paintTitle(ctx, flavor) {
  const text = flavor.short.toUpperCase();
  let size = 112;
  ctx.font = `${size}px Gloock, Georgia, serif`;
  ctx.letterSpacing = '2px';
  const maxW = 600;
  const measured = ctx.measureText(text).width;
  if (measured > maxW) {
    size = Math.floor(size * (maxW / measured));
    ctx.font = `${size}px Gloock, Georgia, serif`;
  }
  ctx.fillStyle = flavor.ink;
  ctx.fillText(text, CX, 236);
  ctx.font = '500 20px "Instrument Sans", sans-serif';
  ctx.letterSpacing = '7px';
  ctx.fillText('RAW LIVING KOMBUCHA', CX + 3, 270);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, 0);
  ctx.lineTo(len * 0.9, 0);
  ctx.stroke();
  ctx.restore();
}

function lemon(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  leaf(ctx, s * 0.05, -s * 0.28, s * 0.62, -2.5, '#4D7A2C');
  leaf(ctx, s * 0.12, -s * 0.3, s * 0.55, -0.55, '#5F8E35');
  ctx.rotate(-0.28);
  const g = ctx.createRadialGradient(-s * 0.2, -s * 0.15, s * 0.05, 0, 0, s * 0.7);
  g.addColorStop(0, '#FFF07A');
  g.addColorStop(0.6, '#F6CF2A');
  g.addColorStop(1, '#D9A512');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.6, s * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(-s * 0.6, 0, s * 0.1, s * 0.08, 0, 0, Math.PI * 2);
  ctx.ellipse(s * 0.6, 0, s * 0.1, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.2, -s * 0.18, s * 0.22, s * 0.07, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hibiscus(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  leaf(ctx, -s * 0.2, s * 0.1, s * 0.7, 2.6, '#3F6B2A');
  leaf(ctx, s * 0.2, s * 0.1, s * 0.7, 0.5, '#4E7D31');
  for (let k = 0; k < 5; k += 1) {
    ctx.save();
    ctx.rotate((k / 5) * Math.PI * 2);
    const g = ctx.createRadialGradient(0, -s * 0.1, s * 0.02, 0, -s * 0.3, s * 0.42);
    g.addColorStop(0, '#7E0E1F');
    g.addColorStop(0.35, '#D42A3A');
    g.addColorStop(1, '#F25A63');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.3, s * 0.26, s * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 10, 30, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.06);
    ctx.lineTo(0, -s * 0.56);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#6A0A1A';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F6D35B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(s * 0.12, -s * 0.25, s * 0.08, -s * 0.46);
  ctx.stroke();
  ctx.fillStyle = '#F6D35B';
  for (let k = 0; k < 5; k += 1) {
    ctx.beginPath();
    ctx.arc(s * 0.08 + Math.cos(k * 1.3) * s * 0.05, -s * 0.48 + Math.sin(k * 1.3) * s * 0.04, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function orange(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  leaf(ctx, s * 0.25, -s * 0.38, s * 0.55, -0.7, '#4D7A2C');
  ctx.fillStyle = '#E36A12';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FCE6BD';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
  ctx.fill();
  const segments = 10;
  for (let k = 0; k < segments; k += 1) {
    const a0 = (k / segments) * Math.PI * 2 + 0.05;
    const a1 = ((k + 1) / segments) * Math.PI * 2 - 0.05;
    const g = ctx.createRadialGradient(0, 0, s * 0.05, 0, 0, s * 0.42);
    g.addColorStop(0, '#F7B24A');
    g.addColorStop(1, '#EE7A1E');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(Math.cos((a0 + a1) / 2) * s * 0.06, Math.sin((a0 + a1) / 2) * s * 0.06);
    ctx.arc(0, 0, s * 0.41, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#FCE6BD';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function ginger(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  leaf(ctx, -s * 0.05, -s * 0.2, s * 0.6, -1.9, '#6E9A3A');
  leaf(ctx, s * 0.05, -s * 0.2, s * 0.5, -1.2, '#83AE45');
  const knobs = [
    [-s * 0.32, s * 0.08, s * 0.26, s * 0.16, 0.3],
    [0, 0, s * 0.3, s * 0.2, -0.1],
    [s * 0.34, s * 0.06, s * 0.24, s * 0.15, -0.4],
    [s * 0.12, -s * 0.16, s * 0.15, s * 0.12, 0.6],
    [-s * 0.14, -s * 0.12, s * 0.13, s * 0.1, -0.5],
  ];
  knobs.forEach(([x, y, rx, ry, rot]) => {
    const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 2, x, y, rx);
    g.addColorStop(0, '#F3DCA6');
    g.addColorStop(1, '#C99A55');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#9E7536';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(158, 117, 54, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.35, ry * 0.9, rot, -0.8, 0.8);
    ctx.stroke();
  });
  ctx.restore();
}

const FRUIT = Object.freeze({ lemon, hibiscus, orange, ginger });

function paintColumn(ctx, x, title, lines, color) {
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.font = '600 19px "Instrument Sans", sans-serif';
  ctx.letterSpacing = '5px';
  ctx.fillText(title, x, 150);
  ctx.font = '400 20px "Instrument Sans", sans-serif';
  ctx.letterSpacing = '1px';
  lines.forEach((line, k) => ctx.fillText(line, x, 196 + k * 34));
}

function paintSides(ctx, flavor) {
  paintColumn(ctx, 280, 'INGREDIENTS', flavor.ingredients, flavor.ink);
  paintColumn(ctx, W - 280, 'BREWED AT DAWN', [
    `Batch Nº ${flavor.batch}`,
    'Fermented 21 days',
    'Unpasteurised',
    'Keep chilled',
    '< 0.5% ABV',
    '330 ml',
  ], flavor.ink);
  ctx.font = '500 16px "Instrument Sans", sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillText('· 330 ML ·', CX, 470);
}

export function createLabelTexture(flavor, renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for label rendering');
  paintPaper(ctx, flavor);
  paintFrame(ctx, flavor);
  paintBrand(ctx, flavor);
  paintTitle(ctx, flavor);
  FRUIT[flavor.id](ctx, CX, 362, 150);
  paintSides(ctx, flavor);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}
