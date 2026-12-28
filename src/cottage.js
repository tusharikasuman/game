// Stop 2: the cottage. Its front swings open like a dollhouse.
import * as THREE from 'three';
import { C, add, bake, ball, box, drawn, flowers, heartGeo, island, keycap, mat, mushroom, pick, rand, rod, scatter, tree } from './kit.js';

const W = 3, H = 3.2, RISE = 2.5, D = 2.4; // half width, wall height, roof rise, half depth

const CODE = [
  'const me = {',
  '  name: "Tusharika",',
  '  studies: "CSE @ SRM",',
  '  builds: "AI agents",',
  '  checksFacts: true,',
  '};',
  'me.sayHi();',
];

function gable(s) {
  // s = 0 gives the whole wall, -1 or 1 gives one half of it
  const pts = s === 0 ? [[-W, 0], [W, 0], [W, H], [0, H + RISE], [-W, H]] : [[0, 0], [s * W, 0], [s * W, H], [0, H + RISE]];
  return new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
}

function frontHalf(s) {
  const hinge = new THREE.Group();
  hinge.position.set(s * W, 0, D);
  const g = new THREE.Group();
  g.position.x = -s * W;
  hinge.add(g);

  const wx = s * 1.95, wy = 1.85, r = 0.55;
  const wall = gable(s);
  wall.holes.push(new THREE.Path().absarc(wx, wy, r, 0, Math.PI * 2));
  add(g, new THREE.ExtrudeGeometry(wall, { depth: 0.16, bevelEnabled: false, curveSegments: 28 }), C.cream);

  // Round window with a flower box
  add(g, new THREE.CircleGeometry(r, 28), mat('#ffe9b0', { emissive: '#ffcf70', emissiveIntensity: 0.7, side: THREE.DoubleSide }), wx, wy, 0.06);
  add(g, new THREE.TorusGeometry(r + 0.03, 0.09, 10, 36), C.white, wx, wy, 0.16);
  add(g, box(0.07, r * 2, 0.07, 0.03), C.white, wx, wy, 0.12);
  add(g, box(r * 2, 0.07, 0.07, 0.03), C.white, wx, wy, 0.12);
  add(g, box(1.4, 0.3, 0.36, 0.1), C.lavender, wx, 1.05, 0.34);
  for (let i = 0; i < 9; i++) add(g, ball(rand(0.11, 0.17), 10), pick([C.rose, C.blush, C.white, C.leaf, C.leaf]), wx + (i - 4) * 0.15, 1.27 + rand(-0.03, 0.06), 0.34 + rand(-0.08, 0.1));

  // Half of the arched double door
  const door = new THREE.Shape();
  door.moveTo(0, 0); door.lineTo(s * 0.8, 0); door.lineTo(s * 0.8, 1.55);
  door.absarc(0, 1.55, 0.8, s > 0 ? 0 : Math.PI, Math.PI / 2, s < 0);
  door.lineTo(0, 0);
  add(g, new THREE.ExtrudeGeometry(door, { depth: 0.1, bevelEnabled: false, curveSegments: 16 }), '#84cfa9', 0, 0.06, 0.16);
  const trim = add(g, new THREE.TorusGeometry(0.86, 0.09, 8, 20, Math.PI / 2), C.white, 0, 1.61, 0.2);
  if (s < 0) trim.rotation.z = Math.PI / 2;
  add(g, box(0.18, 1.6, 0.18, 0.06), C.white, s * 0.86, 0.82, 0.2);
  add(g, ball(0.075, 12), C.butter, s * 0.17, 1.05, 0.31);
  add(g, box(0.05, 1.2, 0.03, 0.01), '#6dbb94', s * 0.42, 0.95, 0.27);
  bake(g);
  return hinge;
}

function buildDog() {
  // A sitting puppy: floppy ears, tongue out, tail kept separate so it can wag
  const dog = new THREE.Group(), fur = '#f3c48d', pale = '#fff1e0', brown = '#b9794f';
  add(dog, ball(0.34, 24), fur, 0, 0.42, -0.06).scale.set(1, 1.25, 0.95);
  add(dog, ball(0.24, 20), pale, 0, 0.47, 0.13).scale.set(0.95, 1.2, 0.8);
  for (const s of [-1, 1]) {
    add(dog, ball(0.2, 18), fur, s * 0.27, 0.19, 0).scale.set(0.85, 0.95, 1.2);
    add(dog, ball(0.1, 14), pale, s * 0.31, 0.08, 0.24).scale.set(1, 0.7, 1.35);
    add(dog, rod(0.085, 0.08, 0.36), fur, s * 0.125, 0.24, 0.25);
    add(dog, ball(0.1, 14), pale, s * 0.125, 0.08, 0.3).scale.set(1, 0.75, 1.25);
  }
  const collar = add(dog, new THREE.TorusGeometry(0.23, 0.045, 10, 28), C.rose, 0, 0.74, 0.03);
  collar.rotation.x = Math.PI / 2 + 0.15;
  add(dog, ball(0.06, 14), C.butter, 0, 0.67, 0.28).scale.z = 0.5;

  const head = new THREE.Group();
  head.position.set(0, 1, 0.08); head.rotation.z = 0.1;
  add(head, ball(0.33, 26), fur).scale.set(1.08, 0.95, 0.95);
  add(head, ball(0.17, 18), pale, 0, -0.09, 0.26).scale.set(1.15, 0.78, 0.85);
  add(head, ball(0.055, 12), C.ink, 0, -0.02, 0.395).scale.set(1.25, 0.85, 0.8);
  add(head, ball(0.055, 12), C.rose, 0, -0.215, 0.34).scale.set(0.95, 1.35, 0.5);
  for (const s of [-1, 1]) {
    add(head, ball(0.046, 12), C.ink, s * 0.135, 0.06, 0.29);
    add(head, ball(0.015, 8), C.white, s * 0.135 + 0.015, 0.08, 0.33);
    add(head, ball(0.05, 10), C.blush, s * 0.225, -0.045, 0.235).scale.set(1, 0.65, 0.5);
    const ear = add(head, ball(0.16, 18), brown, s * 0.345, 0.02, 0);
    ear.scale.set(0.5, 1.45, 0.95); ear.rotation.z = s * 0.24;
  }
  dog.add(head);
  bake(dog);

  const tail = new THREE.Group();
  tail.position.set(0.24, 0.2, -0.2);
  const curl = new THREE.CatmullRomCurve3([[0, 0, 0], [0.2, 0.06, 0], [0.33, 0.22, 0], [0.34, 0.4, 0]].map((q) => new THREE.Vector3(...q)));
  add(tail, new THREE.TubeGeometry(curl, 16, 0.065, 10), fur);
  add(tail, ball(0.085, 14), pale, 0.34, 0.42, 0);
  dog.add(bake(tail));
  dog.wag = tail;
  return dog;
}

function furnish(home) {
  const room = new THREE.Group();
  // Desk and laptop
  add(room, box(2.7, 0.13, 1.05, 0.06), C.wood, 0.75, 1.15, -1.6);
  for (const x of [-0.45, 1.95]) for (const z of [-2, -1.2]) add(room, rod(0.06, 0.05, 1.05), C.bark, x, 0.62, z);
  add(room, box(1.5, 0.07, 0.85, 0.03), C.lilac, 0.75, 1.25, -1.5);
  add(room, box(1.25, 0.02, 0.42, 0.01), C.white, 0.75, 1.29, -1.55);
  const lid = add(room, box(1.6, 1.04, 0.07, 0.04), C.lilac, 0.75, 1.8, -2); lid.rotation.x = -0.13;
  // Mug
  add(room, rod(0.14, 0.12, 0.28), C.rose, -0.28, 1.36, -1.35);
  add(room, new THREE.TorusGeometry(0.08, 0.025, 8, 16), C.rose, -0.45, 1.36, -1.35);
  add(room, rod(0.12, 0.12, 0.01), '#8a5a44', -0.28, 1.5, -1.35);
  // Lamp
  add(room, rod(0.17, 0.2, 0.06), C.butter, 1.83, 1.25, -1.75);
  add(room, rod(0.03, 0.03, 0.75), C.butter, 1.83, 1.6, -1.75);
  add(room, rod(0.14, 0.3, 0.34, 24), mat('#ffe3a0', { emissive: '#ffc95e', emissiveIntensity: 0.9 }), 1.83, 2.05, -1.75);
  // Stool
  add(room, rod(0.4, 0.4, 0.2, 26), C.rose, 0.75, 0.75, -0.55);
  add(room, rod(0.07, 0.24, 0.6), C.bark, 0.75, 0.4, -0.55);
  // Shelf of books on the left
  for (const y of [0.18, 0.98, 1.78, 2.58]) add(room, box(1.25, 0.09, 0.55, 0.03), C.wood, -2.1, y, -2);
  for (const x of [-2.75, -1.45]) add(room, box(0.09, 2.5, 0.55, 0.03), C.wood, x, 1.4, -2);
  for (const y of [0.22, 1.02, 1.82]) {
    let x = -2.62;
    while (x < -1.65) {
      const w = rand(0.1, 0.17), h = rand(0.42, 0.62);
      add(room, box(w, h, 0.36, 0.02), pick([C.rose, C.mint, C.lavender, C.butter, C.sky, C.blush]), x + w / 2, y + h / 2, -1.95);
      x += w + 0.015;
    }
  }
  add(room, rod(0.17, 0.13, 0.28), C.blush, -2.1, 2.76, -1.95);
  for (let i = 0; i < 8; i++) add(room, ball(0.15, 10), C.leaf, -2.1 + Math.cos(i) * 0.17, 3 + (i % 3) * 0.1, -1.95 + Math.sin(i) * 0.13);
  // Rug, pictures, floor plant
  add(room, rod(1.3, 1.3, 0.05, 40), C.blush, -0.35, 0.14, 0.75);
  add(room, rod(1.02, 1.02, 0.06, 40), C.cream, -0.35, 0.145, 0.75);
  add(room, box(0.75, 0.75, 0.07, 0.04), C.white, -0.6, 2.85, -2.28);
  add(room, heartGeo(0.42, 0.05), C.rose, -0.6, 2.85, -2.22);
  add(room, rod(0.27, 0.2, 0.45), C.lavender, 2.45, 0.35, -0.3);
  for (let i = 0; i < 9; i++) {
    const leaf = add(room, ball(0.2, 10), C.leaf, 2.45 + Math.cos(i * 2.4) * 0.22, 0.75 + i * 0.075, -0.3 + Math.sin(i * 2.4) * 0.22);
    leaf.scale.set(0.8, 1.3, 0.8);
  }
  home.add(bake(room));

  // Laptop screen that types itself
  let typed = 0;
  const total = CODE.join('\n').length;
  const screen = drawn(768, 480, (c, w, h) => {
    c.fillStyle = '#43294c'; c.fillRect(0, 0, w, h);
    c.font = "500 45px 'DM Mono'"; c.textBaseline = 'top';
    let left = typed;
    CODE.forEach((line, i) => {
      if (left < 0) return;
      const part = line.slice(0, left), y = 36 + i * 60;
      const [head, ...rest] = part.split(':');
      c.fillStyle = '#ffd3e2'; c.fillText(head, 34, y);
      if (rest.length) { c.fillStyle = '#ffe3a0'; c.fillText(':' + rest.join(':'), 34 + c.measureText(head).width, y); }
      if (left <= line.length) { c.fillStyle = '#a5dfc3'; c.fillRect(38 + c.measureText(part).width, y, 22, 46); }
      left -= line.length + 1;
    });
  });
  const glass = add(home, new THREE.PlaneGeometry(1.48, 0.92), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }), 0.75, 1.805, -1.958);
  glass.rotation.x = -0.13; glass.castShadow = false;

  // Fairy lights across the back wall
  const bulbs = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    bulbs.push({ p: [-2.8 + t * 5.6, 3.55 - Math.abs(Math.sin(t * Math.PI * 3)) * 0.35, -2.2], c: pick(['#ffd98a', '#ffb3cc', '#d9c8ff']) });
  }
  scatter(home, ball(0.07, 10), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), bulbs, false);

  const type = (n) => {
    const next = Math.min(total, Math.floor(n));
    if (next !== typed) { typed = next; screen.repaint(); }
  };
  type(1);
  return type;
}

export function buildCottage(scene) {
  const land = island(scene, 12.5, 0, -35, 10);
  const pops = [];
  const home = new THREE.Group();
  home.position.z = -1.5;
  land.add(home);
  pops.push(home);

  // Shell
  const shell = new THREE.Group();
  add(shell, box(W * 2 + 0.5, 0.24, D * 2 + 0.5, 0.1), C.lilac, 0, 0, 0);
  add(shell, box(W * 2, 0.06, D * 2, 0.02), '#edc09c', 0, 0.12, 0);
  add(shell, new THREE.ExtrudeGeometry(gable(0), { depth: 0.14, bevelEnabled: false }), C.lilac, 0, 0, -D);
  for (const s of [-1, 1]) add(shell, box(0.16, H, D * 2, 0.02), C.cream, s * (W - 0.02), H / 2, 0);
  const slope = Math.atan2(RISE, W), run = Math.hypot(RISE, W) + 0.5, depth = D * 2 + 0.75;
  for (const s of [-1, 1]) {
    const slab = add(shell, box(run, 0.14, depth, 0.05), C.rose, s * Math.cos(slope) * run / 2, H + RISE + 0.1 - Math.sin(slope) * run / 2, 0.05);
    slab.rotation.z = -s * slope;
  }
  // The chimney's base is cut to the roof's slope so it never shows indoors
  const stack = box(0.75, 1.5, 0.75, 0.08), sp = stack.attributes.position;
  for (let i = 0; i < sp.count; i++) if (sp.getY(i) < 0) sp.setY(i, sp.getY(i) - sp.getX(i) * (RISE / W));
  add(shell, stack, C.cream, 1.75, H + 1.9, -1.1);
  add(shell, box(0.95, 0.25, 0.95, 0.08), C.lavender, 1.75, H + 2.65, -1.1);
  home.add(bake(shell));

  // Scalloped roof tiles
  const tiles = [], tones = ['#f58bad', '#ff9dbb', '#ffaec8', '#ee7ba0'];
  for (const s of [-1, 1]) for (let row = 0; row < 8; row++) for (let i = 0; i < 11; i++) {
    const d = 0.32 + row * 0.53;
    const z = -depth / 2 + 0.3 + i * 0.5 + (row % 2 ? 0.25 : 0);
    if (z > depth / 2 + 0.05) continue;
    tiles.push({ p: [s * Math.cos(slope) * d + s * 0.1, H + RISE + 0.24 - Math.sin(slope) * d, z], r: [0, 0, -s * (slope - 0.13)], c: pick(tones) });
  }
  scatter(home, new THREE.CylinderGeometry(0.33, 0.33, 0.09, 20), mat('#fff'), tiles);
  const ridge = [];
  for (let i = 0; i < 12; i++) ridge.push({ p: [0, H + RISE + 0.25, -depth / 2 + 0.25 + i * 0.47], c: pick([C.cream, '#ffe3ec']) });
  scatter(home, ball(0.25, 14), mat('#fff'), ridge);

  const left = frontHalf(-1), right = frontHalf(1);
  home.add(left, right);
  const type = furnish(home);

  const glow = new THREE.PointLight('#ffcf8f', 14, 9, 1.6);
  glow.position.set(0.2, 2.9, 0.3);
  home.add(glow);

  const dog = buildDog();
  dog.position.set(-0.35, 0.17, 0.8);
  dog.scale.setScalar(1.15);
  home.add(dog);

  // Hearts from the chimney
  const smokeMat = mat('#ffd3e2', { emissive: '#ffb3cc', emissiveIntensity: 0.25 });
  const smoke = [0, 1, 2, 3].map(() => add(home, heartGeo(0.5, 0.2), smokeMat, 1.75, H + 3, -1.1));

  // Garden around the house
  for (const [x, z, s, tone] of [[-7, -4, 1.7], [7.4, -3.6, 1.55], [-8.6, 1.4, 1.1, ['#b6e6c5', '#a5dfc3', '#c8eed4']], [9, 1.6, 1, ['#d9cbf7', '#c6b2f0', '#e6dcfb']], [4.4, -8.2, 1.3], [-3.6, -8.6, 1.4]])
    pops.push(tree(land, x, z, s, tone));
  for (const [x, z, s, c] of [[-5.3, 4.6, 1.2, C.rose], [-4.6, 5.3, 0.75, C.lavender], [6.2, 4.4, 1, C.lavender], [5.4, 5.6, 0.7, C.rose]]) pops.push(mushroom(land, x, z, s, c));
  const beds = new THREE.Group();
  const side = (x) => 8.8 - (x - 1) * 0.396; // path that turns off to the garden bridge
  flowers(beds, 240, 12, (x, z) => (x > 0.5 && Math.abs(z - side(x)) < 0.95) || (Math.abs(x) < 1.5 && z > 0) || (Math.abs(x) < 5.4 && z > -4.6 && z < 4));
  land.add(beds);
  pops.push(beds);

  const path = [];
  for (let z = 11.4; z > 1.6; z -= 1.15) path.push({ p: [Math.sin(z * 0.8) * 0.25, 0.02, z], r: [0, Math.sin(z * 3) * 0.12, 0], c: pick([C.cream, '#ffe0ea', C.lilac, '#fff']) });
  for (let x = 1.4; x < 11; x += 1.12) path.push({ p: [x, 0.02, side(x)], r: [0, 0.38, 0], c: pick([C.cream, '#ffe0ea', C.lilac, '#fff']) });
  scatter(land, keycap(1.05, 0.2), mat('#fff'), path);

  // Letterbox by the path
  const post = new THREE.Group();
  add(post, rod(0.07, 0.08, 1.1), C.wood, 0, 0.55, 0);
  add(post, box(0.5, 0.42, 0.7, 0.18), C.sky, 0, 1.2, 0);
  add(post, box(0.05, 0.3, 0.1, 0.02), C.rose, 0.28, 1.4, 0);
  post.position.set(2, 0, 7);
  land.add(bake(post));
  pops.push(post);

  return {
    pops, dog, home,
    open(t) { left.rotation.y = -t * 2.65; right.rotation.y = t * 2.65; },
    type,
    tick(time) {
      dog.scale.y = 1.15 * (1 + Math.sin(time * 1.7) * 0.025);
      dog.wag.rotation.z = Math.sin(time * 7) * 0.22;
      smoke.forEach((h, i) => {
        const t = (time * 0.16 + i / 4) % 1;
        h.position.set(1.75 + Math.sin(t * 5 + i) * 0.3, H + 2.9 + t * 3.4, -1.1);
        h.rotation.y = Math.sin(time + i) * 0.5;
        h.scale.setScalar(Math.sin(t * Math.PI) * (0.5 + t));
      });
    },
  };
}
