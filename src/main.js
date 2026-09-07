import { Game, ROUNDS } from "./game.js";
import { Input } from "./input.js";
import { Renderer } from "./render.js";
import { AudioBus } from "./audio.js";
import { loadAssets } from "./assets.js";
const $ = (id) => document.getElementById(id);
const game = new Game(),
  audio = new AudioBus();
let renderer,
  assets,
  last = performance.now(),
  accumulator = 0,
  ready = false,
  toastTimer;
let save = { round: 0, cups: 0, difficulty: "club", muted: false };
try {
  const data = JSON.parse(localStorage.getItem("daligame-v2") || "null");
  if (data && typeof data === "object")
    save = {
      round: Number.isInteger(data.round)
        ? Math.max(0, Math.min(2, data.round))
        : 0,
      cups: Number.isInteger(data.cups) ? Math.max(0, data.cups) : 0,
      difficulty: data.difficulty === "rookie" ? "rookie" : "club",
      muted: data.muted === true,
    };
} catch {}
function persist() {
  try {
    localStorage.setItem("daligame-v2", JSON.stringify(save));
  } catch {
    toast("Progress cannot be saved in this browser.");
  }
}
$("difficulty").value = save.difficulty;
audio.setMuted(save.muted);
const input = new Input(
  () => renderer?.portrait,
  () => game.state === "playing",
);
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 3000);
}
function sound() {
  save.muted = !audio.muted;
  audio.setMuted(save.muted);
  if (!save.muted) audio.unlock();
  persist();
  soundUI();
}
function soundUI() {
  $("sound").textContent = audio.muted ? "Sound off" : "Sound on";
  $("sound").setAttribute("aria-pressed", String(audio.muted));
  $("match-sound").textContent = audio.muted ? "×" : "♪";
  $("match-sound").setAttribute(
    "aria-label",
    audio.muted ? "Enable sound" : "Mute sound",
  );
}
$("sound").onclick = sound;
$("match-sound").onclick = sound;
soundUI();
$("difficulty").onchange = (e) => {
  save.difficulty = e.target.value;
  persist();
};
function menuUI() {
  $("tournament-label").textContent = save.round
    ? "Continue the journey"
    : "Road to glory";
  for (let i = 0; i < 3; i++)
    $("route-" + i).classList.toggle("done", i < save.round);
}
menuUI();
let priorFocus;
function modal(html) {
  priorFocus = document.activeElement;
  $("modal-card").innerHTML = html;
  $("modal").classList.remove("hidden");
  $("menu").inert = true;
  $("match").inert = true;
  $("modal-card").querySelector("button")?.focus();
}
function closeModal() {
  $("modal").classList.add("hidden");
  $("menu").inert = false;
  $("match").inert = false;
  if (priorFocus && !priorFocus.closest(".hidden")) priorFocus.focus();
}
$("modal").addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const buttons = [...$("modal-card").querySelectorAll("button")];
  const first = buttons[0],
    end = buttons.at(-1);
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    end.focus();
  } else if (!e.shiftKey && document.activeElement === end) {
    e.preventDefault();
    first.focus();
  }
});
function help() {
  modal(
    `<div class="eyebrow">WELCOME TO THE SQUAD</div><h2 id="modal-title">Make your move.</h2><p>You are Spain’s #19. Win three matches to lift the cup.<br>90 seconds per match. Ties go to next-goal-wins.</p><div class="help-grid"><div><b>01 / MOVE</b><p>WASD or arrow keys.<br>On touch screens, use the left stick.</p></div><div><b>02 / SHOOT</b><p>Hold C or SHOOT to charge. Release to kick. Aim with your movement.</p></div><div><b>03 / LINK UP</b><p>X or PASS sends a pass. Press again to call for the ball. Without possession, it tackles.</p></div><div><b>04 / FIND SPACE</b><p>Hold Shift or SPRINT for a burst. Let your stamina refill. Get closer for a better shot.</p></div></div><p>Attack right in landscape. Attack up in portrait.<br>Touchline boards keep the ball in play. No fouls or offside.</p><button class="primary" id="help-close">Got it. Let’s play →</button>`,
  );
  $("help-close").onclick = closeModal;
}
$("how").onclick = help;
function start(mode, round = 0) {
  if (!ready) return;
  closeModal();
  input.reset();
  $("menu").classList.add("hidden");
  $("match").classList.remove("hidden");
  document.activeElement?.blur();
  scrollTo(0, 0);
  renderer.resize();
  audio.unlock();
  game.start(mode, round, save.difficulty);
  updateHUD();
}
$("tournament").onclick = () => start("tournament", save.round);
$("quick").onclick = () => start("quick");
$("training").onclick = () => start("training");
function home() {
  closeModal();
  input.reset();
  game.state = "menu";
  audio.ctx?.suspend();
  $("match").classList.add("hidden");
  $("menu").classList.remove("hidden");
  menuUI();
  $("tournament").focus();
}
function pause() {
  if (!game.pause()) return;
  input.reset();
  audio.ctx?.suspend();
  modal(
    `<div class="eyebrow">TAKE A BREATH</div><h2 id="modal-title">Match paused.</h2><p>The pitch will wait for you.</p><button id="resume" class="primary">Back to the match →</button><button id="restart" class="secondary">Restart this match</button><button id="leave" class="secondary">Back to the clubhouse</button>`,
  );
  $("resume").onclick = () => {
    closeModal();
    input.reset();
    game.resume();
    audio.unlock();
    document.activeElement?.blur();
  };
  $("restart").onclick = () => start(game.mode, game.round);
  $("leave").onclick = home;
}
$("pause").onclick = pause;
addEventListener("keydown", (e) => {
  if (e.code === "Escape") {
    if (game.state === "paused") $("resume").click();
    else if (!$("modal").classList.contains("hidden") && game.state === "menu")
      closeModal();
    else pause();
  }
});
addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
addEventListener("resize", () => {
  input.reset();
  updateHUD();
});
function result(won) {
  input.reset();
  const cup = won && game.mode === "tournament" && game.round === 2,
    advance = won && game.mode === "tournament" && game.round < 2;
  if (game.mode === "tournament") {
    if (advance) save.round = game.round + 1;
    else if (cup) {
      save.round = 0;
      save.cups++;
    }
    persist();
  }
  modal(
    `<div class="eyebrow">${game.mode === "tournament" ? game.opponent.stage : "FULL TIME"}</div>${cup ? `<div class="trophy">🏆</div>` : ""}<h2 id="modal-title">${cup ? "Glory is yours." : won ? "What a finish." : "Come back stronger."}</h2><div class="result-score">${game.score[0]} <span>:</span> ${game.score[1]}</div><p>SPAIN &nbsp; / &nbsp; ${game.opponent.name.toUpperCase()}<br>${cup ? "Three opponents. One champion. Spain." : advance ? `Next up: ${ROUNDS[game.round + 1].name}. Your progress is saved.` : won ? "A win for the badge. A moment to remember." : "Find space, use your teammates, and try again."}</p><div class="stats"><div><b>${game.stats.shots}</b><span>SHOTS</span></div><div><b>${game.stats.passes}</b><span>PASSES</span></div><div><b>${game.stats.tackles}</b><span>TACKLES</span></div></div><button id="next" class="primary">${advance ? "Next match →" : cup ? "Back to the clubhouse" : "Play again →"}</button>${cup ? "" : `<button id="result-home" class="secondary">Back to the clubhouse</button>`}`,
  );
  $("next").onclick = () =>
    cup ? home() : start(game.mode, advance ? game.round + 1 : game.round);
  if ($("result-home")) $("result-home").onclick = home;
}
function updateHUD() {
  if (game.state === "menu") return;
  $("stage").textContent =
    game.mode === "training"
      ? "TRAINING GROUND"
      : game.mode === "quick"
        ? "EXHIBITION"
        : game.opponent.stage;
  $("score").innerHTML = `${game.score[0]} <span>:</span> ${game.score[1]}`;
  $("rival").textContent = game.opponent.code;
  $("rival-flag").className = `flag ${game.opponent.code.toLowerCase()}`;
  $("clock").textContent =
    game.mode === "training"
      ? "∞"
      : game.sudden
        ? "90′+"
        : `${String(Math.floor(game.elapsed)).padStart(2, "0")}′`;
  $("stamina").style.width = `${game.hero.stamina * 100}%`;
  $("charge").style.height = `${input.charge * 100}%`;
  $("possession").textContent =
    game.carrier === game.hero
      ? "ON THE BALL"
      : game.carrier?.team === 0
        ? "CALL FOR A PASS"
        : "WIN IT BACK";
  $("pass").textContent =
    game.carrier === game.hero
      ? "PASS"
      : game.carrier?.team === 0
        ? "CALL"
        : "TACKLE";
  $("phase").textContent =
    game.mode === "training"
      ? "NO TIME LIMIT"
      : game.sudden
        ? "NEXT GOAL WINS"
        : game.half === 1
          ? "1ST HALF"
          : "2ND HALF";
  $("match-tip").textContent =
    `YOU ARE #19 · ATTACK ${renderer?.portrait ? "↑" : "→"}${game.sudden ? " · NEXT GOAL WINS" : ""}`;
  const banner = ["kickoff", "goal", "halftime"].includes(game.state);
  $("announcement").classList.toggle("hidden", !banner);
  if (banner)
    $("announcement").innerHTML =
      `${game.message}<small>${game.state === "kickoff" ? "FIND SPACE. MAKE YOUR MOMENT." : game.state === "halftime" ? "SECOND HALF · SAME ATTACK DIRECTION" : "BACK TO THE CENTRE SPOT"}</small>`;
}
async function boot() {
  try {
    assets = await loadAssets();
    renderer = new Renderer($("game"), assets);
    ready = true;
    for (const id of ["tournament", "quick", "training"])
      $(id).disabled = false;
    $("loading").textContent = "";
  } catch (e) {
    $("loading").innerHTML =
      `The art could not load. <button id="retry">Try again</button>`;
    $("retry").onclick = boot;
    console.error(e);
  }
}
boot();
function loop(now) {
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (ready && game.state !== "menu") {
    accumulator += dt;
    while (accumulator >= 1 / 60) {
      const controls = game.state === "playing" ? input.frame(1 / 60) : {};
      game.step(1 / 60, controls);
      accumulator -= 1 / 60;
    }
    for (const e of game.events.splice(0)) {
      if (e.type === "goal") {
        audio.goal();
        renderer.goalEffect(e.team);
      } else if (e.type === "kick") audio.kick();
      else if (e.type === "whistle") audio.whistle();
      else if (e.type === "sudden") toast("Sudden death. The next goal wins.");
      else if (e.type === "ended") {
        audio.whistle();
        result(e.won);
      }
    }
    renderer.draw(game, input.charge, dt);
    updateHUD();
  } else accumulator = 0;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// Explicit opt-in fixture for browser integration tests; absent from normal play.
if (new URLSearchParams(location.search).has("test"))
  window.__test = {
    game,
    input,
    get renderer() {
      return renderer;
    },
    get save() {
      return save;
    },
  };
