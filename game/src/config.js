// Lagoon Lantern Run — course data. One seaplane, twelve coral rings over a
// turquoise archipelago, then a landing on the island strip, Runway 09.
// Everything is plain data so the physics in world.js can be tested headless.

export const COURSE = {
  name: "Lagoon Lantern Run",
  strip: "RUNWAY 09",
  // Ring i sits at z = firstZ + i * gap; x/y wander so the pilot must
  // bank and climb, and the radius shrinks as the sea breeze rises.
  firstZ: 420,
  gap: 430,
  rings: [
    { x: 0, y: 150, r: 62 },
    { x: -90, y: 185, r: 60 },
    { x: 80, y: 140, r: 58 },
    { x: 150, y: 210, r: 56 },
    { x: -40, y: 245, r: 54 },
    { x: -170, y: 190, r: 52 },
    { x: -60, y: 130, r: 50 },
    { x: 110, y: 175, r: 48 },
    { x: 190, y: 235, r: 46 },
    { x: 40, y: 265, r: 44 },
    { x: -130, y: 205, r: 42 },
    { x: 0, y: 160, r: 40 },
  ],
  // The island strip begins just past the last ring, dead ahead at x = 0.
  stripZ: 420 + 12 * 430 + 260,
  stripLength: 1250,
  stripHalfWidth: 46,
};

export const LIMITS = {
  minSpeed: 38, // knots; below this the wing stalls
  maxSpeed: 168,
  cruiseSpeed: 104,
  ceiling: 520, // feet, soft
  seaLevel: 0,
  maxRoll: 52, // degrees of bank
  maxPitch: 26,
};

// Recognisable terrain: sand islands with palm crowns, one striped
// lighthouse, a harbour of little roofs, sailboats with empty decks and
// reef shallows. Positions are world units; z runs along the course.
export const ISLANDS = [
  { x: -420, z: 300, r: 300, palms: 7, kind: "sand" },
  { x: 520, z: 760, r: 360, palms: 9, kind: "green" },
  { x: -560, z: 1250, r: 330, palms: 8, kind: "green" },
  { x: 430, z: 1720, r: 270, palms: 6, kind: "sand" },
  { x: -380, z: 2150, r: 300, palms: 10, kind: "lighthouse" },
  { x: 610, z: 2620, r: 420, palms: 11, kind: "harbour" },
  { x: -640, z: 3120, r: 390, palms: 9, kind: "green" },
  { x: 480, z: 3560, r: 300, palms: 7, kind: "sand" },
  { x: -460, z: 4020, r: 340, palms: 10, kind: "green" },
  { x: 560, z: 4480, r: 330, palms: 8, kind: "harbour" },
  { x: -520, z: 4960, r: 360, palms: 9, kind: "sand" },
  { x: 0, z: COURSE.stripZ + 420, r: 620, palms: 12, kind: "strip" },
  { x: -900, z: 900, r: 520, palms: 6, kind: "green" },
  { x: 980, z: 2100, r: 560, palms: 6, kind: "green" },
  { x: -1020, z: 3400, r: 600, palms: 7, kind: "sand" },
  { x: 1040, z: 4700, r: 580, palms: 7, kind: "green" },
];

export const BOATS = [
  { x: -210, z: 980, hue: "#ffffff" },
  { x: 260, z: 1980, hue: "#ffd166" },
  { x: -300, z: 2880, hue: "#ffffff" },
  { x: 330, z: 3820, hue: "#ff8fa3" },
  { x: -240, z: 4720, hue: "#ffffff" },
];

export const PALETTE = {
  skyTop: "#2f9fd8",
  skyMid: "#7fd4f2",
  skyLow: "#dff7ff",
  seaDeep: "#0b6e8c",
  seaMid: "#12a3b4",
  seaShallow: "#5fe0cf",
  sand: "#f6dfae",
  sandEdge: "#eec987",
  green: "#2e9e62",
  greenDark: "#1d7a4a",
  coral: "#ff5a4e",
  coralGlow: "#ffb03a",
  ink: "#07304a",
  panel: "rgba(4,42,66,0.82)",
  cream: "#fff8ea",
};
