// log-and-shop.js — the basket, the day's log, and the dockside shop.
//
// Fish you land go in the basket, unsold, until you walk them to the shop
// (B, or the Shop button). Selling turns the day's luck into coins; coins
// turn into gear; gear visibly changes the cast, the fight and which fish
// will look at you. This module owns the gear catalogue and draws the
// shop / log / journal panels. Buttons are registered into a list main.js
// hit-tests, so panels stay pure drawing code.

import { SPECIES, drawFish, rarityStars, speciesById } from "./fish-species.js";
import { questProgressLabel } from "./spots-and-weather.js";

export const GEAR = [
  {
    id: "rod",
    name: "Rod",
    icon: "🎣",
    levels: [
      { name: "Hazel switch", cost: 0, effect: "Casts to 17 m" },
      { name: "Split-cane rod", cost: 90, effect: "Casts to 21 m, reels faster" },
      { name: "Carbon wand", cost: 220, effect: "Casts to 26 m, reels faster still" },
      { name: "Tournament blank", cost: 480, effect: "Casts to 32 m — the far shelf is yours" },
    ],
  },
  {
    id: "line",
    name: "Line",
    icon: "🧵",
    levels: [
      { name: "Twine, honestly", cost: 0, effect: "Parts at 100 tension" },
      { name: "Braided silk", cost: 70, effect: "Holds to 118 tension" },
      { name: "Fluorocarbon", cost: 180, effect: "Holds to 138 tension" },
      { name: "River-keeper's braid", cost: 400, effect: "Holds to 162 tension" },
    ],
  },
  {
    id: "lure",
    name: "Lure",
    icon: "✨",
    levels: [
      { name: "Bare hook & worm", cost: 0, effect: "Honest, unremarkable" },
      { name: "Painted minnow", cost: 80, effect: "Predators strike sooner" },
      { name: "Silver spoon", cost: 200, effect: "Rare fish take notice" },
      { name: "Gilt spinner", cost: 440, effect: "The ★★★★ fish come looking" },
    ],
  },
  {
    id: "bait",
    name: "Bait",
    icon: "🪱",
    levels: [
      { name: "Garden worms", cost: 0, effect: "Free, and the fish know it" },
      { name: "Sweetcorn & crumb", cost: 60, effect: "Bottom fish feed sooner" },
      { name: "Cheese paste", cost: 160, effect: "Longer strike window" },
      { name: "The keeper's recipe", cost: 360, effect: "Rare mouths open for this" },
    ],
  },
];

export function gearLevel(state, id) {
  return state.gear[id] || 0;
}

export function nextUpgrade(state, track) {
  const level = gearLevel(state, track.id);
  if (level >= track.levels.length - 1) return null;
  return { level: level + 1, ...track.levels[level + 1] };
}

export function basketValue(state) {
  return state.basket.reduce((sum, f) => sum + f.value, 0);
}

export function dayValue(state) {
  return basketValue(state) + state.soldToday;
}

// ---------------------------------------------------------------------------
// Panel drawing helpers (shared with hud-and-panels.js via export).
// ---------------------------------------------------------------------------

export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  ctx.shadowColor = "rgba(6,14,18,0.55)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, opts.top || "rgba(34,52,58,0.96)");
  grad.addColorStop(1, opts.bottom || "rgba(22,38,44,0.97)");
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = "rgba(232,221,196,0.4)";
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.strokeStyle = "rgba(232,221,196,0.14)";
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 12);
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function button(ctx, buttons, id, x, y, w, h, label, opts = {}) {
  const hover = opts.hoverId === id;
  const disabled = !!opts.disabled;
  ctx.save();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (disabled) {
    grad.addColorStop(0, "rgba(90,102,104,0.55)");
    grad.addColorStop(1, "rgba(64,76,78,0.55)");
  } else if (opts.primary) {
    grad.addColorStop(0, hover ? "#e8b856" : "#d9a441");
    grad.addColorStop(1, hover ? "#c99334" : "#b57f2a");
  } else {
    grad.addColorStop(0, hover ? "rgba(84,112,116,0.95)" : "rgba(58,84,90,0.95)");
    grad.addColorStop(1, hover ? "rgba(62,90,96,0.95)" : "rgba(42,66,72,0.95)");
  }
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = disabled ? "rgba(200,205,200,0.25)" : "rgba(245,234,205,0.55)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = disabled ? "rgba(220,224,218,0.55)" : opts.primary ? "#2c2010" : "#f2e8ce";
  ctx.font = `700 ${opts.fontSize || 17}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (!disabled) buttons.push({ id, x, y, w, h });
}

export function heading(ctx, text, x, y, size = 26, color = "#f2e3ba") {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function bodyText(ctx, text, x, y, size = 16, color = "rgba(238,230,208,0.92)", align = "left") {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The shop: left column is the day's log (what the day was worth), right
// column is gear. This is the screenshot that proves the loop closes.
// ---------------------------------------------------------------------------

export function drawShop(ctx, state, buttons, hoverId, t) {
  const x = 118;
  const y = 86;
  const w = W_PANEL;
  const h = 548;
  panel(ctx, x, y, w, h);
  heading(ctx, "Dockside Shop & Day Log", x + 30, y + 38, 30);
  bodyText(ctx, `Day ${state.day} · purse ${state.coins} coins · basket worth ${basketValue(state)} coins`,
    x + w - 30, y + 38, 17, "#f6cf6a", "right");
  divider(ctx, x + 30, y + 64, w - 60);

  // --- left: the log ------------------------------------------------------
  const lx = x + 30;
  heading(ctx, `Today's catch — ${state.caughtToday} landed`, lx, y + 92, 20, "#cfe3d2");
  const log = [...state.logToday].slice(-9).reverse();
  let ly = y + 122;
  if (!log.length) {
    bodyText(ctx, "Nothing yet. The lake is keeping its secrets.", lx, ly, 16, "rgba(238,230,208,0.7)");
    ly += 30;
  }
  for (const entry of log) {
    const species = speciesById(entry.speciesId);
    drawFish(ctx, species, lx + 34, ly, 58, 1, t * 5 + ly, { gilded: entry.gilded });
    bodyText(ctx, `${entry.name}`, lx + 76, ly - 8, 16.5, "#f2e8ce");
    bodyText(
      ctx,
      `${entry.kg.toFixed(2)} kg · ${entry.cm} cm · ${rarityStars(entry.rarity)}${entry.sold ? " · sold" : ""}`,
      lx + 76, ly + 11, 13.5, "rgba(210,224,214,0.78)",
    );
    bodyText(ctx, `${entry.value}c`, lx + 392, ly, 17, "#f6cf6a", "right");
    ly += 42;
  }
  divider(ctx, lx, y + h - 118, 400);
  bodyText(ctx, "Sold today", lx, y + h - 94, 16);
  bodyText(ctx, `${state.soldToday}c`, lx + 392, y + h - 94, 16, "#f6cf6a", "right");
  bodyText(ctx, "In the basket", lx, y + h - 70, 16);
  bodyText(ctx, `${basketValue(state)}c`, lx + 392, y + h - 70, 16, "#f6cf6a", "right");
  heading(ctx, `Day's worth: ${dayValue(state)} coins`, lx, y + h - 38, 21, "#ffe9a8");

  // --- right: gear ---------------------------------------------------------
  const gx = x + 478;
  heading(ctx, "Gear — it changes the fishing", gx, y + 92, 20, "#cfe3d2");
  let gy = y + 116;
  for (const track of GEAR) {
    const level = gearLevel(state, track.id);
    const current = track.levels[level];
    const next = nextUpgrade(state, track);
    bodyText(ctx, `${track.icon} ${track.name}: ${current.name}`, gx, gy + 10, 17.5, "#f2e8ce");
    // Level pips.
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i <= level ? "#e8b856" : "rgba(220,224,214,0.28)";
      ctx.beginPath();
      ctx.arc(gx + 368 + i * 24, gy + 10, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    bodyText(ctx, current.effect, gx, gy + 34, 14, "rgba(210,224,214,0.8)");
    if (next) {
      const afford = state.coins >= next.cost;
      button(ctx, buttons, `buy-${track.id}`, gx + 300, gy + 22, 196, 38,
        `▲ ${next.name} · ${next.cost}c`,
        { hoverId, disabled: !afford, fontSize: 14.5 });
      bodyText(ctx, next.effect, gx, gy + 56, 13, "rgba(246,207,106,0.85)");
    } else {
      bodyText(ctx, "Best the dock sells. Nothing left to buy here.", gx, gy + 52, 13.5, "rgba(246,207,106,0.85)");
    }
    gy += 84;
  }

  // --- footer actions ------------------------------------------------------
  button(ctx, buttons, "sell-all", gx, y + h - 66, 238, 48,
    state.basket.length ? `Sell basket · +${basketValue(state)}c` : "Basket is empty",
    { hoverId, primary: true, disabled: !state.basket.length, fontSize: 18 });
  button(ctx, buttons, "close-panel", gx + 258, y + h - 66, 238, 48,
    "Back to the water (B)", { hoverId, fontSize: 17 });
}

const W_PANEL = 1044;

function divider(ctx, x, y, w) {
  ctx.save();
  ctx.strokeStyle = "rgba(232,221,196,0.28)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The journal: species checklist, personal bests, and the quest board.
// ---------------------------------------------------------------------------

export function drawJournal(ctx, state, buttons, hoverId, t) {
  const x = 148;
  const y = 82;
  const w = 984;
  const h = 556;
  panel(ctx, x, y, w, h);
  heading(ctx, "Angler's Journal", x + 30, y + 38, 30);
  const found = SPECIES.filter((s) => state.discovered[s.id]).length;
  bodyText(ctx, `${found} of ${SPECIES.length} species met · ${state.totalCaught} fish landed all-time`,
    x + w - 30, y + 38, 16.5, "#cfe3d2", "right");
  divider(ctx, x + 30, y + 64, w - 60);

  // Species grid, two columns of six.
  const colW = 452;
  SPECIES.forEach((species, i) => {
    const col = Math.floor(i / 6);
    const row = i % 6;
    const cx = x + 30 + col * (colW + 20);
    const cy = y + 104 + row * 62;
    const seen = state.discovered[species.id];
    if (seen) {
      drawFish(ctx, species, cx + 44, cy, 78, 1, t * 4 + i * 2);
      bodyText(ctx, species.name, cx + 100, cy - 11, 17, "#f2e8ce");
      const best = state.best[species.id];
      bodyText(ctx, best ? `best ${best.kg.toFixed(2)} kg · ${best.cm} cm` : "",
        cx + 100, cy + 11, 13.5, "rgba(210,224,214,0.8)");
      bodyText(ctx, rarityStars(species.rarity), cx + colW - 6, cy - 11, 15, "#f6cf6a", "right");
      bodyText(ctx, `×${state.counts[species.id] || 0}`, cx + colW - 6, cy + 11, 14, "rgba(210,224,214,0.85)", "right");
    } else {
      drawFish(ctx, species, cx + 44, cy, 78, 1, t * 4 + i * 2, { silhouette: true, alpha: 0.4 });
      bodyText(ctx, "— not yet met —", cx + 100, cy - 11, 16, "rgba(220,226,216,0.55)");
      bodyText(ctx, hintFor(species), cx + 100, cy + 11, 13, "rgba(200,214,204,0.55)");
      bodyText(ctx, rarityStars(species.rarity), cx + colW - 6, cy - 11, 15, "rgba(246,207,106,0.5)", "right");
    }
  });

  // Quest board along the bottom.
  const qy = y + h - 92;
  divider(ctx, x + 30, qy - 18, w - 60);
  heading(ctx, "Today's promises", x + 30, qy + 6, 19, "#cfe3d2");
  state.quests.forEach((q, i) => {
    const qx = x + 30 + i * 318;
    bodyText(ctx, `${q.done ? "✓" : "•"} ${q.text}`, qx, qy + 34, 15,
      q.done ? "#a8d8a8" : "#f2e8ce");
    bodyText(ctx, `${questProgressLabel(q)} · reward ${q.reward}c`, qx + 14, qy + 56, 13.5,
      "rgba(210,224,214,0.8)");
  });
  button(ctx, buttons, "close-panel", x + w - 238, y + 78, 208, 42,
    "Close (J)", { hoverId, fontSize: 16 });
}

function hintFor(species) {
  const spotName = { shallows: "Reed Shallows", channel: "Deep Channel", pier: "Old Pier" };
  const phaseName = { dawn: "dawn", morning: "morning", midday: "midday", afternoon: "afternoon", dusk: "dusk" };
  const weatherName = { clear: "clear skies", breeze: "a breeze", overcast: "overcast", rain: "light rain", mist: "mist" };
  return `${spotName[species.spots[0]]} · ${species.phases.map((p) => phaseName[p]).join("/")} · ${species.weathers.map((w) => weatherName[w]).slice(0, 2).join(" or ")}`;
}
