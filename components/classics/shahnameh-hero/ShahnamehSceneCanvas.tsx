"use client";

import { useEffect, useRef, useState } from "react";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import * as THREE from "three";
import { buildShahnamehWorld } from "./world-geometry";
import { getRoadCenterX, getRoadElevation, STATION_Z } from "./world-path";

export type Quality = "auto" | "low" | "medium" | "high";
const maps = [
  "stone-relief",
  "stone-relief-bump",
  "shahnameh-manuscript",
  "banner-crimson",
].map((name) => "/classics/shahnameh-hero/" + name + ".webp");
const grades = [
  [0, "#ffcc88", "#af8882", "#435b74", "#ffdaa3", 0.18, 0.22, 3.15, 109],
  [0.36, "#d8a779", "#786469", "#322f44", "#ffac61", -0.28, 0.26, 3.4, 85],
  [0.55, "#ddd4b9", "#698994", "#213c55", "#ffe3bc", 0.32, 0.44, 3.1, 125],
  [0.73, "#ffb56d", "#be7462", "#553753", "#ff9a4a", -0.37, 0.21, 4, 98],
  [0.94, "#755776", "#263360", "#080e26", "#a8ccff", 0.23, 0.28, 1.25, 90],
  [1, "#614467", "#1d3057", "#060d22", "#a8ccff", 0.23, 0.28, 1.25, 90],
] as const;
const keys = grades.map(([at, horizon, mid, top, sun, x, y, power, far]) => ({
  at,
  horizon: new THREE.Color(horizon),
  mid: new THREE.Color(mid),
  top: new THREE.Color(top),
  sun: new THREE.Color(sun),
  x,
  y,
  power,
  far,
}));

interface ShahnamehSceneCanvasProps {
  quality: Quality;
  /** Normalized scroll progress [0..1] along the continuous 5-station 3D world */
  progressRef: React.MutableRefObject<number>;
  /** Called once the first WebGL frame has rendered */
  onReady?: () => void;
  /** Called if WebGL fails or context is lost */
  onFallback?: () => void;
}

function cameraPath(isMobile: boolean) {
  const gx = getRoadCenterX(STATION_Z.gateway);
  const gy = getRoadElevation(STATION_Z.gateway);

  const mx = getRoadCenterX(STATION_Z.mythic);
  const my = getRoadElevation(STATION_Z.mythic);

  const hx = getRoadCenterX(STATION_Z.heroic);
  const hy = getRoadElevation(STATION_Z.heroic);

  const sx = getRoadCenterX(STATION_Z.historical);
  const sy = getRoadElevation(STATION_Z.historical);

  const fx = getRoadCenterX(STATION_Z.ferdowsi);
  const fy = getRoadElevation(STATION_Z.ferdowsi);

  const camPts = [
    new THREE.Vector3(gx - 1, gy + 3.6, isMobile ? 78 : 68),

    new THREE.Vector3(gx + 0.45, gy + 3.25, 51),

    new THREE.Vector3(gx, gy + 4.3, 34.0),

    new THREE.Vector3(
      getRoadCenterX(24),
      getRoadElevation(24) + 5.6,
      isMobile ? 30 : 24,
    ),

    new THREE.Vector3(
      mx + 0.65,
      my + 4.6,
      STATION_Z.mythic + (isMobile ? 34 : 24),
    ),

    new THREE.Vector3(
      getRoadCenterX(-34),
      getRoadElevation(-34) + 6.4,
      isMobile ? -28 : -34,
    ),

    new THREE.Vector3(
      hx + 0.15,
      hy + 4.2,
      STATION_Z.heroic + (isMobile ? 35 : 26),
    ),

    new THREE.Vector3(getRoadCenterX(-94), getRoadElevation(-94) + 6.4, -94),

    new THREE.Vector3(getRoadCenterX(-110) - 1, sy + 3.25, -110),

    new THREE.Vector3(sx, sy + 5.4, STATION_Z.historical - 4.0),

    new THREE.Vector3(
      fx + (isMobile ? 0.3 : 1.6),
      fy + 6.2,
      STATION_Z.ferdowsi + 16.5,
    ),

    new THREE.Vector3(
      fx + (isMobile ? 0.12 : 2.15),
      fy + 4.65,
      STATION_Z.ferdowsi + (isMobile ? 10.8 : 8.5),
    ),
  ];

  const lookPts = [
    // 0: Looking across the whole miniature diorama valley
    new THREE.Vector3(gx, gy + 8.1, 38),
    // 1: Focusing on the Gateway arch
    new THREE.Vector3(gx, gy + 5.4, 32.0),
    // 2: Looking through the arch onto the river bridge
    new THREE.Vector3(getRoadCenterX(8), getRoadElevation(8) + 3.0, 6.0),
    // 3: Guiding eye into the Mythic Valley & Mount Damavand
    new THREE.Vector3(mx - 1.5, my + 4.5, STATION_Z.mythic - 2.0),
    // 4: Wide Mythic framing: Takht-e Jamshid (left), Kaveh/Fereydun (center), Zahhak (right) & Damavand!
    new THREE.Vector3(
      mx - (isMobile ? 1.75 : 1),
      my + 5.6,
      STATION_Z.mythic - 6.0,
    ),
    // 5: Guiding eye over the second stone bridge into Heroic Plains
    new THREE.Vector3(hx + 0.5, hy + 5.0, STATION_Z.heroic),
    // 6: Wide Heroic composition: Rostam & Rakhsh (left-center), Fortress & Tents (right), Dragon & Simurgh!
    new THREE.Vector3(hx - 2.3, hy + 8.45, STATION_Z.heroic - 4.0),
    // 7: Framing the grand Sasanian Taq-e Kasra ahead
    new THREE.Vector3(sx, sy + 6.2, STATION_Z.historical),
    // 8: Looking right through Taq-e Kasra toward the sunlit sanctuary
    new THREE.Vector3(sx, sy + 8.85, STATION_Z.historical - 10.0),
    // 9: Emerging into Ferdowsi's garden crest
    new THREE.Vector3(fx, fy + 4.5, STATION_Z.ferdowsi - 2.0),
    // 10: Approaching Hakim Ferdowsi & the open Shahnameh
    new THREE.Vector3(fx, fy + 3.9, STATION_Z.ferdowsi - 1.6),
    // 11: Final serene composition
    new THREE.Vector3(fx - 0.22, fy + 5.36, STATION_Z.ferdowsi - 0.4),
  ];

  return {
    cameraCurve: new THREE.CatmullRomCurve3(camPts, false, "catmullrom", 0.5),
    lookAtCurve: new THREE.CatmullRomCurve3(lookPts, false, "catmullrom", 0.5),
  };
}
function startJourney(
  host: HTMLDivElement,
  world: ReturnType<typeof buildShahnamehWorld>,
  clips: THREE.AnimationClip[],
  progressRef: ShahnamehSceneCanvasProps["progressRef"],
  isMobile: boolean,
  isLowPower: boolean,
  high: boolean,
  onReady?: () => void,
  onFallback?: () => void,
) {
  const gl = new THREE.WebGLRenderer({
    antialias: !isLowPower,
    powerPreference: "high-performance",
  });
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.06;
  gl.shadowMap.enabled = !isLowPower;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.setPixelRatio(
    Math.min(devicePixelRatio, high ? 1.75 : isLowPower ? 1 : 1.25),
  );
  host.appendChild(gl.domElement);
  const camera = new THREE.PerspectiveCamera(isMobile ? 68 : 48, 1, 0.16, 380);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(),
    hemi = new THREE.HemisphereLight("#adbedd", "#ad8664", 1.3),
    fill = new THREE.DirectionalLight("#99bedd", 1.34);
  fill.position.set(-32, 24, -40);
  sun.castShadow = !isLowPower;
  sun.shadow.mapSize.setScalar(high ? 2048 : 1024);
  Object.assign(sun.shadow.camera, {
    left: -31,
    right: 31,
    top: 31,
    bottom: -31,
    near: 1,
    far: 145,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.035;
  // A local reflection probe for the court metalwork only.
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(gl);
  const probe = pmrem.fromScene(studio, 0.06, 0.1, 100, { size: 64 });
  studio.dispose();
  pmrem.dispose();
  world.worldGroup.traverse((object) => {
    if (
      object instanceof THREE.Mesh &&
      object.material.name === "Court inlay"
    ) {
      object.material.envMap = probe.texture;
      object.material.envMapIntensity = 0.16;
    }
  });
  const castMixer = new THREE.AnimationMixer(world.worldGroup);
  for (const clip of clips) castMixer.clipAction(clip).play();
  scene.add(sun, sun.target, hemi, fill, world.worldGroup);
  scene.fog = new THREE.Fog("#ffcc88", 12, 104);
  const { cameraCurve, lookAtCurve } = cameraPath(isMobile);
  const fires: THREE.Object3D[] = [];
  world.worldGroup.traverse((o) => {
    if (o.name === "brazier") fires.push(o);
  });
  const fireLight = new THREE.PointLight(0xff7829, 0, 9),
    point = new THREE.Vector3();
  scene.add(fireLight);
  const river = world.worldGroup.getObjectByName("river")!,
    pool = world.worldGroup.getObjectByName("pool")!;
  const finalView = new THREE.Vector3(
    0.26,
    getRoadElevation(STATION_Z.ferdowsi) + 5.04,
    STATION_Z.ferdowsi + (isMobile ? 5.85 : 3.64),
  );
  const finalFocus = new THREE.Vector3(
    0,
    getRoadElevation(STATION_Z.ferdowsi) + 4.06,
    STATION_Z.ferdowsi + 0.7,
  );
  // Keep light counts stable across station culling to avoid mid-flight shader recompilation.
  const fixedLights: THREE.PointLight[] = [];
  world.worldGroup.traverse((o) => {
    if (o instanceof THREE.PointLight) fixedLights.push(o);
  });
  for (const light of fixedLights) scene.attach(light);
  const sample = { time: 0, count: 0 };
  const pointerTarget = { x: 0, y: 0 },
    pointerCurrent = { x: 0, y: 0 };
  const resize = () => {
    const w = host.clientWidth || 1,
      h = host.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    gl.setSize(w, h, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const lost = (e: Event) => {
    e.preventDefault();
    onFallback?.();
  };
  gl.domElement.addEventListener("webglcontextlost", lost);
  const onMove = (e: PointerEvent) => {
    pointerTarget.x = THREE.MathUtils.clamp(
      (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1,
      -1,
      1,
    );
    pointerTarget.y = THREE.MathUtils.clamp(
      (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1,
      -1,
      1,
    );
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  const camPos = new THREE.Vector3(),
    lookPos = new THREE.Vector3();
  let smoothedProgress = progressRef.current,
    ready = false,
    elapsed = 0,
    last = 0,
    frame = 0,
    inView = true;
  function render(now: number) {
    const rawDelta = last ? (now - last) * 0.001 : 0;
    last = now;
    elapsed += rawDelta;
    // Use sustained frame times only. Ignore startup and tab-resume stalls.
    const meter = sample;
    if (rawDelta < 0.18) {
      meter.time += rawDelta;
      meter.count++;
      if (meter.time >= 2.5) {
        const fps = meter.count / meter.time,
          cap = Math.min(
            window.devicePixelRatio,
            high ? 1.75 : isLowPower ? 1 : 1.25,
          );
        const ratio = gl.getPixelRatio();
        const next = THREE.MathUtils.clamp(
          ratio + (fps < 32 ? -0.125 : fps > 54 ? 0.125 : 0),
          0.75,
          Math.max(0.75, cap),
        );
        if (next !== ratio) {
          gl.setPixelRatio(next);
          world.handles.moteUniforms.uPixelRatio.value = next;
        }
        meter.count = 0;
        meter.time = 0;
      }
    }
    const dt = Math.min(rawDelta, 0.05);
    castMixer.update(dt);

    const targetP = THREE.MathUtils.clamp(progressRef.current, 0, 1);

    smoothedProgress +=
      (targetP - smoothedProgress) * (1 - Math.exp(-dt * 5.8));
    const p = smoothedProgress;

    pointerCurrent.x +=
      (pointerTarget.x - pointerCurrent.x) * Math.min(1, dt * 3.0);
    pointerCurrent.y +=
      (pointerTarget.y - pointerCurrent.y) * Math.min(1, dt * 3.0);

    // 1. Continuous spline camera + subtle organic breathing & mouse parallax
    // Use synchronized parameter `getPoint(p)` so camera & lookAt stay locked to the exact same station segment
    cameraCurve.getPoint(p, camPos);
    lookAtCurve.getPoint(p, lookPos);

    const driftX = Math.sin(elapsed * 0.35) * 0.14;
    const driftY = Math.cos(elapsed * 0.28) * 0.09;
    const parallaxScale = isMobile ? 0.3 : 0.78;

    camPos.x += pointerCurrent.x * parallaxScale + driftX;
    camPos.y += -pointerCurrent.y * (parallaxScale * 0.38) + driftY;

    // Centre the pass beside the Derafsh even at maximum pointer parallax.
    const clearance =
      1 -
      THREE.MathUtils.smoothstep(
        Math.abs(camPos.z - (STATION_Z.mythic + 3.6)),
        2,
        16,
      );
    camPos.x = THREE.MathUtils.lerp(
      camPos.x,
      getRoadCenterX(STATION_Z.mythic) + 0.85,
      clearance,
    );
    // Keep the axial passage clear. Move into a low, three-quarter portrait
    // at the throne, bank around the horse and settle on the last spread.
    const portrait = Math.exp(-(((p - 0.39) / 0.023) ** 2)),
      hero = Math.exp(-(((p - 0.577) / 0.021) ** 2));
    camPos.x += portrait * 1.16 + hero * 0.91;
    lookPos.x += portrait * 4.1 - hero * 3.6;
    camPos.y -= portrait * 0.93 + hero * 0.58;
    const vista = Math.exp(-(((p - 0.462) / 0.035) ** 2));
    camPos.y += vista * 6.2;
    lookPos.y += vista * 2.2;
    const close = THREE.MathUtils.smoothstep(p, 0.951, 1);
    camPos.lerp(finalView, close);
    lookPos.lerp(finalFocus, close);
    // Only one planar reflection can render at a time.
    river.visible = camPos.z > -151;
    pool.visible = camPos.z <= -151;
    camera.position.copy(camPos);
    camera.lookAt(lookPos);

    // Keep sky dome centered on camera
    const { handles } = world;
    // Cull complete station groups beyond the opaque fog and behind the viewer.
    for (const landmark of world.worldGroup.children) {
      if (landmark.name === "station")
        landmark.visible =
          camPos.z - landmark.position.z < 132 &&
          camPos.z - landmark.position.z > -23;
    }
    handles.skyMesh.position.copy(camPos);
    handles.skyUniforms.uTime.value = elapsed;

    const i = Math.max(
      1,
      keys.findIndex((k) => k.at >= p),
    );
    const a = keys[i - 1],
      b = keys[i],
      t = THREE.MathUtils.smoothstep(p, a.at, b.at);
    const u = handles.skyUniforms;
    u.uHorizonColor.value.lerpColors(a.horizon, b.horizon, t);
    u.uMidColor.value.lerpColors(a.mid, b.mid, t);
    u.uZenithColor.value.lerpColors(a.top, b.top, t);
    u.uSunColor.value.lerpColors(a.sun, b.sun, t);
    u.uNight.value = THREE.MathUtils.smoothstep(p, 0.79, 0.95);
    u.uSunDir.value.set(
      THREE.MathUtils.lerp(a.x, b.x, t),
      THREE.MathUtils.lerp(a.y, b.y, t),
      -1,
    );
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(u.uHorizonColor.value).multiplyScalar(0.78);
      scene.fog.far = THREE.MathUtils.lerp(a.far, b.far, t);
    }
    if (hemi) {
      hemi.intensity = 1.48 - u.uNight.value * 0.88;
      hemi.color.copy(u.uMidColor.value).lerp(u.uSunColor.value, 0.4);
    }
    // Follow camera gently with the sun shadow frustum so soft shadows stay crisp everywhere
    if (sun && sun.target) {
      sun.target.position.set(lookPos.x, lookPos.y, lookPos.z - 6);
      sun.target.updateMatrixWorld();
      sun.position.set(
        lookPos.x + u.uSunDir.value.x * 88,
        lookPos.y + 21 + u.uSunDir.value.y * 27,
        lookPos.z + 13,
      );
      sun.color.copy(u.uSunColor.value);
      sun.intensity = THREE.MathUtils.lerp(a.power, b.power, t);
    }

    // 2. Living World Animations (even when user is not scrolling!)
    handles.riverUniforms.uTime.value = elapsed;
    for (const wf of handles.waterfallUniforms) wf.uTime.value = elapsed;
    for (const b of handles.bannerUniforms) b.uTime.value = elapsed;
    for (const f of handles.flameUniforms) f.uTime.value = elapsed;
    handles.moteUniforms.uTime.value = elapsed;

    // Gentle foliage sway on pomegranate trees
    for (let i = 0; i < handles.swayingTrees.length; i++) {
      handles.swayingTrees[i].rotation.z =
        Math.sin(elapsed * 1.15 + i * 1.7) * 0.032;
    }

    // The guide circles the valley, then sweeps past on the way out of Zabul.
    const pass = THREE.MathUtils.smoothstep(p, 0.552, 0.614);
    const angle = elapsed * 0.22;
    const guide = handles.simurgh;
    guide.group.visible = p < 0.68;
    const sweep = THREE.MathUtils.smoothstep(p, 0.28, 0.51);
    guide.group.position.set(
      THREE.MathUtils.lerp(
        3 + Math.sin(angle) * 12,
        6 + Math.sin(angle) * 4,
        sweep,
      ) -
        pass * 13,
      18.9 + Math.sin(angle * 2.4) * 1.1 + 3 * (1 - sweep) - pass * 3.8,
      THREE.MathUtils.lerp(
        camPos.z - 54,
        STATION_Z.heroic - 13 + Math.cos(angle) * 5,
        sweep,
      ) +
        pass * 8,
    );
    guide.group.rotation.y = Math.atan2(
      Math.cos(angle) * 6 - pass * 16,
      -Math.sin(angle) * 6 + pass * 6,
    );
    guide.group.rotation.z = -0.15 + 0.15 * Math.sin(angle * 2);
    const stroke = elapsed * 2.55,
      flap = 0.29 * Math.sin(stroke) + 0.08;
    guide.leftWing.rotation.z = -flap;
    guide.rightWing.rotation.z = flap;
    guide.wrists.forEach((w, j) => {
      w.rotation.z = (j ? 1 : -1) * 0.33 * Math.sin(stroke - 1.25);
      w.rotation.x = 0.09 * Math.cos(stroke);
    });
    guide.tailGroup.children.forEach((f, j) => {
      f.rotation.x = 0.105 * Math.sin(elapsed * 1.62 + j * 0.34);
      f.rotation.y = 0.09 * Math.cos(elapsed * 1.44 + j * 0.25);
    });
    guide.tailGroup.rotation.x = Math.sin(elapsed * 2.1) * 0.12;
    // Small flocks of birds gliding & flapping lazily
    for (const bird of handles.birds) {
      const a = elapsed * bird.speed + bird.phase;
      const bx = bird.centerX + Math.cos(a) * bird.radius;
      const bz = bird.centerZ + Math.sin(a) * bird.radius;
      const by = bird.centerY + Math.sin(elapsed * 1.1 + bird.phase) * 0.7;
      bird.group.position.set(bx, by, bz);
      bird.group.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
      const bFlap = Math.sin(elapsed * 8.5 + bird.phase) * 0.55;
      bird.leftWing.rotation.z = bFlap;
      bird.rightWing.rotation.z = -bFlap;
    }

    // Miniature butterflies fluttering gently near the flowers
    for (const bf of handles.butterflies) {
      const t = elapsed * bf.speed + bf.phase;
      bf.group.position.set(
        bf.origin.x + Math.sin(t * 0.9) * 1.4,
        bf.origin.y + Math.sin(t * 2.1) * 0.42,
        bf.origin.z + Math.cos(t * 0.75) * 1.4,
      );
      bf.group.rotation.y = t * 0.9;
      const wFlap = Math.sin(elapsed * 16.0 + bf.phase) * 0.85;
      bf.leftWing.rotation.y = wFlap;
      bf.rightWing.rotation.y = -wFlap;
    }

    let closest = 29;
    for (const fire of fires) {
      fire.getWorldPosition(point);
      const distance = point.distanceTo(camPos);
      if (distance < closest) {
        closest = distance;
        fireLight.position.copy(point);
      }
    }
    fireLight.intensity =
      (1 - THREE.MathUtils.smoothstep(closest, 15, 29)) *
      (13 + 2 * Math.sin(elapsed * 13) + Math.sin(elapsed * 27));
    gl.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady?.();
    }
    frame = requestAnimationFrame(render);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (inView && !document.hidden) frame = requestAnimationFrame(render);
  }
  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      sync();
    },
    { rootMargin: "140px" },
  );
  io.observe(host);
  document.addEventListener("visibilitychange", sync);
  sync();
  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    observer.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", sync);
    gl.domElement.removeEventListener("webglcontextlost", lost);
    world.worldGroup.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
      if (o instanceof Reflector) o.dispose();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (
        o instanceof THREE.Mesh ||
        o instanceof THREE.Points ||
        o instanceof THREE.Sprite
      ) {
        o.geometry.dispose();
        for (const m of Array.isArray(o.material) ? o.material : [o.material])
          m.dispose();
      }
    });
    probe.dispose();
    castMixer.stopAllAction();
    castMixer.uncacheRoot(world.worldGroup);
    sun.shadow.dispose();
    world.handles.textures.forEach((t) => t.dispose());
    gl.dispose();
    gl.domElement.remove();
    gl.forceContextLoss();
  };
}

export default function ShahnamehSceneCanvas({
  quality,
  progressRef,
  onReady,
  onFallback,
}: ShahnamehSceneCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  const [deviceInfo, setDeviceInfo] = useState(() => {
    const mobile =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 768px)").matches;
    const threads =
      typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
    return { isMobile: mobile, threads };
  });

  useEffect(() => {
    const media = matchMedia("(max-width: 768px)");
    const resize = () =>
      setDeviceInfo((prev) => ({ ...prev, isMobile: media.matches }));
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  const level =
    quality === "auto"
      ? deviceInfo.isMobile || deviceInfo.threads <= 4
        ? "low"
        : deviceInfo.threads >= 10
          ? "high"
          : "medium"
      : quality;
  const low = level === "low",
    high = level === "high";
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false,
      dispose: (() => void) | undefined;
    const loader = new THREE.TextureLoader();
    const textures = maps.map((url) => loader.loadAsync(url));
    Promise.all([
      Promise.all(textures),
      new GLTFLoader().loadAsync("/classics/shahnameh-hero/court.glb"),
      new GLTFLoader().loadAsync("/classics/shahnameh-hero/strata.glb"),
    ])
      .then(([images, model, rocks]) => {
        const court = model.scene.getObjectByName("Jamshid") as THREE.Mesh<
          THREE.BufferGeometry,
          THREE.MeshStandardMaterial
        >;
        const { map, roughnessMap } = court.material;
        if (!map || !roughnessMap) throw new Error("Missing court textures");
        const release = () => {
          for (const texture of [map, roughnessMap]) {
            texture.dispose();
            if (
              typeof ImageBitmap !== "undefined" &&
              texture.image instanceof ImageBitmap
            )
              texture.image.close();
          }
        };
        if (cancelled) {
          release();
          return;
        }
        model.scene.add(rocks.scene);
        const world = buildShahnamehWorld(low, [map, ...images], model.scene);
        const stopJourney = startJourney(
          host,
          world,
          model.animations,
          progressRef,
          deviceInfo.isMobile,
          low,
          high,
          onReady,
          onFallback,
        );
        dispose = () => {
          stopJourney();
          release();
        };
      })
      .catch((error) => {
        if (!cancelled) {
          console.error(error);
          onFallback?.();
        }
      });
    return () => {
      cancelled = true;
      dispose?.();
      for (const texture of textures)
        void texture.then(
          (t) => t.dispose(),
          () => {},
        );
    };
  }, [deviceInfo.isMobile, high, low, onFallback, onReady, progressRef]);
  return (
    <div ref={hostRef} className="shah-hero-canvas-host" aria-hidden="true" />
  );
}
