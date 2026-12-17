import * as THREE from "three";
import { PALETTE } from "./palette";

/**
 * 1. Bright Persian Miniature Sky Dome Shader
 * Crisp turquoise-azure sky with warm sunlit horizon & gentle sun glow.
 */
export function createStylizedSkyMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uZenithColor: { value: new THREE.Color(PALETTE.skyZenith) },
    uMidColor: { value: new THREE.Color(PALETTE.skyBlue) },
    uHorizonColor: { value: new THREE.Color(PALETTE.skyHorizon) },
    uSunColor: { value: new THREE.Color(PALETTE.sunWarm) },
    uNight: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.42, 0.44, -0.78).normalize() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vDir;
 uniform float uNight;
 float hash(vec2 p){return fract(sin(dot(p,vec2(15.734,71.362)))*43758.54);}
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
 vec3 d=normalize(vDir);
 float h=max(0.,d.y);
 vec3 col=mix(uHorizonColor,uMidColor,smoothstep(.01,.38,h));
 col=mix(col,uZenithColor,smoothstep(.28,.7,h));
 vec2 q=d.xz/(h+.09)*1.3+vec2(uTime*.012,0.);
 float clouds=noise(q)*.5+noise(q*2.1)*.26+noise(q*4.3)*.14+noise(q*9.)*.07+noise(q*20.)*.03;
 float sun=length(d-normalize(uSunDir));
 float shaft=noise(vec2(atan(d.x-uSunDir.x,d.y-uSunDir.y)*23.,uTime*.02));
 col=mix(col,uHorizonColor*.8+uSunColor*.14,smoothstep(.42,.74,clouds)*smoothstep(0.,.2,h));
 col+=uSunColor*(.35+shaft*.21)*exp(-sun*5.)*(1.-uNight);
 col+=uSunColor*(exp(-sun*18.)*1.25+2.*(1.-smoothstep(.038,.041,sun)));
 vec2 cell=d.xy*185.;
 col+=uNight*step(.982,hash(floor(cell)))*(1.-smoothstep(.01,.22,length(fract(cell)-.5)))*1.75;
        gl_FragColor = vec4(col, 1.0);
 #include <colorspace_fragment>
      }
    `,
  });

  return { material, uniforms };
}

/**
 * 2. Animated Turquoise River Shader
 * Flowing Persian turquoise water with stylized white foam ribbons & sunlight sparkles.
 */
export function createTurquoiseRiverMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color("#12343c") },
    uShallowColor: { value: new THREE.Color("#456861") },
    uFoamColor: { value: new THREE.Color("#EFFCFC") },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      #ifdef PLANAR_RIVER
      uniform mat4 textureMatrix;
      varying vec4 projected;
      #endif
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float height=sin(uv.y * 42.0 - uTime * 2.4 + uv.x * 6.0) * 0.045;
        #ifdef PLANAR_RIVER
        projected=textureMatrix*vec4(pos,1.);
        pos.z+=height;
        #else
        pos.y+=height;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      #ifdef PLANAR_RIVER
      uniform sampler2D tDiffuse;
      varying vec4 projected;
      #endif
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      varying vec2 vUv;

      float wave(vec2 p) {
        return sin(p.x * 8.0 + sin(p.y * 5.0)) * 0.5 + 0.5;
      }

      void main() {
        vec2 flowUv = vec2(vUv.x, vUv.y * 57.0 - uTime * 0.43);
        float w1 = wave(flowUv * vec2(1.4, 2.2));
        float w2 = wave(flowUv * vec2(2.6, 3.8) + vec2(1.7, -uTime * 0.5));
        float ripples = w1 * 0.55 + w2 * 0.45;

        // Bank foam along left and right edges
        float bankEdge = 1.0 - smoothstep(0.0, 0.16, min(vUv.x, 1.0 - vUv.x));
        float bankRipple = smoothstep(0.45, 0.85, bankEdge + ripples * 0.25);

        // Stylized ribbon streaks in the center current
        float streak = smoothstep(0.76, 0.90, ripples) * (1.0 - bankEdge * 0.5);

        vec3 col = mix(uDeepColor, uShallowColor, smoothstep(0.25, 0.85, ripples));
        col = mix(col, uFoamColor, clamp(bankRipple * 0.72 + streak * 0.11, 0.0, 0.92));

        // Gentle sun sparkle
        float ripple=sin(vUv.y*921.+sin(vUv.x*16.+uTime)*4.-uTime*3.)*.4+sin(vUv.x*42.+vUv.y*1140.-uTime*2.)*.24;
 float sparkle=pow(max(0.,ripples+ripple*.43),8.);
 col=mix(col,vec3(.42,.54,.56),smoothstep(.19,1.,ripples+ripple*.52)*.44);
        col += vec3(1.0, .76, .52) * sparkle * 0.13;

        #ifdef PLANAR_RIVER
        vec2 coord=projected.xy/projected.w+vec2(.004*ripple,.013*(ripples-.5));
        vec3 reflection=texture2D(tDiffuse,coord).rgb;
        gl_FragColor=vec4(mix(col,reflection,.54*(1.-bankRipple)),1.);
        #else
        gl_FragColor = vec4(col, 0.96);
        #endif
 #include <colorspace_fragment>
      }
    `,
  });

  return { material, uniforms };
}

/**
 * 3. Animated Stylized Waterfall Shader
 */
export function createWaterfallMaterial() {
  const uniforms = {
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float t = uTime * 2.2;
        float stream1 = sin(vUv.x * 24.0 + sin(vUv.y * 8.0 + t)) * 0.5 + 0.5;
        float stream2 = sin((vUv.y * 14.0 + t * 1.4) + vUv.x * 10.0) * 0.5 + 0.5;
        float foam = smoothstep(0.55, 0.92, stream1 * 0.6 + stream2 * 0.5);

        // Extra white froth at top crest & bottom splash
        float topFoam = smoothstep(0.78, 1.0, vUv.y);
        float bottomFoam = smoothstep(0.28, 0.0, vUv.y);

        vec3 waterCol = mix(vec3(0.18, 0.60, 0.62), vec3(0.42, 0.84, 0.86), stream2);
        vec3 col = mix(waterCol, vec3(0.96, 0.99, 1.0), clamp(foam * 0.65 + topFoam * 0.7 + bottomFoam * 0.85, 0.0, 1.0));

        float edgeAlpha = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        gl_FragColor = vec4(col, 0.9 * edgeAlpha);
      }
    `,
  });

  return { material, uniforms };
}

/**
 * 4. Vertex-Animated Waving Persian Crimson & Gold Banner Shader
 */
export function createWavingBannerMaterial(
  map: THREE.Texture,
  phaseOffset = 0,
) {
  const uniforms = {
    uTime: { value: 0 },
    uPhase: { value: phaseOffset },
    uMap: { value: map },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vUv = uv;
        vec3 pos = position;
        // Top edge (uv.y == 1) is fixed to the crossbar; lower fabric flutters freely
        float pin = 1.0 - uv.y;
        float wave1 = sin(uv.y * 7.0 - uTime * 3.2 + uPhase) * 0.18 * pin;
        float wave2 = cos(uv.x * 5.0 - uTime * 2.4 + uPhase) * 0.07 * pin;
        pos.z += wave1 + wave2;
        pos.x += sin(uv.y * 4.0 - uTime * 2.1 + uPhase) * 0.06 * pin;
        vWave = wave1;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        // Subtle sunlit cloth fold shading
        float foldLight = 1.0 + vWave * 1.15;
        if(gl_FragCoord.w<.012)discard;
 vec3 col = tex.rgb * clamp(foldLight, 0.82, 1.18);
        gl_FragColor = vec4(col, 1.0);
 #include <colorspace_fragment>
      }
    `,
  });

  return { material, uniforms };
}

/**
 * 5. Stylized Dancing Brazier Flame Shader
 */
export function createStylizedFlameMaterial(phase = 0) {
  const uniforms = {
    uTime: { value: 0 },
    uPhase: { value: phase },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uTime * 6.5 + uv.y * 5.0 + uPhase) * 0.12 * uv.y;
        pos.x += sway;
        pos.z += cos(uTime * 5.2 + uv.y * 4.0 + uPhase) * 0.08 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        float t=uTime*2.8+uPhase;
 float y=vUv.y;
 float x=vUv.x-.5+.13*y*sin(y*8.-t)+.05*y*sin(19.*y-2.6*t);
 float f=sin(27.*x+y*6.+t)*.1+sin(47.*x-17.*y+t*3.)*.053;
 float field=1.-y*(1.09+.13*sin(t))-abs(x)*1.93+f;
 float mask=smoothstep(.0,.2,field)*smoothstep(.0,.1,y);
 vec3 col=mix(vec3(1.,.22,.025),vec3(1.,.76,.15),smoothstep(.1,.46,field));
 col=mix(col,vec3(1.,.98,.76),smoothstep(.4,.76,field));
 float smoke=exp(-14.*x*x)*smoothstep(.36,.75,y)*(1.-smoothstep(.78,1.,y))*.16;
 col=mix(vec3(.42,.36,.34),col,mask);mask+=smoke;
 for(int i=0;i<7;i++){
 float a=float(i)*23.17;
 vec2 ember=vec2(.25*sin(a+t*.43),fract(t*.26+a));
 float glow=1.-smoothstep(.0,.017,distance(ember,vec2(x,y)));
 col+=glow*vec3(1.,.56,.04);mask+=glow;
 }
        gl_FragColor = vec4(col, mask * 0.94);
      }
    `,
  });

  return { material, uniforms };
}

/**
 * 6. Sunlit Floating Light Motes (Pollen / Golden Sparkles)
 */
export function createSunMotesMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: 1 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute float aScale;
      attribute float aPhase;
      varying float vAlpha;

      void main() {
        vec3 pos = position;
        pos.y += sin(uTime * 0.7 + aPhase) * 0.65;
        pos.x += cos(uTime * 0.45 + aPhase * 1.3) * 0.45;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aScale * uPixelRatio * (140.0 / max(-mv.z, 1.0));
        vAlpha = 0.35 + 0.45 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase * 2.0));
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float glow = pow(1.0 - d * 2.0, 2.0);
        gl_FragColor = vec4(1.0, 0.94, 0.72, glow * vAlpha * 0.65);
      }
    `,
  });

  return { material, uniforms };
}
