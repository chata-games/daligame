const load = (src) =>
  new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error(`Cannot load ${src}`));
    i.src = src;
  });
export async function loadAssets() {
  const [cover, turf, ...players] = await Promise.all([
    load("assets/art/cover.webp"),
    load("assets/art/turf.webp"),
    ...Array.from({ length: 6 }, (_, i) => load(`assets/art/player-${i}.webp`)),
  ]);
  return { cover, turf, players };
}
