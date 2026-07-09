import { updateAI } from "./ai.js";

const W = 1840, H = 1120;
const ROUNDS = [
  { code: "NED", name: "Holandsko", difficulty: 1 },
  { code: "FRA", name: "Francie", difficulty: 2 },
  { code: "ARG", name: "Argentina", difficulty: 3 }
];

export class Game {
  constructor(input, audio) {
    this.input = input; this.audio = audio;
    this.pitch = { w: W, h: H };
    this.mode = "menu"; this.round = 0; this.difficulty = 1;
    this.matchSeconds = 96; this.time = 0; this.half = 1; this.score = { ESP: 0, RIV: 0 };
    this.camera = { x: W / 2, y: H / 2 };
    this.ball = { x: W/2, y: H/2, z: 0, vx: 0, vy: 0, vz: 0, squash: 0 };
    this.particles = Array.from({ length: 140 }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, c: "#fff" }));
    this.confetti = Array.from({ length: 120 }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, c: "#fff" }));
    this.drawOrder = [];
    this.resetTeams();
  }
  resetTeams() {
    const make = (id, team, x, y, role, human = false) => ({ id, team, x, y, vx:0, vy:0, r:18, role, human, keeper:role==="GK", home:{x,y}, face:1, stamina:1, cooldown:0, bob:0, aiThink:0 });
    this.spain = [make(19,"ESP",350,H/2,"FW",true),make(8,"ESP",520,H/2-190,"W"),make(10,"ESP",600,H/2+170,"W"),make(6,"ESP",420,H/2+20,"D"),make(1,"ESP",85,H/2,"GK")];
    this.rivals = [make(9,"RIV",W-350,H/2,"FW"),make(11,"RIV",W-520,H/2-190,"W"),make(7,"RIV",W-600,H/2+170,"W"),make(5,"RIV",W-420,H/2+20,"D"),make(1,"RIV",W-85,H/2,"GK")];
    this.players = this.spain.concat(this.rivals); this.drawOrder = this.players.slice(); this.yamal = this.spain[0]; this.carrier = null;
  }
  start(mode) {
    this.tournament = mode === "tournament"; this.round = 0; this.startMatch();
  }
  startMatch() {
    const r = this.tournament ? ROUNDS[this.round] : ROUNDS[0];
    this.rivalCode = r.code; this.difficulty = r.difficulty;
    this.mode = "play"; this.time = 0; this.half = 1; this.score.ESP = 0; this.score.RIV = 0;
    this.kickoff("ESP"); this.audio.whistle();
  }
  kickoff(side) {
    this.resetTeams(); this.ball.x = W/2; this.ball.y = H/2; this.ball.z = this.ball.vx = this.ball.vy = this.ball.vz = 0;
    this.carrier = side === "ESP" ? this.yamal : this.rivals[0];
  }
  update(dt) {
    if (this.mode !== "play") { this.updateParticles(dt); return; }
    this.time += dt;
    if (this.time >= this.matchSeconds / 2 && this.half === 1) this.transition("POLOČAS", () => { this.half = 2; this.kickoff("RIV"); });
    if (this.time >= this.matchSeconds) this.finish();
    this.input.frame(dt);
    this.updateHuman(dt); updateAI(this, dt); this.updatePlayers(dt); this.updateBall(dt); this.updateCamera(dt); this.updateParticles(dt); this.updateHUD();
  }
  updateHuman(dt) {
    const p = this.yamal, m = this.input.move, sprinting = this.input.sprint && p.stamina > 0.05;
    const sp = sprinting ? 245 : 185;
    p.stamina = clamp(p.stamina + (sprinting ? -0.42 : 0.22) * dt, 0, 1);
    p.vx += (m.x * sp - p.vx) * Math.min(1, dt * 9); p.vy += (m.y * sp - p.vy) * Math.min(1, dt * 9);
    if (Math.abs(m.x) > 0.1) p.face = Math.sign(m.x);
    if (this.input.consumePass()) this.pass(p, this.bestMate(m));
    if (this.input.consumeShot()) { this.shoot(p, m, Math.max(0.2, this.input.charge)); this.input.charge = 0; }
  }
  updatePlayers(dt) {
    for (const p of this.players) {
      p.cooldown = Math.max(0, p.cooldown - dt); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.88; p.vy *= 0.88;
      p.x = clamp(p.x, 25, W - 25); p.y = clamp(p.y, 25, H - 25); p.bob += Math.hypot(p.vx,p.vy) * dt * 0.05;
      if (Math.abs(p.vx) > 12) p.face = Math.sign(p.vx);
      if (!this.carrier && dist2(p, this.ball) < 900 && this.canTouch(p)) this.carrier = p;
    }
  }
  updateBall(dt) {
    const b = this.ball;
    if (this.carrier) {
      const p = this.carrier, l = Math.hypot(p.vx,p.vy) || 1, ax = p.vx/l || p.face, ay = p.vy/l || 0;
      b.x += (p.x + ax * 28 - b.x) * Math.min(1, dt * 13); b.y += (p.y + ay * 28 - b.y) * Math.min(1, dt * 13); b.z *= 0.7; b.vx = p.vx; b.vy = p.vy;
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= Math.pow(0.986, dt * 60); b.vy *= Math.pow(0.986, dt * 60);
      b.z += b.vz * dt; b.vz -= 620 * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.38; if (Math.abs(b.vz) < 80) b.vz = 0; }
      if (b.x < 12 || b.x > W - 12) {
        if (Math.abs(b.y - H/2) < 118 && b.z < 70) return this.goal(b.x > W / 2 ? "ESP" : "RIV");
        b.x = clamp(b.x, 12, W - 12); b.vx *= -0.62;
      }
      if (b.y < 12 || b.y > H - 12) { b.y = clamp(b.y, 12, H - 12); b.vy *= -0.62; }
      for (const p of this.players) if (dist2(p,b) < (p.keeper ? 2000 : 820) && b.z < 24 && this.canTouch(p)) this.carrier = p;
    }
    b.squash = Math.max(0, b.squash - dt * 6);
    this.kickGrace = Math.max(0, (this.kickGrace || 0) - dt);
  }
  canTouch(p) { return !(p === this.lastKicker && this.kickGrace > 0); }
  pass(p, target) {
    if (!target || this.carrier !== p) return;
    const dx = target.x + target.vx * 0.35 - p.x, dy = target.y + target.vy * 0.35 - p.y, d = Math.hypot(dx, dy) || 1;
    this.carrier = null; this.lastKicker = p; this.kickGrace = 0.35; this.ball.vx = dx/d * 520; this.ball.vy = dy/d * 520; this.ball.vz = 70; this.ball.squash = 1; this.audio.kick(); this.burst(p.x,p.y,"#ffd95f");
  }
  shoot(p, aim, charge) {
    if (this.carrier !== p) return;
    const goalX = p.team === "ESP" ? W + 80 : -80, gy = H/2 + (aim.y || 0) * 105;
    let dx = goalX - p.x, dy = gy - p.y;
    if (Math.abs(aim.x) + Math.abs(aim.y) > 0.25) { dx += aim.x * 180; dy += aim.y * 120; }
    const d = Math.hypot(dx, dy) || 1, pow = 560 + charge * 520;
    this.carrier = null; this.lastKicker = p; this.kickGrace = 0.35; this.ball.vx = dx/d * pow; this.ball.vy = dy/d * pow; this.ball.vz = charge * 360; this.ball.squash = 1; this.audio.kick(); this.burst(p.x,p.y,"#fff");
  }
  bestMate(m) {
    let best = this.spain[1], bs = -1e9;
    for (const p of this.spain) if (!p.human && !p.keeper) {
      const dir = ((p.x-this.yamal.x)*(m.x || 1) + (p.y-this.yamal.y)*m.y) / (Math.hypot(p.x-this.yamal.x,p.y-this.yamal.y)||1);
      const s = dir * 260 + p.x - Math.abs(p.y - H/2) * 0.4;
      if (s > bs) { bs = s; best = p; }
    }
    return best;
  }
  tryTackle(def, car) {
    if (def.cooldown || car.cooldown) return;
    def.cooldown = car.cooldown = 0.7; car.vx += (car.x-def.x)*2; car.vy += (car.y-def.y)*2; this.burst(car.x,car.y,"#d6b483");
    if (Math.random() < 0.5 + this.difficulty * 0.08) this.carrier = def;
  }
  goal(team) {
    this.score[team]++; this.audio.goal(); this.spawnConfetti(); this.transition(team === "ESP" ? "GOOOOL ŠPANĚLSKO" : "GÓL SOUPEŘE", () => this.kickoff(team === "ESP" ? "RIV" : "ESP"));
  }
  transition(text, cb) {
    this.mode = "pause"; showOverlay(text);
    setTimeout(() => { hideOverlay(); cb(); this.mode = "play"; this.audio.whistle(); }, 1800);
  }
  finish() {
    this.mode = "ended"; this.audio.whistle();
    if (this.score.ESP > this.score.RIV) {
      if (this.tournament && this.round < ROUNDS.length - 1) showEnd(`VÍTĚZSTVÍ ${ROUNDS[this.round].code}. Příště: ${ROUNDS[this.round+1].code}`, () => { this.round++; hideOverlay(); this.startMatch(); });
      else if (this.tournament) { this.spawnConfetti(); showEnd("MISTROVÉ SVĚTA", () => { hideOverlay(); this.mode="menu"; showMenu(); }); }
      else showEnd("FINÁLE - VÍTĚZSTVÍ ŠPANĚLSKA", () => { hideOverlay(); this.mode="menu"; showMenu(); });
    } else showEnd(this.tournament ? "VYŘAZENI" : "FINÁLE", () => { hideOverlay(); this.mode="menu"; showMenu(); });
  }
  updateCamera(dt) { const tx = (this.carrier?.human ? this.yamal.x*0.45+this.ball.x*0.55 : this.ball.x) + this.ball.vx*0.18; const ty = this.ball.y + this.ball.vy*0.12; this.camera.x += (tx-this.camera.x)*dt*3.5; this.camera.y += (ty-this.camera.y)*dt*3.5; }
  updateHUD() {
    if (typeof document === "undefined") return;
    document.getElementById("scoreText").textContent = `ESP ${this.score.ESP}-${this.score.RIV} ${this.rivalCode}`;
    document.getElementById("clock").textContent = `${String(Math.min(90, Math.floor(this.time / this.matchSeconds * 90))).padStart(2,"0")}'`;
    document.getElementById("staminaFill").style.width = `${this.yamal.stamina*100}%`;
    document.getElementById("chargeFill").style.width = `${this.input.charge*100}%`;
  }
  burst(x,y,c) { for (const p of this.particles) if (p.life<=0) { p.life=.35+Math.random()*.25;p.x=x;p.y=y;p.vx=(Math.random()-.5)*120;p.vy=(Math.random()-.5)*90;p.c=c; } }
  spawnConfetti(){ for (const p of this.confetti){ p.life=2+Math.random()*2;p.x=Math.random()*innerWidth;p.y=-20;p.vx=(Math.random()-.5)*160;p.vy=80+Math.random()*160;p.c=["#c60b1e","#ffc400","#fff","#1163e8"][Math.floor(Math.random()*4)]; } }
  updateParticles(dt){ for(const list of [this.particles,this.confetti]) for(const p of list) if(p.life>0){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=80*dt;} }
}

function showOverlay(t){ const o=document.getElementById("overlay"); o.textContent=t; o.classList.remove("hidden"); }
function hideOverlay(){ document.getElementById("overlay").classList.add("hidden"); }
function showEnd(t, cb){ const o=document.getElementById("overlay"); o.innerHTML=`<div>${t}<br><button class="endBtn">CONTINUAR</button></div>`; o.style.pointerEvents="auto"; o.classList.remove("hidden"); o.querySelector("button").onclick=()=>{o.style.pointerEvents="none";cb();}; }
function showMenu(){ document.getElementById("menu").classList.remove("hidden"); document.getElementById("hud").classList.add("hidden"); }
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function dist2(a,b){const x=a.x-b.x,y=a.y-b.y;return x*x+y*y;}
