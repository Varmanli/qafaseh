import * as THREE from "three";
import type { DioramaMaterials } from "../palette";

const cast = [
  ["Jamshid"],
  ["Kaveh"],
  ["Fereydun"],
  ["Zahhak"],
  ["Rakhsh", "Rostam"],
  ["Ferdowsi"],
];
export function sculpture(m: DioramaMaterials, id: number, height: number) {
  const group = new THREE.Group();
  for (const name of cast[id]) {
    const mesh = m.models.getObjectByName(name);
    if (!(mesh instanceof THREE.Mesh))
      throw new Error("Missing sculpture " + name);
    // The packed data texture stores relief, roughness and metal in RGB.
    const material = mesh.material as THREE.MeshStandardMaterial;
    material.bumpMap = material.roughnessMap;
    material.bumpScale = 0.003;
    material.emissiveMap = m.atlas;
    material.emissive.set(0xffffff);
    material.emissiveIntensity = 0.045;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (mesh instanceof THREE.SkinnedMesh) {
      // The GLB stores each armature beside its mesh in the same bind space.
      group.add(mesh.skeleton.bones[0]);
      mesh.frustumCulled = false;
    }
    group.add(mesh);
  }
  group.scale.setScalar(height);
  return group;
}

export function buildFerdowsiMonument(mats: DioramaMaterials) {
  const group = new THREE.Group();
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 3, 1.65, 16),
    mats.stoneMasonry,
  );
  foot.position.y = 0.825;
  group.add(foot);
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(2.77, 2.85, 0.46, 16),
    mats.stoneRelief,
  );
  band.position.y = 1.28;
  group.add(band);
  const sage = sculpture(mats, 5, 5.65);
  sage.position.set(-0.77, 1.56, -0.38);
  sage.rotation.y = -0.12;
  group.add(sage);
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0, 1.65, 1.85);

  const stand = new THREE.LatheGeometry(
    [
      [0.68, 0],
      [0.68, 0.09],
      [0.57, 0.14],
      [0.57, 0.21],
      [0.41, 0.28],
      [0.33, 0.57],
      [0.52, 0.68],
      [0.54, 0.76],
      [0.59, 0.81],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    32,
  );
  const lectern = new THREE.Mesh(stand, mats.stoneRelief);
  lectern.position.z = -0.12;
  lectern.scale.z = 0.45;
  lectern.castShadow = true;
  bookGroup.add(lectern);
  for (const y of [0.14, 0.74]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.035, 6, 44),
      mats.goldBright,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    ring.position.z = -0.12;
    ring.scale.y = 0.45;
    bookGroup.add(ring);
  }
  // Open illuminated Shahnameh pages (gently curved double-page spread)
  const bookSpread = new THREE.Group();
  bookSpread.position.set(0, 1.14, 0.05);
  bookSpread.rotation.x = 0.71;

  // Leather gilded book cover backing
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.08, 1.42),
    mats.crimson,
  );
  cover.position.y = -0.115;
  bookSpread.add(cover);

  // Curved illuminated parchment pages with procedural Tazhib texture
  const pageGeo = new THREE.PlaneGeometry(1.96, 1.32, 16, 2);
  pageGeo.rotateX(-Math.PI / 2);
  const pPos = pageGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i);
    // Gentle open-book page arch on left & right of center spine
    const distCenter = Math.abs(px) / 0.98;
    const arch = Math.sin(distCenter * Math.PI) * 0.14;
    pPos.setY(i, arch);
  }
  pageGeo.computeVertexNormals();
  const pages = new THREE.Mesh(pageGeo, mats.manuscript);
  bookSpread.add(pages);
  const leaf = new THREE.MeshStandardMaterial({
    color: 0xe8c494,
    side: THREE.DoubleSide,
  });
  for (let i = 1; i < 9; i++) {
    const page = new THREE.Mesh(pageGeo, i % 4 === 0 ? mats.goldBright : leaf);
    page.position.y = -i * 0.012;
    page.scale.x = 1 + i * 0.002;
    bookSpread.add(page);
  }
  const binding = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.025, 1.44),
    mats.gold,
  );
  binding.position.y = -0.148;
  bookSpread.add(binding);
  bookSpread.scale.setScalar(1.13);

  bookGroup.add(bookSpread);
  const lamp = new THREE.PointLight(0xffc078, 5, 5);
  lamp.position.set(0.25, 2.45, 1.15);
  bookGroup.add(lamp);
  group.add(bookGroup);

  return { group, bookGroup };
}

// Barb ridges, an ivory rachis and a peacock eye are baked once per world.
function plumage(m: DioramaMaterials) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const fill = ctx.createLinearGradient(0, 0, 0, 512);
  for (const [i, col] of [
    "#ffc87a",
    "#933723",
    "#1a4551",
    "#367572",
    "#9f602f",
    "#3e2025",
  ].entries())
    fill.addColorStop(i / 5, col);
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 128, 512);
  for (const [i, col] of [
    "#c79754",
    "#331f32",
    "#259591",
    "#132337",
  ].entries()) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(64, 85, 41 - i * 9, 61 - i * 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 0; y < 600; y += 3)
    for (const side of [-1, 1]) {
      ctx.strokeStyle = y % 2 ? "#fff2be66" : "#190e2088";
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.quadraticCurveTo(64 + side * 39, y - 13, 64 + side * 70, y - 57);
      ctx.stroke();
    }
  ctx.fillStyle = "#ffdf99";
  ctx.fillRect(63, 118, 2, 394);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  m.textures.push(tex);
  return new THREE.MeshStandardMaterial({
    map: tex,
    side: THREE.DoubleSide,
    roughness: 0.47,
    metalness: 0.17,
    vertexColors: true,
  });
}
export function buildSimurgh3D(m: DioramaMaterials) {
  const group = new THREE.Group(),
    leftWing = new THREE.Group(),
    rightWing = new THREE.Group(),
    tailGroup = new THREE.Group(),
    wrists: THREE.Group[] = [];
  group.add(leftWing, rightWing, tailGroup);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const quill = plumage(m);
  function feather(
    parent: THREE.Group,
    root: THREE.Vector3,
    end: THREE.Vector3,
    w: number,
    arch: number,
    tint: number,
  ) {
    const d = end.clone().sub(root),
      side = v(-d.z, 0, d.x).normalize(),
      rgb = new THREE.Color(tint);
    const geo = new THREE.PlaneGeometry(1, 1, 4, m.low ? 9 : 18),
      p = geo.attributes.position,
      uv = geo.attributes.uv,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i) * 2 - 1,
        t = uv.getY(i);
      const width = w * Math.sin(t * Math.PI) ** 0.57 * (0.65 + 0.55 * t);
      const pt = root
        .clone()
        .addScaledVector(d, t)
        .addScaledVector(side, width * (u + 0.23 * Math.sin(t * 5)));
      pt.y += Math.sin(t * Math.PI) * arch - Math.abs(u) * width * 0.29;
      p.setXYZ(i, pt.x, pt.y, pt.z);
      const brightness = 0.52 + t * 0.88;
      colors.push(rgb.r * brightness, rgb.g * brightness, rgb.b * brightness);
    }
    geo.computeVertexNormals();
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geo, quill);
    mesh.castShadow = true;
    parent.add(mesh);
  }
  for (const side of [-1, 1]) {
    const wing = side === -1 ? leftWing : rightWing;
    const wrist = new THREE.Group();
    wrist.position.set(side * 2.1, 0.43, 0.32);
    wing.add(wrist);
    wrists.push(wrist);
    // Primary feathers fan out from the wrist. Secondary vanes overlap the elbow.
    for (let j = 0; j < 12; j++) {
      const t = j / 11;
      feather(
        wrist,
        v(0, 0, -t * 0.74),
        v(side * (3.6 - t * t * 2.87), 0.74 - t * 1.21, -0.28 - 2.58 * t),
        0.33,
        0.18,
        0xffdcad,
      );
    }
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 15; j++) {
        const t = j / 14;
        feather(
          wing,
          v(
            side * (0.12 + 2.04 * t),
            0.44 * t + 0.07 * row,
            0.56 + 0.29 * Math.sin(t * 3),
          ),
          v(
            side * (0.1 + t * (3.1 + 0.32 * row)),
            0.66 * t - 0.38 + 0.13 * row,
            -2.15 + row * 0.72 + t * 0.22,
          ),
          0.32 - row * 0.025,
          0.41,
          [0x94dede, 0xff9762, 0xffe491][row],
        );
      }
  }
  tailGroup.position.z = -0.92;
  for (let j = -6; j <= 6; j++)
    feather(
      tailGroup,
      v(0, 0, 0),
      v(j * 0.43, -1.2 + 0.1 * Math.abs(j), -7.6 + 0.61 * Math.abs(j)),
      0.34,
      0.66,
      j % 2 ? 0xfca477 : 0xaaffef,
    );
  // Sweep a continuous keel, nape and hooked bill along the bird's spine.
  function body(keys: number[][], mat: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(keys.map(([z, y]) => v(0, y, z)));
    const segments = keys.length * 4,
      geo = new THREE.TubeGeometry(curve, segments, 1, 20, false),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / 21) / segments,
        u = curve.getUtoTmapping(t, 0) * (keys.length - 1),
        k = Math.min(keys.length - 2, Math.floor(u));
      const center = curve.getPointAt(t),
        pt = new THREE.Vector3().fromBufferAttribute(p, i).sub(center);
      pt.multiplyScalar(
        THREE.MathUtils.lerp(keys[k][2], keys[k + 1][2], u - k),
      );
      pt.x *= 0.84;
      pt.add(center);
      p.setXYZ(i, pt.x, pt.y, pt.z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    group.add(mesh);
  }
  body(
    [
      [-1.6, -0.05, 0.04],
      [-0.8, 0.04, 0.44],
      [0.01, 0, 0.65],
      [0.52, 0.03, 0.57],
      [0.9, 0.22, 0.39],
      [1.13, 0.62, 0.28],
      [1.38, 0.9, 0.32],
      [1.62, 0.98, 0.34],
      [1.87, 0.94, 0.22],
      [1.93, 0.91, 0.02],
    ],
    m.goldBright,
  );
  body(
    [
      [1.77, 0.94, 0.18],
      [2.02, 0.93, 0.14],
      [2.18, 0.82, 0.08],
      [2.21, 0.67, 0.005],
    ],
    m.obsidian,
  );
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.069, 12, 8),
      m.obsidian,
    );
    eye.position.set(s * 0.243, 1.03, 1.69);
    group.add(eye);
    for (let j = 0; j < 12; j++)
      feather(
        group,
        v(s * 0.21, 0.61 + j * 0.025, 1.25 + j * 0.028),
        v(s * (0.36 + j * 0.011), -0.34 + j * 0.08, 0.01 + j * 0.035),
        0.115,
        0.13,
        0xffb75f,
      );
  }
  for (let j = -3; j <= 3; j++)
    feather(
      group,
      v(0, 1.19, 1.57),
      v(j * 0.16, 1.52, 0.25 + 0.05 * Math.abs(j)),
      0.125,
      0.25,
      0xff9a49,
    );
  return { group, leftWing, rightWing, wrists, tailGroup };
}
export type SimurghHandles = ReturnType<typeof buildSimurgh3D>;

export function buildHaftKhanDragon(m: DioramaMaterials) {
  const group = new THREE.Group();
  const path = new THREE.CatmullRomCurve3(
    Array.from(
      { length: 25 },
      (_, i) =>
        new THREE.Vector3(
          3 * Math.sin(i * 0.43),
          0.4 + Math.pow(i / 24, 4) * 5,
          2 * Math.cos(i * 0.43),
        ),
    ),
  );
  const geo = new THREE.TubeGeometry(path, 90, 1, 12, false),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 13) / 90,
      center = path.getPointAt(t);
    const pt = new THREE.Vector3()
      .fromBufferAttribute(p, i)
      .lerp(
        center,
        1 -
          (0.56 * Math.sin(Math.PI * t * 0.8) ** 0.6 +
            0.32 * Math.exp(-(((t - 0.96) / 0.03) ** 2))),
      );
    p.setXYZ(i, pt.x, pt.y, pt.z);
  }
  geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo, m.emeraldDragon));
  const head = new THREE.Group();
  head.position.copy(path.getPointAt(1));
  group.add(head);
  const profile = [
    [0.24, -0.48],
    [0.6, -0.24],
    [0.69, 0.23],
    [0.47, 0.72],
    [0.34, 1.12],
    [0.08, 1.24],
  ];
  const muzzle = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    18,
  );
  muzzle.rotateX(Math.PI / 2);
  muzzle.scale(1, 0.72, 1);
  head.add(new THREE.Mesh(muzzle, m.emeraldDragon));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 9, 6),
      m.goldBright,
    );
    eye.position.set(0.49 * side, 0.23, 0.53);
    head.add(eye);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.3 * side, 0.21, 0),
      new THREE.Vector3(0.61 * side, 0.64, -0.32),
      new THREE.Vector3(0.83 * side, 1.06, -1.08),
    ]);
    const horn = new THREE.TubeGeometry(curve, 9, 0.17, 7, false);
    const points = horn.attributes.position;
    for (let k = 0; k < points.count; k++) {
      const t = Math.floor(k / 8) / 9;
      const pt = new THREE.Vector3()
        .fromBufferAttribute(points, k)
        .lerp(curve.getPointAt(t), t);
      points.setXYZ(k, pt.x, pt.y, pt.z);
    }
    horn.computeVertexNormals();
    head.add(new THREE.Mesh(horn, m.gold));
  }
  for (let j = 8; j < 42; j++) {
    const pt = path.getPointAt(j / 42);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 7), m.gold);
    crest.position.copy(pt);
    crest.position.y += 0.55;
    crest.rotation.z = 0.48;
    group.add(crest);
  }
  return group;
}
