// Stops 5 and 6: the lighthouse and the post office, plus the night sky they sit under.
import * as THREE from 'three';
import { C, add, bake, ball, box, drawn, flowers, heartGeo, island, keycap, label, mat, mushroom, pick, rand, rod, scatter, tree } from './kit.js';

export const LIGHT = { x: 112, z: -34 };
export const POST = { x: 140, z: -34 };
export const MILESTONES = 5;

const keys = (land, x0, x1, extra = []) => {
  const path = [...extra];
  for (let x = x0; x <= x1; x += 1.15) path.push({ p: [x, 0.02, 4], r: [0, Math.sin(x * 3) * 0.12, 0] });
  path.forEach((p) => { p.c = pick([C.cream, '#ffe0ea', C.lilac, '#fff']); });
  scatter(land, keycap(1.05, 0.2), mat('#fff'), path);
};

export function buildLighthouse(scene) {
  const land = island(scene, 11, LIGHT.x, LIGHT.z, 9);
  const tower = new THREE.Group();
  const bands = 6, height = 6.6, radius = (y) => 1.6 - (y / height) * 0.62;
  add(tower, rod(1.95, 2.15, 0.4, 36), C.lilac, 0, 0.2, 0);
  for (let i = 0; i < bands; i++) {
    const h = height / bands, y = i * h;
    add(tower, new THREE.CylinderGeometry(radius(y + h), radius(y), h, 40), i % 2 ? C.rose : C.white, 0, 0.3 + y + h / 2, 0);
  }
  add(tower, rod(1.4, 1.15, 0.24, 36), C.lilac, 0, 7, 0);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    add(tower, rod(0.03, 0.03, 0.45, 6), C.white, Math.cos(a) * 1.28, 7.3, Math.sin(a) * 1.28);
  }
  add(tower, new THREE.TorusGeometry(1.28, 0.04, 8, 40).rotateX(Math.PI / 2), C.white, 0, 7.52, 0);
  add(tower, new THREE.ConeGeometry(1.12, 1.05, 32), C.rose, 0, 8.72, 0);
  add(tower, ball(0.17), C.butter, 0, 9.3, 0);
  add(tower, box(0.8, 1.3, 0.2, 0.08), '#84cfa9', 0, 0.95, 1.52);
  add(tower, ball(0.05, 8), C.butter, 0.24, 0.95, 1.65);

  // Keeper's hut, rocks and a little fence of rope posts
  add(tower, box(2.5, 1.6, 2, 0.1), C.cream, -2.7, 0.8, -0.4);
  add(tower, new THREE.CylinderGeometry(0.02, 1.95, 1.2, 4, 1).rotateY(Math.PI / 4), C.lavender, -2.7, 2.18, -0.4);
  add(tower, box(0.55, 0.6, 0.08, 0.04), mat('#ffe9b0', { emissive: '#ffcf70', emissiveIntensity: 0.75 }), -2.95, 0.95, 0.62);
  for (const [x, z, s] of [[3.2, 1, 0.55], [3.9, 0.3, 0.8], [3.5, -0.7, 0.5], [-5.2, 1.2, 0.5]]) add(tower, ball(s, 14).scale(1.2, 0.7, 1), '#cdbfe0', x, s * 0.3, z);
  bake(tower);
  land.add(tower);

  // Windows light up one by one, a floor for each milestone
  const dark = new THREE.Color('#7d6a94'), warm = new THREE.Color('#ffd98a');
  const panes = Array.from({ length: MILESTONES }, (_, i) => {
    const y = 2.15 + i * 1.03, r = radius(y - 0.3);
    add(land, new THREE.TorusGeometry(0.27, 0.06, 10, 28), C.cream, 0, y, r + 0.03);
    const pane = add(land, new THREE.CircleGeometry(0.27, 24), new THREE.MeshBasicMaterial({ color: dark, toneMapped: false }), 0, y, r + 0.03);
    pane.castShadow = false;
    return { pane, lit: 0 };
  });

  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe9ad', toneMapped: false });
  add(land, rod(0.72, 0.72, 1, 28), lampMat, 0, 7.65, 0).castShadow = false;

  // Two beams that fade with distance
  const beams = new THREE.Group();
  beams.position.set(0, 7.7, 0);
  const cone = new THREE.CylinderGeometry(0.35, 2, 17, 28, 8, true).rotateZ(Math.PI / 2).translate(8.8, 0, 0);
  const tint = [], p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = THREE.MathUtils.clamp(1 - p.getX(i) / 17, 0, 1) ** 1.6; tint.push(k, k * 0.86, k * 0.55); }
  cone.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  for (const s of [0, Math.PI]) {
    const b = new THREE.Mesh(cone, beamMat);
    b.rotation.y = s;
    beams.add(b);
  }
  land.add(beams);

  // A sailing boat on the clouds
  const boat = new THREE.Group();
  add(boat, new THREE.SphereGeometry(1.2, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.3, 0.65, 0.6), C.rose);
  add(boat, rod(1.2, 1.2, 0.1, 28).scale(1.3, 1, 0.6), C.cream, 0, 0.02, 0);
  add(boat, rod(0.05, 0.06, 2.8), C.wood, 0, 1.4, 0);
  const sail = new THREE.Shape([[0.1, 0.4], [1.3, 0.4], [0.1, 2.7]].map(([a, b]) => new THREE.Vector2(a, b)));
  add(boat, new THREE.ExtrudeGeometry(sail, { depth: 0.05, bevelEnabled: false }), C.white);
  const jib = new THREE.Shape([[-0.1, 0.5], [-0.95, 0.5], [-0.1, 2.2]].map(([a, b]) => new THREE.Vector2(a, b)));
  add(boat, new THREE.ExtrudeGeometry(jib, { depth: 0.05, bevelEnabled: false }), C.lavender);
  land.add(bake(boat));

  for (const [x, z, s, tone] of [[-7.4, -3.4, 1.4, ['#d9cbf7', '#c6b2f0', '#e6dcfb']], [6.8, -4.2, 1.35], [-4.2, -7, 1.2], [8.6, 0, 0.9, ['#b6e6c5', '#a5dfc3', '#c8eed4']]]) tree(land, x, z, s, tone);
  mushroom(land, -5.8, 2, 0.9, C.rose);
  flowers(land, 130, 10.6, (x, z) => Math.abs(z - 4) < 0.95 || (Math.abs(x) < 4.6 && z > -2.4 && z < 2.4));
  keys(land, -10, 10.3, [{ p: [0, 0.02, 2.75] }]);

  return {
    tick(time, dt, reached, night, calm) {
      panes.forEach((w, i) => {
        w.lit = calm ? +(i < reached) : THREE.MathUtils.damp(w.lit, +(i < reached), 6, dt);
        w.pane.material.color.lerpColors(dark, warm, w.lit);
      });
      beams.rotation.y = 0.5 - time * 0.32;
      beamMat.opacity = 0.1 + night * 0.16;
      boat.position.set(9.6 + Math.sin(time * 0.2), -2.6 + Math.sin(time * 0.9) * 0.2, 9);
      boat.rotation.z = Math.sin(time * 0.8) * 0.06;
    },
  };
}

function envelope() {
  const g = new THREE.Group();
  add(g, box(0.72, 0.48, 0.05, 0.02), C.white);
  const flap = new THREE.Shape([[-0.34, 0.22], [0.34, 0.22], [0, -0.06]].map(([a, b]) => new THREE.Vector2(a, b)));
  add(g, new THREE.ExtrudeGeometry(flap, { depth: 0.02, bevelEnabled: false }), '#ffd3e2', 0, 0, 0.025);
  add(g, heartGeo(0.16, 0.03), C.rose, 0, -0.02, 0.06);
  return bake(g);
}

export function buildPost(scene) {
  const land = island(scene, 11, POST.x, POST.z, 9);
  const glow = mat('#ffe9b0', { emissive: '#ffcf70', emissiveIntensity: 0.75 });
  const W = 2.3, H = 2.7, D = 1.8, RISE = 1.7, cx = -1.05;

  const house = new THREE.Group();
  house.position.set(cx, 0, -2);
  add(house, box(W * 2 + 0.4, 0.24, D * 2 + 0.4, 0.08), C.lilac);
  add(house, box(W * 2, H, D * 2, 0.06), C.cream, 0, H / 2, 0);
  const tri = new THREE.Shape([[-W, 0], [W, 0], [0, RISE]].map(([a, b]) => new THREE.Vector2(a, b)));
  add(house, new THREE.ExtrudeGeometry(tri, { depth: D * 2, bevelEnabled: false }), C.cream, 0, H - 0.02, -D);
  const slope = Math.atan2(RISE, W), run = Math.hypot(RISE, W) + 0.45;
  for (const s of [-1, 1]) {
    const slab = add(house, box(run, 0.18, D * 2 + 0.8, 0.07), '#8fb5ee', s * Math.cos(slope) * run / 2, H + RISE + 0.1 - Math.sin(slope) * run / 2, 0.05);
    slab.rotation.z = -s * slope;
  }
  add(house, new THREE.TorusGeometry(0.4, 0.07, 10, 30), C.white, 0, H + 0.62, D + 0.03);
  add(house, new THREE.CircleGeometry(0.4, 26), glow, 0, H + 0.62, D + 0.03);
  add(house, box(0.95, 1.55, 0.12, 0.05), C.white, 0, 0.85, D + 0.04);
  add(house, box(0.76, 1.42, 0.14, 0.05), C.rose, 0, 0.8, D + 0.07);
  add(house, ball(0.05, 8), C.butter, 0.26, 0.8, D + 0.16);
  for (const s of [-1, 1]) {
    add(house, box(0.92, 0.95, 0.1, 0.04), C.white, s * 1.45, 1.2, D + 0.03);
    add(house, box(0.76, 0.79, 0.12, 0.03), glow, s * 1.45, 1.2, D + 0.04);
    add(house, box(0.06, 0.79, 0.05, 0.02), C.white, s * 1.45, 1.2, D + 0.11);
    add(house, box(1.05, 0.24, 0.32, 0.08), C.lavender, s * 1.45, 0.58, D + 0.2);
    for (let i = 0; i < 6; i++) add(house, ball(rand(0.09, 0.14), 10), pick([C.rose, C.blush, C.leaf, C.leaf, C.butter]), s * 1.45 + (i - 2.5) * 0.17, 0.76, D + 0.2);
  }
  add(house, box(3.1, 0.52, 0.14, 0.08), C.rose, 0, 2.2, D + 0.1);
  bake(house);
  const words = label('post office', 0.5, '#fffaf2', "600 140px 'DynaPuff Variable'", 1000, 180);
  words.position.set(0, 2.2, D + 0.19);
  Object.assign(words.material, { emissive: new THREE.Color('#fff'), emissiveMap: words.material.map, emissiveIntensity: 0.45 });
  house.add(words);
  land.add(house);

  // A mailbox big enough for everyone's letters
  const box3 = new THREE.Group(), body = new THREE.Group();
  box3.position.set(2.75, 0, 0.7);
  box3.rotation.y = -0.22;
  add(body, rod(0.13, 0.17, 1.25), C.wood, 0, 0.6, 0);
  const arch = new THREE.Shape();
  arch.moveTo(-0.62, 0); arch.lineTo(0.62, 0); arch.lineTo(0.62, 0.6); arch.absarc(0, 0.6, 0.62, 0, Math.PI); arch.lineTo(-0.62, 0);
  add(body, new THREE.ExtrudeGeometry(arch, { depth: 1.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 20 }), C.rose, 0, 1.2, -0.8);
  add(body, new THREE.ExtrudeGeometry(arch, { depth: 0.02, bevelEnabled: false, curveSegments: 20 }).scale(0.9, 0.9, 1), C.ink, 0, 1.26, 0.86);
  add(body, box(0.07, 0.85, 0.09, 0.03), C.butter, 0.74, 2.1, 0.1);
  add(body, box(0.07, 0.32, 0.42, 0.03), C.butter, 0.74, 2.42, 0.28);
  const lid = new THREE.Group();
  lid.position.set(0, 1.2, 0.92);
  add(lid, new THREE.ExtrudeGeometry(arch, { depth: 0.07, bevelEnabled: false, curveSegments: 20 }), '#ff94b4');
  add(lid, heartGeo(0.42, 0.04), C.white, 0, 0.62, 0.09);
  bake(lid);
  box3.add(bake(body), lid);
  land.add(box3);
  const letters = Array.from({ length: 7 }, () => { const e = envelope(); land.add(e); return e; });

  const lamps = new THREE.Group();
  for (const x of [-4.4, 4.7]) {
    add(lamps, rod(0.06, 0.08, 2.7), C.lavender, x, 1.35, 2.2);
    add(lamps, ball(0.3), mat('#fff0c4', { emissive: '#ffd070', emissiveIntensity: 0.9 }), x, 2.95, 2.2);
    add(lamps, new THREE.ConeGeometry(0.36, 0.28, 20), C.lavender, x, 3.28, 2.2);
  }
  land.add(bake(lamps));
  for (const [x, z, s, tone] of [[-6.6, -3.2, 1.45], [5.6, -4, 1.5, ['#d9cbf7', '#c6b2f0', '#e6dcfb']], [-8.8, 0.6, 1, ['#b6e6c5', '#a5dfc3', '#c8eed4']], [8.8, -0.4, 1]]) tree(land, x, z, s, tone);
  mushroom(land, -5, 1.6, 0.8, C.lavender);
  flowers(land, 130, 10.6, (x, z) => Math.abs(z - 4) < 0.95 || (x > -4 && x < 4 && z > -4.4 && z < 2.6));
  keys(land, -10.3, 4.5, [{ p: [cx, 0.02, 1.6] }, { p: [cx, 0.02, 2.8] }]);

  return {
    tick(time, here) {
      lid.rotation.x = here * 1.9;
      letters.forEach((e, i) => {
        // Letters spiral out of the box and off into the sky
        const t = (time * 0.09 + i / 7) % 1, a = t * 7 + i;
        e.position.set(2.6 + Math.sin(a) * t * 2.1, 1.75 + t * 6.5, 1.8 + Math.cos(a) * t * 1.5);
        e.rotation.set(Math.sin(a) * 0.3, Math.sin(a * 0.7) * 0.6, Math.sin(a * 1.3) * 0.35);
        e.scale.setScalar(here * Math.min(1, t * 9) * Math.min(1, (1 - t) * 5) + 0.0001);
      });
    },
  };
}

// Stars, a semicolon moon and paper lanterns, all faded in by `night`
export function buildNight(scene, small) {
  const heaven = new THREE.Group();
  const spots = [];
  for (let i = 0; i < 700; i++) {
    const a = rand(0, Math.PI * 2), y = rand(0.03, 1) ** 1.3, r = Math.sqrt(1 - y * y);
    spots.push(Math.cos(a) * r * 190, y * 190, Math.sin(a) * r * 190);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#fff3dc', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  stars.frustumCulled = false;
  const map = drawn(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.font = "700 330px 'DynaPuff Variable'"; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#ffe7ad'; c.fillStyle = '#fff4d2';
    for (const b of [90, 40, 0]) { c.shadowBlur = b; c.fillText(';', w / 2, h / 2); }
  });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false }));
  heaven.add(stars, moon);
  stars.renderOrder = 3; moon.renderOrder = 4;
  scene.add(heaven);

  const count = small ? 60 : 120;
  const spec = Array.from({ length: count }, (_, i) => ({ x: i % 2 ? rand(118, 160) : rand(-14, 158), y: rand(0, 26), z: rand(-60, -12), v: rand(0.25, 0.6), s: rand(0.7, 1.25), w: rand(0, 6) }));
  const lanterns = scatter(scene, new THREE.CylinderGeometry(0.3, 0.22, 0.56, 14), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), spec.map((l) => ({ p: [l.x, l.y, l.z], c: pick(['#ffd587', '#ffc27d', '#ffb0c4', '#ffe3a6']) })), false);
  lanterns.frustumCulled = false;
  const o = new THREE.Object3D();

  // A soft halo on every lamp and window, so the village twinkles from far away
  const halo = drawn(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(0.35, 'rgba(255,190,120,.38)'); g.addColorStop(1, 'rgba(255,180,120,0)');
    c.clearRect(0, 0, w, w); c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  const haloMat = new THREE.SpriteMaterial({ map: halo, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
  const halos = [
    [0, 4.6, 0.6], [0, 2.4, -33], [25.6, 2.7, -36.6], [23, 1, -30], [32, 1, -30], [41, 1, -30],
    [63.5, 1.5, -33.4], [74.4, 1.5, -33], [85, 1.4, -33.4], [68.75, 3, -31.4], [79.25, 3, -31.4],
    [112, 7.7, -32.8], [109, 1, -33], [138.9, 1.6, -33.6], [138.9, 3.3, -33.6], [135.6, 3, -31.6], [144.7, 3, -31.6],
  ].map((at) => { const s = new THREE.Sprite(haloMat); s.position.set(...at); scene.add(s); return s; });

  return {
    tick(time, night, camera, finale) {
      haloMat.opacity = night * (0.35 + finale * 0.35);
      halos.forEach((s, i) => { s.visible = night > 0.01; s.scale.setScalar(2.6 + finale * (6.5 + Math.sin(time * 1.6 + i * 1.9))); });
      heaven.visible = lanterns.visible = night > 0.01;
      if (!heaven.visible) return;
      heaven.position.copy(camera.position);
      stars.material.opacity = night;
      moon.material.opacity = THREE.MathUtils.smoothstep(night, 0.35, 0.9);
      const tall = camera.aspect < 1;
      moon.scale.setScalar(tall ? 0.6 : 0.85);
      if (tall) moon.position.set(20 + finale * 4, 22 - finale * 22, -150);
      else moon.position.set(34 + finale * 34, 40 - finale * 21, -150);
      if (finale > 0) moon.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP, camera.rotation.y * finale);
      moon.lookAt(camera.position);
      const rise = THREE.MathUtils.smoothstep(night, 0.5, 1);
      spec.forEach((l, i) => {
        const y = (l.y + time * l.v) % 26;
        o.position.set(l.x + Math.sin(time * 0.3 + l.w) * 0.8, y, l.z);
        // Keep the space right in front of the lens clear
        const near = THREE.MathUtils.smoothstep(o.position.distanceTo(camera.position), 5, 9);
        o.scale.setScalar(l.s * rise * near * Math.min(1, y / 2, (26 - y) / 4) * (1 + finale * 0.9) + 0.0001);
        o.updateMatrix();
        lanterns.setMatrixAt(i, o.matrix);
      });
      lanterns.instanceMatrix.needsUpdate = true;
    },
  };
}
