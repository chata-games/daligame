# Camino a la Gloria — World Cup 2026

Mobile-first arcade soccer browser game. You control **Lamine Yamal (#19)**; the rest of Spain and every opponent is AI-driven. Fight through a knockout ladder (NED → FRA → ARG) to lift the trophy, or play a quick match.

## Run

Any static file server works, no build step:

```
npx serve -l 5173 .
```

Then open http://localhost:5173 (or use the `daligame` config in `.claude/launch.json`).

## Controls

- **Mobile**: touch left half for a floating joystick; PASS / SHOOT (hold to charge) / SPRINT buttons on the right.
- **Keyboard**: WASD/arrows move, `X` pass, `C` hold-release shoot, `Shift` sprint.

## Structure

- `index.html`, `styles.css`, `src/` — game (vanilla ES modules, canvas 2D, WebAudio-synthesized sound).
- `assets/img/` — processed game art; `assets/raw/` — original AI-generated images.
- `tools/gen-assets.sh` — regenerates raw art via the codex-imagegen skill (ChatGPT quota).
- `tools/process-images.mjs` — sharp pipeline: magenta chroma-key → alpha, defringe, trim, resize, selective kit recolor (rival keeper), texture/poster conversion to webp. Run with `node tools/process-images.mjs`.
