// Flight model and scoring for Lagoon Lantern Run. Pure logic, no DOM:
// the same step() runs in the browser and in the headless autopilot test.

import { COURSE, LIMITS } from "./config.js";

export function ringAt(i) {
  const r = COURSE.rings[i];
  return { x: r.x, y: r.y, r: r.r, z: COURSE.firstZ + i * COURSE.gap };
}

export function newRun() {
  return {
    phase: "title", // title | flying | paused | crashed | finished
    x: 0, y: 165, z: 0,
    heading: 90, // degrees, 90 = east along the course
    pitch: 0, roll: 0,
    speed: LIMITS.cruiseSpeed,
    throttle: 0.62,
    vy: 0,
    ring: 0, // next ring index
    score: 0, combo: 0, bestCombo: 0,
    time: 0,
    message: "", messageT: 0,
    stall: false,
    wind: 0, // knots of sea breeze pushing sideways, grows late
    splash: 0, // spray particles timer after a water touch
    grade: "",
    events: [],
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// input: { pitch:-1..1, roll:-1..1, yaw:-1..1, throttle:-1..1, boost, brake }
export function step(s, input, dt) {
  if (s.phase !== "flying") return s;
  s.time += dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.splash > 0) s.splash -= dt;

  // --- attitude: stick eases toward the commanded bank and pitch ---
  const targetRoll = clamp(input.roll, -1, 1) * LIMITS.maxRoll;
  const targetPitch = clamp(input.pitch, -1, 1) * LIMITS.maxPitch;
  s.roll += (targetRoll - s.roll) * Math.min(1, dt * 3.4);
  s.pitch += (targetPitch - s.pitch) * Math.min(1, dt * 2.8);

  // Bank turns the nose; rudder adds a little direct yaw.
  s.heading += (s.roll * 0.78 + clamp(input.yaw, -1, 1) * 14) * dt;
  if (s.heading >= 360) s.heading -= 360;
  if (s.heading < 0) s.heading += 360;

  // --- throttle, boost and brake drive airspeed; pitch trades speed ---
  s.throttle = clamp(s.throttle + clamp(input.throttle, -1, 1) * dt * 0.55, 0, 1);
  let targetSpeed = 46 + s.throttle * 96 - s.pitch * 1.15;
  if (input.boost) targetSpeed += 34;
  if (input.brake) targetSpeed -= 42;
  s.speed += (targetSpeed - s.speed) * Math.min(1, dt * 0.9);
  s.speed = clamp(s.speed, 24, LIMITS.maxSpeed);

  // --- stall: too slow and the nose drops until speed returns ---
  s.stall = s.speed < LIMITS.minSpeed + 6;
  if (s.stall) {
    s.pitch += (-16 - s.pitch) * Math.min(1, dt * 5.5);
    if (s.messageT <= 0) say(s, "STALL — nose down, add throttle!", 1.2);
  }

  // --- motion: forward along heading, climb from pitch and speed ---
  const hRad = ((s.heading - 90) * Math.PI) / 180; // 0 when on course
  const forward = s.speed * 1.62; // world units per second
  s.wind = s.ring >= 6 ? 4 + (s.ring - 6) * 1.6 : 0;
  s.x += Math.sin(hRad) * forward * dt + s.wind * dt * 0.85;
  s.z += Math.cos(hRad) * forward * dt;
  const lift = (s.speed - 52) / 52; // 0 at stall-ish, ~1 at cruise
  s.vy = Math.sin((s.pitch * Math.PI) / 180) * forward * 0.62 + (lift - 0.55) * 26;
  if (s.y > LIMITS.ceiling) s.vy = Math.min(s.vy, 0);
  s.y += s.vy * dt;

  // --- rings: crossing the ring plane inside the hoop scores ---
  if (s.ring < COURSE.rings.length) {
    const ring = ringAt(s.ring);
    if (s.z >= ring.z) {
      const dx = s.x - ring.x, dy = s.y - ring.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= ring.r) {
        const centre = 1 - dist / ring.r; // 1 = dead centre
        s.combo += 1;
        s.bestCombo = Math.max(s.bestCombo, s.combo);
        const points = Math.round((300 + centre * 500) * (1 + s.combo * 0.12));
        s.score += points;
        say(s, centre > 0.72 ? `DEAD CENTRE +${points}` : `RING ${s.ring + 1} +${points}`, 1.6);
        s.events.push({ type: "ring", index: s.ring, points, centre });
      } else {
        s.combo = 0;
        say(s, `MISSED RING ${s.ring + 1} — combo lost`, 1.8);
        s.events.push({ type: "miss", index: s.ring });
      }
      s.ring += 1;
      if (s.ring === COURSE.rings.length) say(s, "ALL RINGS DONE — land on Runway 09!", 2.6);
      else if (s.ring === 6) say(s, "Sea breeze rising — mind the drift!", 2.2);
    }
  }

  // --- ground, sea and the island strip ---
  const onStrip =
    s.z >= COURSE.stripZ && s.z <= COURSE.stripZ + COURSE.stripLength &&
    Math.abs(s.x) <= COURSE.stripHalfWidth;
  if (s.y <= 4) {
    s.y = 4;
    const gentle = s.vy > -46 && Math.abs(s.roll) < 16;
    const aligned = Math.abs(((s.heading - 90 + 540) % 360) - 180) < 24;
    if (s.ring >= COURSE.rings.length && onStrip && gentle && aligned && s.speed < 118) {
      const landing = Math.round(900 + Math.max(0, 118 - s.speed) * 9 + Math.max(0, 40 - Math.abs(s.x)) * 8);
      const timeBonus = Math.max(0, Math.round(2400 - s.time * 22));
      s.score += landing + timeBonus;
      s.phase = "finished";
      s.grade = s.score >= 13800 ? "S" : s.score >= 11200 ? "A" : s.score >= 8200 ? "B" : "C";
      say(s, `TOUCHDOWN +${landing} · time bonus +${timeBonus}`, 4);
      s.events.push({ type: "land", landing, timeBonus });
    } else if (!onStrip && gentle && s.speed < 86 && s.ring < COURSE.rings.length) {
      // A seaplane can kiss the lagoon and climb away again — once forgiving.
      s.splash = 1.4;
      s.y = 26;
      s.pitch = 9;
      s.score = Math.max(0, s.score - 150);
      say(s, "Lagoon splash! −150 — climb away!", 1.8);
      s.events.push({ type: "splash" });
    } else {
      s.phase = "crashed";
      say(s, onStrip ? "Hard arrival on the strip." : "Down in the lagoon.", 4);
      s.events.push({ type: "crash" });
    }
  }
  // Flying far past the strip without landing ends the run too.
  if (s.phase === "flying" && s.z > COURSE.stripZ + COURSE.stripLength + 700) {
    s.phase = "crashed";
    say(s, "You overshot the island strip.", 4);
    s.events.push({ type: "overshoot" });
  }
  return s;
}

function say(s, text, seconds) {
  s.message = text;
  s.messageT = seconds;
}

// A simple autopilot used by the headless test: aim at the next ring,
// then at the strip threshold, managing speed for the landing.
export function autopilot(s) {
  const target = s.ring < COURSE.rings.length
    ? ringAt(s.ring)
    : { x: 0, y: 60, z: COURSE.stripZ + 520 };
  const dz = Math.max(60, target.z - s.z);
  const wantHeading = 90 + (Math.atan2(target.x - s.x, dz) * 180) / Math.PI;
  let dh = ((wantHeading - s.heading + 540) % 360) - 180;
  const roll = clamp(dh / 15, -1, 1);
  const wantY = s.ring < COURSE.rings.length ? target.y : Math.max(6, Math.min(220, (COURSE.stripZ + 430 - s.z) * 0.21));
  const pitch = clamp((wantY - s.y) / 55 - s.vy / 160, -1, 1);
  const landing = s.ring >= COURSE.rings.length;
  return {
    pitch, roll, yaw: 0,
    throttle: landing ? (s.speed > 84 ? -0.8 : s.speed < 72 ? 0.7 : 0) : s.speed < 112 ? 0.6 : -0.2,
    boost: false,
    brake: landing && s.speed > 96 && s.z > COURSE.stripZ - 700,
  };
}
