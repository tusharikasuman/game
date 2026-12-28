// Stop 3: the bakery market. Five stalls, one kind of treat each, one treat per skill.
import * as THREE from 'three';
import { C, add, bake, ball, box, flowers, island, keycap, mat, mushroom, pick, rand, rod, scatter, tree } from './kit.js';

export const GARDEN = { x: 32, z: -32 };

export const BED_GAP = 4.4;
// Longer names come first: the top shelf holds two, so they get more room
const STALLS = [
  ['#f58bad', cupcake, ['Python', 'JavaScript', 'Java', 'C++', 'SQL']],
  ['#8fbdf2', macaron, ['Spring Boot', 'Tailwind', 'React', 'Next.js', 'Node.js']],
  ['#b397ee', donut, ['AI agents', 'Hybrid search', 'RAG', 'Ollama', 'NLI']],
  ['#ffc95e', cookie, ['Supabase', 'ChromaDB', 'MySQL', 'MongoDB']],
  ['#7fcfa6', cake, ['Postman', 'Vercel', 'Git', 'Figma']],
];
const ICING = ['#ff9dbb', '#bfa6f2', '#9fdcc0', '#ffd57a', '#9cc6f5'];
const CRUST = '#e3ab74', COCOA = '#8a5a44';

// Every treat stands on y = 0 and is about 0.9 tall
function cupcake(g, c) {
  add(g, rod(0.33, 0.24, 0.38, 24), '#ffdbe6', 0, 0.19, 0);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    add(g, rod(0.026, 0.02, 0.37, 6), c, Math.cos(a) * 0.29, 0.19, Math.sin(a) * 0.29).rotation.set(Math.sin(a) * 0.23, 0, -Math.cos(a) * 0.23);
  }
  [[0.27, 0.15, 0.43], [0.19, 0.13, 0.58], [0.09, 0.11, 0.71]].forEach(([r, t, y]) => add(g, new THREE.TorusGeometry(r, t, 12, 28).rotateX(Math.PI / 2), c, 0, y, 0));
  add(g, ball(0.22, 16), c, 0, 0.5, 0);
  add(g, ball(0.1, 16), '#e8486f', 0, 0.87, 0);
}
function macaron(g, c, next) {
  [[0.2, c, 0], [0.62, next, 0.06]].forEach(([y, tone, x]) => {
    for (const s of [-1, 1]) {
      add(g, ball(0.4, 26), tone, x, y + s * 0.075, 0).scale.set(1, 0.32, 1);
      add(g, new THREE.TorusGeometry(0.365, 0.035, 8, 30).rotateX(Math.PI / 2), tone, x, y + s * 0.055, 0);
    }
    add(g, rod(0.36, 0.36, 0.08, 28), C.cream, x, y, 0);
  });
}
function donut(g, c) {
  const ring = new THREE.Group(); ring.position.set(0, 0.45, 0); ring.rotation.x = -0.16;
  add(ring, new THREE.TorusGeometry(0.28, 0.17, 16, 34), CRUST);
  add(ring, new THREE.TorusGeometry(0.28, 0.165, 16, 34), c, 0, 0, 0.035).scale.set(0.97, 0.97, 1);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 0.2 + (i % 3) * 0.08;
    add(ring, rod(0.016, 0.016, 0.085, 6), ['#fff', C.butter, C.rose, C.sky][i % 4], Math.cos(a) * r, Math.sin(a) * r, 0.2 - Math.abs(r - 0.28) * 0.18).rotation.z = i * 1.7;
  }
  g.add(ring);
}
function cookie(g, c) {
  const disc = new THREE.Group(); disc.position.set(0, 0.45, 0); disc.rotation.x = -0.16;
  add(disc, ball(0.45, 30), CRUST).scale.z = 0.26;
  // Half dipped in icing
  add(disc, new THREE.SphereGeometry(0.462, 30, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), c).scale.z = 0.29;
  for (const [x, y] of [[-0.22, -0.08], [0.02, -0.14], [0.24, -0.1], [-0.1, -0.29], [0.14, -0.3]]) add(disc, ball(0.055, 10), COCOA, x, y, 0.105).scale.z = 0.6;
  for (let i = 0; i < 9; i++) add(disc, ball(0.025, 8), ['#fff', C.rose, C.lavender][i % 3], -0.24 + (i % 5) * 0.12, 0.13 + (i % 3) * 0.09, 0.115);
  g.add(disc);
}
function cake(g, c) {
  [[0.13, CRUST], [0.27, '#ffc4d6'], [0.41, CRUST]].forEach(([y, tone], i) => add(g, rod(i === 1 ? 0.39 : 0.37, i === 1 ? 0.39 : 0.37, 0.15, 30), tone, 0, y, 0));
  add(g, rod(0.39, 0.39, 0.12, 30), c, 0, 0.54, 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    add(g, ball(0.075, 12), c, Math.cos(a) * 0.36, 0.46, Math.sin(a) * 0.36).scale.y = 1.5;
    add(g, ball(0.07, 10), C.white, Math.cos(a) * 0.29, 0.63, Math.sin(a) * 0.29);
  }
  add(g, ball(0.14, 16), '#ee5577', 0, 0.74, 0).scale.y = 1.25;
  add(g, new THREE.ConeGeometry(0.1, 0.06, 5), C.leaf, 0, 0.92, 0);
}

function stall(g, awnings, x, z, color) {
  const soft = '#' + new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.55).getHexString();
  add(g, box(3.8, 1.05, 1.3, 0.12), soft, x, 0.52, z);
  add(g, box(4, 0.14, 1.5, 0.06), C.white, x, 1.1, z);
  add(g, box(3.7, 2.9, 0.12, 0.05), mat('#fff3e2', { emissive: '#ffe6d2', emissiveIntensity: 0.22 }), x, 2.4, z - 0.85);
  add(g, box(3.7, 0.12, 0.8, 0.05), C.white, x, 2.58, z - 0.42);
  add(g, box(3.7, 0.34, 0.08, 0.04), color, x, 2.42, z - 0.05);
  for (const s of [-1, 1]) add(g, rod(0.07, 0.07, 3.9), C.white, x + s * 1.88, 1.95, z + 0.6);
  // Striped awning with a scalloped edge
  const n = 8, w = 4.2 / n;
  for (let i = 0; i < n; i++) {
    const sx = x + (i - (n - 1) / 2) * w, tone = i % 2 ? C.white : color;
    const strip = add(awnings, box(w, 0.09, 2.2, 0.03), tone, sx, 4.3, z + 0.12);
    strip.rotation.x = 0.36;
    add(awnings, new THREE.CylinderGeometry(w / 2, w / 2, 0.08, 22).rotateX(Math.PI / 2), tone, sx, 3.9, z + 1.15);
  }
}

export function buildGarden(scene) {
  const land = island(scene, 12, GARDEN.x, GARDEN.z, 9);
  const still = new THREE.Group();
  land.add(still);

  const treats = [], awnings = new THREE.Group();
  land.add(awnings);
  STALLS.forEach(([color, make, skills], b) => {
    const bx = (b - 2) * BED_GAP, bz = -0.5 - Math.abs(b - 2) * 0.25;
    stall(still, awnings, bx, bz, color);
    const low = skills.length - 2;
    skills.forEach((skill, i) => {
      const top = i < 2, x = bx + (top ? (i - 0.5) * 1.9 : (i - 2 - (low - 1) / 2) * (low === 3 ? 1.26 : 1.7));
      const y = top ? 2.64 : 1.17, z = bz + (top ? -0.4 : 0.22);
      const mesh = new THREE.Group();
      make(mesh, ICING[(i + b) % 5], ICING[(i + b + 2) % 5]);
      bake(mesh);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(0.001);
      land.add(mesh);
      // The name itself is an HTML label, so it stays sharp at any size
      treats.push({ skill, bed: b, mesh, y, open: 0, hop: 0, wx: GARDEN.x + x, lag: i * 0.3, at: new THREE.Vector3(GARDEN.x + x, top ? 2.42 : 0.86, GARDEN.z + bz + (top ? 0 : 0.75)) });
    });
  });

  // Windmill at the back
  const mill = new THREE.Group();
  mill.position.set(-6.4, 0, -6);
  add(mill, rod(0.95, 1.45, 4.6, 26), C.cream, 0, 2.3, 0);
  add(mill, new THREE.ConeGeometry(1.35, 1.4, 26), C.rose, 0, 5.25, 0);
  add(mill, rod(0.34, 0.34, 0.08, 24).rotateX(Math.PI / 2), mat('#ffe9b0', { emissive: '#ffcf70', emissiveIntensity: 0.6 }), 0, 2.7, 1.16);
  bake(mill);
  const sails = new THREE.Group();
  sails.position.set(0, 4.35, 1.4);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    add(arm, box(0.09, 2.3, 0.07, 0.03), C.wood, 0, 1.15, 0);
    add(arm, box(0.6, 1.6, 0.05, 0.02), i % 2 ? C.blush : C.lavender, 0.3, 1.4, 0);
    arm.rotation.z = (i * Math.PI) / 2;
    sails.add(arm);
  }
  add(sails, ball(0.2), C.butter, 0, 0, 0.05);
  bake(sails);
  mill.add(sails);
  mill.scale.setScalar(0.84);
  land.add(mill);

  // Watering can
  const can = new THREE.Group();
  can.position.set(5.9, 0, 3.2);
  add(can, rod(0.4, 0.46, 0.72, 24), C.mint, 0, 0.36, 0);
  const spout = add(can, rod(0.07, 0.11, 0.95), C.mint, -0.62, 0.55, 0); spout.rotation.z = 0.85;
  add(can, rod(0.19, 0.08, 0.12), C.butter, -1, 0.88, 0).rotation.z = 0.85;
  add(can, new THREE.TorusGeometry(0.33, 0.05, 10, 24, Math.PI), C.mint, 0, 0.7, 0);
  land.add(bake(can));

  for (const [x, z, s, tone] of [[6.9, -6.2, 1.5], [1.2, -8.8, 1.35, ['#d9cbf7', '#c6b2f0', '#e6dcfb']], [-1.9, -8.2, 1.1], [9.6, -3.6, 1, ['#b6e6c5', '#a5dfc3', '#c8eed4']], [-10, -3, 0.95]]) tree(land, x, z, s, tone);
  mushroom(land, -5.4, 5.8, 1, C.lavender);
  mushroom(land, -4.7, 6.3, 0.65, C.rose);

  const lane = (x) => 2 + 1.7 * Math.cos((x / 11.5) * (Math.PI / 2));
  flowers(land, 150, 11.4, (x, z) => Math.abs(z - lane(x)) < 0.95 || (Math.abs(x) < 11 && z > -2.4 && z < 1) || Math.hypot(x + 6.4, z + 6) < 1.9);
  const path = [];
  for (let x = -11; x <= 11; x += 1.15) path.push({ p: [x, 0.02, lane(x)], r: [0, Math.sin(x * 3) * 0.12, 0], c: pick([C.cream, '#ffe0ea', C.lilac, '#fff']) });
  scatter(land, keycap(1.05, 0.2), mat('#fff'), path);
  bake(still);
  bake(awnings).children.forEach((m) => { m.castShadow = false; }); // keep the treats bright

  // The only bugs around here
  const bees = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    add(g, ball(0.17, 14).scale(1.35, 1, 1), C.butter);
    for (const x of [-0.07, 0.08]) add(g, new THREE.TorusGeometry(0.158, 0.028, 6, 18).rotateY(Math.PI / 2), C.ink, x);
    add(g, ball(0.03, 8), C.ink, 0.19, 0.04, 0.08);
    bake(g);
    const wings = [-1, 1].map((s) => add(g, ball(0.12, 10).scale(0.7, 0.15, 1.1).translate(0, 0, s * 0.12), C.white, -0.02, 0.16, 0));
    land.add(g);
    return { g, wings, i };
  });

  return {
    treats,
    // Treats pop onto the shelves as you reach each stall.
    // Returns true while anything is still moving.
    tick(time, dt, eyeX, near, instant) {
      let busy = false;
      for (const f of treats) {
        const goal = near && eyeX > GARDEN.x + (f.bed - 2) * BED_GAP - 2.4 + f.lag * 0.5 ? 1 : 0;
        if (f.open === goal && !f.hop) continue;
        f.open = instant ? goal : THREE.MathUtils.clamp(f.open + (goal ? dt * 1.9 : -dt * 3), 0, 1);
        f.hop = Math.max(0, f.hop - dt * 1.5);
        const u = f.open - 1, e = f.open === 0 ? 0 : 1 + 2.9 * u ** 3 + 1.9 * u ** 2; // gentle overshoot
        const up = 1 - f.hop;
        f.mesh.scale.setScalar(Math.max(0.001, e));
        f.mesh.position.y = f.y + (f.hop ? Math.sin(up * Math.PI) * 0.3 : 0);
        f.mesh.rotation.y = f.hop && !instant ? up * up * (3 - 2 * up) * Math.PI * 2 : 0;
        busy = true;
      }
      sails.rotation.z = -time * 0.5;
      bees.forEach(({ g, wings, i }) => {
        const a = time * (0.45 + i * 0.08) + i * 2.1;
        g.position.set(Math.sin(a) * 7.5, 4.9 + i * 0.35 + Math.sin(a * 4) * 0.25, -4.2 + Math.cos(a * 1.7) * 0.7);
        g.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI;
        wings.forEach((w, k) => { w.rotation.x = (k ? -1 : 1) * Math.sin(time * 40) * 0.5; });
      });
      return busy;
    },
  };
}

// A humpbacked bridge between two islands, plain wood or rainbow
export function bridge(scene, x0, x1, z, rainbow) {
  const planks = [], posts = [], n = Math.round((x1 - x0) / 0.42), rise = 1.3;
  const bands = ['#f58bad', '#ffb98a', '#ffe08f', '#a5dfc3', '#a9cdf5', '#c6b2f0'];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = Math.sin(t * Math.PI) * rise;
    const tilt = Math.atan((Math.cos(t * Math.PI) * Math.PI * rise) / (x1 - x0));
    if (rainbow) bands.forEach((c, k) => planks.push({ p: [x, y, z + (k - 2.5) * 0.34], r: [0, 0, tilt], s: [1.2, 1, 0.34], c }));
    else planks.push({ p: [x, y, z], r: [0, 0, tilt], s: [0.92, 1, 1.9], c: pick(['#e0ab84', '#d9a27c', '#e8b891']) });
    if (i % 3 === 0) for (const s of [-1, 1]) posts.push({ p: [x, y + 0.42, z + s * 0.98], c: C.cream });
  }
  scatter(scene, box(0.42, 0.14, 1, 0.03), mat('#fff'), planks);
  scatter(scene, rod(0.05, 0.06, 0.8), mat('#fff'), posts);
  const rails = new THREE.Group();
  for (const s of [-1, 1]) {
    const line = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(x0 + (x1 - x0) * (i / 11), Math.sin((i / 11) * Math.PI) * rise + 0.84, z + s * 0.98)));
    add(rails, new THREE.TubeGeometry(line, 40, 0.06, 8), C.cream);
  }
  scene.add(bake(rails));
}
