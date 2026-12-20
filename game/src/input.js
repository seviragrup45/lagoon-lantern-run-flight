// Keyboard and mouse input for Lagoon Lantern Run.
// W/S or arrows pitch, A/D bank and turn, Q/E rudder, Shift/Ctrl throttle,
// Space boost, B air brake. The mouse steers like a stick: pointer above
// centre climbs, pointer sideways banks.

export function makeInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { active: false, x: 0, y: 0 };

  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    keys.add(k);
    if (k === "enter") hooks.onConfirm();
    if (k === "p" || k === "escape") hooks.onPause();
    if (k === "r") hooks.onRestart();
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointermove", (e) => {
    mouse.active = true;
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  });
  canvas.addEventListener("pointerleave", () => { mouse.active = false; });
  canvas.addEventListener("pointerdown", () => hooks.onConfirm());

  const has = (...ks) => ks.some((k) => keys.has(k));

  return {
    read() {
      let pitch = (has("w", "arrowup") ? 1 : 0) - (has("s", "arrowdown") ? 1 : 0);
      let roll = (has("d", "arrowright") ? 1 : 0) - (has("a", "arrowleft") ? 1 : 0);
      // Mouse fills in only where the keyboard is silent, with a dead zone.
      if (mouse.active && pitch === 0 && Math.abs(mouse.y) > 0.14) {
        pitch = Math.max(-1, Math.min(1, -mouse.y * 1.5));
      }
      if (mouse.active && roll === 0 && Math.abs(mouse.x) > 0.14) {
        roll = Math.max(-1, Math.min(1, mouse.x * 1.6));
      }
      return {
        pitch,
        roll,
        yaw: (has("e") ? 1 : 0) - (has("q") ? 1 : 0),
        throttle: (has("shift") ? 1 : 0) - (has("control") ? 1 : 0),
        boost: has(" "),
        brake: has("b"),
      };
    },
  };
}
