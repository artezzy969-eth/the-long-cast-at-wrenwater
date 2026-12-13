// hud-and-panels.js — everything the player reads while fishing.
//
// Design rule: the UI stays out of the water. A slim top bar carries the
// clock, weather, spot tabs, purse and catch count; one instruction line
// at the bottom always names the next read; the tension meter only exists
// while a fish is on. Big type throughout — this game is judged and played
// at a glance, and a fishing HUD should read like a pub sign, not a form.

import { drawFish, rarityStars } from "./fish-species.js";
import { SPOTS, clockLabel, phaseAt, weatherById, bitingNow } from "./spots-and-weather.js";
import { panel, button, heading, bodyText, roundRect, basketValue } from "./log-and-shop.js";
import { tensionFraction, tensionLimit } from "./reel-fight.js";

export function drawTopBar(ctx, state, buttons, hoverId) {
  // Translucent dark band so text reads over sky of any hour.
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "rgba(14,26,32,0.88)");
  grad.addColorStop(1, "rgba(14,26,32,0.62)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = "rgba(232,221,196,0.25)";
  ctx.fillRect(0, 63, 1280, 1.5);

  heading(ctx, "The Long Cast", 18, 25, 21, "#f2e3ba");
  bodyText(ctx, "at Wrenwater", 18, 47, 13.5, "rgba(210,224,214,0.85)");

  // Clock + phase + day.
  const phase = phaseAt(state.minutes);
  heading(ctx, clockLabel(state.minutes), 196, 25, 24, "#ffe9a8");
  bodyText(ctx, `Day ${state.day} · ${phase.name}`, 196, 48, 13.5, "rgba(210,224,214,0.9)");

  // Day arc: a thin progress line with a sun dot.
  const arcX = 292;
  const arcW = 128;
  const frac = Math.min(1, Math.max(0, (state.minutes - 330) / 900));
  ctx.strokeStyle = "rgba(232,221,196,0.4)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(arcX, 44);
  ctx.quadraticCurveTo(arcX + arcW / 2, 16, arcX + arcW, 44);
  ctx.stroke();
  const sunX = arcX + frac * arcW;
  const sunY = 44 - Math.sin(frac * Math.PI) * 17;
  ctx.fillStyle = "#ffd98e";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Weather.
  const weather = weatherById(state.weatherId);
  heading(ctx, `${weather.icon} ${weather.name}`, 448, 25, 19, "#cfe3d2");
  bodyText(ctx, weather.note, 448, 48, 12.5, "rgba(210,224,214,0.8)");

  // Spot tabs (clickable, keys 1/2/3). The dot count = species biting now.
  let tx = 742;
  for (const spot of SPOTS) {
    const active = state.spotId === spot.id;
    const biting = bitingNow(spot.id, phase.id, state.weatherId).length;
    button(ctx, buttons, `spot-${spot.id}`, tx, 10, 112, 44,
      `${spot.key} ${spot.name.split(" ")[spot.name.split(" ").length - 1]}`,
      { hoverId, primary: active, fontSize: 15.5 });
    ctx.fillStyle = active ? "#2c2010" : "#a8d8a8";
    ctx.font = "700 11.5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(biting ? `${biting} biting` : "quiet", tx + 56, 47);
    tx += 120;
  }

  // Purse + catch count: the two numbers that prove the loop.
  heading(ctx, `🪙 ${state.coins}`, 1116, 23, 21, "#f6cf6a");
  bodyText(ctx, `🎣 ${state.caughtToday} caught · basket ${basketValue(state)}c`,
    1116, 47, 13.5, "rgba(210,224,214,0.92)");
}

export function drawSideButtons(ctx, state, buttons, hoverId) {
  const items = [
    ["open-shop", "🛒 Shop (B)"],
    ["open-journal", "📖 Journal (J)"],
    ["open-help", "? Help (H)"],
    ["toggle-mute", state.muted ? "🔇 Muted (M)" : "🔊 Sound (M)"],
    ["toggle-pause", state.paused ? "▶ Resume" : "⏸ Pause (P)"],
  ];
  items.forEach(([id, label], i) => {
    button(ctx, buttons, id, 1096, 76 + i * 50, 168, 42, label,
      { hoverId, fontSize: 15.5 });
  });
}

export function drawInstruction(ctx, text, urgent = false) {
  if (!text) return;
  ctx.save();
  ctx.font = "700 20px Georgia, serif";
  const w = Math.min(1120, ctx.measureText(text).width + 56);
  const x = (1280 - w) / 2;
  const y = 720 - 58;
  ctx.fillStyle = urgent ? "rgba(122,44,28,0.92)" : "rgba(14,26,32,0.82)";
  roundRect(ctx, x, y, w, 44, 12);
  ctx.fill();
  ctx.strokeStyle = urgent ? "rgba(255,196,140,0.8)" : "rgba(232,221,196,0.35)";
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 44, 12);
  ctx.stroke();
  ctx.fillStyle = urgent ? "#ffe9c9" : "#f2e8ce";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 640, y + 23);
  ctx.restore();
}

// Cast power: a vertical gauge beside the angler with zone ticks, so the
// player learns where near/mid/far live on the charge.
export function drawPowerGauge(ctx, power, rodLevel, aimMetres, zoneName) {
  const x = 52;
  const y = 196;
  const h = 250;
  const w = 30;
  panel(ctx, x - 14, y - 44, 150, h + 92);
  heading(ctx, "CAST", x + 2, y - 24, 17, "#f2e3ba");
  // Track.
  ctx.fillStyle = "rgba(220,228,220,0.18)";
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  // Fill, green to amber to red as it overcharges.
  const fillH = h * Math.min(1, power);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, "#7dbb7d");
  grad.addColorStop(0.62, "#e8b856");
  grad.addColorStop(1, "#d95f43");
  ctx.fillStyle = grad;
  if (fillH > 4) {
    roundRect(ctx, x, y + h - fillH, w, fillH, 8);
    ctx.fill();
  }
  // Zone ticks.
  ctx.fillStyle = "rgba(242,232,206,0.92)";
  ctx.font = "13px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const ticks = [[0.32, "near"], [0.66, "open"], [0.97, "far shelf"]];
  for (const [k, label] of ticks) {
    const ty = y + h - h * k;
    ctx.fillRect(x + w + 3, ty - 1, 9, 2);
    ctx.fillText(label, x + w + 16, ty);
  }
  bodyText(ctx, `${aimMetres.toFixed(0)} m`, x + 15, y + h + 22, 19, "#ffe9a8", "center");
  bodyText(ctx, zoneName, x + 15, y + h + 43, 13, "rgba(210,224,214,0.9)", "center");
  void rodLevel;
}

// The tension meter: the fight's whole story in one bar. Green is safe,
// amber is work, red is a parted line. A fish marker shows distance home.
export function drawTension(ctx, fight, speciesName) {
  const x = 872;
  const y = 330;
  const w = 356;
  const h = 128;
  panel(ctx, x, y, w, h);
  heading(ctx, `On the line: ${speciesName}`, x + 20, y + 26, 19, "#f2e3ba");
  bodyText(ctx, `${fight.metres.toFixed(1)} m out`, x + w - 20, y + 26, 16, "#cfe3d2", "right");

  const bx = x + 20;
  const bw = w - 40;
  const by = y + 48;
  const bh = 24;
  // Zones.
  const zones = [[0, 0.55, "#5d9e6a"], [0.55, 0.8, "#e8b856"], [0.8, 1, "#d95f43"]];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(bx + bw * a, by, bw * (b - a), bh);
    ctx.globalAlpha = 1;
  }
  const frac = Math.min(1, tensionFraction(fight));
  const fillGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  fillGrad.addColorStop(0, "#7dbb7d");
  fillGrad.addColorStop(0.62, "#e8b856");
  fillGrad.addColorStop(1, "#e04a30");
  ctx.fillStyle = fillGrad;
  if (frac > 0.01) {
    roundRect(ctx, bx, by, bw * frac, bh, 6);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(245,234,205,0.6)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, bx, by, bw, bh, 6);
  ctx.stroke();
  bodyText(ctx, "LINE TENSION", bx, by + bh + 16, 12.5, "rgba(210,224,214,0.9)");
  bodyText(ctx, `${Math.round(fight.tension)} / ${tensionLimit(fight)}`,
    bx + bw, by + bh + 16, 13.5, frac > 0.8 ? "#ff9a7a" : "#f2e8ce", "right");

  // Stamina: the fish's remaining fight.
  const sy = by + bh + 30;
  ctx.fillStyle = "rgba(220,228,220,0.16)";
  roundRect(ctx, bx, sy, bw, 9, 4);
  ctx.fill();
  const stamFrac = fight.maxStamina > 0 ? fight.stamina / fight.maxStamina : 0;
  ctx.fillStyle = stamFrac > 0.35 ? "#7fb6c9" : "#a8d8a8";
  if (stamFrac > 0.01) {
    roundRect(ctx, bx, sy, bw * stamFrac, 9, 4);
    ctx.fill();
  }
  bodyText(ctx, stamFrac <= 0 ? "fish is tired" : "fish stamina",
    bx + bw, sy + 4, 11.5, "rgba(210,224,214,0.85)", "right");
}

// The catch card: the fish, big, with its numbers and what it adds to the
// day. This is the moment the count visibly goes up.
export function drawCatchCard(ctx, state, buttons, hoverId, t) {
  const card = state.catchCard;
  if (!card) return;
  const { fish, species, grade, isNew, isBest } = card;
  const x = 742;
  const y = 118;
  const w = 486;
  const h = 352;
  panel(ctx, x, y, w, h, { top: "rgba(44,62,58,0.97)", bottom: "rgba(26,44,46,0.98)" });
  heading(ctx, `Catch #${state.caughtToday} — landed!`, x + 26, y + 34, 24, "#ffe9a8");
  if (isNew) {
    bodyText(ctx, "✦ NEW SPECIES for the journal ✦", x + w - 26, y + 34, 14.5, "#a8d8a8", "right");
  } else if (isBest) {
    bodyText(ctx, "✦ personal best ✦", x + w - 26, y + 34, 14.5, "#a8d8a8", "right");
  }

  // The fish, presented like a portrait, with a soft water disc behind it.
  const cx = x + w / 2;
  const cy = y + 126;
  const disc = ctx.createRadialGradient(cx, cy, 10, cx, cy, 190);
  disc.addColorStop(0, "rgba(126,178,164,0.5)");
  disc.addColorStop(1, "rgba(126,178,164,0)");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 205, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  const len = Math.min(360, 150 + fish.cm * 2.1);
  drawFish(ctx, species, cx, cy + Math.sin(t * 2.2) * 4, len, 1, t * 7,
    { gilded: fish.gilded, tilt: Math.sin(t * 2.2) * 0.05 });
  // Drips falling off it.
  ctx.fillStyle = "rgba(220,240,240,0.85)";
  for (let i = 0; i < 7; i++) {
    const dx = cx - len / 3 + i * (len / 9);
    const dy = cy + 34 + ((t * 130 + i * 37) % 44);
    ctx.beginPath();
    ctx.arc(dx, dy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.fillStyle = "#f7ecd2";
  ctx.font = "700 29px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(fish.name, cx, y + 220);
  ctx.restore();
  bodyText(ctx, `${fish.kg.toFixed(2)} kg · ${fish.cm} cm · ${rarityStars(fish.rarity)}${fish.specimen ? " · specimen!" : ""}`,
    cx, y + 248, 18, "#cfe3d2", "center");
  bodyText(ctx, `worth ${fish.value} coins at the dock · fight: ${grade.label}`,
    cx, y + 272, 15.5, "#f6cf6a", "center");
  button(ctx, buttons, "catch-keep", x + 30, y + h - 58, 200, 44,
    "Into the basket", { hoverId, primary: true, fontSize: 17 });
  button(ctx, buttons, "catch-shop", x + w - 230, y + h - 58, 200, 44,
    "Shop & log (B)", { hoverId, fontSize: 17 });
}

// Toasts: quest completions, weather turns, small celebrations.
export function drawToasts(ctx, toasts, t) {
  let y = 76;
  for (const toast of toasts) {
    const age = t - toast.born;
    if (age > 4.6) continue;
    const alpha = age < 0.3 ? age / 0.3 : age > 3.9 ? (4.6 - age) / 0.7 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.font = "700 17px Georgia, serif";
    const w = ctx.measureText(toast.text).width + 44;
    const x = 640 - w / 2;
    ctx.fillStyle = toast.kind === "quest" ? "rgba(58,84,44,0.94)" : "rgba(22,40,48,0.92)";
    roundRect(ctx, x, y, w, 42, 11);
    ctx.fill();
    ctx.strokeStyle = toast.kind === "quest" ? "rgba(190,230,160,0.8)" : "rgba(232,221,196,0.45)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, 42, 11);
    ctx.stroke();
    ctx.fillStyle = "#f7ecd2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(toast.text, 640, y + 22);
    ctx.restore();
    y += 52;
  }
}

export function drawTitle(ctx, state, buttons, hoverId, t) {
  // A soft vignette so the lake glows behind the words.
  const grad = ctx.createRadialGradient(640, 330, 120, 640, 360, 760);
  grad.addColorStop(0, "rgba(10,20,28,0.18)");
  grad.addColorStop(1, "rgba(10,20,28,0.66)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(10,20,28,0.45)";
  ctx.font = "700 76px Georgia, serif";
  ctx.fillText("The Long Cast", 643, 196);
  ctx.fillStyle = "#f7ecd2";
  ctx.fillText("The Long Cast", 640, 192);
  ctx.font = "italic 30px Georgia, serif";
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("at Wrenwater", 640, 240);
  ctx.font = "19px Georgia, serif";
  ctx.fillStyle = "rgba(242,232,206,0.95)";
  ctx.fillText("One lake, three spots, twelve fish, and a single long day to learn them.", 640, 286);
  ctx.fillText("Cast far, read the bobber, strike on the plunge — then hold, release, hold,", 640, 316);
  ctx.fillText("and bring it in without parting the line. Sell the day. Buy better gear. Cast again.", 640, 344);
  ctx.restore();

  // A perch leaping through the title space, because it can.
  const leapK = (t % 3.4) / 3.4;
  if (leapK < 0.42) {
    const k = leapK / 0.42;
    const fx = 420 + k * 440;
    const fy = 452 - Math.sin(k * Math.PI) * 120;
    const tilt = (k - 0.5) * 1.5;
    drawFish(ctx, { shape: "perch", body: "#e8a33d", belly: "#f6d98a", fin: "#c96a2e", stripe: "#8a4d1d", id: "sun-perch" },
      fx, fy, 128, 1, t * 13, { tilt });
  }

  button(ctx, buttons, "start-day", 490, 500, 300, 62,
    state.day > 1 || state.totalCaught > 0 ? `Fish day ${state.day}  ▶` : "Start fishing  ▶",
    { hoverId, primary: true, fontSize: 24 });
  bodyText(ctx, "Mouse aim · hold & release to cast · SPACE / click to strike and reel · 1/2/3 spots · B shop · J journal",
    640, 598, 16, "rgba(242,232,206,0.92)", "center");
  bodyText(ctx, "Progress (coins, gear, journal) is saved in your browser.",
    640, 626, 14, "rgba(210,224,214,0.8)", "center");
}

export function drawHelp(ctx, buttons, hoverId) {
  const x = 238;
  const y = 92;
  const w = 804;
  const h = 536;
  panel(ctx, x, y, w, h);
  heading(ctx, "How to fish Wrenwater", x + 32, y + 40, 29);
  const lines = [
    ["1 · Choose where", "Keys 1/2/3 or the tabs: Reed Shallows, Deep Channel, Old Pier."],
    ["", "Each spot, hour and weather has its own fish. The tabs count who is biting."],
    ["2 · Cast", "Move the mouse to aim, HOLD click (or SPACE) to charge, release to throw."],
    ["", "Near bank, open water and the far shelf hold different fish. Rods cast farther."],
    ["3 · Read the bite", "A shadow arrives, then nibbles. Their rhythm names the fish: slow sinker,"],
    ["", "quick dasher, tap-tap nibbler, or a snapper with no warning at all."],
    ["", "Strike (click / SPACE) only when the bobber plunges clean under. Early scares it."],
    ["4 · Fight it", "HOLD to reel, RELEASE when it turns tail-up and surges. Reeling into a"],
    ["", "run spikes tension; red means a parted line. Slack line shakes the hook free."],
    ["5 · Sell & upgrade", "B opens the shop: sell the basket, buy rod / line / lure / bait."],
    ["", "J is the journal and quest board. Three promises a day, paid in coins."],
    ["The day", "05:30 to 20:30. Dawn and dusk are the golden hours; mist hides rare things."],
    ["Keys", "P pause · M mute · H help · Esc closes panels."],
  ];
  let ly = y + 88;
  for (const [label, text] of lines) {
    if (label) heading(ctx, label, x + 32, ly, 17.5, "#ffe9a8");
    bodyText(ctx, text, x + 196, ly, 16, "rgba(240,234,214,0.95)");
    ly += 31;
  }
  button(ctx, buttons, "close-panel", x + w / 2 - 110, y + h - 66, 220, 48,
    "Back to it", { hoverId, primary: true, fontSize: 18 });
}

export function drawDayEnd(ctx, state, buttons, hoverId) {
  const x = 330;
  const y = 128;
  const w = 620;
  const h = 440;
  panel(ctx, x, y, w, h, { top: "rgba(40,48,72,0.97)", bottom: "rgba(24,34,54,0.98)" });
  heading(ctx, `Dusk on day ${state.day}`, x + w / 2 - 118, y + 46, 31, "#ffe9a8");
  bodyText(ctx, "The lanterns come on along the pier. Time to count the day.",
    x + w / 2, y + 84, 16.5, "rgba(230,234,220,0.92)", "center");

  const rows = [
    ["Fish landed", `${state.caughtToday}`],
    ["Sold at the dock", `${state.soldToday} coins`],
    ["Still in the basket", `${state.basket.length} fish · ${basketValue(state)} coins`],
    ["Day's worth", `${state.soldToday + basketValue(state)} coins`],
    ["Quests kept", `${state.quests.filter((q) => q.done).length} of ${state.quests.length}`],
    ["Purse", `${state.coins} coins`],
  ];
  let ry = y + 132;
  for (const [label, value] of rows) {
    bodyText(ctx, label, x + 70, ry, 18);
    bodyText(ctx, value, x + w - 70, ry, 18, "#ffe9a8", "right");
    ry += 40;
  }
  if (state.bestToday) {
    bodyText(ctx, `Best of the day: ${state.bestToday.name}, ${state.bestToday.kg.toFixed(2)} kg`,
      x + w / 2, ry + 8, 16.5, "#a8d8a8", "center");
  }
  button(ctx, buttons, "sell-all", x + 56, y + h - 74, 240, 52,
    state.basket.length ? `Sell basket · +${basketValue(state)}c` : "Basket sold",
    { hoverId, disabled: !state.basket.length, fontSize: 17 });
  button(ctx, buttons, "next-day", x + w - 296, y + h - 74, 240, 52,
    `Sleep → day ${state.day + 1}`, { hoverId, primary: true, fontSize: 18 });
}

export function drawPaused(ctx, buttons, hoverId) {
  ctx.fillStyle = "rgba(8,16,22,0.55)";
  ctx.fillRect(0, 0, 1280, 720);
  heading(ctx, "Paused", 640 - 62, 318, 44, "#f7ecd2");
  bodyText(ctx, "The lake waits. It is good at that.", 640, 362, 17, "rgba(230,234,220,0.92)", "center");
  button(ctx, buttons, "toggle-pause", 540, 396, 200, 52, "Resume (P)",
    { hoverId, primary: true, fontSize: 19 });
}
