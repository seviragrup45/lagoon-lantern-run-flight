// Canvas renderer for Lagoon Lantern Run: an honest little 3D projector.
// Every island, palm, ring, boat and the strip is a world point projected
// through the chase camera, so the screenshots are the game itself.

import { COURSE, ISLANDS, BOATS, PALETTE } from "./config.js";
import { ringAt } from "./world.js";

const TAU = Math.PI * 2;

export function draw(ctx, W, H, s, t) {
  const horizon = H * 0.46 + s.pitch * 3.2;
  drawSky(ctx, W, H, horizon, t);
  drawSea(ctx, W, H, horizon, s, t);

  const cam = { x: s.x, y: s.y + 26, z: s.z - 150 };
  const proj = makeProjector(W, H, horizon, cam, s.roll);

  // Far to near: islands, boats, strip, then rings.
  const islands = [...ISLANDS].sort((a, b) => b.z - a.z);
  for (const isl of islands) drawIsland(ctx, proj, isl, s, t);
  for (const boat of BOATS) drawBoat(ctx, proj, boat, t);
  drawStrip(ctx, proj, s, t);
  for (let i = COURSE.rings.length - 1; i >= 0; i--) drawRing(ctx, proj, i, s, t);

  drawPlane(ctx, W, H, s, t);
  if (s.splash > 0) drawSpray(ctx, W, H, s, t);
  drawHud(ctx, W, H, s, t);
  if (s.phase === "title") drawTitle(ctx, W, H, s);
  if (s.phase === "paused") overlay(ctx, W, H, "PAUSED", "P to resume · R to restart");
  if (s.phase === "crashed") overlay(ctx, W, H, "DOWN IN THE LAGOON", `${s.message}  Score ${s.score} · R to fly again`);
  if (s.phase === "finished") drawFinish(ctx, W, H, s);
}

function makeProjector(W, H, horizon, cam, rollDeg) {
  const focal = W * 0.92;
  const bank = (rollDeg * Math.PI) / 180 * 0.35;
  return (x, y, z) => {
    const dz = z - cam.z;
    if (dz < 12) return null;
    let sx = W / 2 + ((x - cam.x) / dz) * focal;
    let sy = horizon - ((y - cam.y) / dz) * focal;
    // The world tilts gently against the bank.
    const dx = sx - W / 2, dy = sy - horizon;
    sx = W / 2 + dx * Math.cos(bank) - dy * Math.sin(bank);
    sy = horizon + dx * Math.sin(bank) + dy * Math.cos(bank);
    return { x: sx, y: sy, scale: focal / dz, dz };
  };
}

function drawSky(ctx, W, H, horizon, t) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.62, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, horizon + 42);
  // Sun with a soft halo, upper right.
  const sx = W * 0.82, sy = H * 0.13;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  halo.addColorStop(0, "rgba(255,244,190,0.95)");
  halo.addColorStop(0.25, "rgba(255,230,150,0.55)");
  halo.addColorStop(1, "rgba(255,230,150,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = "#fff3b0";
  circle(ctx, sx, sy, 34);
  // Puffy trade-wind clouds drifting slowly.
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  const clouds = [[0.14, 0.12, 1.15], [0.38, 0.07, 0.8], [0.58, 0.16, 1.3], [0.05, 0.26, 0.7], [0.7, 0.05, 0.65]];
  for (const [fx, fy, sc] of clouds) {
    const cx = ((fx * W + t * 6 * sc) % (W + 260)) - 130;
    const cy = fy * H;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
      circle(ctx, cx + ox * sc, cy + oy * sc, r * sc);
    }
  }
}

function drawSea(ctx, W, H, horizon, s, t) {
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, PALETTE.seaShallow);
  g.addColorStop(0.18, PALETTE.seaMid);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, W, H - horizon);
  // Sun glitter and moving wave dashes, denser near the bottom.
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const lane = (i * 173 + ((s.z * 0.6) % 173)) % 900;
    const y = horizon + 14 + (lane / 900) * (H - horizon - 30);
    const wdt = 12 + (lane / 900) * 64;
    const x = ((i * 389 + Math.sin(t * 1.3 + i) * 14) % W + W) % W;
    ctx.globalAlpha = 0.16 + (lane / 900) * 0.4;
    line(ctx, x, y, x + wdt, y);
  }
  ctx.globalAlpha = 1;
}

function drawIsland(ctx, proj, isl, s, t) {
  const c = proj(isl.x, 0, isl.z);
  if (!c || c.dz > 5200) return;
  const rx = isl.r * 0.74 * c.scale, ry = rx * 0.30;
  if (rx < 3) return;
  // Reef shallows, sand rim, green heart.
  ellipse(ctx, c.x, c.y, rx * 1.18, ry * 1.24, "rgba(95,224,207,0.38)");
  ellipse(ctx, c.x, c.y, rx, ry, PALETTE.sand);
  ellipse(ctx, c.x, c.y - ry * 0.16, rx * 0.8, ry * 0.78, isl.kind === "sand" ? "#a8d97c" : PALETTE.green);
  ellipse(ctx, c.x - rx * 0.18, c.y - ry * 0.34, rx * 0.5, ry * 0.5, isl.kind === "sand" ? "#8fce62" : PALETTE.greenDark);
  // Palms: curved trunk and a star of fronds, seeded by position.
  const palmScale = Math.min(1, rx / 260);
  for (let i = 0; i < isl.palms; i++) {
    const a = seeded(isl.x, isl.z, i) * TAU;
    const rr = 0.25 + seeded(isl.z, isl.x, i + 40) * 0.55;
    const px = c.x + Math.cos(a) * rx * 0.72 * rr;
    const py = c.y - ry * 0.2 + Math.sin(a) * ry * 0.55 * rr;
    drawPalm(ctx, px, py, (26 + seeded(i, isl.x, isl.z) * 18) * palmScale, a);
  }
  if (isl.kind === "lighthouse") drawLighthouse(ctx, c.x, c.y - ry * 0.3, Math.max(18, rx * 0.34), t);
  if (isl.kind === "harbour") drawHarbour(ctx, c.x, c.y, rx, ry);
}

function drawPalm(ctx, x, y, h, lean) {
  if (h < 5) return;
  const bend = Math.sin(lean) * h * 0.22;
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = Math.max(1.4, h * 0.07);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + bend * 0.4, y - h * 0.6, x + bend, y - h);
  ctx.stroke();
  ctx.strokeStyle = "#1f8a4c";
  ctx.lineWidth = Math.max(1.2, h * 0.055);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + lean;
    ctx.beginPath();
    ctx.moveTo(x + bend, y - h);
    ctx.quadraticCurveTo(
      x + bend + Math.cos(a) * h * 0.42, y - h - Math.abs(Math.sin(a)) * h * 0.2 - 2,
      x + bend + Math.cos(a) * h * 0.62, y - h + h * 0.18,
    );
    ctx.stroke();
  }
  ctx.fillStyle = "#6b4423";
  circle(ctx, x + bend - 2, y - h + 3, Math.max(1.4, h * 0.06));
  circle(ctx, x + bend + 3, y - h + 3, Math.max(1.4, h * 0.06));
}

function drawLighthouse(ctx, x, y, h, t) {
  const w = h * 0.24;
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff" : PALETTE.coral;
    const yy = y - (h / 5) * (i + 1);
    const ww = w * (1 - i * 0.07);
    ctx.fillRect(x - ww / 2, yy, ww, h / 5 + 1);
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(x - w * 0.42, y - h - h * 0.1, w * 0.84, h * 0.1);
  // Lamp room, lit, with a slow rotating beam.
  ctx.fillStyle = "#ffe27a";
  ctx.fillRect(x - w * 0.3, y - h - h * 0.22, w * 0.6, h * 0.12);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.45, y - h - h * 0.22);
  ctx.lineTo(x, y - h - h * 0.36);
  ctx.lineTo(x + w * 0.45, y - h - h * 0.22);
  ctx.closePath();
  ctx.fill();
  const beam = Math.sin(t * 0.7) * 0.5;
  ctx.fillStyle = "rgba(255,226,122,0.20)";
  ctx.beginPath();
  ctx.moveTo(x, y - h - h * 0.16);
  ctx.lineTo(x + Math.cos(beam) * h * 2.6, y - h - h * 0.16 + Math.sin(beam) * h * 0.7 - h * 0.22);
  ctx.lineTo(x + Math.cos(beam) * h * 2.6, y - h - h * 0.16 + Math.sin(beam) * h * 0.7 + h * 0.22);
  ctx.closePath();
  ctx.fill();
}

function drawHarbour(ctx, x, y, rx, ry) {
  // Little white roofs with coral tops along the shore, plus a jetty.
  for (let i = 0; i < 7; i++) {
    const hx = x - rx * 0.55 + i * rx * 0.18;
    const hy = y - ry * 0.28 + (i % 2) * ry * 0.22;
    const w = rx * 0.11, h = ry * 0.5;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(hx - w / 2, hy - h, w, h);
    ctx.fillStyle = i % 2 ? "#ff8a5c" : PALETTE.coral;
    ctx.beginPath();
    ctx.moveTo(hx - w * 0.62, hy - h);
    ctx.lineTo(hx, hy - h - h * 0.55);
    ctx.lineTo(hx + w * 0.62, hy - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(hx - w * 0.16, hy - h * 0.62, w * 0.32, h * 0.34);
  }
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = Math.max(2, ry * 0.09);
  line(ctx, x + rx * 0.3, y + ry * 0.3, x + rx * 0.95, y + ry * 0.95);
}

function drawBoat(ctx, proj, boat, t) {
  const c = proj(boat.x, 0, boat.z);
  if (!c || c.dz > 3600 || c.dz < 920) return;
  const h = 64 * c.scale;
  if (h < 6) return;
  const bob = Math.sin(t * 1.6 + boat.z) * h * 0.03;
  ctx.fillStyle = "#7a4a2b";
  ctx.beginPath();
  ctx.moveTo(c.x - h * 0.42, c.y + bob);
  ctx.lineTo(c.x + h * 0.42, c.y + bob);
  ctx.lineTo(c.x + h * 0.26, c.y + h * 0.16 + bob);
  ctx.lineTo(c.x - h * 0.26, c.y + h * 0.16 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#5b3a22";
  ctx.lineWidth = Math.max(1.4, h * 0.035);
  line(ctx, c.x, c.y + bob, c.x, c.y - h + bob);
  ctx.fillStyle = boat.hue;
  ctx.beginPath();
  ctx.moveTo(c.x + 2, c.y - h + bob);
  ctx.lineTo(c.x + 2, c.y - h * 0.12 + bob);
  ctx.lineTo(c.x + h * 0.5, c.y - h * 0.12 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ff8fa3";
  ctx.beginPath();
  ctx.moveTo(c.x - 2, c.y - h * 0.86 + bob);
  ctx.lineTo(c.x - 2, c.y - h * 0.12 + bob);
  ctx.lineTo(c.x - h * 0.36, c.y - h * 0.12 + bob);
  ctx.closePath();
  ctx.fill();
}

function drawStrip(ctx, proj, s, t) {
  const z0 = COURSE.stripZ, z1 = COURSE.stripZ + COURSE.stripLength;
  const hw = COURSE.stripHalfWidth + 20;
  const a = proj(-hw, 2, z0), b = proj(hw, 2, z0), c = proj(hw, 2, z1), d = proj(-hw, 2, z1);
  if (!a || !b || !c || !d) return;
  if (a.dz > 4600) return;
  poly(ctx, [a, b, c, d], "#3d4a55");
  // Centreline dashes and threshold bars.
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) {
    const za = z0 + 60 + i * 95, zb = za + 46;
    const p = proj(-3.4, 3, za), q = proj(3.4, 3, za), r = proj(3.4, 3, zb), u = proj(-3.4, 3, zb);
    if (p && q && r && u) poly(ctx, [p, q, r, u], "#ffffff");
  }
  for (let i = -2; i <= 2; i++) {
    const p = proj(i * 16 - 4.5, 3, z0 + 14), q = proj(i * 16 + 4.5, 3, z0 + 14);
    const r = proj(i * 16 + 4.5, 3, z0 + 78), u = proj(i * 16 - 4.5, 3, z0 + 78);
    if (p && q && r && u) poly(ctx, [p, q, r, u], "#ffffff");
  }
  // Edge lights, blinking in sequence toward the threshold.
  for (let i = 0; i <= 10; i++) {
    const z = z0 + i * (COURSE.stripLength / 10);
    for (const side of [-1, 1]) {
      const p = proj(side * (hw + 7), 5, z);
      if (!p) continue;
      const on = Math.floor(t * 2.4 - i * 0.55) % 3 === 0;
      ctx.fillStyle = on ? "#ffe27a" : "#ffb03a";
      circle(ctx, p.x, p.y, Math.max(1.6, 4.6 * p.scale));
    }
  }
  // Big strip number near the threshold when close enough to read.
  const label = proj(0, 4, z0 + 190);
  if (label && label.dz < 2400) {
    ctx.save();
    ctx.translate(label.x, label.y);
    ctx.scale(1, 0.42);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `900 ${Math.max(13, 74 * label.scale)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("09", 0, 0);
    ctx.restore();
  }
}

function drawRing(ctx, proj, i, s, t) {
  const ring = ringAt(i);
  const c = proj(ring.x, ring.y, ring.z);
  if (!c || c.dz > 4200 || c.dz < 300) return;
  if (i < s.ring && c.dz < 760) return; // passed rings fade behind you
  const r = ring.r * c.scale;
  if (r < 4) return;
  const isNext = i === s.ring && s.phase !== "finished";
  const done = i < s.ring;
  const pulse = isNext ? 1 + Math.sin(t * 5) * 0.035 : 1;
  // Soft glow for the target ring, then the hoop itself.
  if (isNext) {
    ctx.strokeStyle = "rgba(255,176,58,0.4)";
    ctx.lineWidth = Math.max(6, r * 0.34);
    circleStroke(ctx, c.x, c.y, r * pulse);
  }
  ctx.strokeStyle = done ? "rgba(46,204,143,0.75)" : PALETTE.coral;
  ctx.lineWidth = Math.max(3, r * 0.17);
  circleStroke(ctx, c.x, c.y, r * pulse);
  // White lantern dashes around the hoop, slowly rotating.
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, r * 0.075);
  const rot = t * (isNext ? 0.9 : 0.25) + i;
  for (let k = 0; k < 8; k++) {
    const a0 = rot + (k / 8) * TAU;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * pulse, a0, a0 + 0.34);
    ctx.stroke();
  }
  if (isNext && r > 26) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `900 ${Math.min(30, r * 0.34)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), c.x, c.y - r * pulse - 12);
  }
}

// The seaplane, large in frame: white fuselage, teal cheatline, coral tail,
// high wing, twin floats, blurred prop, lit windows, nav lights.
function drawPlane(ctx, W, H, s, t) {
  const cx = W / 2 + Math.sin((s.roll * Math.PI) / 180) * 26;
  const cy = H * 0.66 - s.pitch * 2.4;
  const u = Math.min(W, H) / 720; // unit scale
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((s.roll * Math.PI) / 180 * 0.82);
  ctx.scale(u, u);

  // Floats and struts first (behind the wing).
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#9fb6c4";
    ctx.lineWidth = 7;
    line(ctx, side * 52, 44, side * 96, 118);
    line(ctx, side * 30, 58, side * 96, 118);
    // Float body: long teardrop with a coral tip.
    ctx.fillStyle = "#eef6fa";
    ctx.beginPath();
    ctx.ellipse(side * 104, 132, 74, 17, side * 0.05, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#12a3b4";
    ctx.beginPath();
    ctx.ellipse(side * 104, 140, 74, 9, side * 0.05, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.ellipse(side * 172, 128, 16, 12, side * 0.2, 0, TAU);
    ctx.fill();
  }

  // Tailplane and fin.
  ctx.fillStyle = "#e8f2f8";
  ctx.beginPath();
  ctx.moveTo(-118, -34); ctx.lineTo(118, -34); ctx.lineTo(88, -12); ctx.lineTo(-88, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-14, -30); ctx.lineTo(0, -118); ctx.lineTo(30, -112); ctx.lineTo(22, -26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("L", 8, -58);

  // Main wing, slight dihedral, coral tips.
  const wingGrad = ctx.createLinearGradient(-300, 0, 300, 0);
  wingGrad.addColorStop(0, "#d9ecf5");
  wingGrad.addColorStop(0.5, "#ffffff");
  wingGrad.addColorStop(1, "#d9ecf5");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-318, -64); ctx.lineTo(-70, -88); ctx.lineTo(70, -88); ctx.lineTo(318, -64);
  ctx.lineTo(300, -34); ctx.lineTo(-300, -34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-318, -64); ctx.lineTo(-262, -70); ctx.lineTo(-252, -34); ctx.lineTo(-300, -34);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(318, -64); ctx.lineTo(262, -70); ctx.lineTo(252, -34); ctx.lineTo(300, -34);
  ctx.closePath(); ctx.fill();
  // Nav lights: red left, green right, blinking strobe.
  ctx.fillStyle = "#ff3b30";
  circle(ctx, -306, -48, 7);
  ctx.fillStyle = "#2ecc71";
  circle(ctx, 306, -48, 7);
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    circle(ctx, 0, -116, 6);
  }

  // Fuselage: rounded body tapering to the tail.
  const body = ctx.createLinearGradient(0, -96, 0, 86);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(0.55, "#eef6fa");
  body.addColorStop(1, "#c7dde9");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.bezierCurveTo(58, -92, 74, -40, 70, 22);
  ctx.bezierCurveTo(66, 72, 38, 92, 0, 92);
  ctx.bezierCurveTo(-38, 92, -66, 72, -70, 22);
  ctx.bezierCurveTo(-74, -40, -58, -92, 0, -96);
  ctx.closePath(); ctx.fill();
  // Teal cheatline.
  ctx.fillStyle = "#12a3b4";
  ctx.beginPath();
  ctx.moveTo(-70, 26);
  ctx.quadraticCurveTo(0, 44, 70, 26);
  ctx.lineTo(66, 52);
  ctx.quadraticCurveTo(0, 70, -66, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-68, 54);
  ctx.quadraticCurveTo(0, 72, 68, 54);
  ctx.lineTo(64, 64);
  ctx.quadraticCurveTo(0, 82, -64, 64);
  ctx.closePath(); ctx.fill();

  // Fin rising behind the wing, coral with a white L.
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-13, -78); ctx.lineTo(-2, -142); ctx.lineTo(26, -136); ctx.lineTo(20, -74);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("L", 7, -96);

  // Cockpit glass and lit cabin windows.
  ctx.fillStyle = "#123c56";
  ctx.beginPath();
  ctx.ellipse(0, -62, 40, 24, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(150,225,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(-13, -70, 17, 9, -0.4, 0, TAU);
  ctx.fill();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath();
      ctx.ellipse(side * (52 - i * 3), -18 + i * 24, 9, 11, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#9fb6c4";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  // Registration on the rear fuselage.
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText("LAGOON-09", 0, 14);

  // Engine cowling and blurred propeller disc at the nose (top of frame).
  ctx.fillStyle = "#0e7d99";
  ctx.beginPath();
  ctx.ellipse(0, -96, 30, 15, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(20,50,70,0.35)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(0, -100, 96, 17, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = "rgba(20,50,70,0.55)";
  ctx.lineWidth = 6;
  const pa = t * 42;
  line(ctx, Math.cos(pa) * -92, -100 + Math.sin(pa) * -15, Math.cos(pa) * 92, -100 + Math.sin(pa) * 15);
  ctx.fillStyle = "#07304a";
  circle(ctx, 0, -100, 10);

  ctx.restore();
}

function drawSpray(ctx, W, H, s, t) {
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 60; i++) {
    const a = seeded(i, 7, 3) * TAU;
    const r = (1.4 - s.splash) * 190 * seeded(3, i, 9) + 30;
    const x = W / 2 + Math.cos(a) * r * 1.7;
    const y = H * 0.84 - Math.abs(Math.sin(a)) * r * 0.55;
    circle(ctx, x, y, 2 + seeded(i, 1, 1) * 5);
  }
}

// ---------- HUD ----------
function drawHud(ctx, W, H, s, t) {
  ctx.textBaseline = "middle";
  // Top bar: score, rings, combo, time.
  panel(ctx, 18, 16, 430, 58, 14);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillText(`SCORE ${s.score}`, 36, 46);
  ctx.font = "800 22px system-ui, sans-serif";
  ctx.fillStyle = "#8fe8ff";
  ctx.fillText(`RINGS ${Math.min(s.ring, 12)}/12`, 262, 46);
  panel(ctx, W - 330, 16, 312, 58, 14);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 28px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(fmtTime(s.time), W - 36, 46);
  ctx.textAlign = "left";
  ctx.fillStyle = s.combo >= 3 ? "#ffb03a" : "#8fe8ff";
  ctx.font = "900 26px system-ui, sans-serif";
  ctx.fillText(`COMBO x${s.combo}`, W - 312, 46);

  drawCompass(ctx, W, s);
  if (s.phase !== "title") drawBigReadouts(ctx, W, H, s);
  drawDash(ctx, W, H, s, t);
  if (s.phase !== "title") drawCourseProgress(ctx, W, H, s);
  drawTargetArrow(ctx, W, H, s, t);

  if (s.messageT > 0 && s.phase === "flying") {
    ctx.font = "900 40px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(4,42,66,0.75)";
    ctx.strokeText(s.message, W / 2, H * 0.285);
    ctx.fillStyle = s.stall ? "#ff5a4e" : "#ffffff";
    ctx.fillText(s.message, W / 2, H * 0.285);
  }
  if (s.wind > 0 && s.phase === "flying") {
    panel(ctx, 18, 88, 250, 40, 10);
    ctx.fillStyle = "#ffd166";
    ctx.font = "800 21px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`SEA BREEZE → ${Math.round(s.wind)} kt`, 34, 109);
  }
}

function drawCompass(ctx, W, s) {
  const w = 380, x = W / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 58, 14);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 8, y + 4, w - 16, 50);
  ctx.clip();
  ctx.textAlign = "center";
  for (let d = -45; d <= 45; d += 15) {
    const heading = ((Math.round((s.heading + d) / 15) * 15) % 360 + 360) % 360;
    const offset = ((heading - s.heading + 540) % 360) - 180;
    if (Math.abs(offset) > 48) continue;
    const px = W / 2 + offset * 3.4;
    const label = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" }[heading]
      || String(heading).padStart(3, "0");
    ctx.fillStyle = heading === 90 ? "#ffb03a" : "#ffffff";
    ctx.font = "900 24px system-ui, sans-serif";
    ctx.fillText(label, px, y + 30);
    ctx.fillRect(px - 1.5, y + 46, 3, 8);
  }
  ctx.restore();
  // Centre caret.
  ctx.fillStyle = "#ff5a4e";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 9, y + 2); ctx.lineTo(W / 2 + 9, y + 2); ctx.lineTo(W / 2, y + 15);
  ctx.closePath(); ctx.fill();
}

function drawBigReadouts(ctx, W, H, s) {
  // ALT / SPD stacked left, HDG right — the brief's three numbers, huge.
  const rows = [
    ["ALT", `${Math.max(0, Math.round(s.y * 4))}`, "ft"],
    ["SPD", `${Math.round(s.speed)}`, "kt"],
  ];
  rows.forEach(([label, value, unit], i) => {
    const y = 150 + i * 104;
    panel(ctx, 18, y, 196, 92, 14);
    ctx.fillStyle = "#8fe8ff";
    ctx.font = "900 21px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, 36, y + 24);
    ctx.fillStyle = label === "SPD" && s.stall ? "#ff5a4e" : "#ffffff";
    ctx.font = "900 46px system-ui, sans-serif";
    ctx.fillText(value, 36, y + 62);
    ctx.font = "800 20px system-ui, sans-serif";
    ctx.fillStyle = "#8fe8ff";
    ctx.fillText(unit, 150, y + 66);
  });
  panel(ctx, W - 214, 150, 196, 92, 14);
  ctx.fillStyle = "#8fe8ff";
  ctx.font = "900 21px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("HDG", W - 196, 174);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 46px system-ui, sans-serif";
  ctx.fillText(`${String(Math.round(s.heading) % 360).padStart(3, "0")}°`, W - 196, 212);
}

function drawDash(ctx, W, H, s, t) {
  // Lit instrument dash along the bottom: five round gauges.
  const gauges = [
    { label: "ALT", value: clamp01(s.y / 520), text: `${Math.max(0, Math.round(s.y * 4))}` },
    { label: "SPD", value: clamp01(s.speed / 170), text: `${Math.round(s.speed)}`, warn: s.stall },
    { label: "HORIZON", horizon: true },
    { label: "HDG", value: (s.heading % 360) / 360, text: `${String(Math.round(s.heading) % 360).padStart(3, "0")}°` },
    { label: "THR", value: s.throttle, text: `${Math.round(s.throttle * 100)}%` },
  ];
  const gw = 118, gap = 14;
  const total = gauges.length * gw + (gauges.length - 1) * gap;
  const x0 = W / 2 - total / 2, y0 = H - 132;
  panel(ctx, x0 - 16, y0 - 12, total + 32, 128, 18);
  gauges.forEach((g, i) => {
    const cx = x0 + i * (gw + gap) + gw / 2;
    const cy = y0 + 46;
    ctx.fillStyle = "#06283e";
    circle(ctx, cx, cy, 44);
    ctx.strokeStyle = g.warn && Math.floor(t * 4) % 2 ? "#ff5a4e" : "#2fb9d8";
    ctx.lineWidth = 3;
    circleStroke(ctx, cx, cy, 44);
    if (g.horizon) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 40, 0, TAU);
      ctx.clip();
      ctx.translate(cx, cy + s.pitch * 0.9);
      ctx.rotate((-s.roll * Math.PI) / 180);
      ctx.fillStyle = "#3fa7d6";
      ctx.fillRect(-46, -46, 92, 46);
      ctx.fillStyle = "#12a3b4";
      ctx.fillRect(-46, 0, 92, 46);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      line(ctx, -46, 0, 46, 0);
      ctx.restore();
      ctx.strokeStyle = "#ffb03a";
      ctx.lineWidth = 3.5;
      line(ctx, cx - 22, cy, cx - 7, cy);
      line(ctx, cx + 7, cy, cx + 22, cy);
      circle(ctx, cx, cy, 3.5);
    } else {
      // Arc from -220° to 40°, needle and value.
      ctx.strokeStyle = "rgba(143,232,255,0.35)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 33, Math.PI * 0.78, Math.PI * 2.22);
      ctx.stroke();
      ctx.strokeStyle = g.warn ? "#ff5a4e" : "#ffb03a";
      ctx.beginPath();
      ctx.arc(cx, cy, 33, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * g.value));
      ctx.stroke();
      const na = Math.PI * (0.78 + 1.44 * g.value);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3.5;
      line(ctx, cx, cy, cx + Math.cos(na) * 28, cy + Math.sin(na) * 28);
      ctx.fillStyle = "#ffffff";
      circle(ctx, cx, cy, 4.5);
      ctx.font = "900 19px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(g.text, cx, cy + 26);
    }
    ctx.fillStyle = "#8fe8ff";
    ctx.font = "900 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(g.label, cx, y0 + 104);
  });
}

function drawCourseProgress(ctx, W, H, s) {
  // Vertical course strip on the right: twelve ring dots and the strip.
  const x = W - 58, y0 = 290, y1 = H - 190;
  panel(ctx, x - 28, y0 - 34, 64, y1 - y0 + 78, 14);
  ctx.fillStyle = "#8fe8ff";
  ctx.font = "900 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("COURSE", x + 4, y0 - 16);
  for (let i = 0; i < 12; i++) {
    const y = y0 + (i / 12) * (y1 - y0);
    ctx.fillStyle = i < s.ring ? "#2ecc8f" : i === s.ring ? "#ffb03a" : "rgba(255,255,255,0.4)";
    circle(ctx, x + 4, y, i === s.ring ? 8 : 5.5);
  }
  const sy = y0 + (12 / 12) * (y1 - y0);
  ctx.fillStyle = s.ring >= 12 ? "#ffb03a" : "rgba(255,255,255,0.75)";
  ctx.font = "900 17px system-ui, sans-serif";
  ctx.fillText("09", x + 4, sy + 22);
}

function drawTargetArrow(ctx, W, H, s, t) {
  if (s.phase !== "flying") return;
  const target = s.ring < 12 ? ringAt(s.ring) : { x: 0, y: 60, z: COURSE.stripZ + 200 };
  const dz = Math.max(40, target.z - s.z);
  const bearing = (Math.atan2(target.x - s.x, dz) * 180) / Math.PI; // deg off course
  const rel = bearing - (((s.heading - 90 + 540) % 360) - 180);
  const dist = Math.round(Math.hypot(target.x - s.x, target.z - s.z) / 10) * 10;
  const cx = W / 2, cy = 128;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rel * Math.PI) / 180);
  ctx.fillStyle = "#ffb03a";
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(13, 12); ctx.lineTo(0, 4); ctx.lineTo(-13, 12);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 21px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(4,42,66,0.7)";
  const label = s.ring < 12 ? `RING ${s.ring + 1} · ${dist} m` : `RUNWAY 09 · ${dist} m`;
  ctx.strokeText(label, cx, cy + 34);
  ctx.fillText(label, cx, cy + 34);
}

function drawTitle(ctx, W, H, s) {
  // Title card on the left; the lagoon and plane stay visible behind it.
  panel(ctx, 44, 96, 560, 482, 22);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffb03a";
  ctx.font = "900 25px system-ui, sans-serif";
  ctx.fillText("TURQUOISE ARCHIPELAGO · 12 CORAL RINGS", 76, 140);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 64px system-ui, sans-serif";
  ctx.fillText("LAGOON", 74, 198);
  ctx.fillText("LANTERN RUN", 74, 260);
  ctx.font = "600 23px system-ui, sans-serif";
  ctx.fillStyle = "#d8f4ff";
  const lines = [
    "Thread every glowing ring over the islands,",
    "then land the seaplane on Runway 09.",
    "",
    "W/S pitch · A/D bank & turn · Q/E rudder",
    "Mouse steers like a stick",
    "Shift/Ctrl throttle · Space boost · B brake",
    "P pause · R restart",
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, 76, 312 + i * 30));
  // Pulsing start button.
  const pulse = 0.85 + Math.sin(performance.now() / 280) * 0.15;
  ctx.fillStyle = `rgba(255,90,78,${pulse})`;
  roundRect(ctx, 76, 512, 300, 52, 16);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 27px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("▶  TAKE OFF (Enter)", 226, 539);
}

function drawFinish(ctx, W, H, s) {
  panel(ctx, W / 2 - 330, 120, 660, 330, 22);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffb03a";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.fillText("✦ LANDED ON RUNWAY 09 ✦", W / 2, 176);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 84px system-ui, sans-serif";
  ctx.fillText(`GRADE ${s.grade}`, W / 2, 258);
  ctx.font = "800 32px system-ui, sans-serif";
  ctx.fillText(`SCORE ${s.score}`, W / 2, 322);
  ctx.font = "600 24px system-ui, sans-serif";
  ctx.fillStyle = "#d8f4ff";
  ctx.fillText(`Rings ${Math.min(s.ring, 12)}/12 · Best combo x${s.bestCombo} · ${fmtTime(s.time)}`, W / 2, 368);
  ctx.fillText("Press R or Enter to fly again", W / 2, 412);
}

function overlay(ctx, W, H, title, sub) {
  ctx.fillStyle = "rgba(4,42,66,0.45)";
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, H / 2 - 110, 720, 200, 22);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 54px system-ui, sans-serif";
  ctx.fillText(title, W / 2, H / 2 - 28);
  ctx.font = "600 25px system-ui, sans-serif";
  ctx.fillStyle = "#d8f4ff";
  ctx.fillText(sub, W / 2, H / 2 + 34);
}

// ---------- small helpers ----------
function panel(ctx, x, y, w, h, r) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = "rgba(143,232,255,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  ctx.fill();
}
function circleStroke(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  ctx.stroke();
}
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  ctx.fill();
}
function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
function poly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fill();
}
function seeded(a, b, c) {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
