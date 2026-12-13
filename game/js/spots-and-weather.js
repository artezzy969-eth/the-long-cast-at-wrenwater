// spots-and-weather.js — three places to stand, one long day, five weathers.
//
// The heart of the game's depth: which fish will even look at your bait
// depends on the spot you chose, the hour on the clock, the weather rolling
// over the hills, how far you cast, and what you tied on the end of the line.
// This module owns those tables and the picking logic; main.js owns the clock.

import { SPECIES } from "./fish-species.js";

export const SPOTS = [
  {
    id: "shallows",
    name: "Reed Shallows",
    key: "1",
    blurb: "Warm, weedy, generous. Perch and dace at dawn, carp in the silt.",
    standX: 168,
    waterline: 402,
    maxDepthM: 3.2,
    tint: "#2e6b63",
  },
  {
    id: "channel",
    name: "Deep Channel",
    key: "2",
    blurb: "The old river bed. Cold, dark, and home to the big armoured ones.",
    standX: 150,
    waterline: 398,
    maxDepthM: 9.5,
    tint: "#1d4e5e",
  },
  {
    id: "pier",
    name: "Old Pier",
    key: "3",
    blurb: "Planks, posts and shadows. Catfish below, lantern eels at dusk.",
    standX: 252,
    waterline: 396,
    maxDepthM: 5.4,
    tint: "#27586a",
  },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// The day runs 05:30 to 20:30. Phases colour the sky and gate the species.
export const DAY_START = 5.5 * 60;
export const DAY_END = 20.5 * 60;

export const PHASES = [
  { id: "dawn", name: "Dawn", from: 5.5, to: 8 },
  { id: "morning", name: "Morning", from: 8, to: 11 },
  { id: "midday", name: "Midday", from: 11, to: 14.5 },
  { id: "afternoon", name: "Afternoon", from: 14.5, to: 17.5 },
  { id: "dusk", name: "Dusk", from: 17.5, to: 20.5 },
];

export function phaseAt(minutes) {
  const h = minutes / 60;
  for (const p of PHASES) if (h >= p.from && h < p.to) return p;
  return PHASES[PHASES.length - 1];
}

export function clockLabel(minutes) {
  const m = Math.max(0, Math.floor(minutes));
  const hh = String(Math.floor(m / 60)).padStart(2, "0");
  const mm = String(m % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

// 0 at first light, 1 at last light — drives the sun across the sky.
export function dayFraction(minutes) {
  return Math.min(1, Math.max(0, (minutes - DAY_START) / (DAY_END - DAY_START)));
}

export const WEATHERS = [
  { id: "clear", name: "Clear", icon: "☀", biteRate: 1.0, note: "Fish can see you. Cast far and keep low." },
  { id: "breeze", name: "Breeze", icon: "≋", biteRate: 1.18, note: "A ripple on the surface hides the line. Good fishing." },
  { id: "overcast", name: "Overcast", icon: "☁", biteRate: 1.28, note: "Flat light, bold fish. The best of the plain weathers." },
  { id: "rain", name: "Light rain", icon: "☂", biteRate: 1.38, note: "Rain rings everywhere; bottom fish come up to feed." },
  { id: "mist", name: "Mist", icon: "≋", biteRate: 1.22, note: "The lake holds its breath. Rare things move in mist." },
];

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}

// Weather drifts on a slow random walk; mist favours the day's edges.
export function nextWeather(currentId, minutes, rng) {
  const phase = phaseAt(minutes).id;
  const pool = [];
  for (const w of WEATHERS) {
    let weight = w.id === currentId ? 2.2 : 1;
    if (w.id === "mist") weight *= phase === "dawn" || phase === "dusk" ? 2.4 : 0.25;
    if (w.id === "clear") weight *= phase === "midday" ? 1.8 : 0.9;
    if (w.id === "rain") weight *= 0.7;
    pool.push([w.id, weight]);
  }
  return weightedPick(pool, rng);
}

export function weightedPick(pairs, rng) {
  let total = 0;
  for (const [, w] of pairs) total += w;
  let roll = rng() * total;
  for (const [value, w] of pairs) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return pairs[pairs.length - 1][0];
}

// Cast zones: where the bobber lands changes who lives under it.
export const ZONES = [
  { id: "near", name: "Near bank", maxM: 9 },
  { id: "mid", name: "Open water", maxM: 19 },
  { id: "far", name: "Far shelf", maxM: 999 },
];

export function zoneForDistance(metres) {
  for (const z of ZONES) if (metres <= z.maxM) return z;
  return ZONES[ZONES.length - 1];
}

// Score one species for the current conditions. Zero means "not here, not
// now" — the tables in fish-species.js are hard gates, everything else is a
// nudge: depth match with the cast, lure colour, bait, specimen hunger.
export function speciesScore(species, ctx) {
  if (!species.spots.includes(ctx.spotId)) return 0;
  if (!species.phases.includes(ctx.phaseId)) return 0;
  if (!species.weathers.includes(ctx.weatherId)) return 0;

  let score = species.weight;

  // Depth: far casts sink deeper; deep fish want a far cast, surface fish
  // want a short one. A mismatch does not forbid, it just thins the odds.
  const castDepth = ctx.zoneId === "near" ? 0.25 : ctx.zoneId === "mid" ? 0.55 : 0.85;
  const depthGap = Math.abs(species.depth - castDepth);
  score *= 1.25 - depthGap * 0.95;

  // Lures: bright spoons call predators, dull flies call the shy ones.
  if (ctx.lureLevel >= 1 && species.temperament === "snapper") score *= 1 + ctx.lureLevel * 0.16;
  if (ctx.lureLevel >= 2 && species.rarity >= 3) score *= 1 + (ctx.lureLevel - 1) * 0.22;
  if (ctx.lureLevel >= 3 && species.rarity >= 4) score *= 1.45;

  // Bait: rich bait pulls the bottom-feeders and the rare mouths.
  if (ctx.baitLevel >= 1 && species.depth > 0.6) score *= 1 + ctx.baitLevel * 0.18;
  if (ctx.baitLevel >= 2 && species.rarity >= 4) score *= 1.5;

  // A quest target gets a quiet helping hand so quests feel fair.
  if (ctx.questSpeciesId === species.id) score *= 1.6;

  return Math.max(0, score);
}

// Pick the fish that will come and look at the bait, or null if the water
// is simply empty here (the player should move, wait, or cast elsewhere).
export function pickSpecies(ctx, rng) {
  const pairs = [];
  for (const s of SPECIES) {
    const score = speciesScore(s, ctx);
    if (score > 0) pairs.push([s, score]);
  }
  if (!pairs.length) return null;
  return weightedPick(pairs, rng);
}

// What is biting here right now, for the spot tabs and journal hints.
export function bitingNow(spotId, phaseId, weatherId) {
  return SPECIES.filter(
    (s) =>
      s.spots.includes(spotId) &&
      s.phases.includes(phaseId) &&
      s.weathers.includes(weatherId),
  );
}

// ---------------------------------------------------------------------------
// Quests: three small promises pinned to the board each morning. They point
// the player at spots and hours they might otherwise never try.
// ---------------------------------------------------------------------------

export const QUEST_POOL = [
  { id: "q-perch", text: "Land 3 Sun Perch", kind: "species", speciesId: "sun-perch", need: 3, reward: 45 },
  { id: "q-carp", text: "Land a Copper Carp over 1.5 kg", kind: "heavy", speciesId: "copper-carp", kg: 1.5, need: 1, reward: 70 },
  { id: "q-pike", text: "Land a Glass Pike", kind: "species", speciesId: "glass-pike", need: 1, reward: 80 },
  { id: "q-eel", text: "Land a Lantern Eel at dusk", kind: "species", speciesId: "lantern-eel", need: 1, reward: 120 },
  { id: "q-five", text: "Land 5 fish in one day", kind: "count", need: 5, reward: 60 },
  { id: "q-value", text: "Sell 250 coins of fish in one day", kind: "value", need: 250, reward: 90 },
  { id: "q-rare", text: "Land a ★★★★ fish or better", kind: "rarity", rarity: 4, need: 1, reward: 110 },
  { id: "q-spots", text: "Land a fish at all three spots", kind: "spots", need: 3, reward: 85 },
  { id: "q-tench", text: "Land a Velvet Tench", kind: "species", speciesId: "velvet-tench", need: 1, reward: 75 },
  { id: "q-sturgeon", text: "Land a Mossback Sturgeon", kind: "species", speciesId: "mossback-sturgeon", need: 1, reward: 180 },
];

export function drawQuests(day, rng) {
  const pool = [...QUEST_POOL];
  const chosen = [];
  // Rotate the pool by day so consecutive mornings feel different, then draw.
  for (let i = 0; i < day % pool.length; i++) pool.push(pool.shift());
  while (chosen.length < 3 && pool.length) {
    const idx = Math.floor(rng() * pool.length);
    chosen.push({ ...pool.splice(idx, 1)[0], progress: 0, done: false, paid: false });
  }
  return chosen;
}

// Feed one landed fish (or one sale) into the quest board. Returns the
// quests that completed on this event so main.js can celebrate and pay.
export function advanceQuests(quests, event) {
  const completed = [];
  for (const q of quests) {
    if (q.done) continue;
    let gained = 0;
    if (event.type === "catch") {
      if (q.kind === "species" && event.fish.speciesId === q.speciesId) gained = 1;
      if (q.kind === "heavy" && event.fish.speciesId === q.speciesId && event.fish.kg >= q.kg) gained = 1;
      if (q.kind === "count") gained = 1;
      if (q.kind === "rarity" && event.fish.rarity >= q.rarity) gained = 1;
      if (q.kind === "spots") {
        q.spotsSeen = q.spotsSeen || [];
        if (!q.spotsSeen.includes(event.spotId)) {
          q.spotsSeen.push(event.spotId);
          gained = 1;
        }
      }
    }
    if (event.type === "sale" && q.kind === "value") gained = event.coins;
    if (gained > 0) {
      q.progress = Math.min(q.need, q.progress + gained);
      if (q.progress >= q.need) {
        q.done = true;
        completed.push(q);
      }
    }
  }
  return completed;
}

export function questProgressLabel(q) {
  if (q.done) return "done ✓";
  if (q.kind === "value") return `${q.progress}/${q.need}c`;
  return `${q.progress}/${q.need}`;
}
