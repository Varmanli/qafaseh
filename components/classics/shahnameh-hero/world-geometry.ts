import { Reflector } from "three/addons/objects/Reflector.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three";
import {
  createBannerTexture,
  createDioramaMaterials,
  type DioramaMaterials,
} from "./palette";
import { createStylizedSkyMaterial } from "./shaders";
import {
  createCharbaghPool,
  createFireBrazier,
  createHeroicTent,
  createPersianArchGeometry,
  createPersianColumn,
  createPersianFortress,
  createWavingFlag,
} from "./generators/architecture";
import {
  buildFerdowsiMonument,
  buildHaftKhanDragon,
  buildSimurgh3D,
  sculpture,
  type SimurghHandles,
} from "./generators/characters";
import { buildAllNature, buildPomegranateTree } from "./generators/nature";
import {
  buildWildlifeAndMotes,
  type AnimatedBird,
  type AnimatedButterfly,
} from "./generators/wildlife";
import { getRoadCenterX, getRoadElevation, STATION_Z } from "./world-path";

export interface AnimatedWorldHandles {
  skyMesh: THREE.Mesh;
  skyUniforms: {
    uNight: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uTime: { value: number };
    uZenithColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
  };
  riverUniforms: { uTime: { value: number } };
  waterfallUniforms: Array<{ uTime: { value: number } }>;
  bannerUniforms: Array<{ uTime: { value: number } }>;
  flameUniforms: Array<{ uTime: { value: number } }>;

  swayingTrees: THREE.Object3D[];
  simurgh: SimurghHandles;
  birds: AnimatedBird[];
  butterflies: AnimatedButterfly[];
  moteUniforms: { uTime: { value: number }; uPixelRatio: { value: number } };
  ferdowsiBookGroup: THREE.Group;
  textures: THREE.Texture[];
}

/**
 * STATION 1: دروازهٔ شاهنامه (Grand Persian Miniature Gateway)
 * Camera opens with a panoramic view of the entire miniature valley, then glides
 * directly under this winged solar lintel!
 */
function buildStation1Gateway(
  mats: DioramaMaterials,
  royalBannerTex: THREE.Texture,
  bannerUniforms: Array<{ uTime: { value: number } }>,
  flameUniforms: Array<{ uTime: { value: number } }>,
): THREE.Group {
  const g = new THREE.Group();
  const z = STATION_Z.gateway;
  const x = getRoadCenterX(z);
  const y = getRoadElevation(z);
  g.name = "station";
  g.position.set(x, y, z);

  // Main pointed Persian gateway arch (wide & tall so camera passes cleanly through!)
  const panel = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  };
  // Monumental stepped pylons with recessed reliefs and a winged solar disk
  panel(19, 2.3, 3.5, 0, 10, 0, mats.stoneWarm);
  panel(19, 0.92, 3.65, 0, 10.18, 0, mats.stoneRelief);
  for (const side of [-1, 1]) {
    const tx = side * 7.12;
    panel(5.8, 12, 4.2, tx, 6, 0, mats.stoneMasonry);
    panel(4.75, 8.2, 0.26, tx, 5.7, 2.15, mats.stoneRelief);
    for (const off of [-2.38, 2.38]) {
      const col = createPersianColumn(mats, 10.8, 0.46);
      col.position.set(tx + off, 0, 2.45);
      g.add(col);
    }
    for (let i = 0; i < 5; i++)
      panel(
        6 + i * 0.25,
        0.32,
        4.6 + i * 0.28,
        tx,
        11.1 + i * 0.32,
        0,
        i === 1 ? mats.gold : mats.stoneWarm,
      );
    for (let i = 0; i < 9; i++)
      panel(0.42, 0.58, 4.56, tx + (i - 4) * 0.69, 12.8, 0, mats.stoneCream);
    panel(6.35, 1.2, 5.2, tx, 0.6, 0, mats.stoneWarm);
    for (let i = 0; i < 14; i++) {
      const wing = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.1, 1.25 - i * 0.05, 3, 6),
        mats.goldBright,
      );
      wing.position.set(side * (1 + i * 0.185), 9.83 + i * 0.04, 1.98);
      wing.rotation.z = side * 0.67;
      g.add(wing);
    }
    const flag = createWavingFlag(mats, royalBannerTex, bannerUniforms, {
      poleHeight: 7.4,
      width: 1.55,
      height: 3.2,
      phase: side * 1.4,
    });
    flag.position.set(side * 5.2, 0, 5.8);
    g.add(flag);

    // Ceremonial fire braziers flanking the entrance
    const brazier = createFireBrazier(mats, flameUniforms, side * 1.2, 0.92);
    brazier.position.set(side * 4.35, 0, 3.3);
    g.add(brazier);

    // Charming pomegranate trees beside the gateway courtyard
    const pom = buildPomegranateTree(mats, 1.05);
    pom.position.set(side * 12.8, 0, 4.6);
    g.add(pom);
  }

  const disk = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.17, 10, 42),
    mats.goldBright,
  );
  disk.position.set(0, 10.1, 2);
  g.add(disk);
  return g;
}

/**
 * STATION 2: دوران اساطیری (Mythic Era)
 * Golden Throne of Jamshid + Zahhak with Two Shoulder Serpents + Kaveh & Fereydun
 * raising the Derafsh-e Kavyani — beneath snow-capped Mount Damavand!
 */
function buildStation2Mythic(
  mats: DioramaMaterials,
  kavyaniBannerTex: THREE.Texture,
  bannerUniforms: Array<{ uTime: { value: number } }>,
  flameUniforms: Array<{ uTime: { value: number } }>,
): THREE.Group {
  const g = new THREE.Group();
  const z = STATION_Z.mythic;
  const x = getRoadCenterX(z);
  const y = getRoadElevation(z);
  g.name = "station";
  g.position.set(x, y, z);

  // --- LEFT SIDE: TAKHT-E JAMSHID (تخت طلایی جمشید) ---
  const throneGroup = new THREE.Group();
  throneGroup.position.set(-9.4, 0, -2.2);
  throneGroup.rotation.y = 0.42;

  // Two-tier Persepolis stepped stone terrace
  const step1 = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 3.1, 8.2),
    mats.stoneMasonry,
  );
  step1.position.y = -0.45;
  step1.castShadow = true;
  step1.receiveShadow = true;
  throneGroup.add(step1);

  const step2 = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.85, 6.4),
    mats.stoneCream,
  );
  step2.position.y = 1.52;
  step2.receiveShadow = true;
  throneGroup.add(step2);

  // Four fluted Persepolis columns supporting a gilded solar canopy
  for (const [cx, cz] of [
    [-3.4, -2.4],
    [3.4, -2.4],
    [-3.4, 2.4],
    [3.4, 2.4],
  ]) {
    const col = createPersianColumn(mats, 6.0, 0.36);
    col.position.set(cx, 1.95, cz);
    throneGroup.add(col);
  }

  // Turquoise & gold canopy roof
  const roofBase = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.65, 6.2),
    mats.stoneRelief,
  );
  roofBase.position.y = 8.25;
  roofBase.castShadow = true;
  throneGroup.add(roofBase);

  const roofGold = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.28, 6.6),
    mats.goldBright,
  );
  roofGold.position.y = 8.7;
  throneGroup.add(roofGold);

  // Golden Throne of Jamshid centered on the dais
  const king = sculpture(mats, 0, 5.5);
  king.position.set(0, 1.94, 0.9);
  throneGroup.add(king);
  for (const side of [-1, 1]) {
    const fire = createFireBrazier(mats, flameUniforms, side, 0.86);
    fire.position.set(side * 3, 1.96, 3.3);
    throneGroup.add(fire);
  }
  g.add(throneGroup);

  // --- RIGHT SIDE: ZAHHAK ON CRAGGY OUTCROP (ضحاک ماردوش) ---
  const zahhak = sculpture(mats, 3, 8.4);
  zahhak.position.set(7.4, 0.94, 0);
  zahhak.rotation.y = -0.26;
  g.add(zahhak);
  // A dark ridge behind the serpent king frames the warmer royal pavilion.
  const basalt = new THREE.MeshStandardMaterial({
    color: 0x493e45,
    vertexColors: true,
    roughness: 0.93,
  });
  for (let i = 0; i < 8; i++) {
    const source = mats.models.getObjectByName("Crag" + (i % 4));
    if (!(source instanceof THREE.Mesh)) continue;
    const spire = new THREE.Mesh(source.geometry, basalt);
    spire.scale.set(2.15, 3.8 + Math.sin(i * 2.35) * 1.6 + i * 0.45, 2.4);
    spire.position.set(5 + i * 1.72, 0.35, -5.7 + Math.sin(i) * 1.13);
    spire.rotation.z = (i - 4) * -0.066;
    spire.castShadow = true;
    spire.receiveShadow = true;
    g.add(spire);
  }
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.6, 4, 1, 12),
    mats.stoneRelief,
  );
  base.position.set(7.4, 0.48, 0);
  g.add(base);
  for (const side of [-1, 1]) {
    const brazier = createFireBrazier(mats, flameUniforms, side, 1.3);
    brazier.position.set(7.4 + side * 3.2, 0, 3);
    g.add(brazier);
    const hero = sculpture(mats, side === 1 ? 2 : 1, 4.9);
    hero.position.set(-4.4 + side * 1.37, 0.14, 5);
    hero.rotation.y = 0.15;
    g.add(hero);
  }
  const derafsh = createWavingFlag(mats, kavyaniBannerTex, bannerUniforms, {
    poleHeight: 9.2,
    width: 2.15,
    height: 4.2,
    phase: 0.7,
  });
  derafsh.position.set(-1.55, 0, 3.6);
  derafsh.rotation.y = 0.25;
  g.add(derafsh);

  return g;
}

/**
 * STATION 3: دوران پهلوانی (Heroic Era — The Showpiece!)
 * Rostam & Rakhsh + Iranian Mountain Fortress + Heroic War Tents +
 * Coiled Haft-Khan Dragon across the river + Soaring 3D Simurgh overhead!
 */
function buildStation3Heroic(
  mats: DioramaMaterials,
  royalBannerTex: THREE.Texture,
  bannerUniforms: Array<{ uTime: { value: number } }>,
  flameUniforms: Array<{ uTime: { value: number } }>,
): THREE.Group {
  const g = new THREE.Group();
  const z = STATION_Z.heroic;
  const x = getRoadCenterX(z);
  const y = getRoadElevation(z);
  g.name = "station";
  g.position.set(x, y, z);

  // --- CENTER-LEFT SHOWPIECE: ROSTAM & RAKHSH ---
  const rostamRakhsh = sculpture(mats, 4, 9.8);
  rostamRakhsh.position.set(-5.6, 0.3, 2.2);
  rostamRakhsh.rotation.y = 0.24;

  g.add(rostamRakhsh);
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.45, 0.72, 24),
    mats.stoneRelief,
  );
  dais.position.set(-5.6, -0.02, 2.2);
  dais.scale.z = 0.64;
  g.add(dais);

  // Twin heroic crimson banners framing Rostam
  for (const [fx, fz, ph] of [
    [-10.4, 4.6, 0.3],
    [-10.2, -1.8, 2.1],
  ]) {
    const flag = createWavingFlag(mats, royalBannerTex, bannerUniforms, {
      poleHeight: 6.8,
      width: 1.5,
      height: 3.0,
      phase: ph,
    });
    flag.position.set(fx, 0, fz);
    g.add(flag);
  }

  // --- RIGHT SIDE: MULTI-TOWERED IRANIAN FORTRESS (دژ ایرانی) ---
  const fortress = createPersianFortress(mats, royalBannerTex, bannerUniforms);
  fortress.position.set(13.6, 0, -5.6);
  fortress.rotation.y = -0.58;
  fortress.scale.setScalar(0.92);
  g.add(fortress);

  // --- HEROIC WAR TENTS (خیمه‌های پهلوانان) ---
  const tent1 = createHeroicTent(mats, true);
  tent1.position.set(6.4, 0, 5.8);
  tent1.rotation.y = -0.7;
  g.add(tent1);

  const tent2 = createHeroicTent(mats, false);
  tent2.position.set(9.8, 0, 8.8);
  tent2.rotation.y = -1.1;
  tent2.scale.setScalar(0.86);
  g.add(tent2);

  // Glowing camp fire brazier near the tents
  const campFire = createFireBrazier(mats, flameUniforms, 1.9, 0.9);
  campFire.position.set(4.5, 0, 3.6);
  g.add(campFire);

  // --- LEFT-REAR CRAG: STYLIZED HAFT-KHAN DRAGON (اژدهای هفت‌خوان) ---
  const dragon = buildHaftKhanDragon(mats);
  dragon.position.set(-12.5, 0.2, -6.5);
  dragon.rotation.y = 1.2;
  dragon.scale.setScalar(1.22);
  g.add(dragon);

  return g;
}

/**
 * STATION 4: دوران تاریخی (Historical Era — Sasanian Splendor)
 * Iconic Taq-e Kasra parabolic vault (camera passes right through!) +
 * Sasanian blind arcades + Charbagh reflecting pools + Royal Throne + Carved Reliefs.
 */
function buildStation4Historical(
  mats: DioramaMaterials,
  flameUniforms: Array<{ uTime: { value: number } }>,
): THREE.Group {
  const g = new THREE.Group();
  const z = STATION_Z.historical;
  const x = getRoadCenterX(z);
  const y = getRoadElevation(z);
  g.name = "station";
  g.position.set(x, y, z);

  // --- ICONIC TAQ-E KASRA (طاق کسری) ASTRIDE THE CEREMONIAL ROAD ---
  const iwanWall = new THREE.Mesh(
    createPersianArchGeometry(16.6, 13.8, 8.8, 10.2, 6.2),
    mats.stoneMasonry,
  );
  iwanWall.castShadow = true;
  iwanWall.receiveShadow = true;
  g.add(iwanWall);

  // Carved Sasanian stone rosette relief band across the grand facade
  const reliefBand = new THREE.Mesh(
    new THREE.BoxGeometry(16.8, 1.4, 6.4),
    mats.stoneRelief,
  );
  reliefBand.position.y = 11.4;
  g.add(reliefBand);

  // Turquoise tilework crown strip & golden crest
  const crownTile = new THREE.Mesh(
    new THREE.BoxGeometry(16.9, 0.72, 6.5),
    mats.stoneRelief,
  );
  crownTile.position.y = 12.6;
  g.add(crownTile);

  const goldenCap = new THREE.Mesh(
    new THREE.BoxGeometry(17.2, 0.35, 6.7),
    mats.gold,
  );
  goldenCap.position.y = 13.9;
  g.add(goldenCap);

  // Carved archivolt with alternating stone voussoirs.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const t = (i + 0.5) / 14;
      const x = 4.4 * (1 - t * t * 0.92 - 0.08 * t);
      const y = 6.324 + 5.304 * t - 1.428 * t * t;
      const angle = Math.atan2(4.4 * (1.84 * t + 0.08), 5.304 - 2.856 * t);
      const key = new THREE.Mesh(
        new THREE.BoxGeometry(
          0.37,
          (Math.hypot(4.4 * (1.84 * t + 0.08), 5.304 - 2.856 * t) / 14) * 0.94,
          0.34,
        ),
        i % 4 === 0 ? mats.gold : mats.stoneCream,
      );
      key.position.set(
        side * (x + 0.22 * Math.cos(angle)),
        y + 0.22 * Math.sin(angle),
        4.41,
      );
      key.rotation.z = side * angle;
      key.castShadow = true;
      g.add(key);
    }
  }
  // Flanking multi-story Sasanian blind-arcade palace wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 9.8, 4.4),
      mats.stoneIvory,
    );
    wing.position.set(side * 11.8, 4.9, 0.4);
    wing.castShadow = true;
    wing.receiveShadow = true;
    g.add(wing);

    const wingTile = new THREE.Mesh(
      new THREE.BoxGeometry(7.35, 0.9, 4.55),
      mats.stoneRelief,
    );
    wingTile.position.set(side * 11.8, 8.8, 0.4);
    g.add(wingTile);

    // Recessed two-storey arcades
    for (let row = 0; row < 2; row++)
      for (let a = -1; a <= 1; a++) {
        const arch = new THREE.Mesh(
          createPersianArchGeometry(2.36, 4, 1.46, 3.36, 0.82),
          mats.stoneMasonry,
        );
        arch.position.set(side * 11.8 + a * 2.36, row * 4, 3.08);
        arch.castShadow = true;
        g.add(arch);
        const inset = new THREE.Mesh(
          new THREE.BoxGeometry(1.86, 3.65, 0.06),
          mats.wood,
        );
        inset.position.set(arch.position.x, row * 4 + 1.85, 2.62);
        g.add(inset);
      }
    if (side === 1)
      for (let a = 0; a < 4; a++) {
        const rib = new THREE.Mesh(
          createPersianArchGeometry(
            10.6 - a * 0.42,
            11.36 - a * 0.27,
            10.1 - a * 0.42,
            11.04 - a * 0.27,
            0.3,
          ),
          a === 2 ? mats.gold : mats.stoneWarm,
        );
        rib.position.set(0, 0, 3.3 + a * 0.28);
        g.add(rib);
      }
    const pool = createCharbaghPool(mats, 3.4, 9.2);
    pool.position.set(side * 6.8, 0, 10.6);
    g.add(pool);

    // Fluted Persian columns flanking the approach avenue
    for (const cz of [7.2, 13.8]) {
      const col = createPersianColumn(mats, 5.4, 0.34);
      col.position.set(side * 4.2, 0, cz);
      g.add(col);
    }

    // Fire braziers guarding Taq-e Kasra
    const brazier = createFireBrazier(mats, flameUniforms, side * 2.4, 0.85);
    brazier.position.set(side * 5.2, 0, 4.4);
    g.add(brazier);
  }

  return g;
}

/**
 * STATION 5: میراث فردوسی (Poetic Elevated Sanctuary Overlooking the Whole World)
 * Stylized Statue of Ferdowsi + Open Illuminated Shahnameh on carved Rahle +
 * Lush Persian Charbagh Garden, stepped memorial & Blooming Pomegranates!
 */
function manuscriptPages(paper: THREE.Texture) {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(paper.image as HTMLImageElement, 0, 0, c.width, c.height);
  // Opening verses, local original_text_blocks, shahname/aghaz/sh1.
  const verses = [
    [
      "به نام خداوندِ جان و خرد",
      "کز این برتر، اندیشه، بر نگذرد",
      "خداوندِ نام و خداوندِ جای",
      "خداوندِ روزی‌دِهِ رهنمای",
    ],
    [
      "خداوندِ کیوان و گَردان‌سپهر",
      "فروزندهٔ ماه و ناهید و مِهر",
      "ز نام و نشان و گمان، برتر است",
      "نگارندهٔ بَرشده‌پیکر است",
    ],
  ];
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.font = "bold 40px Tahoma";
  for (let page = 0; page < 2; page++) {
    const x = page === 0 ? 1138 : 398;
    const bg = ctx.createLinearGradient(x - 302, 0, x + 302, 0);
    bg.addColorStop(0, "#cfb584");
    bg.addColorStop(0.48, "#f6e5bc");
    bg.addColorStop(1, "#e3c78d");
    ctx.fillStyle = bg;
    ctx.fillRect(x - 306, 255, 612, 594);
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = i % 2 ? "#1b4549" : "#bb8931";
      ctx.lineWidth = i % 2 ? 2 : 6;
      ctx.strokeRect(x - 299 + i * 7, 262 + i * 7, 598 - i * 14, 580 - i * 14);
    }
    ctx.fillStyle = "#341b11";
    verses[page].forEach((line, i) =>
      ctx.fillText(line, x, 407 + i * 106, 492),
    );
    ctx.fillStyle = "#87362b";
    ctx.font = "20px Tahoma";
    ctx.fillText("✦", x, 560);
    ctx.font = "bold 40px Tahoma";
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function garden(g: THREE.Group, m: DioramaMaterials) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#ffe7a5");
  gradient.addColorStop(0.18, "#ffac4399");
  gradient.addColorStop(1, "#ed650000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new THREE.CanvasTexture(c);
  m.textures.push(glow);
  const halo = new THREE.SpriteMaterial({
    map: glow,
    opacity: 0.46,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const light = new THREE.MeshBasicMaterial({ color: 0xffdb8c });
  const water = [];
  for (const side of [-1, 1]) {
    const x = side * 4.82;
    const plane = new THREE.PlaneGeometry(4.24, 11.8);
    plane.translate(x, -5.15, 0);
    water.push(plane);
    for (const dx of [-2.19, 2.19]) {
      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.19, 12.2),
        m.stoneIvory,
      );
      curb.position.set(x + dx, 0.74, 5.15);
      g.add(curb);
    }
    for (const z of [1.45, 4.8, 8.1, 11.1]) {
      const post = new THREE.Group();
      post.position.set(side * 2.59, 0.75, z);
      g.add(post);
      const stand = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            [0.34, 0],
            [0.34, 0.12],
            [0.19, 0.23],
            [0.13, 0.66],
            [0.28, 0.8],
            [0.28, 0.87],
          ].map(([a, b]) => new THREE.Vector2(a, b)),
          12,
        ),
        m.stoneRelief,
      );
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.19, 0.47, 8),
        light,
      );
      lamp.position.y = 1.1;
      const top = new THREE.Mesh(
        new THREE.LatheGeometry(
          [
            [0.27, 1.31],
            [0.29, 1.37],
            [0.14, 1.43],
            [0.045, 1.62],
            [0, 1.71],
          ].map(([a, b]) => new THREE.Vector2(a, b)),
          8,
        ),
        m.goldBright,
      );
      const effect = new THREE.Sprite(halo);
      effect.scale.setScalar(1.72);
      effect.position.set(0, 1.12, 0.25);
      post.add(stand, lamp, top, effect);
    }
  }
  const geo = mergeGeometries(water);
  const pond = m.low
    ? new THREE.Mesh(geo, m.tileDeep)
    : new Reflector(geo, {
        textureWidth: 512,
        textureHeight: 384,
        multisample: 0,
        color: 0x639093,
        clipBias: 0.003,
      });
  pond.name = "pool";
  pond.rotation.x = -Math.PI / 2;
  pond.position.y = 0.705;
  g.add(pond);
}
function buildStation5FerdowsiSanctuary(
  mats: DioramaMaterials,
  royalBannerTex: THREE.Texture,
  bannerUniforms: Array<{ uTime: { value: number } }>,
): { group: THREE.Group; bookGroup: THREE.Group } {
  const g = new THREE.Group();
  const z = STATION_Z.ferdowsi;
  const x = getRoadCenterX(z);
  const y = getRoadElevation(z);
  g.name = "station";
  g.position.set(x, y, z);

  const marble = mats.stoneIvory.clone();
  const slab = document.createElement("canvas");
  slab.width = slab.height = 512;
  const stone = slab.getContext("2d")!;
  stone.fillStyle = "#ccc6b8";
  stone.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 310; i++) {
    stone.beginPath();
    for (let j = 0; j <= 128; j++) {
      const v = j * 4;
      const u =
        i * 3.1 -
        250 +
        v * 0.49 +
        18 * Math.sin(v * 0.034 + i * 0.13) +
        9 * Math.sin(v * 0.121 + i * 0.23) +
        2 * Math.sin(j * 2.2 + i);
      stone.lineTo(u, v);
    }
    stone.strokeStyle = i % 13 === 0 ? "#423e393a" : "#82786614";
    stone.lineWidth = (i % 4) + 0.7;
    stone.stroke();
  }
  const marbleMap = new THREE.CanvasTexture(slab);
  marbleMap.wrapS = marbleMap.wrapT = THREE.RepeatWrapping;
  marbleMap.repeat.set(3, 3);
  marbleMap.colorSpace = THREE.SRGBColorSpace;
  mats.textures.push(marbleMap);
  marble.map = marbleMap;
  marble.roughness = 0.39;
  marble.color.set(0xa6b7c3);
  // Veined marble court and reflection pools
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(13.8, 15.0, 0.65, 12),
    marble,
  );
  plaza.position.y = 0.32;
  plaza.receiveShadow = true;
  g.add(plaza);
  garden(g, mats);

  // Turquoise ornamental ring inlaid in the courtyard floor
  const inset = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 4.38, 0.26),
    mats.stoneRelief,
  );
  inset.position.set(0, 6.6, -7.2);
  g.add(inset);
  const rim = new THREE.PointLight(0xffc378, 28, 9);
  rim.position.set(-2.7, 6.6, 0.55);
  g.add(rim);
  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 7.6, 24),
    mats.tilePlain,
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.67;
  g.add(floorRing);

  // Centerpiece: Hakim Ferdowsi Monument & Open Illuminated Shahnameh Book
  const monument = buildFerdowsiMonument(mats);
  monument.group.position.set(0, 0.65, -1.6);
  monument.group.scale.setScalar(1.22);
  g.add(monument.group);

  // Curved Sasanian-style Persian colonnade backdrop framing Ferdowsi
  for (let i = 0; i < 6; i++) {
    const terrace = new THREE.Mesh(
      new THREE.BoxGeometry(19 - i * 1.55, 0.56, 10 - i * 0.68),
      marble,
    );
    terrace.position.set(0, 0.87 + i * 0.54, -10.3);
    g.add(terrace);
  }
  const tomb = new THREE.Mesh(
    new THREE.BoxGeometry(10, 5.5, 6),
    mats.stoneCream,
  );
  tomb.position.set(0, 6.55, -10.3);
  g.add(tomb);
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(10.5 + i * 0.55, 0.42, 6.5 + i * 0.5),
      i === 0 ? mats.stoneRelief : mats.stoneIvory,
    );
    band.position.set(0, 9.2 + i * 0.42, -10.3);
    g.add(band);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const col = createPersianColumn(mats, 5.65, 0.38);
      col.position.set(side * (3.2 + 1.3 * i), 3.6, -7.03);
      g.add(col);
    }
    // Pomegranate trees & banners framing the garden
    const pom = buildPomegranateTree(mats, 1.15);
    pom.position.set(side * 10.5, 0.4, 7.6);
    g.add(pom);

    const flag = createWavingFlag(mats, royalBannerTex, bannerUniforms, {
      poleHeight: 6.4,
      width: 1.35,
      height: 2.7,
      phase: side * 0.9,
    });
    flag.position.set(side * 7.8, 0.65, -7.2);
    g.add(flag);
  }

  return { group: g, bookGroup: monument.bookGroup };
}

/**
 * Assemble the complete, unified, continuous Shahnameh world
 */
export function buildShahnamehWorld(
  isLowPower: boolean,
  assets: THREE.Texture[],
  models: THREE.Group,
): {
  worldGroup: THREE.Group;
  handles: AnimatedWorldHandles;
} {
  const worldGroup = new THREE.Group();
  const [atlas, relief, bump, manuscript, banner] = assets;
  for (const tex of [atlas, relief, manuscript, banner])
    tex.colorSpace = THREE.SRGBColorSpace;
  atlas.flipY = false;
  atlas.needsUpdate = true;
  const mats = createDioramaMaterials(atlas, isLowPower, models);
  mats.stoneRelief.map = relief;
  mats.stoneRelief.bumpMap = bump;
  mats.stoneRelief.bumpScale = 0.24;
  const ink = manuscriptPages(manuscript);
  mats.textures.push(ink);
  mats.manuscript.map = ink;
  mats.manuscript.emissiveMap = ink;
  mats.manuscript.emissive.set(0xffcf92);
  mats.manuscript.emissiveIntensity = 0.28;

  const royalBannerTex = banner;
  const kavyaniBannerTex = createBannerTexture("kavyani");
  mats.textures.push(kavyaniBannerTex);

  const bannerUniforms: Array<{ uTime: { value: number } }> = [];
  const flameUniforms: Array<{ uTime: { value: number } }> = [];

  // 1. Bright Persian Miniature Sky Dome
  const skyObj = createStylizedSkyMaterial();
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(280, 28, 20),
    skyObj.material,
  );
  worldGroup.add(skyMesh);

  // 2. Continuous Terrain, Cobblestone Road, Turquoise River, Bridges, Waterfalls, Mountains, Trees, Clouds
  const nature = buildAllNature(mats, isLowPower);
  worldGroup.add(nature.group);

  // 3. All 5 Narrative Stations inside the single unified miniature valley
  worldGroup.add(
    buildStation1Gateway(mats, royalBannerTex, bannerUniforms, flameUniforms),
  );
  worldGroup.add(
    buildStation2Mythic(mats, kavyaniBannerTex, bannerUniforms, flameUniforms),
  );
  worldGroup.add(
    buildStation3Heroic(mats, royalBannerTex, bannerUniforms, flameUniforms),
  );
  worldGroup.add(buildStation4Historical(mats, flameUniforms));

  const st5 = buildStation5FerdowsiSanctuary(
    mats,
    royalBannerTex,
    bannerUniforms,
  );
  worldGroup.add(st5.group);

  // 4. Sculpted 3D Soaring Simurgh
  const simurgh = buildSimurgh3D(mats);
  simurgh.group.scale.setScalar(1.88);
  worldGroup.add(simurgh.group);

  // 5. Living Wildlife (Birds, Butterflies) & Sunlit Motes
  const wildlife = buildWildlifeAndMotes(mats, isLowPower);
  worldGroup.add(wildlife.group);

  // Soft occlusion at the base of each sculpture is also visible without shadow maps.
  const contact = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 st;void main(){gl_FragColor=vec4(.04,.023,.014,.61*(1.-smoothstep(.04,.5,length(st-.5))));}",
  });
  worldGroup.traverse((o) => {
    if (
      !(o instanceof THREE.Mesh) ||
      ![
        "Jamshid",
        "Kaveh",
        "Fereydun",
        "Zahhak",
        "Rakhsh",
        "Ferdowsi",
      ].includes(o.name)
    )
      return;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.69, 0.38), contact);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    if (o.name === "Rakhsh") shadow.position.set(-0.19, 0.01, 0);
    o.parent?.add(shadow);
  });
  const handles: AnimatedWorldHandles = {
    skyMesh,
    skyUniforms: skyObj.uniforms,
    riverUniforms: nature.riverUniforms,
    waterfallUniforms: nature.waterfallUniforms,
    bannerUniforms,
    flameUniforms,

    swayingTrees: nature.swayingTrees,
    simurgh,
    birds: wildlife.birds,
    butterflies: wildlife.butterflies,
    moteUniforms: wildlife.moteUniforms,
    ferdowsiBookGroup: st5.bookGroup,
    textures: mats.textures,
  };

  return { worldGroup, handles };
}
