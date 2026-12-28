// Stop 3: the garden. One flower per skill, and each opens as you walk by.
import * as THREE from 'three';
import { C, add, bake, ball, box, drawn, flowers, island, keycap, mat, mushroom, pick, rand, rod, scatter, tree } from './kit.js';

export const GARDEN = { x: 32, z: -32 };

export const BED_GAP = 4.4;
const BEDS = [
  ['Languages', C.rose, ['Python', 'Java', 'C++', 'JavaScript', 'SQL']],
  ['Web', '#8fbdf2', ['React', 'Next.js', 'Node.js', 'Spring Boot', 'Tailwind']],
  ['AI', '#b397ee', ['AI agents', 'RAG', 'Ollama', 'NLI', 'Hybrid search']],
  ['Data', '#ffcb62', ['MySQL', 'MongoDB', 'Supabase', 'ChromaDB']],
  ['Tools', '#ff9d86', ['Git', 'Figma', 'Postman', 'Vercel']],
];
// Where each flower stands inside its bed: x, z, height
const SPOTS = [[-1.05, 0.5, 1.5], [1.05, 0.5, 1.5], [0, -0.5, 2.75], [-1.3, -1.5, 3.95], [1.3, -1.5, 3.95]];
const PETALS = 9;

function tag(text, height, bg, ink, font) {
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width + 90), h = 120;
  const map = drawn(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 54); c.fill();
    c.font = font; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 4);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(height * (w / h), height), new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
}

export function buildGarden(scene) {
  const land = island(scene, 12, GARDEN.x, GARDEN.z, 9);
  const still = new THREE.Group();
  land.add(still);

  const blooms = [];
  BEDS.forEach(([name, color, skills], b) => {
    const bx = (b - 2) * BED_GAP, bz = -Math.abs(b - 2) * 0.25;
    // Soil and a rounded border
    add(still, box(4, 0.24, 3.1, 0.12), C.cream, bx, 0.05, bz - 0.45);
    add(still, box(3.7, 0.24, 2.8, 0.1), '#b98a78', bx, 0.1, bz - 0.45);
    // Bed sign
    add(still, rod(0.05, 0.05, 0.6), C.bark, bx, 0.18, bz + 1.45);
    const plate = tag(name, 0.5, '#d9925f', '#fffaf2', "600 62px 'DynaPuff Variable'");
    plate.position.set(bx, 0.4, bz + 1.52);
    land.add(plate);

    const spots = skills.length === 4 ? [SPOTS[0], SPOTS[1], SPOTS[3], SPOTS[4]].map(([x, z, h], i) => (i > 1 ? [x * 0.85, z + 0.4, 3.3] : [x, z, h])) : SPOTS;
    skills.forEach((skill, i) => {
      const [sx, sz, h] = spots[i], x = bx + sx, z = bz + sz;
      const bend = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0.1, z), new THREE.Vector3(x + (i % 2 ? 0.2 : -0.2), h * 0.6, z - 0.1), new THREE.Vector3(x, h, z));
      add(still, new THREE.TubeGeometry(bend, 12, 0.05, 8), '#79c391');
      for (const s of [-1, 1]) {
        const leaf = add(still, ball(0.26, 12), C.leaf, x + s * 0.24, 0.35 + h * 0.13, z);
        leaf.scale.set(1.1, 0.35, 0.5); leaf.rotation.z = s * 0.6;
      }
      // The name itself is an HTML label, so it stays sharp at any size
      blooms.push({ skill, bed: b, at: new THREE.Vector3(GARDEN.x + x, h - 0.72, GARDEN.z + z + 0.2), x, y: h, z, color, open: 0, size: 0.92 + rand(0, 0.14), wx: GARDEN.x + x, lag: i * 0.35 });
    });
  });

  const petalGeo = ball(1, 14).scale(0.19, 0.31, 0.07).translate(0, 0.34, 0);
  const petals = scatter(land, petalGeo, mat('#fff'), blooms.flatMap((f) => Array.from({ length: PETALS }, (_, i) => ({
    p: [f.x, f.y, f.z], c: new THREE.Color(f.color).lerp(new THREE.Color('#fff'), i % 2 ? 0.28 : 0.08),
  }))));
  const middles = scatter(land, ball(0.19, 16).scale(1, 1, 0.6), mat('#ffd873'), blooms.map((f) => ({ p: [f.x, f.y, f.z + 0.05] })));
  petals.frustumCulled = middles.frustumCulled = false;

  const face = new THREE.Matrix4(), step = new THREE.Matrix4(), turn = new THREE.Matrix4();
  function place(f, index) {
    const c1 = 1.4, t = f.open - 1;
    const e = f.open === 0 ? 0 : 1 + (c1 + 1) * t ** 3 + c1 * t ** 2; // gentle overshoot
    const size = f.size * (0.4 + 0.6 * e);
    face.makeRotationX(-0.16).setPosition(f.x, f.y, f.z);
    face.multiply(step.makeScale(size, size, size));
    for (let i = 0; i < PETALS; i++) {
      step.copy(face)
        .multiply(turn.makeRotationZ((i / PETALS) * Math.PI * 2 + (1 - e) * 1.2))
        .multiply(turn.makeRotationX(1.35 - 1.2 * e));
      petals.setMatrixAt(index * PETALS + i, step);
    }
    step.copy(face).multiply(turn.makeTranslation(0, 0, 0.05)).multiply(turn.makeScale(0.45 + 0.6 * e, 0.45 + 0.6 * e, 0.45 + 0.6 * e));
    middles.setMatrixAt(index, step);
    middles.instanceMatrix.needsUpdate = true;
    petals.instanceMatrix.needsUpdate = true;
  }
  blooms.forEach(place);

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
  flowers(land, 150, 11.4, (x, z) => Math.abs(z - lane(x)) < 0.95 || (Math.abs(x) < 11 && z > -2.9 && z < 2) || Math.hypot(x + 6.4, z + 6) < 1.9);
  const path = [];
  for (let x = -11; x <= 11; x += 1.15) path.push({ p: [x, 0.02, lane(x)], r: [0, Math.sin(x * 3) * 0.12, 0], c: pick([C.cream, '#ffe0ea', C.lilac, '#fff']) });
  scatter(land, keycap(1.05, 0.2), mat('#fff'), path);
  bake(still);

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
    blooms,
    // Returns true while anything is still opening
    tick(time, dt, eyeX, near, instant) {
      let busy = false;
      blooms.forEach((f, index) => {
        const goal = near && eyeX > GARDEN.x + (f.bed - 2) * BED_GAP - 2.6 + f.lag * 0.6 ? 1 : 0;
        if (f.open === goal) return;
        f.open = instant ? goal : THREE.MathUtils.clamp(f.open + (goal ? dt * 1.3 : -dt * 2), 0, 1);
        place(f, index);
        busy = true;
      });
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
