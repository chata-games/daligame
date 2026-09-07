import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/game.js";
const play = (mode = "quick") => {
  const g = new Game();
  g.start(mode);
  g.step(2);
  return g;
};
const advance = (g, seconds, input = {}) => {
  for (let i = 0; i < Math.ceil(seconds * 60); i++) g.step(1 / 60, input);
};
test("movement uses seconds, clamps boundaries and sprint consumes stamina", () => {
  const g = play("training");
  const x = g.hero.x;
  advance(g, 1, { x: 1, sprint: true });
  assert.ok(g.hero.x > x + 230);
  assert.ok(g.hero.stamina < 0.71);
  advance(g, 8, { x: 1, y: -1 });
  assert.ok(g.hero.x <= 982 && g.hero.y >= 20);
  assert.ok(g.hero.stamina > 0.9);
});
test("pass releases the ball and cannot be caught by the kicker immediately", () => {
  const g = play("training");
  g.step(1 / 60, { pass: true });
  assert.equal(g.carrier, null);
  assert.equal(g.stats.passes, 1);
  assert.ok(Math.hypot(g.ball.vx, g.ball.vy) > 400);
  g.step(1 / 60);
  assert.notEqual(g.carrier, g.hero);
});
test("teammate receives a pass and returns it to number 19", () => {
  const g = play("training");
  g.step(1 / 60, { pass: true });
  let received = false,
    returned = false;
  for (let i = 0; i < 300; i++) {
    g.step(1 / 60);
    if (g.carrier && g.carrier !== g.hero && g.carrier.team === 0)
      received = true;
    if (received && g.carrier === g.hero) returned = true;
  }
  assert.ok(received);
  assert.ok(returned);
});
test("charged shots can clear a keeper and score", () => {
  const g = play("training");
  g.hero.x = 610;
  g.hero.y = 310;
  g.syncBall();
  g.shoot(g.hero, 1, 0);
  advance(g, 1);
  assert.equal(g.score[0], 1);
  assert.equal(g.state, "goal");
});
test("a low ball near a goalkeeper is saved", () => {
  const g = play();
  g.carrier = null;
  g.ball = { x: 943, y: 310, z: 0, vx: 300, vy: 0, vz: 0 };
  g.physics(1 / 60);
  assert.equal(g.carrier.keeper, true);
  assert.equal(g.score[0], 0);
});
test("fast balls cannot tunnel through a player", () => {
  const g = play();
  const p = g.players[5];
  p.x = 700;
  p.y = 310;
  g.carrier = null;
  g.ball = { x: 670, y: 310, z: 0, vx: 1500, vy: 0, vz: 0 };
  g.physics(0.06);
  assert.equal(g.carrier, p);
});
test("shots outside goal mouth rebound without awarding a goal", () => {
  const g = play();
  g.carrier = null;
  g.ball = { x: 997, y: 180, z: 0, vx: 800, vy: 0, vz: 0 };
  g.physics(0.02);
  assert.deepEqual(g.score, [0, 0]);
  assert.ok(g.ball.vx < 0);
});
test("tackle needs range and a cooldown", () => {
  const g = play();
  const rival = g.players[5];
  g.carrier = rival;
  g.tackle();
  assert.equal(g.carrier, rival);
  g.hero.cooldown = 0;
  g.hero.x = rival.x - 40;
  g.hero.y = rival.y;
  g.tackle();
  assert.equal(g.carrier, g.hero);
  assert.equal(g.stats.tackles, 1);
});
test("pause freezes match time, position, and goal transitions", () => {
  const g = play();
  g.pause();
  const before = g.elapsed;
  advance(g, 10, { x: 1 });
  assert.equal(g.elapsed, before);
  g.resume();
  g.goal(0);
  g.pause();
  advance(g, 5);
  assert.equal(g.delay, 2);
  g.resume();
  advance(g, 3);
  assert.equal(g.state, "playing");
  assert.equal(g.score[0], 1);
});
test("half time stops play and a tie continues until the next goal", () => {
  const g = play();
  g.elapsed = 44.99;
  g.step(0.02);
  assert.equal(g.state, "halftime");
  assert.equal(g.half, 2);
  g.step(2.1);
  g.elapsed = 89.99;
  g.step(0.02);
  assert.ok(g.sudden);
  assert.equal(g.state, "playing");
  g.goal(0);
  g.step(2.1);
  assert.equal(g.state, "ended");
  assert.ok(g.events.some((e) => e.type === "ended" && e.won));
});
test("full time ends a decided match and training has no time limit", () => {
  const g = play();
  g.half = 2;
  g.score = [2, 1];
  g.elapsed = 89.99;
  g.step(0.02);
  assert.equal(g.state, "ended");
  const t = play("training");
  advance(t, 100);
  assert.equal(t.elapsed, 0);
  assert.notEqual(t.state, "ended");
});
test("starting a new match resets score, stats and previous transitions", () => {
  const g = play();
  g.goal(1);
  g.stats.shots = 10;
  g.start("tournament", 2, "rookie");
  assert.deepEqual(g.score, [0, 0]);
  assert.equal(g.stats.shots, 0);
  assert.equal(g.opponent.code, "ARG");
  assert.equal(g.state, "kickoff");
});
