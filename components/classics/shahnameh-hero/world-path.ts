import * as THREE from "three";

/**
 * Shared Continuous Geography for the Single Unified Shahnameh Diorama World
 *
 * World runs from Z = +68 (foreground meadow before Gateway) to Z = -205 (Ferdowsi's scenic overlook).
 * The elevation rises gently from 0 at Station 1 to +11.5 at Station 5 so the opening panoramic
 * vista can see the entire miniature world cascading upward to Ferdowsi's sanctuary in the distance.
 */

export const WORLD_Z_START = 68;
export const WORLD_Z_END = -210;

export const STATION_Z = {
  gateway: 38,
  mythic: -14,
  heroic: -78,
  historical: -138,
  ferdowsi: -186,
} as const;

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic 2D value noise + FBM for procedural Persian terrain & mountains
 */
export function hash2D(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

export function noise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise2D(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

/**
 * Winding cobblestone road center X as a function of Z
 */
export function getRoadCenterX(z: number): number {
  // Straight through Station 1 Gateway (z ~ 38), then graceful S-curves through stations,
  // straightening again into Taq-e Kasra (-138) and Ferdowsi's Sanctuary (-186).
  const gateStraight = smoothstep(46, 22, z);
  const endStraight = 1 - smoothstep(-125, -155, z);
  const curve =
    Math.sin((z - 30) * 0.036) * 7.2 + Math.sin((z + 10) * 0.072) * 2.1;
  return curve * gateStraight * endStraight;
}

/**
 * Winding cobblestone road elevation Y as a function of Z
 */
export function getRoadElevation(z: number): number {
  // Gentle terraced climb toward Ferdowsi's scenic overlook at Z = -186
  const baseClimb = smoothstep(32, -184, z) * 9.8;
  // Extra plateau lift for Ferdowsi's Sanctuary
  const sanctuaryLift = smoothstep(-152, -178, z) * 2.4;
  // Gentle bridge humps where the river crosses under the road (z ~ 12 and z ~ -52)
  const bridge1 = Math.exp(-Math.pow((z - 12) / 5.2, 2)) * 1.45;
  const bridge2 = Math.exp(-Math.pow((z + 52) / 5.6, 2)) * 1.65;
  return baseClimb + sanctuaryLift + bridge1 + bridge2;
}

/**
 * Winding turquoise river center X as a function of Z
 * Crosses under the cobblestone road at z ~ +12 and z ~ -52,
 * then flows beside the Heroic fortress & Sasanian gardens!
 */
export function getRiverCenterX(z: number): number {
  const phase = ((z - 12) * Math.PI) / 64;
  // Cross exactly under the bridges and skirt the outer edges of the plazas.
  return (
    getRoadCenterX(z) +
    Math.sin(phase) * (23 + 3 * Math.sin(z * 0.09)) * smoothstep(-105, -68, z) -
    22 * smoothstep(-68, -105, z)
  );
}

/**
 * River water surface Y (always slightly below the road at bridge crossings)
 */
export function getRiverWaterY(z: number): number {
  const baseClimb = smoothstep(32, -184, z) * 9.4;
  return baseClimb - 0.65;
}

/**
 * Unified procedural terrain heightfield for the entire miniature world
 */
export function getTerrainHeight(x: number, z: number): number {
  const roadX = getRoadCenterX(z);
  const roadY = getRoadElevation(z);
  const riverX = getRiverCenterX(z);
  const riverY = getRiverWaterY(z);

  const distRoad = Math.abs(x - roadX);
  const distRiver = Math.abs(x - riverX);

  // Valley floor gently follows the ascending spine
  let h = smoothstep(32, -184, z) * 9.8 + smoothstep(-152, -178, z) * 2.4;

  // Rolling pastoral hills outside the road
  const hillMask = smoothstep(4.5, 16.0, distRoad);
  const rolling = (fbm2D(x * 0.045 + 11.3, z * 0.045 - 7.1, 3) - 0.42) * 4.5;
  h += rolling * hillMask;

  const ridge = smoothstep(19, 70, Math.abs(x));
  if (ridge > 0) {
    const fold = fbm2D(x * 0.087, z * 0.074, 5);
    h +=
      ridge * (8 + 30 * fold + Math.abs(Math.sin(z * 0.12 + fold * 6)) * 8) +
      ridge * noise2D(x * 0.61, z * 0.53) * 3;
  }
  // Flatten circular/oval scenic plazas at each of the 5 stations
  const stations: Array<{
    x: number;
    z: number;
    rx: number;
    rz: number;
    y: number;
  }> = [
    {
      x: getRoadCenterX(STATION_Z.gateway),
      z: STATION_Z.gateway,
      rx: 14,
      rz: 10,
      y: getRoadElevation(STATION_Z.gateway),
    },
    {
      x: getRoadCenterX(STATION_Z.mythic),
      z: STATION_Z.mythic,
      rx: 19,
      rz: 15,
      y: getRoadElevation(STATION_Z.mythic),
    },
    {
      x: getRoadCenterX(STATION_Z.heroic),
      z: STATION_Z.heroic,
      rx: 22,
      rz: 17,
      y: getRoadElevation(STATION_Z.heroic),
    },
    {
      x: getRoadCenterX(STATION_Z.historical),
      z: STATION_Z.historical,
      rx: 20,
      rz: 16,
      y: getRoadElevation(STATION_Z.historical),
    },
    {
      x: getRoadCenterX(STATION_Z.ferdowsi),
      z: STATION_Z.ferdowsi,
      rx: 18,
      rz: 15,
      y: getRoadElevation(STATION_Z.ferdowsi),
    },
  ];

  for (const st of stations) {
    const dx = (x - st.x) / st.rx;
    const dz = (z - st.z) / st.rz;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 1.35) {
      const blend = 1 - smoothstep(0.65, 1.35, d);
      h = THREE.MathUtils.lerp(h, st.y, blend);
    }
  }

  // Flatten the winding cobblestone road bed
  if (distRoad < 6.8) {
    const roadBlend = 1 - smoothstep(2.6, 6.8, distRoad);
    h = THREE.MathUtils.lerp(h, roadY - 0.04, roadBlend);
  }

  // Carve the winding turquoise river channel (active from z = 62 down to z = -152)
  if (z > -154 && z < 66 && distRiver < 6.5) {
    const riverBlend = 1 - smoothstep(2.1, 6.5, distRiver);
    const channelBed = riverY - 1.35;
    h = THREE.MathUtils.lerp(h, channelBed, riverBlend);
  }

  return h;
}
