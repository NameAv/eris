// The 3D town of Emberlight and Eris herself, drawn with three.js. Neon red on dark,
// like her app: glowing signs, warm windows, a lake, and a sky that turns from a red dusk
// to a starry night with the town's own clock.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { PLACES, PLACE, HUB } from "./world.js";

const RED = 0xff2236, GLOW = 0xff5b68, GOLD = 0xffb04a, SKIN = 0xffe4e1;

// a tiny deterministic random, so the trees grow in the same spots for everyone
function rng(seed) { return () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: true, ...o });
const glow = (color, strength = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), toneMapped: false });

function box(w, h, d, m) { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.y = h / 2; return g; }

function sign(text, w = 6) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const x = c.getContext("2d");
  x.font = "700 64px 'Saira Condensed', 'Bahnschrift', 'Arial Narrow', sans-serif";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.shadowColor = "#ff2236"; x.shadowBlur = 18;
  x.fillStyle = "#ff5b68"; x.fillText(text, 256, 66);
  x.shadowBlur = 0; x.fillStyle = "#ffe4e1"; x.globalAlpha = 0.85; x.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m);
}

function roof(w, d, h, m) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.4, 0); s.lineTo(0, h); s.lineTo(w / 2 + 0.4, 0); s.lineTo(-w / 2 - 0.4, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.8, bevelEnabled: false });
  g.translate(0, 0, -(d + 0.8) / 2);
  return new THREE.Mesh(g, m);
}

function windows(group, w, h, d, rows, cols, lit) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), lit);
    win.position.set((c - (cols - 1) / 2) * (w / cols), 1.6 + r * (h - 1.5) / Math.max(1, rows), d / 2 + 0.02);
    group.add(win);
  }
}

// ---------- the buildings ----------

function buildPlace(p, M) {
  const g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  g.rotation.y = Math.atan2(p.door[0] - p.x, p.door[1] - p.z);
  const add = (o, x = 0, y = 0, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; g.add(o); return o; };
  switch (p.id) {
    case "home": {
      add(box(7, 4.2, 6, M.wallRed));
      add(roof(7, 6, 2.6, M.roof), 0, 4.2);
      add(box(0.9, 2.2, 0.9, M.roof), 2, 5.2, -1);
      windows(g, 7, 4, 6, 1, 2, M.window);
      const round = add(new THREE.Mesh(new THREE.CircleGeometry(0.8, 20), M.window), 0, 5.2, 3.42);
      round.userData.round = true;
      add(box(1.2, 2.1, 0.1, M.door), 0, 0, 3.02);
      add(sign("THE RED HOUSE", 4), 0, 3.6, 3.08);
      break;
    }
    case "plaza": {
      add(new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.8, 24), M.stone), 0, 0.4);
      add(new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.1, 24), M.water), 0, 0.82);
      add(new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.07, 6, 48).rotateX(Math.PI / 2), glow(RED, 2.2)), 0, 0.86);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 2.6, 10), M.stone), 0, 1.3);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), glow(GLOW, 1.8)), 0, 2.9);
      for (const a of [0.6, 2.2, 3.8, 5.4]) {
        const b = add(box(2.4, 0.5, 0.7, M.wood), Math.sin(a) * 7.5, 0, Math.cos(a) * 7.5);
        b.rotation.y = a;
      }
      // the bell tower
      const tw = add(new THREE.Group(), -8, 0, -6);
      tw.add(box(1.6, 7, 1.6, M.stone));
      const top = roof(1.8, 1.8, 1.4, M.roof); top.position.y = 7.4; tw.add(top);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 12, 1, true), mat(GOLD, { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }));
      bell.position.y = 6.6; tw.add(bell); g.userData.bell = bell;
      break;
    }
    case "cafe": {
      add(box(9, 4.5, 7, M.wallDark));
      add(box(9.4, 0.4, 7.4, M.roof), 0, 4.5);
      windows(g, 9, 4, 7, 1, 3, M.window);
      const awn = add(new THREE.Mesh(new THREE.BoxGeometry(9, 0.15, 1.8), mat(0x7a0d17)), 0, 3.3, 4.3);
      awn.rotation.x = 0.3;
      add(new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.06, 0.06), glow(RED, 2.4)), 0, 3.0, 5.2);
      add(sign("EMBER CAFÉ", 6), 0, 5.6, 3.6);
      add(box(1.2, 2.2, 0.1, M.door), 3.2, 0, 3.52);
      break;
    }
    case "library": {
      add(box(10, 8, 8, M.wallDark));
      add(roof(10, 8, 3, M.roof), 0, 8);
      for (const x of [-3.6, -1.2, 1.2, 3.6]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6, 10), M.stone), x, 3, 4.5);
      add(box(10.6, 0.5, 2, M.stone), 0, 6, 4.3);
      windows(g, 10, 7, 8, 2, 4, M.window);
      add(sign("QUIET STACKS", 6), 0, 7, 5.35);
      add(box(1.6, 2.6, 0.1, M.door), 0, 0, 4.02);
      break;
    }
    case "glasshouse": {
      const glass = mat(0x3a1820, { transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.2 });
      add(box(10, 4, 7, glass));
      add(roof(10, 7, 2.5, glass), 0, 4);
      add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(10, 4, 7)), new THREE.LineBasicMaterial({ color: new THREE.Color(RED).multiplyScalar(1.6), toneMapped: false })), 0, 2);
      const r = rng(7);
      for (let i = 0; i < 14; i++) {
        const h = 1 + r() * 2.4;
        const plant = add(new THREE.Mesh(new THREE.ConeGeometry(0.4 + r() * 0.5, h, 6), mat(0x2f7d4f, { emissive: 0x0d3320 })), (r() - 0.5) * 8.5, h / 2, (r() - 0.5) * 5.5);
        plant.rotation.y = r() * 3;
      }
      add(sign("THE GLASSHOUSE", 5), 0, 7.2, 3.6);
      break;
    }
    case "observatory": {
      add(new THREE.Mesh(new THREE.ConeGeometry(16, 7, 10), mat(0x1c0a0c)), 0, 3.5 - 0.3, -2);
      const base = add(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 3.5, 16), M.wallDark), 0, 6.7 + 1.75);
      base.userData.top = true;
      add(new THREE.Mesh(new THREE.SphereGeometry(3.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8a8f99, { metalness: 0.6, roughness: 0.35 })), 0, 10.2);
      const slit = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 3.4), glow(GLOW, 1.6)), 0, 12.6, 0.6);
      slit.rotation.x = -0.6;
      const scope = add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.2, 10), mat(GOLD, { metalness: 0.8, roughness: 0.25 })), 0, 12.4, 1.8);
      scope.rotation.x = 0.9;
      add(sign("OBSERVATORY", 4.5), 0, 7.6, 3.5);
      break;
    }
    case "pier": {
      for (let i = 0; i < 9; i++) add(box(3, 0.3, 1.3, M.wood), 0, 0.5, 4 - i * 1.4);
      for (let i = 0; i < 4; i++) for (const s of [-1.6, 1.6]) {
        add(box(0.25, 1.8, 0.25, M.wood), s, 0, 3 - i * 3.6);
        add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glow(GOLD, 2.2)), s, 2.0, 3 - i * 3.6);
      }
      const boat = add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 3.2, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), M.wood), 2.8, 0.15, -6);
      boat.rotation.x = Math.PI; g.userData.boat = boat;
      add(sign("LANTERN PIER", 4), 0, 3.0, 4.6);
      break;
    }
    case "arcade": {
      add(box(8, 4.6, 6.5, M.wallDark));
      add(box(8.4, 0.4, 6.9, M.roof), 0, 4.6);
      for (let i = 0; i < 4; i++) add(new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.07, 0.07), glow(i % 2 ? GLOW : RED, 2.4)), 0, 0.6 + i * 0.9, 3.3);
      for (const x of [-2.5, 0, 2.5]) add(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), glow(x ? 0x5bd1ff : GOLD, 1.3)), x, 2.1, 3.27);
      add(sign("STATIC ARCADE", 5.5), 0, 5.6, 3.3);
      break;
    }
  }
  // an invisible box to tap
  const hit = new THREE.Mesh(new THREE.BoxGeometry(p.id === "observatory" ? 10 : 11, 9, 9), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = p.id === "observatory" ? 9 : 4.5;
  hit.userData.place = p.id;
  g.add(hit);
  g.userData.hit = hit;
  return g;
}

// ---------- Eris ----------

function buildEris() {
  const e = new THREE.Group();
  const coat = mat(0x1a0d10, { roughness: 0.7 });
  const trim = glow(RED, 2.2);
  const skin = mat(SKIN, { roughness: 0.6 });
  const hairM = mat(0xd4142a, { emissive: 0x3d0910, roughness: 0.5 });

  const body = new THREE.Group(); body.position.y = 0.72; e.add(body);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 0.75, 10), coat); torso.position.y = 0.3; body.add(torso);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 6, 20).rotateX(Math.PI / 2), trim); hem.position.y = -0.07; body.add(hem);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 6, 16).rotateX(Math.PI / 2), trim); collar.position.y = 0.66; body.add(collar);

  const head = new THREE.Group(); head.position.y = 0.95; body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), skin));
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairM);
  hair.position.set(0, 0.03, -0.03); hair.rotation.x = -0.35; head.add(hair);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.3, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: 0xd4142a, emissive: 0x3d0910, side: THREE.DoubleSide, flatShading: true }));
  back.position.y = -0.08; back.rotation.y = Math.PI; head.add(back);
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a0306 }));
    eye.position.set(s * 0.09, 0.01, 0.23); head.add(eye); eyes.push(eye);
  }

  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.25, 0.6, 0); body.add(pivot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.42, 4, 8), coat); arm.position.y = -0.27; pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), skin); hand.position.y = -0.52; pivot.add(hand);
    arms.push(pivot);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.11, 0.72, 0); e.add(pivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.5, 4, 8), mat(0x0d0608)); leg.position.y = -0.36; pivot.add(leg);
    legs.push(pivot);
  }
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.2), mat(0x7a0d17)); book.visible = false;
  book.position.set(0, 0.35, 0.32); book.rotation.x = -0.9; body.add(book);

  // her golden apple, which follows her around like a small moon
  const apple = new THREE.Group();
  apple.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x8a5200, metalness: 0.8, roughness: 0.25 })));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.07), mat(0x3a2410)); stem.position.y = 0.13; apple.add(stem);
  e.add(apple);

  const light = new THREE.PointLight(GLOW, 6, 9, 1.6); light.position.y = 1.8; e.add(light);
  e.userData = { body, head, eyes, arms, legs, book, apple, light };
  e.scale.setScalar(2.1);
  return e;
}

// ---------- the scene ----------

export function createTown(canvas, { onPick } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 600);
  camera.position.set(-24, 22, 32);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.45; controls.minDistance = 8; controls.maxDistance = 160;
  controls.target.set(0, 0, 0);

  const M = {
    wallRed: mat(0x7a1822), wallDark: mat(0x4a2a30), roof: mat(0x24100f), stone: mat(0x5d5056), wood: mat(0x6a4030),
    door: mat(0x120507), water: mat(0x2a0b12, { roughness: 0.15, metalness: 0.6, emissive: 0x1a0207 }),
    window: new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD), toneMapped: false }),
  };

  const sky = new THREE.Color();
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 90, 330);
  const hemi = new THREE.HemisphereLight(0xffd0c8, 0x200608, 0.8); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb08a, 1.2); sun.position.set(-50, 80, 30); scene.add(sun);
  const moon = new THREE.DirectionalLight(0x9fa8ff, 0); moon.position.set(60, 90, -40); scene.add(moon);
  const dayHemi = new THREE.Color(0xffd0c8), nightHemi = new THREE.Color(0x8a7aa8);

  // ground, lake and roads
  const ground = new THREE.Mesh(new THREE.CircleGeometry(260, 48).rotateX(-Math.PI / 2), mat(0x2a1f25)); scene.add(ground);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(34, 40).rotateX(-Math.PI / 2), M.water);
  lake.position.set(66, 0.05, -62); scene.add(lake);
  const roadM = mat(0x0e0608), lineM = glow(RED, 1.6);
  const hub = PLACE[HUB].door;
  for (const p of PLACES) if (p.id !== HUB) {
    const [x1, z1] = hub, [x2, z2] = p.door, len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1);
    const road = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, len + 3), roadM);
    road.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2); road.rotation.y = a; scene.add(road);
    for (const s of [-1.55, 1.55]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, len + 3), lineM);
      edge.position.set((x1 + x2) / 2 + Math.cos(a) * s, 0.04, (z1 + z2) / 2 - Math.sin(a) * s); edge.rotation.y = a; scene.add(edge);
    }
    for (let d = 6; d < len - 4; d += 12) {   // lamp posts
      const lx = x1 + Math.sin(a) * d + Math.cos(a) * 2.4, lz = z1 + Math.cos(a) * d - Math.sin(a) * 2.4;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6), M.roof); post.position.set(lx, 1.7, lz); scene.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), M.window); bulb.position.set(lx, 3.5, lz); scene.add(bulb);
    }
  }

  // trees, kept off the roads and buildings
  const r = rng(42), trunkM = mat(0x3a1e14), leafM = mat(0x3d1a26);
  const clear = (x, z) => PLACES.every(p => Math.hypot(p.x - x, p.z - z) > 13) && Math.hypot(x - 66, z + 62) > 37 && Math.hypot(x, z) > 14;
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2, d = 18 + r() * 110, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!clear(x, z)) continue;
    const t = new THREE.Group(), h = 2.5 + r() * 4;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h * 0.4, 5), trunkM); trunk.position.y = h * 0.2; t.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.9 + r() * 1.3, h, 6), leafM); crown.position.y = h * 0.4 + h / 2 - 0.2; t.add(crown);
    t.position.set(x, 0, z); t.rotation.y = r() * 6; scene.add(t);
  }

  // stars
  const starG = new THREE.BufferGeometry(), pos = [];
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, el = 0.08 + r() * 1.4, R = 400;
    pos.push(Math.cos(a) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(a) * Math.cos(el) * R);
  }
  starG.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const starM = new THREE.PointsMaterial({ color: 0xffe4e1, size: 1.6, sizeAttenuation: false, transparent: true, fog: false });
  scene.add(new THREE.Points(starG, starM));

  const places = {}, hits = [];
  for (const p of PLACES) { const g = buildPlace(p, M); places[p.id] = g; hits.push(g.userData.hit); scene.add(g); }

  // little glowing markers above places where something's waiting for her
  const markers = {};
  for (const p of PLACES) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), glow(GOLD, 2)); m.visible = false;
    m.position.set(p.x, p.id === "observatory" ? 17 : p.id === "library" ? 13 : 10, p.z); scene.add(m); markers[p.id] = m;
  }
  const zzz = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 6, 16), glow(GLOW, 2)); scene.add(zzz);

  const eris = buildEris(); scene.add(eris);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.9, 0.5, 0.62);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    camera.aspect = w / h; camera.fov = w / h < 0.8 ? 60 : 45; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  // tapping a building picks it
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null;
  canvas.addEventListener("pointerdown", e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const b = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(hits, false)[0];
    if (hit) onPick?.(hit.object.userData.place);
  });

  let following = true, focusOn = null;
  controls.addEventListener("start", () => { following = false; focusOn = null; });
  const target = new THREE.Vector3(), tmp = new THREE.Vector3(), orbit = new THREE.Spherical();
  let state = null;

  function nightness(hour) {
    // 0 in the day, 1 at night, with a long red dusk and dawn
    const h = ((hour % 24) + 24) % 24;
    if (h >= 8 && h < 17) return 0;
    if (h >= 21 || h < 5) return 1;
    return h >= 17 ? (h - 17) / 4 : 1 - (h - 5) / 3;
  }

  function frame(t, { pos, hour, now }) {
    const n = nightness(hour);
    sky.setRGB(0.78 - 0.72 * n, 0.40 - 0.38 * n, 0.40 - 0.35 * n);
    scene.fog.color.copy(sky);
    hemi.color.lerpColors(dayHemi, nightHemi, n);
    hemi.intensity = 1.5 - 0.85 * n;
    sun.intensity = 2.0 * (1 - n);
    moon.intensity = 0.9 * n;
    starM.opacity = Math.max(0, n * 1.1 - 0.1);
    M.window.color.setRGB(1, 0.69, 0.29).multiplyScalar(0.5 + 1.3 * n);
    bloom.strength = 0.55 + 0.6 * n;

    const s = state;
    const u = eris.userData;
    const asleep = s?.asleep;
    eris.visible = !!s && !asleep;
    zzz.visible = !!asleep;
    if (asleep) {
      zzz.position.set(PLACE.home.x, 9 + Math.sin(t * 1.5) * 0.6, PLACE.home.z);
      zzz.rotation.y = t; zzz.scale.setScalar(0.8 + 0.2 * Math.sin(t * 2));
    }
    if (s && pos) {
      const [x, z, heading] = pos;
      const walking = !!s.walk && now < s.walk.end;
      eris.position.set(x, 0, z);
      const turn = walking ? heading : heading + Math.PI;     // at a place she faces out, towards the town
      eris.rotation.y += (((turn - eris.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * 0.1;
      pose(u, walking ? "walk" : s.pose, t);
      u.apple.position.set(Math.cos(t * 1.3) * 0.7, 1.9 + Math.sin(t * 2.1) * 0.12, Math.sin(t * 1.3) * 0.7);
      u.apple.rotation.y = t * 2;
      u.light.intensity = 3 + 5 * n;
    }
    for (const p of PLACES) {
      const m = markers[p.id], waiting = s?.waiting?.[p.id];
      m.visible = !!waiting;
      if (waiting) { m.rotation.y = t * 1.5; m.position.y += Math.sin(t * 3 + p.x) * 0.01; }
    }
    const bell = places.plaza.userData.bell; bell.rotation.z = Math.sin(t * 6) * (s?.feed?.at(-1)?.text?.includes("bell") ? 0.25 : 0);
    const boat = places.pier.userData.boat; boat.position.y = 0.15 + Math.sin(t * 1.2) * 0.05;

    // the camera follows her gently, unless you've taken over
    if (focusOn) target.set(PLACE[focusOn].x, 2, PLACE[focusOn].z);
    else if (following && s) target.copy(eris.visible ? eris.position : tmp.set(PLACE.home.x, 2, PLACE.home.z));
    if (focusOn || following) {
      tmp.subVectors(target, controls.target).multiplyScalar(0.05);
      controls.target.add(tmp); camera.position.add(tmp);
      // swing round to the front of the place, so the building never hides her
      const at = focusOn || (s && !s.walk ? (s.asleep ? "home" : s.place) : null);
      if (at) {
        const p = PLACE[at], want = Math.atan2(p.door[0] - p.x, p.door[1] - p.z) + 0.5;
        orbit.setFromVector3(tmp.subVectors(camera.position, controls.target));
        orbit.theta += ((((want - orbit.theta) + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * 0.03;
        camera.position.copy(controls.target).add(tmp.setFromSpherical(orbit));
      }
    }
    controls.update();
    composer.render();
  }

  return {
    setState(s) { state = s; },
    frame,
    follow() { following = true; focusOn = null; },
    focus(id) { focusOn = id; following = false; },
    get following() { return following && !focusOn; },
    headOnScreen() {
      if (!eris.visible) {
        tmp.set(PLACE.home.x, 8, PLACE.home.z);
      } else {
        tmp.copy(eris.position); tmp.y += 3.4;
      }
      tmp.project(camera);
      return { x: (tmp.x + 1) / 2 * canvas.clientWidth, y: (1 - tmp.y) / 2 * canvas.clientHeight, behind: tmp.z > 1 };
    },
  };
}

function pose(u, p, t) {
  const { body, head, eyes, arms, legs, book } = u;
  let bob = 0, lean = 0, headX = 0, headY = 0, armL = 0, armR = 0, legL = 0, legR = 0, low = 0, spin = 0;
  book.visible = p === "read";
  switch (p) {
    case "walk": { const w = Math.sin(t * 9); legL = w * 0.6; legR = -w * 0.6; armL = -w * 0.5; armR = w * 0.5; bob = Math.abs(Math.cos(t * 9)) * 0.06; break; }
    case "sit": low = -0.38; legL = legR = -1.3; armL = armR = -0.3; headY = Math.sin(t * 0.4) * 0.3; break;
    case "read": armL = armR = -1.1; headX = 0.35; break;
    case "tend": lean = 0.45; armL = armR = -0.9 + Math.sin(t * 2) * 0.15; headX = 0.3; break;
    case "look_up": headX = -0.55; armR = -0.2; break;
    case "dance": bob = Math.abs(Math.sin(t * 5)) * 0.18; spin = Math.sin(t * 2.5) * 0.6; armL = -2.6 + Math.sin(t * 5) * 0.4; armR = -2.6 - Math.sin(t * 5) * 0.4; legL = Math.sin(t * 5) * 0.3; legR = -legL; break;
    case "wave": armR = -2.7 + Math.sin(t * 8) * 0.35; break;
    case "think": armR = -2.1; headX = 0.15; headY = 0.2; break;
    case "sleep": low = -0.38; legL = legR = -1.3; headX = 0.5; break;
    default: headY = Math.sin(t * 0.5) * 0.35; bob = Math.sin(t * 1.6) * 0.015;
  }
  body.position.y = 0.72 + bob + low; body.rotation.x = lean; body.rotation.y = spin;
  head.rotation.x = headX; head.rotation.y = headY;
  arms[0].rotation.x = armL; arms[1].rotation.x = armR;
  arms[0].rotation.z = -0.12; arms[1].rotation.z = 0.12;
  legs[0].rotation.x = legL; legs[1].rotation.x = legR;
  legs[0].position.y = legs[1].position.y = 0.72 + low + bob;
  const blink = (t % 4.3) < 0.12 ? 0.1 : 1;
  for (const e of eyes) e.scale.y = blink;
}
