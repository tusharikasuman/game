// Sky, clouds, stepping stones and everything the islands float in.
import * as THREE from 'three';
import { C, add, bake, ball, box, island, mat, pick, rand, rod, scatter } from './kit.js';

export function starGeo(size) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.52 : 1;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 4 });
  g.center();
  return g.scale(size, size, size);
}

function glowMap() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,240,190,.95)'); g.addColorStop(0.3, 'rgba(255,214,120,.4)'); g.addColorStop(1, 'rgba(255,200,110,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
let glowMat;
export function glow(size) {
  glowMat ??= new THREE.SpriteMaterial({ map: glowMap(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const s = new THREE.Sprite(glowMat);
  s.scale.setScalar(size);
  return s;
}

export function buildSky(scene, total, small) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { bright: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform float bright;
        void main(){
          float h = d.y;
          // Dusky lilac to begin with, richer and warmer as the stars return
          vec3 low = mix(vec3(.80, .62, .80), vec3(1.0, .70, .72), bright), mid = mix(vec3(.58, .46, .74), vec3(.74, .46, .74), bright);
          vec3 high = mix(vec3(.36, .32, .62), vec3(.36, .27, .64), bright), top = mix(vec3(.22, .22, .48), vec3(.15, .14, .42), bright);
          vec3 c = mix(low, mid, smoothstep(-.06, .16, h));
          c = mix(c, high, smoothstep(.12, .42, h));
          c = mix(c, top, smoothstep(.4, .9, h));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  sky.renderOrder = 2;
  scene.add(sky);

  // One big star per star you bring home, spread right around the horizon
  const geo = starGeo(2.6), lit = new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false, toneMapped: false });
  const home = Array.from({ length: total }, (_, i) => {
    const g = new THREE.Group(), a = i * 2.4 + 0.35, up = 0.36 + (i % 4) * 0.13;
    g.position.set(-Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up)).multiplyScalar(150);
    add(g, geo, lit).castShadow = false;
    g.add(glow(26));
    g.scale.setScalar(0.001);
    g.visible = false;
    sky.add(g);
    return g;
  });
  // Tiny ones that fade in along with them
  const count = small ? 260 : 480, points = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rand(0, Math.PI * 2), y = rand(0.12, 0.98), r = Math.sqrt(1 - y * y);
    points.set([Math.cos(a) * r * 170, y * 170, Math.sin(a) * r * 170], i * 3);
  }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3)),
    new THREE.PointsMaterial({ color: '#fff3d6', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  dust.renderOrder = 3;
  sky.add(dust);

  let found = 0, bright = 0;
  return {
    light() { if (found < total) home[found++].visible = true; },
    get bright() { return bright; },
    tick(t, dt, camera) {
      sky.position.copy(camera.position);
      bright = THREE.MathUtils.damp(bright, found / total, 1.6, dt);
      sky.material.uniforms.bright.value = bright;
      dust.material.opacity = bright * 0.95;
      home.forEach((g, i) => {
        if (!g.visible) return;
        g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, 1 + Math.sin(t * 1.6 + i) * 0.1, 3, dt));
        g.lookAt(camera.position);
      });
    },
  };
}

export function buildClouds(scene, small) {
  const material = mat('#efe2fb', { emissive: '#b795d6', emissiveIntensity: 0.3 }), puff = ball(1, 14);
  const cloud = (x, y, z, s) => Array.from({ length: 7 }, (_, i) => ({
    p: [x + (i - 3) * 0.85 * s, y + rand(-0.15, 0.35) * s, z + rand(-0.6, 0.6) * s],
    s: s * (1.25 - Math.abs(i - 3) * 0.2) * rand(0.85, 1.15),
  }));
  const list = [];
  for (let i = 0; i < (small ? 80 : 130); i++) list.push(...cloud(rand(-75, 75), rand(-16, -10), rand(-105, 55), rand(2, 4.6)));
  for (const [x, y, z, s] of [[-24, 9, -20, 1.6], [26, 11, -26, 1.9], [-26, 15, -60, 2.6], [27, 8, -66, 2.4], [2, 16, -78, 2.6], [-28, 8, 16, 2], [24, 12, 24, 2.2], [0, 11, 42, 2.4]]) list.push(...cloud(x, y, z, s));
  scatter(scene, puff, material, list, false).renderOrder = 1;

  // The cloud that catches you
  const rescue = new THREE.Group();
  scatter(rescue, puff, mat('#ffffff', { emissive: '#ffd9e8', emissiveIntensity: 0.35 }), [[0, 0, 0, 0.6], [-0.65, -0.05, 0.1, 0.45], [0.65, -0.05, 0, 0.45], [0.2, -0.05, 0.5, 0.42], [-0.2, -0.05, -0.5, 0.42]].map(([x, y, z, s]) => ({ p: [x, y, z], s })), false).frustumCulled = false;
  rescue.visible = false;
  scene.add(rescue);
  return rescue;
}

// Macaron stepping stones between the islands
export function buildSteps(scene, solids) {
  const tones = [C.blush, C.butter, C.mint, C.lavender, C.sky];
  return [[1, 0.25, -11.7], [-1, 0.75, -14.4], [0.6, 1.25, -17.1], [-0.9, 0.8, -19.7], [0.4, 0.3, -22.1]].map(([x, y, z], i) => {
    const g = new THREE.Group(), r = 1.15;
    for (const s of [-1, 1]) add(g, ball(r, 30), tones[i], 0, -0.36 + s * 0.17, 0).scale.set(1, 0.2, 1);
    add(g, rod(r * 0.93, r * 0.93, 0.2, 30), C.cream, 0, -0.36, 0);
    bake(g);
    g.position.set(x, y, z);
    scene.add(g);
    const solid = { x, z, r, top: y, bottom: y - 0.6, perch: true };
    solids.push(solid);
    return { g, solid, y, i, dip: 0 };
  });
}

export function buildCrates(scene, solids) {
  const g = new THREE.Group();
  for (const [x, z, h, tone] of [[7.9, -28.8, 1.1, C.butter], [9.3, -30.2, 2.2, C.lavender]]) {
    for (let y = 0; y < h - 0.1; y += 1.1) {
      add(g, box(1.6, 1.08, 1.6, 0.12), tone, x, y + 0.54, z);
      for (const s of [-1, 1]) { add(g, box(1.66, 0.16, 1.66, 0.05), C.white, x, y + 0.54 + s * 0.42, z); }
    }
    solids.push({ x, z, hw: 0.8, hd: 0.8, top: h });
  }
  scene.add(bake(g));
}

// Big mushrooms that fling you into the air
export function buildBouncers(scene, solids) {
  return [[2.6, -5.5, C.rose], [5.4, -34.6, C.lavender]].map(([x, z, color]) => {
    const g = new THREE.Group();
    add(g, rod(0.34, 0.5, 1), C.cream, 0, 0.5, 0);
    add(g, new THREE.SphereGeometry(1.05, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), color, 0, 0.78, 0).scale.y = 0.72;
    add(g, rod(1.05, 0.9, 0.12, 32), C.cream, 0, 0.76, 0);
    for (const [a, t] of [[0.4, 0.75], [2, 0.95], [3.4, 0.7], [5, 1], [1.2, 0.1]])
      add(g, ball(0.16, 12), C.white, Math.sin(t) * Math.cos(a), 0.78 + Math.cos(t) * 0.72, Math.sin(t) * Math.sin(a)).scale.y = 0.5;
    bake(g);
    g.position.set(x, 0, z);
    scene.add(g);
    const cap = { x, z, r: 0.95, top: 1.5, bottom: 0.7, bounce: 17, squish: 0, g };
    solids.push(cap, { x, z, r: 0.4, top: 1 });
    return cap;
  });
}

// Islands still to come, waiting in the mist
export function buildDistance(scene) {
  return [[-34, 2, -30, 6], [32, 4, -34, 7], [-20, 8, -78, 6], [20, 5, -82, 7], [34, 6, 12, 6], [-34, 5, 14, 6]].map(([x, y, z, r], i) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    const land = island(holder, r, 0, 0, r * 0.9);
    if (i === 1) {
      add(land, rod(0.9, 1.4, 7), C.white, 0, 3.5, 0);
      for (const h of [1.6, 4.2]) add(land, rod(1.38 - h * 0.07, 1.45 - h * 0.07, 1), C.rose, 0, h, 0);
      add(land, rod(0.75, 0.75, 1), C.butter, 0, 7.4, 0);
      add(land, new THREE.ConeGeometry(1.2, 1.3, 20), C.rose, 0, 8.5, 0);
    } else for (let k = 0; k < 3; k++) {
      const hx = (k - 1) * r * 0.5, hz = (k % 2) * 1.5;
      add(land, rod(0.95, 0.95, 1.7), C.cream, hx, 0.85, hz);
      add(land, new THREE.ConeGeometry(1.45, 1.7, 20), pick([C.lavender, C.rose, C.mint]), hx, 2.5, hz);
    }
    bake(land);
    scene.add(holder);
    return { holder, y, i };
  });
}

// Lanterns that rise once every star is home
export function buildLanterns(scene, small) {
  const count = small ? 60 : 120;
  const list = Array.from({ length: count }, () => ({ x: rand(-26, 26), z: rand(-56, 14), y: rand(-26, -3), v: rand(0.7, 1.4), w: rand(0, 6) }));
  const mesh = scatter(scene, new THREE.CylinderGeometry(0.3, 0.22, 0.56, 14), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), list.map((l) => ({ p: [l.x, l.y, l.z], c: pick(['#ffd587', '#ffc27d', '#ffb0c4', '#ffe3a6']) })), false);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const o = new THREE.Object3D();
  return {
    rise() { mesh.visible = true; },
    tick(t, dt) {
      if (!mesh.visible) return;
      list.forEach((l, i) => {
        l.y += l.v * dt;
        if (l.y > 34) l.y = -8;
        o.position.set(l.x + Math.sin(t * 0.4 + l.w) * 0.8, l.y, l.z);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
