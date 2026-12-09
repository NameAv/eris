// The sky over Emberlight and what falls out of it: rain, snow, clouds on the horizon, the moon
// in its real phase, and shooting stars. Everything follows the camera's target, so the weather
// is always where you're looking. town.js owns the lights and the fog; this owns the effects.

import * as THREE from "three";
import { moonPhase, snowCover } from "./days.js";

const RAIN = 1400, SNOW = 1500, BOX = 56, HIGH = 26;

function canvasTexture(size, draw) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// the moon as it looks tonight: the lit part bounded by the terminator, an ellipse
function drawMoon(ctx, size, phase) {
  const c = size / 2, r = size * 0.36;
  ctx.clearRect(0, 0, size, size);
  const halo = ctx.createRadialGradient(c, c, r * 0.9, c, c, size / 2);
  halo.addColorStop(0, "rgba(255,226,210,0.22)"); halo.addColorStop(1, "rgba(255,226,210,0)");
  ctx.fillStyle = halo; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "rgba(120,90,110,0.35)";                 // earthshine on the dark side
  ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.fill();
  const lit = 1 - Math.abs(phase - 0.5) * 2;               // 0 new .. 1 full
  if (lit < 0.02) return;
  ctx.save();
  ctx.translate(c, c);
  if (phase > 0.5) ctx.scale(-1, 1);                       // waning: lit on the left
  const k = Math.cos(2 * Math.PI * phase);                 // terminator: 1 new, -1 full
  ctx.fillStyle = "#fff1dc";
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  ctx.ellipse(0, 0, r * Math.abs(k), r, 0, Math.PI / 2, -Math.PI / 2, k > 0);
  ctx.fill();
  ctx.fillStyle = "rgba(200,170,175,0.35)";                 // a few soft seas
  for (const [x, y, s] of [[0.25, -0.3, 0.22], [0.45, 0.2, 0.16], [0.1, 0.35, 0.12]]) { ctx.beginPath(); ctx.arc(x * r, y * r, s * r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function puff(ctx, size) {
  for (let i = 0; i < 9; i++) {
    const x = size * (0.2 + Math.random() * 0.6), y = size * (0.42 + Math.random() * 0.2), r = size * (0.1 + Math.random() * 0.14);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  }
}

export function createSky(scene) {
  // ---- rain: short streaks ----
  const rainSeed = Float32Array.from({ length: RAIN * 3 }, (_, i) => i % 3 === 1 ? Math.random() * HIGH : (Math.random() - 0.5) * BOX);
  const rainPos = new Float32Array(RAIN * 6);
  const rainG = new THREE.BufferGeometry(); rainG.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainM = new THREE.LineBasicMaterial({ color: 0xd8c8e8, transparent: true, opacity: 0.35, depthWrite: false });
  const rain = new THREE.LineSegments(rainG, rainM); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

  // ---- snow: soft round flakes ----
  const flake = canvasTexture(32, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.5, "rgba(255,255,255,0.6)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, s, s); });
  const snowSeed = Float32Array.from({ length: SNOW * 3 }, (_, i) => i % 3 === 1 ? Math.random() * HIGH : (Math.random() - 0.5) * BOX);
  const snowPos = new Float32Array(SNOW * 3);
  const snowG = new THREE.BufferGeometry(); snowG.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowM = new THREE.PointsMaterial({ size: 0.22, map: flake, transparent: true, depthWrite: false, color: 0xfff4f6 });
  const snow = new THREE.Points(snowG, snowM); snow.frustumCulled = false; snow.visible = false; scene.add(snow);

  // ---- clouds: soft puffs around the horizon, drifting with the wind ----
  const cloudTex = [0, 1, 2].map(() => canvasTexture(256, puff));
  const clouds = Array.from({ length: 22 }, (_, i) => {
    const m = new THREE.MeshBasicMaterial({ map: cloudTex[i % 3], transparent: true, depthWrite: false, fog: false, opacity: 0 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    const w = 90 + Math.random() * 120;
    mesh.scale.set(w, w * 0.45, 1);
    mesh.userData = { a: Math.random() * Math.PI * 2, r: 300 + Math.random() * 130, y: 45 + Math.random() * 70, need: i / 22 };
    scene.add(mesh);
    return mesh;
  });

  // ---- the moon ----
  let drawnPhase = -1;
  const moonCanvas = document.createElement("canvas"); moonCanvas.width = moonCanvas.height = 256;
  const moonTex = new THREE.CanvasTexture(moonCanvas); moonTex.colorSpace = THREE.SRGBColorSpace;
  const moonM = new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false, toneMapped: false, color: new THREE.Color(1.4, 1.35, 1.3) });
  const moonDisc = new THREE.Sprite(moonM); moonDisc.scale.set(46, 46, 1); scene.add(moonDisc);

  // ---- shooting stars ----
  const meteors = Array.from({ length: 3 }, () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array([2.4, 2.2, 2.2, 0, 0, 0]), 3));
    const line = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    line.frustumCulled = false; line.visible = false; scene.add(line);
    return { line, age: 9, start: new THREE.Vector3(), dir: new THREE.Vector3() };
  });

  let cover = 0, coverKey = "";
  const tmp = new THREE.Vector3();

  /** One frame. n: how dark it is (0 day .. 1 night); w: weatherAt(); target: where the
   *  camera looks. Returns how much snow lies on the ground (0..1). */
  function update(t, dt, { n, w, day, hour, target, meteorRate = 0.12, camera }) {
    const windX = (w.wind - 0.35) * 6;

    // rain
    const raining = w.kind === "rain";
    rain.visible = raining;
    if (raining) {
      rainM.opacity = 0.18 + 0.32 * w.strength;
      const fall = 26, len = 0.55 + w.strength * 0.4, count = Math.floor(RAIN * (0.25 + 0.75 * w.strength));
      for (let i = 0; i < RAIN; i++) {
        const o = i * 6;
        if (i >= count) { rainPos.fill(0, o, o + 6); continue; }
        const y = ((rainSeed[i * 3 + 1] - t * fall) % HIGH + HIGH) % HIGH;
        const x = target.x + wrap(rainSeed[i * 3] + windX * (HIGH - y) * 0.08 - target.x), z = target.z + wrap(rainSeed[i * 3 + 2] - target.z);
        rainPos[o] = x; rainPos[o + 1] = target.y - 4 + y; rainPos[o + 2] = z;
        rainPos[o + 3] = x - windX * 0.03; rainPos[o + 4] = target.y - 4 + y + len; rainPos[o + 5] = z;
      }
      rainG.attributes.position.needsUpdate = true;
    }

    // snow
    const snowing = w.kind === "snow";
    snow.visible = snowing;
    if (snowing) {
      snowM.opacity = 0.55 + 0.45 * w.strength;
      const count = Math.floor(SNOW * (0.3 + 0.7 * w.strength));
      for (let i = 0; i < SNOW; i++) {
        const o = i * 3;
        if (i >= count) { snowPos[o + 1] = -999; continue; }
        const y = ((snowSeed[o + 1] - t * 1.3) % HIGH + HIGH) % HIGH;
        snowPos[o] = target.x + wrap(snowSeed[o] + Math.sin(t * 0.6 + i) * 0.8 + windX * t * 0.3 - target.x);
        snowPos[o + 1] = target.y - 4 + y;
        snowPos[o + 2] = target.z + wrap(snowSeed[o + 2] + Math.cos(t * 0.5 + i * 1.7) * 0.8 - target.z);
      }
      snowG.attributes.position.needsUpdate = true;
    }
    // snow that has settled (worked out from the last day's weather, so it's there on arrival)
    const key = `${day}:${hour.toFixed(1)}`;
    if (key !== coverKey) { coverKey = key; cover = snowCover(day, hour); }

    // clouds: more of them the cloudier it is, pink by day, dark at night
    const cloudy = w.cloud * (w.kind === "rain" || w.kind === "snow" ? 1.2 : 1);
    for (const c of clouds) {
      const u = c.userData;
      u.a += dt * (0.002 + w.wind * 0.01);
      c.position.set(target.x + Math.sin(u.a) * u.r, u.y, target.z + Math.cos(u.a) * u.r);
      c.lookAt(target.x, u.y * 0.6, target.z);
      const o = Math.max(0, Math.min(1, (cloudy - u.need) * 4)) * 0.9;
      c.material.opacity += (o - c.material.opacity) * Math.min(1, dt * 0.5);
      c.visible = c.material.opacity > 0.01;
      c.material.color.setRGB(1 - 0.85 * n, 0.82 - 0.72 * n, 0.84 - 0.7 * n);
    }

    // the moon: it crosses the sky about 50 minutes later each day, as the real one does
    const phase = moonPhase(day, hour);
    if (Math.abs(phase - drawnPhase) > 0.004) { drawMoon(moonCanvas.getContext("2d"), 256, phase); moonTex.needsUpdate = true; drawnPhase = phase; }
    const transit = (12 + phase * 24) % 24;                    // when it's highest
    const ha = (hour - transit) / 24 * Math.PI * 2;
    const alt = Math.cos(ha) * 1.05 - 0.05;                    // > 0: above the horizon
    const az = -ha * 0.9 + 0.6, el = Math.max(-0.05, alt) * 0.42;    // kept low, so you can see it over the hills
    tmp.set(Math.sin(az) * Math.cos(el), Math.sin(el) + 0.04, Math.cos(az) * Math.cos(el));
    moonDisc.position.copy(target).addScaledVector(tmp.normalize(), 520);
    moonDisc.visible = alt > -0.02;
    moonM.opacity = Math.max(0, Math.min(1, alt * 6)) * (0.3 + 0.7 * n) * (1 - 0.85 * Math.min(1, cloudy));

    // shooting stars, on clear dark nights
    const clearDark = n > 0.75 && cloudy < 0.55 && w.kind !== "fog";
    for (const m of meteors) {
      if (m.age > 1.2 && clearDark && Math.random() < meteorRate * dt / 8) {
        m.age = 0;
        const a = Math.random() * Math.PI * 2, el = 0.45 + Math.random() * 0.6;
        m.start.set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).multiplyScalar(500).add(target);
        m.dir.set(Math.cos(a) * (Math.random() < 0.5 ? 1 : -1), -0.55 - Math.random() * 0.3, -Math.sin(a) * 0.6).normalize();
      }
      m.age += dt;
      const on = m.age < 0.9;
      m.line.visible = on;
      if (!on) continue;
      const p = m.line.geometry.attributes.position.array;
      const head = tmp.copy(m.start).addScaledVector(m.dir, m.age * 260);
      p[0] = head.x; p[1] = head.y; p[2] = head.z;
      const len = 70 * Math.min(1, m.age * 4) * (1 - Math.max(0, m.age - 0.6) / 0.3);
      p[3] = head.x - m.dir.x * len; p[4] = head.y - m.dir.y * len; p[5] = head.z - m.dir.z * len;
      m.line.geometry.attributes.position.needsUpdate = true;
    }
    return cover;
  }

  return { update };
}

const wrap = v => ((v + BOX / 2) % BOX + BOX) % BOX - BOX / 2;
