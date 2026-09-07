# Art provenance

Created with the built-in imagegen tool. No CLI or API fallback was used.
The named-player cover request was rejected by the image tool. The final cover depicts an original fictional adult character.
Sources are retained in `assets/art/`. Runtime assets are WebP. `tools/process-art.mjs` crops the six cells, trims transparent margins, and resizes the players without changing their alpha channel.

## Cover — cover-source.png → cover.webp

```text
Use case: stylized-concept
Asset type: browser arcade football game title illustration, landscape 1536x1024
Primary request: Premium illustrated sports game cover. An original fictional adult football player, not a real person, with short dark hair, wearing a plain red number 19 shirt, navy shorts and red socks, controlling a white football in a floodlit football stadium. Dynamic full-body running pose in the RIGHT HALF of the image. Dramatic low camera, polished painterly 3D game illustration, strong silhouette, tasteful grain, warm gold rim light, deep midnight navy shadows and vivid vermilion red. Stadium crowd and floodlights form soft abstract shapes. LEFT HALF mostly dark navy atmospheric negative space for HTML title and menu. Grass along bottom. No lettering other than small shirt number 19, no logos, no watermark, no UI. Original character design for a fictional arcade football game.
```

## Players — players-source.png

```text
Use case: stylized-concept
Asset type: transparent sprite atlas for a premium browser football game
Primary request: six separate full-body football player game sprites arranged in a precise 3 columns by 2 rows evenly spaced grid on genuinely transparent background. Each cell same size and each player same scale, with wide transparent gutters. Camera elevated three-quarter view, facing mostly right, full body including boots. Top row: Spain winger number 19 red shirt navy shorts dark curly hair brown skin; Spain teammate red shirt navy shorts; Netherlands rival orange shirt white shorts. Bottom row: France rival blue shirt white shorts; Argentina rival sky blue and white striped shirt black shorts; goalkeeper mint green shirt dark shorts gloves. All in slight running poses, athletic stylized proportions, polished hand painted 3D sports game style, clear chunky silhouettes, consistent warm overhead light. No floor, no scene, no shadows outside silhouette, no labels, no frames, no UI, no logos, no extra objects. Each character isolated in own grid cell. Render 1536x1024.
```

## Alpha edit — players-alpha.png → player-0.webp through player-5.webp

```text
Use case: background-extraction
Asset type: football game sprite atlas with alpha
Primary request: Remove the complete background from this six-player sprite atlas. Keep all six players, their positions, scale, clothes and poses exactly unchanged. The result must be a PNG with genuinely transparent background (alpha zero), including the spaces between arms and bodies and between legs. No backdrop, no glow, no shadows, no colored gradient, no checkerboard painted into image. Keep 3-column 2-row grid and 1536x1024 canvas.
```

The pitch lines, net, stands, indicators, and ball are canvas geometry so they stay aligned with the simulation at all screen sizes.

## Turf — turf-source.png → turf.webp

```text
Use case: stylized-concept
Asset type: seamless-looking football pitch grass texture for a top-down arcade game
Primary request: Orthographic straight-down view of a lush professional football pitch grass surface, landscape 1536x1024. Ten broad vertical alternating mowing stripes from left to right, muted emerald and forest green. Fine rich natural turf texture, subtle worn grass near the left and right ends and a little near center, restrained lighting with no directional shadows. Premium painterly sports game environment material, readable and calm. Fill the entire image with grass. No pitch lines, no circle, no stadium, no people, no balls, no text, no logos, no borders, no perspective.
```
