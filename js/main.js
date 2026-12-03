// Bootstrap: renderer, scene, bottles and the scroll-driven render loop.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FLAVORS } from './flavors.js';
import { createSharedGeometry, createFlavorMaterials, createBottle } from './bottle.js';
import { createLabelTexture } from './labels.js';
import * as C from './choreography.js';
import * as UI from './ui.js';

const HERO_COUNT = 8;
const CAMERA_Z = 16;
const FOV = 30;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

function createStage(renderer) {
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff0d4', 2.0);
  key.position.set(5, 6, 8);
  const rim = new THREE.DirectionalLight('#ffd49a', 1.6);
  rim.position.set(-6, 3, -5);
  scene.add(key, rim, new THREE.HemisphereLight('#fff8ec', '#c79c70', 0.5));

  const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, CAMERA_Z);
  return { scene, camera };
}

async function loadFonts() {
  try {
    await Promise.all([
      document.fonts.load('112px Gloock'),
      document.fonts.load('600 28px "Instrument Sans"'),
      document.fonts.load('400 20px "Instrument Sans"'),
    ]);
  } catch {
    // Labels fall back to system serif/sans if the web fonts can't load.
  }
}

function buildBottles(scene, renderer) {
  const geo = createSharedGeometry();
  const mats = FLAVORS.map((f) => createFlavorMaterials(f, createLabelTexture(f, renderer)));
  return Array.from({ length: HERO_COUNT }, (_, i) => {
    const bottle = createBottle(geo, mats[i % FLAVORS.length]);
    scene.add(bottle);
    return bottle;
  });
}

function applyPose(obj, p) {
  obj.position.set(p.x, p.y, p.z);
  obj.rotation.set(p.rx, p.ry, p.rz);
  obj.scale.setScalar(Math.max(p.s, 0.0001));
  obj.visible = p.s > 0.02;
}

function readScroll(els) {
  const vh = window.innerHeight;
  const sr = els.story.getBoundingClientRect();
  const s = C.clamp(-sr.top / Math.max(1, sr.height - vh));
  const lr = els.lineup.getBoundingClientRect();
  const p2 = C.easeInOut(C.clamp((vh - lr.top) / (vh * 0.85)));
  return { ...C.storyPhases(s), p2 };
}

function targetPose(i, st, ctx) {
  const { view, time, spin, slots, vp } = ctx;
  const hero = C.heroPose(i, HERO_COUNT, spin, view);
  const isFlavor = i < FLAVORS.length;
  const story = isFlavor ? C.focusPose(i, st.f, view, time) : C.awayPose(i, HERO_COUNT, spin, view);
  const base = C.lerpPose(hero, story, st.p1);
  if (!isFlavor || st.p2 <= 0) return base;
  return C.lerpPose(base, C.lineupPose(i, slots[i].getBoundingClientRect(), view, time, vp), st.p2);
}

function startLoop({ renderer, scene, camera, bottles, els, ui }) {
  const pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let view = null;
  const resize = () => {
    const vp = viewport();
    if (renderer) {
      renderer.setSize(vp.width, vp.height, false);
      camera.aspect = vp.width / vp.height;
      camera.updateProjectionMatrix();
    }
    view = C.computeView(FOV, CAMERA_Z, vp.width / vp.height, vp.height);
    UI.placeBadge(ui, view, vp);
  };
  resize();
  window.addEventListener('resize', resize);

  let poses = [];
  let last = performance.now() / 1000;
  const frame = (now) => {
    const time = now / 1000;
    const dt = Math.min(0.05, time - last);
    last = time;
    const st = readScroll(els);
    const motionTime = reducedMotion ? 0 : time;
    UI.updateStoryUI(ui, st, motionTime);

    if (renderer) {
      const spin = Math.sin(motionTime * 0.18) * 0.38 + st.s * 2.2;
      const ctx = { view, time: motionTime, spin, slots: els.slots, vp: viewport() };
      const k = 1 - Math.exp(-dt * (9 + 30 * st.p2));
      poses = bottles.map((b, i) => {
        const target = targetPose(i, st, ctx);
        const pose = poses[i] ? C.dampPose(poses[i], target, k) : target;
        applyPose(b, pose);
        return pose;
      });
      const par = reducedMotion ? 0 : 1 - st.p2;
      camera.position.x += (pointer.x * 0.35 * par - camera.position.x) * k;
      camera.position.y += (-pointer.y * 0.25 * par - camera.position.y) * k;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

async function init() {
  UI.buildBadge();
  UI.initReveal();
  UI.initForm();
  const els = {
    story: document.getElementById('story'),
    lineup: document.getElementById('lineup'),
    slots: Array.from(document.querySelectorAll('.slot__bottle')),
  };
  const ui = UI.collectStoryUI();

  let renderer = null;
  try {
    renderer = createRenderer(document.getElementById('scene'));
  } catch {
    document.documentElement.classList.add('no-webgl');
    startLoop({ renderer: null, els, ui });
    return;
  }

  const { scene, camera } = createStage(renderer);
  await loadFonts();
  const bottles = buildBottles(scene, renderer);
  document.documentElement.classList.add('is-ready');
  startLoop({ renderer, scene, camera, bottles, els, ui });
}

init().catch(() => {
  document.documentElement.classList.add('no-webgl', 'is-ready');
});
