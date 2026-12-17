import { Reflector } from "three/addons/objects/Reflector.js";
import * as THREE from "three";
import { PALETTE, type DioramaMaterials } from "../palette";
import {
  createTurquoiseRiverMaterial,
  createWaterfallMaterial,
} from "../shaders";
import {
  fbm2D,
  getRiverCenterX,
  getRiverWaterY,
  getRoadCenterX,
  getRoadElevation,
  getTerrainHeight,
  hash2D,
  smoothstep,
  WORLD_Z_END,
  WORLD_Z_START,
} from "../world-path";

export interface NatureBuildResult {
  group: THREE.Group;
  riverUniforms: { uTime: { value: number } };
  waterfallUniforms: Array<{ uTime: { value: number } }>;

  swayingTrees: THREE.Object3D[];
}

/**
 * 1. Continuous Diorama Terrain with Vertex Color Biomes
 */
export function buildDioramaTerrain(): THREE.Mesh {
  const width = 185;
  const depth = WORLD_Z_START - WORLD_Z_END + 30; // ~308m
  const segX = 182;
  const segZ = 306;
  const centerZ = (WORLD_Z_START + WORLD_Z_END) * 0.5 - 6;

  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, centerZ);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const colMeadow = new THREE.Color(PALETTE.foliageGreen);
  const colSunlitGrass = new THREE.Color(PALETTE.foliageLight);
  const colSand = new THREE.Color("#DFC597");
  const colRock = new THREE.Color("#B99F7E");
  const colHighRock = new THREE.Color("#8D8782");
  const colSnow = new THREE.Color(PALETTE.snow);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const baseSpine =
      smoothstep(32, -184, z) * 9.8 + smoothstep(-152, -178, z) * 2.4;
    const relH = y - baseSpine;
    const distRiver = Math.abs(x - getRiverCenterX(z));
    const n = fbm2D(x * 0.09 + 5.1, z * 0.09 - 2.3, 2);

    // Biome coloring: warm sandy riverbanks -> lush green valley -> rocky slopes -> snow peaks
    if (z > -154 && z < 66 && distRiver < 5.6) {
      tmp.copy(colSand).lerp(colMeadow, smoothstep(3.2, 5.6, distRiver));
    } else if (relH < 4.2) {
      tmp
        .copy(colMeadow)
        .lerp(colSunlitGrass, THREE.MathUtils.clamp(n * 1.2, 0, 1));
    } else if (relH < 13.5) {
      const t = smoothstep(4.2, 13.5, relH);
      tmp.copy(colMeadow).lerp(colRock, t);
    } else if (relH < 21.5) {
      const t = smoothstep(13.5, 21.5, relH);
      tmp.copy(colRock).lerp(colHighRock, t);
    } else {
      const t = smoothstep(20.5, 24.5, relH + (n - 0.5) * 3.0);
      tmp.copy(colHighRock).lerp(colSnow, t);
    }

    colors[i * 3] = tmp.r * (0.52 + n * 0.7);
    colors[i * 3 + 1] = tmp.g * (0.52 + n * 0.7);
    colors[i * 3 + 2] = tmp.b * (0.52 + n * 0.7);
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 2. Winding Cobblestone Road Ribbon with Raised Ivory Stone Curbs
 */
export function buildCobblestoneRoad(mats: DioramaMaterials): THREE.Group {
  const group = new THREE.Group();
  const steps = 190;

  const zStart = 86;
  const zEnd = -184;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const leftCurbPts: THREE.Vector3[] = [];
  const rightCurbPts: THREE.Vector3[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = THREE.MathUtils.lerp(zStart, zEnd, t);
    const cx = getRoadCenterX(z);
    const cy = getRoadElevation(z) + 0.16;

    // Approximate tangent for perpendicular road cross-section
    const dz = 0.6;
    const dx = getRoadCenterX(z - dz) - getRoadCenterX(z + dz);
    const len = Math.hypot(dx, -2 * dz) || 1;
    const nx = (2 * dz) / len;
    const nz = dx / len;

    const halfWidth = 2.36 + 0.19 * Math.sin(z * 0.26) + hash2D(i, 7) * 0.18;
    const lx = cx - nx * halfWidth;
    const lz = z - nz * halfWidth;
    const rx = cx + nx * halfWidth;
    const rz = z + nz * halfWidth;

    positions.push(lx, cy, lz, rx, cy, rz);
    uvs.push(0, t, 1, t);

    leftCurbPts.push(new THREE.Vector3(lx, cy + 0.08, lz));
    rightCurbPts.push(new THREE.Vector3(rx, cy + 0.08, rz));

    if (i < steps) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  mats.cobblestone.side = THREE.DoubleSide;
  const roadMesh = new THREE.Mesh(roadGeo, mats.cobblestone);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Subtle sculpted stone curbs framing the cobblestone path
  const curbGeoL = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(leftCurbPts),
    140,
    0.084,
    5,
    false,
  );
  const curbGeoR = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(rightCurbPts),
    140,
    0.084,
    5,
    false,
  );
  const curbL = new THREE.Mesh(curbGeoL, mats.stoneWarm);
  const curbR = new THREE.Mesh(curbGeoR, mats.stoneWarm);
  curbL.receiveShadow = true;
  curbR.receiveShadow = true;
  group.add(curbL, curbR);

  return group;
}

/**
 * 3. Animated Turquoise River + Two Small Waterfalls + Two Arched Persian Stone Bridges
 */
export function buildRiverWaterfallsAndBridges(mats: DioramaMaterials) {
  const group = new THREE.Group();
  const riverMatObj = createTurquoiseRiverMaterial();
  const waterfallUniforms: Array<{ uTime: { value: number } }> = [];

  // Flowing river ribbon from Z = +64 to Z = -152
  const steps = 140;
  const halfW = 3.6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = THREE.MathUtils.lerp(64, -152, t);
    const cx = getRiverCenterX(z);
    const cy = getRiverWaterY(z);
    positions.push(cx - halfW, cy, z, cx + halfW, cy, z);
    uvs.push(0, t, 1, t);
    if (i < steps) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  riverGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  riverGeo.setIndex(indices);
  riverGeo.computeVertexNormals();
  riverMatObj.material.side = THREE.DoubleSide;
  let riverMesh: THREE.Mesh;
  if (mats.low) {
    riverMesh = new THREE.Mesh(riverGeo, riverMatObj.material);
  } else {
    // Approximate the sloping river with one reflection plane along its mean grade.
    const slope = -Math.PI / 2 + Math.atan(9.4 / 216);
    riverGeo.translate(0, -1.3, 0).rotateX(-slope);
    const mirror = new Reflector(riverGeo, {
      textureWidth: 448,
      textureHeight: 256,
      multisample: 0,
      clipBias: 0.002,
    });
    mirror.position.y = 1.3;
    mirror.rotation.x = slope;
    const shader = mirror.material as THREE.ShaderMaterial;
    Object.assign(shader.uniforms, riverMatObj.uniforms);
    shader.defines.PLANAR_RIVER = 1;
    shader.vertexShader = riverMatObj.material.vertexShader;
    shader.fragmentShader = riverMatObj.material.fragmentShader;
    shader.side = THREE.DoubleSide;
    riverMatObj.material.dispose();
    riverMesh = mirror;
  }
  riverMesh.name = "river";
  group.add(riverMesh);

  // Build two charming arched Persian stone bridges where the cobblestone road crosses the river
  for (const bridgeZ of [12, -52]) {
    const bx = getRoadCenterX(bridgeZ);
    const by = getRoadElevation(bridgeZ);
    const dx = getRoadCenterX(bridgeZ - 1.5) - getRoadCenterX(bridgeZ + 1.5);
    const yaw = Math.atan2(dx, -3.0);

    const bridge = buildPersianArchBridge(mats);
    bridge.position.set(bx, by - 0.15, bridgeZ);
    bridge.rotation.y = yaw;
    group.add(bridge);
  }

  // Two stylized cliff waterfalls cascading into turquoise splash pools
  const waterfallSpecs = [
    { x: -24.5, z: -26, height: 11.5, width: 3.4, rotY: 1.25 },
    { x: 25.5, z: -86, height: 13.0, width: 3.8, rotY: -1.18 },
  ];

  for (const wf of waterfallSpecs) {
    const baseY = getRiverWaterY(wf.z) + 0.15;
    const wfGroup = new THREE.Group();
    wfGroup.position.set(wf.x, baseY, wf.z);
    wfGroup.rotation.y = wf.rotY;

    // Cliff rock backing
    const cliffGeo = (
      mats.models.getObjectByName("Crag1") as THREE.Mesh
    ).geometry.clone();
    cliffGeo.scale(wf.width * 1.45, wf.width * 1.45, wf.width * 1.45);
    cliffGeo.scale(1.2, wf.height / (wf.width * 2.0), 0.75);
    const cliff = new THREE.Mesh(cliffGeo, mats.rockDark);
    cliff.position.set(0, wf.height * 0.45, -1.8);
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    wfGroup.add(cliff);

    // Animated waterfall curtain
    const wfMat = createWaterfallMaterial();
    waterfallUniforms.push(wfMat.uniforms);
    const sheetGeo = new THREE.PlaneGeometry(wf.width, wf.height, 8, 12);
    // Slight outward curve like real falling water
    const sPos = sheetGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sPos.count; i++) {
      const py = sPos.getY(i);
      const normY = (py + wf.height * 0.5) / wf.height;
      sPos.setZ(i, Math.sin((1 - normY) * Math.PI * 0.65) * 1.15);
    }
    sheetGeo.computeVertexNormals();
    const sheet = new THREE.Mesh(sheetGeo, wfMat.material);
    sheet.position.set(0, wf.height * 0.5, 0.35);
    wfGroup.add(sheet);

    // Splash pool & stylized foam ring at base
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(wf.width * 1.25, wf.width * 1.35, 0.25, 14),
      mats.tilePlain,
    );
    pool.position.set(0, 0.05, 1.3);
    wfGroup.add(pool);

    const foam = new THREE.Mesh(
      new THREE.TorusGeometry(wf.width * 0.55, 0.22, 6, 14),
      mats.snow,
    );
    foam.rotation.x = Math.PI / 2;
    foam.position.set(0, 0.22, 1.1);
    wfGroup.add(foam);

    group.add(wfGroup);
  }

  return { group, riverUniforms: riverMatObj.uniforms, waterfallUniforms };
}

function buildPersianArchBridge(mats: DioramaMaterials): THREE.Group {
  const g = new THREE.Group();

  // Extruded pointed Persian arch side spandrels (left & right walls of the bridge)
  const shape = new THREE.Shape();
  shape.moveTo(-5.6, -2.6);
  shape.lineTo(-5.6, 0.85);
  shape.quadraticCurveTo(0, 1.35, 5.6, 0.85);
  shape.lineTo(5.6, -2.6);
  shape.lineTo(3.4, -2.6);
  // Pointed Persian arch opening underneath
  shape.quadraticCurveTo(2.4, -0.3, 0, 0.15);
  shape.quadraticCurveTo(-2.4, -0.3, -3.4, -2.6);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  extrudeGeo.rotateY(Math.PI / 2);

  for (const side of [-2.95, 2.5]) {
    const wall = new THREE.Mesh(extrudeGeo, mats.stoneMasonry);
    wall.position.set(side, 0, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);

    // Turquoise ceramic trim along top parapet
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.2, 11.1),
      mats.tileTurquoise,
    );
    trim.position.set(side + 0.22, 1.05, 0);
    g.add(trim);

    // Corner golden-topped stone bollards
    for (const bz of [-5.3, 0, 5.3]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.35, 0.68),
        mats.stoneCream,
      );
      post.position.set(side + 0.22, 0.85, bz);
      post.castShadow = true;
      g.add(post);

      const finial = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        mats.gold,
      );
      finial.position.set(side + 0.22, 1.72, bz);
      g.add(finial);
    }
  }

  return g;
}

/**
 * 4. Sculpted Low-Poly Persian Miniature Mountains (including towering Mt. Damavand)
 */
function peaks(low: boolean) {
  const group = new THREE.Group();
  const stone = new THREE.Color("#473f40"),
    snow = new THREE.Color("#e1ded2");
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    flatShading: true,
  });
  for (const [cx, cz, r, h] of [
    [23, -72, 20, 48],
    [-23, -101, 20, 29],
    [37, -40, 28, 41],
    [-52, 8, 42, 44],
    [52, 12, 40, 49],
    [-47, -48, 33, 39],
    [-40, -141, 28, 44],
    [52, -187, 44, 46],
    [-34, -254, 53, 36],
    [41, -262, 52, 41],
    [0, -285, 54, 31],
  ]) {
    const n = low ? 55 : 112,
      geo = new THREE.PlaneGeometry(2 * r, 2 * r, n, n);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i),
        d = Math.hypot(x, z) / r,
        a = Math.atan2(z, x);
      const grain = fbm2D(x * 0.22, z * 0.22, 4),
        flute = fbm2D(Math.cos(a) * 6 + d, Math.sin(a) * 6 + d, 4);
      const ridges = Math.abs(2 * fbm2D(x * 0.13 + grain, z * 0.088, 5) - 1);
      const t = Math.max(
        0,
        1 - d * (1.26 - flute * 0.65) - ridges * 0.14 * Math.min(d * 4, 1),
      );
      const y =
        smoothstep(9, 23, Math.abs(cx + x - getRoadCenterX(cz + z))) *
          h *
          (t + (grain - 0.5) * 0.24 * Math.sqrt(t)) -
        9;
      p.setY(i, y);
      const c = stone
        .clone()
        .lerp(
          snow,
          smoothstep(
            0.48,
            0.63,
            t + (flute - 0.5) * 0.35 + (grain - 0.5) * 0.55,
          ),
        )
        .multiplyScalar(
          0.27 +
            grain * 0.92 +
            ridges * 0.46 +
            0.08 * Math.sin(y * 4 + x * 0.46),
        );
      colors.push(c.r, c.g, c.b);
    }
    geo.computeVertexNormals();
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, getRoadElevation(cz), cz);
    group.add(mesh);
  }
  return group;
}

function meadow(low: boolean, wind: { value: number }) {
  const geo = new THREE.BufferGeometry(),
    positions = [],
    colors = [];
  const count = low ? 9900 : 32300;
  for (let i = 0; i < count; i++) {
    const z = 81 - hash2D(i, 8) * 255,
      side = i % 2 ? 1 : -1,
      offset = 3 + Math.pow(hash2D(i, 4), 1.5) * 20;
    const x = getRoadCenterX(z) + side * offset;
    if (Math.abs(x - getRiverCenterX(z)) < 3.8 && z > -154) continue;
    const y = getTerrainHeight(x, z) - 0.07;
    if (z < -170 || (Math.abs(z + 138) < 15 && offset < 14)) continue;
    const height =
      0.16 + hash2D(i, 6) * 0.53 * fbm2D(x * 0.38, z * 0.21, 2) * 1.9;
    const green = smoothstep(-37, -63, z) * (1 - smoothstep(-89, -120, z));
    for (let j = 0; j < 4; j++) {
      const dx = x + Math.sin(i + j) * 0.24,
        dz = z + Math.cos(i + j) * 0.24;
      positions.push(
        dx - 0.032,
        y,
        dz,
        dx + 0.032,
        y,
        dz,
        dx + Math.sin(j) * 0.18,
        y + height * (0.7 + j * 0.18),
        dz + 0.12,
      );
      colors.push(
        0.046,
        0.035,
        0.01,
        0.046,
        0.035,
        0.01,
        0.48 - green * 0.31,
        0.28 + hash2D(i, j) * 0.23,
        0.095,
      );
    }
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader =
      "uniform float wind;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n transformed.x+=color.r*.24*sin(wind*1.7+position.x*.73+position.z*.52);",
      );
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildVegetationAndRocks(
  mats: DioramaMaterials,
  isLowPower: boolean,
) {
  const group = new THREE.Group();
  const swayingTrees: THREE.Object3D[] = [];

  // A. Sculpted Flame-Shaped Persian Cypress Geometry (LatheGeometry, graceful & lush!)
  const cypressProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.15),
    new THREE.Vector2(0.82, 0.95),
    new THREE.Vector2(0.92, 1.85),
    new THREE.Vector2(0.76, 2.85),
    new THREE.Vector2(0.58, 3.85),
    new THREE.Vector2(0.34, 4.75),
    new THREE.Vector2(0.12, 5.45),
    new THREE.Vector2(0.0, 5.85),
  ];
  const cypressCrownGeo = new THREE.LatheGeometry(
    new THREE.SplineCurve(cypressProfile).getPoints(26),
    12,
  );
  const cp = cypressCrownGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const r = 0.76 + hash2D(i % 324, 9) * 0.44;
    cp.setXYZ(
      i,
      cp.getX(i) * r + 0.08 * Math.sin(cp.getY(i) * 2),
      cp.getY(i),
      cp.getZ(i) * r,
    );
  }
  cypressCrownGeo.computeVertexNormals();
  // Use clusters of tapering sprays to break up the outline of each crown.
  const sprays: number[] = [],
    tints: number[] = [];
  for (let i = 0; i < (isLowPower ? 140 : 390); i++) {
    const t = hash2D(i, 34),
      angle = i * 2.39996;
    const r =
      (0.62 + 0.42 * hash2D(i, 88)) *
      Math.sin(Math.PI * Math.pow(t, 0.67)) ** 0.75;
    const x = r * Math.cos(angle),
      z = r * Math.sin(angle),
      y = 0.34 + 5.33 * t;
    const dx = 0.17 * Math.sin(angle),
      dz = -0.17 * Math.cos(angle);
    sprays.push(
      x * 0.69 + dx,
      y - 0.22,
      z * 0.69 + dz,
      x * 0.69 - dx,
      y - 0.22,
      z * 0.69 - dz,
      x * 1.21,
      y + 0.47,
      z * 1.21,
    );
    const c = 0.38 + hash2D(i, 1) * 0.66;
    tints.push(
      0.022,
      0.038,
      0.024,
      0.024,
      0.041,
      0.026,
      0.092 * c,
      0.18 * c,
      0.086 * c,
    );
  }
  const foliage = new THREE.BufferGeometry();
  foliage.setAttribute("position", new THREE.Float32BufferAttribute(sprays, 3));
  foliage.setAttribute("color", new THREE.Float32BufferAttribute(tints, 3));
  foliage.computeVertexNormals();
  const sprayMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  });

  const cypressTrunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.35, 6);

  // Collect cypress placements naturally along the valley, away from road & river
  const cypressMatrices: THREE.Matrix4[] = [];
  const trunkMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  // Helper: keep random nature props clear of all 5 station plazas & monuments
  const isNearMonument = (x: number, z: number): boolean => {
    const clearZones: Array<[number, number, number]> = [
      [getRoadCenterX(38), 38, 12.5], // Station 1 Gateway
      [getRoadCenterX(-14), -14, 15.5], // Station 2 Mythic Amphitheater
      [getRoadCenterX(-78), -78, 18.5], // Station 3 Heroic Plains (Rostam, Fortress, Tents, Dragon)
      [getRoadCenterX(-138), -138, 17.5], // Station 4 Taq-e Kasra & Charbagh
      [getRoadCenterX(-186), -186, 16.5], // Station 5 Ferdowsi Sanctuary
    ];
    for (const [cx, cz, r] of clearZones) {
      if (Math.hypot(x - cx, z - cz) < r) return true;
    }
    return false;
  };

  const totalCypress = isLowPower ? 185 : 330;
  for (let i = 0; i < totalCypress; i++) {
    const z = THREE.MathUtils.lerp(56, -196, hash2D(i * 1.13, 3.7));
    const side = i % 2 === 0 ? -1 : 1;
    const roadX = getRoadCenterX(z);
    const offset = 7.5 + hash2D(i * 2.71, 9.1) * 19.5;
    const x = roadX + side * offset;

    // Keep clear of river center and station monuments
    if (Math.abs(x - getRiverCenterX(z)) < 4.8 && z > -154) continue;
    if (isNearMonument(x, z)) continue;

    const y = getTerrainHeight(x, z);
    const scale = 0.52 + hash2D(i * 4.3, 1.9) * 1.12;

    dummy.position.set(x, y + 0.65 * scale, z);
    dummy.rotation.set(0, hash2D(i, 5.5) * Math.PI * 2, 0);
    const girth = scale * (0.63 + hash2D(i, 47) * 0.63);
    dummy.scale.set(girth, scale * 1.12, girth);
    dummy.updateMatrix();
    cypressMatrices.push(dummy.matrix.clone());

    dummy.position.set(x, y + 0.45 * scale, z);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunkMatrices.push(dummy.matrix.clone());
  }

  for (const side of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const x = side * (7.3 + hash2D(side, i) * 4),
        z = -172 - i * 1.88,
        scale = 0.89 + hash2D(i, 3) * 0.67;
      dummy.position.set(x, getRoadElevation(-186) + 0.69, z);
      dummy.scale.set(0.83, scale, 0.83);
      dummy.updateMatrix();
      cypressMatrices.push(dummy.matrix.clone());
      trunkMatrices.push(dummy.matrix.clone());
    }
  const cypressCrownInst = new THREE.InstancedMesh(
    cypressCrownGeo,
    mats.cypressDark,
    cypressMatrices.length,
  );
  const cypressTrunkInst = new THREE.InstancedMesh(
    cypressTrunkGeo,
    mats.wood,
    trunkMatrices.length,
  );
  const sprayInst = new THREE.InstancedMesh(
    foliage,
    sprayMat,
    cypressMatrices.length,
  );
  group.add(sprayInst);
  cypressCrownInst.castShadow = true;
  cypressCrownInst.receiveShadow = true;
  for (let i = 0; i < cypressMatrices.length; i++) {
    sprayInst.setMatrixAt(i, cypressMatrices[i]);
    cypressCrownInst.setMatrixAt(i, cypressMatrices[i]);
    cypressTrunkInst.setMatrixAt(i, trunkMatrices[i]);
  }
  cypressCrownInst.instanceMatrix.needsUpdate = true;
  cypressTrunkInst.instanceMatrix.needsUpdate = true;
  group.add(cypressCrownInst, cypressTrunkInst);

  // B. Charming Pomegranate Trees (Rounded leafy crowns + bright ruby pomegranates)
  const pomCount = isLowPower ? 6 : 11;
  for (let i = 0; i < pomCount; i++) {
    const z = THREE.MathUtils.lerp(54, -190, (i + 0.5) / pomCount);
    const side = i % 2 === 0 ? 1 : -1;
    const x = getRoadCenterX(z) + side * (6.2 + hash2D(i * 3.1, 7.2) * 11.0);
    if (Math.abs(x - getRiverCenterX(z)) < 4.6 && z > -154) continue;
    if (isNearMonument(x, z)) continue;

    const y = getTerrainHeight(x, z);
    const tree = buildPomegranateTree(mats, 0.8 + hash2D(i * 5.2, 2.3) * 0.45);
    tree.position.set(x, y, z);
    tree.rotation.y = hash2D(i, 8.8) * Math.PI * 2;
    group.add(tree);
    if (i % 3 === 0) swayingTrees.push(tree);
  }

  // C. Stylized Flowering Bushes & Colorful Wildflowers (InstancedMesh)
  const bushGeo = new THREE.IcosahedronGeometry(0.68, 1);
  const flowerGeo = new THREE.CircleGeometry(0.102, 6);
  const bushCount = isLowPower ? 70 : 130;
  const flowerCount = isLowPower ? 460 : 1520;

  const bp = bushGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const r = 0.55 + hash2D(bp.getX(i), bp.getZ(i)) * 0.64;
    bp.setXYZ(i, bp.getX(i) * r, bp.getY(i) * r, bp.getZ(i) * r);
  }
  bushGeo.computeVertexNormals();
  const bushInst = new THREE.InstancedMesh(bushGeo, mats.cypressMid, bushCount);
  bushInst.receiveShadow = true;
  let bIdx = 0;
  for (let i = 0; i < bushCount; i++) {
    const z = THREE.MathUtils.lerp(58, -192, hash2D(i * 2.13, 11.4));
    const side = i % 2 === 0 ? -1 : 1;
    const x = getRoadCenterX(z) + side * (3.6 + hash2D(i * 6.7, 4.1) * 14.0);
    if (Math.abs(x - getRiverCenterX(z)) < 3.8 && z > -154) continue;
    if (isNearMonument(x, z)) continue;
    const y = getTerrainHeight(x, z);
    const s = 0.65 + hash2D(i * 1.9, 3.3) * 0.8;
    dummy.position.set(x, y + 0.25 * s, z);
    dummy.scale.set(s * 1.25, s * 0.78, s * 1.15);
    dummy.rotation.set(0, hash2D(i, 2.2) * Math.PI, 0);
    dummy.updateMatrix();
    bushInst.setMatrixAt(bIdx++, dummy.matrix);
  }
  bushInst.count = bIdx;
  bushInst.instanceMatrix.needsUpdate = true;
  group.add(bushInst);

  const flowerMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.65,
    flatShading: true,
  });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerColors = [
    new THREE.Color(PALETTE.crimsonBright),
    new THREE.Color(PALETTE.flowerGold),
    new THREE.Color(PALETTE.flowerPink),
    new THREE.Color(PALETTE.flowerWhite),
    new THREE.Color(PALETTE.turquoiseLight),
  ];
  let fIdx = 0;
  for (let i = 0; i < flowerCount; i++) {
    const z = THREE.MathUtils.lerp(72, -194, hash2D(i * 3.77, 17.2));
    const side = i % 2 === 0 ? 1 : -1;
    const x = getRoadCenterX(z) + side * (3.2 + hash2D(i * 8.1, 6.4) * 9.5);
    if (Math.abs(x - getRiverCenterX(z)) < 3.6 && z > -154) continue;
    const y = getTerrainHeight(x, z);
    const s = 0.65 + hash2D(i, 9.9) * 0.75;
    if (z < -170) continue;
    dummy.position.set(x, y + 0.37 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.set(0.3, hash2D(i, 4.4) * Math.PI, 0.2);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(fIdx, dummy.matrix);
    flowerInst.setColorAt(fIdx, flowerColors[i % flowerColors.length]);
    fIdx++;
  }
  flowerInst.count = fIdx;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  group.add(flowerInst);

  // Blender strata with three scales of outcrop, scattered in families.
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0x907c6a,
    roughness: 0.94,
  });
  for (let j = 0; j < 4; j++) {
    const source = mats.models.getObjectByName("Crag" + j);
    if (!(source instanceof THREE.Mesh)) continue;
    const count = isLowPower ? 23 : 52;
    const rocks = new THREE.InstancedMesh(source.geometry, material, count);
    let placed = 0;
    for (let k = 0; k < count; k++) {
      const i = k * 4 + j,
        side = hash2D(i, 23) > 0.5 ? 1 : -1;
      const z = 60 - hash2D(i, 48) * 228;
      const small = k % 3 === 1,
        bank = k % 3 === 0;
      const x = bank
        ? getRiverCenterX(z) + side * 4.25
        : getRoadCenterX(z) +
          side * (small ? 3.6 + hash2D(i, 5) * 3 : 19 + hash2D(i, 8) * 13);
      if (Math.abs(x - getRoadCenterX(z)) < 3.45 || isNearMonument(x, z))
        continue;
      const scale = (small ? 0.35 : bank ? 1.27 : 5.1) * (0.45 + hash2D(i, 45));
      dummy.position.set(x, getTerrainHeight(x, z), z);
      dummy.scale.set(
        scale,
        scale * (0.44 + hash2D(i, 24) * 0.75),
        scale * 1.12,
      );
      dummy.rotation.set(0.1, hash2D(i, 37) * 6, 0.12);
      dummy.updateMatrix();
      rocks.setMatrixAt(placed++, dummy.matrix);
    }
    rocks.count = placed;
    rocks.receiveShadow = true;
    rocks.castShadow = !isLowPower;
    group.add(rocks);
  }

  return { group, swayingTrees };
}

export function buildPomegranateTree(
  mats: DioramaMaterials,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();

  // Slightly curved warm wooden trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.24, 1.85, 6),
    mats.wood,
  );
  trunk.position.y = 0.92;
  trunk.castShadow = true;
  g.add(trunk);

  const leaves = [],
    color = [];
  for (let i = 0; i < (mats.low ? 420 : 1080); i++) {
    const a = i * 2.39996,
      t = hash2D(i, 44),
      r = Math.sqrt(hash2D(i, 8)) * 1.36 * Math.sin(t * Math.PI) ** 0.56;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      y = 1.36 + 1.92 * t + 0.19 * Math.sin(a * 3);
    const b = hash2D(i, 74) * 0.25;
    leaves.push(
      x - 0.15,
      y,
      z,
      x + 0.15,
      y + 0.05,
      z + 0.05,
      x + 0.12,
      y + 0.26,
      z + 0.26,
    );
    color.push(
      0.056,
      0.041,
      0.014,
      0.085 + b,
      0.066,
      0.016,
      0.29 + b,
      0.22 + b * 0.42,
      0.035,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(leaves, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geo.computeVertexNormals();
  const crown = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      vertexColors: true,
    }),
  );
  crown.castShadow = true;
  g.add(crown);
  // Ruby-red pomegranates nestled in the foliage
  const fruits: Array<[number, number, number]> = [
    [0.85, 2.12, 0.62],
    [-0.78, 2.18, 0.34],
    [0.24, 2.65, 0.65],
    [-0.32, 1.95, -0.78],
    [0.68, 2.38, -0.42],
  ];
  const fruitGeo = new THREE.IcosahedronGeometry(0.16, 0);
  for (const [fx, fy, fz] of fruits) {
    const fruit = new THREE.Mesh(fruitGeo, mats.pomegranate);
    fruit.position.set(fx, fy, fz);
    g.add(fruit);
  }

  g.scale.setScalar(scale);
  return g;
}

export function buildAllNature(
  mats: DioramaMaterials,
  isLowPower: boolean,
): NatureBuildResult {
  const group = new THREE.Group();
  group.add(buildDioramaTerrain());
  group.add(buildCobblestoneRoad(mats));

  const riverRes = buildRiverWaterfallsAndBridges(mats);
  group.add(riverRes.group);

  group.add(
    peaks(isLowPower),
    meadow(isLowPower, riverRes.riverUniforms.uTime),
  );

  const vegRes = buildVegetationAndRocks(mats, isLowPower);
  group.add(vegRes.group);

  return {
    group,
    riverUniforms: riverRes.riverUniforms,
    waterfallUniforms: riverRes.waterfallUniforms,

    swayingTrees: vegRes.swayingTrees,
  };
}
