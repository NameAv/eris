// What each day brings to Emberlight: new things to discover, the weather and the moon.
// Everything here comes from the town's day number (days since 1970 by the town's calendar)
// and the hour, so every visitor, the server and the demo all see the same town on the
// same day. No randomness that isn't seeded by the date. No DOM, no Node: plain data.

// ---------- seeded randomness ----------

function hash(n, salt = 0) {
  let h = Math.imul((n | 0) ^ Math.imul(salt + 1, 0x9e3779b1), 0x27d4eb2d);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function rng(n, salt) { let i = 0; return () => hash(n * 131 + i++, salt); }
const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];
const smooth = t => t * t * (3 - 2 * t);
/** Smooth value noise along time: t in periods. */
function noise(t, salt) { const i = Math.floor(t), f = smooth(t - i); return hash(i, salt) * (1 - f) + hash(i + 1, salt) * f; }

// ---------- the town's calendar ----------

/** The town's day number for a real time, by this device's calendar. */
export function dayNumber(t = Date.now()) {
  return Math.floor((t - new Date(t).getTimezoneOffset() * 60e3) / 86400e3);
}
const dateOf = day => new Date(day * 86400e3);       // read with getUTC*: the town's own date
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday"]; // day 0 was a Thursday
export function dateText(day) {
  const d = dateOf(day);
  return `${WEEKDAYS[((day % 7) + 7) % 7]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}
function dayOfYear(day) {
  const d = dateOf(day);
  return Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400e3);
}

// ---------- the moon ----------

const SYNODIC = 29.530588853;
const NEW_MOON = 10962.76;                            // 6 January 2000, 18:14, in days since 1970
/** The moon's phase: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
export function moonPhase(day, hour = 0) {
  return ((((day + hour / 24 - NEW_MOON) / SYNODIC) % 1) + 1) % 1;
}
export function moonName(phase) {
  if (phase < 0.03 || phase > 0.97) return "a new moon";
  if (phase < 0.22) return "a thin waxing moon";
  if (phase < 0.28) return "a half moon";
  if (phase < 0.47) return "a fat waxing moon";
  if (phase < 0.53) return "a full moon";
  if (phase < 0.72) return "a waning moon";
  if (phase < 0.78) return "a half moon";
  return "a thin waning moon";
}

// ---------- the weather ----------

/** The weather at a town day and hour: {kind, text, strength, cloud, wind, wet, temp, fog}.
 *  kind is one of clear, cloudy, rain, snow, fog, wind. It drifts smoothly through the day
 *  and changes over a day or two, colder in winter (the town is somewhere like England). */
export function weatherAt(day, hour) {
  const T = day * 24 + hour;
  const season = Math.cos(2 * Math.PI * (dayOfYear(day) - 196) / 365);     // 1 mid-July, -1 mid-January
  const temp = 11 + 7 * season + 4 * Math.sin(2 * Math.PI * (hour - 9) / 24) + (noise(T / 40, 53) - 0.5) * 9;
  const cloud = Math.min(1, noise(T / 19, 11) * 0.75 + noise(T / 61, 17) * 0.45);
  const wet = noise(T / 11, 23) * 0.55 + noise(T / 37, 31) * 0.45 + (season < 0 ? 0.04 : 0);
  const wind = noise(T / 9, 41) * 0.7 + noise(T / 29, 43) * 0.3;
  const morning = hour >= 3 && hour < 10 ? smooth(Math.min(1, Math.min(hour - 3, 10 - hour) / 2)) : 0;
  const fog = Math.max(0, morning * (wet - 0.38 + (season < 0 ? 0.06 : 0)) * 2.6 * (1 - wind));
  let kind = "clear", strength = 0;
  if (wet > 0.66 && cloud > 0.45) { kind = temp < 2 ? "snow" : "rain"; strength = Math.min(1, (wet - 0.66) / 0.22); }
  else if (fog > 0.3) { kind = "fog"; strength = Math.min(1, fog); }
  else if (wind > 0.78) { kind = "wind"; strength = Math.min(1, (wind - 0.78) / 0.15); }
  else if (cloud > 0.62) { kind = "cloudy"; strength = Math.min(1, (cloud - 0.62) / 0.3); }
  const t = Math.round(temp);
  const text = {
    clear: hour >= 20 || hour < 6 ? "clear skies" : t >= 22 ? "sunny and warm" : "clear",
    cloudy: strength > 0.6 ? "grey and overcast" : "cloudy",
    rain: strength < 0.3 ? "drizzle" : strength < 0.75 ? "rain" : "pouring rain",
    snow: strength < 0.4 ? "light snow" : "snowing",
    fog: "foggy",
    wind: "windy",
  }[kind];
  return { kind, text, strength, cloud: kind === "clear" ? cloud * 0.5 : cloud, wind, wet, temp: t, fog: kind === "fog" ? strength : 0 };
}

/** How much snow lies on the ground (0..1): what fell over the last day, less what melted. */
export function snowCover(day, hour) {
  let cover = 0;
  for (let k = 48; k >= 0; k--) {
    let h = hour - k * 0.5, d = day;
    while (h < 0) { h += 24; d -= 1; }
    const w = weatherAt(d, h);
    if (w.kind === "snow") cover += 0.12 * (0.5 + w.strength);
    else if (w.temp > 2) cover -= 0.03 * (w.temp - 1) * (w.kind === "rain" ? 2 : 1);
    cover = Math.max(0, Math.min(1, cover));
  }
  return cover;
}

// ---------- what's new in town ----------

const BOOK_ADJ = ["Lantern", "Quiet", "Borrowed", "Velvet", "Paper", "Midnight", "Crooked", "Glass", "Copper", "Salt", "Sleepy", "Secret", "Wandering", "Patient", "Second-Hand", "Electric", "Tiny", "Unfinished"];
const BOOK_NOUN = ["Atlas", "Almanac", "Orchard", "Lighthouse", "Kettle", "Comet", "Harbour", "Garden", "Moth", "Staircase", "Clockmaker", "Cartographer", "Owl", "Island", "Postcard", "Umbrella", "Ferry", "Greenhouse"];
const BOOK_PLURAL = ["Puddles", "Clouds", "Doorways", "Moths", "the Small Hours", "Lost Gloves", "Teacups", "Bridges", "Rooftops", "Tides", "Rainy Afternoons", "Odd Socks"];
const FIRST = ["Ada", "Milo", "Juniper", "Otto", "Wren", "Ines", "Basil", "Clem", "Hollis", "Mabel", "Tobias", "Pip", "Rosalind", "Fenn", "Dora", "Ezra"];
const LAST = ["Larkspur", "Fennimore", "Quill", "Ashdown", "Merriweather", "Holloway", "Brindle", "Pennywhistle", "Oakes", "Thistlewood", "Marchbank", "Coldwater"];
const SONG_ADJ = ["Neon", "Slow", "Golden", "Lonely", "Electric", "Sugar", "Midnight", "Silver", "Static", "Ember", "Moonlit", "Restless", "Sunday", "Paper", "Velvet", "Little"];
const SONG_NOUN = ["Rain", "Waltz", "Satellite", "Heartbeat", "Avenue", "Lullaby", "Radio", "Summer", "Telephone", "Ferris Wheel", "Disco", "Parade", "Signal", "Rollerskates", "Lighthouse", "Getaway"];
const BAND = ["Kettles", "Lanterns", "Foxes", "Satellites", "Pigeons", "Moths", "Tangerines", "Telephones", "Comets", "Umbrellas", "Postcards", "Bicycles"];
const FLAVOUR = ["cardamom", "burnt-honey", "rose and black pepper", "salted caramel", "blackberry", "orange and clove", "pistachio", "maple", "ginger", "lavender", "smoked chocolate", "cherry and almond", "lemon and thyme", "chai"];
const TREAT = ["bun", "tart", "cocoa", "scone", "slice", "hand pie", "loaf cake", "latte", "doughnut", "cheesecake", "shortbread", "crumble"];
// [what she has an opinion about, how it's described]
const BLOOMS = [["ember lilies", "an ember lily"], ["moonflowers", "a moonflower"], ["midnight tulips", "a midnight tulip"], ["poppies", "a velvet poppy"], ["orchids", "a glass orchid"], ["daisies", "a starlight daisy"], ["roses", "a copper rose"], ["foxgloves", "a foxglove the colour of jam"], ["irises", "a comet iris"], ["lantern blooms", "a lantern bloom"], ["ghost orchids", "a ghost orchid"], ["camellias", "a red camellia"], ["blue poppies", "a blue poppy"], ["jasmine", "a night-blooming jasmine"], ["cactus flowers", "a cactus flower that only opens at dusk"], ["sunflowers", "a sunflower taller than the door"]];
const GAME_A = ["Comet", "Pigeon", "Neon", "Moth", "Lantern", "Kettle", "Astro", "Ghost", "Turbo", "Pixel", "Disco", "Rocket", "Thunder", "Noodle"];
const GAME_B = ["Courier", "Panic", "Racer", "Knight", "Quest", "Bakery", "Parade", "Teapot", "Derby", "Rumble", "Garden", "Heist", "Lagoon", "Zoo"];
const VISITORS = [["herons", "a grey heron standing very still"], ["swans", "two swans who don't like each other"], ["otters", "an otter doing nothing in particular"], ["jumping fish", "a silver fish that jumps at sunset"], ["the lost boat", "a lost rowing boat with no name"], ["ducks", "a family of ducks in a strict line"], ["kingfishers", "a kingfisher, gone in a blink"], ["frogs", "a frog with a lot to say"], ["morning mist", "mist that sits on the water all morning"], ["dragonflies", "a dragonfly the colour of a bruise"], ["geese", "a goose who thinks he owns the pier"], ["cormorants", "a pair of cormorants drying their wings"]];
const SKY = [["shooting stars", "shooting stars"], ["moon halos", "a ring around the moon"], ["auroras", "a faint red aurora"], ["bright planets", "a planet so bright it looks like a lamp"], ["comets", "a comet's smudge low over the lake"]];

/** The day's new things, by place. Each: {key, place, thing (what she forms an opinion on),
 *  text (how she'd describe it), since (day it arrived)}. Some last several days. */
export function discoveries(day) {
  const out = [];
  const add = (key, place, every, salt, make) => {
    const since = Math.floor(day / every) * every;
    const r = rng(since, salt);
    out.push({ key: `${key}:${since}`, place, since, ...make(r) });
  };
  add("book", "library", 1, 101, r => {
    const kind = r();
    const title = kind < 0.35 ? `The ${pick(BOOK_ADJ, r)} ${pick(BOOK_NOUN, r)}`
      : kind < 0.55 ? `A Field Guide to ${pick(BOOK_PLURAL, r)}`
      : kind < 0.75 ? `How to Befriend a ${pick(BOOK_NOUN, r)}`
      : kind < 0.88 ? `Notes on ${pick(BOOK_PLURAL, r)}`
      : `The ${pick(BOOK_NOUN, r)} Who Forgot`;
    const author = `${pick(FIRST, r)} ${pick(LAST, r)}`;
    return { thing: `"${title}"`, text: `a new book on the returns shelf: "${title}" by ${author}`, short: `"${title}"` };
  });
  add("song", "cafe", 2, 202, r => {
    const song = `${pick(SONG_ADJ, r)} ${pick(SONG_NOUN, r)}`, band = `The ${pick(SONG_ADJ, r)} ${pick(BAND, r)}`;
    return { thing: `"${song}"`, text: `a new song on the jukebox: "${song}" by ${band}`, short: `"${song}"` };
  });
  add("special", "cafe", 1, 303, r => {
    const special = `${pick(FLAVOUR, r)} ${pick(TREAT, r)}`;
    return { thing: special.replace(/ \(.*\)$/, ""), text: `today's special at the café: ${special}`, short: special.replace(/ \(.*\)$/, "") };
  });
  add("bloom", "glasshouse", 3, 404, r => {
    const [thing, bloom] = pick(BLOOMS, r);
    return { thing, text: `a new bloom in the glasshouse: ${bloom}`, short: bloom };
  });
  add("game", "arcade", 4, 505, r => {
    const game = `${pick(GAME_A, r)} ${pick(GAME_B, r)}`;
    return { thing: game, text: `a new game in the arcade: ${game}`, short: game };
  });
  add("visitor", "pier", 1, 606, r => {
    const [thing, v] = pick(VISITORS, r);
    return { thing, text: `on the lake today: ${v}`, short: v };
  });
  const sky = rng(day, 707);
  if (sky() < 0.35) {
    const [thing, s] = pick(SKY, sky);
    out.push({ key: `sky:${day}`, place: "sky", since: day, thing, text: `in tonight's sky: ${s}`, short: s, night: true });
  }
  return out;
}

/** Shooting stars tonight? (Some every clear night; lots on a shooting-star night.) */
export function meteorRate(day) {
  return discoveries(day).some(d => d.key.startsWith("sky:") && d.short === "shooting stars") ? 1 : 0.12;
}
