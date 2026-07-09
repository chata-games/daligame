// Asset pipeline: chroma-key magenta backgrounds to alpha, defringe, trim, resize.
// Usage: node tools/process-images.mjs
import sharp from "sharp";
import { existsSync } from "node:fs";
import path from "node:path";

const RAW = "assets/raw";
const OUT = "assets/img";

// Soft chroma key on magenta (FF00FF). Returns trimmed, resized sprite PNG.
async function keyOut(name, maxSize) {
  const src = path.join(RAW, `${name}.png`);
  if (!existsSync(src)) { console.log(`missing ${src}, skipped`); return; }
  const { data, info } = await sharp(src)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const px = data;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    // magenta-ness: high red+blue, low green, r≈b
    const mag = Math.min(r, b) - g - Math.abs(r - b) * 0.5;
    if (mag > 110) {
      px[i + 3] = 0; // fully background
    } else if (mag > 40) {
      // edge: fade alpha and pull out magenta cast
      const t = (mag - 40) / 70; // 0..1
      px[i + 3] = Math.round(px[i + 3] * (1 - t));
      const avg = (r + g + b) / 3;
      px[i] = Math.round(r + (avg - r) * t);
      px[i + 2] = Math.round(b + (avg - b) * t);
    } else if (mag > 0) {
      // slight defringe only
      const t = mag / 40 * 0.5;
      px[i] = Math.round(r + (g - r) * t * 0.4);
      px[i + 2] = Math.round(b + (g - b) * t * 0.4);
    }
  }

  await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ threshold: 10 })
    .resize(maxSize, maxSize, { fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, `${name}.png`));
  console.log(`sprite  ${name}.png`);
}

// Team variant: recolor only green-dominant kit pixels to blue, preserving skin/black/white.
async function tint(nameIn, nameOut) {
  const src = path.join(OUT, `${nameIn}.png`);
  if (!existsSync(src)) return;
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (g > r * 1.15 && g > b * 1.15) { // green kit pixel -> swap toward blue
      data[i + 1] = b;
      data[i + 2] = g;
    }
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png().toFile(path.join(OUT, `${nameOut}.png`));
  console.log(`tint    ${nameOut}.png`);
}

async function texture(name, size, quality = 80) {
  const src = path.join(RAW, `${name}.png`);
  if (!existsSync(src)) { console.log(`missing ${src}, skipped`); return; }
  await sharp(src).resize(size, size, { fit: "cover" }).webp({ quality }).toFile(path.join(OUT, `${name}.webp`));
  console.log(`texture ${name}.webp`);
}

async function poster(name, width) {
  const src = path.join(RAW, `${name}.png`);
  if (!existsSync(src)) { console.log(`missing ${src}, skipped`); return; }
  await sharp(src).resize({ width }).webp({ quality: 82 }).toFile(path.join(OUT, `${name}.webp`));
  console.log(`poster  ${name}.webp`);
}

await keyOut("yamal", 256);
await keyOut("spain_mate", 256);
await keyOut("rival", 256);
await keyOut("keeper", 256);
await keyOut("ball", 128);
await tint("keeper", "keeper_rival"); // rival GK: green kit -> blue kit
await texture("grass", 512);
await poster("poster", 900);
console.log("pipeline complete");
