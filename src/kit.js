// Small building blocks shared by every stop in the village.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = {
  blush: '#ffb3cc', rose: '#f0789f', lavender: '#c6b2f0', lilac: '#e3d8fb',
  mint: '#a5dfc3', leaf: '#8fd3a6', butter: '#ffdf8e', cream: '#fff3e2',
  wood: '#d9a27c', bark: '#b98268', white: '#ffffff', ink: '#4a2f4f', sky: '#a9cdf5',
};

// Seeded random so the village looks the same on every visit.
let seed = 7;
export const rand = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};
export const pick = (list) => list[Math.floor(rand(0, list.length))];

const mats = new Map();
// Lambert is much cheaper per pixel than Standard and looks the same on matte toys.
export function mat(color, extra) {
  const key = color + JSON.stringify(extra || '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return mats.get(key);
}

export function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, typeof material === 'string' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export const box = (w, h, d, r = 0.08) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, d = 20) => new THREE.SphereGeometry(r, d, Math.ceil(d * 0.7));
export const rod = (a, b, h, s = 18) => new THREE.CylinderGeometry(a, b, h, s);

// Merge a finished group into one mesh per material, to keep draw calls low.
export function bake(group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const buckets = new Map();
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.map) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material).push([g, o]);
  });
  for (const [material, items] of buckets) {
    items.forEach(([, o]) => o.removeFromParent());
    add(group, mergeGeometries(items.map(([g]) => g)), material);
  }
  return group;
}

export function scatter(parent, geo, material, items, shadow = true) {
  const mesh = new THREE.InstancedMesh(geo, material, items.length);
  const o = new THREE.Object3D();
  items.forEach((it, i) => {
    o.position.set(...it.p);
    o.rotation.set(...(it.r || [0, 0, 0]));
    if (Array.isArray(it.s)) o.scale.set(...it.s); else o.scale.setScalar(it.s ?? 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    if (it.c) mesh.setColorAt(i, new THREE.Color(it.c));
  });
  mesh.castShadow = mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

export function drawn(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  paint(ctx, w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repaint = () => { paint(ctx, w, h); t.needsUpdate = true; };
  return t;
}

export function label(text, size, color, font = "600 150px 'DynaPuff Variable'", w = 256, h = 256) {
  const map = drawn(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2);
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(size * (w / h), size),
    new THREE.MeshLambertMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
}

export function heartGeo(size = 1, depth = 0.25) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.9, 0.05, -0.55, 0.75, 0, 0.32);
  s.bezierCurveTo(0.55, 0.75, 0.9, 0.05, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 14 });
  g.center();
  return g.scale(size, size, size);
}

export function island(parent, radius, x, z, depth = 8) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pts = (list) => list.map(([a, b]) => new THREE.Vector2(a, b));
  const wobble = (geo, amount) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), pz = p.getZ(i), a = Math.atan2(pz, px), y = p.getY(i);
      const k = 1 + amount * (Math.sin(a * 3 + x + z) + 0.6 * Math.sin(a * 5 + y * 0.8) + 0.4 * Math.sin(a * 8 - y));
      p.setX(i, px * k); p.setZ(i, pz * k);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const r = radius;
  add(g, wobble(new THREE.LatheGeometry(pts([[r * 0.8, -1.5], [r * 0.97, -1.25], [r * 1.01, -0.75], [r * 0.99, -0.3], [r * 0.95, -0.06], [r * 0.88, 0], [0, 0]]), 72), 0.018), '#a9e0b3');
  add(g, wobble(new THREE.LatheGeometry(pts([[0, -depth], [r * 0.14, -depth * 0.93], [r * 0.3, -depth * 0.74], [r * 0.46, -depth * 0.6], [r * 0.66, -depth * 0.38], [r * 0.86, -depth * 0.22], [r * 0.93, -0.9]]), 72), 0.035), '#cbb0dd');
  parent.add(g);
  return g;
}

export function tree(parent, x, z, s = 1, tones = ['#ffc1d6', '#ffaecb', '#ffd3e2']) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  add(g, rod(0.15, 0.28, 2.1), C.bark, 0, 1, 0);
  const arm = add(g, rod(0.07, 0.12, 1.1), C.bark, 0.36, 1.75, 0);
  arm.rotation.z = -0.8;
  [[0, 2.9, 0, 1.15], [0.85, 2.55, 0.2, 0.78], [-0.85, 2.6, 0.15, 0.82], [0.2, 2.5, 0.8, 0.75], [-0.15, 2.55, -0.75, 0.8], [0.3, 3.65, 0.05, 0.75]]
    .forEach(([a, b, c, r], i) => add(g, ball(r, 22), tones[i % tones.length], a, b, c));
  g.scale.setScalar(s);
  g.rotation.y = rand(0, 6);
  bake(g);
  parent.add(g);
  return g;
}

const petals = mergeGeometries([0, 1, 2, 3, 4].map((i) => {
  const a = (i / 5) * Math.PI * 2;
  return ball(0.1, 8).scale(1, 0.45, 1).translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12);
}));

export function flowers(parent, count, radius, clear) {
  const heads = [], hearts = [], stems = [], tufts = [];
  let guard = 0;
  while (heads.length < count && guard++ < count * 30) {
    const a = rand(0, Math.PI * 2), r = Math.sqrt(rand()) * radius * 0.9;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (clear(x, z)) continue;
    const h = rand(0.18, 0.42), s = rand(0.8, 1.5), tilt = [rand(-0.1, 0.5), rand(0, 6), 0];
    heads.push({ p: [x, h, z], r: tilt, s, c: pick([C.white, C.blush, C.rose, C.lavender, C.butter, '#fff']) });
    hearts.push({ p: [x, h + 0.035 * s, z], s: s * 0.75, c: '#ffc95e' });
    stems.push({ p: [x, h / 2, z], s: [1, h, 1] });
    tufts.push({ p: [x + rand(-0.6, 0.6), 0.08, z + rand(-0.6, 0.6)], r: [rand(-0.2, 0.2), rand(0, 3), rand(-0.2, 0.2)], s: rand(0.7, 1.5) });
  }
  scatter(parent, petals, mat('#fff'), heads);
  scatter(parent, ball(0.085, 8), mat('#fff'), hearts, false);
  scatter(parent, rod(0.018, 0.02, 1, 5), mat(C.leaf), stems, false);
  scatter(parent, new THREE.ConeGeometry(0.07, 0.3, 5), mat('#86cf9c'), tufts, false);
}

export function mushroom(parent, x, z, s, color = C.rose) {
  const g = new THREE.Group();
  add(g, rod(0.11, 0.16, 0.4), C.cream, 0, 0.2, 0);
  add(g, new THREE.SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), color, 0, 0.34, 0);
  add(g, rod(0.36, 0.3, 0.05), C.cream, 0, 0.33, 0);
  for (const [a, t] of [[0.4, 0.6], [2, 0.9], [3.4, 0.55], [5, 0.95], [1.2, 0.15]])
    add(g, ball(0.06, 8), C.white, Math.sin(t) * Math.cos(a) * 0.345, 0.34 + Math.cos(t) * 0.345, Math.sin(t) * Math.sin(a) * 0.345);
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  parent.add(bake(g));
  return g;
}

export function keycap(size = 1.3, height = 0.5) {
  // A rounded box, narrower at the top, like a real key.
  const g = box(size, height, size, 0.16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 - 0.2 * (p.getY(i) / height + 0.5);
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}
