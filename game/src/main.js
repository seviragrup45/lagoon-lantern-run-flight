// Lagoon Lantern Run — game loop, phases and screenshot states.
// ?shot=cover|bank|finish|title poses the real game state for screenshots;
// those are the same states a player reaches, frozen for the camera.

import { newRun, step, ringAt } from "./world.js";
import { draw } from "./render.js";
import { makeInput } from "./input.js";
import { COURSE } from "./config.js";

const canvas = document.getElementById("game");
const status = document.getElementById("status");
const ctx = canvas.getContext("2d");

let state = newRun();
const shot = new URLSearchParams(location.search).get("shot");
if (shot) poseShot(shot);

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener("resize", resize);
resize();

const input = makeInput(canvas, {
  onConfirm() {
    if (state.phase === "title" || state.phase === "crashed" || state.phase === "finished") start();
  },
  onPause() {
    if (state.phase === "flying") state.phase = "paused";
    else if (state.phase === "paused") state.phase = "flying";
  },
  onRestart() {
    start();
  },
});

function start() {
  state = newRun();
  state.phase = "flying";
  state.message = "Thread the coral rings!";
  state.messageT = 2;
  announce();
}

function announce() {
  status.textContent =
    `Lagoon Lantern Run. Phase ${state.phase}. Rings ${Math.min(state.ring, 12)} of 12. ` +
    `Score ${state.score}. Altitude ${Math.max(0, Math.round(state.y * 4))} feet, ` +
    `speed ${Math.round(state.speed)} knots, heading ${Math.round(state.heading)} degrees.`;
}

let last = performance.now();
let announceT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    step(state, input.read(), dt);
    announceT -= dt;
    if (announceT <= 0) { announce(); announceT = 1.2; }
  }
  draw(ctx, canvas.width, canvas.height, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();

// Screenshot poses: real positions on the real course, mid-flight values.
function poseShot(name) {
  const s = state;
  if (name === "title") {
    s.phase = "title";
    const ring = ringAt(0);
    s.x = ring.x - 30; s.y = ring.y - 18; s.z = ring.z - 520;
    s.speed = 104; s.heading = 90; s.roll = -6; s.pitch = 3;
  } else if (name === "cover") {
    // Ring 5 huge ahead, lighthouse island to the left, harbour right.
    s.phase = "flying";
    const ring = ringAt(4);
    s.ring = 4; s.score = 2840; s.combo = 4; s.bestCombo = 4; s.time = 31.4;
    s.x = ring.x + 26; s.y = ring.y - 36; s.z = ring.z - 660;
    s.speed = 118; s.heading = 88; s.roll = -14; s.pitch = 6; s.throttle = 0.74;
    s.message = "RING 4 +812"; s.messageT = 2;
  } else if (name === "bank") {
    // Hard bank toward ring 8 over the harbour island, breeze up.
    s.phase = "flying";
    const ring = ringAt(7);
    s.ring = 7; s.score = 5310; s.combo = 6; s.bestCombo = 7; s.time = 52.8;
    s.x = ring.x - 150; s.y = ring.y + 30; s.z = ring.z - 780;
    s.speed = 126; s.heading = 104; s.roll = 38; s.pitch = -4; s.throttle = 0.8;
    s.wind = 5.6;
    s.message = "DEAD CENTRE +968"; s.messageT = 2;
  } else if (name === "finish") {
    // Aligned with Runway 09 on final approach, strip lights ahead.
    s.phase = "flying";
    s.ring = 12; s.score = 7820; s.combo = 9; s.bestCombo = 11; s.time = 74.2;
    s.x = 98; s.y = 108; s.z = COURSE.stripZ - 640;
    s.speed = 84; s.heading = 97; s.roll = -7; s.pitch = -5; s.throttle = 0.34;
    s.message = "ALL RINGS DONE — land on Runway 09!"; s.messageT = 3;
  }
}
