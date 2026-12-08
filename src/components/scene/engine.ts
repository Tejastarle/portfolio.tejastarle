import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  LineSegments,
  Matrix3,
  PerspectiveCamera,
  Plane,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FORMATIONS, MESH_EDGES, MESH_NODES, mulberry32, type V3 } from "./formations";

/**
 * One WebGL scene behind the whole page.
 *
 * A GPU particle field holds six formations and morphs between them as the
 * reader scrolls (see ./formations.ts). Every particle's motion — morphing,
 * intro assembly, curl-noise turbulence, pointer repulsion, per-formation
 * spin — runs in the vertex shader, so the CPU only writes a few uniforms per
 * frame regardless of particle count. A service-mesh overlay with labelled
 * nodes and travelling request pulses sits on the hero, and an Unreal bloom
 * pass gives the glow. Quality steps down automatically on slow GPUs.
 */

export type SceneMode = "story" | "ambient";
export type SceneOptions = { mode: SceneMode; reducedMotion: boolean };

/** Section id → formation index (the order of FORMATIONS). */
const ANCHORS = ["top", "about", "work", "experience", "skills", "contact"];
const LAST = ANCHORS.length - 1;

/** Where each formation sits, how bright it is, and where the camera goes. */
type Shot = { x: number; y: number; s: number; glow: number; camZ: number; camY: number; look: number };
const SHOTS_WIDE: Shot[] = [
  { x: 2.95, y: -0.25, s: 0.86, glow: 0.9, camZ: 10.2, camY: 0.0, look: 0 },
  { x: 0.0, y: -1.35, s: 1.0, glow: 0.42, camZ: 9.0, camY: 1.9, look: -0.6 },
  { x: 0.0, y: 0.0, s: 0.95, glow: 0.36, camZ: 10.6, camY: 0.0, look: 0 },
  { x: 3.25, y: 0.0, s: 1.0, glow: 0.6, camZ: 10.0, camY: 0.0, look: 0 },
  { x: -2.9, y: 0.1, s: 1.0, glow: 0.5, camZ: 9.6, camY: 0.0, look: 0 },
  { x: 4.1, y: -0.9, s: 1.1, glow: 0.8, camZ: 10.4, camY: 0.6, look: 0 },
];
const SHOTS_COMPACT: Shot[] = [
  { x: 0.0, y: 3.05, s: 0.5, glow: 0.85, camZ: 10.5, camY: 0.0, look: 0 },
  { x: 0.0, y: -0.2, s: 0.7, glow: 0.45, camZ: 9.5, camY: 1.5, look: -0.4 },
  { x: 0.0, y: 0.0, s: 0.62, glow: 0.32, camZ: 10.8, camY: 0.0, look: 0 },
  { x: 0.0, y: 0.0, s: 0.75, glow: 0.4, camZ: 10.5, camY: 0.0, look: 0 },
  { x: 0.0, y: 0.0, s: 0.72, glow: 0.4, camZ: 10.0, camY: 0.0, look: 0 },
  { x: 0.6, y: -1.2, s: 0.8, glow: 0.6, camZ: 10.6, camY: 0.6, look: 0 },
];

const PALETTE = {
  gold: "#e9be6c",
  wine: "#c2416a",
  violet: "#8e3aa8",
  jade: "#35d6b0",
  ink: "#0a0710",
};

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

// Ashima / Stefan Gustavson 3D simplex noise (MIT).
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

const PARTICLE_VERTEX = /* glsl */ `
attribute vec3 aF0;
attribute vec3 aF1;
attribute vec3 aF2;
attribute vec3 aF3;
attribute vec3 aF4;
attribute vec3 aF5;
attribute vec4 aRand;
attribute float aSize;

uniform float uTime;
uniform float uProgress;
uniform float uIntro;
uniform float uVelocity;
uniform float uIntensity;
uniform float uSize;
uniform float uScale;
uniform vec3 uMouse;
uniform float uMouseStrength;
uniform mat3 uSpinCore;
uniform mat3 uSpinServices;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform vec3 uColD;

varying vec3 vColor;
varying float vAlpha;

${NOISE}

mat2 rot2(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

vec3 formation(float i){
  if (i < 0.5) return uSpinCore * aF0;
  if (i < 1.5) {
    vec3 p = aF1;
    p.y += sin(p.x * 0.85 + uTime * 0.9) * 0.34 + sin(p.z * 1.65 - uTime * 0.65) * 0.16;
    return p;
  }
  if (i < 2.5) return uSpinServices * aF2;
  if (i < 3.5) { vec3 p = aF3; p.xz = rot2(uTime * 0.28) * p.xz; return p; }
  if (i < 4.5) { vec3 p = aF4; p.xy = rot2(uTime * 0.16) * p.xy; p.yz = rot2(sin(uTime * 0.3) * 0.25) * p.yz; return p; }
  vec3 p = aF5;
  float r = length(p.xz);
  p.xz = rot2(uTime * 0.55 / (0.7 + r)) * p.xz;
  float t = -1.08;
  p.yz = mat2(cos(t), -sin(t), sin(t), cos(t)) * p.yz;
  return p;
}

void main(){
  // --- scroll morph, staggered per particle -----------------------------
  float base = floor(uProgress);
  float f = uProgress - base;
  float lf = clamp((f - aRand.x * 0.42) / 0.58, 0.0, 1.0);
  float e = lf < 0.5 ? 4.0 * lf * lf * lf : 1.0 - pow(-2.0 * lf + 2.0, 3.0) * 0.5;
  vec3 pos = mix(formation(base), formation(min(base + 1.0, ${LAST}.0)), e);
  float flight = sin(e * 3.14159265);

  // --- intro: particles assemble from a wide scatter ---------------------
  vec3 scatter = normalize(aRand.xyz - 0.5 + 1e-4) * (7.0 + aRand.w * 10.0);
  float ip = clamp(uIntro * 1.55 - aRand.w * 0.55, 0.0, 1.0);
  float ie = 1.0 - pow(1.0 - ip, 3.0);
  pos = mix(scatter, pos, ie);
  flight = max(flight, sin(ip * 3.14159265) * 0.8);

  // --- curl-like turbulence: idle breathing, strong mid-flight -----------
  float amp = 0.04 + flight * 0.85 + uVelocity * 0.3;
  vec3 q = pos * 0.42 + vec3(0.0, 0.0, uTime * 0.12);
  pos += vec3(snoise(q), snoise(q + vec3(19.1, 7.3, 3.1)), snoise(q + vec3(3.7, 11.9, 29.3))) * amp;

  // --- pointer repulsion in world space ----------------------------------
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vec2 dm = world.xy - uMouse.xy;
  float md = length(dm);
  float push = smoothstep(1.9, 0.0, md) * uMouseStrength;
  world.xy += (dm / (md + 1e-4)) * push * 0.85;
  world.z += push * 0.5;

  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uSize * uScale / -mv.z * (1.0 + flight * 0.5 + push * 1.4);

  // --- colour: gold → wine → violet, rare jade sparks --------------------
  float t = aRand.y;
  vec3 col = t < 0.5 ? mix(uColA, uColB, t * 2.0) : mix(uColB, uColC, t * 2.0 - 1.0);
  col = mix(col, uColD, step(0.968, aRand.z));
  col *= 1.0 + flight * 0.7 + push * 1.6;
  vColor = col;
  vAlpha = uIntensity * smoothstep(24.0, 5.0, -mv.z) * (0.3 + 0.5 * aRand.w);
}
`;

const PARTICLE_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(1.0 - d * 2.0, 1.7) * vAlpha;
  gl_FragColor = vec4(vColor, a);
  #include <colorspace_fragment>
}
`;

const STAR_VERTEX = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uScale;
varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0);
  gl_PointSize = (0.7 + aSeed * 1.4) * uScale * 0.06 / -mv.z;
  vA = tw * (0.25 + aSeed * 0.5);
}
`;

const STAR_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(uColor, (1.0 - d * 2.0) * vA * uOpacity);
  #include <colorspace_fragment>
}
`;

const LINE_VERTEX = /* glsl */ `
attribute float aT;
varying float vT;
void main(){
  vT = aT;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LINE_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vT;
void main(){
  float a = smoothstep(0.0, 0.18, vT) * smoothstep(1.0, 0.82, vT);
  gl_FragColor = vec4(uColor, a * uOpacity);
  #include <colorspace_fragment>
}
`;

const PULSE_VERTEX = /* glsl */ `
attribute vec3 aStart;
attribute vec3 aEnd;
attribute vec2 aTiming;
uniform float uTime;
uniform float uScale;
varying float vA;
void main(){
  float t = fract(uTime * aTiming.x + aTiming.y);
  vec3 p = mix(aStart, aEnd, t);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = 0.1 * uScale / -mv.z;
  vA = sin(t * 3.14159265);
}
`;

const PULSE_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(1.0 - d * 2.0, 2.2) * vA * uOpacity;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}
`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

function shotAt(shots: Shot[], p: number): Shot {
  const i = Math.min(Math.floor(p), shots.length - 1);
  const j = Math.min(i + 1, shots.length - 1);
  const f = p - i;
  const t = f * f * (3 - 2 * f);
  const a = shots[i], b = shots[j];
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    s: lerp(a.s, b.s, t),
    glow: lerp(a.glow, b.glow, t),
    camZ: lerp(a.camZ, b.camZ, t),
    camY: lerp(a.camY, b.camY, t),
    look: lerp(a.look, b.look, t),
  };
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,226,170,0.9)");
  grd.addColorStop(0.25, "rgba(233,190,108,0.35)");
  grd.addColorStop(0.6, "rgba(194,65,106,0.12)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function labelTexture(text: string, font: string) {
  const scale = 2;
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const size = 22 * scale;
  g.font = `500 ${size}px ${font}`;
  const w = Math.ceil(g.measureText(text).width) + 58 * scale;
  const h = 46 * scale;
  c.width = w;
  c.height = h;
  g.font = `500 ${size}px ${font}`;
  const r = h / 2;
  g.beginPath();
  g.moveTo(r, 1);
  g.arcTo(w - 1, 1, w - 1, h - 1, r - 1);
  g.arcTo(w - 1, h - 1, 1, h - 1, r - 1);
  g.arcTo(1, h - 1, 1, 1, r - 1);
  g.arcTo(1, 1, w - 1, 1, r - 1);
  g.closePath();
  g.fillStyle = "rgba(19,12,24,0.78)";
  g.fill();
  g.lineWidth = 2 * scale;
  g.strokeStyle = "rgba(233,190,108,0.42)";
  g.stroke();
  g.fillStyle = PALETTE.jade;
  g.beginPath();
  g.arc(22 * scale, h / 2, 5 * scale, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f5efe6";
  g.textBaseline = "middle";
  g.fillText(text, 36 * scale, h / 2 + scale);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return { tex, aspect: w / h };
}

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2"));
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

export function createScene(canvas: HTMLCanvasElement, options: SceneOptions) {
  if (!webglAvailable()) throw new Error("WebGL2 unavailable");

  const { mode, reducedMotion } = options;
  const story = mode === "story";
  const params = new URLSearchParams(window.location.search);
  const forcedFx = params.get("fx"); // "high" | "low" — debugging aid

  const cores = navigator.hardwareConcurrency || 4;
  // Phones and portrait tablets get the compact, centred framing.
  const narrow = () => window.innerWidth < 768 || window.innerWidth / window.innerHeight < 0.85;
  const lowPower = forcedFx === "low" || (forcedFx !== "high" && (cores <= 4 || narrow()));

  const COUNT = lowPower ? 11000 : 24000;
  let dprCap = lowPower ? 1.5 : 2;
  let bloomOn = forcedFx !== "low" && !narrow();

  /* --- renderer -------------------------------------------------- */
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(new Color(PALETTE.ink), 1);
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  // Clear via scene.background, not only setClearColor: RenderPass clears
  // with a value cached for the screen (sRGB), which OutputPass would then
  // convert a second time and lift the background to grey.
  scene.background = new Color(PALETTE.ink);
  const camera = new PerspectiveCamera(45, 1, 0.1, 120);
  camera.position.set(0, 0, 10);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.75, 0.32, 0.28);
  composer.addPass(bloom);
  // Levels: pull the black point down so wide bloom mips don't lift the
  // obsidian background into grey once converted to sRGB.
  composer.addPass(
    new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uBlack: { value: 0.003 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform sampler2D tDiffuse; uniform float uBlack; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = max(c.rgb - uBlack, 0.0) / (1.0 - uBlack); gl_FragColor = c; }",
    })
  );
  composer.addPass(new OutputPass());

  /* --- particle field -------------------------------------------- */
  const rng = mulberry32(20261118);
  const geometry = new BufferGeometry();
  const forms = FORMATIONS.map(() => new Float32Array(COUNT * 3));
  const rand = new Float32Array(COUNT * 4);
  const sizes = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    for (let k = 0; k < FORMATIONS.length; k++) {
      const p = FORMATIONS[k](rng);
      forms[k].set(p, i * 3);
    }
    rand[i * 4] = rng();
    rand[i * 4 + 1] = rng();
    rand[i * 4 + 2] = rng();
    rand[i * 4 + 3] = rng();
    sizes[i] = 0.55 + Math.pow(rng(), 3.2) * 2.1;
  }
  // `position` is required by three for bounding/draw count; F0 serves.
  geometry.setAttribute("position", new BufferAttribute(forms[0], 3));
  forms.forEach((arr, k) => geometry.setAttribute(`aF${k}`, new BufferAttribute(arr, 3)));
  geometry.setAttribute("aRand", new BufferAttribute(rand, 4));
  geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));

  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: story ? 0 : LAST },
    uIntro: { value: reducedMotion || !story ? 1 : 0 },
    uVelocity: { value: 0 },
    uIntensity: { value: 1 },
    uSize: { value: 0.032 },
    uScale: { value: 800 },
    uMouse: { value: new Vector3(99, 99, 0) },
    uMouseStrength: { value: 0 },
    uSpinCore: { value: new Matrix3() },
    uSpinServices: { value: new Matrix3() },
    uColA: { value: new Color(PALETTE.gold) },
    uColB: { value: new Color(PALETTE.wine) },
    uColC: { value: new Color(PALETTE.violet) },
    uColD: { value: new Color(PALETTE.jade) },
  };

  const particleMaterial = new ShaderMaterial({
    vertexShader: PARTICLE_VERTEX,
    fragmentShader: PARTICLE_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const particles = new Points(geometry, particleMaterial);
  particles.frustumCulled = false;

  const group = new Group();
  group.add(particles);
  scene.add(group);

  /* --- glow sprite (core / galaxy nucleus) ------------------------ */
  const glowTex = glowTexture();
  const glow = new Sprite(
    new SpriteMaterial({ map: glowTex, blending: AdditiveBlending, depthWrite: false, transparent: true })
  );
  glow.scale.setScalar(6);
  group.add(glow);

  /* --- star field -------------------------------------------------- */
  const STARS = lowPower ? 900 : 1800;
  const starPos = new Float32Array(STARS * 3);
  const starSeed = new Float32Array(STARS);
  for (let i = 0; i < STARS; i++) {
    const u = rng() * 2 - 1, th = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const r = 22 + rng() * 30;
    starPos.set([s * Math.cos(th) * r, u * r, s * Math.sin(th) * r - 8], i * 3);
    starSeed[i] = rng();
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute("position", new BufferAttribute(starPos, 3));
  starGeo.setAttribute("aSeed", new BufferAttribute(starSeed, 1));
  const starMat = new ShaderMaterial({
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    uniforms: {
      uTime: uniforms.uTime,
      uScale: uniforms.uScale,
      uColor: { value: new Color("#f5efe6") },
      uOpacity: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const stars = new Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  /* --- service mesh overlay (hero) -------------------------------- */
  const mesh = new Group();
  const meshOpacity = { value: 0 };
  const disposables: { dispose: () => void }[] = [];

  const nodes: V3[] = MESH_NODES.map((n) => n.p);
  {
    // Edges: node ↔ node, plus a spoke from each node into the globe.
    const segs: number[] = [];
    const ts: number[] = [];
    const pushSeg = (a: V3, b: V3) => {
      segs.push(...a, ...b);
      ts.push(0, 1);
    };
    MESH_EDGES.forEach(([a, b]) => pushSeg(nodes[a], nodes[b]));
    nodes.forEach((n) => {
      const l = Math.hypot(...n);
      pushSeg(n, [(n[0] / l) * 2.05, (n[1] / l) * 2.05, (n[2] / l) * 2.05]);
    });
    const lineGeo = new BufferGeometry();
    lineGeo.setAttribute("position", new BufferAttribute(new Float32Array(segs), 3));
    lineGeo.setAttribute("aT", new BufferAttribute(new Float32Array(ts), 1));
    const lineMat = new ShaderMaterial({
      vertexShader: LINE_VERTEX,
      fragmentShader: LINE_FRAGMENT,
      uniforms: { uColor: { value: new Color(PALETTE.gold) }, uOpacity: meshOpacity },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    mesh.add(new LineSegments(lineGeo, lineMat));
    disposables.push(lineGeo, lineMat);

    // Request pulses travelling along the edges.
    const pairs: [V3, V3][] = MESH_EDGES.map(([a, b]) => [nodes[a], nodes[b]]);
    const PER = 3;
    const starts = new Float32Array(pairs.length * PER * 3);
    const ends = new Float32Array(pairs.length * PER * 3);
    const timing = new Float32Array(pairs.length * PER * 2);
    pairs.forEach(([a, b], e) => {
      for (let k = 0; k < PER; k++) {
        const i = e * PER + k;
        const flip = k % 2 === 1;
        starts.set(flip ? b : a, i * 3);
        ends.set(flip ? a : b, i * 3);
        timing.set([0.18 + rng() * 0.3, rng()], i * 2);
      }
    });
    const pulseGeo = new BufferGeometry();
    pulseGeo.setAttribute("position", new BufferAttribute(starts.slice(), 3));
    pulseGeo.setAttribute("aStart", new BufferAttribute(starts, 3));
    pulseGeo.setAttribute("aEnd", new BufferAttribute(ends, 3));
    pulseGeo.setAttribute("aTiming", new BufferAttribute(timing, 2));
    const pulseMat = new ShaderMaterial({
      vertexShader: PULSE_VERTEX,
      fragmentShader: PULSE_FRAGMENT,
      uniforms: {
        uTime: uniforms.uTime,
        uScale: uniforms.uScale,
        uColor: { value: new Color(PALETTE.jade) },
        uOpacity: meshOpacity,
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const pulses = new Points(pulseGeo, pulseMat);
    pulses.frustumCulled = false;
    mesh.add(pulses);
    disposables.push(pulseGeo, pulseMat);
  }

  // Labels are drawn once the page fonts are ready.
  const labels: Sprite[] = [];
  const addLabels = () => {
    const family =
      getComputedStyle(document.documentElement).getPropertyValue("--font-jetbrains").trim() ||
      "ui-monospace, monospace";
    MESH_NODES.forEach((n) => {
      const { tex, aspect } = labelTexture(n.name, family);
      const mat = new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
      const s = new Sprite(mat);
      const h = 0.3;
      s.scale.set(h * aspect, h, 1);
      s.position.set(n.p[0], n.p[1] + 0.32, n.p[2]);
      labels.push(s);
      mesh.add(s);
      disposables.push(tex, mat);
    });
  };
  if (story) {
    group.add(mesh);
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!disposed) addLabels();
    });
  }

  /* --- layout, scroll and pointer --------------------------------- */
  let width = 1, height = 1;
  let compact = narrow();
  let anchorTops: number[] = [];

  const measureAnchors = () => {
    anchorTops = ANCHORS.map((id) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + window.scrollY : NaN;
    });
  };

  const targetProgress = () => {
    if (!story) return LAST;
    const tops = anchorTops;
    if (!tops.length || tops.some(Number.isNaN)) return 0;
    const line = window.scrollY + window.innerHeight * 0.55;
    for (let i = 0; i < tops.length - 1; i++) {
      if (line < tops[i + 1]) {
        const span = tops[i + 1] - tops[i];
        const local = (line - tops[i]) / Math.max(span, 1);
        return i + smooth(0.55, 1.0, local);
      }
    }
    return LAST;
  };

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    compact = narrow();
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(Math.min(dpr, 1.5));
    composer.setSize(width, height);
    bloom.resolution.set(width / 2, height / 2);
    camera.aspect = width / height;
    // Keep the scene framed on portrait screens by widening the FOV.
    camera.fov = camera.aspect < 1 ? 58 : 45;
    camera.updateProjectionMatrix();
    const fovRad = (camera.fov * Math.PI) / 180;
    uniforms.uScale.value = (height * dpr) / (2 * Math.tan(fovRad / 2));
    measureAnchors();
    if (reducedMotion) requestRender();
  };

  const pointer = new Vector2(0, 0);
  const pointerSmooth = new Vector2(0, 0);
  let lastPointerMove = -10;
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    pointer.set((e.clientX / width) * 2 - 1, -(e.clientY / height) * 2 + 1);
    lastPointerMove = clock;
  };

  let lastScrollY = window.scrollY;
  const onScroll = () => {
    if (reducedMotion) requestRender();
  };

  const ro = new ResizeObserver(() => measureAnchors());
  ro.observe(document.body);

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });

  /* --- frame loop -------------------------------------------------- */
  const raycaster = new Raycaster();
  const zPlane = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();
  const spin = new Matrix3();

  let raf = 0;
  let disposed = false;
  let running = false;
  let clock = 0;
  let last = performance.now();
  let progress = targetProgress();
  let velocity = 0;
  let introStart = -1;

  // Adaptive quality: sample frame times once the intro settles.
  let sampleFrames = 0;
  let sampleTime = 0;
  let qualityStep = forcedFx ? 2 : 0;

  const degrade = () => {
    qualityStep++;
    if (qualityStep === 1) {
      bloomOn = false;
      dprCap = 1;
      resize();
    } else {
      geometry.setDrawRange(0, Math.floor(COUNT * 0.55));
    }
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    if (!reducedMotion) clock += dt;

    // Intro assembly
    if (story && !reducedMotion) {
      if (introStart < 0) introStart = clock;
      uniforms.uIntro.value = clamp01((clock - introStart) / 2.6);
    }

    // Scroll
    const target = targetProgress();
    progress = reducedMotion ? target : damp(progress, target, 3.2, dt);
    const dy = Math.abs(window.scrollY - lastScrollY);
    lastScrollY = window.scrollY;
    velocity = damp(velocity, clamp01(dy / (height * 0.04)), 4, dt);

    uniforms.uTime.value = clock;
    uniforms.uProgress.value = progress;
    uniforms.uVelocity.value = reducedMotion ? 0 : velocity;

    // Shot: placement, brightness and camera for the current progress
    const shot = shotAt(compact ? SHOTS_COMPACT : SHOTS_WIDE, story ? progress : LAST);
    const ambientDim = story ? 1 : 0.55;
    uniforms.uIntensity.value = shot.glow * ambientDim * (bloomOn ? 1 : 1.45);
    group.position.set(shot.x, shot.y, 0);
    group.scale.setScalar(shot.s);

    // Pointer: smoothed parallax and repulsion target
    pointerSmooth.lerp(pointer, 1 - Math.exp(-3 * dt));
    const active = !reducedMotion && clock - lastPointerMove < 2.5 ? 1 : 0;
    uniforms.uMouseStrength.value = damp(uniforms.uMouseStrength.value, active, 3, dt);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(zPlane, hit)) uniforms.uMouse.value.lerp(hit, 1 - Math.exp(-8 * dt));

    group.rotation.y = Math.sin(clock * 0.1) * 0.32 + pointerSmooth.x * 0.28;
    group.rotation.x = -pointerSmooth.y * 0.14;

    camera.position.x = pointerSmooth.x * 0.45;
    camera.position.y = shot.camY + pointerSmooth.y * 0.3;
    camera.position.z = shot.camZ;
    camera.lookAt(0, shot.look, 0);

    // Per-formation spins as uniform matrices (cheaper than per-vertex trig)
    const a = clock * 0.14;
    spin.set(Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a));
    uniforms.uSpinCore.value.copy(spin);
    const b = clock * 0.09;
    spin.set(Math.cos(b), 0, Math.sin(b), 0, 1, 0, -Math.sin(b), 0, Math.cos(b));
    uniforms.uSpinServices.value.copy(spin);

    // Overlay and glow
    const intro = uniforms.uIntro.value;
    const heroWeight = 1 - smooth(0.04, 0.5, progress);
    meshOpacity.value = story ? heroWeight * smooth(0.55, 1, intro) * (compact ? 0.3 : 0.55) : 0;
    labels.forEach((l) => {
      l.material.opacity = compact ? 0 : meshOpacity.value * 1.6;
    });
    const galaxyWeight = smooth(LAST - 0.6, LAST, story ? progress : LAST);
    (glow.material as SpriteMaterial).opacity =
      Math.max(heroWeight * smooth(0.3, 1, intro) * 0.22, galaxyWeight * 0.28) * ambientDim;
    stars.rotation.y = clock * 0.006;
    stars.position.y = -window.scrollY * 0.0009;

    if (bloomOn) composer.render(dt);
    else renderer.render(scene, camera);

    // Quality sampling after the intro
    if (!reducedMotion && qualityStep < 2 && clock > 3.2) {
      sampleFrames++;
      sampleTime += dt;
      if (sampleFrames >= 90) {
        const slow = sampleTime / sampleFrames > 1 / 40;
        sampleFrames = 0;
        sampleTime = 0;
        if (slow) degrade();
        else qualityStep = 2; // fast enough: stop sampling
      }
    }

    if (running && !reducedMotion) raf = requestAnimationFrame(frame);
  };

  let pendingRender = false;
  function requestRender() {
    if (pendingRender || disposed) return;
    pendingRender = true;
    requestAnimationFrame((t) => {
      pendingRender = false;
      frame(t);
    });
  }

  const start = () => {
    if (running || disposed) return;
    running = true;
    last = performance.now();
    if (reducedMotion) requestRender();
    else raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const onVisibility = () => (document.hidden ? stop() : !covered && start());
  document.addEventListener("visibilitychange", onVisibility);
  // Overlays that cover the whole screen (the assistant sheet on phones)
  // pause rendering to save battery: dispatch "scene:pause" with true/false.
  let covered = false;
  const onPause = (e: Event) => {
    covered = !!(e as CustomEvent<boolean>).detail;
    if (covered) stop();
    else if (!document.hidden) start();
  };
  window.addEventListener("scene:pause", onPause);

  resize();
  start();

  return () => {
    disposed = true;
    stop();
    ro.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scene:pause", onPause);
    geometry.dispose();
    particleMaterial.dispose();
    starGeo.dispose();
    starMat.dispose();
    glowTex.dispose();
    (glow.material as SpriteMaterial).dispose();
    disposables.forEach((d) => d.dispose());
    composer.dispose();
    renderer.dispose();
  };
}
