export const ASSET_NAMES = {
  yamal: "assets/img/yamal.png",
  mate: "assets/img/spain_mate.png",
  rival: "assets/img/rival.png",
  keeper: "assets/img/keeper.png",
  keeperRival: "assets/img/keeper_rival.png",
  ball: "assets/img/ball.png",
  grass: "assets/img/grass.webp",
  poster: "assets/img/poster.webp"
};

export function loadAssets() {
  const assets = {};
  for (const [key, src] of Object.entries(ASSET_NAMES)) {
    const img = new Image();
    assets[key] = { img, ok: false, done: false };
    img.onload = () => { assets[key].ok = true; assets[key].done = true; };
    img.onerror = () => { assets[key].ok = false; assets[key].done = true; };
    img.src = src;
  }
  return assets;
}

export function setPosterFallback(assets) {
  const poster = document.getElementById("poster");
  const asset = assets.poster;
  const apply = () => {
    asset.ok = true; asset.done = true;
    poster.style.backgroundImage = `linear-gradient(transparent,#000b),url("${ASSET_NAMES.poster}")`;
    poster.style.backgroundSize = "cover";
    poster.style.backgroundPosition = "center";
  };
  asset.img.onload = apply;
  if (asset.img.complete && asset.img.naturalWidth > 0) apply();
}
