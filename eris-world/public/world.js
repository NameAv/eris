// The town Eris lives in. Shared by the server (her mind) and the browser (the 3D town),
// so both always agree on what's where. Positions are in metres on the ground plane: x east,
// z south, y up.
//
// Every place has a door (where roads arrive) and spots (where she actually does things).
// Spots are written in the place's own frame: origin at its centre, +z pointing out of the
// front towards the door. `face` is the way she looks there (0 = out of the front).

export const TOWN = "Emberlight";

export const PLACES = [
  {
    id: "home", name: "The Red House", x: -38, z: 26, door: [-38, 18],
    about: "Her little house: a bed under the round window, a desk with her journal, a kettle, a bench by the door.",
    things: ["her bed", "her journal", "the kettle", "the round window", "her window box", "her windowsill"],
    board: { at: [-3.6, 6.4], face: 0.2 },
    spots: [
      { id: "home-step", name: "her doorstep", at: [0, 3.6], face: 0, seat: 0.22 },
      { id: "home-bench", name: "the bench by her door", at: [2.9, 4.4], face: 0, seat: 0.45 },
      { id: "home-flowers", name: "her window box", at: [-1.75, 4.0], face: Math.PI },
      { id: "home-sill", name: "her windowsill, where she keeps her favourite things", at: [1.55, 3.75], face: Math.PI },
      { id: "home-desk", name: "her desk (inside)", at: [0, 3.3], face: Math.PI, indoor: true },
      { id: "home-bed", name: "her bed (inside)", at: [0, 3.3], face: Math.PI, indoor: true },
    ],
    actions: [
      { id: "knock", label: "Knock on her door", heard: "someone knocked on your door", found: "Eris answered a knock at her door." },
      { id: "note", label: "Slip a note under the door", heard: "someone slipped a note under your door", found: "Eris found a note under her door: “{t}”.", text: true },
    ],
  },
  {
    id: "plaza", name: "Fountain Plaza", x: 0, z: 0, door: [5, 5],
    about: "The middle of town: a fountain that glows at night, benches, the town bell in its tower.",
    things: ["the glowing fountain", "the benches", "the town bell", "the pigeons", "the noticeboard"],
    board: { at: [5.9, 1.0], face: 0.9 },
    spots: [
      { id: "plaza-fountain", name: "the fountain's edge", at: [0, 4.35], face: 0, seat: 0.8 },
      { id: "plaza-bench", name: "a bench", at: [4.23, 6.19], face: 0.6, seat: 0.5 },
      { id: "plaza-square", name: "the open square", at: [-5, 7.5], face: 0.3 },
      { id: "plaza-bell", name: "the foot of the bell tower", at: [-8.24, -6.51], face: Math.atan2(-9.5, -7.5) },
    ],
    actions: [
      { id: "bell", label: "Ring the town bell", heard: "someone rang the town bell", found: "Eris heard the town bell ring.", loud: true },
      { id: "coin", label: "Toss a coin and make a wish", heard: "someone tossed a coin in the fountain and made a wish", found: "Eris spotted a new coin in the fountain. The wish stays secret.", text: true },
    ],
  },
  {
    id: "cafe", name: "Ember Café", x: 30, z: 2, door: [23, 1.5],
    about: "A warm café with a jukebox, a chalkboard menu, a window seat inside and tables on the terrace.",
    things: ["the jukebox", "the chalkboard menu", "the window seat", "a cup of cocoa", "the terrace tables"],
    board: { at: [5.4, 7.2], face: 0 },
    spots: [
      { id: "cafe-table", name: "a table on the terrace", at: [2.4, 6.3], face: 1.57, seat: 0.45 },
      { id: "cafe-menu", name: "the chalkboard menu", at: [-3.3, 6.6], face: Math.PI },
      { id: "cafe-terrace", name: "the middle of the terrace", at: [-0.4, 6.0], face: 0 },
      { id: "cafe-window", name: "the window seat (inside)", at: [3.2, 3.9], face: Math.PI, indoor: true },
    ],
    actions: [
      { id: "tea", label: "Leave her a drink", heard: "someone left you a drink at the counter", found: "Eris found a drink waiting for her at the counter: {t}.", text: true },
      { id: "song", label: "Pick a song on the jukebox", heard: "someone picked a song on the jukebox", found: "Eris heard the song someone picked on the jukebox: “{t}”.", text: true },
    ],
  },
  {
    id: "library", name: "The Quiet Stacks", x: -28, z: -22, door: [-22, -16],
    about: "A tall library with ladders, a reading lamp, a bench outside and a returns shelf.",
    things: ["the tall shelves", "the reading lamp", "the returns shelf", "an atlas", "the front steps"],
    board: { at: [4.8, 6.6], face: 0 },
    spots: [
      { id: "library-steps", name: "the front steps", at: [1.8, 4.5], face: 0, seat: 0.32 },
      { id: "library-bench", name: "the reading bench under the lamp", at: [-4.2, 7.2], face: 0.2, seat: 0.45 },
      { id: "library-doors", name: "the big doors", at: [0, 5.6], face: Math.PI },
      { id: "library-stacks", name: "the tall shelves (inside)", at: [0, 4.3], face: Math.PI, indoor: true },
    ],
    actions: [
      { id: "book", label: "Leave a book on the returns shelf", heard: "someone left a book on the returns shelf", found: "Eris found a book on the returns shelf: “{t}”.", text: true },
    ],
  },
  {
    id: "glasshouse", name: "The Glasshouse", x: 34, z: 24, door: [28, 20],
    about: "A greenhouse full of odd plants, with a seed table, a watering can and seed packets.",
    things: ["the strange plants", "the watering can", "the seed packets", "a sleepy moth"],
    board: { at: [-4.0, 5.2], face: 0 },
    spots: [
      { id: "glass-plants", name: "among the strange plants", at: [-2.2, 0.6], face: -1.57 },
      { id: "glass-seeds", name: "the seed table", at: [2.6, -0.9], face: Math.PI },
      { id: "glass-moth", name: "the moth's corner", at: [3.6, 2.1], face: 0.8 },
    ],
    actions: [
      { id: "seed", label: "Plant a seed", heard: "someone planted a seed in the glasshouse", found: "Eris found a new seedling in the glasshouse: {t}.", text: true },
      { id: "water", label: "Water the plants", heard: "someone watered the plants", found: "Eris noticed someone had watered the plants." },
    ],
  },
  {
    id: "observatory", name: "Hilltop Observatory", x: -6, z: -50, door: [-6, -42],
    about: "A small dome on top of the hill with a brass telescope outside, a star chart and a view of the whole town.",
    things: ["the brass telescope", "the star chart", "the view of town", "the dome"],
    board: { at: [4.6, 7.0], face: 0 },
    spots: [
      { id: "obs-telescope", name: "the brass telescope", at: [3.0, 4.5], face: 0.4 },
      { id: "obs-edge", name: "the edge of the hill", at: [-3.2, 5.4], face: 0, seat: 0 },
      { id: "obs-chart", name: "the star chart", at: [0, 4.3], face: Math.PI },
    ],
    actions: [
      { id: "star", label: "Point the telescope at something", heard: "someone pointed the telescope at something", found: "Eris found the telescope pointed at {t}.", text: true },
    ],
  },
  {
    id: "pier", name: "Lantern Pier", x: 50, z: -40, door: [44, -34], base: 0,
    about: "A wooden pier out over the lake, with lanterns, a rowing boat and the sound of water.",
    things: ["the lake", "the lanterns", "the rowing boat", "the fish below"],
    board: { at: [2.8, 6.4], face: 0 },
    spots: [
      { id: "pier-end", name: "the end of the pier", at: [0, -7.4], y: 0.8, face: Math.PI, seat: 0, via: [{ at: [0, 4.7], y: 0.8 }] },
      { id: "pier-lanterns", name: "the lanterns", at: [1.0, -0.6], y: 0.8, face: 1.57, via: [{ at: [0, 4.7], y: 0.8 }] },
      { id: "pier-shore", name: "the water's edge", at: [-4.6, 4.0], face: Math.PI },
    ],
    actions: [
      { id: "boat", label: "Send a paper boat", heard: "someone sent a paper boat across the lake", found: "Eris caught a paper boat at the pier. It said: “{t}”.", text: true },
    ],
  },
  {
    id: "arcade", name: "Static Arcade", x: 8, z: 38, door: [8, 30],
    about: "A tiny arcade with three humming cabinets, a claw machine out front and a high-score board.",
    things: ["the humming cabinets", "the claw machine", "the high-score board"],
    board: { at: [-5.2, 6.9], face: 0 },
    spots: [
      { id: "arcade-cabinet", name: "the humming cabinets", at: [0.9, 4.2], face: Math.PI },
      { id: "arcade-claw", name: "the claw machine", at: [3.6, 5.0], face: Math.PI },
      { id: "arcade-board", name: "the high-score board", at: [-2.9, 4.4], face: Math.PI },
      { id: "arcade-inside", name: "the back of the arcade (inside)", at: [-2.9, 3.6], face: Math.PI, indoor: true },
    ],
    actions: [
      { id: "score", label: "Set a high score", heard: "someone set a new high score", found: "Eris saw a new high score on the board: {t}.", text: true },
      { id: "claw", label: "Win her a prize from the claw machine", heard: "someone won you a prize from the claw machine", found: "Eris found a prize from the claw machine waiting for her: {t}.", text: true },
    ],
  },
];

export const PLACE = Object.fromEntries(PLACES.map(p => [p.id, p]));
export const SPOT = {};
for (const p of PLACES) for (const s of p.spots) SPOT[s.id] = { ...s, place: p.id };
export const SPOT_IDS = Object.keys(SPOT);

/** Where she goes by default at a place: the first spot that isn't indoors. */
export function defaultSpot(placeId) {
  return PLACE[placeId].spots.find(s => !s.indoor).id;
}

// Things a visitor can hand her, wherever she is. They can also type their own.
export const OFFERINGS = [
  "a red marble", "a paper star", "a warm scarf", "a pressed flower", "an old key",
  "a seashell", "a riddle", "a pebble shaped like a heart", "a jar of honey", "a tiny bell",
];

export const WALK_SPEED = 2.2;   // metres a second
export const HUB = "plaza";      // every road runs to the plaza
export const PLAZA_RING = 9;     // she walks round the fountain on this circle
export const PLAZA_EDGE = 11;    // the paving ends here, where the roads begin
export const BELL_TOWER = [-9.5, -7.5];   // in the plaza's own frame

// ---------- the ground ----------

export const LAKE = { x: 66, z: -62, r: 36, water: -0.25 };
export const HILL = { x: -6, z: -50, top: 7, flat: 7, r: 24 };
const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Height of the ground. The town itself is flat; the observatory sits on a hill, the lake
 *  in a hollow, and higher country rolls around the edges. */
export function groundHeight(x, z) {
  const dh = Math.hypot(x - HILL.x, z - HILL.z);
  let h = HILL.top * smooth(1 - (dh - HILL.flat) / (HILL.r - HILL.flat));
  const dl = Math.hypot(x - LAKE.x, z - LAKE.z);
  h -= 1.8 * smooth(1 - dl / LAKE.r);
  const r = Math.hypot(x, z);
  const far = smooth((r - 75) / 90);
  if (far > 0) h += far * (10 + 6 * Math.sin(x * 0.035 + 1.3) * Math.cos(z * 0.028 - 0.7) + 3 * Math.sin(x * 0.09 - z * 0.07));
  return h;
}

/** How high a place's floor is: its ground, or a fixed level (the pier is on the water). */
export const placeBase = p => p.base ?? groundHeight(p.x, p.z);

/** The angle a place is turned by, so its front faces its door. */
export const placeAngle = p => Math.atan2(p.door[0] - p.x, p.door[1] - p.z);

/** A point in a place's own frame -> [x, z] in the town. */
export function toWorld(p, [lx, lz]) {
  const a = placeAngle(p), c = Math.cos(a), s = Math.sin(a);
  return [p.x + lx * c + lz * s, p.z - lx * s + lz * c];
}

/** Where a place's noticeboard stands (her notes go up there, and anything she leaves for
 *  someone else sits at its foot): {x, z, y, h}. */
export function boardPose(placeId) {
  const p = PLACE[placeId], b = p.board;
  const [x, z] = toWorld(p, b.at);
  return { x, z, y: groundHeight(x, z), h: placeAngle(p) + (b.face || 0) };
}

/** Where she stands at a spot: {x, z, y, h (the way she faces), indoor}. */
export function spotPose(spotId) {
  const s = SPOT[spotId], p = PLACE[s.place];
  const [x, z] = toWorld(p, s.at);
  return { x, z, y: s.y ?? groundHeight(x, z), h: placeAngle(p) + (s.face || 0), indoor: !!s.indoor, seat: s.seat };
}

// ---------- walking ----------

const spotPoint = id => { const s = SPOT[id], [x, z] = toWorld(PLACE[s.place], s.at); return [x, z, s.y ?? null]; };
const viaPoints = id => { const s = SPOT[id], p = PLACE[s.place]; return (s.via || []).map(v => [...toWorld(p, v.at), v.y ?? null]); };

// The plaza: roads run straight out from it, and she walks round the fountain to change roads.
const ringAngle = (x, z) => Math.atan2(x - PLACE[HUB].x, z - PLACE[HUB].z);
const ringPoint = a => [PLACE[HUB].x + PLAZA_RING * Math.sin(a), PLACE[HUB].z + PLAZA_RING * Math.cos(a), null];
/** The direction a place's road leaves the plaza in (an angle, like placeAngle). */
export const roadAngle = p => ringAngle(...p.door);
/** A place's road: from the edge of the plaza to its door. */
export function road(p) {
  const a = roadAngle(p);
  return [[PLACE[HUB].x + (PLAZA_EDGE - 0.6) * Math.sin(a), PLACE[HUB].z + (PLAZA_EDGE - 0.6) * Math.cos(a)], p.door];
}

/** Her path from one spot to another: out to the door, along the road to the plaza, round the
 *  fountain, and out along the next road to the new spot. Points are [x, z, y or null for
 *  "on the ground"]. */
export function route(fromSpot, toSpot) {
  const a = SPOT[fromSpot], b = SPOT[toSpot];
  if (!a || !b || fromSpot === toSpot) return [];
  const pts = [];
  const push = p => {
    const l = pts[pts.length - 1];
    if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.05) pts.push(p);
  };
  push(spotPoint(fromSpot));
  if (a.place === b.place && a.place !== HUB) {
    if (JSON.stringify(a.via || []) !== JSON.stringify(b.via || [])) { viaPoints(fromSpot).reverse().forEach(push); viaPoints(toSpot).forEach(push); }
  } else {
    let from, to;
    if (a.place === HUB) from = ringAngle(...spotPoint(fromSpot));
    else { viaPoints(fromSpot).reverse().forEach(push); push([...PLACE[a.place].door, null]); from = roadAngle(PLACE[a.place]); }
    to = b.place === HUB ? ringAngle(...spotPoint(toSpot)) : roadAngle(PLACE[b.place]);
    // round the ring, the short way
    const d = ((to - from + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(d) / 0.2));
    for (let i = 0; i <= n; i++) push(ringPoint(from + d * i / n));
    if (b.place !== HUB) { push([...PLACE[b.place].door, null]); viaPoints(toSpot).forEach(push); }
  }
  push(spotPoint(toSpot));
  return pts;
}

export function routeLength(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return d;
}

/** Her position along a route, 0..1: {x, z, y, h}. She follows the ground, except where a
 *  point gives its own height (the pier's deck). */
export function along(pts, f) {
  if (!pts.length) return null;
  if (pts.length === 1) { const [x, z, y] = pts[0]; return { x, z, y: y ?? groundHeight(x, z), h: 0 }; }
  const total = routeLength(pts);
  let left = Math.max(0, Math.min(1, f)) * total;
  for (let i = 1; i < pts.length; i++) {
    const [x1, z1, y1] = pts[i - 1], [x2, z2, y2] = pts[i];
    const seg = Math.hypot(x2 - x1, z2 - z1);
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 1;
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      let y;
      if (y1 != null && y2 != null) y = y1 + (y2 - y1) * t;
      else {
        const o1 = y1 == null ? 0 : y1 - groundHeight(x1, z1), o2 = y2 == null ? 0 : y2 - groundHeight(x2, z2);
        y = groundHeight(x, z) + o1 + (o2 - o1) * t;
      }
      return { x, z, y, h: Math.atan2(x2 - x1, z2 - z1) };
    }
    left -= seg;
  }
  return null;
}

export function partOfDay(hour) {
  if (hour < 5) return "the middle of the night";
  if (hour < 8) return "early morning";
  if (hour < 12) return "morning";
  if (hour < 14) return "midday";
  if (hour < 18) return "afternoon";
  if (hour < 21) return "evening";
  return "night";
}
