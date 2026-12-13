// fish-species.js — the twelve fish of Wrenwater, and how each one is drawn.
//
// Every species carries everything the rest of the game needs to know about
// it: where and when it feeds, how it takes a bait (its temperament drives
// the bobber tells in cast-and-bite.js), how hard it fights (reel-fight.js),
// what it is worth at the dockside shop, and the colours and body plan the
// painter below uses so a pike never looks like a perch.

export const TEMPERAMENTS = {
  nibbler: {
    label: "Nibbler",
    tell: "taps the bobber three or four times, then takes it under",
    nibbles: [3, 5],
    strikeWindow: 0.85,
  },
  snapper: {
    label: "Snapper",
    tell: "one hard plunge with no warning — strike fast",
    nibbles: [0, 1],
    strikeWindow: 0.55,
  },
  sulker: {
    label: "Sulker",
    tell: "sinks the bobber slow and steady, like it is thinking it over",
    nibbles: [1, 2],
    strikeWindow: 1.25,
  },
  dasher: {
    label: "Dasher",
    tell: "two quick dips, a pause, then it bolts with the bait",
    nibbles: [2, 3],
    strikeWindow: 0.7,
  },
};

// shape: which body plan drawFish uses.
// spots / phases / weathers: where this fish is willing to feed.
// depth: 0 = near the surface, 1 = down in the dark.
// strength: how hard it pulls; stamina: how long it can keep doing it.
export const SPECIES = [
  {
    id: "sun-perch", name: "Sun Perch", shape: "perch",
    body: "#e8a33d", belly: "#f6d98a", fin: "#c96a2e", stripe: "#8a4d1d",
    spots: ["shallows", "pier"], phases: ["dawn", "morning", "afternoon"],
    weathers: ["clear", "breeze", "overcast"], depth: 0.3,
    temperament: "nibbler", strength: 0.55, stamina: 0.5,
    cm: [14, 26], kgPerCm: 0.012, coinsPerKg: 26, rarity: 1, weight: 30,
    note: "Striped like a sunrise and twice as cheerful about it.",
  },
  {
    id: "reed-dace", name: "Reed Dace", shape: "slender",
    body: "#b9c8c2", belly: "#eef3ec", fin: "#7d968c", stripe: "#5d7a6e",
    spots: ["shallows"], phases: ["dawn", "morning", "midday", "afternoon"],
    weathers: ["clear", "breeze", "overcast", "rain"], depth: 0.22,
    temperament: "dasher", strength: 0.4, stamina: 0.4,
    cm: [11, 20], kgPerCm: 0.007, coinsPerKg: 30, rarity: 1, weight: 30,
    note: "A silver flicker between the reed stems.",
  },
  {
    id: "copper-carp", name: "Copper Carp", shape: "carp",
    body: "#b46a32", belly: "#e0aa6a", fin: "#8a4a20", stripe: "#7c3f18",
    spots: ["shallows", "channel"], phases: ["morning", "midday", "afternoon", "dusk"],
    weathers: ["clear", "overcast", "rain"], depth: 0.72,
    temperament: "sulker", strength: 1.15, stamina: 1.25,
    cm: [34, 62], kgPerCm: 0.045, coinsPerKg: 22, rarity: 2, weight: 20,
    note: "Old, broad and in no hurry whatsoever. Neither should you be.",
  },
  {
    id: "velvet-tench", name: "Velvet Tench", shape: "carp",
    body: "#4d6b3a", belly: "#93a86a", fin: "#33491f", stripe: "#2c4018",
    spots: ["shallows", "pier"], phases: ["dawn", "dusk"],
    weathers: ["mist", "overcast", "rain"], depth: 0.8,
    temperament: "sulker", strength: 0.95, stamina: 1.1,
    cm: [28, 48], kgPerCm: 0.04, coinsPerKg: 34, rarity: 2, weight: 15,
    note: "Green as pond shadow, with eyes like dull rubies.",
  },
  {
    id: "silver-bream", name: "Silver Bream", shape: "deep",
    body: "#aebfc6", belly: "#e6eef0", fin: "#748b94", stripe: "#5f7882",
    spots: ["channel", "pier"], phases: ["morning", "midday", "afternoon"],
    weathers: ["breeze", "overcast"], depth: 0.55,
    temperament: "nibbler", strength: 0.7, stamina: 0.75,
    cm: [24, 42], kgPerCm: 0.03, coinsPerKg: 28, rarity: 2, weight: 20,
    note: "Flat as a dinner plate and nearly as reflective.",
  },
  {
    id: "ember-char", name: "Ember Char", shape: "trout",
    body: "#5d6e63", belly: "#e8875a", fin: "#c75a34", stripe: "#f2d5a0",
    spots: ["channel"], phases: ["dawn", "morning", "dusk"],
    weathers: ["clear", "breeze", "mist"], depth: 0.45,
    temperament: "dasher", strength: 0.95, stamina: 0.85,
    cm: [26, 46], kgPerCm: 0.028, coinsPerKg: 52, rarity: 3, weight: 13,
    note: "Cold-water fish with a coal-fire belly. Runs in bright bursts.",
  },
  {
    id: "glass-pike", name: "Glass Pike", shape: "pike",
    body: "#6f8f5a", belly: "#d9e4bd", fin: "#49663a", stripe: "#e8efc8",
    spots: ["shallows", "channel"], phases: ["morning", "afternoon", "dusk"],
    weathers: ["clear", "breeze", "overcast"], depth: 0.4,
    temperament: "snapper", strength: 1.3, stamina: 0.95,
    cm: [45, 85], kgPerCm: 0.03, coinsPerKg: 46, rarity: 3, weight: 12,
    note: "All jaw and patience. The strike is the whole conversation.",
  },
  {
    id: "bramble-catfish", name: "Bramble Catfish", shape: "catfish",
    body: "#5a5148", belly: "#a99c88", fin: "#3e372f", stripe: "#2f2a24",
    spots: ["pier", "channel"], phases: ["afternoon", "dusk"],
    weathers: ["overcast", "rain", "mist"], depth: 0.88,
    temperament: "sulker", strength: 1.5, stamina: 1.5,
    cm: [48, 92], kgPerCm: 0.055, coinsPerKg: 40, rarity: 3, weight: 11,
    note: "Whiskers first, opinions later. Lives under the old pier.",
  },
  {
    id: "lantern-eel", name: "Lantern Eel", shape: "eel",
    body: "#3d5a66", belly: "#9fc4bd", fin: "#2a4048", stripe: "#ffd98a",
    spots: ["pier"], phases: ["dusk"],
    weathers: ["mist", "rain", "overcast", "clear"], depth: 0.65,
    temperament: "dasher", strength: 1.05, stamina: 1.2,
    cm: [55, 105], kgPerCm: 0.016, coinsPerKg: 64, rarity: 4, weight: 7,
    note: "A row of pale lamps along its flank, lit only at dusk.",
  },
  {
    id: "aurora-koi", name: "Aurora Koi", shape: "koi",
    body: "#f0e6d2", belly: "#fffaf0", fin: "#e08a4c", stripe: "#c94f38",
    spots: ["shallows", "pier"], phases: ["dawn", "dusk"],
    weathers: ["clear", "mist"], depth: 0.35,
    temperament: "nibbler", strength: 0.85, stamina: 0.9,
    cm: [36, 64], kgPerCm: 0.038, coinsPerKg: 110, rarity: 4, weight: 5,
    note: "Somebody's escaped garden jewel, still dressed for the garden.",
  },
  {
    id: "mossback-sturgeon", name: "Mossback Sturgeon", shape: "sturgeon",
    body: "#66705f", belly: "#c9cdb4", fin: "#454f3e", stripe: "#39422f",
    spots: ["channel"], phases: ["midday", "afternoon", "dusk"],
    weathers: ["overcast", "rain", "breeze"], depth: 0.95,
    temperament: "sulker", strength: 1.9, stamina: 2.1,
    cm: [90, 160], kgPerCm: 0.09, coinsPerKg: 58, rarity: 5, weight: 4,
    note: "Armoured, ancient, and older than the pier, the village, possibly the lake.",
  },
  {
    id: "wrenwater-king", name: "The Wrenwater King", shape: "koi",
    body: "#d9a441", belly: "#f7e2a8", fin: "#a86f1e", stripe: "#8a5410",
    spots: ["channel", "pier"], phases: ["dawn", "dusk"],
    weathers: ["mist"], depth: 0.6,
    temperament: "snapper", strength: 1.7, stamina: 1.8,
    cm: [70, 110], kgPerCm: 0.05, coinsPerKg: 220, rarity: 5, weight: 2,
    note: "One fish, gold as a struck bell. The lake keeps him for misty edges of the day.",
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Roll one concrete fish: a length, a weight that follows from it, a value
// the shop will pay, and — rarely — a gilded variant worth eight times more.
export function rollFish(species, rng) {
  const t = Math.pow(rng(), 1.35); // big ones are rarer than small ones
  const cm = species.cm[0] + (species.cm[1] - species.cm[0]) * t;
  const kg = Math.max(0.05, cm * species.kgPerCm * (0.82 + rng() * 0.4));
  const gilded = rng() < 0.02;
  const sizeBonus = 0.7 + t * 0.9; // a specimen earns more per kilo
  const value = Math.max(
    2,
    Math.round(kg * species.coinsPerKg * sizeBonus * (gilded ? 8 : 1)),
  );
  return {
    speciesId: species.id,
    name: (gilded ? "Gilded " : "") + species.name,
    cm: Math.round(cm),
    kg: Math.round(kg * 100) / 100,
    value,
    gilded,
    rarity: Math.min(5, species.rarity + (gilded ? 1 : 0)),
    specimen: t > 0.86,
  };
}

export function rarityStars(rarity) {
  return "★".repeat(rarity) + "☆".repeat(Math.max(0, 5 - rarity));
}

// ---------------------------------------------------------------------------
// Drawing. One painter, twelve body plans. `len` is nose-to-tail in pixels,
// `dir` is +1 facing right / -1 facing left, `wag` is a phase in radians.
// ---------------------------------------------------------------------------

function bodyPath(ctx, shape, len, h) {
  const x = len / 2;
  ctx.beginPath();
  if (shape === "pike") {
    // Long torpedo, duck-bill snout, fins pushed to the back.
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x * 0.55, -h * 0.42, -x * 0.55, -h * 0.34);
    ctx.quadraticCurveTo(-x * 0.92, -h * 0.2, -x, 0);
    ctx.quadraticCurveTo(-x * 0.92, h * 0.2, -x * 0.55, h * 0.34);
    ctx.quadraticCurveTo(x * 0.55, h * 0.42, x, 0);
  } else if (shape === "eel") {
    ctx.moveTo(x, -h * 0.1);
    ctx.quadraticCurveTo(x * 0.4, -h * 0.5, -x * 0.7, -h * 0.34);
    ctx.quadraticCurveTo(-x * 1.02, -h * 0.1, -x, h * 0.16);
    ctx.quadraticCurveTo(-x * 0.6, h * 0.42, x * 0.4, h * 0.4);
    ctx.quadraticCurveTo(x * 0.9, h * 0.34, x, -h * 0.1);
  } else if (shape === "deep" || shape === "perch") {
    // Tall, laterally-flat disc of a fish.
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x * 0.5, -h * 0.85, -x * 0.45, -h * 0.72);
    ctx.quadraticCurveTo(-x * 0.95, -h * 0.4, -x, 0);
    ctx.quadraticCurveTo(-x * 0.95, h * 0.45, -x * 0.4, h * 0.78);
    ctx.quadraticCurveTo(x * 0.45, h * 0.8, x, 0);
  } else if (shape === "catfish" || shape === "sturgeon") {
    // Broad flat head tapering to a narrow tail stock.
    ctx.moveTo(x, -h * 0.08);
    ctx.quadraticCurveTo(x * 0.72, -h * 0.62, x * 0.1, -h * 0.55);
    ctx.quadraticCurveTo(-x * 0.6, -h * 0.4, -x, -h * 0.12);
    ctx.lineTo(-x, h * 0.12);
    ctx.quadraticCurveTo(-x * 0.6, h * 0.42, x * 0.1, h * 0.55);
    ctx.quadraticCurveTo(x * 0.72, h * 0.6, x, -h * 0.08);
  } else {
    // carp / trout / koi / slender: the classic fusiform curve.
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x * 0.45, -h * 0.72, -x * 0.5, -h * 0.55);
    ctx.quadraticCurveTo(-x * 0.95, -h * 0.3, -x, 0);
    ctx.quadraticCurveTo(-x * 0.95, h * 0.3, -x * 0.5, h * 0.55);
    ctx.quadraticCurveTo(x * 0.45, h * 0.72, x, 0);
  }
  ctx.closePath();
}

function tailFin(ctx, shape, len, h, wag) {
  const x = -len / 2;
  const sway = Math.sin(wag) * h * 0.35;
  const spread = shape === "eel" ? h * 0.55 : h * 0.95;
  const reach = shape === "pike" || shape === "sturgeon" ? len * 0.2 : len * 0.17;
  ctx.beginPath();
  ctx.moveTo(x + 2, 0);
  ctx.quadraticCurveTo(x - reach * 0.7, -spread + sway, x - reach, -spread * 1.05 + sway);
  ctx.quadraticCurveTo(x - reach * 0.55, sway * 0.6, x - reach, spread * 1.05 + sway);
  ctx.quadraticCurveTo(x - reach * 0.7, spread + sway, x + 2, 0);
  ctx.closePath();
  ctx.fill();
  if (shape === "sturgeon") {
    // The shark-like upper lobe.
    ctx.beginPath();
    ctx.moveTo(x, -h * 0.1);
    ctx.quadraticCurveTo(x - reach * 1.25, -spread * 1.5 + sway, x - reach * 1.45, -spread * 1.15 + sway);
    ctx.quadraticCurveTo(x - reach * 0.5, -h * 0.25, x, h * 0.05);
    ctx.closePath();
    ctx.fill();
  }
}

function dorsalFin(ctx, shape, len, h, finColor) {
  ctx.fillStyle = finColor;
  ctx.beginPath();
  if (shape === "perch") {
    // Spiny sail, notched.
    const baseY = -h * 0.62;
    ctx.moveTo(len * 0.22, baseY);
    for (let i = 0; i < 6; i++) {
      const px = len * 0.22 - i * len * 0.085;
      ctx.lineTo(px - len * 0.04, baseY - h * (0.55 - i * 0.05));
      ctx.lineTo(px - len * 0.085, baseY - h * 0.12);
    }
    ctx.lineTo(-len * 0.32, baseY + h * 0.08);
  } else if (shape === "pike" || shape === "catfish") {
    ctx.moveTo(-len * 0.18, -h * 0.42);
    ctx.quadraticCurveTo(-len * 0.34, -h * 0.95, -len * 0.46, -h * 0.4);
    ctx.lineTo(-len * 0.18, -h * 0.42);
  } else if (shape === "eel") {
    ctx.moveTo(len * 0.3, -h * 0.34);
    ctx.quadraticCurveTo(-len * 0.2, -h * 0.72, -len * 0.48, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.44, len * 0.3, -h * 0.34);
  } else {
    ctx.moveTo(len * 0.16, -h * 0.58);
    ctx.quadraticCurveTo(-len * 0.05, -h * 1.02, -len * 0.3, -h * 0.52);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.66, len * 0.16, -h * 0.58);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawFish(ctx, species, x, y, len, dir, wag, opts = {}) {
  const gilded = !!opts.gilded;
  const silhouette = !!opts.silhouette;
  const body = gilded ? "#e9b94a" : species.body;
  const belly = gilded ? "#fbeec0" : species.belly;
  const fin = gilded ? "#b57f1e" : species.fin;
  const stripe = gilded ? "#fff3cf" : species.stripe;
  const h =
    species.shape === "deep" || species.shape === "perch"
      ? len * 0.34
      : species.shape === "eel"
        ? len * 0.13
        : species.shape === "pike"
          ? len * 0.17
          : len * 0.26;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;

  // Tail first so the body overlaps its root.
  ctx.fillStyle = silhouette ? body : fin;
  tailFin(ctx, species.shape, len, h, wag);

  // Body with a belly gradient.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, species.shape, len, h);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(20,30,34,0.35)";
  ctx.lineWidth = Math.max(1, len * 0.008);
  ctx.stroke();

  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, species.shape, len, h);
    ctx.clip();
    paintMarkings(ctx, species, len, h, stripe, fin);
    // Wet sheen along the flank.
    const sheen = ctx.createLinearGradient(0, -h, 0, h * 0.2);
    sheen.addColorStop(0, "rgba(255,255,255,0.34)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(-len / 2, -h, len, h * 1.2);
    ctx.restore();
  }

  dorsalFin(ctx, species.shape, len, h, silhouette ? body : fin);

  // Pectoral fin, paddling with the wag.
  ctx.save();
  ctx.translate(len * 0.18, h * 0.34);
  ctx.rotate(0.7 + Math.sin(wag * 1.4) * 0.35);
  ctx.fillStyle = silhouette ? body : fin;
  ctx.beginPath();
  ctx.ellipse(0, h * 0.22, len * 0.045, h * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (species.shape === "catfish" && !silhouette) {
    // Barbels: two long whiskers sweeping back from the mouth.
    ctx.strokeStyle = stripe;
    ctx.lineWidth = Math.max(1.4, len * 0.012);
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.12 * s);
      ctx.quadraticCurveTo(
        len * 0.62, h * 0.5 * s + Math.sin(wag) * 3,
        len * 0.3, h * 0.95 * s + Math.sin(wag + 1) * 4,
      );
      ctx.stroke();
    }
  }

  if (!silhouette) {
    // Gill curve and eye.
    ctx.strokeStyle = "rgba(20,30,34,0.4)";
    ctx.lineWidth = Math.max(1, len * 0.01);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.52, -1.1, 1.1);
    ctx.stroke();
    const eyeX = len * 0.38;
    const eyeY = -h * 0.18;
    const eyeR = Math.max(2, len * 0.028);
    ctx.fillStyle = "#f4ecd8";
    ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = species.id === "velvet-tench" ? "#a63a2e" : "#16202a";
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.45, eyeY - eyeR * 0.3, eyeR * 0.22, 0, Math.PI * 2); ctx.fill();
    // Mouth line.
    ctx.strokeStyle = "rgba(20,30,34,0.55)";
    ctx.lineWidth = Math.max(1, len * 0.009);
    ctx.beginPath();
    ctx.moveTo(len * 0.5, h * 0.05);
    ctx.quadraticCurveTo(len * 0.44, h * 0.16, len * 0.38, h * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

function paintMarkings(ctx, species, len, h, stripe, fin) {
  ctx.fillStyle = stripe;
  ctx.strokeStyle = stripe;
  switch (species.shape) {
    case "perch": {
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 5; i++) {
        const bx = len * 0.28 - i * len * 0.15;
        ctx.beginPath();
        ctx.moveTo(bx, -h * 0.85);
        ctx.lineTo(bx - len * 0.055, h * 0.8);
        ctx.lineTo(bx - len * 0.115, h * 0.8);
        ctx.lineTo(bx - len * 0.06, -h * 0.85);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "pike": {
      ctx.globalAlpha = 0.8;
      for (let i = 0; i < 16; i++) {
        const px = len * 0.36 - (i % 8) * len * 0.1;
        const py = (i < 8 ? -1 : 1) * h * (0.18 + (i % 3) * 0.14);
        ctx.beginPath();
        ctx.ellipse(px, py, len * 0.028, h * 0.13, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "trout": {
      for (let i = 0; i < 22; i++) {
        const px = len * 0.4 - ((i * 37) % 80) / 100 * len;
        const py = Math.sin(i * 2.7) * h * 0.45;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.6, len * 0.016), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "koi": {
      // Irregular pigment patches, placed by a fixed pattern per species.
      const patches = species.id === "wrenwater-king"
        ? [[0.3, -0.2, 0.16], [0.02, 0.15, 0.2], [-0.3, -0.1, 0.14]]
        : [[0.34, -0.25, 0.15], [0.08, 0.2, 0.19], [-0.18, -0.28, 0.13], [-0.38, 0.12, 0.1]];
      ctx.globalAlpha = 0.9;
      for (const [fx, fy, fr] of patches) {
        ctx.beginPath();
        ctx.ellipse(len * fx, h * fy, len * fr, h * fr * 2.4, fx * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "eel": {
      // The lantern row.
      for (let i = 0; i < 9; i++) {
        const px = len * 0.36 - i * len * 0.09;
        const glow = ctx.createRadialGradient(px, h * 0.1, 0, px, h * 0.1, len * 0.045);
        glow.addColorStop(0, "rgba(255,222,150,0.95)");
        glow.addColorStop(1, "rgba(255,222,150,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, h * 0.1, len * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "sturgeon": {
      // Rows of bony scutes along back and flank.
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 9; i++) {
        const px = len * 0.34 - i * len * 0.09;
        for (const fy of [-0.42, 0.02]) {
          ctx.beginPath();
          ctx.moveTo(px, h * fy - h * 0.16);
          ctx.lineTo(px + len * 0.035, h * fy);
          ctx.lineTo(px, h * fy + h * 0.16);
          ctx.lineTo(px - len * 0.035, h * fy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case "carp": {
      // Scale arcs.
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(1, len * 0.008);
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 9; i++) {
          const px = len * 0.34 - i * len * 0.09 + (row % 2) * len * 0.045;
          const py = -h * 0.45 + row * h * 0.3;
          ctx.beginPath();
          ctx.arc(px, py, len * 0.045, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    default: {
      // A lateral line for the rest.
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1.2, len * 0.012);
      ctx.beginPath();
      ctx.moveTo(len * 0.42, 0);
      ctx.quadraticCurveTo(0, h * 0.1, -len * 0.46, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  void fin;
}
