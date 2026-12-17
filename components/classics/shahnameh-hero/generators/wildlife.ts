import * as THREE from "three";
import { PALETTE, type DioramaMaterials } from "../palette";
import { createSunMotesMaterial } from "../shaders";
import { getRoadCenterX, getRoadElevation, hash2D, STATION_Z } from "../world-path";

export interface AnimatedBird {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerY: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
}

export interface AnimatedButterfly {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  origin: THREE.Vector3;
  phase: number;
  speed: number;
}

export interface WildlifeBuildResult {
  group: THREE.Group;
  birds: AnimatedBird[];
  butterflies: AnimatedButterfly[];
  moteUniforms: { uTime: { value: number }; uPixelRatio: { value: number } };
}

export function buildWildlifeAndMotes(
  mats: DioramaMaterials,
  isLowPower: boolean
): WildlifeBuildResult {
  const group = new THREE.Group();
  const birds: AnimatedBird[] = [];
  const butterflies: AnimatedButterfly[] = [];

  // 1. Small Stylized White & Gold Birds Circling Gently Overhead
  const birdWingGeo = new THREE.BoxGeometry(0.46, 0.04, 0.22);
  birdWingGeo.translate(0.23, 0, 0);
  const birdBodyGeo = new THREE.ConeGeometry(0.11, 0.45, 5);
  birdBodyGeo.rotateX(Math.PI / 2);

  const birdSpecs: Array<[number, number, number, number, number]> = [
    [-4, 18, 22, 10, 0.36],
    [6, 20, -18, 12, 0.31],
    [-8, 23, -64, 13, 0.34],
    [10, 22, -118, 11, 0.29],
    [0, 26, -172, 12, 0.27],
    [4, 21, 14, 9, 0.4],
  ];

  const countBirds = isLowPower ? 4 : birdSpecs.length;
  for (let i = 0; i < countBirds; i++) {
    const [cx, cy, cz, radius, speed] = birdSpecs[i];
    const bg = new THREE.Group();
    const body = new THREE.Mesh(birdBodyGeo, mats.snow);
    bg.add(body);

    const lw = new THREE.Mesh(birdWingGeo, mats.snow);
    lw.scale.x = -1;
    const rw = new THREE.Mesh(birdWingGeo, mats.snow);
    bg.add(lw, rw);

    group.add(bg);
    birds.push({
      group: bg,
      leftWing: lw,
      rightWing: rw,
      centerX: cx,
      centerY: cy,
      centerZ: cz,
      radius,
      speed,
      phase: i * 1.35,
    });
  }

  // 2. Charming Colorful Miniature Butterflies around Gateway & Ferdowsi Garden
  const bfWingGeo = new THREE.CircleGeometry(0.16, 5);
  bfWingGeo.translate(0.14, 0, 0);
  const bfColors = [PALETTE.flowerGold, PALETTE.turquoiseLight, PALETTE.flowerPink, PALETTE.crimsonBright];

  const bfCenters = [
    { z: STATION_Z.gateway + 6, xOff: -4.2 },
    { z: STATION_Z.gateway + 4, xOff: 4.5 },
    { z: STATION_Z.gateway - 4, xOff: -5.0 },
    { z: STATION_Z.ferdowsi + 6, xOff: -4.8 },
    { z: STATION_Z.ferdowsi + 5, xOff: 4.6 },
    { z: STATION_Z.ferdowsi + 1, xOff: -3.6 },
    { z: STATION_Z.ferdowsi + 1, xOff: 3.8 },
    { z: STATION_Z.historical + 10, xOff: 5.2 },
  ];

  const countBf = isLowPower ? 4 : bfCenters.length;
  for (let i = 0; i < countBf; i++) {
    const c = bfCenters[i];
    const bx = getRoadCenterX(c.z) + c.xOff;
    const by = getRoadElevation(c.z) + 1.35;
    const bfMat = new THREE.MeshStandardMaterial({
      color: bfColors[i % bfColors.length],
      side: THREE.DoubleSide,
      roughness: 0.5,
      emissive: bfColors[i % bfColors.length],
      emissiveIntensity: 0.2,
    });

    const bfg = new THREE.Group();
    const lw = new THREE.Mesh(bfWingGeo, bfMat);
    lw.scale.x = -1;
    const rw = new THREE.Mesh(bfWingGeo, bfMat);
    bfg.add(lw, rw);

    const origin = new THREE.Vector3(bx, by, c.z);
    bfg.position.copy(origin);
    group.add(bfg);

    butterflies.push({
      group: bfg,
      leftWing: lw,
      rightWing: rw,
      origin,
      phase: i * 2.1,
      speed: 1.15 + (i % 3) * 0.25,
    });
  }

  // 3. Subtle Sunlit Floating Light Motes across the Valley
  const moteCount = isLowPower ? 140 : 280;
  const positions = new Float32Array(moteCount * 3);
  const scales = new Float32Array(moteCount);
  const phases = new Float32Array(moteCount);

  for (let i = 0; i < moteCount; i++) {
    const z = THREE.MathUtils.lerp(56, -196, hash2D(i * 1.7, 3.1));
    const x = getRoadCenterX(z) + (hash2D(i * 2.3, 8.9) - 0.5) * 34;
    const y = getRoadElevation(z) + 1.4 + hash2D(i * 4.1, 5.7) * 10.5;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    scales[i] = 0.7 + hash2D(i, 9.4) * 1.4;
    phases[i] = hash2D(i, 12.6) * Math.PI * 2;
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  moteGeo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  moteGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

  const moteMatObj = createSunMotesMaterial();
  const points = new THREE.Points(moteGeo, moteMatObj.material);
  group.add(points);

  return {
    group,
    birds,
    butterflies,
    moteUniforms: moteMatObj.uniforms,
  };
}
