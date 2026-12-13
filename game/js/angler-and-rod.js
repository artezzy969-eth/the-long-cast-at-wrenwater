// angler-and-rod.js — the fisher, the rod, the line, the bobber.
//
// The angler is a small figure with a big hat, drawn in profile. The rod is
// a quadratic curve whose bend is the game's most honest HUD: it loads up
// while charging a cast, bends double under a surging fish, and springs
// straight the moment a line snaps. The line itself sags when slack and
// sings straight when the tension is on.

export const ROD_LENGTH = 196;

// Where the angler's hands are, given where they stand.
export function handsAt(standX, groundY) {
  return { x: standX + 26, y: groundY - 96 };
}

// Rod tip for a given rod angle (radians, 0 = pointing right, negative =
// raised) and bend (0 = straight, 1 = doubled over toward the fish).
export function rodTip(hands, angle, bend) {
  const tipAngle = angle + bend * 0.85;
  // A bent rod is a shorter rod: the chord shrinks as it loads.
  const chord = ROD_LENGTH * (1 - bend * 0.24);
  return {
    x: hands.x + Math.cos(tipAngle) * chord,
    y: hands.y + Math.sin(tipAngle) * chord,
    tipAngle,
  };
}

export function drawAngler(ctx, opts) {
  const { standX, groundY, angle, bend, t, pose } = opts;
  const hands = handsAt(standX, groundY);
  const lean = pose === "fight" ? 0.16 + bend * 0.1 : pose === "charge" ? -0.14 : 0.03;
  const bob = Math.sin(t * 1.6) * 1.6;
  const hipY = groundY - 62 + bob * 0.4;
  const shoulderX = standX + 8 + lean * 60;
  const shoulderY = groundY - 112 + bob;

  // Soft shadow on bank or planks.
  ctx.fillStyle = "rgba(18,28,26,0.32)";
  ctx.beginPath();
  ctx.ellipse(standX + 8, groundY + 4, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs: waders, one foot braced forward when fighting.
  ctx.strokeStyle = "#3c4a42";
  ctx.lineCap = "round";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(standX + 2, hipY);
  ctx.lineTo(standX - 12, groundY - 26);
  ctx.lineTo(standX - 16, groundY - 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(standX + 8, hipY);
  ctx.lineTo(standX + (pose === "fight" ? 34 : 24), groundY - 28);
  ctx.lineTo(standX + (pose === "fight" ? 44 : 30), groundY - 2);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = "#2c2620";
  ctx.fillRect(standX - 27, groundY - 8, 24, 8);
  ctx.fillRect(standX + (pose === "fight" ? 36 : 22), groundY - 8, 25, 8);

  // Coat: a mustard oilskin, flared at the hem.
  const coat = ctx.createLinearGradient(0, shoulderY, 0, hipY + 22);
  coat.addColorStop(0, "#d9a441");
  coat.addColorStop(1, "#b57f2a");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY - 2, shoulderX + 19, shoulderY + 26);
  ctx.lineTo(standX + 26, hipY + 24);
  ctx.quadraticCurveTo(standX + 4, hipY + 32, standX - 18, hipY + 22);
  ctx.lineTo(shoulderX - 19, shoulderY + 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,18,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coat buttons and pocket.
  ctx.fillStyle = "#7c5416";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(shoulderX + 13, shoulderY + 24 + i * 17, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(90,60,18,0.7)";
  ctx.strokeRect(standX - 12, hipY - 4, 17, 15);

  // Scarf, fluttering a little.
  ctx.strokeStyle = "#a63a2e";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 6, shoulderY + 6);
  ctx.quadraticCurveTo(
    shoulderX - 30, shoulderY + 16 + Math.sin(t * 3.1) * 4,
    shoulderX - 40, shoulderY + 34 + Math.sin(t * 3.1 + 1) * 6,
  );
  ctx.stroke();

  // Head and the big hat.
  const headX = shoulderX + 7;
  const headY = shoulderY - 17;
  ctx.fillStyle = "#e3b18a";
  ctx.beginPath();
  ctx.arc(headX, headY, 14.5, 0, Math.PI * 2);
  ctx.fill();
  // Beard.
  ctx.fillStyle = "#6d5136";
  ctx.beginPath();
  ctx.arc(headX + 4, headY + 8, 10.5, 0.15, Math.PI - 0.4);
  ctx.fill();
  // Eye, looking where the line goes.
  ctx.fillStyle = "#26303a";
  ctx.beginPath();
  ctx.arc(headX + 8.5, headY - 1.5, 2.1, 0, Math.PI * 2);
  ctx.fill();
  // Hat: wide brim, soft crown, band.
  ctx.fillStyle = "#7a5c34";
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 10, 27, 7.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(headX - 15, headY - 11);
  ctx.quadraticCurveTo(headX - 13, headY - 33, headX + 2, headY - 34);
  ctx.quadraticCurveTo(headX + 17, headY - 33, headX + 18, headY - 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a63a2e";
  ctx.fillRect(headX - 15.5, headY - 17, 34, 6.5);

  // Arms reaching to the rod grip. The reel hand cranks while reeling.
  const crank = pose === "reel" ? Math.sin(t * 16) * 7 : 0;
  ctx.strokeStyle = "#c99334";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 14);
  ctx.quadraticCurveTo(hands.x - 8, hands.y + 16, hands.x, hands.y);
  ctx.stroke();
  ctx.strokeStyle = "#b57f2a";
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 20);
  ctx.quadraticCurveTo(hands.x - 22, hands.y + 30 + crank, hands.x - 13, hands.y + 13 + crank * 0.6);
  ctx.stroke();
  // Hands.
  ctx.fillStyle = "#e3b18a";
  ctx.beginPath();
  ctx.arc(hands.x, hands.y, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hands.x - 13, hands.y + 13 + crank * 0.6, 5.8, 0, Math.PI * 2);
  ctx.fill();

  drawRod(ctx, hands, angle, bend, pose, t);
  return { hands, tip: rodTip(hands, angle, bend) };
}

export function drawRod(ctx, hands, angle, bend, pose, t) {
  const tip = rodTip(hands, angle, bend);
  // Control point: the blank curves away from the butt direction.
  const midAngle = angle + bend * 0.34;
  const mid = {
    x: hands.x + Math.cos(midAngle) * ROD_LENGTH * 0.58,
    y: hands.y + Math.sin(midAngle) * ROD_LENGTH * 0.58,
  };
  // Butt behind the hands.
  const butt = {
    x: hands.x - Math.cos(angle) * 34,
    y: hands.y - Math.sin(angle) * 34,
  };

  ctx.lineCap = "round";
  // Cork grip.
  ctx.strokeStyle = "#a97c50";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(butt.x, butt.y);
  ctx.lineTo(hands.x + Math.cos(angle) * 16, hands.y + Math.sin(angle) * 16);
  ctx.stroke();
  // Blank, tapering: draw in three passes of shrinking width.
  const segments = [
    { a: 0, b: 0.4, width: 5.4 },
    { a: 0.4, b: 0.75, width: 3.8 },
    { a: 0.75, b: 1, width: 2.4 },
  ];
  for (const seg of segments) {
    ctx.strokeStyle = "#54402a";
    ctx.lineWidth = seg.width;
    ctx.beginPath();
    const p0 = quadPoint(hands, mid, tip, seg.a);
    const p1 = quadPoint(hands, mid, tip, (seg.a + seg.b) / 2);
    const p2 = quadPoint(hands, mid, tip, seg.b);
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
    ctx.stroke();
  }
  // Guide rings.
  ctx.strokeStyle = "rgba(210,220,224,0.9)";
  ctx.lineWidth = 1.7;
  for (const k of [0.3, 0.55, 0.78, 0.96]) {
    const p = quadPoint(hands, mid, tip, k);
    ctx.beginPath();
    ctx.arc(p.x, p.y + 4.5, 3.6 - k * 1.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reel: a little drum under the grip, spinning while reeling.
  const reelX = hands.x - 13;
  const reelY = hands.y + 15;
  ctx.fillStyle = "#33413e";
  ctx.beginPath();
  ctx.arc(reelX, reelY, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c9b98a";
  ctx.beginPath();
  ctx.arc(reelX, reelY, 6.4, 0, Math.PI * 2);
  ctx.fill();
  const spin = pose === "reel" ? t * 16 : 0.7;
  ctx.strokeStyle = "#26322f";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(reelX, reelY);
  ctx.lineTo(reelX + Math.cos(spin) * 13, reelY + Math.sin(spin) * 13);
  ctx.stroke();
  ctx.fillStyle = "#26322f";
  ctx.beginPath();
  ctx.arc(reelX + Math.cos(spin) * 14.5, reelY + Math.sin(spin) * 14.5, 3.6, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function quadPoint(p0, p1, p2, k) {
  const u = 1 - k;
  return {
    x: u * u * p0.x + 2 * u * k * p1.x + k * k * p2.x,
    y: u * u * p0.y + 2 * u * k * p1.y + k * k * p2.y,
  };
}

// The line from rod tip to whatever is on the end of it. Slack line sags
// in a catenary-ish curve; a tight line is nearly straight and brightens
// as tension climbs toward the snap.
export function drawLine(ctx, tip, end, tension, t) {
  const dist = Math.hypot(end.x - tip.x, end.y - tip.y);
  const sag = Math.max(0, (1 - tension) * Math.min(90, dist * 0.16));
  const midX = (tip.x + end.x) / 2;
  const midY = (tip.y + end.y) / 2 + sag;
  const danger = tension > 0.78;
  ctx.strokeStyle = danger
    ? `rgba(255,${Math.round(120 - (tension - 0.78) * 300)},90,0.95)`
    : `rgba(245,248,240,${0.55 + tension * 0.4})`;
  ctx.lineWidth = danger ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
  if (danger) {
    // A shiver along the line when it is about to part.
    ctx.strokeStyle = "rgba(255,160,120,0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX + Math.sin(t * 40) * 3, midY + Math.cos(t * 34) * 3, end.x, end.y);
    ctx.stroke();
  }
}

// The bobber: red top, white belly, a stem that dips and dances with the
// tells. `dip` 0 = riding high, 1 = pulled clean under.
export function drawBobber(ctx, x, y, dip, tilt, t) {
  const bobY = y + dip * 15 + Math.sin(t * 2.3 + x * 0.01) * 1.7 * (1 - dip);
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(tilt + Math.sin(t * 2.7) * 0.06);
  // Stem.
  ctx.strokeStyle = "#e8ddc4";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -21);
  ctx.stroke();
  ctx.fillStyle = "#e0e6da";
  ctx.beginPath();
  ctx.arc(0, 3, 10.5, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#c9402e";
  ctx.beginPath();
  ctx.arc(0, 3, 10.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.beginPath();
  ctx.ellipse(-3.6, -2.4, 3.4, 2.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Bright tip bead — the thing your eye actually watches.
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath();
  ctx.arc(0, -22.5, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return { x, y: bobY - 22 };
}

// The lure / bait under the bobber, visible in the cross-section.
export function drawBait(ctx, x, y, lureLevel, t) {
  const sway = Math.sin(t * 2.1) * 4;
  ctx.save();
  ctx.translate(x + sway, y);
  if (lureLevel >= 2) {
    // A spoon lure: a flashing teardrop of metal.
    const flash = 0.55 + Math.abs(Math.sin(t * 5.2)) * 0.45;
    ctx.fillStyle = `rgba(238,214,140,${flash})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 11, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(120,90,40,0.8)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    // A worm on a hook, wiggling.
    ctx.strokeStyle = "#b06a5a";
    ctx.lineWidth = 4.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(2, 2 + Math.sin(t * 6) * 3, 7, -3 + Math.cos(t * 5.2) * 3);
    ctx.stroke();
    ctx.strokeStyle = "rgba(220,228,232,0.95)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(2, 4, 5, Math.PI * 0.9, Math.PI * 2.15);
    ctx.stroke();
  }
  ctx.restore();
}
