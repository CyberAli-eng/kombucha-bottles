// Procedural swing-top bottle: lathe-turned glass, wrap-around label, porcelain stopper, wire bale.
import * as THREE from 'three';

export const BOTTLE_H = 3.48;
const LIQUID_TOP = 2.34;
const LABEL_R = 0.888;
const LABEL_H = 1.2;
const LABEL_Y = 0.98;
const LABEL_ARC = Math.PI * 1.15;

const PROFILE = [
  [0.001, 0], [0.62, 0], [0.78, 0.035], [0.855, 0.15], [0.875, 0.32], [0.875, 0.8],
  [0.875, 1.3], [0.875, 1.62], [0.855, 1.82], [0.79, 2.02], [0.66, 2.2], [0.5, 2.34],
  [0.39, 2.46], [0.33, 2.62], [0.315, 2.8], [0.315, 2.98], [0.345, 3.02], [0.345, 3.1], [0.001, 3.12],
];

function splitProfile() {
  const curve = new THREE.SplineCurve(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)));
  const pts = curve.getPoints(160);
  const cut = pts.findIndex((p) => p.y >= LIQUID_TOP);
  return { liquid: pts.slice(0, cut + 1), glass: pts.slice(cut) };
}

function wire(points) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, 64, 0.019, 8, false);
}

/** Geometry shared by every bottle (created once). */
export function createSharedGeometry() {
  const { liquid, glass } = splitProfile();
  const neckRing = new THREE.TorusGeometry(0.33, 0.02, 8, 48);
  neckRing.rotateX(Math.PI / 2);
  neckRing.translate(0, 2.78, 0);
  return {
    liquid: new THREE.LatheGeometry(liquid, 96),
    glass: new THREE.LatheGeometry(glass, 96),
    label: new THREE.CylinderGeometry(LABEL_R, LABEL_R, LABEL_H, 128, 1, true, -LABEL_ARC / 2, LABEL_ARC),
    gasket: new THREE.CylinderGeometry(0.31, 0.31, 0.06, 48),
    stopper: new THREE.CylinderGeometry(0.29, 0.305, 0.17, 48),
    dome: new THREE.SphereGeometry(0.29, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    neckRing,
    bale: wire([[-0.335, 2.78, 0], [-0.36, 3.08, 0], [-0.22, 3.4, 0], [0, 3.45, 0], [0.22, 3.4, 0], [0.36, 3.08, 0], [0.335, 2.78, 0]]),
    lever: wire([[-0.34, 2.96, 0.02], [-0.44, 2.68, 0.22], [-0.2, 2.5, 0.52], [0.2, 2.5, 0.52], [0.44, 2.68, 0.22], [0.34, 2.96, 0.02]]),
  };
}

const sharedMaterials = {
  porcelain: new THREE.MeshPhysicalMaterial({ color: '#F6F1E6', roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
  gasket: new THREE.MeshStandardMaterial({ color: '#C3302A', roughness: 0.55 }),
  metal: new THREE.MeshStandardMaterial({ color: '#DADADA', metalness: 1, roughness: 0.22 }),
};

/** Materials for one flavour (shared between duplicate bottles of that flavour). */
export function createFlavorMaterials(flavor, labelTexture) {
  const liquidColor = new THREE.Color(flavor.liquid);
  return {
    liquid: new THREE.MeshPhysicalMaterial({
      color: liquidColor.clone().multiplyScalar(0.62),
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      specularIntensity: 1,
      emissive: liquidColor.clone().multiplyScalar(0.16),
      envMapIntensity: 0.9,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: liquidColor.clone().lerp(new THREE.Color('#ffffff'), 0.4),
      roughness: 0.04,
      clearcoat: 1,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      envMapIntensity: 1.8,
    }),
    label: new THREE.MeshStandardMaterial({ map: labelTexture, roughness: 0.6 }),
  };
}

function mesh(geometry, material, y = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.y = y;
  return m;
}

/** Builds one bottle group whose origin is the bottle's visual centre. */
export function createBottle(geo, mats) {
  const inner = new THREE.Group();
  inner.add(
    mesh(geo.liquid, mats.liquid),
    mesh(geo.glass, mats.glass),
    mesh(geo.label, mats.label, LABEL_Y),
    mesh(geo.gasket, sharedMaterials.gasket, 3.13),
    mesh(geo.stopper, sharedMaterials.porcelain, 3.245),
    mesh(geo.dome, sharedMaterials.porcelain, 3.33),
    mesh(geo.neckRing, sharedMaterials.metal),
    mesh(geo.bale, sharedMaterials.metal),
    mesh(geo.lever, sharedMaterials.metal),
  );
  inner.position.y = -BOTTLE_H / 2;
  const group = new THREE.Group();
  group.rotation.order = 'XZY';
  group.add(inner);
  return group;
}
