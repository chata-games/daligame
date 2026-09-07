# Rebuild verification — 2026-09-07

## Result

The rebuilt game passes 12 simulation tests and 28 applicable browser scenarios across seven screen/browser profiles. Browser scenarios were run in focused batches. Scenarios for another input type are skipped by design. There are no remaining test failures.

## Browser coverage

| Profile | Engine | Checks passed |
| --- | --- | --- |
| Desktop, 1440 × 900 | Chromium | Menu, art loading, help, keyboard movement, charged goal, pause/resume, exit, three-round victory, defeat/retry, saved progress, full live match |
| iPhone 13, portrait | Chromium emulation | Menu, movement, two simultaneous touches, shot release, rotation, pause, exit, tournament, saved progress |
| Pixel 7, portrait | Chromium emulation | Same phone checks |
| iPad Mini | Chromium emulation | Same phone checks |
| Phone, 915 × 412 landscape | Chromium emulation | Same phone checks; controls and pitch remain visible |
| Desktop, 1280 × 800 | Firefox | Menu, keyboard movement, charged goal, pause, exit, tournament, saved progress |
| iPhone 13 profile | WebKit | Art loading, portrait rendering, keyboard movement, pause, exit, tournament, saved progress |

All tests load the game from `/daligame/`. The smoke tests check failed resource responses, uncaught page errors, and horizontal page overflow. Screenshots were inspected for the menu, pitch, controls, and results.

The live-match test plays with keyboard input at normal speed. It reads positions to choose movement, but does not change match time, possession, or score. It reached half time and full time, took shots, and displayed the result screen. The separate tournament tests use explicit simulation fixtures near full time to cover all result paths without repeating several real-time matches.

These are browser engine and device-emulation tests. No physical iPhone, Android phone, or tablet was connected. WebKit used its Linux build with two official Ubuntu libraries unpacked into `/tmp`; no system packages were changed. WebKit multi-touch was not claimed: simultaneous touch was tested through Chromium touch events.

## Simulation checks

- Frame-rate-independent movement, pitch bounds, sprint and stamina.
- Pass release, kick grace, teammate reception and return pass.
- Charged goals, goalkeeper saves, goal-mouth bounds, and fast-ball collision.
- Tackle range and cooldown.
- Pause freezes play and celebrations.
- Half time, decided full time, and sudden-death completion.
- Training has no time limit.
- Restart clears score, statistics, and transitions.

## Issues found and resolved

- The multi-touch test originally released the joystick finger instead of the shooting finger. Captured pointer events proved the cause; the test now releases the correct finger and checks that the shot occurs.
- Touch controls could disappear in the wide-phone screenshot test after device emulation changed the primary pointer. The width fallback now includes 1024-pixel screens.
- The first sprite-processing pass let Sharp trim before extracting atlas cells. The pipeline now extracts each cell before trimming it.
- The pitch looked too flat in the first visual review. Generated turf now supplies its surface texture while code keeps all game geometry aligned.

## Run

From this game directory, use `SERVE_ROOT=.. npm run dev`, then `npm run check`, `npm test`, and `npm run test:browser`. Install the Playwright browsers first. On an unsupported Linux host, `WEBKIT_EXECUTABLE` can select a local WebKit wrapper; supported hosts use the default installed browser.
