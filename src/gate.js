// The first island: Flower Gate.
import * as THREE from 'three';
import { C, add, bake, ball, box, drawn, flowers, island, keycap, label, mat, mushroom, pick, rand, rod, scatter, tree } from './kit.js';

export function buildGate(scene, solids) {
  const land = island(scene, 10, 0, 0);
  const trees = [];

  // Pillars and arch
  const gate = new THREE.Group();
  const R = 2.7, top = 3.4;
  for (const s of [-1, 1]) {
    add(gate, box(1.15, 0.5, 1.15, 0.15), C.lilac, s * R, 0.25, 0);
    add(gate, box(0.8, top, 0.8, 0.18), C.cream, s * R, top / 2 + 0.2, 0);
    add(gate, box(1.05, 0.3, 1.05, 0.12), C.lilac, s * R, top + 0.15, 0);
  }
  add(gate, new THREE.TorusGeometry(R, 0.24, 14, 48, Math.PI), C.cream, 0, top + 0.2, 0);
  bake(gate);

  // Blossoms climbing over the arch
  const puffs = [];
  for (let i = 0; i < 150; i++) {
    const a = rand(-0.05, Math.PI + 0.05), r = R + rand(-0.12, 0.42);
    puffs.push({ p: [Math.cos(a) * r, top + 0.2 + Math.sin(a) * r, rand(-0.38, 0.38)], s: rand(0.14, 0.36), c: pick(['#ffc1d6', '#ff9fc0', '#ffe3ec', '#fff', C.lavender, C.mint, '#8fd3a6']) });
  }
  for (let i = 0; i < 46; i++) {
    const s = pick([-1, 1]);
    puffs.push({ p: [s * R + rand(-0.5, 0.5), rand(1.6, top + 0.4), rand(0.2, 0.52)], s: rand(0.1, 0.24), c: pick(['#ffc1d6', '#fff', C.mint, '#8fd3a6']) });
  }
  scatter(gate, ball(1, 12), mat('#fff'), puffs);

  // Hanging sign
  const sign = new THREE.Group();
  sign.position.set(0, top + 2.6, 0);
  for (const s of [-1, 1]) add(sign, rod(0.025, 0.025, 1), C.bark, s * 1.05, -0.6, 0);
  add(sign, box(3, 0.95, 0.16, 0.08), C.wood, 0, -1.45, 0);
  const words = drawn(1024, 300, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.font = "600 150px 'DynaPuff Variable'"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fffaf2';
    c.fillText('Starlight', w / 2, h / 2);
  });
  const face = add(sign, new THREE.PlaneGeometry(2.9, 0.85), new THREE.MeshLambertMaterial({ map: words, transparent: true }), 0, -1.45, 0.09);
  face.castShadow = false;
  gate.add(sign);
  land.add(gate);

  // Code bunting from each pillar to a post
  const marks = ['\u2665', '\u2605', '\u2665', '\u2605', '\u2665', '\u2605'];
  const flagColors = [C.rose, C.lavender, C.mint, C.butter, C.sky];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    const from = new THREE.Vector3(s * 3.1, 3.4, 0), to = new THREE.Vector3(s * 7.6, 2.7, 0.9);
    add(g, rod(0.08, 0.11, 2.8), C.wood, to.x, 1.4, to.z);
    add(g, ball(0.17), C.butter, to.x, 2.85, to.z);
    const mid = from.clone().lerp(to, 0.5); mid.y -= 0.9;
    const line = new THREE.QuadraticBezierCurve3(from, mid, to);
    add(g, new THREE.TubeGeometry(line, 24, 0.025, 6), C.bark);
    for (let i = 0; i < 6; i++) {
      const p = line.getPoint((i + 0.6) / 6.2);
      const shape = new THREE.Shape([[-0.3, 0], [0.3, 0], [0, -0.72]].map(([a, b]) => new THREE.Vector2(a, b)));
      const flag = add(g, new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }), flagColors[(i + (s > 0 ? 2 : 0)) % 5], p.x, p.y, p.z);
      const text = label(marks[i], 0.4, C.ink, "700 110px 'Nunito Variable'");
      text.position.set(0, -0.23, 0.05);
      flag.add(text);
    }
    land.add(bakeKeepLabels(g));
  }

  // Picket fence around the front
  const pickets = [];
  for (let i = 0; i < 44; i++) {
    const a = 0.32 + (i / 43) * (Math.PI - 0.64);
    if (Math.abs(a - Math.PI / 2) < 0.36) continue;
    pickets.push({ p: [Math.cos(a) * 8.6, 0.38, Math.sin(a) * 8.6], r: [0, -a + Math.PI / 2, 0], c: C.white });
  }
  for (const { p } of pickets) solids.push({ x: p[0], z: p[2], r: 0.16, top: 0.8 });
  for (const s of [-1, 1]) {
    solids.push({ x: s * R, z: 0, hw: 0.45, hd: 0.45, top: 9 });
    solids.push({ x: s * 7.6, z: 0.9, r: 0.14, top: 2.9 });
  }
  const fence = new THREE.Group();
  scatter(fence, box(0.24, 0.85, 0.1, 0.05), mat(C.white), pickets);
  land.add(fence);

  for (const [x, z, s] of [[-6.2, -3, 1.35], [6.4, -3.4, 1.5], [-4.6, -6.6, 1], [5, -6.8, 0.9], [-7.6, 2.2, 0.85]]) {
    trees.push({ g: tree(land, x, z, s), x, z, s });
    solids.push({ x, z, r: 0.3 * s, top: 9 });
  }
  for (const [x, z, s, c] of [[-2.6, 4.4, 1.1, C.rose], [-3.2, 4.9, 0.7, C.lavender], [3.4, 4.2, 0.9, C.lavender], [5.8, 2.6, 1.2, C.rose]]) mushroom(land, x, z, s, c);

  const beds = new THREE.Group();
  flowers(beds, 190, 9.6, (x, z) => Math.abs(x) < 1.5 || (Math.abs(z) < 1 && Math.abs(x) < 3.6));
  land.add(beds);

  // Path of blank keys through the gate
  const path = [];
  for (let z = 8.4; z > -9; z -= 1.15)
    path.push({ p: [Math.sin(z * 0.8) * 0.25, 0.02, z], r: [0, Math.sin(z * 3) * 0.12, 0], c: pick([C.cream, '#ffe0ea', C.lilac, '#fff']) });
  scatter(land, keycap(1.05, 0.2), mat('#fff'), path);

  return { sign, trees };
}

function bakeKeepLabels(g) {
  // Labels hang off meshes that bake() removes, so lift them out first.
  g.updateMatrixWorld(true);
  const labels = [];
  g.traverse((o) => o.isMesh && o.material.map && labels.push(o));
  labels.forEach((l) => g.attach(l));
  return bake(g);
}
