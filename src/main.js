import { loadAssets, setPosterFallback } from "./assets.js";
import { AudioBus } from "./audio.js";
import { Input } from "./input.js";
import { Game } from "./game.js";
import { Renderer } from "./render.js";

const assets = loadAssets();
setPosterFallback(assets);
const audio = new AudioBus();
const input = new Input(audio);
const game = new Game(input, audio);
const renderer = new Renderer(document.getElementById("game"), assets);

document.querySelector('[data-action="quick"]').addEventListener("click", () => start("quick"));
document.querySelector('[data-action="tournament"]').addEventListener("click", () => start("tournament"));
document.getElementById("mute").addEventListener("click", e => {
  audio.setMuted(!audio.muted);
  e.currentTarget.textContent = audio.muted ? "×" : "♪";
});
addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && !document.getElementById("menu").classList.contains("hidden")) start("quick");
});

function start(mode) {
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("hud").classList.remove("hidden");
  game.start(mode);
}

let last = performance.now(), acc = 0;
const step = 1 / 60, max = 0.08;
function loop(now) {
  let dt = Math.min(max, (now - last) / 1000); last = now; acc += dt;
  while (acc >= step) { game.update(step); acc -= step; }
  renderer.draw(game);
  schedule();
}
// rAF is throttled to zero in hidden tabs; fall back to a 30fps timer so the match keeps running.
const schedule = () => document.hidden ? setTimeout(() => loop(performance.now()), 33) : requestAnimationFrame(loop);
schedule();

window.__daligame = { game, input, audio, assets };
