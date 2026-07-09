export class Input {
  constructor(audio) {
    this.audio = audio;
    this.move = { x: 0, y: 0 };
    this.keys = new Set();
    this.passPressed = false;
    this.shootHeld = false;
    this.shootReleased = false;
    this.sprint = false;
    this.joyId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.joy = { x: 0, y: 0 };
    this.buttons = { pass: null, shoot: null, sprint: null };
    this.charge = 0;
    this.bind();
  }
  bind() {
    const unlock = () => this.audio.unlock();
    addEventListener("pointerdown", unlock, { once: true });
    addEventListener("keydown", e => { unlock(); this.key(e, true); });
    addEventListener("keyup", e => this.key(e, false));
    document.querySelectorAll("button").forEach(b => b.addEventListener("click", unlock));
    const layer = document.getElementById("touch");
    layer.addEventListener("touchstart", e => this.touch(e, "start"), { passive: false });
    layer.addEventListener("touchmove", e => this.touch(e, "move"), { passive: false });
    layer.addEventListener("touchend", e => this.touch(e, "end"), { passive: false });
    layer.addEventListener("touchcancel", e => this.touch(e, "end"), { passive: false });
  }
  key(e, down) {
    const k = e.key.toLowerCase();
    if (["arrowup","arrowdown","arrowleft","arrowright"," ","shift","x","c","w","a","s","d","enter"].includes(k)) e.preventDefault();
    if (down) this.keys.add(k); else this.keys.delete(k);
    if (down && k === "x") this.passPressed = true;
    if (k === "c") { if (!down && this.shootHeld) this.shootReleased = true; this.shootHeld = down; }
    this.sprint = this.keys.has("shift");
  }
  touch(e, type) {
    e.preventDefault();
    const stick = document.getElementById("stick");
    const knob = stick.firstElementChild;
    const changed = Array.from(e.changedTouches);
    if (type === "start") {
      for (const t of changed) {
        const el = document.elementFromPoint(t.clientX, t.clientY);
        if (el?.closest("#passBtn")) { this.buttons.pass = t.identifier; this.passPressed = true; continue; }
        if (el?.closest("#shootBtn")) { this.buttons.shoot = t.identifier; this.shootHeld = true; continue; }
        if (el?.closest("#sprintBtn")) { this.buttons.sprint = t.identifier; this.sprint = true; continue; }
        if (t.clientX < innerWidth * 0.58 && this.joyId == null) {
          this.joyId = t.identifier; this.joyOrigin.x = t.clientX; this.joyOrigin.y = t.clientY;
          stick.style.left = `${t.clientX}px`; stick.style.top = `${t.clientY}px`; stick.classList.remove("hidden");
        }
      }
    }
    for (const t of changed) {
      if (t.identifier === this.joyId && type !== "end") {
        const dx = t.clientX - this.joyOrigin.x, dy = t.clientY - this.joyOrigin.y;
        const d = Math.hypot(dx, dy), m = Math.min(44, d), a = Math.atan2(dy, dx);
        const out = d < 10 ? 0 : Math.min(1, (d - 10) / 58);
        this.joy.x = Math.cos(a) * out; this.joy.y = Math.sin(a) * out;
        knob.style.transform = `translate(${Math.cos(a) * m}px,${Math.sin(a) * m}px)`;
      }
    }
    if (type === "end") {
      for (const t of changed) {
        if (t.identifier === this.joyId) { this.joyId = null; this.joy.x = this.joy.y = 0; stick.classList.add("hidden"); knob.style.transform = ""; }
        if (t.identifier === this.buttons.pass) this.buttons.pass = null;
        if (t.identifier === this.buttons.shoot) { this.buttons.shoot = null; this.shootReleased = true; this.shootHeld = false; }
        if (t.identifier === this.buttons.sprint) { this.buttons.sprint = null; this.sprint = false; }
      }
    }
  }
  frame(dt) {
    let x = this.joy.x, y = this.joy.y;
    if (this.keys.has("a") || this.keys.has("arrowleft")) x -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) x += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) y -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) y += 1;
    const l = Math.hypot(x, y) || 1;
    this.move.x += (x / l - this.move.x) * Math.min(1, dt * 14);
    this.move.y += (y / l - this.move.y) * Math.min(1, dt * 14);
    if (!x && !y) { this.move.x *= 0.75; this.move.y *= 0.75; }
    if (this.shootHeld) this.charge = Math.min(1, this.charge + dt * 0.9);
    document.getElementById("shootBtn").style.setProperty("--charge", this.charge);
  }
  consumePass() { const v = this.passPressed; this.passPressed = false; return v; }
  consumeShot() { const v = this.shootReleased; this.shootReleased = false; return v; }
}
