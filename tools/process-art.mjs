import sharp from "sharp";
const base = new URL("../assets/art/", import.meta.url);
await sharp(new URL("cover-source.png", base).pathname)
  .resize(1536)
  .webp({ quality: 86 })
  .toFile(new URL("cover.webp", base).pathname);
await sharp(new URL("turf-source.png", base).pathname)
  .resize(1200)
  .webp({ quality: 78 })
  .toFile(new URL("turf.webp", base).pathname);
const source = new URL("players-alpha.png", base).pathname;
const { width, height } = await sharp(source).metadata();
for (let i = 0; i < 6; i++) {
  const cell = await sharp(source)
    .extract({
      left: Math.round(((i % 3) * width) / 3),
      top: (Math.floor(i / 3) * height) / 2,
      width: width / 3,
      height: height / 2,
    })
    .toBuffer();
  await sharp(cell)
    .trim({ threshold: 12 })
    .resize({ height: 180 })
    .webp({ quality: 90 })
    .toFile(new URL(`player-${i}.webp`, base).pathname);
}
console.log("Processed cover and six transparent players.");
