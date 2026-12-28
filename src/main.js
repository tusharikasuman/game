import '@fontsource-variable/dynapuff';
import '@fontsource-variable/nunito';
import '@fontsource/dm-mono/500.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { C, add, bake, ball, heartGeo, island, mat, pick, rand, rod, scatter } from './kit.js';
import { buildGate, buildKeys } from './gate.js';
import { buildCottage } from './cottage.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700;

// Quick view works even if the 3D world cannot start.
const quick = document.querySelector('#quick');
document.querySelector('#quick-open').onclick = () => quick.showModal();
document.querySelector('#quick-close').onclick = () => quick.close();
quick.onclick = (e) => e.target === quick && quick.close();

start().catch((err) => {
  console.error(err);
  document.body.classList.add('plain');
  if (!quick.open) quick.showModal();
});

async function start() {
  const canvas = document.querySelector('#world');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // redrawn only while something big is moving
  renderer.toneMapping = THREE.NeutralToneMapping;

  // Signs are painted onto canvases, so the fonts have to be ready first.
  await Promise.all([
    document.fonts.load("600 40px 'DynaPuff Variable'"),
    document.fonts.load("500 40px 'DM Mono'"),
  ]);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffdbe6', 34, 120);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight('#fff4fb', '#efd0e8', 2.55));
  const sun = new THREE.DirectionalLight('#ffe9cf', 2.3);
  sun.position.set(-18, 30, 14);
  sun.target.position.set(0, 0, -18);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 26, bottom: -26, near: 1, far: 90 });
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d;
        void main(){
          float h = d.y;
          vec3 low = vec3(1.0, .86, .90), mid = vec3(1.0, .76, .84), high = vec3(.76, .74, .97), top = vec3(.62, .74, .98);
          vec3 c = mix(low, mid, smoothstep(-.05, .16, h));
          c = mix(c, high, smoothstep(.12, .42, h));
          c = mix(c, top, smoothstep(.4, .9, h));
          c += vec3(.12, .10, .0) * pow(max(dot(normalize(d), normalize(vec3(-.35, .12, -1.0))), 0.0), 14.0);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  scene.add(sky);

  const gate = buildGate(scene);
  const keys = buildKeys(scene);
  const cottage = buildCottage(scene);
  const farIslands = buildDistance(scene);

  // A sea of clouds below, and two banks that part at the start
  const cloudMat = mat('#fffafc', { emissive: '#ffd9e8', emissiveIntensity: 0.32, roughness: 1 });
  const puff = ball(1, 18);
  const cloud = (x, y, z, s) => Array.from({ length: 7 }, (_, i) => ({
    p: [x + (i - 3) * 0.85 * s, y + rand(-0.15, 0.35) * s, z + rand(-0.6, 0.6) * s],
    s: s * (1.25 - Math.abs(i - 3) * 0.2) * rand(0.85, 1.15),
  }));
  const sea = [];
  for (let i = 0; i < (small ? 46 : 80); i++) sea.push(...cloud(rand(-70, 70), rand(-15, -9), rand(-95, 16), rand(2, 4.6)));
  scatter(scene, puff, cloudMat, sea, false);
  const drift = new THREE.Group();
  const high = [];
  for (const [x, y, z, s] of [[-17, 9, -20, 1.5], [19, 11, -26, 1.8], [-24, 15, -52, 2.6], [27, 7, -60, 2.4], [14, 17, -70, 2.6], [-13, 3, -14, 0.9], [14, 2.5, -15, 1]]) high.push(...cloud(x, y, z, s));
  scatter(drift, puff, cloudMat, high, false);
  scene.add(drift);
  const curtains = [-1, 1].map((s) => {
    const g = new THREE.Group(), list = [];
    for (let i = 0; i < 9; i++) list.push(...cloud(s * rand(2, 9), rand(-2, 9), rand(9.5, 12), rand(1.2, 1.9)));
    scatter(g, puff, cloudMat, list, false);
    scene.add(g);
    return g;
  });

  // Drifting petals
  const count = calm ? 0 : small ? 70 : 150;
  const bits = Array.from({ length: count }, () => ({ x: rand(-14, 14), y: rand(0, 11), z: rand(-46, 14), v: rand(0.25, 0.6), w: rand(0, 6), s: rand(0.6, 1.3) }));
  const petals = new THREE.InstancedMesh(ball(0.09, 7).scale(1, 0.25, 0.65), mat('#ffa9c6', { emissive: '#ff9fc0', emissiveIntensity: 0.25 }), Math.max(count, 1));
  petals.count = count;
  petals.frustumCulled = false;
  petals.castShadow = false;
  scene.add(petals);

  // Butterflies
  const wing = new THREE.CircleGeometry(0.16, 14).scale(1, 0.8, 1).rotateX(-Math.PI / 2).translate(0.15, 0, 0);
  const flies = [[-3, 2.2, 5, C.lavender], [3.6, 1.6, 6, C.butter], [-4, 1.9, -29, C.rose], [4.6, 2.4, -28, C.lavender]].map(([x, y, z, c], i) => {
    const g = new THREE.Group(), m = mat(c, { side: THREE.DoubleSide });
    const a = add(g, wing, m), b = add(g, wing, m);
    b.scale.x = -1;
    add(g, ball(0.045, 8), C.ink).scale.z = 2.6;
    scene.add(g);
    return { g, a, b, x, y, z, i };
  });

  // ---- The camera's walk. Each row: scroll position, camera, what it looks at.
  const walk = [
    [0, [0, 3.6, 20], [0, 5.6, 0]],
    [0.12, [0, 3.5, 17], [0, 4.9, 0]],
    [0.27, [0, 3, 4], [0, 1.9, -12]],
    [0.4, [-0.9, 3.9, -6], [0, 0.2, -17]],
    [0.54, [1.2, 4.1, -14], [0, 1.4, -33]],
    [0.68, [0.4, 3.6, -21.5], [0, 2.7, -36]],
    [0.82, [-0.7, 2.7, -26.4], [-1.9, 2.1, -37]],
    [1, [-0.5, 2.5, -27.6], [-1.75, 1.95, -37]],
  ];
  const eye = new THREE.CatmullRomCurve3(walk.map((k) => new THREE.Vector3(...k[1])));
  const aim = new THREE.CatmullRomCurve3(walk.map((k) => new THREE.Vector3(...k[2])));
  const along = (p) => {
    let i = 0;
    while (i < walk.length - 2 && p > walk[i + 1][0]) i++;
    return (i + THREE.MathUtils.clamp((p - walk[i][0]) / (walk[i + 1][0] - walk[i][0]), 0, 1)) / (walk.length - 1);
  };

  let portrait = false;
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    portrait = camera.aspect < 1;
    camera.fov = portrait ? 64 : 45;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();

  const progress = () => THREE.MathUtils.clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1);
  const panels = [...document.querySelectorAll('.panel')].map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to }));
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || calm) return;
    mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
  });

  // Click the cat, get hearts
  const ray = new THREE.Raycaster(), point = new THREE.Vector2();
  const overCat = (e) => {
    point.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(point, camera);
    return shown > 0.72 && ray.intersectObject(cottage.cat, true).length > 0;
  };
  const loveGeo = heartGeo(0.26, 0.2), loveMat = mat(C.rose, { emissive: C.rose, emissiveIntensity: 0.3 });
  canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = overCat(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', (e) => {
    if (!overCat(e)) return;
    gsap.fromTo(cottage.cat.rotation, { z: 0 }, { z: 0.09, duration: 0.09, yoyo: true, repeat: 5 });
    const at = cottage.cat.getWorldPosition(new THREE.Vector3());
    for (let i = 0; i < 7; i++) {
      const h = add(scene, loveGeo, loveMat, at.x, at.y + 0.6, at.z + 0.3);
      h.castShadow = false;
      h.scale.setScalar(0.01);
      const t = 1.1 + Math.random() * 0.7;
      gsap.to(h.position, { x: at.x + (Math.random() - 0.5) * 2, y: at.y + 1.7 + Math.random(), duration: t, ease: 'power2.out' });
      gsap.timeline({ onComplete: () => h.removeFromParent() })
        .to(h.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(3)' })
        .to(h.scale, { x: 0, y: 0, z: 0, duration: 0.3 }, t - 0.3);
    }
  });

  let doors = -1, settling = true;
  let shown = progress(), typedAt = null, last = performance.now();
  const eyeAt = new THREE.Vector3(), aimAt = new THREE.Vector3(), o = new THREE.Object3D();
  const clock = { t: 0 };

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!calm) clock.t += dt;
    const t = clock.t;
    const target = progress();
    shown = calm ? target : THREE.MathUtils.damp(shown, target, 4.5, dt);

    const u = along(shown);
    eye.getPoint(u, eyeAt);
    aim.getPoint(u, aimAt);
    mouse.sx = THREE.MathUtils.damp(mouse.sx, mouse.x, 3, dt);
    mouse.sy = THREE.MathUtils.damp(mouse.sy, mouse.y, 3, dt);
    if (portrait) {
      // The text sits at the bottom on phones, so keep the house centred and higher up.
      const inside = THREE.MathUtils.smoothstep(shown, 0.68, 0.85);
      eyeAt.x *= 1 - inside; aimAt.x *= 1 - inside;
      eyeAt.z += inside * 0.8; aimAt.y -= inside * 2.7;
    }
    camera.position.set(eyeAt.x + mouse.sx * 0.9, eyeAt.y - mouse.sy * 0.5, eyeAt.z);
    camera.lookAt(aimAt);
    sky.position.copy(camera.position);

    for (const { el, from, to } of panels) el.classList.toggle('on', shown > from && shown < to);

    // Front of the cottage opens, then the laptop starts typing
    const opening = THREE.MathUtils.smootherstep(shown, 0.62, 0.8);
    if (settling || Math.abs(opening - doors) > 0.0005) {
      cottage.open(opening);
      doors = opening;
      renderer.shadowMap.needsUpdate = true;
    }
    if (shown > 0.72) { typedAt ??= now; cottage.type(calm ? 999 : (now - typedAt) / 55); }
    cottage.tick(t);

    gate.sign.rotation.x = Math.sin(t * 1.1) * 0.05;
    keys.forEach((k, i) => {
      // Each key dips as you pass over it
      const near = Math.max(0, 1 - Math.abs(eyeAt.z - 5 - k.position.z) / 1.8);
      k.position.y = Math.sin(t * 1.2 + i * 0.8) * 0.09 - near * 0.28;
    });
    drift.position.x = Math.sin(t * 0.05) * 3;
    farIslands.forEach((g, i) => { g.position.y = g.userData.y + Math.sin(t * 0.4 + i * 2) * 0.35; });
    flies.forEach((f) => {
      const a = t * 0.5 + f.i * 2;
      f.g.position.set(f.x + Math.sin(a) * 1.5, f.y + Math.sin(a * 2.3) * 0.4, f.z + Math.cos(a * 0.8) * 1.4);
      f.g.rotation.y = a;
      const flap = Math.sin(t * 14 + f.i) * 0.9;
      f.a.rotation.z = flap; f.b.rotation.z = -flap;
    });
    for (let i = 0; i < count; i++) {
      const b = bits[i];
      b.y -= b.v * dt;
      if (b.y < -3) b.y = 10;
      o.position.set(b.x + Math.sin(t * 0.6 + b.w) * 1.2, b.y, b.z);
      o.rotation.set(t * b.v * 2 + b.w, t + b.w, 0);
      // Fade out petals that drift right up to the lens
      o.scale.setScalar(b.s * THREE.MathUtils.smoothstep(o.position.distanceTo(camera.position), 2.5, 5));
      o.updateMatrix();
      petals.setMatrixAt(i, o.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  // ---- Opening: clouds part, then the village pops up piece by piece
  if (calm || shown > 0.05) {
    curtains.forEach((g) => { g.visible = false; });
    requestAnimationFrame(() => requestAnimationFrame(() => { settling = false; }));
  } else {
    const tl = gsap.timeline({ onComplete: () => { settling = false; } });
    curtains.forEach((g, i) => tl.to(g.position, { x: i ? 26 : -26, duration: 2.8, ease: 'power2.inOut', onComplete: () => { g.visible = false; } }, 0.15));
    [...gate.pops, ...cottage.pops].forEach((g, i) => {
      const { x, y, z } = g.scale;
      g.scale.setScalar(0.001);
      tl.to(g.scale, { x, y, z, duration: 0.95, ease: 'back.out(1.7)' }, 0.9 + i * 0.07);
    });
  }
  renderer.setAnimationLoop(frame);
}

// Later chapters, seen far off in the mist
function buildDistance(scene) {
  return [[-30, 3, -62, 6], [28, 6, -76, 7], [-13, 10, -98, 6], [40, -1, -48, 5]].map(([x, y, z, r], i) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.userData.y = y;
    const land = island(holder, r, 0, 0, r * 0.9);
    if (i === 1) {
      add(land, rod(0.9, 1.4, 7), C.white, 0, 3.5, 0);
      for (const h of [1.6, 4.2]) add(land, rod(1.38 - h * 0.07, 1.45 - h * 0.07, 1), C.rose, 0, h, 0);
      add(land, rod(0.75, 0.75, 1), C.butter, 0, 7.4, 0);
      add(land, new THREE.ConeGeometry(1.2, 1.3, 20), C.rose, 0, 8.5, 0);
    } else {
      for (let k = 0; k < 3; k++) {
        const hx = (k - 1) * r * 0.5, hz = (k % 2) * 1.5, c = pick([C.lavender, C.rose, C.mint]);
        add(land, rod(0.95, 0.95, 1.7), C.cream, hx, 0.85, hz);
        add(land, new THREE.ConeGeometry(1.45, 1.7, 20), c, hx, 2.5, hz);
      }
    }
    bake(land);
    scene.add(holder);
    return holder;
  });
}
