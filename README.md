# Camino a la Gloria · DaliGame

A complete five-a-side arcade football game for the browser. Control Spain’s number 19 through Netherlands, France, and Argentina. Win the final to lift the cup.

[Play the game](https://chata-games.github.io/daligame/)

## Play

- **Move:** WASD / arrow keys, or the touch joystick.
- **Pass / call / tackle:** X, Space, or the contextual touch button.
- **Shoot:** hold C or SHOOT, then release. Movement aims the shot. Charge increases speed and height.
- **Sprint:** Shift or SPRINT. Watch the stamina bar.
- **Pause:** Escape or the pause button. Changing tabs also pauses the match.

Attack right in landscape and up in portrait. Matches last 90 active seconds, with half time and next-goal-wins after a draw. Boards keep the ball in play. Choose Rookie or Club difficulty. Training has no time limit. Tournament progress and sound settings are saved on the current device.

## Run and test

Requires Node 24 or later for development. The game itself has no runtime packages, build step, CDN calls, or server API.

```sh
npm ci
npm run dev
npm run check
npm test
npx playwright install chromium firefox webkit
```

Open `http://localhost:5173`. To run browser tests at the deployment subpath, start the server from the parent checkout with `SERVE_ROOT=.. npm run dev` from this folder. Then run `npm run test:browser` in another terminal. Browser tests cover desktop, phones, tablets, portrait, landscape, and Firefox. The optional `?test` query enables a simulation fixture for integration tests. Normal play does not expose it.

## Structure

- `src/game.js`: fixed-step match rules, ball physics, and computer players.
- `src/render.js`: canvas pitch, stadium, painted sprites, and effects.
- `src/input.js`: keyboard and independent multi-touch controls.
- `src/main.js`: screens, progress storage, and match lifecycle.
- `assets/art/`: generated source art and optimized WebP game assets.
- `docs/art-prompts.md`: exact image prompts and provenance.
- `tests/`: simulation and browser tests.

Regenerate optimized art with `node tools/process-art.mjs`. No image API key is needed to play or process the saved art.

## GitHub Pages

Live URL: [chata-games.github.io/daligame](https://chata-games.github.io/daligame/).

Enable **Settings → Pages → Source: GitHub Actions** once. The deployment workflow tests and stages the static game. All game resources use relative URLs, so the game also works under the organization site’s `/daligame/` subpath. The parent site can publish the game without a build step.
