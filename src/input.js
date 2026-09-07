export class Input {
  constructor(portrait, active) {
    this.portrait = portrait;
    this.active = active;
    this.keys = new Set();
    this.reset();
    addEventListener("keydown", (e) => {
      if (!active() || e.target.matches("button,select,input")) return;
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          " ",
          "Shift",
        ].includes(e.key)
      )
        e.preventDefault();
      this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === "KeyX" || e.code === "Space") this.pass = true;
      if (e.code === "KeyC") this.charging = true;
    });
    addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (e.code === "KeyC" && this.charging) {
        this.shot = this.charge;
        this.charging = false;
      }
    });
    const joy = document.querySelector("#joystick"),
      stick = document.querySelector("#stick");
    const move = (e) => {
      const r = joy.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / 34,
        y = (e.clientY - r.top - r.height / 2) / 34;
      const d = Math.max(1, Math.hypot(x, y));
      this.joy = { x: x / d, y: y / d };
      stick.style.transform = `translate(${(x / d) * 28}px,${(y / d) * 28}px)`;
    };
    joy.addEventListener("pointerdown", (e) => {
      if (!active() || this.joyId != null) return;
      e.preventDefault();
      joy.setPointerCapture(e.pointerId);
      this.joyId = e.pointerId;
      move(e);
    });
    joy.addEventListener("pointermove", (e) => {
      if (e.pointerId === this.joyId) move(e);
    });
    const end = (e) => {
      if (e.pointerId !== this.joyId) return;
      this.joyId = null;
      this.joy = { x: 0, y: 0 };
      stick.style.transform = "";
    };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
      joy.addEventListener(type, end);
    this.bind(
      "pass",
      () => {
        this.pass = true;
      },
      () => {},
    );
    this.bind(
      "shoot",
      () => {
        this.charging = true;
        this.charge = 0;
      },
      (cancel) => {
        if (this.charging && !cancel) this.shot = this.charge;
        this.charging = false;
      },
    );
    this.bind(
      "sprint",
      () => {
        this.sprint = true;
      },
      () => {
        this.sprint = false;
      },
    );
    addEventListener("blur", () => this.reset());
  }
  bind(id, down, up) {
    const b = document.getElementById(id);
    let pointer = null;
    b.addEventListener("pointerdown", (e) => {
      if (!this.active() || pointer != null) return;
      e.preventDefault();
      pointer = e.pointerId;
      b.setPointerCapture(pointer);
      b.classList.add("active");
      down();
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      b.addEventListener(type, (e) => {
        if (pointer !== e.pointerId) return;
        pointer = null;
        b.classList.remove("active");
        up(type !== "pointerup");
      });
    }
  }
  reset() {
    this.keys?.clear();
    this.joy = { x: 0, y: 0 };
    this.joyId = null;
    this.pass = false;
    this.shot = null;
    this.charging = false;
    this.charge = 0;
    this.sprint = false;
    document
      .querySelectorAll(".action.active")
      .forEach((b) => b.classList.remove("active"));
    const stick = document.getElementById("stick");
    if (stick) stick.style.transform = "";
  }
  frame(dt) {
    if (this.charging) this.charge = Math.min(1, this.charge + dt / 0.8);
    let x =
        this.joy.x +
        (this.keys.has("KeyD") || this.keys.has("ArrowRight") ? 1 : 0) -
        (this.keys.has("KeyA") || this.keys.has("ArrowLeft") ? 1 : 0),
      y =
        this.joy.y +
        (this.keys.has("KeyS") || this.keys.has("ArrowDown") ? 1 : 0) -
        (this.keys.has("KeyW") || this.keys.has("ArrowUp") ? 1 : 0);
    if (this.portrait()) {
      const sx = x;
      x = -y;
      y = sx;
    }
    const result = {
      x,
      y,
      pass: this.pass,
      shot: this.shot,
      sprint:
        this.sprint ||
        this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight"),
    };
    this.pass = false;
    this.shot = null;
    if (!this.charging) this.charge = 0;
    return result;
  }
}
