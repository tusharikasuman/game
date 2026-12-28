// The puppy you play as, and the villagers.
import * as THREE from 'three';
import { C, add, bake, ball, box, rod } from './kit.js';

// Faces +z. Feet at y = 0, about 1.15 tall.
export function buildPup() {
  const root = new THREE.Group(), pup = new THREE.Group();
  const fur = '#f3c48d', pale = '#fff1e0', brown = '#b9794f';
  root.add(pup);

  const body = new THREE.Group();
  add(body, ball(0.3, 24), fur, 0, 0.52, -0.05).scale.set(0.95, 0.92, 1.5);
  add(body, ball(0.22, 18), pale, 0, 0.47, 0.2).scale.set(0.95, 1, 0.95);
  add(body, ball(0.17, 16), brown, 0.1, 0.68, -0.22).scale.set(1, 0.6, 1.3);
  const collar = add(body, new THREE.TorusGeometry(0.2, 0.045, 10, 26), C.rose, 0, 0.72, 0.27);
  collar.rotation.x = Math.PI / 2 - 0.5;
  add(body, ball(0.06, 12), C.butter, 0, 0.6, 0.44);
  pup.add(bake(body));

  const head = new THREE.Group();
  head.position.set(0, 0.92, 0.36);
  add(head, ball(0.31, 26), fur).scale.set(1.08, 0.95, 0.95);
  add(head, ball(0.16, 18), pale, 0, -0.08, 0.25).scale.set(1.15, 0.78, 0.9);
  add(head, ball(0.052, 12), C.ink, 0, -0.01, 0.385).scale.set(1.25, 0.85, 0.8);
  add(head, ball(0.05, 12), C.rose, 0, -0.195, 0.33).scale.set(0.95, 1.3, 0.5);
  for (const s of [-1, 1]) {
    add(head, ball(0.044, 12), C.ink, s * 0.13, 0.06, 0.272);
    add(head, ball(0.015, 8), C.white, s * 0.13 + 0.015, 0.08, 0.31);
    add(head, ball(0.05, 10), C.blush, s * 0.215, -0.04, 0.22).scale.set(1, 0.65, 0.5);
  }
  bake(head);
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.27, 0.16, 0);
    add(ear, ball(0.15, 16), brown, s * 0.05, -0.15, 0).scale.set(0.5, 1.45, 0.95);
    head.add(ear);
    return ear;
  });
  pup.add(head);

  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.15, 0.4, sz > 0 ? 0.2 : -0.32);
    add(leg, rod(0.085, 0.075, 0.34), fur, 0, -0.15, 0);
    add(leg, ball(0.092, 14), pale, 0, -0.32, 0.03).scale.set(1, 0.75, 1.25);
    pup.add(bake(leg));
    return leg;
  });

  const tail = new THREE.Group();
  tail.position.set(0, 0.62, -0.46);
  const curl = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.12, -0.14], [0, 0.3, -0.16], [0, 0.42, -0.08]].map((p) => new THREE.Vector3(...p)));
  add(tail, new THREE.TubeGeometry(curl, 12, 0.055, 10), fur);
  add(tail, ball(0.072, 12), pale, 0, 0.43, -0.07);
  pup.add(bake(tail));

  let stride = 0, squash = 0, woof = 0;
  return {
    root,
    land(speed) { squash = Math.min(1, speed / 14); },
    bark() { woof = 1; },
    // speed is 0..1, rise is upward velocity
    tick(t, dt, speed, grounded, rise) {
      stride += dt * (6 + speed * 11) * (speed > 0.03 ? 1 : 0);
      squash = THREE.MathUtils.damp(squash, 0, 9, dt);
      woof = Math.max(0, woof - dt * 3);
      legs.forEach((leg, i) => {
        const swing = Math.sin(stride + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.85 * speed;
        const goal = grounded ? swing : (i < 2 ? -0.9 : 0.9);
        leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, goal, 22, dt);
      });
      const bob = grounded ? Math.abs(Math.sin(stride)) * 0.07 * speed : 0;
      pup.position.y = bob;
      pup.scale.set(1 + squash * 0.18, 1 - squash * 0.25 + Math.sin(t * 2.4) * 0.012 * (1 - speed), 1 + squash * 0.12);
      pup.rotation.x = THREE.MathUtils.damp(pup.rotation.x, grounded ? 0 : THREE.MathUtils.clamp(-rise * 0.035, -0.4, 0.35), 10, dt);
      head.rotation.x = -Math.sin(woof * Math.PI) * 0.45 + Math.sin(stride * 2) * 0.04 * speed;
      head.rotation.z = Math.sin(t * 0.7) * 0.08 * (1 - speed);
      ears.forEach((ear, i) => {
        const s = i ? 1 : -1;
        ear.rotation.z = s * (0.22 + (grounded ? bob * 5 : THREE.MathUtils.clamp(-rise * 0.09, -0.1, 0.95)));
      });
      tail.rotation.z = Math.sin(t * (9 + speed * 7)) * 0.5;
    },
  };
}

export function buildBunny() {
  const root = new THREE.Group(), bunny = new THREE.Group(), fur = '#fffaf5';
  root.add(bunny);
  add(bunny, ball(0.42, 24), fur, 0, 0.5, 0).scale.set(1, 1.15, 0.92);
  // Baker's apron and hat
  add(bunny, ball(0.4, 24), C.blush, 0, 0.47, 0.06).scale.set(0.9, 1, 0.92);
  add(bunny, box(0.26, 0.15, 0.05, 0.04), C.white, 0, 0.42, 0.42);
  add(bunny, ball(0.36, 26), fur, 0, 1.18, 0.02).scale.set(1.06, 0.94, 0.95);
  for (const s of [-1, 1]) {
    const ear = add(bunny, ball(0.13, 16), fur, s * 0.24, 1.72, -0.02); ear.scale.set(0.8, 2.5, 0.6); ear.rotation.z = -s * 0.22;
    const inner = add(bunny, ball(0.08, 14), C.blush, s * 0.245, 1.72, 0.055); inner.scale.set(0.75, 2.7, 0.4); inner.rotation.z = -s * 0.22;
    add(bunny, ball(0.045, 12), C.ink, s * 0.14, 1.23, 0.335);
    add(bunny, ball(0.06, 10), C.blush, s * 0.24, 1.11, 0.27).scale.set(1, 0.65, 0.5);
    add(bunny, ball(0.13, 14), fur, s * 0.18, 0.08, 0.14).scale.set(0.9, 0.65, 1.5);
    add(bunny, ball(0.1, 14), fur, s * 0.38, 0.62, 0.16).scale.set(0.9, 1.4, 0.9);
  }
  add(bunny, ball(0.035, 10), C.rose, 0, 1.15, 0.365);
  add(bunny, rod(0.19, 0.17, 0.16, 22), C.white, 0, 1.55, 0);
  for (const [x, z] of [[-0.11, 0.05], [0.11, 0.05], [0, -0.09], [0, 0.1]]) add(bunny, ball(0.13, 14), C.white, x, 1.69, z);
  add(bunny, ball(0.13, 14), C.white, 0, 0.36, -0.4);
  bake(bunny);
  return {
    root,
    tick(t, happy) {
      bunny.position.y = happy ? Math.abs(Math.sin(t * 5)) * 0.22 : 0;
      bunny.scale.y = 1 + Math.sin(t * 2.2) * 0.018;
    },
  };
}
