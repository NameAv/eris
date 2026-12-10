// The 3D town of Emberlight and Eris herself, drawn with three.js. Neon red on dark,
// like her app: glowing signs, warm windows, a lake in a hollow, a hill with an observatory,
// and a sky that turns from a red dusk to a starry night with the town's own clock.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createSky } from "./sky.js";
import { weatherAt, meteorRate } from "./days.js";
import { PLACES, PLACE, SPOT, HUB, LAKE, PLAZA_RING, PLAZA_EDGE, BELL_TOWER, groundHeight, placeBase, placeAngle, road, boardPose } from "./world.js";

const RED = 0xff2236, GLOW = 0xff5b68, GOLD = 0xffb04a, SKIN = 0xffe4e1;
const SCALE = 1;                       // Eris is life-size (about 1.9 m with her hair): the camera comes close instead

// a tiny deterministic random, so the trees grow in the same spots for everyone
function rng(seed) { return () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: true, ...o });
const glow = (color, strength = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), toneMapped: false });

function box(w, h, d, m) { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.y = h / 2; return g; }

function textTexture(text, { w = 512, h = 128, font = "700 64px", color = "#ff5b68", core = "#ffe4e1", shadow = "#ff2236", bg = null } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  x.font = `${font} 'Saira Condensed', 'Bahnschrift', 'Arial Narrow', sans-serif`;
  x.textAlign = "center"; x.textBaseline = "middle";
  const lines = String(text).split("\n"), lh = h / (lines.length + 0.4);
  lines.forEach((line, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * lh;
    if (shadow) { x.shadowColor = shadow; x.shadowBlur = 18; }
    x.fillStyle = color; x.fillText(line, w / 2, y);
    x.shadowBlur = 0;
    if (core) { x.fillStyle = core; x.globalAlpha = 0.85; x.fillText(line, w / 2, y); x.globalAlpha = 1; }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function sign(text, w = 6) {
  const m = new THREE.MeshBasicMaterial({ map: textTexture(text), transparent: true, toneMapped: false, color: new THREE.Color(1.6, 1.6, 1.6) });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m);
}

function roof(w, d, h, m) {
  const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.4, 0); s.lineTo(0, h); s.lineTo(w / 2 + 0.4, 0); s.lineTo(-w / 2 - 0.4, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.8, bevelEnabled: false });
  g.translate(0, 0, -(d + 0.8) / 2);
  return new THREE.Mesh(g, m);
}

// a simple seat: a slab, legs and a back
function bench(w, m, back = true) {
  const g = new THREE.Group();
  const seat = box(w, 0.08, 0.5, m); seat.position.y = 0.41; g.add(seat);
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) { const l = box(0.08, 0.41, 0.45, m); l.position.x = x; g.add(l); }
  if (back) { const b = box(w, 0.45, 0.06, m); b.position.set(0, 0.5, -0.24); g.add(b); }
  return g;
}

// ---------- her things, as little objects ----------

const PALETTE = [RED, GLOW, GOLD, 0x5bd1ff, 0xff8ad8, 0xffe4e1, 0x7dff9a, 0xb18cff];
const COLOUR_WORDS = { red: RED, crimson: RED, scarlet: RED, pink: 0xff8ad8, rose: 0xff8ad8, orange: 0xff9a3c, gold: GOLD, golden: GOLD, yellow: 0xffd84a,
  green: 0x7dff9a, mint: 0x9dffd0, blue: 0x5bd1ff, teal: 0x3fd8c8, purple: 0xb18cff, violet: 0xb18cff, lilac: 0xc9a8ff,
  white: 0xfff4ee, silver: 0xd8dde6, grey: 0x9a9aa4, gray: 0x9a9aa4, black: 0x2a2228, brown: 0x8a5a3a, copper: 0xd07a45 };
function hashOf(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

/** A small object for one of her things, from its name: a marble looks like a marble, a key
 *  like a key, and anything else comes wrapped. About 15 cm tall, standing on y = 0. */
export function thingMesh(name) {
  const n = String(name).toLowerCase(), h = hashOf(n);
  const has = (...w) => w.some(x => new RegExp(`\\b${x}(s|es)?\\b`).test(n));      // whole words: a teaspoon isn't tea
  // a colour in the name wins: a red marble is red
  const named = Object.entries(COLOUR_WORDS).find(([word]) => has(word));
  const color = named ? named[1] : PALETTE[h % PALETTE.length], other = PALETTE[(h >>> 8) % PALETTE.length];
  const m = (c = color, o = {}) => mat(c, { emissive: new THREE.Color(c).multiplyScalar(0.3), ...o });
  const g = new THREE.Group();
  const put = (geo, material, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  if (has("marble", "ball", "orb", "bead", "pearl", "bubble", "snow globe", "globe")) put(new THREE.SphereGeometry(0.07, 14, 10), m(color, { roughness: 0.15, metalness: 0.3 }), 0, 0.07);
  else if (has("star")) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.045 : 0.1, a = i / 10 * Math.PI * 2; i ? s.lineTo(Math.sin(a) * r, Math.cos(a) * r) : s.moveTo(0, r); }
    put(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), glow(GOLD, 1.4), 0, 0.11, -0.015);
  } else if (has("flower", "rose", "daisy", "tulip", "lily", "petal", "bloom", "blossom", "bouquet", "poppy")) {
    put(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4), mat(0x2f7d4f), 0, 0.08);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; put(new THREE.SphereGeometry(0.025, 6, 5), m(color), Math.sin(a) * 0.03, 0.17, Math.cos(a) * 0.03); }
    put(new THREE.SphereGeometry(0.018, 6, 5), glow(GOLD, 1.3), 0, 0.17, 0);
  } else if (has("key")) {
    const brass = mat(GOLD, { metalness: 0.8, roughness: 0.3, emissive: 0x3a2000 });
    put(new THREE.TorusGeometry(0.035, 0.01, 6, 14), brass, 0, 0.13);
    put(new THREE.BoxGeometry(0.014, 0.1, 0.014), brass, 0, 0.05);
    put(new THREE.BoxGeometry(0.03, 0.012, 0.012), brass, 0.015, 0.02);
  } else if (has("shell", "seashell", "conch", "starfish")) put(new THREE.ConeGeometry(0.06, 0.12, 9).rotateX(-0.4), m(0xffe4e1), 0, 0.06);
  else if (has("heart")) { put(new THREE.SphereGeometry(0.035, 8, 6), m(RED), -0.025, 0.1); put(new THREE.SphereGeometry(0.035, 8, 6), m(RED), 0.025, 0.1); put(new THREE.ConeGeometry(0.058, 0.08, 8).rotateZ(Math.PI), m(RED), 0, 0.055); }
  else if (has("pebble", "stone", "rock")) put(new THREE.SphereGeometry(0.06, 8, 6).scale(1.2, 0.6, 1), mat(0x8a8088), 0, 0.035);
  else if (has("crystal", "gem", "diamond", "jewel", "ring", "amethyst")) put(new THREE.OctahedronGeometry(0.06), glow(color, 1.3), 0, 0.07);
  else if (has("jar", "honey", "jam", "bottle", "potion", "pickle", "marmalade")) {
    put(new THREE.CylinderGeometry(0.045, 0.045, 0.11, 10), m(has("honey", "marmalade") ? GOLD : color, { transparent: true, opacity: 0.85 }), 0, 0.055);
    put(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 10), mat(0x24100f), 0, 0.12);
  } else if (has("spoon", "teaspoon", "fork", "pen", "pencil", "wand", "stick", "brush", "chopstick")) put(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5).rotateZ(1.2), mat(0xc8c8d0, { metalness: 0.7, roughness: 0.3 }), 0, 0.03);
  else if (has("cup", "teacup", "mug", "tea", "coffee")) {
    put(new THREE.CylinderGeometry(0.045, 0.038, 0.09, 10), m(0xf3e6e0), 0, 0.045);
    put(new THREE.TorusGeometry(0.025, 0.008, 5, 10), m(0xf3e6e0), 0.05, 0.05);
  } else if (has("candle", "lantern", "lamp")) {
    put(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), m(0xffe4e1), 0, 0.05);
    put(new THREE.SphereGeometry(0.018, 6, 5).scale(1, 1.6, 1), glow(GOLD, 2.4), 0, 0.125);
  } else if (has("bell")) put(new THREE.ConeGeometry(0.05, 0.09, 10, 1, true), mat(GOLD, { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide, emissive: 0x3a2000 }), 0, 0.05);
  else if (has("book", "notebook", "diary", "journal", "novel", "atlas")) put(new THREE.BoxGeometry(0.12, 0.16, 0.035), m(color), 0, 0.08, 0, 0, 0.12);
  else if (has("letter", "card", "map", "poem", "riddle", "note", "paper", "postcard", "ticket", "drawing")) put(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8).rotateZ(Math.PI / 2), m(0xf3e6d8), 0, 0.02);
  else if (has("scarf", "sock", "hat", "glove", "mitten", "ribbon", "blanket", "yarn", "wool", "jumper")) put(new THREE.TorusGeometry(0.045, 0.025, 6, 14).rotateX(Math.PI / 2), m(color), 0, 0.025);
  else if (has("feather", "leaf")) put(new THREE.ConeGeometry(0.025, 0.17, 6).scale(1, 1, 0.3), m(color), 0, 0.09, 0, 0, 0.3);
  else if (has("apple", "fruit", "cake", "cookie", "biscuit", "sweet", "candy", "chocolate", "tart", "orange", "plum", "cherry")) put(new THREE.SphereGeometry(0.05, 10, 8), m(color), 0, 0.05);
  else if (has("plant", "cactus", "succulent", "seed", "sprout", "bonsai", "fern")) {
    put(new THREE.CylinderGeometry(0.045, 0.035, 0.06, 8), mat(0x8a4a30), 0, 0.03);
    put(new THREE.ConeGeometry(0.04, 0.1, 6), mat(0x2f7d4f, { emissive: 0x0d3320 }), 0, 0.11);
  } else if (has("bear", "plush", "doll", "toy", "cat", "dog", "frog", "duck", "bird", "fox", "rabbit", "bunny", "owl", "mouse", "dragon")) {
    put(new THREE.SphereGeometry(0.05, 8, 6), m(color), 0, 0.05);
    put(new THREE.SphereGeometry(0.035, 8, 6), m(color), 0, 0.12);
    for (const s of [-1, 1]) put(new THREE.SphereGeometry(0.014, 5, 4), m(other), s * 0.025, 0.155);
  } else if (has("umbrella")) {
    put(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 4), mat(0x24100f), 0, 0.08);
    put(new THREE.ConeGeometry(0.08, 0.05, 8), m(color), 0, 0.16);
  } else if (has("button", "coin", "medal", "badge", "token")) put(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 12).rotateX(Math.PI / 2), m(has("coin", "medal") ? GOLD : color), 0, 0.04);
  else if (has("clock", "watch", "compass")) { put(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14).rotateX(Math.PI / 2), mat(GOLD, { metalness: 0.7, roughness: 0.3 }), 0, 0.06); put(new THREE.CircleGeometry(0.04, 14), glow(0xffe4e1, 1.1), 0, 0.06, 0.011); }
  else if (has("kazoo", "whistle", "flute", "harmonica", "music", "trumpet")) put(new THREE.CylinderGeometry(0.015, 0.025, 0.14, 8).rotateZ(Math.PI / 2), mat(GOLD, { metalness: 0.7, roughness: 0.3 }), 0, 0.025);
  else {
    // anything else comes wrapped
    put(new THREE.BoxGeometry(0.11, 0.1, 0.11), m(color), 0, 0.05);
    put(new THREE.BoxGeometry(0.12, 0.02, 0.025), glow(other === color ? GOLD : other, 1.3), 0, 0.1);
    put(new THREE.BoxGeometry(0.025, 0.105, 0.12), glow(other === color ? GOLD : other, 1.3), 0, 0.05);
  }
  if (has("broken", "cracked", "chipped", "wonky", "bent", "lopsided")) g.rotation.z = 0.35;      // it leans a bit
  g.userData.name = name;
  return g;
}

// a noticeboard on a post: her notes go up here, and what she leaves for someone sits at its foot
function noticeboard(M, paperTex) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 6), M.roof); post.position.y = 0.75; g.add(post);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.56, 0.06), M.wood); board.position.y = 1.32; g.add(board);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.2), M.roof); cap.position.y = 1.63; g.add(cap);
  const rim = glow(RED, 1.6);
  for (const [w, h, x, y] of [[0.8, 0.03, 0, 1.59], [0.8, 0.03, 0, 1.05], [0.03, 0.56, -0.4, 1.32], [0.03, 0.56, 0.4, 1.32]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), rim); b.position.set(x, y, 0.035); g.add(b);
  }
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.38), new THREE.MeshBasicMaterial({ map: paperTex, toneMapped: false, color: new THREE.Color(1.15, 1.1, 1.05) }));
  paper.position.set(-0.08, 1.31, 0.066); paper.rotation.z = 0.06; paper.visible = false; g.add(paper);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), glow(GOLD, 1.8)); pin.position.set(0, 0.17, 0.01); paper.add(pin);
  // the crate for things she leaves
  const crate = new THREE.Group(); crate.position.set(0.55, 0, 0.3); crate.visible = false; g.add(crate);
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.32), M.wood); c.position.y = 0.14; crate.add(c);
  const slot = new THREE.Group(); slot.position.y = 0.28; slot.scale.setScalar(1.5); crate.add(slot);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.1; g.add(hit);
  g.userData = { paper, crate, slot, hit };
  return g;
}

// windows: a warm room behind glass, with frames and curtains, so they glow without flooding the screen
const WINDOW_TEX = {};
function windowTexture(kind) {
  if (WINDOW_TEX[kind]) return WINDOW_TEX[kind];
  const [W, H] = kind === "wide" ? [96, 72] : kind === "round" ? [64, 64] : [64, 96];
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  const warm = x.createRadialGradient(W / 2, H * 0.55, 2, W / 2, H * 0.55, Math.max(W, H) * 0.62);
  warm.addColorStop(0, "#fff0cc"); warm.addColorStop(0.45, "#ffd28e"); warm.addColorStop(1, "#c98a4e");
  x.fillStyle = warm; x.fillRect(0, 0, W, H);
  const cloth = "#8e1c2a", fold = "#6c1220", frame = "#2a120e";
  if (kind === "tall") {
    for (const side of [0, 1]) {         // two curtains, tied back
      x.save(); if (side) { x.translate(W, 0); x.scale(-1, 1); }
      x.fillStyle = cloth; x.beginPath(); x.moveTo(0, 0); x.lineTo(19, 0); x.quadraticCurveTo(15, 40, 7, 58); x.quadraticCurveTo(10, 78, 13, H); x.lineTo(0, H); x.closePath(); x.fill();
      x.strokeStyle = fold; x.lineWidth = 1.5;
      for (const f of [4, 9, 14]) { x.beginPath(); x.moveTo(f, 0); x.quadraticCurveTo(f * 0.75, 40, f * 0.4, 58); x.stroke(); }
      x.restore();
    }
    x.fillStyle = frame; x.fillRect(W / 2 - 1.5, 0, 3, H); x.fillRect(0, H * 0.42, W, 3);
  } else if (kind === "wide") {
    x.fillStyle = frame; x.fillRect(W / 3 - 1, 0, 2, H * 0.6); x.fillRect(W * 2 / 3 - 1, 0, 2, H * 0.6);
    x.fillStyle = cloth; x.fillRect(0, H * 0.6, W, H * 0.4);          // a café curtain over the lower half
    x.strokeStyle = fold; x.lineWidth = 1.5;
    for (let f = 5; f < W; f += 7) { x.beginPath(); x.moveTo(f, H * 0.6 + 3); x.lineTo(f + 1, H); x.stroke(); }
    x.fillStyle = "#c89a5a"; x.fillRect(0, H * 0.6 - 1.5, W, 3);      // its brass rod
  } else {
    x.fillStyle = frame; x.fillRect(W / 2 - 1.5, 0, 3, H); x.fillRect(0, H / 2 - 1.5, W, 3);
  }
  x.strokeStyle = frame; x.lineWidth = 5;
  if (kind === "round") { x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 2.5, 0, Math.PI * 2); x.stroke(); }
  else x.strokeRect(2.5, 2.5, W - 5, H - 5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (WINDOW_TEX[kind] = t);
}

// a scrap of paper with a few lines of her handwriting (the words are in the page, not here)
function paperTexture() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 160;
  const x = c.getContext("2d");
  x.fillStyle = "#f3e6d8"; x.fillRect(0, 0, 128, 160);
  x.strokeStyle = "#8a1a26"; x.lineWidth = 3; x.lineCap = "round";
  const r = rng(11);
  for (let i = 0; i < 6; i++) {
    const y = 30 + i * 20, end = i === 5 ? 60 : 100 + r() * 14;
    x.beginPath(); x.moveTo(14, y);
    for (let px = 14; px < end; px += 6) x.lineTo(px, y + Math.sin(px * 0.5 + i) * 2.5 + (r() - 0.5) * 2);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- the buildings and their furniture ----------

function buildPlace(p, M) {
  const g = new THREE.Group();
  g.position.set(p.x, placeBase(p), p.z);
  g.rotation.y = placeAngle(p);
  const add = (o, x = 0, y = 0, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; g.add(o); return o; };
  const lit = [];                       // windows that glow brighter when she's inside
  const win = (w, h, x, y, z, round = false) => {
    const look = M.window.clone();
    look.map = windowTexture(round ? "round" : w > h * 1.1 ? "wide" : "tall");
    const m = add(new THREE.Mesh(round ? new THREE.CircleGeometry(w / 2, 18) : new THREE.PlaneGeometry(w, h), look), x, y, z); lit.push(m); return m;
  };
  switch (p.id) {
    case "home": {
      add(box(7, 4.2, 6, M.wallRed));
      add(roof(7, 6, 2.6, M.roof), 0, 4.2);
      add(box(0.9, 2.2, 0.9, M.roof), 2, 5.2, -1);
      g.userData.chimneyTop = [2, 7.6, -1];
      win(0.9, 1.1, -1.75, 1.9, 3.02); win(0.9, 1.1, 1.75, 1.9, 3.02); win(1.6, 1.6, 0, 5.2, 3.42, true);
      add(box(1.2, 2.1, 0.1, M.door), 0, 0, 3.02);
      add(box(1.6, 0.22, 0.9, M.stone), 0, 0, 3.5);                          // the doorstep
      add(sign("THE RED HOUSE", 4), 0, 3.6, 3.08);
      add(bench(1.6, M.wood), 2.9, 0, 4.4);
      add(box(1.4, 0.35, 0.4, M.wood), -1.75, 1.05, 3.2);                     // the window box
      add(box(1.3, 0.06, 0.32, M.wood), 1.75, 1.29, 3.16);                    // the windowsill, for her favourite things
      g.userData.sill = add(new THREE.Group(), 1.75, 1.35, 3.17);
      const fr = rng(3);
      for (let i = 0; i < 6; i++) add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), i % 2 ? glow(GOLD, 1.2) : glow(RED, 1.4)), -2.3 + i * 0.22, 1.5 + fr() * 0.15, 3.2);
      break;
    }
    case "plaza": {
      add(new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.8, 24), M.stone), 0, 0.4);
      add(new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, 0.1, 24), M.water), 0, 0.82);
      add(new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.07, 6, 48).rotateX(Math.PI / 2), glow(RED, 2.2)), 0, 0.86);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 2.6, 10), M.stone), 0, 1.3);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), glow(GLOW, 1.8)), 0, 2.9);
      g.userData.fountainTop = [0, 3.0, 0];
      for (const a of [0.6, 2.2, 3.8, 5.4]) {
        const b = add(bench(2.4, M.wood), Math.sin(a) * 7.5, 0, Math.cos(a) * 7.5);
        b.rotation.y = a;
      }
      // the paving: a ring path round the fountain and a glowing edge where the roads begin
      const pave = add(new THREE.Mesh(new THREE.CircleGeometry(PLAZA_EDGE, 48).rotateX(-Math.PI / 2), M.paving), 0, 0.03);
      pave.renderOrder = -1;
      add(new THREE.Mesh(new THREE.RingGeometry(PLAZA_RING - 0.7, PLAZA_RING + 0.7, 64).rotateX(-Math.PI / 2), M.path), 0, 0.045);
      add(new THREE.Mesh(new THREE.RingGeometry(PLAZA_EDGE - 0.1, PLAZA_EDGE, 96).rotateX(-Math.PI / 2), glow(RED, 1.6)), 0, 0.06);
      // the bell tower
      const tw = add(new THREE.Group(), BELL_TOWER[0], 0, BELL_TOWER[1]);
      tw.add(box(1.6, 7, 1.6, M.stone));
      const top = roof(1.8, 1.8, 1.4, M.roof); top.position.y = 7.4; tw.add(top);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 12, 1, true), mat(GOLD, { metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }));
      bell.position.y = 6.6; tw.add(bell); g.userData.bell = bell;
      break;
    }
    case "cafe": {
      add(box(9, 4.5, 7, M.wallDark));
      add(box(9.4, 0.4, 7.4, M.roof), 0, 4.5);
      win(1.8, 1.4, -3, 1.9, 3.52); win(1.8, 1.4, 0, 1.9, 3.52);
      const awn = add(new THREE.Mesh(new THREE.BoxGeometry(9, 0.15, 1.8), mat(0x7a0d17)), 0, 3.3, 4.3);
      awn.rotation.x = 0.3;
      add(new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.06, 0.06), glow(RED, 2.4)), 0, 3.0, 5.2);
      add(sign("EMBER CAFÉ", 6), 0, 5.6, 3.6);
      add(box(1.2, 2.2, 0.1, M.door), 3.2, 0, 3.52);
      // the terrace: a table, a chair, a candle and the chalkboard
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 14), M.wood), 3.3, 0.78, 6.3);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.78, 6), M.roof), 3.3, 0.39, 6.3);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), M.bulb), 3.45, 0.88, 6.15);
      const chair = add(bench(0.55, M.wood), 2.4, 0, 6.3); chair.rotation.y = 1.57;
      const board = add(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshBasicMaterial({ map: textTexture("MENU\ncocoa\nmystery tart", { w: 256, h: 320, font: "700 46px", color: "#f3eee8", core: null, shadow: null, bg: "#1c2622" }) })), -3.3, 0.72, 5.6);
      board.rotation.x = -0.18;
      break;
    }
    case "library": {
      add(box(10, 8, 8, M.wallDark));
      add(roof(10, 8, 3, M.roof), 0, 8);
      add(box(6, 0.32, 1.0, M.stone), 0, 0, 4.5);                              // the front steps
      for (const x of [-3.6, -1.2, 1.2, 3.6]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6, 10), M.stone), x, 3, 4.5);
      add(box(10.6, 0.5, 2, M.stone), 0, 6, 4.3);
      for (let r = 0; r < 2; r++) for (const x of [-4.4, -2.4, 2.4, 4.4]) win(0.8, 1.4, x, 1.9 + r * 3.0, 4.02);
      add(sign("QUIET STACKS", 6), 0, 7, 5.35);
      add(box(1.6, 2.6, 0.1, M.door), 0, 0.32, 4.02);
      const b = add(bench(1.8, M.wood), -4.2, 0, 7.2); b.rotation.y = 0.2;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 6), M.roof), -5.5, 1.6, 6.9);  // the reading lamp
      add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), M.bulb), -5.5, 3.25, 6.9);
      break;
    }
    case "glasshouse": {
      const glass = mat(0x3a1820, { transparent: true, opacity: 0.3, roughness: 0.1, metalness: 0.2, depthWrite: false });
      add(box(10, 4, 7, glass));
      add(roof(10, 7, 2.5, glass), 0, 4);
      add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(10, 4, 7)), new THREE.LineBasicMaterial({ color: new THREE.Color(RED).multiplyScalar(1.6), toneMapped: false })), 0, 2);
      const r = rng(7), spots = p.spots.map(s => s.at);
      let planted = 0;
      for (let i = 0; i < 60 && planted < 16; i++) {
        const x = (r() - 0.5) * 8.6, z = (r() - 0.5) * 5.6;
        if (spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 1.3) || (x > 1.4 && x < 3.8 && z < -1.0)) continue;
        const h = 0.8 + r() * 2.4;
        const plant = add(new THREE.Mesh(new THREE.ConeGeometry(0.35 + r() * 0.5, h, 6), mat(0x2f7d4f, { emissive: 0x0d3320 })), x, h / 2, z);
        plant.rotation.y = r() * 3;
        if (r() < 0.4) add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), glow(r() < 0.5 ? GLOW : GOLD, 1.6)), x, h * 0.8, z + 0.2);
        planted++;
      }
      add(box(1.6, 0.9, 0.7, M.wood), 2.6, 0, -1.9);                         // the seed table
      for (let i = 0; i < 4; i++) add(box(0.18, 0.02, 0.26, glow([RED, GOLD, 0x5bd1ff, GLOW][i], 1.1)), 2.0 + i * 0.4, 0.9, -1.85);
      const moth = add(new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), glow(0xfff0e0, 1.4)), 3.9, 2.3, 2.5);
      moth.material.side = THREE.DoubleSide; g.userData.moth = moth;
      add(sign("THE GLASSHOUSE", 5), 0, 7.2, 3.6);
      break;
    }
    case "observatory": {
      add(new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 3.5, 16), M.wallDark), 0, 1.75);
      add(new THREE.Mesh(new THREE.SphereGeometry(3.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8a8f99, { metalness: 0.6, roughness: 0.35 })), 0, 3.5);
      const slit = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 3.4), glow(GLOW, 1.6)), 0, 5.9, 0.6);
      slit.rotation.x = -0.6;
      const scope = add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.2, 10), mat(GOLD, { metalness: 0.8, roughness: 0.25 })), 0, 5.7, 1.8);
      scope.rotation.x = 0.9;
      add(box(1.2, 2.1, 0.1, M.door), -1.6, 0, 3.32);
      win(0.8, 0.8, 1.6, 2.2, 3.36, true);
      add(sign("OBSERVATORY", 4.5), 0, 4.2, 3.6);
      add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshBasicMaterial({ map: textTexture("*  .  +\n.  *  .\n+  .  *", { w: 256, h: 180, font: "700 40px", color: "#ffe9b0", core: null, shadow: "#ffb04a", bg: "#101a33" }) })), 0, 1.55, 3.42);
      // the brass telescope on its tripod, outside
      const tri = add(new THREE.Group(), 3.27, 0, 5.14);
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 5), M.roof);
        const a = i * 2.1; leg.position.set(Math.sin(a) * 0.25, 0.7, Math.cos(a) * 0.25); leg.rotation.set(Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3);
        tri.add(leg);
      }
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.1, 10), mat(GOLD, { metalness: 0.8, roughness: 0.25 }));
      tube.position.set(0, 1.55, 0.15); tube.rotation.x = 0.85; tri.add(tube);
      break;
    }
    case "pier": {
      for (let i = 0; i < 9; i++) add(box(3, 0.3, 1.3, M.wood), 0, 0.5, 4 - i * 1.4);
      for (let i = 0; i < 5; i++) for (const s of [-1.3, 1.3]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 6), M.wood), s, -0.6, 3.6 - i * 2.8);
      for (let i = 0; i < 4; i++) for (const s of [-1.6, 1.6]) {
        add(box(0.25, 2.6, 0.25, M.wood), s, -0.8, 3 - i * 3.6);
        add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glow(GOLD, 2.2)), s, 2.0, 3 - i * 3.6);
      }
      const boat = add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 3.2, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), M.wood), 2.9, -0.1, -5);
      boat.rotation.x = Math.PI; g.userData.boat = boat;
      add(sign("LANTERN PIER", 4), 0, 3.0, 4.6);
      break;
    }
    case "arcade": {
      add(box(8, 4.6, 6.5, M.wallDark));
      add(box(8.4, 0.4, 6.9, M.roof), 0, 4.6);
      for (let i = 0; i < 4; i++) add(new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.07, 0.07), glow(i % 2 ? GLOW : RED, 2.4)), 0, 0.3 + i * 1.15, 3.3);
      const screens = [];
      for (const x of [-0.9, 0.9, 2.7]) screens.push(add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ toneMapped: false })), x, 2.0, 3.27));
      g.userData.screens = screens;
      add(box(1.2, 2.2, 0.1, M.door), -2.9, 0, 3.27);
      add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ map: textTexture("HI-SCORES\nAAA 9999\nERI  ????", { w: 256, h: 160, font: "700 34px", color: "#ffb04a", core: null, shadow: "#ffb04a", bg: "#0b0405" }), toneMapped: false })), -2.9, 2.85, 3.28);
      const claw = add(new THREE.Group(), 3.6, 0, 3.9);                            // the claw machine
      claw.add(box(1.1, 1.0, 1.1, M.roof));
      const glassCase = box(1.1, 0.9, 1.1, mat(0x5bd1ff, { transparent: true, opacity: 0.25, emissive: 0x0a2a3a, depthWrite: false })); glassCase.position.y = 1.45; claw.add(glassCase);
      const cap = box(1.15, 0.12, 1.15, glow(RED, 2)); cap.position.y = 1.9; claw.add(cap);
      for (let i = 0; i < 5; i++) { const toy = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), glow([GOLD, GLOW, 0x5bd1ff][i % 3], 1.1)); toy.position.set(-0.3 + (i % 3) * 0.3, 1.15, -0.2 + Math.floor(i / 3) * 0.35); claw.add(toy); }
      add(sign("STATIC ARCADE", 5.5), 0, 5.6, 3.3);
      break;
    }
  }
  // an invisible box to tap
  const hit = new THREE.Mesh(new THREE.BoxGeometry(11, 9, 11), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 4.5;
  hit.userData.place = p.id;
  g.add(hit);
  g.userData.hit = hit;
  g.userData.lit = lit;
  g.userData.top = p.id === "library" ? 13 : p.id === "pier" ? 4 : 9;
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

  // things she can hold: in front of her (books, gifts) or in her right hand
  const front = new THREE.Group(); front.position.set(0, 0.35, 0.32); body.add(front);
  const hand = new THREE.Group(); hand.position.set(0, -0.58, 0.04); arms[1].add(hand);
  const hold = (parent, obj) => { obj.visible = false; parent.add(obj); return obj; };
  const group = (...parts) => { const gr = new THREE.Group(); for (const [m, x = 0, y = 0, z = 0, rx = 0] of parts) { m.position.set(x, y, z); m.rotation.x = rx; gr.add(m); } return gr; };
  const props = {
    book: hold(front, new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.2), mat(0x7a0d17))),
    journal: hold(front, new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.18), mat(0x2b1b4a, { emissive: 0x120a22 }))),
    gift: hold(front, group([new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), mat(0xd4142a)), 0, 0.05], [new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), glow(GOLD, 1.3)), 0, 0.12], [new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.24), glow(GOLD, 1.3)), 0, 0.05])),
    cup: hold(hand, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 10), mat(0xf3e6e0))),
    watering_can: hold(hand, group([new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10), mat(0x4a7a8c, { metalness: 0.5 })), 0, -0.06], [new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.22, 5), mat(0x4a7a8c)), 0, -0.01, 0.14, 1.0])),
    lantern: hold(hand, group([new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), mat(0x2a1a10)), 0, -0.12], [new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glow(GOLD, 2.4)), 0, -0.12])),
    stone: hold(hand, new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5).scale(1, 0.5, 1), mat(0x8a8088))),
  };

  // her golden apple, which follows her around like a small moon
  const apple = new THREE.Group();
  apple.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0x8a5200, metalness: 0.8, roughness: 0.25 })));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.07), mat(0x3a2410)); stem.position.y = 0.13; apple.add(stem);
  e.add(apple);

  const light = new THREE.PointLight(GLOW, 6, 9, 1.6); light.position.y = 1.8; e.add(light);
  e.userData = { body, head, eyes, arms, legs, props, apple, light };
  e.scale.setScalar(SCALE);
  return e;
}

// ---------- the scene ----------

export function createTown(canvas, { onPick } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 900);
  camera.position.set(-8, 10, 13);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.45; controls.minDistance = 3; controls.maxDistance = 170;
  controls.target.set(0, 0, 0);

  const M = {
    wallRed: mat(0x7a1822), wallDark: mat(0x4a2a30), roof: mat(0x24100f), stone: mat(0x5d5056), wood: mat(0x6a4030),
    door: mat(0x120507), water: mat(0x2a0b12, { roughness: 0.15, metalness: 0.6, emissive: 0x1a0207 }),
    paving: mat(0x3a2b31), path: mat(0x2c1f25),
    window: new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD), toneMapped: false }),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD), toneMapped: false }),
  };

  const sky = new THREE.Color();
  scene.background = sky;
  scene.fog = new THREE.Fog(sky, 110, 420);
  const hemi = new THREE.HemisphereLight(0xffd0c8, 0x200608, 0.8); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb08a, 1.2); sun.position.set(-50, 80, 30); scene.add(sun);
  const moon = new THREE.DirectionalLight(0x9fa8ff, 0); moon.position.set(60, 90, -40); scene.add(moon);
  const dayHemi = new THREE.Color(0xffd0c8), nightHemi = new THREE.Color(0x8a7aa8);

  // ---- the ground, shaped by groundHeight and coloured by height ----
  const groundG = new THREE.PlaneGeometry(760, 760, 190, 190).rotateX(-Math.PI / 2);
  const gp = groundG.attributes.position, colors = [];
  const low = new THREE.Color(0x2a1f25), high = new THREE.Color(0x3b2a33), shore = new THREE.Color(0x1d1418), tint = new THREE.Color();
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), h = groundHeight(x, z);
    gp.setY(i, h);
    tint.copy(low).lerp(high, Math.min(1, Math.max(0, h / 14)));
    if (h < 0.15) tint.lerp(shore, Math.min(1, (0.15 - h) * 2));
    const n = Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.02;
    colors.push(tint.r + n, tint.g + n, tint.b + n);
  }
  groundG.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  groundG.computeVertexNormals();
  const groundM = mat(0xffffff, { vertexColors: true });
  scene.add(new THREE.Mesh(groundG, groundM));
  const lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 6, 48).rotateX(-Math.PI / 2), M.water);
  lake.position.set(LAKE.x, LAKE.water, LAKE.z); scene.add(lake);

  // ---- roads: ribbons that follow the ground, with glowing edges and lamp posts ----
  const roadM = mat(0x0e0608), lineM = glow(RED, 1.6);
  const ribbon = (pts, half, lift, m) => {
    const v = [], idx = [];
    pts.forEach(([x, z, nx, nz], i) => {
      v.push(x - nx * half, groundHeight(x - nx * half, z - nz * half) + lift, z - nz * half, x + nx * half, groundHeight(x + nx * half, z + nz * half) + lift, z + nz * half);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, m); m.side = THREE.DoubleSide; scene.add(mesh); return mesh;
  };
  const lamps = [], roads = PLACES.filter(p => p.id !== HUB).map(road);
  for (const [[x1, z1], [x2, z2]] of roads) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const dx = (x2 - x1) / len, dz = (z2 - z1) / len, nx = dz, nz = -dx;
    const n = Math.ceil(len / 1.5), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n * len; pts.push([x1 + dx * t, z1 + dz * t, nx, nz]); }
    ribbon(pts, 1.6, 0.04, roadM);
    for (const s of [-1.55, 1.55]) ribbon(pts.map(([x, z]) => [x + nx * s, z + nz * s, nx, nz]), 0.06, 0.07, lineM);
    for (let d = 4; d < len - 3; d += 12) lamps.push([x1 + dx * d + nx * 2.4, z1 + dz * d + nz * 2.4]);
  }
  const m4 = new THREE.Matrix4();
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6), M.roof, lamps.length);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), M.bulb, lamps.length);
  lamps.forEach(([x, z], i) => {
    const y = groundHeight(x, z);
    posts.setMatrixAt(i, m4.makeTranslation(x, y + 1.7, z));
    bulbs.setMatrixAt(i, m4.makeTranslation(x, y + 3.5, z));
  });
  scene.add(posts, bulbs);

  // ---- trees, kept off the roads, the buildings and the lake ----
  const r = rng(42);
  const nearRoad = (x, z) => roads.some(([[ax, az], [bx, bz]]) => {
    const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    return Math.hypot(x - ax - vx * t, z - az - vz * t) < 4;
  });
  const clear = (x, z) => PLACES.every(p => Math.hypot(p.x - x, p.z - z) > (p.id === "observatory" ? 11 : 13))
    && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r - 2 && Math.hypot(x, z) > 14 && !nearRoad(x, z);
  const trees = [];
  for (let i = 0; i < 900 && trees.length < 420; i++) {
    const a = r() * Math.PI * 2, d = 16 + Math.pow(r(), 0.8) * 230, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clear(x, z)) trees.push([x, z, 2.5 + r() * 4.5, 0.8 + r() * 1.3, r() * 6]);
  }
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.25, 1, 5), mat(0x3a1e14), trees.length);
  const crownM = mat(0x3d1a26);
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6), crownM, trees.length);
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  trees.forEach(([x, z, h, w, rot], i) => {
    const y = groundHeight(x, z);
    q.setFromAxisAngle(up, rot);
    trunks.setMatrixAt(i, m4.compose(ps.set(x, y + h * 0.2, z), q, sc.set(1, h * 0.4, 1)));
    crowns.setMatrixAt(i, m4.compose(ps.set(x, y + h * 0.4 + h / 2 - 0.2, z), q, sc.set(w, h, w)));
  });
  scene.add(trunks, crowns);

  // ---- stars ----
  const starG = new THREE.BufferGeometry(), pos = [];
  for (let i = 0; i < 1100; i++) {
    const a = r() * Math.PI * 2, el = 0.06 + r() * 1.45, R = 600;
    pos.push(Math.cos(a) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(a) * Math.cos(el) * R);
  }
  starG.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const starM = new THREE.PointsMaterial({ color: 0xffe4e1, size: 1.6, sizeAttenuation: false, transparent: true, fog: false });
  scene.add(new THREE.Points(starG, starM));
  const skyFx = createSky(scene);
  const grey = new THREE.Color();

  // ---- the places ----
  const places = {}, hits = [];
  for (const p of PLACES) { const g = buildPlace(p, M); places[p.id] = g; hits.push(g.userData.hit); scene.add(g); }

  // noticeboards: her notes, and what she's left for someone
  const paperTex = paperTexture(), boards = {};
  for (const p of PLACES) {
    const b = noticeboard(M, paperTex), at = boardPose(p.id);
    b.position.set(at.x, at.y, at.z); b.rotation.y = at.h;
    b.userData.hit.userData.place = p.id; hits.push(b.userData.hit);
    scene.add(b); boards[p.id] = b;
  }

  // her windowsill and the crates by the noticeboards follow what she has
  let decorKey = "";
  const empty = group => { for (const o of [...group.children]) { group.remove(o); o.traverse(x => x.geometry?.dispose()); } };
  function syncDecor(s) {
    const shown = (s.things || []).filter(t => t.at === "sill" || t.at === "left");
    const key = JSON.stringify([shown.map(t => [t.id, t.at, t.place]), (s.notes || []).map(n => n.place)]);
    if (key === decorKey) return;
    decorKey = key;
    const sill = places.home.userData.sill;
    empty(sill);
    const onSill = shown.filter(t => t.at === "sill");
    onSill.forEach((t, i) => { const o = thingMesh(t.name); o.scale.setScalar(1.4); o.position.x = (i - (onSill.length - 1) / 2) * 0.25; o.rotation.y = (hashOf(t.name) % 7 - 3) * 0.12; sill.add(o); });
    for (const p of PLACES) {
      const b = boards[p.id].userData;
      b.paper.visible = (s.notes || []).some(n => n.place === p.id);
      const left = shown.find(t => t.at === "left" && t.place === p.id);
      b.crate.visible = !!left;
      empty(b.slot);
      if (left) b.slot.add(thingMesh(left.name));
    }
  }

  // little glowing markers above places where something's waiting for her
  const markers = {};
  for (const p of PLACES) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.6), glow(GOLD, 2)); m.visible = false;
    scene.add(m); markers[p.id] = m;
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
  let state = null, insideAt = null;

  function nightness(hour) {
    // 0 in the day, 1 at night, with a long red dusk and dawn
    const h = ((hour % 24) + 24) % 24;
    if (h >= 8 && h < 17) return 0;
    if (h >= 21 || h < 5) return 1;
    return h >= 17 ? (h - 17) / 4 : 1 - (h - 5) / 3;
  }

  let lastT = 0, wKey = "", w = weatherAt(0, 12);
  function frame(t, { pos, hour, day }) {
    const dt = Math.min(0.25, Math.max(0, t - lastT)); lastT = t;
    const n = nightness(hour);
    if (Number.isFinite(day) && `${day}:${hour.toFixed(2)}` !== wKey) { wKey = `${day}:${hour.toFixed(2)}`; w = weatherAt(day, hour); }
    const wet = w.kind === "rain" || w.kind === "snow" ? w.strength : 0;
    const murk = Math.min(1, w.cloud * 0.7 + wet * 0.3 + w.fog * 0.6);       // how grey the sky is
    sky.setRGB(0.78 - 0.72 * n, 0.40 - 0.38 * n, 0.40 - 0.35 * n);
    sky.lerp(grey.setRGB(0.5 - 0.44 * n, 0.42 - 0.38 * n, 0.45 - 0.39 * n), murk * 0.75);
    const thick = Math.max(w.fog, wet * 0.45);
    sky.lerp(grey.setRGB(0.62 - 0.46 * n, 0.55 - 0.42 * n, 0.58 - 0.42 * n), w.fog * 0.7);   // fog is a pale haze, even at night
    scene.fog.color.copy(sky);
    scene.fog.near = 110 - 100 * thick; scene.fog.far = 420 - 340 * thick;
    hemi.color.lerpColors(dayHemi, nightHemi, n);
    hemi.intensity = (1.5 - 0.85 * n) * (1 - 0.15 * murk);
    sun.intensity = 2.0 * (1 - n) * (1 - 0.6 * murk);
    moon.intensity = 0.9 * n * (1 - 0.6 * murk);
    starM.opacity = Math.max(0, n * 1.1 - 0.1) * (1 - Math.min(1, w.cloud * 1.1)) * (1 - thick);
    const cover = skyFx.update(t, dt, { n, w, day: Number.isFinite(day) ? day : 0, hour, target: controls.target, meteorRate: Number.isFinite(day) ? meteorRate(day) : 0.12 });
    groundM.emissive.setRGB(0.15, 0.13, 0.15).multiplyScalar(cover * (1 - 0.5 * n));
    crownM.emissive.setRGB(0.12, 0.1, 0.12).multiplyScalar(cover * (1 - 0.5 * n));
    const winBright = 0.48 + 0.62 * n;
    M.window.color.setRGB(1, 0.69, 0.29).multiplyScalar(winBright);
    M.bulb.color.setRGB(1, 0.69, 0.29).multiplyScalar(0.4 + 1.6 * n);
    bloom.strength = 0.55 + 0.45 * n;

    const s = state;
    const u = eris.userData;
    const asleep = !!s?.asleep;
    const inside = !!(s && pos && pos.indoor && !pos.walking);
    insideAt = s && (inside || asleep) ? s.place : null;
    eris.visible = !!s && !inside && !asleep;
    zzz.visible = asleep;
    // the windows of wherever she is inside glow warmer
    for (const p of PLACES) for (const w of places[p.id].userData.lit) w.material.color.setRGB(1, 0.69, 0.29).multiplyScalar(insideAt === p.id ? winBright * 1.3 + 0.4 : winBright);
    if (asleep) {
      zzz.position.set(PLACE.home.x, placeBase(PLACE.home) + 9 + Math.sin(t * 1.5) * 0.6, PLACE.home.z);
      zzz.rotation.y = t; zzz.scale.setScalar(0.8 + 0.2 * Math.sin(t * 2));
    }
    if (s && pos) {
      eris.position.set(pos.x, pos.y, pos.z);
      const d = ((pos.h - eris.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      eris.rotation.y += d * (pos.walking ? 0.2 : 0.08);
      const spot = pos.walking ? null : SPOT[s.spot];
      pose(u, pos.walking ? "walk" : s.pose, t, spot?.seat, s.prop);
      u.apple.position.set(Math.cos(t * 1.3) * 0.7, 1.9 + Math.sin(t * 2.1) * 0.12, Math.sin(t * 1.3) * 0.7);
      u.apple.rotation.y = t * 2;
      u.light.intensity = 3 + 5 * n;
    }
    for (const p of PLACES) {
      const m = markers[p.id], waiting = s?.waiting?.[p.id];
      m.visible = !!waiting;
      if (waiting) { m.rotation.y = t * 1.5; m.position.set(p.x, placeBase(p) + places[p.id].userData.top + 1.5 + Math.sin(t * 3 + p.x) * 0.3, p.z); }
    }
    const bell = places.plaza.userData.bell; bell.rotation.z = Math.sin(t * 6) * (s?.feed?.at(-1)?.text?.includes("bell") ? 0.25 : 0);
    const boat = places.pier.userData.boat; boat.position.y = -0.1 + Math.sin(t * 1.2) * 0.05; boat.rotation.z = Math.sin(t * 0.9) * 0.04;
    const moth = places.glasshouse.userData.moth; moth.position.set(3.9 + Math.sin(t * 1.7) * 0.3, 2.3 + Math.sin(t * 5.3) * 0.15, 2.5 + Math.cos(t * 1.3) * 0.3); moth.scale.x = 0.4 + Math.abs(Math.sin(t * 18)) * 0.6;
    places.arcade.userData.screens.forEach((sc, i) => sc.material.color.setRGB(...(i === 1 ? [1, 0.69, 0.29] : [0.36, 0.82, 1])).multiplyScalar(1 + 0.35 * Math.sin(t * (3 + i) + i)));

    // the camera follows her gently, unless you've taken over
    const at = focusOn || (s ? (s.walk ? null : s.place) : null);
    if (focusOn) target.set(PLACE[focusOn].x, placeBase(PLACE[focusOn]) + 2, PLACE[focusOn].z);
    else if (following && s) {
      if (eris.visible) { target.copy(eris.position); target.y += 1.5; }
      else target.set(PLACE[s.place].x, placeBase(PLACE[s.place]) + 3, PLACE[s.place].z);
    }
    if (focusOn || following) {
      tmp.subVectors(target, controls.target).multiplyScalar(0.05);
      controls.target.add(tmp); camera.position.add(tmp);
      // swing round to the front of the place, so the building never hides her
      if (at) {
        const want = placeAngle(PLACE[at]) + 0.5;
        orbit.setFromVector3(tmp.subVectors(camera.position, controls.target));
        orbit.theta += ((((want - orbit.theta) + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI) * 0.03;
        camera.position.copy(controls.target).add(tmp.setFromSpherical(orbit));
      }
    }
    // never let the camera dip under a hill
    const floor = groundHeight(camera.position.x, camera.position.z) + 2;
    if (camera.position.y < floor) camera.position.y = floor;
    controls.update();
    composer.render();
  }

  return {
    setState(s) { state = s; if (s) syncDecor(s); },
    frame,
    follow() { following = true; focusOn = null; },
    // for screenshots: put the camera somewhere exact (only reachable with ?debug)
    peek(from, to) { following = false; focusOn = null; camera.position.set(...from); controls.target.set(...to); controls.update(); },
    focus(id) { focusOn = id; following = false; },
    get following() { return following && !focusOn; },
    headOnScreen() {
      if (!eris.visible && state) {
        const p = PLACE[insideAt || state.place];
        tmp.set(p.x, placeBase(p) + places[p.id].userData.top - 1, p.z);
      } else {
        tmp.copy(eris.position); tmp.y += 2.25 * SCALE;
      }
      tmp.project(camera);
      return { x: (tmp.x + 1) / 2 * canvas.clientWidth, y: (1 - tmp.y) / 2 * canvas.clientHeight, behind: tmp.z > 1 };
    },
  };
}

function pose(u, p, t, seat, prop) {
  const { body, head, eyes, arms, legs, props } = u;
  let bob = 0, lean = 0, headX = 0, headY = 0, armL = 0, armR = 0, legL = 0, legR = 0, low = 0, spin = 0, armRz = 0.12;
  const seated = p === "sit" || p === "sleep" || (seat != null && (p === "read" || p === "think"));
  if (seated) {
    const hip = ((seat ?? 0) + 0.1) / SCALE;              // hips on the seat
    low = hip - 0.72;
    // feet on the ground if they reach it, otherwise dangling a little forward
    const reach = hip / 0.7;
    legL = legR = reach >= 1 ? -0.3 : -Math.max(0.3, Math.acos(reach));
  }
  switch (p) {
    case "walk": { const w = Math.sin(t * 9); legL = w * 0.6; legR = -w * 0.6; armL = -w * 0.5; armR = w * 0.5; bob = Math.abs(Math.cos(t * 9)) * 0.06; break; }
    case "sit": armL = armR = -0.3; headY = Math.sin(t * 0.4) * 0.3; break;
    case "read": armL = armR = -1.1; headX = 0.35; break;
    case "tend": lean = 0.45; armL = armR = -0.9 + Math.sin(t * 2) * 0.15; headX = 0.3; break;
    case "look_up": headX = -0.55; armR = -0.2; break;
    case "dance": bob = Math.abs(Math.sin(t * 5)) * 0.18; spin = Math.sin(t * 2.5) * 0.6; armL = -2.6 + Math.sin(t * 5) * 0.4; armR = -2.6 - Math.sin(t * 5) * 0.4; legL = Math.sin(t * 5) * 0.3; legR = -legL; break;
    case "wave": armR = -2.7 + Math.sin(t * 8) * 0.35; break;
    case "think": armR = -2.1; headX = 0.15; headY = 0.2; break;
    case "sleep": headX = 0.5; break;
    default: headY = Math.sin(t * 0.5) * 0.35; bob = Math.sin(t * 1.6) * 0.015;
  }
  // what's in her hands changes how she holds them
  for (const [k, m] of Object.entries(props)) m.visible = k === prop && p !== "sleep";
  if (prop === "cup") { const sip = Math.max(0, Math.sin(t * 0.6)); armR = -1.0 - sip * 0.9; if (sip > 0.7) headX = -0.15; }
  if ((prop === "book" || prop === "journal") && p !== "read") { armL = armR = -1.1; headX = 0.35; }
  if (prop === "gift") { armL = armR = -0.9; headX = 0.25; }
  if (prop === "watering_can") { armR = -0.9 + Math.sin(t * 1.5) * 0.2; armRz = 0.05; }
  if (prop === "lantern") armR = p === "tend" ? -1.6 : -0.4;
  if (prop === "stone" && p === "wave") armR = -1.2 - Math.max(0, Math.sin(t * 2.2)) * 1.6;
  body.position.y = 0.72 + bob + low; body.rotation.x = lean; body.rotation.y = spin;
  head.rotation.x = headX; head.rotation.y = headY;
  arms[0].rotation.x = armL; arms[1].rotation.x = armR;
  arms[0].rotation.z = -0.12; arms[1].rotation.z = armRz;
  legs[0].rotation.x = legL; legs[1].rotation.x = legR;
  legs[0].position.y = legs[1].position.y = 0.72 + low + bob;
  const blink = (t % 4.3) < 0.12 ? 0.1 : 1;
  for (const e of eyes) e.scale.y = blink;
}
