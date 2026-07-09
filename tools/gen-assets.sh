#!/bin/bash
# Batch-generate game assets via codex-imagegen skill.
set -u
GEN="$HOME/.claude/skills/codex-imagegen/codex-imagegen.sh"
OUT="/c/Users/vinze/devel/daligame/assets/raw"

SPRITE_STYLE="Style: vibrant 3D-rendered chibi game character with a big head and small body, clean cel-shaded cartoon look like a premium modern mobile soccer game, crisp sharp edges, glossy highlights. Single character only, centered, full body visible head to toe, viewed from a high three-quarter angle (about 40 degrees from above), body facing toward the lower-right of frame. Background must be one perfectly uniform flat solid magenta color hex FF00FF filling the entire frame edge to edge, absolutely no gradient, no floor shadow, no vignette. No text, no letters, no watermark, no brand logos. Square 1:1 aspect ratio."

gen() {
  local name="$1"; shift
  local prompt="$1"; shift
  if [ -f "$OUT/$name.png" ]; then echo "SKIP $name"; return; fi
  echo "=== GENERATING $name ==="
  bash "$GEN" "$prompt" "$OUT/$name.png" </dev/null && echo "DONE $name" || echo "FAIL $name"
}

gen yamal "A 17-year-old Spanish soccer prodigy winger character: short dark curly hair, light brown skin, gold stud earrings, confident cheeky smile, athletic build. Wearing the Spain national team home kit: bright red jersey with subtle yellow and navy trim, navy blue shorts, black socks with red tops, white and red soccer boots. Large white number 19 on the front of the jersey. He is dribbling, one foot on top of a classic soccer ball. $SPRITE_STYLE"

gen spain_mate "A Spanish soccer midfielder character: short dark hair, fair skin, focused expression, athletic build. Wearing the Spain national team home kit: bright red jersey with subtle yellow and navy trim, navy blue shorts, black socks with red tops, dark soccer boots. Large white number 8 on the front of the jersey. He is in a running pose. $SPRITE_STYLE"

gen rival "A rival soccer defender character: short blond hair, pale skin, determined scowl, tall athletic build. Wearing a bright orange jersey with white trim, white shorts, orange socks, black soccer boots. Large white number 4 on the front of the jersey. He is in a running pose. $SPRITE_STYLE"

gen keeper "A soccer goalkeeper character: short brown hair, athletic build, alert wide stance with arms out ready to make a save, large goalkeeper gloves. Wearing a bright green long-sleeve goalkeeper jersey with black trim, black shorts, green socks, black boots. Large white number 1 on the front of the jersey. $SPRITE_STYLE"

gen ball "A single classic soccer ball for a video game: white with geometric panels in red and gold accents, glossy cel-shaded 3D cartoon style, crisp edges, centered, fills most of the frame. Background must be one perfectly uniform flat solid magenta color hex FF00FF edge to edge, no gradient, no shadow. No text, no watermark. Square 1:1 aspect ratio."

gen grass "Seamless tileable texture of lush soccer stadium grass viewed directly from above, rich vibrant green, fine mowed texture, subtle blade detail, stylized clean video-game look, even lighting, no markings, no lines, no objects, no text, no watermark. The texture must tile seamlessly on all four edges. Square 1:1 aspect ratio."

gen poster "Epic vertical poster art for an arcade soccer video game set at the 2026 World Cup: a young Spanish star winger in a red Spain kit with number 19 celebrating with arms wide in a packed glowing stadium at night, golden confetti and fireworks, dramatic rim lighting, red and gold color palette, stylized cel-shaded 3D cartoon style matching a premium mobile game, dynamic low camera angle, heroic mood. No text, no letters, no watermark, no brand logos. Portrait 9:16-ish composition."

echo "ALL DONE"
