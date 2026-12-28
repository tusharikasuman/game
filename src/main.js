import '@fontsource-variable/dynapuff';
import '@fontsource-variable/nunito';
import '@fontsource/dm-mono/500.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { C, add, bake, ball, heartGeo, island, mat, pick, rand, rod, scatter } from './kit.js';
import { buildGate, buildKeys } from './gate.js';
import { buildCottage } from './cottage.js';
import { BED_GAP, GARDEN, bridge, buildGarden } from './garden.js';
import { HOUSE_GAP, LANE, buildLane } from './lane.js';
import { LIGHT, MILESTONES, POST, buildLighthouse, buildNight, buildPost } from './shore.js';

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
    document.fonts.load("800 40px 'Nunito Variable'"),
    document.fonts.load("600 40px 'DynaPuff Variable'"),
    document.fonts.load("500 40px 'DM Mono'"),
  ]);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffdbe6', 34, 120);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 400);

  const ambient = new THREE.HemisphereLight('#fff4fb', '#efd0e8', 2.55);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight('#ffe9cf', 2.3);
  sun.target.position.set(36, 0, -20);
  sun.position.set(-36, 120, 36);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 56, bottom: -50, near: 40, far: 260 });
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { gold: { value: 0 }, night: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform float gold; uniform float night;
        void main(){
          float h = d.y;
          vec3 low = vec3(1.0, .86, .90), mid = vec3(1.0, .76, .84), high = vec3(.76, .74, .97), top = vec3(.62, .74, .98);
          // Morning pink warms into golden afternoon
          low = mix(low, vec3(1.0, .91, .74), gold); mid = mix(mid, vec3(1.0, .80, .68), gold);
          high = mix(high, vec3(.93, .74, .87), gold); top = mix(top, vec3(.70, .72, .95), gold);
          low = mix(low, vec3(.56, .42, .68), night); mid = mix(mid, vec3(.36, .29, .60), night);
          high = mix(high, vec3(.20, .18, .46), night); top = mix(top, vec3(.11, .11, .33), night);
          vec3 c = mix(low, mid, smoothstep(-.05, .16, h));
          c = mix(c, high, smoothstep(.12, .42, h));
          c = mix(c, top, smoothstep(.4, .9, h));
          c += mix(vec3(.12, .10, .0), vec3(.0, .03, .08), gold) * (1.0 - night) * pow(max(dot(normalize(d), normalize(vec3(-.35, .12, -1.0))), 0.0), 14.0);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  sky.renderOrder = 2; // drawn last, so hidden sky costs nothing
  scene.add(sky);

  const gate = buildGate(scene);
  const keys = buildKeys(scene);
  const cottage = buildCottage(scene);
  // The second half of the village stays hidden until the cottage fills the view
  const later = new THREE.Group();
  scene.add(later);
  const garden = buildGarden(later);
  const lane = buildLane(later);
  bridge(later, 10.9, 21, -30, false);
  bridge(later, 43, 56.8, -30, true);
  const shore = new THREE.Group();
  later.add(shore);
  const lighthouse = buildLighthouse(shore);
  const post = buildPost(shore);
  bridge(shore, 90.8, 102.4, -30, false);
  bridge(shore, 121.6, 130.6, -30, true);
  const heavens = buildNight(scene, small);
  const farIslands = buildDistance(scene);

  // A sea of clouds below, and two banks that part at the start
  const cloudMat = mat('#fffafc', { emissive: '#ffd9e8', emissiveIntensity: 0.32 });
  const puff = ball(1, 14);
  const cloud = (x, y, z, s) => Array.from({ length: 7 }, (_, i) => ({
    p: [x + (i - 3) * 0.85 * s, y + rand(-0.15, 0.35) * s, z + rand(-0.6, 0.6) * s],
    s: s * (1.25 - Math.abs(i - 3) * 0.2) * rand(0.85, 1.15),
  }));
  const sea = [];
  for (let i = 0; i < (small ? 85 : 150); i++) sea.push(...cloud(rand(-70, 185), rand(-15, -9), rand(-95, 16), rand(2, 4.6)));
  scatter(scene, puff, cloudMat, sea, false).renderOrder = 1;
  const drift = new THREE.Group();
  const high = [];
  for (const [x, y, z, s] of [[-17, 9, -20, 1.5], [19, 11, -26, 1.8], [-24, 15, -52, 2.6], [27, 7, -60, 2.4], [14, 17, -70, 2.6], [-13, 3, -14, 0.9], [14, 2.5, -15, 1], [48, 14, -58, 2.2], [66, 17, -66, 2.6], [90, 12, -58, 2.2], [36, 15, -60, 1.9], [104, 15, -62, 2.2], [128, 17, -64, 2.4], [152, 13, -60, 2.1]]) high.push(...cloud(x, y, z, s));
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
  const LAST = 3.86, LAMP = 2.84;
  const bedStops = [1.4, 1.52, 1.64, 1.76, 1.88], houseStops = [2.14, 2.36, 2.58];
  const walk = [
    [0, [0, 3.6, 20], [0, 5.6, 0]],
    [0.12, [0, 3.5, 17], [0, 4.9, 0]],
    [0.27, [0, 3, 4], [0, 1.9, -12]],
    [0.4, [-0.9, 3.9, -6], [0, 0.2, -17]],
    [0.54, [1.2, 4.1, -14], [0, 1.4, -33]],
    [0.68, [0.4, 3.6, -21.5], [0, 2.7, -36]],
    [0.82, [-0.7, 2.7, -26.4], [-1.9, 2.1, -37]],
    [1, [-0.5, 2.5, -27.6], [-1.75, 1.95, -37]],
    [1.14, [5, 5.2, -18], [8.5, 1.4, -34]],
    [1.26, [15, 4.2, -18.5], [18.5, 1.8, -34]],
    ...bedStops.map((p, i) => { const x = GARDEN.x + (i - 2) * BED_GAP; return [p, [x, 3, -23.6], [x, 3.05, -33]]; }),
    [2, [52, 5.4, -17.5], [55, 2.2, -34]],
    ...houseStops.map((p, i) => { const x = LANE.x + (i - 1) * HOUSE_GAP; return [p, [x, 3.3, -25.4], [x, 3.4, -36]]; }),
    [2.72, [98, 5.4, -17.5], [102, 3, -34]],
    [2.86, [LIGHT.x, 4.7, -20.4], [LIGHT.x, 5, -34]],
    [3.16, [LIGHT.x, 5, -21], [LIGHT.x, 5.1, -34]],
    [3.28, [127, 5.2, -18], [130, 3, -34]],
    [3.42, [POST.x, 3.4, -24.8], [POST.x, 3.5, -35]],
    [3.54, [POST.x, 3.5, -24.6], [POST.x, 3.6, -35]],
    // Pull right back to see the whole village. Phones look down its length instead.
    innerWidth < innerHeight ? [LAST, [176, 34, 6], [100, 10, -36]] : [LAST, [62, 32, 92], [62, 17, -36]],
  ];
  const eye = new THREE.CatmullRomCurve3(walk.map((k) => new THREE.Vector3(...k[1])));
  const aim = new THREE.CatmullRomCurve3(walk.map((k) => new THREE.Vector3(...k[2])));
  const along = (p) => {
    let i = 0;
    while (i < walk.length - 2 && p > walk[i + 1][0]) i++;
    let t = THREE.MathUtils.clamp((p - walk[i][0]) / (walk[i + 1][0] - walk[i][0]), 0, 1);
    if (walk[i][0] >= 1.26) t = THREE.MathUtils.smootherstep(t, 0, 1); // linger at each bed and house
    return (i + t) / (walk.length - 1);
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

  const progress = () => THREE.MathUtils.clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1) * LAST;
  const panels = [...document.querySelectorAll('.panel')].map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to }));
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || calm) return;
    mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
  });

  // Click the dog, get hearts
  const ray = new THREE.Raycaster(), point = new THREE.Vector2();
  const overDog = (e) => {
    point.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(point, camera);
    return shown > 0.72 && shown < 1.1 && ray.intersectObject(cottage.dog, true).length > 0;
  };
  const target = new THREE.Sphere(new THREE.Vector3(), 0.55);
  const overTreat = (e) => {
    if (shown < 1.32 || shown > 1.95) return null;
    point.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(point, camera);
    // A round target, so taps don't slip through a donut hole
    return garden.treats.find((f) => {
      f.mesh.getWorldPosition(target.center).y += 0.45;
      return f.open === 1 && ray.ray.intersectsSphere(target);
    });
  };
  const loveGeo = heartGeo(0.26, 0.2), loveMat = mat(C.rose, { emissive: C.rose, emissiveIntensity: 0.3 });
  canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = overDog(e) || overTreat(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', (e) => {
    const treat = overTreat(e);
    if (treat) treat.hop = 1;
    if (!overDog(e)) return;
    gsap.fromTo(cottage.dog.rotation, { z: 0 }, { z: 0.09, duration: 0.09, yoyo: true, repeat: 5 });
    const at = cottage.dog.getWorldPosition(new THREE.Vector3());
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

  // Skill names and project cards appear by themselves as you arrive
  const labels = garden.treats.map((f) => {
    const el = document.createElement('span');
    el.className = 'skill';
    el.textContent = f.skill;
    document.querySelector('#skills').append(el);
    return el;
  });
  const beds = [...document.querySelectorAll('.bed')], cards = [...document.querySelectorAll('.card:not(.story)')];
  const stories = [...document.querySelectorAll('.story')], steps = [...document.querySelectorAll('.steps li')];
  const nearest = (stops, reach) => stops.findIndex((s) => Math.abs(shown - s) < reach);
  const spot = new THREE.Vector3();

  // Menu
  const links = [...document.querySelectorAll('[data-go]')];
  links.forEach((a) => {
    a.onclick = () => scrollTo({ top: (a.dataset.go / LAST) * (document.documentElement.scrollHeight - innerHeight), behavior: calm ? 'auto' : 'smooth' });
  });
  const fogPink = new THREE.Color('#ffdbe6'), fogGold = new THREE.Color('#ffe3cf'), sunPink = new THREE.Color('#ffe9cf'), sunGold = new THREE.Color('#ffd49a');
  const fogNight = new THREE.Color('#8a6cab'), sunNight = new THREE.Color('#b9b8ff'), dayAir = new THREE.Color('#fff4fb'), nightAir = new THREE.Color('#c3b4f5');

  let doors = -1, settling = true;
  let shown = progress(), typedAt = null, last = performance.now();
  const eyeAt = new THREE.Vector3(), aimAt = new THREE.Vector3(), o = new THREE.Object3D();
  const clock = { t: 0 };

  // If a device struggles, trade a little sharpness for smoothness
  const best = renderer.getPixelRatio();
  let ratio = best, ceiling = best, frames = 0, since = 0, tick = 0, redraw = true;
  const setRatio = (r) => {
    ratio = r;
    renderer.setPixelRatio(r);
    renderer.setSize(innerWidth, innerHeight, false);
  };
  function adapt(now) {
    if (settling) since = now + 800; // the opening is not a fair test
    if (now < since) { frames = 0; return; }
    frames++;
    const span = now - since;
    if (span < 1500) return;
    const fps = (frames * 1000) / span;
    if (fps > 5 && fps < 42 && ratio > 0.8) {
      ceiling = ratio * 0.95; // do not climb back to a size that was too slow
      setRatio(Math.max(0.8, ratio * 0.87));
    } else if (fps > 56 && ratio * 1.08 < ceiling) setRatio(ratio * 1.08);
    frames = 0;
    since = now;
  }
  document.addEventListener('visibilitychange', () => { frames = 0; since = performance.now() + 1000; });

  function frame(now) {
    adapt(now);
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
      const inside = THREE.MathUtils.smoothstep(shown, 0.68, 0.85) * (1 - THREE.MathUtils.smoothstep(shown, 1, 1.12));
      eyeAt.x *= 1 - inside; aimAt.x *= 1 - inside;
      eyeAt.z += inside * 0.8; aimAt.y -= inside * 2.7;
    }
    // Beside a card the house sits off to one side. Shifting the lens, rather than
    // turning the camera, keeps it square to the viewer.
    const beside = THREE.MathUtils.smoothstep(shown, 2.02, 2.14) * (1 - THREE.MathUtils.smoothstep(shown, 3.52, 3.66));
    if (portrait) eyeAt.z += beside * (1.9 + 2.4 * THREE.MathUtils.smoothstep(shown, 3.28, 3.42));
    if (beside > 0) camera.setViewOffset(innerWidth, innerHeight, portrait ? 0 : -0.17 * beside * innerWidth, portrait ? 0.215 * beside * innerHeight : 0, innerWidth, innerHeight);
    else if (camera.view) camera.clearViewOffset();
    camera.position.set(eyeAt.x + mouse.sx * 0.9, eyeAt.y - mouse.sy * 0.5, eyeAt.z);
    camera.lookAt(aimAt);
    sky.position.copy(camera.position);

    for (const { el, from, to } of panels) el.classList.toggle('on', shown > from && shown < to);

    const gold = THREE.MathUtils.smoothstep(shown, 1.3, 2.1);
    sky.material.uniforms.gold.value = gold;
    scene.fog.color.lerpColors(fogPink, fogGold, gold);
    sun.color.lerpColors(sunPink, sunGold, gold);

    // Dusk falls at the lighthouse, and it is fully night by the post office
    const night = THREE.MathUtils.smoothstep(shown, 2.64, 3.36), finale = THREE.MathUtils.smoothstep(shown, 3.56, LAST);
    sky.material.uniforms.night.value = night;
    scene.fog.color.lerp(fogNight, night);
    scene.fog.near = 34 + finale * 90; scene.fog.far = 120 + finale * 190;
    sun.color.lerp(sunNight, night);
    sun.intensity = 2.3 - night * 1.25;
    ambient.intensity = 2.55 - night * 1.15;
    ambient.color.lerpColors(dayAir, nightAir, night);
    cloudMat.emissiveIntensity = 0.32 - night * 0.22;
    document.body.classList.toggle('night', night > 0.45);
    heavens.tick(t, night, camera, finale);
    const reached = shown < LAMP ? 0 : Math.min(MILESTONES, 1 + Math.floor((shown - LAMP) / 0.06));
    steps.forEach((li, i) => { li.classList.toggle('lit', i < reached); li.classList.toggle('now', i === reached - 1 && shown < 3.2); });
    lighthouse.tick(t, dt, reached, night, calm);
    post.tick(t, THREE.MathUtils.smoothstep(shown, 3.32, 3.42));
    stories.forEach((el) => {
      const on = shown > +el.dataset.from && shown < +el.dataset.to;
      if (el.inert === on || el.classList.contains('on') !== on) { el.inert = !on; el.classList.toggle('on', on); }
    });
    // The shadow map covers half the village at a time
    const half = shown > 2.68 ? 126 : 36;
    if (sun.target.position.x !== half) {
      sun.target.position.x = half; sun.position.x = half - 72;
      redraw = true;
    }

    // Front of the cottage opens, then the laptop starts typing
    const opening = THREE.MathUtils.smootherstep(shown, 0.62, 0.8);
    if (settling || Math.abs(opening - doors) > 0.0005) {
      cottage.open(opening);
      doors = opening;
      redraw = true;
    }
    if (shown > 0.72) { typedAt ??= now; cottage.type(calm ? 999 : (now - typedAt) / 55); }
    cottage.tick(t);
    lane.tick(t);
    if (garden.tick(t, dt, eyeAt.x, shown > 1.2, calm)) redraw = true;
    camera.updateMatrixWorld();
    const bed = nearest(bedStops, 0.06), house = nearest(houseStops, 0.085);
    beds.forEach((el, i) => el.classList.toggle('on', i === bed));
    garden.treats.forEach((f, i) => {
      const on = f.bed === bed && f.open > 0.5;
      labels[i].classList.toggle('on', on);
      if (f.bed !== bed) return;
      spot.copy(f.at).project(camera);
      labels[i].style.transform = `translate(${(spot.x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - spot.y * 0.5) * innerHeight}px) translate(-50%, -50%)`;
    });
    lane.houses.forEach((h, i) => {
      const goal = +(house === i);
      if (cards[i].inert === !!goal) { cards[i].inert = !goal; cards[i].classList.toggle('on', !!goal); }
      if (h.open === goal) return;
      const next = calm ? goal : THREE.MathUtils.damp(h.open, goal, 5, dt);
      lane.set(i, Math.abs(next - goal) < 0.002 ? goal : next);
      redraw = true;
    });
    const here = shown > 3.6 ? -1 : shown > 3.26 ? 4 : shown > 2.7 ? 3 : shown > 2 ? 2 : shown > 1.3 ? 1 : shown > 0.7 ? 0 : -1;
    links.forEach((a, i) => (i === here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));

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
      // Petals wrap around, so they follow you across every island
      const wrap = (v, from, size) => from + THREE.MathUtils.euclideanModulo(v - from, size);
      o.position.set(wrap(b.x + Math.sin(t * 0.6 + b.w) * 1.2, eyeAt.x - 15, 30), b.y, wrap(b.z, eyeAt.z - 32, 34));
      o.rotation.set(t * b.v * 2 + b.w, t + b.w, 0);
      // Fade out petals that drift right up to the lens
      o.scale.setScalar(b.s * THREE.MathUtils.smoothstep(o.position.distanceTo(camera.position), 2.5, 5));
      o.updateMatrix();
      petals.setMatrixAt(i, o.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
    const show = shown > 0.62;
    if (later.visible !== show) redraw = true;
    later.visible = show;
    shore.visible = shown > 2.45;
    farIslands[1].visible = shown < 2.5; // the real lighthouse takes over
    farIslands.at(-1).visible = !show; // stands in for the garden until then
    // Shadows are the priciest part, so refresh them at most every third frame
    if (redraw && ++tick % 3 === 0) { renderer.shadowMap.needsUpdate = true; redraw = false; }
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
  if (import.meta.env.DEV) window.__village = { renderer, scene, camera };
  renderer.setAnimationLoop(frame);
}

// Later chapters, seen far off in the mist
function buildDistance(scene) {
  return [[-30, 3, -62, 6], [24, 7, -84, 7], [-13, 10, -98, 6], [52, 5, -88, 6], [94, 3, -70, 6], [40, -1, -48, 5]].map(([x, y, z, r], i) => {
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
