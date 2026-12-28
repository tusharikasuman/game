// Stop 4: Project Lane. Each house opens by itself when you reach it.
import * as THREE from 'three';
import { C, add, bake, ball, box, drawn, flowers, heartGeo, island, keycap, mat, mushroom, pick, rand, rod, scatter, tree } from './kit.js';

export const HOUSE_GAP = 10.5;
export const LANE = { x: 74, z: -34 };
const W = 2.4, H = 2.6, D = 1.9; // half width, wall height, half depth
const GLOW = { emissive: '#ffcf70', emissiveIntensity: 0.7 };

function picture(parent, w, h, x, y, z, paint, px = 512) {
  const map = drawn(px, Math.round((px * h) / w), paint);
  const m = add(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }), x, y, z);
  m.castShadow = false;
  return m;
}

function books(parent, x0, x1, y, z) {
  let x = x0;
  while (x < x1) {
    const w = rand(0.09, 0.15), h = rand(0.34, 0.5);
    add(parent, box(w, h, 0.28, 0.02), pick([C.rose, C.mint, C.lavender, C.butter, C.sky, C.blush]), x + w / 2, y + h / 2, z);
    x += w + 0.012;
  }
}

function shell(x, wall, inside) {
  const house = new THREE.Group(), room = new THREE.Group(), front = new THREE.Group(), roof = new THREE.Group();
  house.position.set(x, 0, -2);
  add(room, box(W * 2 + 0.4, 0.2, D * 2 + 0.4, 0.08), C.lilac, 0, 0.02, 0);
  add(room, box(W * 2 - 0.1, 0.06, D * 2 - 0.1, 0.02), '#edc09c', 0, 0.13, 0);
  add(room, box(W * 2, H, 0.14, 0.02), inside, 0, H / 2, -D);
  for (const s of [-1, 1]) add(room, box(0.14, H, D * 2, 0.02), wall, s * W, H / 2, 0);
  add(front, box(W * 2 + 0.12, H - 0.02, 0.16, 0.02), wall, 0, H / 2, D);
  house.add(room, front, roof);
  return { house, room, front, roof };
}

function door(front, x, color) {
  add(front, box(0.86, 1.4, 0.1, 0.05), C.white, x, 0.75, D + 0.08);
  add(front, box(0.68, 1.28, 0.12, 0.05), color, x, 0.7, D + 0.11);
  add(front, ball(0.05, 10), C.butter, x + 0.23, 0.7, D + 0.19);
}

function gable(roof, wall, color, rise = 1.7) {
  const shape = new THREE.Shape([[-W, 0], [W, 0], [0, rise]].map(([a, b]) => new THREE.Vector2(a, b)));
  add(roof, new THREE.ExtrudeGeometry(shape, { depth: D * 2 + 0.12, bevelEnabled: false }), wall, 0, H, -D);
  const slope = Math.atan2(rise, W), run = Math.hypot(rise, W) + 0.45;
  for (const s of [-1, 1]) {
    const slab = add(roof, box(run, 0.18, D * 2 + 0.8, 0.07), color, s * Math.cos(slope) * run / 2, H + rise + 0.1 - Math.sin(slope) * run / 2, 0.06);
    slab.rotation.z = -s * slope;
  }
  return H + rise;
}

// The Policy Verification system: a tiny library that checks its facts
function library(x) {
  const h = shell(x, C.cream, C.lilac), { room, front, roof } = h;
  const peak = gable(roof, C.cream, '#b99fec');
  add(roof, heartGeo(0.55, 0.1), C.rose, 0, H + 0.65, D + 0.16);
  const glass = new THREE.Group();
  add(glass, new THREE.TorusGeometry(0.62, 0.12, 14, 36), C.butter);
  add(glass, rod(0.55, 0.55, 0.05, 30).rotateX(Math.PI / 2), mat('#d8efff', { emissive: '#a9cdf5', emissiveIntensity: 0.35 }));
  add(glass, rod(0.1, 0.13, 1), C.rose, 0, -1.1, 0);
  glass.position.set(0.55, peak + 1.05, 0.3); glass.rotation.z = 0.45;
  roof.add(glass);
  door(front, 0, C.rose);
  for (const s of [-1, 1]) {
    for (const px of [0.75, 2.1]) {
      add(front, rod(0.14, 0.16, H - 0.3, 20), C.white, s * px, H / 2, D + 0.32);
      add(front, box(0.42, 0.16, 0.42, 0.05), C.lilac, s * px, H - 0.12, D + 0.32);
      add(front, box(0.42, 0.2, 0.42, 0.05), C.lilac, s * px, 0.12, D + 0.32);
    }
    add(front, box(0.62, 1, 0.08, 0.04), C.white, s * 1.42, 1.35, D + 0.08);
    add(front, box(0.48, 0.86, 0.1, 0.03), mat('#ffe9b0', GLOW), s * 1.42, 1.35, D + 0.09);
  }
  // Inside
  for (const s of [-1, 1]) for (const y of [0.35, 0.98, 1.61]) {
    add(room, box(1.05, 0.07, 0.36, 0.02), C.wood, s * 1.8, y, -1.62);
    books(room, s * 1.8 - 0.5, s * 1.8 + 0.36, y + 0.04, -1.62);
  }
  picture(h.house, 2.2, 1.6, 0, 1.75, -1.8, (c, w, hh) => {
    c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, hh);
    c.textAlign = 'center';
    [['Before', '9.1%', 9.1, C.rose], ['After', '3.0%', 3, '#84cfa9']].forEach(([a, b, v, col], i) => {
      const cx = w * (0.28 + i * 0.44), bar = v * 27;
      c.fillStyle = col; c.beginPath(); c.roundRect(cx - 80, hh - 84 - bar, 160, bar, 16); c.fill();
      c.fillStyle = C.ink; c.font = "900 82px 'Nunito Variable'"; c.fillText(b, cx, hh - 104 - bar);
      c.font = "800 56px 'Nunito Variable'"; c.fillText(a, cx, hh - 24);
    });
  }, 640);
  add(room, box(1.7, 0.11, 0.85, 0.05), C.wood, 0, 0.82, -0.2);
  for (const s of [-1, 1]) add(room, box(0.1, 0.7, 0.7, 0.03), C.bark, s * 0.7, 0.45, -0.2);
  for (let i = 0; i < 7; i++) add(room, box(0.5, 0.03, 0.62, 0.01), C.white, -0.45, 0.9 + i * 0.034, -0.2).rotation.y = Math.sin(i * 5) * 0.12;
  const lens = add(room, new THREE.TorusGeometry(0.2, 0.045, 10, 24), C.butter, 0.3, 0.92, -0.2); lens.rotation.x = Math.PI / 2;
  const grip = add(room, rod(0.04, 0.05, 0.36), C.rose, 0.55, 0.92, 0.02); grip.rotation.set(Math.PI / 2, 0, -0.8);
  return h;
}

// TruthTag: a house shaped like a camera
function camera(x) {
  const h = shell(x, C.mint, '#d8f3e6'), { room, front, roof } = h;
  add(roof, box(W * 2 + 0.4, 0.62, D * 2 + 0.4, 0.2), '#84cfa9', 0, H + 0.3, 0);
  add(roof, box(1.7, 0.75, 1.4, 0.2), C.cream, 0, H + 0.95, 0.4);
  add(roof, box(1.15, 0.4, 0.1, 0.05), mat('#fff6d6', { emissive: '#ffe08f', emissiveIntensity: 0.7 }), 0, H + 0.97, 1.12);
  add(roof, rod(0.32, 0.36, 0.34, 24), C.rose, 1.65, H + 0.75, 0.4);
  add(roof, rod(0.4, 0.4, 0.24, 24), C.butter, -1.65, H + 0.7, 0.4);
  const disc = (r, d, color, z) => add(front, rod(r, r, d, 44).rotateX(Math.PI / 2), color, 0.45, 1.42, z);
  disc(1.08, 0.3, C.cream, D + 0.18); disc(0.9, 0.3, C.lavender, D + 0.32); disc(0.7, 0.3, '#5d4470', D + 0.36);
  disc(0.42, 0.3, '#7d62a0', D + 0.4);
  add(front, ball(0.13, 14).scale(1, 1, 0.3), C.white, 0.2, 1.72, D + 0.56);
  door(front, -1.6, C.rose);
  // Inside: a real photo, a fake one, and the ledger
  const photo = (px, ok) => {
    add(room, box(1.35, 1.25, 0.08, 0.04), C.white, px, 1.62, -1.78);
    picture(h.house, 1.15, 1.05, px, 1.62, -1.72, (c, w, hh) => {
      c.fillStyle = '#cfe6ff'; c.fillRect(0, 0, w, hh);
      c.fillStyle = '#ffdf8e'; c.beginPath(); c.arc(w * 0.74, hh * 0.27, 52, 0, 7); c.fill();
      c.fillStyle = '#a5dfc3'; c.beginPath(); c.ellipse(w * 0.35, hh, w * 0.62, hh * 0.45, 0, 0, 7); c.fill();
      c.fillStyle = '#84cfa9'; c.beginPath(); c.ellipse(w * 0.9, hh, w * 0.5, hh * 0.32, 0, 0, 7); c.fill();
      if (!ok) for (let i = 0; i < 9; i++) c.drawImage(c.canvas, 0, i * 52, w, 26, (i % 2 ? 1 : -1) * (14 + i * 5), i * 52, w, 26);
      c.fillStyle = ok ? '#3f9b70' : '#d1497a'; c.beginPath(); c.arc(w - 92, hh - 88, 66, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 17; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      const ox = w - 92, oy = hh - 88;
      if (ok) { c.moveTo(ox - 28, oy + 2); c.lineTo(ox - 8, oy + 24); c.lineTo(ox + 30, oy - 22); }
      else { c.moveTo(ox - 24, oy - 24); c.lineTo(ox + 24, oy + 24); c.moveTo(ox + 24, oy - 24); c.lineTo(ox - 24, oy + 24); }
      c.stroke();
    });
  };
  photo(-1.05, true); photo(1.05, false);
  add(room, box(3.9, 0.12, 0.8, 0.05), C.wood, 0, 0.55, -0.35);
  for (const s of [-1, 1]) add(room, box(0.12, 0.42, 0.65, 0.03), C.bark, s * 1.7, 0.33, -0.35);
  [C.rose, C.lavender, C.butter, C.sky].forEach((c, i) => {
    add(room, box(0.52, 0.52, 0.52, 0.09), c, -1.44 + i * 0.96, 0.87, -0.35);
    if (i < 3) for (const k of [0, 1]) {
      const link = add(room, new THREE.TorusGeometry(0.13, 0.035, 8, 20), C.cream, -1.05 + i * 0.96 + k * 0.17, 0.87, -0.35);
      link.rotation.x = k ? Math.PI / 2 : 0;
    }
  });
  return h;
}

// PeerSwap+: a study cafe, with Java on the roof
function cafe(x) {
  const h = shell(x, '#ffe3ea', '#fff0d0'), { room, front, roof } = h;
  const peak = gable(roof, '#ffe3ea', '#ffc56b', 1.35);
  const cup = new THREE.Group();
  add(cup, rod(0.95, 0.95, 0.1, 30), C.cream, 0, 0.05, 0);
  add(cup, rod(0.72, 0.5, 0.95, 30), C.white, 0, 0.56, 0);
  add(cup, rod(0.64, 0.64, 0.03, 30), '#8a5a44', 0, 1.04, 0);
  add(cup, new THREE.TorusGeometry(0.28, 0.08, 12, 26), C.white, 0.75, 0.6, 0);
  add(cup, heartGeo(0.5, 0.05), C.rose, 0, 0.58, 0.64);
  cup.position.set(0, peak + 0.05, 0.3);
  roof.add(cup);
  door(front, -1.35, '#84cfa9');
  add(front, box(2.1, 1.1, 0.08, 0.06), C.white, 0.75, 1.25, D + 0.08);
  add(front, box(1.92, 0.92, 0.1, 0.04), mat('#ffe9b0', GLOW), 0.75, 1.25, D + 0.09);
  add(front, box(0.07, 0.92, 0.06, 0.02), C.white, 0.75, 1.25, D + 0.15);
  for (let i = 0; i < 9; i++) {
    const strip = add(front, box(0.51, 0.09, 0.85, 0.04), i % 2 ? C.white : C.rose, -2.04 + i * 0.51, 2.12, D + 0.42);
    strip.rotation.x = 0.42;
  }
  for (let i = 0; i < 8; i++) add(front, ball(rand(0.12, 0.17), 10), pick([C.rose, C.leaf, C.leaf, C.butter]), 0 + i * 0.21, 0.62, D + 0.22);
  // Inside: study desk, dashboard and a clock
  picture(h.house, 1.95, 1.2, -0.5, 1.68, -1.8, (c, w, hh) => {
    c.fillStyle = '#43294c'; c.fillRect(0, 0, w, hh);
    c.fillStyle = '#ffd3e2'; c.font = "800 46px 'Nunito Variable'"; c.fillText('Study sessions', 40, 74);
    [0.45, 0.7, 0.55, 0.9, 0.75, 1].forEach((v, i) => {
      c.fillStyle = [C.rose, C.butter, C.mint, C.sky, C.lavender, C.blush][i];
      c.beginPath(); c.roundRect(44 + i * 94, hh - 36 - v * 230, 66, v * 230, 14); c.fill();
    });
  }, 640);
  add(room, rod(0.42, 0.42, 0.08, 32).rotateX(Math.PI / 2), C.white, 1.5, 1.85, -1.78);
  add(room, new THREE.TorusGeometry(0.42, 0.06, 10, 32), C.rose, 1.5, 1.85, -1.75);
  add(room, box(0.05, 0.3, 0.03, 0.01), C.ink, 1.5, 1.96, -1.71);
  add(room, box(0.22, 0.05, 0.03, 0.01), C.ink, 1.59, 1.83, -1.71);
  add(room, rod(0.95, 0.95, 0.1, 36), C.wood, 0, 0.8, -0.2);
  add(room, rod(0.1, 0.35, 0.65), C.bark, 0, 0.45, -0.2);
  for (const s of [-1, 1]) {
    add(room, rod(0.34, 0.34, 0.16, 24), s > 0 ? C.rose : C.lavender, s * 1.42, 0.56, -0.1);
    add(room, rod(0.06, 0.2, 0.4), C.bark, s * 1.42, 0.32, -0.1);
    add(room, rod(0.1, 0.08, 0.2), s > 0 ? C.sky : C.rose, s * 0.62, 0.94, 0.05);
    const page = add(room, box(0.3, 0.03, 0.42, 0.01), C.white, s * 0.155, 0.88, -0.2); page.rotation.z = s * 0.12;
  }
  return h;
}

export function buildLane(scene) {
  const ground = island(scene, 10, LANE.x, LANE.z, 9);
  ground.scale.x = 1.9;
  const land = new THREE.Group();
  land.position.copy(ground.position);
  scene.add(land);

  const houses = [library(-HOUSE_GAP), camera(0), cafe(HOUSE_GAP)].map((h) => {
    [h.room, h.front, h.roof].forEach(bake);
    land.add(h.house);
    return { ...h, x: LANE.x + h.house.position.x, z: LANE.z - 2, open: 0 };
  });

  const steam = [0, 1, 2].map(() => add(houses[2].roof, ball(0.2, 12), mat('#fff', { transparent: true, opacity: 0.75 })));

  // Street, lamps and greenery
  const path = [];
  for (let x = -17; x <= 17.2; x += 1.15) path.push({ p: [x, 0.02, 4], r: [0, Math.sin(x * 3) * 0.12, 0], c: pick([C.cream, '#ffe0ea', C.lilac, '#fff']) });
  for (const [hx, dx] of [[-HOUSE_GAP, 0], [0, -1.6], [HOUSE_GAP, -1.35]]) for (const z of [1.1, 2.4]) path.push({ p: [hx + dx, 0.02, z], c: pick([C.cream, '#ffe0ea', C.lilac]) });
  scatter(land, keycap(1.05, 0.2), mat('#fff'), path);
  const lamps = new THREE.Group();
  for (const x of [-5.25, 5.25]) {
    add(lamps, rod(0.16, 0.22, 0.25), C.lavender, x, 0.12, 2.4);
    add(lamps, rod(0.06, 0.08, 2.7), C.lavender, x, 1.4, 2.4);
    add(lamps, ball(0.3), mat('#fff0c4', { emissive: '#ffd070', emissiveIntensity: 0.9 }), x, 2.95, 2.4);
    add(lamps, new THREE.ConeGeometry(0.36, 0.28, 20), C.lavender, x, 3.28, 2.4);
  }
  land.add(bake(lamps));
  for (const [x, z, s, tone] of [[-5.2, -4, 1.45], [5.4, -4.4, 1.55, ['#d9cbf7', '#c6b2f0', '#e6dcfb']], [-14.4, -5.4, 1.3, ['#b6e6c5', '#a5dfc3', '#c8eed4']], [14.6, -5.2, 1.3], [-15.8, -1.8, 1], [15.9, -1.6, 1.05, ['#ffd9b8', '#ffc9a0', '#ffe6cd']]]) tree(land, x, z, s, tone);
  mushroom(land, -6.6, 1.9, 0.9, C.rose);
  mushroom(land, 6.5, 1.6, 0.8, C.lavender);
  flowers(land, 190, 18, (x, z) => (x / 18) ** 2 + (z / 9.4) ** 2 > 1 || Math.abs(z - 4) < 0.95 || houses.some((h) => Math.abs(x - h.house.position.x) < 3.1 && z > -4.6 && z < 3));

  return {
    houses,
    set(i, t) {
      const h = houses[i];
      h.open = t;
      h.roof.position.y = t * 1.15; // floats just above, so the house keeps its character
      h.roof.rotation.z = Math.sin(t * Math.PI) * 0.1;
      h.front.position.y = -t * (H + 0.05); // the front wall slides down into the ground
      h.front.visible = t < 0.98;
    },
    tick(time) {
      steam.forEach((s, i) => {
        const t = (time * 0.25 + i / 3) % 1;
        s.position.set(Math.sin(t * 6 + i) * 0.18, H + 2.6 + t * 1.5, 0.3);
        s.scale.setScalar(Math.sin(t * Math.PI) * (0.6 + t * 0.7));
      });
    },
  };
}
