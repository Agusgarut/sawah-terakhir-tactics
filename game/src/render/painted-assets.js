// Painted illustration assets: a dusk terrace backdrop and large
// storybook sprites for every farmer class and pest kind. Loaded once;
// the canvas redraws when they arrive so the first paint never blocks.

const NAMES = ['arit', 'tombak', 'ketapel', 'dukun', 'bajak', 'layang',
  'wereng', 'tikus', 'keong', 'belalang', 'ular', 'babi', 'gagak', 'bandar'];

export const SPRITES = {};
export const BG = new Image();
BG.src = new URL('../../assets/sawah-bg.jpg', import.meta.url).href;

const loads = [BG, ...NAMES.map(name => {
  const img = new Image();
  img.src = new URL(`../../assets/${name}.png`, import.meta.url).href;
  SPRITES[name] = img;
  return img;
})];

export const assetsReady = Promise.all(loads.map(img =>
  img.complete ? Promise.resolve()
    : new Promise(res => { img.onload = res; img.onerror = res; })));

export function drawBackdropImage(ctx, alpha = 1) {
  if (!BG.complete || !BG.naturalWidth) return false;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(BG, 0, 0, 1280, 800);
  ctx.restore();
  return true;
}

// Draw a painted sprite standing on (cx, baseY) at the given height.
export function drawSprite(ctx, cls, cx, baseY, height, filter = null, alpha = 1) {
  const img = SPRITES[cls];
  if (!img || !img.complete || !img.naturalWidth) return false;
  const w = height * (img.naturalWidth / img.naturalHeight);
  ctx.save();
  if (filter) ctx.filter = filter;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, cx - w / 2, baseY - height, w, height);
  ctx.restore();
  return true;
}
