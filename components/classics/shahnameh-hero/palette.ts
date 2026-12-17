import * as THREE from "three";

/**
 * Approved Persian Miniature Diorama Color Palette
 * Bright, sunlit, joyful, handcrafted storybook aesthetic.
 */
export const PALETTE = {
  turquoise: "#278D91",
  turquoiseLight: "#49B7BA",
  turquoiseDeep: "#1A6368",
  cypressDark: "#1d3833",
  cypressMid: "#384a35",
  cypressLight: "#4B866E",
  stoneIvory: "#E8CDA5",
  stoneCream: "#F4E4C8",
  stoneWarm: "#D7B482",
  stoneShadow: "#B89365",
  stoneSlate: "#8E877D",
  gold: "#D9A441",
  goldBright: "#F3C866",
  goldDeep: "#A87824",
  crimson: "#A53432",
  crimsonBright: "#C94642",
  crimsonDeep: "#741F1E",
  skyBlue: "#83BED4",
  skyZenith: "#4E9BBC",
  skyHorizon: "#D9F0F4",
  foliageGreen: "#615932",
  foliageLight: "#b19452",
  foliageDeep: "#527536",
  terracotta: "#C86F4B",
  pomegranate: "#C83430",
  snow: "#F7FAFC",
  wood: "#7E5233",
  woodLight: "#A6734B",
  obsidian: "#2E272B",
  emeraldDragon: "#2A7D5B",
  saffronHorse: "#DC9B4F",
  creamMane: "#FAF0DC",
  sunWarm: "#FFF3D1",
  flowerGold: "#F2C14E",
  flowerPink: "#E47A8B",
  flowerWhite: "#FFFBF2",
} as const;

function makeCanvas(
  width: number,
  height: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural Persian Turquoise & Gold Girih / Shamseh Tilework
 */
export function createPersianTileTexture(
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);

  // Rich turquoise ceramic glaze base
  ctx.fillStyle = PALETTE.turquoise;
  ctx.fillRect(0, 0, size, size);

  // Subtle ceramic glaze variation
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "rgba(73, 183, 186, 0.25)");
  grad.addColorStop(0.5, "rgba(26, 99, 104, 0.15)");
  grad.addColorStop(1, "rgba(73, 183, 186, 0.2)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Draw 2x2 grid of 8-pointed Persian stars & diamond medallions
  const step = size / 2;
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const cx = gx * step + step / 2;
      const cy = gy * step + step / 2;

      // Deep teal recessed diamond frame
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = PALETTE.turquoiseDeep;
      ctx.beginPath();
      ctx.moveTo(0, -step * 0.46);
      ctx.lineTo(step * 0.46, 0);
      ctx.lineTo(0, step * 0.46);
      ctx.lineTo(-step * 0.46, 0);
      ctx.closePath();
      ctx.fill();

      // Golden border stroke
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 3;
      ctx.stroke();

      // 8-pointed star (Shamseh)
      ctx.fillStyle = PALETTE.turquoiseLight;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const angle = (i * Math.PI) / 8;
        const r = i % 2 === 0 ? step * 0.34 : step * 0.17;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.stoneCream;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center gold jewel dot
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(0, 0, step * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Subtle tile grout lines
  ctx.strokeStyle = "rgba(244, 228, 200, 0.32)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/**
 * Procedural Warm Ivory Sandstone Masonry
 */
function weather(ctx: CanvasRenderingContext2D, size: number) {
  const pixels = ctx.getImageData(0, 0, size, size);
  let seed = 517;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = (seed / 4294967296 - 0.58) * 44;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  for (let j = 0; j < 15; j++) {
    let x = (j * 31) % size,
      y = (j * 91) % size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < 12; i++) {
      x += Math.sin(i * 21 + j) * 3 + 1;
      y += Math.cos(i * 3 + j) * 3 + 1;
      ctx.lineTo(x, y);
    }
    ctx.lineWidth = 0.65;
    ctx.strokeStyle = "rgba(47,30,18,.39)";
    ctx.stroke();
  }
}

export function createIvoryStoneTexture(
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = PALETTE.stoneIvory;
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const shade = ((r * 7 + c * 13) & 7) - 3.5;
      const lum = Math.round(shade * 3.2);
      ctx.fillStyle = `rgb(${232 + lum}, ${205 + lum}, ${165 + lum})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      // Soft top highlight bevel
      ctx.fillStyle = "rgba(255, 248, 234, 0.35)";
      ctx.fillRect(x + 2, y + 2, colW - 4, 3);
    }
  }

  // Mortar lines
  ctx.strokeStyle = "rgba(158, 125, 86, 0.32)";
  ctx.lineWidth = 2;
  for (let r = 1; r < rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(size, r * rowH);
    ctx.stroke();
  }

  weather(ctx, size);
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/**
 * Procedural Charming Cobblestone Road Texture
 */
export function createCobblestoneTexture(
  repeatX = 2,
  repeatY = 18,
): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = "#776857";
  ctx.fillRect(0, 0, size, size);
  const rows = 9,
    h = size / rows;
  for (let i = 0; i < rows; i++) {
    const count = 4 + ((i * 7) % 4),
      w = size / count;
    for (let j = -1; j < count; j++) {
      const n = Math.sin(i * 74 + j * 47),
        x = j * w + (i % 2) * w * 0.5,
        y = i * h;
      const l = 176 + n * 27;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 1);
      ctx.lineTo(x + w - 4, y + 2 + n);
      ctx.lineTo(x + w - 1, y + 5);
      ctx.lineTo(x + w - 2, y + h - 4);
      ctx.lineTo(x + w - 7, y + h - 1);
      ctx.lineTo(x + 3, y + h - 1);
      ctx.lineTo(x + 1, y + h - 6);
      ctx.lineTo(x + 1, y + 4);
      ctx.closePath();
      ctx.fillStyle = "rgb(" + l + "," + (l - 15) + "," + (l - 35) + ")";
      ctx.fill();
      ctx.strokeStyle = "#d4c09b";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  weather(ctx, size);
  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/**
 * Procedural Epic Crimson & Gold Persian Banner / Derafsh Texture
 */
export function createBannerTexture(
  variant: "royal" | "kavyani" = "royal",
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 512);

  // Rich crimson tapestry base
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, PALETTE.crimsonBright);
  bg.addColorStop(0.5, PALETTE.crimson);
  bg.addColorStop(1, PALETTE.crimsonDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  // Ornamental gold frame
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 224, 480);

  ctx.strokeStyle = PALETTE.stoneCream;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 200, 456);

  if (variant === "kavyani") {
    // Derafsh-e Kavyani: Iconic 4-pointed golden star & turquoise jewels
    ctx.save();
    ctx.translate(128, 210);
    // Diagonal cross beams
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-78, -78);
    ctx.lineTo(78, 78);
    ctx.moveTo(78, -78);
    ctx.lineTo(-78, 78);
    ctx.stroke();

    // Central 8-point radiant star
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const r = i % 2 === 0 ? 74 : 28;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    // Turquoise centerpiece jewel
    ctx.fillStyle = PALETTE.turquoiseLight;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.stoneCream;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Corner gold medallions
    for (const [mx, my] of [
      [62, 84],
      [194, 84],
      [62, 344],
      [194, 344],
    ]) {
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Royal Persian Sunburst & Shamseh motif
    ctx.save();
    ctx.translate(128, 200);
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      const r = i % 2 === 0 ? 68 : 42;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.crimson;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Lower chevron bands
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 6;
    for (let y = 340; y <= 410; y += 28) {
      ctx.beginPath();
      ctx.moveTo(46, y);
      ctx.lineTo(128, y + 32);
      ctx.lineTo(210, y);
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * Procedural Illuminated Open Shahnameh Manuscript Texture (Tazhib)
 */
export function createManuscriptTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 340);

  // Warm illuminated parchment
  ctx.fillStyle = "#FBF2DC";
  ctx.fillRect(0, 0, 512, 340);

  // Center book gutter shadow
  const gutter = ctx.createLinearGradient(236, 0, 276, 0);
  gutter.addColorStop(0, "rgba(120, 88, 48, 0)");
  gutter.addColorStop(0.5, "rgba(120, 88, 48, 0.28)");
  gutter.addColorStop(1, "rgba(120, 88, 48, 0)");
  ctx.fillStyle = gutter;
  ctx.fillRect(236, 0, 40, 340);

  // Draw two symmetrical illuminated pages
  for (const offsetX of [20, 272]) {
    // Outer turquoise & gold Tazhib border
    ctx.strokeStyle = PALETTE.turquoise;
    ctx.lineWidth = 6;
    ctx.strokeRect(offsetX, 20, 220, 300);

    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(offsetX + 8, 28, 204, 284);

    // Top illuminated sarlowh (header arch)
    ctx.fillStyle = PALETTE.turquoise;
    ctx.beginPath();
    ctx.roundRect(offsetX + 18, 38, 184, 42, [16, 16, 4, 4]);
    ctx.fill();

    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.arc(offsetX + 110, 59, 13, 0, Math.PI * 2);
    ctx.fill();

    // Stylized two-column Persian couplet ink strokes
    ctx.strokeStyle = "#3A2B1D";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let row = 0; row < 9; row++) {
      const y = 102 + row * 22;
      // Right hemistich
      ctx.beginPath();
      ctx.moveTo(offsetX + 116, y);
      ctx.bezierCurveTo(
        offsetX + 145,
        y - 3,
        offsetX + 168,
        y + 3,
        offsetX + 194,
        y,
      );
      ctx.stroke();
      // Left hemistich
      ctx.beginPath();
      ctx.moveTo(offsetX + 26, y);
      ctx.bezierCurveTo(
        offsetX + 54,
        y + 3,
        offsetX + 78,
        y - 3,
        offsetX + 102,
        y,
      );
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * Procedural Sasanian Carved Stone Rosette Relief Texture
 */
export function createReliefTexture(
  repeatX = 3,
  repeatY = 1,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = PALETTE.stoneWarm;
  ctx.fillRect(0, 0, 256, 128);

  // Horizontal cornice bands
  ctx.fillStyle = PALETTE.stoneCream;
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillRect(0, 114, 256, 14);

  // Carved Persian lotus rosettes
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    const cy = 64;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = PALETTE.stoneShadow;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.stoneCream;
    for (let p = 0; p < 8; p++) {
      const a = (p * Math.PI) / 4;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

export interface DioramaMaterials {
  atlas: THREE.Texture;
  models: THREE.Group;
  low: boolean;
  stoneIvory: THREE.MeshStandardMaterial;
  stoneCream: THREE.MeshStandardMaterial;
  stoneWarm: THREE.MeshStandardMaterial;
  stoneMasonry: THREE.MeshStandardMaterial;
  stoneRelief: THREE.MeshStandardMaterial;
  tileTurquoise: THREE.MeshStandardMaterial;
  tilePlain: THREE.MeshStandardMaterial;
  tileDeep: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  goldBright: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  crimsonDeep: THREE.MeshStandardMaterial;
  cypressDark: THREE.MeshStandardMaterial;
  cypressMid: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  pomegranate: THREE.MeshStandardMaterial;
  snow: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  rockDark: THREE.MeshStandardMaterial;
  obsidian: THREE.MeshStandardMaterial;
  emeraldDragon: THREE.MeshStandardMaterial;
  saffronHorse: THREE.MeshStandardMaterial;
  creamMane: THREE.MeshStandardMaterial;
  skinWarm: THREE.MeshStandardMaterial;
  whiteRobe: THREE.MeshStandardMaterial;
  cloud: THREE.MeshStandardMaterial;
  cobblestone: THREE.MeshStandardMaterial;
  manuscript: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
}

export function createDioramaMaterials(
  atlas: THREE.Texture,
  low: boolean,
  models: THREE.Group,
): DioramaMaterials {
  const tileTex = createPersianTileTexture(2, 2);
  const stoneTex = createIvoryStoneTexture(0.32, 0.32);
  const cobbleTex = createCobblestoneTexture(1.28, 41);
  const reliefTex = createReliefTexture(3, 1);
  const manuscriptTex = createManuscriptTexture();

  const std = (
    color: string,
    opts: Partial<THREE.MeshStandardMaterialParameters> = {},
  ) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.72,
      metalness: 0.05,
      flatShading: false,
      ...opts,
    });

  return {
    atlas,
    models,
    low,
    stoneIvory: std(PALETTE.stoneIvory, { roughness: 0.78 }),
    stoneCream: std(PALETTE.stoneCream, { roughness: 0.72 }),
    stoneWarm: std(PALETTE.stoneWarm, { roughness: 0.8 }),
    stoneMasonry: new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: 0xb59676,
      bumpMap: stoneTex,
      bumpScale: 0.4,
      roughness: 0.82,
      metalness: 0.04,
    }),
    stoneRelief: new THREE.MeshStandardMaterial({
      map: reliefTex,
      roughness: 0.76,
      metalness: 0.06,
    }),
    tileTurquoise: new THREE.MeshStandardMaterial({
      map: tileTex,
      roughness: 0.34,
      metalness: 0.14,
    }),
    tilePlain: std(PALETTE.turquoise, { roughness: 0.36, metalness: 0.15 }),
    tileDeep: std(PALETTE.turquoiseDeep, { roughness: 0.4, metalness: 0.14 }),
    gold: std(PALETTE.gold, { roughness: 0.32, metalness: 0.62 }),
    goldBright: std(PALETTE.goldBright, {
      roughness: 0.28,
      metalness: 0.68,
      emissive: "#5E3F08",
      emissiveIntensity: 0.22,
    }),
    crimson: std(PALETTE.crimson, { roughness: 0.62, metalness: 0.06 }),
    crimsonDeep: std(PALETTE.crimsonDeep, { roughness: 0.68, metalness: 0.06 }),
    cypressDark: std(PALETTE.cypressDark, { roughness: 0.84 }),
    cypressMid: std(PALETTE.cypressMid, { roughness: 0.8 }),
    foliage: std(PALETTE.foliageGreen, { roughness: 0.82 }),
    foliageLight: std(PALETTE.foliageLight, { roughness: 0.8 }),
    wood: std(PALETTE.wood, { roughness: 0.85 }),
    terracotta: std(PALETTE.terracotta, { roughness: 0.76 }),
    pomegranate: std(PALETTE.pomegranate, { roughness: 0.42, metalness: 0.08 }),
    snow: std(PALETTE.snow, { roughness: 0.6, metalness: 0.02 }),
    rock: std("#796757", { roughness: 0.88 }),
    rockDark: std("#423a39", { roughness: 0.9 }),
    obsidian: std(PALETTE.obsidian, { roughness: 0.45, metalness: 0.28 }),
    emeraldDragon: std(PALETTE.emeraldDragon, {
      roughness: 0.42,
      metalness: 0.22,
    }),
    saffronHorse: std(PALETTE.saffronHorse, { roughness: 0.64 }),
    creamMane: std(PALETTE.creamMane, { roughness: 0.72 }),
    skinWarm: std("#E9BE96", { roughness: 0.68 }),
    whiteRobe: std("#F7F0E2", { roughness: 0.74 }),
    cloud: new THREE.MeshStandardMaterial({
      color: "#FFFFFF",
      roughness: 0.92,
      metalness: 0.0,
      flatShading: false,
      emissive: "#E2F2F7",
      emissiveIntensity: 0.18,
    }),
    cobblestone: new THREE.MeshStandardMaterial({
      map: cobbleTex,
      color: 0x927b62,
      bumpMap: cobbleTex,
      bumpScale: 0.32,
      roughness: 0.86,
      metalness: 0.02,
    }),
    manuscript: new THREE.MeshStandardMaterial({
      map: manuscriptTex,
      roughness: 0.55,
      metalness: 0.05,
      emissive: "#4F3B12",
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    }),
    textures: [tileTex, stoneTex, cobbleTex, reliefTex, manuscriptTex],
  };
}
