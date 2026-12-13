// water-and-sky.js — painting Wrenwater itself.
//
// A side-on cross-section: sky and hills above the waterline, the lake's
// green-gold depths below it, so the player can always see the fish on the
// end of the line. The palette is keyframed across the day — apricot dawn,
// honest blue noon, violet dusk — and the weather lays mist, rain rings or
// a breeze-ripple over the top. Everything is drawn with paths and
// gradients; there are no image assets in this game at all.

import { dayFraction } from "./spots-and-weather.js";
import { drawFish, speciesById } from "./fish-species.js";

export const W = 1280;
export const H = 720;

// Palette keyframes at day fractions 0 (05:30) .. 1 (20:30).
const SKY_KEYS = [
  { at: 0.0, top: "#5d7fa8", mid: "#e8a56b", low: "#f7cf8e", sun: "#ffd9a0", hillFar: "#6d8296", hillNear: "#49634f", waterTop: "#7fae9d", waterDeep: "#1e4d4a", glow: 0.95 },
  { at: 0.16, top: "#6fa3c8", mid: "#bcd3dd", low: "#f2ddae", sun: "#fff0c4", hillFar: "#7d97a4", hillNear: "#4d7050", waterTop: "#6fae9f", waterDeep: "#1d524e", glow: 0.7 },
  { at: 0.42, top: "#4f93c9", mid: "#9cc8e2", low: "#dceccf", sun: "#fff7d6", hillFar: "#84a3ad", hillNear: "#527a52", waterTop: "#5ea893", waterDeep: "#174f4c", glow: 0.55 },
  { at: 0.68, top: "#5d8fc0", mid: "#b7c9cf", low: "#f0d9a4", sun: "#ffe9b0", hillFar: "#7c8f9c", hillNear: "#4a684c", waterTop: "#639c8d", waterDeep: "#1a4c4c", glow: 0.7 },
  { at: 0.88, top: "#4a5a94", mid: "#c97a63", low: "#f6b06a", sun: "#ffb066", hillFar: "#5d6484", hillNear: "#38483e", waterTop: "#5d8b86", waterDeep: "#163f47", glow: 1.0 },
  { at: 1.0, top: "#2e3a63", mid: "#7a5570", low: "#d98a5e", sun: "#ff9a55", hillFar: "#454d6e", hillNear: "#2c3a34", waterTop: "#496f74", waterDeep: "#122f3d", glow: 0.9 },
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function paletteAt(minutes) {
  const f = dayFraction(minutes);
  let lo = SKY_KEYS[0];
  let hi = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (f >= SKY_KEYS[i].at && f <= SKY_KEYS[i + 1].at) {
      lo = SKY_KEYS[i];
      hi = SKY_KEYS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, hi.at - lo.at);
  const t = Math.min(1, Math.max(0, (f - lo.at) / span));
  const out = { glow: lo.glow + (hi.glow - lo.glow) * t };
  for (const k of ["top", "mid", "low", "sun", "hillFar", "hillNear", "waterTop", "waterDeep"]) {
    out[k] = mix(lo[k], hi[k], t);
  }
  return out;
}

// Deterministic pseudo-random from an integer seed, for scenery that must
// not shimmer between frames (trees, reeds, rocks, sparkles).
export function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawScene(ctx, view) {
  const { spot, minutes, weatherId, t, ripples, ambient } = view;
  const pal = paletteAt(minutes);
  const wl = spot.waterline;
  const f = dayFraction(minutes);

  drawSky(ctx, pal, f, wl, weatherId, t);
  drawHills(ctx, pal, wl, t);
  drawWaterBody(ctx, pal, spot, wl, t, weatherId);
  drawUnderwaterSet(ctx, spot, wl, t);
  drawAmbientFish(ctx, ambient, wl, t);
  drawSurface(ctx, pal, spot, wl, t, weatherId, f);
  drawRipples(ctx, ripples, t);
  drawForeground(ctx, spot, wl, t, pal);
  if (weatherId === "mist") drawMist(ctx, wl, t);
  if (weatherId === "rain") drawRain(ctx, wl, t);
}

function drawSky(ctx, pal, f, wl, weatherId, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, wl);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, wl + 2);

  // The sun arcs from the left hills to the right ones.
  const sunX = 130 + f * (W - 260);
  const sunY = wl - 40 - Math.sin(f * Math.PI) * 250;
  const dimmed = weatherId === "overcast" || weatherId === "rain" || weatherId === "mist";
  const glowR = 150 + pal.glow * 130;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, glowR);
  glow.addColorStop(0, `rgba(255,214,150,${dimmed ? 0.34 : 0.85})`);
  glow.addColorStop(0.25, `rgba(255,190,120,${dimmed ? 0.15 : 0.38})`);
  glow.addColorStop(1, "rgba(255,190,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - glowR, sunY - glowR, glowR * 2, glowR * 2);
  ctx.save();
  ctx.globalAlpha = dimmed ? 0.42 : 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = `rgba(255,255,255,${dimmed ? 0.3 : 0.75})`;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
  ctx.fill();

  // Clouds: slow flat-bottomed puffs, greyer when overcast or raining.
  const grey = weatherId === "overcast" || weatherId === "rain";
  const cloudAlpha = weatherId === "mist" ? 0.35 : grey ? 0.92 : 0.8;
  for (let i = 0; i < 7; i++) {
    const speed = weatherId === "breeze" ? 14 : 5;
    const cx = ((seeded(i * 3 + 1) * 1500 + t * speed * (0.6 + seeded(i) * 0.7)) % 1560) - 140;
    const cy = 46 + seeded(i * 7 + 2) * 130;
    const s = 0.7 + seeded(i * 5 + 3) * 0.9;
    ctx.fillStyle = grey ? `rgba(148,158,166,${cloudAlpha})` : `rgba(255,250,240,${cloudAlpha})`;
    cloud(ctx, cx, cy, s);
    if (grey) {
      ctx.fillStyle = `rgba(110,120,130,${cloudAlpha * 0.55})`;
      cloud(ctx, cx + 8, cy + 12, s * 0.92);
    }
  }

  // Swallows working the surface at the day's edges.
  if (f < 0.25 || f > 0.75) {
    ctx.strokeStyle = "rgba(38,44,54,0.75)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const bx = ((seeded(i * 11) * 1300 + t * (26 + i * 4)) % 1400) - 60;
      const by = 120 + seeded(i * 13) * 110 + Math.sin(t * 1.7 + i * 2) * 12;
      const flap = Math.sin(t * 9 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap);
      ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 74 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 42 * s, y + 5 * s, 46 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 44 * s, y + 6 * s, 50 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 13 * s, 44 * s, 19 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, pal, wl, t) {
  void t;
  // Far ridge, drawn as a smooth spline so the hills roll instead of spike.
  ctx.fillStyle = pal.hillFar;
  ridgePath(ctx, [[0, 302], [170, 240], [360, 288], [560, 218], [760, 274], [950, 228], [1140, 284], [1280, 246]], wl);
  ctx.fill();

  // Near ridge, darker, with a tree line along its crest.
  ctx.fillStyle = pal.hillNear;
  ridgePath(ctx, [[0, 346], [210, 308], [430, 342], [660, 302], [900, 340], [1100, 314], [1280, 342]], wl);
  ctx.fill();

  // Pines on the near ridge.
  for (let i = 0; i < 46; i++) {
    const x = 24 + i * 27 + seeded(i * 3) * 14;
    const ridgeY = 330 - Math.sin(x / 210) * 16 - seeded(i * 7) * 8;
    const hgt = 26 + seeded(i * 5) * 30;
    pine(ctx, x, ridgeY + 6, hgt, "rgba(30,48,38,0.85)");
  }
  // A tiny boathouse on the far shore, right side, with a lit window at dusk.
  drawBoathouse(ctx, 1128, wl - 4);
}

// A smooth hill silhouette through control points, closed at the waterline.
function ridgePath(ctx, pts, wl) {
  ctx.beginPath();
  ctx.moveTo(0, wl);
  ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    ctx.quadraticCurveTo(x1, y1, mx, my);
    if (i === pts.length - 2) ctx.quadraticCurveTo(x2, y2, x2, y2);
  }
  ctx.lineTo(W, wl);
  ctx.closePath();
}

function pine(ctx, x, baseY, hgt, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6, baseY - hgt * 0.22, 3.2, hgt * 0.22);
  for (let tier = 0; tier < 3; tier++) {
    const wdt = hgt * (0.34 - tier * 0.08);
    const y = baseY - hgt * (0.18 + tier * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - wdt, y);
    ctx.lineTo(x, y - hgt * 0.42);
    ctx.lineTo(x + wdt, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBoathouse(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = "#5d4630";
  ctx.fillRect(-34, -38, 68, 38);
  ctx.fillStyle = "#43301f";
  ctx.beginPath();
  ctx.moveTo(-42, -38);
  ctx.lineTo(0, -62);
  ctx.lineTo(42, -38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2e2013";
  ctx.fillRect(-13, -30, 26, 30);
  ctx.fillStyle = "rgba(255,196,110,0.95)";
  ctx.fillRect(18, -30, 9, 11);
  ctx.strokeStyle = "rgba(46,32,19,0.9)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(18, -30, 9, 11);
  ctx.restore();
}

function drawWaterBody(ctx, pal, spot, wl, t, weatherId) {
  const grad = ctx.createLinearGradient(0, wl, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, spot.tint);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, wl, W, H - wl);

  // God-rays slanting into the depths, stronger under a clear sky.
  const rayAlpha = weatherId === "clear" ? 0.13 : weatherId === "breeze" ? 0.09 : 0.05;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, wl, W, H - wl);
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    const rx = 300 + i * 165 + Math.sin(t * 0.24 + i * 1.8) * 26;
    const grad2 = ctx.createLinearGradient(rx, wl, rx + 130, H);
    grad2.addColorStop(0, `rgba(255,240,190,${rayAlpha})`);
    grad2.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = grad2;
    ctx.beginPath();
    ctx.moveTo(rx, wl);
    ctx.lineTo(rx + 54, wl);
    ctx.lineTo(rx + 210, H);
    ctx.lineTo(rx + 90, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // The lake bed: a soft dark shelf along the bottom.
  ctx.fillStyle = "rgba(16,34,34,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, H - 26 - seeded(x / 80 + spot.id.length) * 30 - Math.sin(x / 300) * 8);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function drawUnderwaterSet(ctx, spot, wl, t) {
  // Weed beds and rocks differ by spot; all sway with the same slow current.
  if (spot.id === "shallows") {
    for (let i = 0; i < 26; i++) {
      const x = 300 + seeded(i * 3 + 40) * 920;
      weed(ctx, x, H - 18 - seeded(i) * 26, 90 + seeded(i * 7) * 150, t, i, "rgba(64,116,74,0.8)");
    }
    for (let i = 0; i < 9; i++) {
      rock(ctx, 330 + seeded(i * 9 + 2) * 880, H - 24 - seeded(i * 4) * 18, 20 + seeded(i) * 34);
    }
  } else if (spot.id === "channel") {
    for (let i = 0; i < 10; i++) {
      const x = 360 + seeded(i * 5 + 60) * 860;
      weed(ctx, x, H - 14, 60 + seeded(i * 3) * 80, t, i + 30, "rgba(46,92,72,0.75)");
    }
    for (let i = 0; i < 14; i++) {
      rock(ctx, 320 + seeded(i * 11 + 5) * 910, H - 20 - seeded(i * 6) * 34, 26 + seeded(i * 2) * 52);
    }
    // A drowned tree trunk in the channel — the sturgeon live near it.
    ctx.strokeStyle = "rgba(52,44,34,0.9)";
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(920, H - 16);
    ctx.quadraticCurveTo(900, H - 130, 856, H - 196);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(884, H - 140);
    ctx.quadraticCurveTo(830, H - 168, 792, H - 150);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(896, H - 116);
    ctx.quadraticCurveTo(946, H - 150, 986, H - 138);
    ctx.stroke();
  } else {
    // Pier: posts going down into green shadow, weed around their feet.
    for (const px of [120, 210, 300]) {
      ctx.fillStyle = "rgba(56,44,30,0.92)";
      ctx.fillRect(px - 9, wl, 18, H - wl - 30);
      ctx.fillStyle = "rgba(90,120,84,0.5)";
      ctx.fillRect(px - 9, wl + 60, 18, 90);
    }
    for (let i = 0; i < 18; i++) {
      const x = 330 + seeded(i * 4 + 80) * 900;
      weed(ctx, x, H - 16 - seeded(i) * 20, 80 + seeded(i * 8) * 130, t, i + 60, "rgba(58,108,78,0.8)");
    }
    for (let i = 0; i < 7; i++) {
      rock(ctx, 420 + seeded(i * 13 + 7) * 800, H - 22 - seeded(i * 3) * 16, 18 + seeded(i) * 30);
    }
    // An old tyre and a sunken crate: pier furniture.
    ctx.strokeStyle = "rgba(34,38,40,0.9)";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(560, H - 52, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(84,64,40,0.85)";
    ctx.save();
    ctx.translate(760, H - 48);
    ctx.rotate(0.16);
    ctx.fillRect(-34, -24, 68, 48);
    ctx.strokeStyle = "rgba(50,36,20,0.9)";
    ctx.lineWidth = 3;
    ctx.strokeRect(-34, -24, 68, 48);
    ctx.beginPath();
    ctx.moveTo(-34, -24); ctx.lineTo(34, 24);
    ctx.moveTo(34, -24); ctx.lineTo(-34, 24);
    ctx.stroke();
    ctx.restore();
  }
}

function weed(ctx, x, baseY, hgt, t, seed, color) {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let blade = 0; blade < 4; blade++) {
    const bx = x + (blade - 1.5) * 7;
    const sway = Math.sin(t * 0.9 + seed * 1.7 + blade) * 13;
    ctx.lineWidth = 4.6 - blade * 0.7;
    ctx.beginPath();
    ctx.moveTo(bx, baseY);
    ctx.quadraticCurveTo(bx + sway * 0.4, baseY - hgt * 0.55, bx + sway, baseY - hgt);
    ctx.stroke();
  }
}

function rock(ctx, x, y, r) {
  ctx.fillStyle = "rgba(84,96,94,0.9)";
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.52, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(140,158,146,0.55)";
  ctx.beginPath();
  ctx.ellipse(x - r * 0.25, y - r * 0.24, r * 0.45, r * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawAmbientFish(ctx, ambient, wl, t) {
  // Background fish cruising the cross-section. They are scenery, not
  // targets — but they tell the player the water is alive, and a cruising
  // silhouette near the bobber is the oldest thrill in fishing.
  for (const a of ambient) {
    const species = speciesById(a.speciesId);
    const y = wl + 40 + a.depth * (H - wl - 110) + Math.sin(t * 0.8 + a.phase) * 7;
    drawFish(ctx, species, a.x, y, a.len, a.dir, t * 6 + a.phase * 3, {
      alpha: 0.36,
      silhouette: a.depth > 0.72,
    });
  }
}

function drawSurface(ctx, pal, spot, wl, t, weatherId, f) {
  // Bright surface line.
  ctx.fillStyle = "rgba(255,246,220,0.5)";
  ctx.fillRect(0, wl - 1.5, W, 3);

  // Sun glitter path under the sun.
  const sunX = 130 + f * (W - 260);
  for (let i = 0; i < 46; i++) {
    const gy = wl + 6 + seeded(i * 3 + 9) * 120;
    const spread = 26 + (gy - wl) * 1.5;
    const gx = sunX + (seeded(i * 7 + 4) - 0.5) * spread * 2 + Math.sin(t * 2.2 + i * 2.4) * 7;
    const len = 12 + seeded(i * 5) * 34;
    const twinkle = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.9 + i * 1.37));
    ctx.fillStyle = `rgba(255,226,160,${twinkle * pal.glow * 0.8})`;
    ctx.fillRect(gx - len / 2, gy, len, 2.4);
  }

  // Wind ripple strokes.
  const rippleCount = weatherId === "breeze" ? 70 : weatherId === "clear" ? 26 : 44;
  ctx.strokeStyle = "rgba(240,250,244,0.4)";
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  for (let i = 0; i < rippleCount; i++) {
    const rx = ((seeded(i * 13 + 21) * 1400 + t * (weatherId === "breeze" ? 46 : 17)) % 1380) - 50;
    const ry = wl + 8 + seeded(i * 17 + 3) * 150;
    const len = 16 + seeded(i * 3) * 30;
    ctx.globalAlpha = 0.24 + seeded(i * 7) * 0.5;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + len / 2, ry - 2.4, rx + len, ry);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Channel buoy bobbing over the deep water.
  if (spot.id === "channel") {
    const bx = 1006;
    const by = wl + Math.sin(t * 1.6) * 4;
    ctx.fillStyle = "#c9503c";
    ctx.beginPath();
    ctx.moveTo(bx - 17, by + 8);
    ctx.lineTo(bx, by - 26);
    ctx.lineTo(bx + 17, by + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f2e3c2";
    ctx.fillRect(bx - 11, by - 8, 22, 6);
    ctx.fillStyle = "rgba(255,214,140,0.95)";
    ctx.beginPath();
    ctx.arc(bx, by - 30, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lily pads in the shallows.
  if (spot.id === "shallows") {
    for (let i = 0; i < 8; i++) {
      const px = 420 + seeded(i * 19 + 6) * 760;
      const py = wl + 12 + seeded(i * 23) * 52 + Math.sin(t * 1.3 + i * 2) * 2;
      const r = 17 + seeded(i * 7) * 15;
      ctx.fillStyle = "rgba(62,112,66,0.92)";
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
      ctx.closePath();
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = "#f2b8c6";
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(px + Math.cos(a) * 5, py - 5 + Math.sin(a) * 2.4, 5.4, 3.2, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#f6cf6a";
        ctx.beginPath();
        ctx.arc(px, py - 5, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function drawRipples(ctx, ripples, t) {
  for (const r of ripples) {
    const age = t - r.born;
    if (age < 0 || age > r.life) continue;
    const k = age / r.life;
    const radius = 6 + k * r.maxR;
    ctx.strokeStyle = `rgba(245,252,246,${(1 - k) * (r.alpha ?? 0.65)})`;
    ctx.lineWidth = 2.2 - k * 1.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, radius, radius * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (r.double) {
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, radius * 0.62, radius * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawForeground(ctx, spot, wl, t, pal) {
  if (spot.id === "pier") {
    // Plank deck from the left edge to the angler's boots and beyond.
    const deckY = wl - 26;
    ctx.fillStyle = "#6d5136";
    ctx.fillRect(0, deckY, 348, 15);
    ctx.fillStyle = "#7d5f40";
    for (let x = 0; x < 348; x += 44) ctx.fillRect(x + 2, deckY + 2, 40, 5);
    ctx.strokeStyle = "rgba(48,34,20,0.8)";
    ctx.lineWidth = 2;
    for (let x = 0; x <= 348; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, deckY);
      ctx.lineTo(x, deckY + 15);
      ctx.stroke();
    }
    // Posts above water, rope between two of them, a lantern on the last.
    for (const px of [56, 300]) {
      ctx.fillStyle = "#5a4230";
      ctx.fillRect(px - 7, deckY - 58, 14, 58);
      ctx.fillStyle = "#6d5136";
      ctx.fillRect(px - 10, deckY - 64, 20, 8);
    }
    ctx.strokeStyle = "rgba(214,196,160,0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(63, deckY - 50);
    ctx.quadraticCurveTo(180, deckY - 26, 293, deckY - 50);
    ctx.stroke();
    drawLantern(ctx, 56, deckY - 84, t, pal);
    // A bucket and a tackle box waiting by the post.
    ctx.fillStyle = "#8a4a34";
    ctx.beginPath();
    ctx.moveTo(96, deckY);
    ctx.lineTo(102, deckY - 30);
    ctx.lineTo(132, deckY - 30);
    ctx.lineTo(138, deckY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3e5a54";
    ctx.fillRect(150, deckY - 24, 52, 24);
    ctx.fillStyle = "#2e4440";
    ctx.fillRect(150, deckY - 30, 52, 8);
    ctx.strokeStyle = "#c9b98a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(176, deckY - 30, 11, Math.PI, Math.PI * 2);
    ctx.stroke();
  } else {
    // Grassy bank sloping into the water.
    const bank = ctx.createLinearGradient(0, wl - 70, 0, wl + 60);
    bank.addColorStop(0, "#5d7d46");
    bank.addColorStop(0.7, "#49653a");
    bank.addColorStop(1, "#33503a");
    ctx.fillStyle = bank;
    ctx.beginPath();
    ctx.moveTo(0, wl - 64);
    ctx.quadraticCurveTo(150, wl - 58, 262, wl - 12);
    ctx.quadraticCurveTo(330, wl + 16, 372, wl + 34);
    // Underwater the bank shelves away diagonally, like a real cross-section.
    ctx.quadraticCurveTo(330, wl + 150, 238, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    // Soil strata, roots and stones so the cut bank reads as earth, not paint.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, wl - 64);
    ctx.quadraticCurveTo(150, wl - 58, 262, wl - 12);
    ctx.quadraticCurveTo(330, wl + 16, 372, wl + 34);
    ctx.quadraticCurveTo(330, wl + 150, 238, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.clip();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "rgba(52,66,44,0.55)" : "rgba(84,96,58,0.4)";
      ctx.beginPath();
      ctx.ellipse(60 + i * 26, wl + 66 + i * 58, 210, 26, 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(66,50,34,0.75)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const rx = 40 + seeded(i * 7 + 13) * 190;
      ctx.beginPath();
      ctx.moveTo(rx, wl - 34);
      ctx.quadraticCurveTo(rx + 14, wl + 40 + seeded(i) * 60, rx - 8 + seeded(i * 3) * 30, wl + 110 + seeded(i * 5) * 90);
      ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      rock(ctx, 26 + seeded(i * 11 + 4) * 250, wl + 40 + seeded(i * 7 + 9) * 240, 9 + seeded(i) * 17);
    }
    ctx.restore();
    // Grass tufts.
    ctx.strokeStyle = "rgba(116,152,84,0.9)";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    for (let i = 0; i < 60; i++) {
      const gx = seeded(i * 7 + 31) * 330;
      const gy = wl - 58 + seeded(i * 11 + 8) * 74 + gx * 0.1;
      const sway = Math.sin(t * 1.8 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + sway, gy - 9, gx + sway * 1.6 - 3, gy - 15 - seeded(i) * 8);
      ctx.stroke();
    }
    // A leaning willow-ish tree at the back of the bank.
    drawBankTree(ctx, 66, wl - 56, t);
    // Rocks at the water's edge for the channel spot.
    if (spot.id === "channel") {
      rock(ctx, 286, wl + 8, 40);
      rock(ctx, 338, wl + 16, 28);
      rock(ctx, 238, wl + 14, 24);
    }
  }

  // Reeds framing both edges — the shallows grow the tallest.
  const reedH = spot.id === "shallows" ? 150 : 96;
  for (let i = 0; i < 16; i++) {
    const x = 6 + i * 13 + seeded(i * 3 + 51) * 8;
    reed(ctx, x, wl + 26, reedH * (0.7 + seeded(i * 7) * 0.5), t, i);
  }
  for (let i = 0; i < 12; i++) {
    const x = W - 8 - i * 13 - seeded(i * 5 + 71) * 8;
    reed(ctx, x, wl + 24, reedH * (0.62 + seeded(i * 9) * 0.5), t, i + 40);
  }
  if (spot.id === "shallows") {
    for (let i = 0; i < 10; i++) {
      const x = 430 + seeded(i * 17 + 91) * 720;
      reed(ctx, x, wl + 18, 74 + seeded(i * 3) * 52, t, i + 80);
    }
  }
}

function reed(ctx, x, baseY, hgt, t, seed) {
  const sway = Math.sin(t * 1.25 + seed * 1.9) * 7;
  ctx.strokeStyle = "rgba(74,116,66,0.95)";
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 4, baseY);
  ctx.quadraticCurveTo(x + 12 + sway * 0.4, baseY - hgt * 0.4, x + 18 + sway, baseY - hgt * 0.66);
  ctx.stroke();
  // Cattail head on some.
  if (seed % 3 === 0) {
    ctx.fillStyle = "#6d4a2a";
    ctx.save();
    ctx.translate(x + sway, baseY - hgt);
    ctx.rotate(sway * 0.012);
    ctx.beginPath();
    ctx.ellipse(0, 12, 4.6, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBankTree(ctx, x, baseY, t) {
  ctx.strokeStyle = "#4c3a28";
  ctx.lineCap = "round";
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + 16, baseY - 90, x + 44, baseY - 150);
  ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 30, baseY - 112);
  ctx.quadraticCurveTo(x + 86, baseY - 150, x + 128, baseY - 138);
  ctx.stroke();
  // Canopy blobs with a breathing sway.
  const sway = Math.sin(t * 0.8) * 4;
  const blobs = [[36, -196, 74], [104, -176, 62], [-16, -168, 56], [64, -226, 58], [140, -146, 44]];
  for (const [dx, dy, r] of blobs) {
    ctx.fillStyle = "rgba(74,110,62,0.96)";
    ctx.beginPath();
    ctx.arc(x + dx + sway, baseY + dy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(116,156,88,0.75)";
    ctx.beginPath();
    ctx.arc(x + dx + sway - r * 0.28, baseY + dy - r * 0.3, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLantern(ctx, x, y, t, pal) {
  const flicker = 0.9 + Math.sin(t * 11) * 0.05 + Math.sin(t * 23.7) * 0.05;
  const glowR = 66 * flicker * (0.4 + pal.glow * 0.8);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, glowR);
  glow.addColorStop(0, "rgba(255,196,110,0.55)");
  glow.addColorStop(1, "rgba(255,196,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
  ctx.fillStyle = "#33413e";
  ctx.fillRect(x - 9, y - 16, 18, 30);
  ctx.fillStyle = "#ffd98e";
  ctx.fillRect(x - 6, y - 12, 12, 21);
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 3.6, 6.5 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#26322f";
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 16);
  ctx.lineTo(x, y - 27);
  ctx.lineTo(x + 12, y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#26322f";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y - 30, 5, Math.PI, Math.PI * 2);
  ctx.stroke();
}

function drawMist(ctx, wl, t) {
  for (let i = 0; i < 6; i++) {
    const y = wl - 46 + i * 30;
    const drift = Math.sin(t * 0.16 + i * 1.7) * 60;
    const grad = ctx.createLinearGradient(0, y - 22, 0, y + 22);
    grad.addColorStop(0, "rgba(238,244,242,0)");
    grad.addColorStop(0.5, `rgba(238,244,242,${0.5 - i * 0.045})`);
    grad.addColorStop(1, "rgba(238,244,242,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(-80 + drift, y - 22, W + 160, 44);
  }
}

function drawRain(ctx, wl, t) {
  ctx.strokeStyle = "rgba(214,232,238,0.5)";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const speed = 620 + seeded(i * 3) * 260;
    const x = ((seeded(i * 13 + 7) * 1400 - t * 90) % 1400 + 1400) % 1400 - 60;
    const y = ((seeded(i * 17 + 3) * 760 + t * speed) % 760) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 15);
  }
  ctx.stroke();
  // Rain rings on the surface.
  for (let i = 0; i < 26; i++) {
    const x = seeded(i * 23 + Math.floor(t * 2.4) * 7) * W;
    const y = wl + 8 + seeded(i * 29 + Math.floor(t * 2.4) * 3) * 130;
    const k = (t * 2.4 + seeded(i)) % 1;
    ctx.strokeStyle = `rgba(240,250,248,${(1 - k) * 0.55})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y, 4 + k * 17, (4 + k * 17) * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Splash droplets where a fish breaks the surface or a bobber lands.
export function drawSplash(ctx, splash, t) {
  const age = t - splash.born;
  if (age < 0 || age > 0.75) return;
  ctx.fillStyle = "rgba(244,252,248,0.92)";
  for (let i = 0; i < splash.drops; i++) {
    const a = seeded(splash.seed * 31 + i * 7);
    const vx = (a - 0.5) * splash.power * 1.7;
    const vy = -(60 + seeded(splash.seed * 17 + i * 3) * splash.power);
    const x = splash.x + vx * age;
    const y = splash.y + vy * age + 430 * age * age;
    if (y > splash.y + 4) continue;
    const r = 1.8 + seeded(i * 11 + splash.seed) * 3.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
