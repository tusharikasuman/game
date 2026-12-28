import '@fontsource-variable/dynapuff';
import '@fontsource-variable/nunito';
import '@fontsource/dm-mono/500.css';
import * as THREE from 'three';
import { C, add, bake, ball, mat, rand, scatter } from './kit.js';
import { buildGate } from './gate.js';
import { HOME, buildCottage } from './cottage.js';
import { buildBunny, buildPup } from './creatures.js';
import { JUMP, groundAt, move } from './physics.js';
import { music, setSound, sfx, wake } from './sound.js';
import { buildBouncers, buildClouds, buildCrates, buildDistance, buildLanterns, buildSky, buildSteps, glow, starGeo } from './world.js';

const $ = (q) => document.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700;
const { damp, clamp, smoothstep } = THREE.MathUtils;
const START = [-2.3, 0, 7.4];

// Where the stars fell
const STARS = [
  [0, 0.9, 0], [-6, 0.9, 5], [2.6, 5.2, -5.5], [0.6, 2.5, -17.1],
  [0.4, 0.9, -43.8], [-0.35, 1.1, -35.9], [0, 6.9, -36.5], [-9.4, 0.9, -30.6], [9.3, 3.2, -30.2],
];
const TOTAL = STARS.length + 1; // the last one comes from Mochi
const BERRIES = [[-4.6, 0.45, -26.2], [6, 0.45, -40.2], [-7, 0.45, -42.2]];

start().catch((err) => {
  console.error(err);
  $('#play').textContent = "This browser can't show 3D";
});

async function start() {
  const canvas = $('#world');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // the scenery's shadows stay put; the pup has its own soft one
  renderer.toneMapping = THREE.NeutralToneMapping;
  await Promise.all(["800 40px 'Nunito Variable'", "600 40px 'DynaPuff Variable'", "500 40px 'DM Mono'"].map((f) => document.fonts.load(f)));

  // ---- The world
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#b79ad0', 38, 125);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  const ambient = new THREE.HemisphereLight('#f3e6ff', '#d9b4e0', 2);
  const sun = new THREE.DirectionalLight('#ffe0d0', 1.75);
  sun.target.position.set(0, 0, -20);
  sun.position.set(-34, 60, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 5, far: 150 });
  sun.shadow.normalBias = 0.06;
  scene.add(ambient, sun, sun.target);

  const solids = [
    { x: 0, z: 0, r: 9.5, top: 0, land: true },
    { x: HOME.x, z: HOME.z, r: 11.9, top: 0, land: true },
  ];
  const gate = buildGate(scene, solids);
  const cottage = buildCottage(scene, solids);
  const trees = [...gate.trees, ...cottage.trees].map((f) => ({ ...f, size: 1 }));
  const steps = buildSteps(scene, solids);
  buildCrates(scene, solids);
  const bouncers = buildBouncers(scene, solids);
  const sky = buildSky(scene, TOTAL, small);
  const rescue = buildClouds(scene, small);
  const far = buildDistance(scene);
  const lanterns = buildLanterns(scene, small);

  // Fireflies
  const flies = Array.from({ length: small ? 24 : 44 }, (_, i) => ({ x: rand(-9, 9), z: i % 2 ? rand(-8, 8) : rand(-45, -25), y: rand(0.6, 3), w: rand(0, 6) }));
  const lights = scatter(scene, ball(0.055, 8), new THREE.MeshBasicMaterial({ color: '#ffe9a0', toneMapped: false }), flies.map((f) => ({ p: [f.x, f.y, f.z] })), false);
  lights.frustumCulled = false;

  // ---- Stars, berries and Mochi
  const starMat = mat('#ffd25e', { emissive: '#ffb53a', emissiveIntensity: 0.75 }), geo = starGeo(0.36);
  const stars = STARS.map(([x, y, z], i) => makeStar(x, y, z, i));
  function makeStar(x, y, z, i) {
    const g = new THREE.Group();
    add(g, geo, starMat).castShadow = false;
    g.add(glow(2.4));
    g.position.set(x, y, z);
    scene.add(g);
    return { g, y, i, got: 0 };
  }
  const berries = BERRIES.map(([x, y, z]) => {
    const g = new THREE.Group();
    add(g, ball(0.27, 18), '#ee4f74').scale.set(1, 1.15, 1);
    for (let i = 0; i < 12; i++) add(g, ball(0.028, 6), C.butter, Math.sin(i * 2.4) * 0.255, 0.16 - (i % 4) * 0.12, Math.cos(i * 2.4) * 0.255);
    for (let i = 0; i < 5; i++) {
      const leaf = add(g, ball(0.1, 8), C.leaf, Math.sin(i * 1.26) * 0.12, 0.3, Math.cos(i * 1.26) * 0.12);
      leaf.scale.set(1, 0.35, 1);
    }
    bake(g).add(glow(1.3));
    g.position.set(x, y, z);
    g.visible = false;
    scene.add(g);
    return { g, y, got: false };
  });
  const mochi = buildBunny();
  mochi.root.position.set(3.4, 0, -27);
  mochi.root.scale.setScalar(1.1);
  scene.add(mochi.root);
  solids.push({ x: 3.4, z: -27, r: 0.45, top: 2.2 });

  // ---- The pup
  const pup = buildPup();
  scene.add(pup.root);
  const shade = add(scene, new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a2f4f', transparent: true, opacity: 0.28, depthWrite: false, fog: false }));
  shade.castShadow = shade.receiveShadow = false;
  const b = { x: START[0], y: START[1], z: START[2], vx: 0, vy: 0, vz: 0, grounded: true, jumping: false, held: false };
  const safe = { x: b.x, y: 0, z: b.z };
  let facing = 0.25, coyote = 0, wantJump = 0, carried = null;

  // Little puffs for landings and sparkles for pickups
  const bits = Array.from({ length: 48 }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1 }));
  const bitMesh = scatter(scene, ball(0.12, 8), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), bits.map(() => ({ p: [0, -99, 0], c: '#fff' })), false);
  bitMesh.frustumCulled = false;
  const tint = new THREE.Color();
  let nextBit = 0;
  function burst(x, y, z, n, color, power) {
    for (let i = 0; i < n; i++) {
      const k = nextBit++ % bits.length, a = (i / n) * Math.PI * 2 + Math.random();
      Object.assign(bits[k], { life: 1, s: 0.6 + Math.random() * 0.8 });
      bits[k].p.set(x, y, z);
      bits[k].v.set(Math.cos(a) * power, power * (0.4 + Math.random()), Math.sin(a) * power);
      bitMesh.setColorAt(k, tint.set(color));
    }
    bitMesh.instanceColor.needsUpdate = true;
  }

  // ---- Progress
  let mode = 'menu', found = 0, basket = 0, quest = 'new', tipTimer = 0, happyUntil = 0, startedAt = 0;
  const tip = (text, seconds = 5) => { $('#tip').textContent = text; $('#tip').classList.add('on'); tipTimer = seconds; };
  const pop = (el) => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); };
  $('#stars i').textContent = TOTAL;
  function gotStar() {
    found++;
    $('#stars b').textContent = found;
    pop($('#stars'));
    sfx.star();
    sky.light();
    if (found === 1) tip('Look up! Every star you find goes back in the sky.');
    else if (found === 4) tip('Bouncy mushrooms can fling you somewhere high.');
    else if (found === TOTAL) setTimeout(finish, 1800);
    else if (found === TOTAL - 1) tip(quest === 'done' ? 'Just one star left!' : 'Just one left. Maybe Mochi the bunny knows something.');
  }
  function finish() {
    mode = 'won';
    lanterns.rise();
    sfx.win();
    happyUntil = Infinity;
    const s = Math.round((performance.now() - startedAt) / 1000);
    $('#win p').textContent = `You brought all ${TOTAL} stars home in ${Math.floor(s / 60)} min ${s % 60} sec. Good pup!`;
    $('#win').hidden = false;
    $('#stay').focus();
  }

  // ---- Talking
  let lines = [], afterTalk = null;
  function say(list, then) {
    mode = 'talk'; lines = [...list]; afterTalk = then;
    document.body.classList.add('talking');
    $('#talk').hidden = false;
    $('#talk strong').textContent = 'Mochi';
    nextLine();
  }
  function nextLine() {
    if (!lines.length) {
      $('#talk').hidden = true;
      document.body.classList.remove('talking');
      mode = 'play';
      afterTalk?.();
      return;
    }
    $('#talk p').textContent = lines.shift();
    $('#talk button').textContent = lines.length ? 'Next' : 'Okay!';
    sfx.talk();
  }
  $('#talk button').onclick = nextLine;
  function chat() {
    if (quest === 'new') {
      say(['Oh, a puppy! Did you see it? Last night, all the stars fell down.', 'I was baking a strawberry pie to cheer everyone up, but the wind blew my three strawberries away.', 'They landed somewhere on this island. Could you sniff them out for me?'], () => {
        quest = 'looking';
        berries.forEach((f) => { f.g.visible = true; });
        $('#berries').hidden = false;
        tip('Find 3 strawberries on this island for Mochi.');
      });
    } else if (quest === 'looking' && basket < 3) say([basket ? `You found ${basket} so far! Keep sniffing, good pup.` : 'Any luck? Try around the back of the cottage, and near the edge of the island.']);
    else if (quest === 'looking') {
      say(['You found all three! Now everyone can have pie.', 'Here, take this. It fell right into my flour. I think it belongs in the sky.'], () => {
        quest = 'done';
        $('#berries').hidden = true;
        happyUntil = clock + 4;
        const gift = makeStar(3.4, 2.6, -27, 9);
        stars.push(gift);
        collect(gift);
      });
    } else say([found === TOTAL ? 'Look at that sky! You did it, little one.' : 'The pie smells so good! Did you check on top of the cottage? I saw something shiny.']);
  }
  function collect(s) {
    s.got = 0.001;
    burst(s.g.position.x, s.g.position.y, s.g.position.z, 12, '#ffe08a', 2.6);
    gotStar();
  }
  const nearMochi = () => Math.hypot(b.x - 3.4, b.z + 27) < 2.5 && b.y < 1.5;
  let woofTimer = 0;
  function act() {
    if (mode === 'talk') return nextLine();
    if (mode !== 'play' && mode !== 'won') return;
    if (nearMochi() && mode === 'play' && b.grounded) return chat();
    pup.bark(); sfx.bark(); woofTimer = 0.7;
  }

  // ---- Controls: keyboard, mouse and touch
  const keys = new Set(), stick = { x: 0, y: 0, id: null }, look = { id: null, x: 0, y: 0 };
  let yaw = 0, pitch = 0.36, handsOff = 0;
  const jumpDown = () => { if (mode === 'talk') nextLine(); else { wantJump = 0.13; b.held = true; } };
  const jumpUp = () => { b.held = false; };
  addEventListener('keydown', (e) => {
    if (mode === 'menu' || e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = e.target.closest?.('button');
    if (onButton && (e.code === 'Enter' || (mode === 'won' && !$('#win').hidden) || (e.code === 'Space' && mode === 'talk'))) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') jumpDown();
    if (e.code === 'KeyE' || e.code === 'Enter') act();
  });
  addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Space') jumpUp(); });
  addEventListener('blur', () => { keys.clear(); jumpUp(); });

  const useTouch = () => document.body.classList.add('touch');
  if (matchMedia('(pointer: coarse)').matches) useTouch();
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') useTouch(); });
  const knob = $('#stick i'), pad = $('#stick');
  const steer = (e) => {
    const r = pad.getBoundingClientRect(), dx = (e.clientX - r.x - r.width / 2) / 46, dy = (e.clientY - r.y - r.height / 2) / 46;
    const k = Math.max(1, Math.hypot(dx, dy));
    stick.x = dx / k; stick.y = dy / k;
    knob.style.transform = `translate(${stick.x * 40}px, ${stick.y * 40}px)`;
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (mode === 'menu') return;
    if (mode === 'talk') return nextLine();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.45 && stick.id === null) { stick.id = e.pointerId; steer(e); }
    else if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId === stick.id) steer(e);
    else if (e.pointerId === look.id) {
      yaw -= (e.clientX - look.x) * 0.006;
      pitch = clamp(pitch + (e.clientY - look.y) * 0.004, 0.12, 1.1);
      look.x = e.clientX; look.y = e.clientY;
      handsOff = 1.6;
    }
  });
  const lift = (e) => {
    if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; }
    if (e.pointerId === look.id) look.id = null;
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  $('#jump').addEventListener('pointerdown', (e) => { e.preventDefault(); jumpDown(); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('#jump').addEventListener(type, jumpUp);
  $('#act').addEventListener('pointerdown', (e) => { e.preventDefault(); act(); });

  let sound = true;
  $('#sound').onclick = (e) => {
    sound = !sound;
    setSound(sound);
    e.currentTarget.textContent = sound ? 'Sound on' : 'Sound off';
    e.currentTarget.setAttribute('aria-pressed', sound);
    e.currentTarget.blur();
  };
  $('#play').onclick = () => {
    wake();
    document.body.classList.remove('menu');
    mode = 'play'; startedAt = performance.now(); facing = Math.PI - 0.3;
    $('#play').blur();
    tip('Something is glowing under the arch. Go and get it!', 7);
  };
  $('#stay').onclick = () => { $('#win').hidden = true; mode = 'play'; $('#stay').blur(); };
  $('#again').onclick = () => location.reload();

  // ---- Screen
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 66 : 50;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize);
  resize();
  let frames = 0, since = performance.now() + 1500, ratio = renderer.getPixelRatio();
  function adapt(now) { // trade a little sharpness for smoothness on slower devices
    if (now < since) return;
    frames++;
    if (now - since < 1500) return;
    const fps = (frames * 1000) / (now - since);
    if (fps > 5 && fps < 42 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.86); renderer.setPixelRatio(ratio); resize(); }
    frames = 0; since = now;
  }
  document.addEventListener('visibilitychange', () => { frames = 0; since = performance.now() + 1000; });

  // ---- Every frame
  const eye = new THREE.Vector3(0, 6, 24), aim = new THREE.Vector3(0, 3, 0), want = new THREE.Vector3(), spot = new THREE.Vector3(), o = new THREE.Object3D();
  const canopy = new THREE.Vector3(), ray = new THREE.Ray(), hitAt = new THREE.Vector3();
  const place = (el, x, y, z) => {
    spot.set(x, y, z).project(camera);
    el.style.transform = `translate(${(spot.x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - spot.y * 0.5) * innerHeight}px) translate(-50%, -100%)`;
    return spot.z < 1;
  };
  let clock = 0, last = performance.now(), near = 9, doors = 0, redraw = 3, gaze = b.y;

  function control(dt) {
    let mx = stick.x, my = -stick.y;
    if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) my += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) my -= 1;
    const size = Math.hypot(mx, my);
    if (size > 1) { mx /= size; my /= size; }
    if (mode !== 'play') mx = my = 0;
    const wx = mx * Math.cos(yaw) - my * Math.sin(yaw), wz = -mx * Math.sin(yaw) - my * Math.cos(yaw);

    wantJump = Math.max(0, wantJump - dt);
    const parts = Math.ceil(dt * 120);
    for (let i = 0; i < parts; i++) {
      coyote = b.grounded ? 0.1 : Math.max(0, coyote - dt / parts);
      if (wantJump > 0 && coyote > 0 && mode === 'play') {
        b.vy = JUMP; b.grounded = false; b.jumping = true;
        wantJump = coyote = 0;
        sfx.jump();
      }
      const e = move(b, solids, wx, wz, dt / parts);
      if (e.landed > 5) { pup.land(e.landed); burst(b.x, b.y + 0.1, b.z, 6, '#f3e4ff', 1.3); }
      if (e.bounced) { sfx.bounce(); e.bounced.squish = 1; pup.land(14); burst(b.x, b.y, b.z, 8, '#ffd3e2', 2); }
    }
    if (b.grounded) {
      if (b.on.land) { // remember somewhere sensible to be carried back to
        const d = Math.hypot(b.x - b.on.x, b.z - b.on.z);
        if (d < b.on.r - 1) Object.assign(safe, { x: b.x, y: 0, z: b.z });
      } else if (b.on.perch) Object.assign(safe, { x: b.on.x, y: b.on.y ?? b.on.top, z: b.on.z });
    }
    const speed = Math.hypot(b.vx, b.vz);
    if (speed > 0.6 && Math.hypot(wx, wz) > 0.05) {
      const turn = Math.atan2(Math.sin(Math.atan2(wx, wz) - facing), Math.cos(Math.atan2(wx, wz) - facing));
      facing += turn * Math.min(1, dt * 13);
      // The camera drifts round behind you, unless you are steering it or running towards it
      handsOff = Math.max(0, handsOff - dt);
      const off = Math.atan2(Math.sin(facing + Math.PI - yaw), Math.cos(facing + Math.PI - yaw));
      if (!handsOff && look.id === null && Math.abs(off) < 2.5) yaw += off * dt * 1.05;
    }
    if (b.y < -7) {
      sfx.fall();
      carried = { t: 0, from: new THREE.Vector3(b.x, b.y, b.z) };
      rescue.visible = true;
    }
    return speed / 6.8;
  }

  function ride(dt) { // a cloud brings you back
    carried.t = Math.min(1, carried.t + dt / 1.5);
    const k = carried.t * carried.t * (3 - 2 * carried.t);
    b.x = carried.from.x + (safe.x - carried.from.x) * k;
    b.z = carried.from.z + (safe.z - carried.from.z) * k;
    b.y = carried.from.y + (safe.y + 0.6 - carried.from.y) * k + Math.sin(k * Math.PI) * 3.4;
    b.vx = b.vy = b.vz = 0;
    rescue.position.set(b.x, b.y - 0.35, b.z);
    if (carried.t === 1) {
      carried = null; rescue.visible = false;
      burst(b.x, b.y - 0.3, b.z, 12, '#ffffff', 2.4);
    }
  }

  function frame(now) {
    adapt(now);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    const t = clock;
    music();

    steps.forEach((s) => {
      s.dip = damp(s.dip, b.on === s.solid && b.grounded ? 0.14 : 0, 8, dt);
      const y = s.y + (calm ? 0 : Math.sin(t * 1.1 + s.i * 1.3) * 0.1) - s.dip;
      s.g.position.y = s.solid.top = y;
      s.solid.bottom = y - 0.6;
    });
    let speed = 0;
    if (carried) ride(dt); else if (mode !== 'menu') speed = control(dt);

    pup.root.position.set(b.x, b.y, b.z);
    if (mode === 'talk') facing += Math.atan2(Math.sin(Math.atan2(3.4 - b.x, -27 - b.z) - facing), Math.cos(Math.atan2(3.4 - b.x, -27 - b.z) - facing)) * Math.min(1, dt * 8);
    pup.root.rotation.y = facing;
    pup.tick(t, dt, Math.min(1, speed), b.grounded || !!carried, b.vy);
    const floor = groundAt(solids, b.x, b.y, b.z).top;
    shade.visible = floor > -50 && !carried;
    shade.position.set(b.x, floor + 0.03, b.z);
    shade.scale.setScalar(clamp(1 - (b.y - floor) * 0.12, 0.35, 1));

    // Stars and berries
    const reach = (g, r) => Math.hypot(g.position.x - b.x, g.position.y - (b.y + 0.6), g.position.z - b.z) < r;
    stars.forEach((s) => {
      if (!s.g.visible) return;
      s.g.rotation.y = t * 1.6 + s.i;
      if (!s.got) {
        s.g.position.y = s.y + Math.sin(t * 2 + s.i) * 0.12;
        if (mode === 'play' && !carried && reach(s.g, 1.15)) collect(s);
      } else { // off it goes, back to the sky
        s.got += dt;
        s.g.rotation.y = t * 14;
        s.g.position.y += dt * (3 + s.got * 26);
        s.g.scale.setScalar(Math.max(0.01, 1.25 - s.got * 0.6));
        if (s.got > 1.7) s.g.visible = false;
      }
    });
    berries.forEach((f) => {
      if (!f.g.visible) return;
      f.g.rotation.y = t; f.g.position.y = f.y + Math.sin(t * 2.4 + f.g.position.x) * 0.07;
      if (mode === 'play' && !carried && reach(f.g, 1.05)) {
        f.g.visible = false; basket++;
        $('#berries b').textContent = basket;
        pop($('#berries')); sfx.berry();
        burst(f.g.position.x, f.g.position.y, f.g.position.z, 8, '#ff9dbb', 2);
        if (basket === 3) tip('That is all of them! Take them back to Mochi.');
      }
    });

    // Mochi watches you go by
    const look2 = Math.atan2(b.x - 3.4, b.z + 27), closeBy = Math.hypot(b.x - 3.4, b.z + 27) < 9;
    const goal = closeBy ? look2 : -0.4;
    mochi.root.rotation.y += Math.atan2(Math.sin(goal - mochi.root.rotation.y), Math.cos(goal - mochi.root.rotation.y)) * Math.min(1, dt * 5);
    mochi.tick(t, t < happyUntil && !calm);

    // The cottage opens up when you come near
    const by = Math.abs(b.x) < 5 && b.z < -27.5 && b.z > -40 && b.y < 3 ? 1 : 0;
    const swing = damp(doors, by, 4, dt);
    if (Math.abs(swing - doors) > 0.0004) { doors = swing; cottage.open(doors); redraw = 2; }
    cottage.type(doors > 0.5 ? (cottage.typed = (cottage.typed ?? 0) + dt * 14) : 1);
    cottage.tick(t);
    bouncers.forEach((c) => {
      c.squish = damp(c.squish, 0, 5, dt);
      const k = c.squish * Math.cos(c.squish * 14);
      c.g.scale.set(1 + k * 0.18, 1 - k * 0.3, 1 + k * 0.18);
    });
    gate.sign.rotation.x = Math.sin(t * 1.1) * 0.05;
    far.forEach((f) => { f.holder.position.y = f.y + Math.sin(t * 0.4 + f.i * 2) * 0.35; });
    lanterns.tick(t, dt);

    // Camera
    const upright = camera.aspect < 1;
    if (mode === 'menu') {
      const a = calm ? 0.3 : Math.sin(t * 0.12) * 0.45;
      eye.set(Math.sin(a) * 21, 6.2, Math.cos(a) * 21);
      aim.set(0, upright ? 3.2 : 4.4, 0);
    } else {
      // Look at the ground you came from while jumping, so the view stays steady
      gaze = damp(gaze, b.y, b.grounded || b.y < gaze || b.y > gaze + 2.2 ? 7 : 1.2, dt);
      const talking = mode === 'talk', won = mode === 'won';
      let away = talking ? 5.4 : won ? 12 : upright ? 9.5 : 8.2;
      const tilt = won ? 0.02 : talking ? 0.3 : pitch;
      want.set(b.x, gaze + 1.3, b.z);
      const dir = spot.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)).clone();
      // Come closer rather than end up behind a wall or under the roof
      for (let d = 1.5; d < away; d += 0.35) {
        const x = want.x + dir.x * d, y = want.y + dir.y * d, z = want.z + dir.z * d;
        const inRoof = Math.abs(x) < 3.5 && Math.abs(z + 36.5) < 2.8 && y > 3 && y < 6.3 - Math.abs(x) * 0.833 && b.y < 3;
        if (inRoof || solids.some((s) => s.wall && y < s.top && Math.abs(x - s.x) < s.hw + 0.3 && Math.abs(z - s.z) < s.hd + 0.3)) { away = Math.max(2.4, d - 0.4); break; }
      }
      near = damp(near, away, away < near ? 12 : 3, dt);
      const follow = 1 - Math.exp(-10 * dt);
      aim.lerp(want, carried ? follow * 0.5 : follow);
      if (won) aim.y += 0.35;
      want.copy(aim).addScaledVector(dir, near);
      eye.lerp(want, 1 - Math.exp(-9 * dt));
      eye.y = Math.max(eye.y, groundAt(solids, eye.x, Math.min(eye.y, 1), eye.z).top + 0.5);
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.updateMatrixWorld();

    // Trees duck out of the way when they block the view
    const gap = eye.distanceTo(aim);
    ray.origin.copy(eye); ray.direction.copy(aim).sub(eye).normalize();
    trees.forEach((f) => {
      let hide = false;
      if (mode !== 'menu') {
        canopy.set(f.x, 2.9 * f.s, f.z);
        ray.closestPointToPoint(canopy, hitAt);
        hide = hitAt.distanceTo(canopy) < 1.7 * f.s && hitAt.distanceTo(eye) < gap - 0.4;
      }
      const size = damp(f.size, hide ? 0.22 : 1, 9, dt);
      if (Math.abs(size - f.size) > 0.0005) { f.size = size; f.g.scale.setScalar(f.s * size); redraw = 2; }
    });

    // Light
    sky.tick(t, dt, camera);
    const glowUp = sky.bright;
    ambient.intensity = 1.9 + glowUp * 0.55;
    sun.intensity = 1.6 + glowUp * 0.5;
    scene.fog.color.setRGB(0.6 + glowUp * 0.12, 0.44 - glowUp * 0.05, 0.68);
    flies.forEach((f, i) => {
      o.position.set(f.x + Math.sin(t * 0.7 + f.w) * 0.9, f.y + Math.sin(t * 1.3 + f.w * 2) * 0.35, f.z + Math.cos(t * 0.6 + f.w) * 0.9);
      o.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 1.5 + f.w)));
      o.updateMatrix();
      lights.setMatrixAt(i, o.matrix);
    });
    lights.instanceMatrix.needsUpdate = true;
    bits.forEach((p, i) => {
      if (p.life <= 0 && !p.dirty) return;
      p.life -= dt * 1.7; p.dirty = p.life > 0;
      p.v.y -= dt * 4;
      p.p.addScaledVector(p.v, dt);
      o.position.copy(p.p);
      o.scale.setScalar(Math.max(0.0001, p.life) * p.s);
      o.updateMatrix();
      bitMesh.setMatrixAt(i, o.matrix);
      bitMesh.instanceMatrix.needsUpdate = true;
    });

    // Words over the world
    if (tipTimer > 0 && (tipTimer -= dt) <= 0) $('#tip').classList.remove('on');
    const bubble = $('#bubble'), close = nearMochi(), asking = quest === 'new' || (quest === 'looking' && basket === 3);
    const words = close ? (document.body.classList.contains('touch') ? 'Tap Talk' : 'Press E to talk') : '!';
    if (bubble.textContent !== words) bubble.textContent = words;
    bubble.classList.toggle('ask', !close);
    const seen = place(bubble, 3.4, 2.75, -27);
    bubble.classList.toggle('on', mode === 'play' && seen && (close || (asking && Math.hypot(b.x - 3.4, b.z + 27) < 26)));
    const action = close && mode === 'play' ? 'Talk' : 'Bark';
    if ($('#act').textContent !== action) $('#act').textContent = action;
    woofTimer -= dt;
    $('#woof').classList.toggle('on', woofTimer > 0);
    if (woofTimer > -0.3) place($('#woof'), b.x, b.y + 1.7, b.z);

    if (redraw > 0) { renderer.shadowMap.needsUpdate = true; redraw--; }
    renderer.render(scene, camera);
  }

  if (import.meta.env.DEV) window.__game = { b, stars, berries, renderer, solids, get mode() { return mode; }, get found() { return found; }, get quest() { return quest; }, get yaw() { return yaw; }, set yaw(v) { yaw = v; } };
  $('#play').disabled = false;
  $('#play').textContent = 'Play';
  renderer.setAnimationLoop(frame);
}
