import * as THREE from "three";
import { type DioramaMaterials } from "../palette";
import {
  createStylizedFlameMaterial,
  createWavingBannerMaterial,
} from "../shaders";

/**
 * 1. Extruded Authentic Persian Pointed Arch (طاق جناغی) Wall
 */
export function createPersianArchGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const hw = outerW * 0.5;
  const ihw = innerW * 0.5;
  const springY = innerH * 0.62;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, outerH);
  shape.lineTo(hw, outerH);
  shape.lineTo(hw, 0);
  shape.lineTo(ihw, 0);
  shape.lineTo(ihw, springY);
  // Pointed Persian arch curve
  shape.quadraticCurveTo(ihw * 0.92, innerH * 0.88, 0, innerH);
  shape.quadraticCurveTo(-ihw * 0.92, innerH * 0.88, -ihw, springY);
  shape.lineTo(-ihw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * 2. Bulbous Persian Turquoise Dome (گنبد فیروزه‌ای) via LatheGeometry
 */
export function createTurquoiseDome(
  mats: DioramaMaterials,
  radius = 2.2,
  height = 3.2,
): THREE.Group {
  const g = new THREE.Group();

  // Drum base with turquoise tilework
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 0.96, height * 0.28, 12),
    mats.stoneRelief,
  );
  drum.position.y = height * 0.14;
  drum.castShadow = true;
  g.add(drum);

  // Golden ring molding
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, 0.1, 6, 16),
    mats.gold,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = height * 0.28;
  g.add(ring);

  // Sculpted bulbous Persian dome profile
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(radius * 0.92, 0),
    new THREE.Vector2(radius * 1.06, height * 0.24),
    new THREE.Vector2(radius * 0.94, height * 0.52),
    new THREE.Vector2(radius * 0.56, height * 0.78),
    new THREE.Vector2(radius * 0.18, height * 0.94),
    new THREE.Vector2(0, height * 1.02),
  ];
  const domeGeo = new THREE.LatheGeometry(pts, 14);
  const dome = new THREE.Mesh(domeGeo, mats.tilePlain);
  dome.position.y = height * 0.28;
  dome.castShadow = true;
  g.add(dome);

  // Golden Alam spire finial on top
  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.07, height * 0.34, 6),
    mats.goldBright,
  );
  spire.position.y = height * 1.44;
  g.add(spire);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(radius * 0.12, 0),
    mats.goldBright,
  );
  orb.position.y = height * 1.42;
  g.add(orb);

  return g;
}

/**
 * 3. Fluted Persian Column with Stepped Base & Gilded Twin-Volute Capital
 */
export function createPersianColumn(
  mats: DioramaMaterials,
  height = 6.2,
  radius = 0.42,
): THREE.Group {
  const g = new THREE.Group();

  // Two-tier stepped stone plinth
  const base1 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.1, 0.4, radius * 3.1),
    mats.stoneWarm,
  );
  base1.position.y = 0.2;
  base1.receiveShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.25, radius * 1.4, 0.45, 8),
    mats.stoneCream,
  );
  base2.position.y = 0.62;
  g.add(base2);

  // Fluted shaft
  const shaftH = height - 1.55;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, shaftH, 64),
    mats.stoneCream,
  );
  const p = shaft.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = 1 + 0.046 * Math.cos(16 * Math.atan2(z, x));
    p.setXYZ(i, x * r, p.getY(i), z * r);
  }
  shaft.geometry.computeVertexNormals();
  shaft.position.y = 0.85 + shaftH * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Turquoise & gold collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.06, radius * 0.92, 0.36, 10),
    mats.tilePlain,
  );
  collar.position.y = 0.85 + shaftH + 0.16;
  g.add(collar);

  // Stylized Persepolis twin-volute / bull-head gilded capital
  const capBlock = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.2, 0.52, radius * 1.5),
    mats.gold,
  );
  capBlock.position.y = height - 0.26;
  capBlock.castShadow = true;
  g.add(capBlock);

  for (const sx of [-1, 1]) {
    const volute = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.36, radius * 0.36, radius * 1.4, 8),
      mats.goldBright,
    );
    volute.rotation.x = Math.PI / 2;
    volute.position.set(sx * radius * 1.48, height - 0.28, 0);
    g.add(volute);
  }

  return g;
}

/**
 * 4. Waving Crimson & Gold Persian Banner on Gilded Pole
 */
export function createWavingFlag(
  mats: DioramaMaterials,
  bannerTex: THREE.Texture,
  bannerUniforms: Array<{ uTime: { value: number } }>,
  opts: {
    poleHeight?: number;
    width?: number;
    height?: number;
    phase?: number;
  } = {},
): THREE.Group {
  const poleH = opts.poleHeight ?? 6.2;
  const bw = opts.width ?? 1.55;
  const bh = opts.height ?? 3.1;
  const phase = opts.phase ?? 0;

  const g = new THREE.Group();

  // Turned stone pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.44, 0.5, 8),
    mats.stoneCream,
  );
  ped.position.y = 0.25;
  g.add(ped);

  // Pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.085, poleH, 8),
    mats.wood,
  );
  pole.position.y = poleH * 0.5;
  pole.castShadow = true;
  g.add(pole);

  // Golden spear finial
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.55, 6),
    mats.goldBright,
  );
  tip.position.y = poleH + 0.26;
  g.add(tip);

  // Horizontal crossbar
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, bw + 0.45, 6),
    mats.gold,
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, poleH - 0.35, 0.15);
  g.add(bar);

  // Animated waving banner cloth
  const waveMat = createWavingBannerMaterial(bannerTex, phase);
  bannerUniforms.push(waveMat.uniforms);
  const clothGeo = new THREE.PlaneGeometry(bw, bh, 8, 12);
  const cloth = new THREE.Mesh(clothGeo, waveMat.material);
  cloth.position.set(0, poleH - 0.35 - bh * 0.5, 0.16);
  g.add(cloth);

  return g;
}

/**
 * 5. Sculpted Persian Fire Brazier with Dancing Stylized Flame
 */
export function createFireBrazier(
  mats: DioramaMaterials,
  flameUniforms: Array<{ uTime: { value: number } }>,
  phase = 0,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.65, 0.45, 8),
    mats.stoneWarm,
  );
  base.position.y = 0.22;
  g.add(base);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.32, 0.85, 8),
    mats.gold,
  );
  stem.position.y = 0.85;
  g.add(stem);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.36, 0.52, 8),
    mats.goldBright,
  );
  bowl.position.y = 1.48;
  bowl.castShadow = true;
  g.add(bowl);

  const flameObj = createStylizedFlameMaterial(phase);
  flameUniforms.push(flameObj.uniforms);
  const flameGeo = new THREE.PlaneGeometry(1.1, 1.55, 4, 8);
  const f1 = new THREE.Mesh(flameGeo, flameObj.material);
  f1.name = "brazier";
  f1.position.y = 2.38;
  const f2 = f1.clone();
  f2.name = "";
  f2.rotation.y = Math.PI / 2;
  g.add(f1, f2);

  g.scale.setScalar(scale);
  return g;
}

/**
 * 6. Stylized Conical Heroic Persian War Tent (خیمه پهلوانان)
 */
export function createHeroicTent(
  mats: DioramaMaterials,
  primaryCrimson = true,
): THREE.Group {
  const g = new THREE.Group();

  // Octagonal tent base walls
  const wallMat = primaryCrimson ? mats.stoneCream : mats.tilePlain;
  const roofMat = primaryCrimson ? mats.crimson : mats.crimsonDeep;

  const walls = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.35, 1.8, 8),
    wallMat,
  );
  walls.position.y = 0.9;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Decorative gold belt around eaves
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(2.22, 0.1, 6, 12),
    mats.gold,
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.82;
  g.add(belt);

  // Conical canopy roof
  const roof = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(2.55, -1.2),
        new THREE.Vector2(2.27, -1.04),
        new THREE.Vector2(1.22, -0.58),
        new THREE.Vector2(0.5, 0.19),
        new THREE.Vector2(0.13, 1.23),
      ],
      48,
    ),
    roofMat,
  );
  const p = roof.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = 1 + 0.044 * Math.cos(Math.atan2(x, z) * 16);
    p.setXYZ(i, x * r, p.getY(i), z * r);
  }
  roof.geometry.computeVertexNormals();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rope = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.LineCurve3(
          new THREE.Vector3(2.41 * Math.cos(a), 1.84, 2.41 * Math.sin(a)),
          new THREE.Vector3(3.22 * Math.cos(a), 0, 3.22 * Math.sin(a)),
        ),
        1,
        0.025,
        4,
      ),
      mats.wood,
    );
    g.add(rope);
  }
  roof.position.y = 3.0;
  roof.castShadow = true;
  g.add(roof);

  // Golden finial
  const finial = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    mats.goldBright,
  );
  finial.position.y = 4.35;
  g.add(finial);

  // Dark arched doorway flap
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.35, 0.25),
    mats.obsidian,
  );
  door.position.set(0, 0.68, 2.2);
  g.add(door);

  return g;
}

/**
 * 7. Multi-Towered Iranian Mountain Fortress (دژ ایرانی)
 */
export function createPersianFortress(
  mats: DioramaMaterials,
  bannerTex: THREE.Texture,
  bannerUniforms: Array<{ uTime: { value: number } }>,
): THREE.Group {
  const g = new THREE.Group();

  // Main fortified keep body
  const keep = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 7.6, 8.2),
    mats.stoneMasonry,
  );
  keep.position.y = 3.8;
  keep.castShadow = true;
  keep.receiveShadow = true;
  g.add(keep);

  // Turquoise tile decorative frieze along upper wall
  const frieze = new THREE.Mesh(
    new THREE.BoxGeometry(11.75, 0.85, 8.45),
    mats.stoneRelief,
  );
  frieze.position.y = 6.8;
  g.add(frieze);

  // Stepped crenellations (کنگره) along top parapet
  for (let x = -5.0; x <= 5.0; x += 1.42) {
    for (const z of [-4.0, 4.0]) {
      const merlon = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.85, 0.45),
        mats.stoneCream,
      );
      merlon.position.set(x, 8.0, z);
      g.add(merlon);
    }
  }

  // Four corner cylindrical watchtowers
  const towerPositions: Array<[number, number, number]> = [
    [-5.8, 0, 4.1],
    [5.8, 0, 4.1],
    [-5.8, 0, -4.1],
    [5.8, 0, -4.1],
  ];
  for (const [tx, ty, tz] of towerPositions) {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.85, 9.8, 22),
      mats.stoneMasonry,
    );
    tower.position.set(tx, ty + 4.9, tz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(1.66, 1.66, 0.65, 10),
      mats.stoneRelief,
    );
    band.position.set(tx, ty + 8.6, tz);
    g.add(band);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.82, 1.62, 0.6, 10),
      mats.stoneCream,
    );
    cap.position.set(tx, ty + 9.9, tz);
    g.add(cap);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.65, 0.47),
        mats.stoneWarm,
      );
      fin.position.set(tx + 1.52 * Math.sin(a), 10.48, tz + 1.52 * Math.cos(a));
      fin.rotation.y = a;
      g.add(fin);
      if (j % 2 === 0) {
        const slot = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.09, 0.12),
          mats.obsidian,
        );
        slot.position.set(
          tx + 1.65 * Math.sin(a),
          6.1,
          tz + 1.65 * Math.cos(a),
        );
        slot.rotation.y = a;
        g.add(slot);
      }
    }
  }

  // Central domed citadel pavilion on the roof
  const upperKeep = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 3.2, 4.4),
    mats.stoneCream,
  );
  upperKeep.position.set(0, 9.2, -0.4);
  upperKeep.castShadow = true;
  g.add(upperKeep);

  for (let i = -2; i <= 2; i++) {
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.74, 4.35),
      mats.stoneWarm,
    );
    parapet.position.set(i * 1.14, 11.1, -0.4);
    g.add(parapet);
  }
  // Pointed arched fortress portal in front
  const portalArch = new THREE.Mesh(
    createPersianArchGeometry(4.4, 5.2, 2.4, 3.8, 1.2),
    mats.stoneCream,
  );
  portalArch.position.set(0, 0, 4.4);
  g.add(portalArch);

  const portalTile = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.55, 1.3),
    mats.stoneRelief,
  );
  portalTile.position.set(0, 4.75, 4.45);
  g.add(portalTile);

  // Waving crimson fortress banners on front towers
  const flagL = createWavingFlag(mats, bannerTex, bannerUniforms, {
    poleHeight: 4.5,
    width: 1.2,
    height: 2.3,
    phase: 1.1,
  });
  flagL.position.set(-5.8, 10.2, 4.1);
  const flagR = createWavingFlag(mats, bannerTex, bannerUniforms, {
    poleHeight: 4.5,
    width: 1.2,
    height: 2.3,
    phase: 2.7,
  });
  flagR.position.set(5.8, 10.2, 4.1);
  g.add(flagL, flagR);

  return g;
}

/**
 * 8. Persian Charbagh Reflecting Pool (حوض فیروزه‌ای ایرانی)
 */
export function createCharbaghPool(
  mats: DioramaMaterials,
  width = 4.2,
  length = 8.4,
): THREE.Group {
  const g = new THREE.Group();

  // Ivory stone coping frame
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.7, 0.42, length + 0.7),
    mats.stoneCream,
  );
  frame.position.y = 0.21;
  frame.receiveShadow = true;
  g.add(frame);

  // Shimmering turquoise pool basin
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.36, length),
    mats.tilePlain,
  );
  water.position.y = 0.28;
  g.add(water);

  // Center carved stone fountain spout + stylized sparkling water plume
  const spout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 0.65, 8),
    mats.stoneIvory,
  );
  spout.position.y = 0.58;
  g.add(spout);

  const spray = new THREE.MeshPhysicalMaterial({
    color: 0x98bfbf,
    roughness: 0.2,
    transparent: true,
    opacity: 0.55,
  });
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI * 0.25;
    const stream = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.86, 0),
      new THREE.Vector3(0.22 * Math.cos(a), 1.16, 0.22 * Math.sin(a)),
      new THREE.Vector3(0.73 * Math.cos(a), 0.44, 0.73 * Math.sin(a)),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(stream, 9, 0.022, 4), spray));
  }
  return g;
}
