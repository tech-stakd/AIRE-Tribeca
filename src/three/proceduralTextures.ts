import * as THREE from 'three';

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/**
 * Procedural 1883 Tribeca historic running-bond brick albedo + bump textures.
 */
export function createHistoricBrickTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const [albedoCanvas, ctx] = createCanvas(size, size);
  const [bumpCanvas, bCtx] = createCanvas(size, size);

  // Mortar base
  ctx.fillStyle = '#3A312B';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#252525';
  bCtx.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 8;
  const rowH = size / rows;
  const colW = size / cols;
  const mortar = 3;

  // Deterministic pseudo-random for authentic warm brick patina
  let seed = 1883;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967295;
  };

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;

      const v = rand();
      const red = Math.floor(88 + v * 34);
      const green = Math.floor(54 + v * 20);
      const blue = Math.floor(42 + v * 14);
      ctx.fillStyle = `rgb(${red},${green},${blue})`;
      ctx.fillRect(x + mortar, y + mortar, colW - mortar * 2, rowH - mortar * 2);

      // Subtle soot / weathered mineral variation per brick
      ctx.fillStyle = `rgba(22,16,12,${(rand() * 0.28).toFixed(2)})`;
      ctx.fillRect(x + mortar, y + mortar, colW - mortar * 2, (rowH - mortar * 2) * 0.45);

      const bumpLum = Math.floor(175 + rand() * 55);
      bCtx.fillStyle = `rgb(${bumpLum},${bumpLum},${bumpLum})`;
      bCtx.fillRect(x + mortar, y + mortar, colW - mortar * 2, rowH - mortar * 2);
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Procedural stone micro-relief bump/roughness map paired with generated honed travertine albedo.
 */
export function createTravertineBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);
  ctx.fillStyle = '#B8B8B8';
  ctx.fillRect(0, 0, size, size);

  let seed = 409;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967295;
  };

  // Horizontal sedimentary veins
  for (let i = 0; i < 65; i++) {
    const y = rand() * size;
    const h = 1 + rand() * 4;
    const lum = Math.floor(140 + rand() * 70);
    ctx.fillStyle = `rgba(${lum},${lum},${lum},0.32)`;
    ctx.fillRect(0, y, size, h);
  }

  // Subtle natural travertine pores
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 2 + rand() * 8;
    const h = 1 + rand() * 2;
    ctx.fillStyle = 'rgba(70,70,70,0.4)';
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Procedural warm timber grain for 1883 structural loft ceiling beams & spa benches.
 */
export function createTimberTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = createCanvas(size, size);
  ctx.fillStyle = '#4B3626';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.14) * 10 + Math.cos(y * 0.05) * 8;
    const r = Math.min(255, Math.max(0, Math.floor(72 + wave)));
    const g = Math.min(255, Math.max(0, Math.floor(51 + wave * 0.7)));
    const b = Math.min(255, Math.max(0, Math.floor(35 + wave * 0.5)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Soft radial mist / steam puff sprite texture (zero external file dependency).
 */
export function createSteamParticleTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = createCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(246, 238, 224, 0.34)');
  grad.addColorStop(0.45, 'rgba(235, 222, 200, 0.14)');
  grad.addColorStop(1, 'rgba(235, 222, 200, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft grounded radial contact shadow disc texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = createCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(12, 10, 8, 0.65)');
  grad.addColorStop(0.6, 'rgba(12, 10, 8, 0.25)');
  grad.addColorStop(1, 'rgba(12, 10, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Silky Gaussian radial amber aura for candle flames (zero hard circular edges).
 */
export function createCandleGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = createCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 224, 160, 0.85)');
  grad.addColorStop(0.22, 'rgba(255, 174, 82, 0.42)');
  grad.addColorStop(0.55, 'rgba(220, 122, 42, 0.12)');
  grad.addColorStop(1.0, 'rgba(220, 122, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

