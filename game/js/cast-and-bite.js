// cast-and-bite.js — charging a cast, flying the bobber, reading the bite.
//
// The cast is hold-and-release: power climbs while you hold, and the rod
// you bought decides how far a full-power cast carries. The bite is a
// small drama in three acts — the fish arrives (a shadow, a swirl), it
// tests the bait with nibbles whose rhythm names its temperament, then it
// commits and the bobber plunges. Strike during the nibbles and you scare
// it; strike late and it is gone. That reading game is the game.

import { TEMPERAMENTS } from "./fish-species.js";

// Metres a cast carries at full power, by rod level (0..3).
export const ROD_CAST_M = [17, 21, 26, 32];
// Tension the line tolerates before parting, by line level (0..3).
export const LINE_TENSION = [100, 118, 138, 162];

export function castDistanceM(power, rodLevel, aimBias) {
  const max = ROD_CAST_M[Math.min(3, rodLevel)];
  // A gentle curve: the first half of the charge is easy distance, the
  // last sliver is where casts get wild.
  const shaped = Math.pow(power, 0.82);
  return Math.max(3.5, max * shaped + aimBias);
}

// Pixel x for a cast of `metres` from the angler's stand point. The lake is
// compressed like a stage set: near water is roomy, far water squeezes.
export function xForMetres(standX, metres) {
  return standX + 120 + metres * 26.5;
}

export function metresForX(standX, x) {
  return Math.max(0, (x - standX - 120) / 26.5);
}

// A cast in flight: a parabola from rod tip to splashdown.
export function makeCast(from, toX, waterline, power) {
  return {
    fromX: from.x,
    fromY: from.y,
    toX,
    toY: waterline,
    power,
    t: 0,
    dur: 0.62 + power * 0.5,
    arc: 130 + power * 170,
  };
}

export function castPoint(cast) {
  const k = Math.min(1, cast.t / cast.dur);
  const x = cast.fromX + (cast.toX - cast.fromX) * k;
  const y =
    cast.fromY + (cast.toY - cast.fromY) * k - Math.sin(k * Math.PI) * cast.arc;
  return { x, y, k, done: k >= 1 };
}

// ---------------------------------------------------------------------------
// The bite. One object walks through phases:
//   waiting   — nothing yet; the clock and weather decide how long
//   arriving  — a shadow slides in under the bobber (the fish is real now)
//   nibbling  — tells: dips in the species' temperament rhythm
//   taken     — the plunge: strike window counting down
//   gone      — it left; main.js shows the message and resets
// ---------------------------------------------------------------------------

export function makeBite(species, ctx, rng) {
  const temperament = TEMPERAMENTS[species.temperament];
  const [nibLo, nibHi] = temperament.nibbles;
  const nibbleCount = nibLo + Math.floor(rng() * (nibHi - nibLo + 1));
  // Richer bait and a better lure shorten the wait; shy rare fish take
  // their time even when they are willing.
  const waitBase = 3.4 + species.rarity * 0.85;
  const wait =
    (waitBase * (0.65 + rng() * 0.8)) /
    (ctx.biteRate * (1 + ctx.baitLevel * 0.22 + ctx.lureLevel * 0.1));
  return {
    species,
    phase: "waiting",
    timer: Math.max(1.4, wait),
    nibblesLeft: nibbleCount,
    nibbleTimer: 0,
    dip: 0, // how far the bobber is pulled down, 0..1
    dipTarget: 0,
    tilt: 0,
    strikeWindow: temperament.strikeWindow * (1 + ctx.baitLevel * 0.07),
    strikeLeft: 0,
    shadowX: 0, // offset of the approaching fish from the bobber
    shadowDir: rng() < 0.5 ? -1 : 1,
    warned: false,
  };
}

// Advance the bite by dt seconds. Returns an event string when something
// worth a sound or a ripple happens: "arrive" | "nibble" | "taken" | "gone".
export function stepBite(bite, dt, rng) {
  const temperament = bite.species.temperament;
  // The bobber eases toward its dip target with a springy lag.
  bite.dip += (bite.dipTarget - bite.dip) * Math.min(1, dt * 11);
  bite.tilt += ((bite.dipTarget > 0.2 ? 0.34 : 0) - bite.tilt) * Math.min(1, dt * 8);

  switch (bite.phase) {
    case "waiting": {
      bite.dipTarget = 0;
      bite.timer -= dt;
      if (bite.timer <= 0) {
        bite.phase = "arriving";
        bite.timer = 1.15;
        bite.shadowX = bite.shadowDir * 190;
        return "arrive";
      }
      return null;
    }
    case "arriving": {
      bite.timer -= dt;
      bite.shadowX *= Math.max(0, 1 - dt * 2.1);
      if (bite.timer <= 0) {
        bite.phase = bite.nibblesLeft > 0 ? "nibbling" : "taken";
        bite.nibbleTimer = 0.55 + rng() * 0.7;
        if (bite.phase === "taken") return beginTake(bite);
      }
      return null;
    }
    case "nibbling": {
      bite.nibbleTimer -= dt;
      // Between nibbles the bobber recovers; on a nibble it dips by an
      // amount that names the temperament: sulkers sink, dashers jab.
      if (bite.nibbleTimer <= 0) {
        bite.nibblesLeft -= 1;
        bite.dipTarget =
          temperament === "sulker" ? 0.62 : temperament === "dasher" ? 0.42 : 0.34;
        bite.nibbleTimer =
          temperament === "sulker"
            ? 0.95 + rng() * 0.6
            : temperament === "dasher"
              ? 0.42 + rng() * 0.4
              : 0.6 + rng() * 0.55;
        if (bite.nibblesLeft <= 0) {
          bite.phase = "preTake";
          bite.timer = temperament === "sulker" ? 0.8 : 0.38 + rng() * 0.3;
        }
        return "nibble";
      }
      if (bite.nibbleTimer < bite.nibbleTimer * 0 + 0.32) bite.dipTarget = 0.06;
      return null;
    }
    case "preTake": {
      bite.timer -= dt;
      bite.dipTarget = temperament === "sulker" ? 0.8 : 0.15;
      if (bite.timer <= 0) {
        bite.phase = "taken";
        return beginTake(bite);
      }
      return null;
    }
    case "taken": {
      bite.dipTarget = 1;
      bite.strikeLeft -= dt;
      if (bite.strikeLeft <= 0) {
        bite.phase = "gone";
        bite.dipTarget = 0;
        return "gone";
      }
      return null;
    }
    default:
      return null;
  }
}

function beginTake(bite) {
  bite.strikeLeft = bite.strikeWindow;
  bite.dipTarget = 1;
  return "taken";
}

// What happens when the player strikes right now:
//   "hooked"  — inside the window, the fight begins
//   "scared"  — during nibbles/arrival, the fish bolts
//   "nothing" — no fish there at all; the bobber just hops
export function strikeResult(bite) {
  if (!bite) return "nothing";
  if (bite.phase === "taken") return "hooked";
  if (bite.phase === "nibbling" || bite.phase === "preTake" || bite.phase === "arriving") {
    return "scared";
  }
  return "nothing";
}

// A one-line read of the water for the instruction bar, so the player
// learns the tells by playing.
export function biteHint(bite) {
  if (!bite) return "The water is quiet here. Try another spot, hour, or cast length.";
  switch (bite.phase) {
    case "waiting":
      return "Watch the bobber… a shadow means something is coming.";
    case "arriving":
      return "A shadow under the bobber — something is looking at your bait.";
    case "nibbling":
      return bite.species.temperament === "sulker"
        ? "Slow, heavy dips. Do not strike yet — wait for the full sink."
        : bite.species.temperament === "dasher"
          ? "Quick double-dips. Hold your nerve for the plunge."
          : "Little taps. Wait… wait… strike when it goes clean under.";
    case "preTake":
      return "It has decided. Get ready…";
    case "taken":
      return "STRIKE! Click or press SPACE now!";
    default:
      return "";
  }
}
