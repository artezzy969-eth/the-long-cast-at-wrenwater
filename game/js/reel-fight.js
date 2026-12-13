// reel-fight.js — the fight: hold to reel, let go when it surges.
//
// A hooked fish has a distance, a depth, a direction and a temper. It
// cruises, it turns, and now and then it telegraphs a surge — tail up,
// bubbles, body angled away — and then runs hard. Reeling into a surge
// spikes the tension toward the line's limit; giving line lets tension
// fall but hands back distance. The fish tires when you gain line against
// its calm swimming and recovers while it runs. Land it by bringing it
// to the bank; lose it by snapping the line or letting it shake free at
// slack line for too long. Reading the fish beats mashing the button.

import { LINE_TENSION } from "./cast-and-bite.js";

export function makeFight(species, fish, startMetres, gear, rng) {
  return {
    species,
    fish,
    metres: Math.max(6, startMetres),
    startMetres: Math.max(6, startMetres),
    depth: species.depth, // 0 surface .. 1 bottom
    dir: -1, // facing the angler or away
    state: "cruise", // cruise | telegraph | surge | tired | landed | snapped | escaped
    stateTimer: 1.1 + rng() * 1.2,
    tension: 26,
    stamina: species.stamina, // drains to 0; a tired fish comes in meekly
    maxStamina: species.stamina,
    slackTimer: 0,
    runCount: 0,
    biggestRun: 0,
    fightTime: 0,
    rng,
    lineLevel: gear.line,
    rodLevel: gear.rod,
    splashCooldown: 0,
    wagPhase: rng() * Math.PI * 2,
  };
}

export function tensionLimit(fight) {
  return LINE_TENSION[Math.min(3, fight.lineLevel)];
}

export function tensionFraction(fight) {
  return Math.min(1.15, fight.tension / tensionLimit(fight));
}

// Advance the fight. `reeling` is whether the player is holding.
// Returns events: "surge-start" | "surface" | "landed" | "snapped" | "escaped".
export function stepFight(fight, dt, reeling) {
  const events = [];
  if (["landed", "snapped", "escaped"].includes(fight.state)) return events;
  fight.fightTime += dt;
  fight.splashCooldown -= dt;
  const sp = fight.species;
  const tired = fight.stamina <= 0;
  const strength = sp.strength * (tired ? 0.42 : 1);

  // --- the fish's own agenda -------------------------------------------
  fight.stateTimer -= dt;
  if (fight.state === "cruise" && fight.stateTimer <= 0) {
    if (!tired && fight.rng() < 0.72) {
      fight.state = "telegraph";
      fight.stateTimer = 0.62;
      fight.dir = 1; // turns away: the tell
      events.push("telegraph");
    } else {
      // Change depth and direction, keep cruising.
      fight.dir = fight.rng() < 0.55 ? -1 : 1;
      fight.depth = clamp(
        fight.depth + (fight.rng() - 0.5) * 0.45,
        0.08,
        0.96,
      );
      fight.stateTimer = 0.9 + fight.rng() * 1.5;
    }
  } else if (fight.state === "telegraph" && fight.stateTimer <= 0) {
    fight.state = "surge";
    fight.stateTimer = 0.85 + fight.rng() * 0.75 * Math.min(1.6, sp.strength);
    fight.runCount += 1;
    events.push("surge-start");
  } else if (fight.state === "surge" && fight.stateTimer <= 0) {
    fight.state = "cruise";
    fight.stateTimer = (tired ? 1.8 : 1.0) + fight.rng() * 1.4;
    fight.dir = -1;
  }

  const surging = fight.state === "surge";
  const telegraphing = fight.state === "telegraph";

  // --- distance ---------------------------------------------------------
  const reelSpeed = (2.6 + fight.rodLevel * 0.55) * (tired ? 1.35 : 1);
  let delta = 0;
  if (surging) {
    // A run: fast away, faster if you foolishly keep winding.
    delta += (3.4 + strength * 2.5) * dt;
    if (reeling) delta += 0.9 * dt;
    fight.biggestRun = Math.max(fight.biggestRun, delta / Math.max(dt, 0.001));
  } else if (fight.dir === 1 && !telegraphing) {
    delta += strength * 0.75 * dt; // swimming away, unhurried
  } else {
    delta -= strength * 0.28 * dt; // drifting toward you
  }
  if (reeling && !surging) {
    delta -= reelSpeed * dt * (telegraphing ? 0.55 : 1);
  }
  if (!reeling && !surging) {
    delta += 0.32 * dt; // line pays out a touch when you rest
  }
  fight.metres = clamp(fight.metres + delta, 0, 42);

  // --- tension ----------------------------------------------------------
  const limit = tensionLimit(fight);
  if (reeling && surging) {
    fight.tension += (46 + strength * 34) * dt;
  } else if (reeling) {
    fight.tension += (13 + strength * 9) * dt;
  } else if (surging) {
    fight.tension -= 16 * dt; // drag sings, line survives
  } else {
    fight.tension -= 30 * dt;
  }
  // A fish close to the bank thrashes: tension gets twitchy in the shallows.
  if (fight.metres < 5 && !tired) {
    fight.tension += Math.sin(fight.fightTime * 7.3) * 9 * dt;
  }
  fight.tension = clamp(fight.tension, 0, limit * 1.2);

  // --- stamina ----------------------------------------------------------
  if (reeling && !surging) {
    fight.stamina -= dt * (0.16 + strength * 0.05);
  } else if (surging) {
    fight.stamina -= dt * 0.1; // running costs the fish too
    fight.stamina += dt * 0.045;
  } else if (!reeling) {
    fight.stamina = Math.min(fight.maxStamina, fight.stamina + dt * 0.05);
  }
  fight.stamina = Math.max(0, fight.stamina);

  // --- slack line: a loose hook works free ------------------------------
  if (fight.tension < 6 && !surging) {
    fight.slackTimer += dt;
    if (fight.slackTimer > 2.6) {
      fight.state = "escaped";
      events.push("escaped");
      return events;
    }
  } else {
    fight.slackTimer = Math.max(0, fight.slackTimer - dt * 2);
  }

  // --- endings ------------------------------------------------------------
  if (fight.tension >= limit) {
    fight.state = "snapped";
    events.push("snapped");
    return events;
  }
  if (fight.metres <= 1.6) {
    fight.state = "landed";
    events.push("landed");
    return events;
  }
  // Near the surface in close, it rolls and splashes.
  if (fight.depth < 0.3 && fight.metres < 9 && fight.splashCooldown <= 0) {
    fight.splashCooldown = 1.15;
    events.push("surface");
  }
  fight.wagPhase += dt * (surging ? 15 : reeling ? 10 : 6.5);
  return events;
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// The instruction line during a fight: always names the read.
export function fightHint(fight, reeling) {
  if (!fight) return "";
  if (fight.state === "telegraph") return "It is turning away — SURGE coming. Let go of the reel!";
  if (fight.state === "surge") return reeling
    ? "RELEASE! You are reeling into the run — the line will part!"
    : "Good — let it run. Wind again when it turns.";
  if (fight.stamina <= 0) return "It is tired now. Steady pressure brings it in.";
  if (tensionFraction(fight) > 0.8) return "Tension in the red — ease off before the line snaps!";
  if (fight.tension < 8) return "Slack line! Wind in, or the hook will work free.";
  if (fight.metres < 5) return "Nearly there — it will thrash in the shallows. Stay ready to release.";
  return "Hold to reel. Watch its body: tail-up and turning means a surge.";
}

// A grade for the fight, shown on the catch card. Clean fights earn a
// small coin bonus at the shop, which makes good play pay twice.
export function fightGrade(fight) {
  if (!fight) return { label: "—", bonus: 0 };
  const peak = fight.peakTension ?? fight.tension;
  if (fight.runCount === 0 && fight.fightTime < 9) return { label: "Swift & clean", bonus: 0.15 };
  if (peak < tensionLimit(fight) * 0.72) return { label: "Textbook", bonus: 0.12 };
  if (peak < tensionLimit(fight) * 0.92) return { label: "Hard fought", bonus: 0.06 };
  return { label: "By a thread!", bonus: 0.03 };
}
