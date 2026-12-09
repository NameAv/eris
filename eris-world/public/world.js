// The town Eris lives in. Shared by the server (her mind) and the browser (the 3D town),
// so both always agree on what's where. Positions are in metres on the ground plane.

export const TOWN = "Emberlight";

export const PLACES = [
  {
    id: "home", name: "The Red House", x: -38, z: 26, door: [-38, 18],
    about: "Her little house: a bed under the round window, a desk with her journal, a kettle.",
    things: ["her bed", "her journal", "the kettle", "the round window"],
    actions: [
      { id: "knock", label: "Knock on her door", heard: "someone knocked on your door" },
      { id: "note", label: "Slip a note under the door", heard: "someone slipped a note under your door", text: true },
    ],
  },
  {
    id: "plaza", name: "Fountain Plaza", x: 0, z: 0, door: [5, 5],
    about: "The middle of town: a fountain that glows at night, benches, the town bell.",
    things: ["the glowing fountain", "the benches", "the town bell", "the pigeons"],
    actions: [
      { id: "bell", label: "Ring the town bell", heard: "someone rang the town bell", loud: true },
      { id: "coin", label: "Toss a coin and make a wish", heard: "someone tossed a coin in the fountain and made a wish", text: true },
    ],
  },
  {
    id: "cafe", name: "Ember Café", x: 24, z: -16, door: [18, -12],
    about: "A warm café with a jukebox, a chalkboard menu and a window seat.",
    things: ["the jukebox", "the chalkboard menu", "the window seat", "a cup of cocoa"],
    actions: [
      { id: "tea", label: "Leave her a drink", heard: "someone left you a drink at the counter", text: true },
      { id: "song", label: "Pick a song on the jukebox", heard: "someone picked a song on the jukebox", text: true },
    ],
  },
  {
    id: "library", name: "The Quiet Stacks", x: -28, z: -22, door: [-22, -16],
    about: "A tall library with ladders, a reading lamp and a returns shelf.",
    things: ["the tall shelves", "the reading lamp", "the returns shelf", "an atlas"],
    actions: [
      { id: "book", label: "Leave a book on the returns shelf", heard: "someone left a book on the returns shelf", text: true },
    ],
  },
  {
    id: "glasshouse", name: "The Glasshouse", x: 34, z: 24, door: [28, 20],
    about: "A greenhouse full of odd plants, a watering can and seed packets.",
    things: ["the strange plants", "the watering can", "the seed packets", "a sleepy moth"],
    actions: [
      { id: "seed", label: "Plant a seed", heard: "someone planted a seed in the glasshouse", text: true },
      { id: "water", label: "Water the plants", heard: "someone watered the plants" },
    ],
  },
  {
    id: "observatory", name: "Hilltop Observatory", x: -6, z: -50, door: [-6, -42],
    about: "A small dome on the hill with a brass telescope and a star chart.",
    things: ["the brass telescope", "the star chart", "the view of town"],
    actions: [
      { id: "star", label: "Point the telescope at something", heard: "someone pointed the telescope at something", text: true },
    ],
  },
  {
    id: "pier", name: "Lantern Pier", x: 50, z: -40, door: [44, -34],
    about: "A wooden pier on the lake, with lanterns, a rowing boat and the sound of water.",
    things: ["the lake", "the lanterns", "the rowing boat", "the fish below"],
    actions: [
      { id: "boat", label: "Send a paper boat", heard: "someone sent a paper boat across the lake", text: true },
    ],
  },
  {
    id: "arcade", name: "Static Arcade", x: 8, z: 38, door: [8, 30],
    about: "A tiny arcade with three humming cabinets, a claw machine and a high-score board.",
    things: ["the humming cabinets", "the claw machine", "the high-score board"],
    actions: [
      { id: "score", label: "Set a high score", heard: "someone set a new high score", text: true },
      { id: "claw", label: "Win her a prize from the claw machine", heard: "someone won you a prize from the claw machine", text: true },
    ],
  },
];

export const PLACE = Object.fromEntries(PLACES.map(p => [p.id, p]));

// Things a visitor can hand her, wherever she is. They can also type their own.
export const OFFERINGS = [
  "a red marble", "a paper star", "a warm scarf", "a pressed flower", "an old key",
  "a seashell", "a riddle", "a pebble shaped like a heart", "a jar of honey", "a tiny bell",
];

export const WALK_SPEED = 2.2;   // metres a second
export const HUB = "plaza";      // every road runs through the plaza

// Where she walks: from one place's door, through the plaza, to the next door.
export function route(from, to) {
  const a = PLACE[from], b = PLACE[to];
  if (!a || !b || from === to) return [];
  const pts = [a.door];
  if (from !== HUB && to !== HUB) pts.push(PLACE[HUB].door);
  pts.push(b.door);
  return pts;
}

export function routeLength(pts) {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return d;
}

// Her position along a route, 0..1. Returns [x, z, heading].
export function along(pts, f) {
  if (!pts.length) return null;
  const total = routeLength(pts);
  let left = Math.max(0, Math.min(1, f)) * total;
  for (let i = 1; i < pts.length; i++) {
    const [x1, z1] = pts[i - 1], [x2, z2] = pts[i];
    const seg = Math.hypot(x2 - x1, z2 - z1);
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 1;
      return [x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, Math.atan2(x2 - x1, z2 - z1)];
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
