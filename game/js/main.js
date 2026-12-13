// main.js — The Long Cast at Wrenwater: state, input, and the frame loop.
//
// One long day on one small lake. You stand at three spots, cast into
// water whose inhabitants depend on the hour and the weather, read the
// bobber's tells, strike on the plunge, and fight the fish by holding and
// releasing against its surges. What you land goes in the basket; the
// dockside shop turns it into coins and better gear; the journal and the
// quest board remember what the lake has taught you.
//
// Module map:
//   fish-species.js      the twelve fish and how each is painted
//   spots-and-weather.js spots, clock phases, weather, quests, bite tables
//   water-and-sky.js     sky, hills, water, reeds, pier, mist and rain
//   angler-and-rod.js    the fisher, rod bend, line, bobber, bait
//   cast-and-bite.js     cast power/flight and the bite-tell state machine
//   reel-fight.js        tension, surges, stamina, landing or losing
//   log-and-shop.js      gear catalogue, shop/log and journal panels
//   hud-and-panels.js    top bar, tension meter, catch card, title, help
//   audio-synth.js       every sound, synthesised; no audio files

import { SPECIES, speciesById, rollFish, drawFish, TEMPERAMENTS } from "./fish-species.js";
import {
  SPOTS, spotById, phaseAt, nextWeather, weatherById, pickSpecies,
  zoneForDistance, drawQuests, advanceQuests, DAY_START, DAY_END,
} from "./spots-and-weather.js";
import { drawScene, drawSplash, W, H } from "./water-and-sky.js";
import { drawAngler, drawLine, drawBobber, drawBait, handsAt, rodTip } from "./angler-and-rod.js";
import {
  castDistanceM, xForMetres, metresForX, makeCast, castPoint,
  makeBite, stepBite, strikeResult, biteHint,
} from "./cast-and-bite.js";
import { makeFight, stepFight, fightHint, fightGrade, tensionFraction } from "./reel-fight.js";
import { GEAR, nextUpgrade, basketValue, drawShop, drawJournal } from "./log-and-shop.js";
import {
  drawTopBar, drawSideButtons, drawInstruction, drawPowerGauge, drawTension,
  drawCatchCard, drawToasts, drawTitle, drawHelp, drawDayEnd, drawPaused,
} from "./hud-and-panels.js";
import * as Snd from "./audio-synth.js";

// ---------------------------------------------------------------------------
// Seeded randomness (screenshot scenes are reproducible; normal play seeds
// from the clock so no two days fish the same).
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");
const rng = mulberry32(
  params.get("seed")
    ? [...params.get("seed")].reduce((s, c) => s * 31 + c.charCodeAt(0), 7)
    : (Date.now() % 2147483647),
);

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const SAVE_KEY = "wrenwater-save-v1";

const state = {
  mode: "title", // title|idle|charging|flying|waiting|fight|catch|shop|journal|help|dayEnd
  panelReturn: "idle",
  paused: false,
  muted: false,
  frozenShot: false,
  day: 1,
  minutes: DAY_START + 18,
  weatherId: "clear",
  weatherTimer: 95,
  spotId: "shallows",
  coins: 40,
  gear: { rod: 0, line: 0, lure: 0, bait: 0 },
  basket: [],
  logToday: [],
  soldToday: 0,
  caughtToday: 0,
  totalCaught: 0,
  discovered: {},
  counts: {},
  best: {},
  quests: [],
  bestToday: null,
  streak: 0,
  // transient fishing state
  mouse: { x: 820, y: 380, down: false },
  power: 0,
  cast: null,
  bobber: null, // {x, metres, zone}
  bite: null,
  pendingFish: null,
  fight: null,
  catchCard: null,
  reeling: false,
  rodAngle: -0.55,
  rodBend: 0.05,
  message: "",
  messageUntil: 0,
  ripples: [],
  splashes: [],
  toasts: [],
  ambient: [],
  reelClickTimer: 0,
  birdTimer: 9,
};

function spot() {
  return spotById(state.spotId);
}

function groundY() {
  return spot().id === "pier" ? spot().waterline - 26 : spot().waterline - 44;
}

function toast(text, kind = "info") {
  state.toasts.push({ text, kind, born: performance.now() / 1000 });
  if (state.toasts.length > 3) state.toasts.shift();
}

function say(text, seconds = 3.2) {
  state.message = text;
  state.messageUntil = performance.now() / 1000 + seconds;
}

function ripple(x, y, maxR = 46, life = 1.5, alpha = 0.65) {
  state.ripples.push({ x, y, maxR, life, alpha, born: performance.now() / 1000, double: true });
}

function splash(x, y, power = 130, drops = 22) {
  state.splashes.push({
    x, y, power, drops,
    seed: Math.floor(rng() * 10000),
    born: performance.now() / 1000,
  });
}

function seedAmbient() {
  state.ambient = [];
  const ids = SPECIES.map((s) => s.id);
  for (let i = 0; i < 6; i++) {
    state.ambient.push({
      speciesId: ids[Math.floor(rng() * ids.length)],
      x: 380 + rng() * 820,
      depth: 0.28 + rng() * 0.62,
      len: 40 + rng() * 46,
      dir: rng() < 0.5 ? -1 : 1,
      speed: 9 + rng() * 20,
      phase: rng() * Math.PI * 2,
    });
  }
}

// ---------------------------------------------------------------------------
// Save / load (coins, gear, journal persist between visits)
// ---------------------------------------------------------------------------

function save() {
  if (shotMode) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: state.day,
      coins: state.coins,
      gear: state.gear,
      discovered: state.discovered,
      counts: state.counts,
      best: state.best,
      totalCaught: state.totalCaught,
      muted: state.muted,
    }));
  } catch {
    /* private browsing: the day still fishes fine */
  }
}

function load() {
  if (shotMode) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.day = data.day || 1;
    state.coins = data.coins ?? 40;
    state.gear = { ...state.gear, ...(data.gear || {}) };
    state.discovered = data.discovered || {};
    state.counts = data.counts || {};
    state.best = data.best || {};
    state.totalCaught = data.totalCaught || 0;
    state.muted = !!data.muted;
    Snd.setMuted(state.muted);
  } catch {
    /* a corrupt save should never sink the boat */
  }
}

// ---------------------------------------------------------------------------
// Day flow
// ---------------------------------------------------------------------------

function startDay() {
  state.minutes = DAY_START + 12;
  state.weatherId = rng() < 0.5 ? "clear" : "breeze";
  state.weatherTimer = 90 + rng() * 50;
  state.basket = [];
  state.logToday = [];
  state.soldToday = 0;
  state.caughtToday = 0;
  state.bestToday = null;
  state.streak = 0;
  state.quests = drawQuests(state.day, rng);
  state.bite = null;
  state.fight = null;
  state.bobber = null;
  state.mode = "idle";
  seedAmbient();
  toast(`Day ${state.day} — first light on Wrenwater. Three promises on the board (J).`);
  save();
}

function endDay() {
  state.mode = "dayEnd";
  state.bite = null;
  state.bobber = null;
  save();
}

function payQuests(completed) {
  for (const q of completed) {
    if (q.paid) continue;
    q.paid = true;
    state.coins += q.reward;
    toast(`✓ Promise kept: ${q.text}  (+${q.reward} coins)`, "quest");
    Snd.sndQuest();
  }
  if (completed.length) save();
}

// ---------------------------------------------------------------------------
// Fishing actions
// ---------------------------------------------------------------------------

function aimBias() {
  return Math.max(-1, Math.min(1, (state.mouse.x - 780) / 330)) * 2.2;
}

function predictedMetres() {
  return castDistanceM(Math.max(0.06, state.power), state.gear.rod, aimBias());
}

function beginCharge() {
  if (state.mode !== "idle") return;
  state.mode = "charging";
  state.power = 0.04;
  state.bobber = null;
  state.bite = null;
}

function releaseCast() {
  if (state.mode !== "charging") return;
  const metres = predictedMetres();
  const hands = handsAt(spot().standX, groundY());
  const tip = rodTip(hands, state.rodAngle, state.rodBend);
  const toX = Math.min(1215, xForMetres(spot().standX, metres));
  state.cast = makeCast(tip, toX, spot().waterline, state.power);
  state.cast.metres = metres;
  state.mode = "flying";
  state.minutes = Math.min(DAY_END, state.minutes + 2);
  Snd.sndCast(state.power);
}

function landCast() {
  const metres = state.cast.metres;
  const x = state.cast.toX;
  const zone = zoneForDistance(metres);
  state.bobber = { x, metres, zone };
  state.cast = null;
  state.mode = "waiting";
  splash(x, spot().waterline, 90, 16);
  ripple(x, spot().waterline + 3, 62, 1.7, 0.8);
  Snd.sndPlip(metres > 18);

  const ctx = {
    spotId: state.spotId,
    phaseId: phaseAt(state.minutes).id,
    weatherId: state.weatherId,
    zoneId: zone.id,
    lureLevel: state.gear.lure,
    baitLevel: state.gear.bait,
    questSpeciesId: questTargetSpecies(),
  };
  const species = pickSpecies(ctx, rng);
  if (!species) {
    state.bite = null;
    state.pendingFish = null;
    say(`Nothing feeds at the ${spot().name} in this ${phaseAt(state.minutes).name.toLowerCase()} ${weatherById(state.weatherId).name.toLowerCase()}. Move, or wait for the light to change.`, 4.5);
    return;
  }
  state.pendingFish = rollFish(species, rng);
  state.bite = makeBite(species, {
    biteRate: weatherById(state.weatherId).biteRate,
    baitLevel: state.gear.bait,
    lureLevel: state.gear.lure,
  }, rng);
}

function questTargetSpecies() {
  const q = state.quests.find((quest) => !quest.done && quest.speciesId);
  return q ? q.speciesId : null;
}

function strike() {
  if (state.mode !== "waiting") return;
  const result = strikeResult(state.bite);
  if (result === "hooked") {
    const species = state.bite.species;
    state.fight = makeFight(species, state.pendingFish, state.bobber.metres, state.gear, rng);
    state.fight.peakTension = state.fight.tension;
    state.mode = "fight";
    state.bite = null;
    splash(state.bobber.x, spot().waterline, 170, 30);
    ripple(state.bobber.x, spot().waterline + 3, 84, 1.9, 0.9);
    Snd.sndHook();
    Snd.sndSplash(true);
    say(`Hooked! Something ${species.strength > 1.2 ? "heavy" : "lively"} — hold to reel, release on the surge.`, 3.4);
  } else if (result === "scared") {
    state.bite = null;
    state.pendingFish = null;
    state.streak = 0;
    splash(state.bobber.x, spot().waterline, 110, 18);
    Snd.sndEscape();
    say("Too soon — it felt the strike and bolted. Wait for the plunge.", 3.6);
    // The water needs a moment; a fresh fish may still come to this cast.
    setTimeout(() => {
      if (state.mode === "waiting" && !state.bite && state.bobber) recastBite();
    }, 2600);
  } else {
    ripple(state.bobber.x, spot().waterline + 3, 40, 1.1, 0.6);
    Snd.sndNibble();
    say("Nothing there yet. Patience is also a technique.", 2.4);
  }
}

function recastBite() {
  const zone = state.bobber.zone;
  const species = pickSpecies({
    spotId: state.spotId,
    phaseId: phaseAt(state.minutes).id,
    weatherId: state.weatherId,
    zoneId: zone.id,
    lureLevel: state.gear.lure,
    baitLevel: state.gear.bait,
    questSpeciesId: questTargetSpecies(),
  }, rng);
  if (!species) return;
  state.pendingFish = rollFish(species, rng);
  state.bite = makeBite(species, {
    biteRate: weatherById(state.weatherId).biteRate,
    baitLevel: state.gear.bait,
    lureLevel: state.gear.lure,
  }, rng);
}

function reelInEmpty() {
  // Clicking a spot tab / pressing R reels the empty line back in.
  state.bite = null;
  state.pendingFish = null;
  state.bobber = null;
  state.mode = "idle";
  say("Line in. Cast again when ready.", 1.8);
}

function landFish() {
  const fight = state.fight;
  const fish = fight.fish;
  const species = fight.species;
  const grade = fightGrade(fight);
  if (grade.bonus > 0) fish.value = Math.round(fish.value * (1 + grade.bonus));

  state.streak += 1;
  let streakBonus = 0;
  if (state.streak >= 3) {
    streakBonus = Math.min(30, state.streak * 3);
    fish.value += streakBonus;
  }

  state.caughtToday += 1;
  state.totalCaught += 1;
  state.basket.push(fish);
  const entry = { ...fish, sold: false };
  state.logToday.push(entry);
  if (!state.bestToday || fish.value > state.bestToday.value) state.bestToday = fish;

  const isNew = !state.discovered[species.id];
  state.discovered[species.id] = true;
  state.counts[species.id] = (state.counts[species.id] || 0) + 1;
  const prevBest = state.best[species.id];
  const isBest = !prevBest || fish.kg > prevBest.kg;
  if (isBest) state.best[species.id] = { kg: fish.kg, cm: fish.cm };

  state.catchCard = { fish, species, grade, isNew, isBest, streakBonus };
  state.mode = "catch";
  state.fight = null;
  state.bobber = null;
  state.minutes = Math.min(DAY_END, state.minutes + 3);

  splash(spot().standX + 120, spot().waterline, 200, 36);
  ripple(spot().standX + 120, spot().waterline + 3, 96, 2, 0.9);
  Snd.sndSplash(true);
  Snd.sndCatch(fish.rarity);
  if (streakBonus) toast(`🔥 ${state.streak} in a row — streak bonus +${streakBonus} coins on this fish`);
  payQuests(advanceQuests(state.quests, { type: "catch", fish, spotId: state.spotId }));
  save();
}

function loseFish(reason) {
  state.fight = null;
  state.bobber = null;
  state.mode = "idle";
  state.streak = 0;
  if (reason === "snapped") {
    Snd.sndSnap();
    say("The line parted! Ease off sooner on the surge — or buy stronger line (B).", 4.2);
  } else {
    Snd.sndEscape();
    say("It shook the hook free in the slack. Keep gentle pressure on.", 4.2);
  }
}

function sellBasket() {
  if (!state.basket.length) return;
  const coins = basketValue(state);
  state.coins += coins;
  state.soldToday += coins;
  for (const entry of state.logToday) entry.sold = true;
  state.basket = [];
  Snd.sndCoin(6);
  toast(`Sold the basket for ${coins} coins. Purse: ${state.coins}.`);
  payQuests(advanceQuests(state.quests, { type: "sale", coins }));
  save();
}

function buyGear(trackId) {
  const track = GEAR.find((g) => g.id === trackId);
  const next = nextUpgrade(state, track);
  if (!next || state.coins < next.cost) return;
  state.coins -= next.cost;
  state.gear[trackId] = next.level;
  Snd.sndBuy();
  toast(`${track.icon} ${next.name} — ${next.effect}`);
  save();
}

function changeSpot(spotId) {
  if (state.spotId === spotId) return;
  if (["fight", "flying", "charging"].includes(state.mode)) {
    say("Not mid-cast. Land it or lose it first.", 2.4);
    return;
  }
  state.spotId = spotId;
  state.bite = null;
  state.pendingFish = null;
  state.bobber = null;
  if (state.mode === "waiting") state.mode = "idle";
  seedAmbient();
  Snd.sndTick();
  const s = spot();
  say(`${s.name} — ${s.blurb}`, 3.6);
}

function openPanel(mode) {
  if (["fight", "flying", "charging"].includes(state.mode)) {
    say("Hands full — finish this fish first.", 2.2);
    return;
  }
  state.panelReturn = state.mode === "catch" ? "catch" : "idle";
  state.mode = mode;
  Snd.sndTick();
}

function closePanel() {
  state.mode = state.minutes >= DAY_END && state.panelReturn !== "catch"
    ? "dayEnd"
    : state.panelReturn;
  if (state.mode === "catch" && !state.catchCard) state.mode = "idle";
  Snd.sndTick();
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
let buttons = [];

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function buttonAt(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function handleButton(id) {
  Snd.wakeAudio();
  Snd.startAmbience();
  if (id === "start-day") { startDay(); return; }
  if (id === "next-day") { state.day += 1; startDay(); return; }
  if (id === "sell-all") { sellBasket(); return; }
  if (id.startsWith("buy-")) { buyGear(id.slice(4)); return; }
  if (id.startsWith("spot-")) { changeSpot(id.slice(5)); return; }
  if (id === "open-shop") { openPanel("shop"); return; }
  if (id === "open-journal") { openPanel("journal"); return; }
  if (id === "open-help") { openPanel("help"); return; }
  if (id === "close-panel") { closePanel(); return; }
  if (id === "catch-keep") {
    state.catchCard = null;
    state.mode = state.minutes >= DAY_END ? "dayEnd" : "idle";
    Snd.sndTick();
    return;
  }
  if (id === "catch-shop") { openPanel("shop"); return; }
  if (id === "toggle-mute") {
    state.muted = Snd.toggleMuted();
    save();
    return;
  }
  if (id === "toggle-pause") {
    if (state.mode !== "title") state.paused = !state.paused;
    return;
  }
}

canvas.addEventListener("mousemove", (event) => {
  const p = canvasPoint(event);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
});

canvas.addEventListener("mousedown", (event) => {
  const p = canvasPoint(event);
  state.mouse.x = p.x;
  state.mouse.y = p.y;
  state.mouse.down = true;
  Snd.wakeAudio();
  Snd.startAmbience();
  const id = buttonAt(p.x, p.y);
  if (id) { handleButton(id); return; }
  if (state.paused) return;
  pressAction();
});

window.addEventListener("mouseup", () => {
  state.mouse.down = false;
  releaseAction();
});

function pressAction() {
  if (state.mode === "idle") beginCharge();
  else if (state.mode === "waiting") strike();
  else if (state.mode === "fight") state.reeling = true;
}

function releaseAction() {
  if (state.mode === "charging") releaseCast();
  state.reeling = false;
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  Snd.wakeAudio();
  Snd.startAmbience();
  if (key === " " || key === "enter") {
    event.preventDefault();
    if (event.repeat) return;
    if (state.mode === "title") { startDay(); return; }
    if (state.paused) return;
    const id = null;
    void id;
    pressAction();
    return;
  }
  if (key === "1") changeSpot("shallows");
  else if (key === "2") changeSpot("channel");
  else if (key === "3") changeSpot("pier");
  else if (key === "b") {
    if (state.mode === "shop") closePanel();
    else if (state.mode !== "title") openPanel("shop");
  } else if (key === "j") {
    if (state.mode === "journal") closePanel();
    else if (state.mode !== "title") openPanel("journal");
  } else if (key === "h") {
    if (state.mode === "help") closePanel();
    else if (state.mode !== "title") openPanel("help");
  } else if (key === "m") {
    state.muted = Snd.toggleMuted();
    save();
  } else if (key === "p") {
    if (state.mode !== "title") state.paused = !state.paused;
  } else if (key === "r") {
    if (state.mode === "waiting") reelInEmpty();
  } else if (key === "escape") {
    if (["shop", "journal", "help"].includes(state.mode)) closePanel();
    else if (state.paused) state.paused = false;
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === " ") releaseAction();
});

// ---------------------------------------------------------------------------
// Simulation step
// ---------------------------------------------------------------------------

let lastTime = performance.now() / 1000;

function step(now) {
  const dt = Math.min(0.05, now - lastTime);
  lastTime = now;
  if (state.paused || state.frozenShot) return;

  // Ambient fish cruise regardless of mode (the lake is alive behind panels).
  for (const a of state.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > 1260) { a.dir = -1; a.x = 1260; }
    if (a.x < 330) { a.dir = 1; a.x = 330; }
    if (rng() < dt * 0.02) a.dir *= -1;
  }
  state.ripples = state.ripples.filter((r) => now - r.born < r.life);
  state.splashes = state.splashes.filter((s) => now - s.born < 0.8);
  state.toasts = state.toasts.filter((toastItem) => now - toastItem.born < 4.8);

  const fishing = ["idle", "charging", "flying", "waiting", "fight"].includes(state.mode);
  if (fishing) {
    // The clock: a game minute every 0.55 s, so a day lasts about eight
    // minutes of fishing — long enough to plan around the light.
    state.minutes += dt / 0.55;
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = 80 + rng() * 55;
      const next = nextWeather(state.weatherId, state.minutes, rng);
      if (next !== state.weatherId) {
        state.weatherId = next;
        Snd.setAmbienceWeather(next);
        toast(`${weatherById(next).icon} Weather turns: ${weatherById(next).name}. ${weatherById(next).note}`);
      }
    }
    state.birdTimer -= dt;
    if (state.birdTimer <= 0) {
      state.birdTimer = 7 + rng() * 14;
      Snd.sndBird();
    }
    if (state.minutes >= DAY_END && ["idle", "waiting"].includes(state.mode)) {
      endDay();
      return;
    }
  }

  if (state.mode === "charging") {
    state.power = Math.min(1, state.power + dt / 1.35);
  } else if (state.mode === "flying" && state.cast) {
    state.cast.t += dt;
    if (castPoint(state.cast).done) landCast();
  } else if (state.mode === "waiting" && state.bite) {
    const event = stepBite(state.bite, dt, rng);
    if (event === "nibble") {
      ripple(state.bobber.x, spot().waterline + 3, 34, 1.1, 0.7);
      Snd.sndNibble();
    } else if (event === "taken") {
      splash(state.bobber.x, spot().waterline, 130, 20);
      ripple(state.bobber.x, spot().waterline + 3, 76, 1.6, 0.95);
      Snd.sndBite();
    } else if (event === "gone") {
      state.bite = null;
      state.pendingFish = null;
      state.streak = 0;
      Snd.sndEscape();
      say("It took the bait and left. Strike the instant it plunges.", 3.6);
      setTimeout(() => {
        if (state.mode === "waiting" && !state.bite && state.bobber) recastBite();
      }, 2800);
    }
  } else if (state.mode === "fight" && state.fight) {
    const events = stepFight(state.fight, dt, state.reeling);
    state.fight.peakTension = Math.max(state.fight.peakTension || 0, state.fight.tension);
    if (state.reeling) {
      state.reelClickTimer -= dt;
      if (state.reelClickTimer <= 0) {
        state.reelClickTimer = state.fight.state === "surge" ? 0.05 : 0.09;
        Snd.sndReelClick(state.fight.state === "surge");
      }
    }
    if (state.fight.state === "surge" && !state.reeling && rng() < dt * 6) Snd.sndDrag();
    for (const event of events) {
      if (event === "telegraph") {
        const pos = fightFishPos();
        ripple(pos.x, spot().waterline + 3, 54, 1.2, 0.8);
      } else if (event === "surface") {
        const pos = fightFishPos();
        splash(pos.x, spot().waterline, 120, 20);
        ripple(pos.x, spot().waterline + 3, 70, 1.5, 0.85);
        Snd.sndSplash(false);
      } else if (event === "landed") {
        landFish();
      } else if (event === "snapped") {
        loseFish("snapped");
      } else if (event === "escaped") {
        loseFish("escaped");
      }
    }
  }

  // Rod pose eases toward whatever the mode demands.
  let targetAngle = -0.55;
  let targetBend = 0.05;
  if (state.mode === "charging") {
    targetAngle = -0.72 - state.power * 0.42;
    targetBend = 0.15 + state.power * 0.72;
  } else if (state.mode === "flying") {
    targetAngle = -0.18;
    targetBend = 0.3;
  } else if (state.mode === "waiting") {
    targetAngle = -0.4;
    targetBend = 0.08 + (state.bite ? state.bite.dip * 0.3 : 0);
  } else if (state.mode === "fight" && state.fight) {
    targetAngle = -0.62 - tensionFraction(state.fight) * 0.3;
    targetBend = 0.25 + tensionFraction(state.fight) * 0.72;
  } else if (state.mode === "catch") {
    targetAngle = -0.85;
    targetBend = 0.12;
  }
  const ease = Math.min(1, dt * 7);
  state.rodAngle += (targetAngle - state.rodAngle) * ease;
  state.rodBend += (targetBend - state.rodBend) * ease;
}

function fightFishPos() {
  const fight = state.fight;
  const x = xForMetres(spot().standX, fight.metres);
  const wl = spot().waterline;
  const y = wl + 34 + fight.depth * (H - wl - 118);
  return { x, y };
}

function fishPixelLength(cm) {
  return Math.min(268, 84 + cm * 1.85);
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function instructionText(now) {
  if (now < state.messageUntil && state.message) return { text: state.message, urgent: false };
  switch (state.mode) {
    case "idle":
      return { text: `Aim with the mouse, HOLD to charge a cast — ${spot().name}, ${phaseAt(state.minutes).name.toLowerCase()}, ${weatherById(state.weatherId).name.toLowerCase()}.`, urgent: false };
    case "charging":
      return { text: `Release to cast ${predictedMetres().toFixed(0)} m into the ${zoneForDistance(predictedMetres()).name.toLowerCase()}…`, urgent: false };
    case "flying":
      return { text: "Away it goes…", urgent: false };
    case "waiting": {
      const hint = biteHint(state.bite);
      return { text: hint, urgent: state.bite && state.bite.phase === "taken" };
    }
    case "fight":
      return {
        text: fightHint(state.fight, state.reeling),
        urgent: state.fight && (state.fight.state === "telegraph" || (state.fight.state === "surge" && state.reeling)),
      };
    default:
      return { text: "", urgent: false };
  }
}

function render(now) {
  const t = now;
  buttons = [];
  const hoverId = buttonAt(state.mouse.x, state.mouse.y);
  const s = spot();
  const wl = s.waterline;

  drawScene(ctx, {
    spot: s,
    minutes: state.minutes,
    weatherId: state.weatherId,
    t,
    ripples: state.ripples,
    ambient: state.ambient,
  });

  const hands = handsAt(s.standX, groundY());
  const tip = rodTip(hands, state.rodAngle, state.rodBend);
  let lineEnd = null;
  let lineTension = 0.12;

  // Aim / landing preview ring.
  if (state.mode === "idle" || state.mode === "charging") {
    const metres = state.mode === "charging" ? predictedMetres() : metresForX(s.standX, state.mouse.x);
    const rx = Math.min(1215, Math.max(360, xForMetres(s.standX, metres)));
    const pulse = 1 + Math.sin(t * 4) * 0.08;
    ctx.strokeStyle = state.mode === "charging" ? "rgba(255,233,168,0.95)" : "rgba(242,232,206,0.55)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(rx, wl + 4, 34 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rx, wl + 4, 18 * pulse, 5 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (state.mode === "charging") lineEnd = { x: rx, y: wl };
  }

  // Cast in flight.
  if (state.mode === "flying" && state.cast) {
    const p = castPoint(state.cast);
    lineEnd = { x: p.x, y: p.y };
    lineTension = 0.3;
    drawBobber(ctx, p.x, p.y, 0, Math.sin(t * 9) * 0.5, t);
  }

  // Waiting: bobber, bait below, and the approaching shadow.
  if (state.mode === "waiting" && state.bobber) {
    const bx = state.bobber.x;
    const dip = state.bite ? state.bite.dip : 0;
    const tilt = state.bite ? state.bite.tilt : 0;
    if (state.bite && ["arriving", "nibbling", "preTake", "taken"].includes(state.bite.phase)) {
      const species = state.bite.species;
      const shadowX = bx + state.bite.shadowX * 0.4;
      const fy = wl + 52 + species.depth * 150;
      const facing = shadowX < bx ? 1 : -1;
      drawFish(ctx, species, shadowX, fy, fishPixelLength(state.pendingFish ? state.pendingFish.cm : 30) * 0.92,
        facing, t * 7, { alpha: 0.78 });
      // Bubbles rising off the fish as it mouths the bait.
      if (state.bite.phase !== "arriving") {
        ctx.fillStyle = "rgba(235,248,246,0.8)";
        for (let i = 0; i < 5; i++) {
          const bubY = fy - 14 - ((t * 46 + i * 29) % 66);
          ctx.beginPath();
          ctx.arc(bx + Math.sin(t * 3 + i * 2.1) * 9, bubY, 2 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Leader line down to the bait.
    const baitY = wl + 58 + (state.bite ? state.bite.species.depth * 130 : 60);
    ctx.strokeStyle = "rgba(245,248,240,0.5)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(bx, wl + dip * 14);
    ctx.quadraticCurveTo(bx + 6, (wl + baitY) / 2, bx, baitY);
    ctx.stroke();
    drawBait(ctx, bx, baitY, state.gear.lure, t);
    const bead = drawBobber(ctx, bx, wl, dip, tilt, t);
    lineEnd = bead;
    lineTension = 0.18 + dip * 0.55;
    if (state.bite && state.bite.phase === "taken") {
      // The strike prompt, impossible to miss.
      const pulse = 1 + Math.sin(t * 16) * 0.1;
      ctx.save();
      ctx.translate(bx, wl - 84);
      ctx.scale(pulse, pulse);
      ctx.font = "700 34px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(90,30,16,0.9)";
      ctx.strokeText("STRIKE!", 0, 0);
      ctx.fillStyle = "#ffe9a8";
      ctx.fillText("STRIKE!", 0, 0);
      ctx.restore();
    }
  }

  // The fight: fish on the line, underwater and unmistakable.
  if (state.mode === "fight" && state.fight) {
    const fight = state.fight;
    const pos = fightFishPos();
    const len = fishPixelLength(fight.fish.cm);
    const dir = fight.state === "surge" || fight.state === "telegraph" ? 1 : fight.dir;
    const tilt = fight.state === "telegraph" ? -0.34 : fight.state === "surge" ? 0.12 : Math.sin(t * 2.4) * 0.07;
    drawFish(ctx, fight.species, pos.x, pos.y, len, dir, fight.wagPhase + t * 2,
      { gilded: fight.fish.gilded, tilt });
    // Bubbles streaming when it runs.
    if (fight.state === "surge" || fight.state === "telegraph") {
      ctx.fillStyle = "rgba(235,248,246,0.85)";
      for (let i = 0; i < 9; i++) {
        const bx = pos.x + dir * len * 0.42 - dir * ((t * 90 + i * 23) % 70);
        const by = pos.y - 8 - ((t * 60 + i * 17) % 54);
        ctx.beginPath();
        ctx.arc(bx, by, 2 + (i % 3) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The hook point is the mouth; the bobber rides the line at the surface.
    const mouth = { x: pos.x + dir * len * 0.48, y: pos.y - 4 };
    lineEnd = mouth;
    lineTension = Math.min(1, tensionFraction(fight));
    const surfK = (wl - tip.y) / Math.max(1, mouth.y - tip.y);
    const bobX = tip.x + (mouth.x - tip.x) * Math.min(1, Math.max(0, surfK));
    drawBobber(ctx, bobX, wl, 0.35, 0.5, t);
    if (fight.state === "telegraph") {
      ctx.save();
      ctx.font = "700 26px Georgia, serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(90,30,16,0.9)";
      ctx.strokeText("SURGE — RELEASE!", pos.x, Math.max(120, pos.y - len * 0.42));
      ctx.fillStyle = "#ffd9a0";
      ctx.fillText("SURGE — RELEASE!", pos.x, Math.max(120, pos.y - len * 0.42));
      ctx.restore();
    }
  }

  if (lineEnd) drawLine(ctx, tip, lineEnd, lineTension, t);

  for (const splashItem of state.splashes) drawSplash(ctx, splashItem, t);

  const pose =
    state.mode === "fight" ? (state.reeling ? "reel" : "fight")
    : state.mode === "charging" ? "charge"
    : "idle";
  drawAngler(ctx, {
    standX: s.standX,
    groundY: groundY(),
    angle: state.rodAngle,
    bend: state.rodBend,
    t,
    pose,
  });

  // Streak flame near the angler.
  if (state.streak >= 2 && ["idle", "waiting", "fight"].includes(state.mode)) {
    ctx.save();
    ctx.font = "700 17px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd9a0";
    ctx.strokeStyle = "rgba(60,32,10,0.85)";
    ctx.lineWidth = 4;
    const label = `🔥 streak ×${state.streak}`;
    ctx.strokeText(label, s.standX + 30, groundY() - 176);
    ctx.fillText(label, s.standX + 30, groundY() - 176);
    ctx.restore();
  }

  if (state.mode === "title") {
    drawTitle(ctx, state, buttons, hoverId, t);
  } else {
    drawTopBar(ctx, state, buttons, hoverId);
    if (!["shop", "journal", "help", "dayEnd", "catch"].includes(state.mode)) {
      drawSideButtons(ctx, state, buttons, hoverId);
    }
    if (state.mode === "charging") {
      drawPowerGauge(ctx, state.power, state.gear.rod, predictedMetres(),
        zoneForDistance(predictedMetres()).name);
    }
    if (state.mode === "fight" && state.fight) {
      drawTension(ctx, state.fight, state.fight.fish.name);
    }
    if (state.mode === "catch") drawCatchCard(ctx, state, buttons, hoverId, t);
    if (state.mode === "shop") drawShop(ctx, state, buttons, hoverId, t);
    if (state.mode === "journal") drawJournal(ctx, state, buttons, hoverId, t);
    if (state.mode === "help") drawHelp(ctx, buttons, hoverId);
    if (state.mode === "dayEnd") drawDayEnd(ctx, state, buttons, hoverId);
    const hint = instructionText(now);
    if (hint.text && !["shop", "journal", "help", "dayEnd", "catch"].includes(state.mode)) {
      drawInstruction(ctx, hint.text, hint.urgent);
    }
  }
  drawToasts(ctx, state.toasts, t);
  if (state.paused) drawPaused(ctx, buttons, hoverId);
}

function frame() {
  const now = performance.now() / 1000;
  step(now);
  render(now);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Screenshot scenes (?shot=cover|catch|shop|dusk). These arrange real game
// state — a real fight, a real catch card, a real shop log — and freeze the
// simulation so the render is stable. Nothing is composited or faked: the
// same code that plays the game draws these frames.
// ---------------------------------------------------------------------------

function fakeCatch(speciesId, cm, kg, value, extra = {}) {
  const species = speciesById(speciesId);
  return {
    speciesId, name: (extra.gilded ? "Gilded " : "") + species.name,
    cm, kg, value, gilded: !!extra.gilded,
    rarity: Math.min(5, species.rarity + (extra.gilded ? 1 : 0)),
    specimen: !!extra.specimen, sold: !!extra.sold,
  };
}

function seedDayLog() {
  const log = [
    fakeCatch("sun-perch", 22, 0.31, 14),
    fakeCatch("reed-dace", 17, 0.14, 8),
    fakeCatch("silver-bream", 36, 1.08, 38),
    fakeCatch("copper-carp", 54, 2.71, 74),
    fakeCatch("sun-perch", 25, 0.42, 19, { gilded: true }),
    fakeCatch("ember-char", 41, 1.32, 86),
  ];
  state.logToday = log;
  state.basket = [...log];
  state.caughtToday = log.length;
  state.totalCaught = 23;
  state.coins = 186;
  state.gear = { rod: 1, line: 1, lure: 1, bait: 1 };
  state.discovered = { "sun-perch": true, "reed-dace": true, "silver-bream": true, "copper-carp": true, "ember-char": true, "glass-pike": true };
  state.counts = { "sun-perch": 9, "reed-dace": 5, "silver-bream": 3, "copper-carp": 2, "ember-char": 1, "glass-pike": 1 };
  state.best = {
    "sun-perch": { kg: 0.42, cm: 25 }, "reed-dace": { kg: 0.14, cm: 17 },
    "silver-bream": { kg: 1.08, cm: 36 }, "copper-carp": { kg: 2.71, cm: 54 },
    "ember-char": { kg: 1.32, cm: 41 }, "glass-pike": { kg: 2.05, cm: 71 },
  };
  state.quests = drawQuests(3, mulberry32(42));
  state.quests[0].progress = Math.min(2, state.quests[0].need);
}

function setupShot(name) {
  state.frozenShot = true;
  state.day = 3;
  seedAmbient();
  if (name === "cover") {
    // Dawn, reed shallows, a copper carp mid-fight on a singing line.
    seedDayLog();
    state.spotId = "shallows";
    state.minutes = 6 * 60 + 42;
    state.weatherId = "breeze";
    state.streak = 3;
    const species = speciesById("copper-carp");
    const fish = fakeCatch("copper-carp", 58, 3.12, 92, { specimen: true });
    state.fight = makeFight(species, fish, 10.6, state.gear, mulberry32(7));
    state.fight.tension = 84;
    state.fight.depth = 0.52;
    state.fight.dir = 1;
    state.fight.state = "telegraph";
    state.fight.stamina = state.fight.maxStamina * 0.58;
    state.rodAngle = -0.94;
    state.rodBend = 0.82;
    state.mode = "fight";
    state.message = "It is turning away — SURGE coming. Let go of the reel!";
    state.messageUntil = Infinity;
    ripple(xForMetres(spot().standX, 10.6), spot().waterline + 3, 70, 99, 0.8);
    state.ripples[0].born = performance.now() / 1000 - 0.5;
  } else if (name === "catch") {
    seedDayLog();
    state.spotId = "channel";
    state.minutes = 10 * 60 + 18;
    state.weatherId = "overcast";
    const fish = fakeCatch("ember-char", 44, 1.48, 104, { specimen: true });
    state.logToday.push({ ...fish });
    state.basket.push(fish);
    state.caughtToday = 7;
    state.catchCard = {
      fish, species: speciesById("ember-char"),
      grade: { label: "Textbook", bonus: 0.12 },
      isNew: false, isBest: true, streakBonus: 0,
    };
    state.rodAngle = -0.85;
    state.rodBend = 0.14;
    state.mode = "catch";
  } else if (name === "shop") {
    seedDayLog();
    state.spotId = "pier";
    state.minutes = 16 * 60 + 24;
    state.weatherId = "clear";
    state.soldToday = 64;
    state.mode = "shop";
    state.panelReturn = "idle";
  } else if (name === "dusk") {
    seedDayLog();
    state.spotId = "pier";
    state.minutes = 19 * 60 + 36;
    state.weatherId = "mist";
    state.mode = "waiting";
    const species = speciesById("lantern-eel");
    state.pendingFish = fakeCatch("lantern-eel", 88, 1.62, 128);
    state.bobber = { x: 902, metres: 19.4, zone: zoneForDistance(19.4) };
    state.bite = makeBite(species, { biteRate: 1.2, baitLevel: 1, lureLevel: 1 }, mulberry32(11));
    state.bite.phase = "nibbling";
    state.bite.dip = 0.42;
    state.bite.dipTarget = 0.42;
    state.bite.shadowX = 60;
    state.rodAngle = -0.4;
    state.rodBend = 0.22;
    state.toasts = [{
      text: "✓ Promise kept: Land 5 fish in one day  (+60 coins)",
      kind: "quest",
      born: performance.now() / 1000 - 0.4,
    }];
    state.message = "Quick double-dips at the Old Pier — a lantern eel is mouthing the bait. Wait for the plunge…";
    state.messageUntil = Infinity;
  }
}

// Debug / playtest hooks. Harmless in normal play; they only expose what
// the UI already shows and let a test drive a full cast-bite-fight-catch.
window.__wrenwater = {
  state,
  start: () => startDay(),
  charge: () => beginCharge(),
  release: () => releaseCast(),
  strike: () => strike(),
  reel: (on) => { state.reeling = !!on; },
  openShop: () => openPanel("shop"),
  summary: () => ({
    mode: state.mode,
    caughtToday: state.caughtToday,
    coins: state.coins,
    basket: state.basket.length,
    minutes: Math.round(state.minutes),
    spot: state.spotId,
  }),
};

load();
state.quests = drawQuests(state.day, rng);
seedAmbient();
if (shotMode) setupShot(shotMode);
document.body.classList.add("playing");
requestAnimationFrame(frame);
