export function updateAI(game, dt) {
  const ball = game.ball;
  const teams = [game.spain, game.rivals];
  for (const team of teams) {
    const isSpain = team === game.spain;
    const oppGoalX = isSpain ? game.pitch.w + 55 : -55;
    let nearest = null, nd = 1e9;
    for (const p of team) {
      if (p.human) continue;
      const d = dist2(p, ball);
      if (d < nd) { nd = d; nearest = p; }
    }
    for (const p of team) {
      if (p.human) continue;
      p.aiThink -= dt;
      let tx = p.home.x + (ball.x - game.pitch.w / 2) * 0.28;
      let ty = p.home.y + (ball.y - game.pitch.h / 2) * 0.18;
      if (p.keeper) {
        tx = p.team === "ESP" ? 86 : game.pitch.w - 86;
        ty = clamp(ball.y, game.pitch.h / 2 - 145, game.pitch.h / 2 + 145);
        if (Math.abs(ball.x - tx) < 170 && Math.abs(ball.y - ty) < 95) { tx = ball.x; ty = ball.y; }
      } else if (p === nearest && (!game.carrier || game.carrier.team !== p.team)) {
        tx = ball.x; ty = ball.y;
      } else if (isSpain) {
        tx += 70; ty += Math.sin(game.time * 1.5 + p.id) * 40;
        if (game.carrier?.team === "ESP" && !p.human) tx += 90;
      } else if (game.carrier?.team === "ESP") {
        tx = ball.x - 80 + p.home.x * 0.05; ty = ball.y + (p.home.y - game.pitch.h / 2) * 0.32;
      }
      moveTo(p, clamp(tx, 25, game.pitch.w - 25), clamp(ty, 25, game.pitch.h - 25), dt, game.difficulty);
      if (!p.keeper && game.carrier && game.carrier.team !== p.team && dist2(p, game.carrier) < 900) game.tryTackle(p, game.carrier);
      if (game.carrier === p) decideWithBall(game, p, oppGoalX);
    }
  }
}

function decideWithBall(game, p, goalX) {
  if (p.aiThink > 0) return;
  p.aiThink = 0.45 + Math.random() * 0.45;
  const close = Math.abs(goalX - p.x) < 300 && Math.abs(p.y - game.pitch.h / 2) < 170;
  if (close) game.shoot(p, { x: Math.sign(goalX - p.x), y: (game.pitch.h / 2 - p.y) / 260 }, 0.65 + Math.random() * 0.3);
  else if (p.team === "ESP" && !p.human && Math.random() < 0.5) game.pass(p, game.yamal);
}

function moveTo(p, tx, ty, dt, diff) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
  const sp = (p.keeper ? 190 : 165 + diff * 18);
  p.vx += (dx / d * sp - p.vx) * Math.min(1, dt * 5);
  p.vy += (dy / d * sp - p.vy) * Math.min(1, dt * 5);
}

function dist2(a, b) { const x = a.x - b.x, y = a.y - b.y; return x * x + y * y; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
