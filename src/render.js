import { PITCH } from "./game.js";
export class Renderer {
  constructor(canvas, assets) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.assets = assets;
    this.time = 0;
    this.effects = [];
    this.resize();
    addEventListener("resize", () => this.resize());
  }
  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.portrait = this.h > this.w;
    const touch = matchMedia("(pointer:coarse)").matches || this.w <= 1024;
    this.top = this.h < 600 && !this.portrait ? 76 : 108;
    this.bottom = this.portrait ? 218 : touch ? 80 : 90;
    const avail = Math.max(130, this.h - this.top - this.bottom);
    this.scale = Math.min(
      (this.w - 30) / (this.portrait ? 740 : 1140),
      avail / (this.portrait ? 1140 : 740),
    );
    this.cx = this.w / 2;
    this.cy = this.top + avail / 2;
  }
  point(x, y) {
    return this.portrait
      ? {
          x: this.cx + (y - 310) * this.scale,
          y: this.cy - (x - 500) * this.scale,
        }
      : {
          x: this.cx + (x - 500) * this.scale,
          y: this.cy + (y - 310) * this.scale,
        };
  }
  goalEffect(team) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (let i = 0; i < 65; i++)
      this.effects.push({
        x: this.w / 2,
        y: this.h * 0.35,
        vx: (Math.random() - 0.5) * 450,
        vy: -Math.random() * 240,
        life: 2 + Math.random(),
        c: team === 0 ? ["#f3cf7a", "#ef484b", "#f9eee0"][i % 3] : "#cbdde5",
      });
  }
  draw(g, charge = 0, dt = 1 / 60) {
    const c = this.ctx;
    this.time += dt;
    c.fillStyle = "#091c25";
    c.fillRect(0, 0, this.w, this.h);
    const bg = c.createRadialGradient(
      this.cx,
      this.cy,
      20,
      this.cx,
      this.cy,
      this.w * 0.65,
    );
    bg.addColorStop(0, "#22413e");
    bg.addColorStop(1, "#08151f");
    c.fillStyle = bg;
    c.fillRect(0, 0, this.w, this.h);
    c.save();
    c.translate(this.cx, this.cy);
    if (this.portrait) c.rotate(-Math.PI / 2);
    c.scale(this.scale, this.scale);
    c.translate(-500, -310);
    this.field(c, g);
    c.restore();
    const sorted = g.players
      .slice()
      .sort((a, b) => this.point(a.x, a.y).y - this.point(b.x, b.y).y);
    for (const p of sorted) this.player(c, p, g);
    const b = this.point(g.ball.x, g.ball.y),
      r = Math.max(4, 8 * this.scale),
      z = g.ball.z * this.scale;
    c.fillStyle = "#0005";
    c.beginPath();
    c.ellipse(b.x + 2, b.y + 2, r * 1.3, r * 0.65, 0, 0, 7);
    c.fill();
    c.fillStyle = "#fcfff0";
    c.strokeStyle = "#203d3d";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(b.x, b.y - z, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#30434b";
    c.beginPath();
    c.arc(b.x - 1, b.y - z, r * 0.36, 0, 7);
    c.fill();
    if (charge > 0 && g.carrier === g.hero) {
      const p = this.point(g.hero.x, g.hero.y);
      c.strokeStyle = "#f6ca72";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(
        p.x,
        p.y - 15,
        25,
        -Math.PI / 2,
        -Math.PI / 2 + charge * Math.PI * 2,
      );
      c.stroke();
    }
    for (const e of this.effects) {
      e.life -= dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += 150 * dt;
      c.globalAlpha = Math.min(1, e.life);
      c.fillStyle = e.c;
      c.fillRect(e.x, e.y, 5, 9);
    }
    c.globalAlpha = 1;
    this.effects = this.effects.filter((e) => e.life > 0);
  }
  field(c, g) {
    c.fillStyle = "#0a141c";
    c.fillRect(-85, -83, 1170, 786);
    // Reusable stadium geometry stays separate from the painted character art.
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 105; i++) {
        c.fillStyle = ["#395760", "#897963", "#34474e", "#a44037", "#537578"][
          (i * 7 + row * 3) % 5
        ];
        c.fillRect(-70 + i * 11, -76 + row * 12, 5, 5);
        c.fillRect(-70 + i * 11, 647 + row * 12, 5, 5);
      }
    c.fillStyle = "#182f36";
    c.fillRect(-60, -27, 1120, 18);
    c.fillRect(-60, 629, 1120, 18);
    c.font = "bold 9px Arial";
    c.textAlign = "center";
    c.fillStyle = "#b3c5bd";
    for (let i = 0; i < 5; i++) {
      c.fillText(
        i % 2 ? "MAKE IT COUNT" : "CAMINO A LA GLORIA",
        100 + i * 200,
        -15,
      );
      c.fillText(
        i % 2 ? "CHATA GAMES" : "YOUR NUMBER. YOUR NATION.",
        100 + i * 200,
        641,
      );
    }
    c.shadowColor = "#000a";
    c.shadowBlur = 25;
    c.fillStyle = "#287552";
    c.fillRect(-8, -8, 1016, 636);
    c.shadowBlur = 0;
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? "#337f59" : "#2b7552";
      c.fillRect(i * 100, 0, 100, 620);
    }
    c.drawImage(this.assets.turf, 0, 0, 1000, 620);
    c.fillStyle = "#1b6b6744";
    c.fillRect(0, 0, 1000, 620);
    const light = c.createLinearGradient(0, 0, 0, 620);
    light.addColorStop(0, "#c3ef970b");
    light.addColorStop(0.5, "#d5f6a510");
    light.addColorStop(1, "#092e2325");
    c.fillStyle = light;
    c.fillRect(0, 0, 1000, 620);
    c.lineWidth = 2.5;
    c.strokeStyle = "#d7ebcbab";
    c.strokeRect(0, 0, 1000, 620);
    c.beginPath();
    c.moveTo(500, 0);
    c.lineTo(500, 620);
    c.stroke();
    c.beginPath();
    c.arc(500, 310, 84, 0, 7);
    c.stroke();
    for (const side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(1000, 620);
        c.rotate(Math.PI);
      }
      c.strokeRect(0, 155, 152, 310);
      c.strokeRect(0, 235, 57, 150);
      c.beginPath();
      c.arc(110, 310, 3, 0, 7);
      c.fillStyle = "#e4efd9";
      c.fill();
      c.beginPath();
      c.arc(110, 310, 84, -1.04, 1.04);
      c.stroke();
      c.fillStyle = "#081e2daa";
      c.fillRect(-36, 241, 36, 138);
      c.strokeStyle = "#bfd1cc55";
      c.lineWidth = 1;
      for (let x = -36; x <= 0; x += 9) {
        c.beginPath();
        c.moveTo(x, 241);
        c.lineTo(x, 379);
        c.stroke();
      }
      for (let y = 241; y <= 379; y += 10) {
        c.beginPath();
        c.moveTo(-36, y);
        c.lineTo(0, y);
        c.stroke();
      }
      c.strokeStyle = "#f7f4df";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, 241);
      c.lineTo(-36, 241);
      c.lineTo(-36, 379);
      c.lineTo(0, 379);
      c.stroke();
      c.restore();
    }
    c.fillStyle = "#e4efd9";
    c.beginPath();
    c.arc(500, 310, 4, 0, 7);
    c.fill();
    c.globalAlpha = 0.1;
    c.fillStyle = "#ecf4d8";
    c.font = "bold italic 56px Arial";
    c.textAlign = "center";
    c.fillText("GLORIA", 500, 470);
    c.globalAlpha = 1;
  }
  player(c, p, g) {
    const v = this.point(p.x, p.y),
      hero = p === g.hero,
      moving = Math.hypot(p.vx, p.vy) > 5;
    const size = Math.max(this.portrait ? 27 : 26, 61 * this.scale),
      bob = moving ? Math.sin(this.time * 16 + p.number) * size * 0.035 : 0;
    c.fillStyle = "#05251f66";
    c.beginPath();
    c.ellipse(v.x, v.y + 1, size * 0.3, size * 0.12, 0, 0, 7);
    c.fill();
    if (hero) {
      c.strokeStyle = "#ffe39a";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(v.x, v.y + 2, size * 0.37, size * 0.17, 0, 0, 7);
      c.stroke();
      c.fillStyle = "#ffe39a";
      c.beginPath();
      c.moveTo(v.x - 4, v.y - size - 11);
      c.lineTo(v.x + 4, v.y - size - 11);
      c.lineTo(v.x, v.y - size - 5);
      c.fill();
    }
    const img =
      this.assets.players[
        p.keeper ? 5 : p.team ? g.opponent.sprite : hero ? 0 : 1
      ];
    if (img) {
      const width = (size * img.width) / img.height;
      c.save();
      c.translate(v.x, v.y + bob);
      if (p.face < 0) c.scale(-1, 1);
      c.drawImage(img, -width / 2, -size, width, size);
      c.restore();
    }
    c.fillStyle = hero ? "#ffe7a4" : p.team ? g.opponent.color : "#fff0e4";
    c.font = `bold ${Math.max(8, 10 * this.scale)}px Arial`;
    c.textAlign = "center";
    c.fillText(
      hero ? "19 · YOU" : String(p.number),
      v.x,
      v.y + Math.max(12, 15 * this.scale),
    );
    if (g.carrier === p && !hero) {
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(v.x, v.y - size - 4, 2, 0, 7);
      c.fill();
    }
  }
}
