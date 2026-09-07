export const PITCH = { w: 1000, h: 620, goal: 138 };
export const ROUNDS = [
  {
    code: "NED",
    name: "Netherlands",
    stage: "QUARTER-FINAL",
    color: "#f28d35",
    sprite: 2,
  },
  {
    code: "FRA",
    name: "France",
    stage: "SEMI-FINAL",
    color: "#5085e9",
    sprite: 3,
  },
  {
    code: "ARG",
    name: "Argentina",
    stage: "FINAL",
    color: "#9cd9ef",
    sprite: 4,
  },
];
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const moveToward = (p, x, y, speed) => {
  const d = Math.hypot(x - p.x, y - p.y);
  p.vx = d > 5 ? ((x - p.x) / d) * speed : 0;
  p.vy = d > 5 ? ((y - p.y) / d) * speed : 0;
};

/** Simulation has no DOM, timers, or rendering. All time uses fixed seconds. */
export class Game {
  constructor() {
    this.state = "menu";
    this.events = [];
    this.mode = "quick";
    this.round = 0;
    this.elapsed = 0;
    this.score = [0, 0];
    this.setup();
  }
  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }
  setup() {
    const make = (team, number, x, y, keeper = false) => ({
      team,
      number,
      x,
      y,
      homeX: x,
      homeY: y,
      vx: 0,
      vy: 0,
      keeper,
      cooldown: 0,
      stamina: 1,
      face: team ? -1 : 1,
    });
    this.players = [
      make(0, 19, 430, 310),
      make(0, 8, 360, 140),
      make(0, 10, 365, 480),
      make(0, 6, 220, 310),
      make(0, 1, 42, 310, true),
      make(1, 9, 620, 310),
      make(1, 11, 690, 145),
      make(1, 7, 690, 475),
      make(1, 5, 810, 310),
      make(1, 1, 958, 310, true),
    ];
    if (this.mode === "training")
      this.players = this.players.filter((p) => p.team === 0 || p.keeper);
    this.hero = this.players[0];
    this.ball = { x: 450, y: 310, vx: 0, vy: 0, z: 0, vz: 0 };
    this.carrier = this.hero;
    this.lastKicker = null;
    this.grace = 0;
  }
  start(mode = "quick", round = 0, difficulty = "club") {
    this.mode = mode;
    this.round = clamp(round, 0, 2);
    this.difficulty = difficulty;
    this.score = [0, 0];
    this.elapsed = 0;
    this.half = 1;
    this.sudden = false;
    this.stats = { shots: 0, passes: 0, tackles: 0 };
    this.events = [];
    this.setup();
    this.state = "kickoff";
    this.delay = 1.6;
    this.message = "YOUR MOMENT";
    this.emit("whistle");
  }
  kickoff(team) {
    this.setup();
    this.carrier = team
      ? this.players.find((p) => p.team === 1 && !p.keeper) || this.hero
      : this.hero;
    this.carrier.x = team ? 520 : 480;
    this.carrier.y = 310;
    this.syncBall();
  }
  syncBall() {
    const p = this.carrier;
    if (p) {
      this.ball.x = p.x + p.face * 16;
      this.ball.y = p.y + 4;
      this.ball.z = 0;
      this.ball.vx = 0;
      this.ball.vy = 0;
    }
  }
  pause() {
    if (["playing", "kickoff", "goal", "halftime"].includes(this.state)) {
      this.previousState = this.state;
      this.state = "paused";
      return true;
    }
    return false;
  }
  resume() {
    if (this.state === "paused") this.state = this.previousState;
  }
  step(dt, input = {}) {
    if (["menu", "paused", "ended"].includes(this.state)) return;
    if (this.state !== "playing") {
      this.delay -= dt;
      if (this.delay <= 0) {
        if (this.state === "goal" && this.sudden && this.mode !== "training") {
          this.finish();
          return;
        }
        if (this.state === "goal") this.kickoff(this.nextKickoff);
        if (this.state === "halftime") this.kickoff(1);
        this.state = "playing";
      }
      return;
    }
    if (this.mode !== "training") {
      this.elapsed += dt;
      if (this.elapsed >= 45 && this.half === 1) {
        this.half = 2;
        this.state = "halftime";
        this.message = "HALF TIME";
        this.delay = 2;
        this.emit("whistle");
        return;
      }
      if (this.elapsed >= 90 && !this.sudden) {
        if (this.score[0] !== this.score[1]) {
          this.finish();
          return;
        }
        this.sudden = true;
        this.emit("sudden");
      }
    }
    this.grace = Math.max(0, this.grace - dt);
    for (const p of this.players) p.cooldown = Math.max(0, p.cooldown - dt);
    const h = this.hero,
      mx = input.x || 0,
      my = input.y || 0,
      len = Math.max(1, Math.hypot(mx, my));
    const sprint =
      !!input.sprint && h.stamina > 0.08 && Math.hypot(mx, my) > 0.1;
    h.stamina = clamp(h.stamina + (sprint ? -0.3 : 0.19) * dt, 0, 1);
    h.vx = (mx / len) * (sprint ? 244 : 174);
    h.vy = (my / len) * (sprint ? 244 : 174);
    if (input.pass) {
      if (this.carrier === h) this.pass(h, this.bestMate());
      else if (this.carrier?.team === 0) this.pass(this.carrier, h);
      else this.tackle();
    }
    if (input.shot != null && this.carrier === h) this.shoot(h, input.shot, my);
    this.ai(dt);
    for (const p of this.players) {
      p.x = clamp(p.x + p.vx * dt, 18, 982);
      p.y = clamp(p.y + p.vy * dt, 20, 600);
      if (Math.abs(p.vx) > 4) p.face = Math.sign(p.vx);
    }
    this.physics(dt);
  }
  bestMate() {
    return this.players
      .filter((p) => p.team === 0 && p !== this.hero && !p.keeper)
      .sort(
        (a, b) =>
          b.x -
          distance(b, this.hero) * 0.45 -
          (a.x - distance(a, this.hero) * 0.45),
      )[0];
  }
  ai(dt) {
    const speed = (this.difficulty === "rookie" ? 106 : 128) + this.round * 9;
    const nearest = [0, 1].map(
      (t) =>
        this.players
          .filter((p) => p.team === t && !p.keeper && p !== this.hero)
          .sort(
            (a, b) =>
              distance(a, this.carrier || this.ball) -
              distance(b, this.carrier || this.ball),
          )[0],
    );
    for (const p of this.players) {
      if (p === this.hero) continue;
      const dir = p.team ? -1 : 1;
      if (p.keeper) {
        const targetY = clamp(this.ball.y, 242, 378);
        moveToward(p, p.homeX, targetY, this.sudden ? 70 : 105);
        if (this.carrier === p && p.cooldown <= 0) {
          const target = this.players.find(
            (q) => q.team === p.team && !q.keeper,
          );
          this.pass(p, target);
        }
        continue;
      }
      if (this.carrier === p) {
        if (p.team === 0) {
          moveToward(
            p,
            Math.min(835, p.x + 100),
            310 + (p.number === 8 ? -95 : 95),
            135,
          );
          if (p.cooldown <= 0) this.pass(p, this.hero);
        } else {
          moveToward(p, 70, 310 + (p.number % 2 ? 48 : -48), speed * 0.86);
          if (p.x < 360 && p.cooldown <= 0)
            this.shoot(p, 0.62, p.number % 2 ? 0.5 : -0.5);
        }
      } else if (!this.carrier) {
        if (p === nearest[p.team])
          moveToward(p, this.ball.x, this.ball.y, speed);
        else moveToward(p, p.homeX, p.homeY, speed * 0.6);
      } else if (this.carrier.team !== p.team) {
        if (p === nearest[p.team]) {
          moveToward(p, this.carrier.x, this.carrier.y, speed);
          if (
            distance(p, this.carrier) < 27 &&
            p.cooldown <= 0 &&
            this.carrier.cooldown <= 0
          ) {
            this.carrier = p;
            p.cooldown = 0.75;
            this.emit("tackle");
          }
        } else
          moveToward(
            p,
            clamp(p.homeX + (this.ball.x - 500) * 0.4, 100, 900),
            p.homeY + (this.ball.y - 310) * 0.23,
            speed * 0.75,
          );
      } else {
        const advance = p.team
          ? Math.min(-90, (this.ball.x - 500) * 0.5)
          : Math.max(80, (this.ball.x - 400) * 0.65);
        moveToward(
          p,
          clamp(p.homeX + advance, 120, 870),
          p.homeY,
          speed * 0.85,
        );
      }
    }
  }
  tackle() {
    const h = this.hero,
      c = this.carrier;
    if (h.cooldown > 0) return;
    h.cooldown = 0.45;
    if (c && c.team === 1 && distance(h, c) < 80 && !c.keeper) {
      this.carrier = h;
      h.cooldown = 1;
      this.stats.tackles++;
      this.emit("tackle");
    }
  }
  pass(p, target) {
    if (!target || this.carrier !== p) return;
    const dx = target.x - p.x,
      dy = target.y - p.y,
      d = Math.hypot(dx, dy) || 1;
    this.release(p, (dx / d) * 470, (dy / d) * 470, 25);
    if (p === this.hero) this.stats.passes++;
    this.emit("kick");
  }
  shoot(p, charge, aim = 0) {
    if (this.carrier !== p) return;
    const targetX = p.team ? -30 : 1030;
    const targetY =
      310 + clamp(aim, -1, 1) * 49 + (aim === 0 ? (p.y < 310 ? -35 : 35) : 0);
    const dx = targetX - p.x,
      dy = targetY - p.y,
      d = Math.hypot(dx, dy) || 1;
    const power = clamp(charge, 0, 1);
    this.release(
      p,
      (dx / d) * (490 + power * 420),
      (dy / d) * (490 + power * 420),
      55 + power * 115,
    );
    if (p === this.hero) this.stats.shots++;
    this.emit("kick");
  }
  release(p, vx, vy, vz) {
    this.syncBall();
    this.carrier = null;
    this.lastKicker = p;
    this.grace = 0.25;
    this.ball.vx = vx;
    this.ball.vy = vy;
    this.ball.vz = vz;
    p.cooldown = 0.85;
  }
  physics(dt) {
    if (this.carrier) {
      this.syncBall();
      return;
    }
    const b = this.ball;
    const steps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 8));
    for (let i = 0; i < steps; i++) {
      const s = dt / steps;
      b.x += b.vx * s;
      b.y += b.vy * s;
      b.z += b.vz * s;
      b.vz -= 390 * s;
      if (b.z < 0) {
        b.z = 0;
        b.vz = Math.abs(b.vz) > 35 ? -b.vz * 0.34 : 0;
      }
      const drag = Math.exp(-0.36 * s);
      b.vx *= drag;
      b.vy *= drag;
      if (b.x < 0 || b.x > 1000) {
        if (Math.abs(b.y - 310) < 69 && b.z < 65) {
          this.goal(b.x > 500 ? 0 : 1);
          return;
        }
        b.x = clamp(b.x, 0, 1000);
        b.vx *= -0.72;
      }
      if (b.y < 8 || b.y > 612) {
        b.y = clamp(b.y, 8, 612);
        b.vy *= -0.75;
      }
      for (const p of this.players) {
        if (p === this.lastKicker && this.grace > 0) continue;
        const reach = p.keeper ? 24 : 18;
        if (distance(p, b) < reach && b.z < (p.keeper ? 26 : 17)) {
          this.carrier = p;
          p.cooldown = p.keeper ? 0.65 : 0.45;
          this.syncBall();
          return;
        }
      }
    }
  }
  goal(team) {
    this.score[team]++;
    this.state = "goal";
    this.delay = 2;
    this.nextKickoff = 1 - team;
    this.message = team === 0 ? "¡GOOOOL!" : "THEY SCORE";
    this.emit("goal", { team });
  }
  finish() {
    this.state = "ended";
    this.emit("ended", { won: this.score[0] > this.score[1] });
  }
  get opponent() {
    return ROUNDS[this.round];
  }
}
