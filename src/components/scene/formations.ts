/**
 * Particle formations, one per page section. Each generator returns a single
 * point; sub-shapes are picked at random per particle (never by index range)
 * so any prefix of the buffer is a uniform sample. That lets the engine drop
 * particles on slow GPUs with `setDrawRange` without leaving holes.
 *
 *   0  core     — wireframe globe, dense nucleus and three orbital rings (hero)
 *   1  stream   — rows of records rolling as a wave (about)
 *   2  services — a cluster of containers wired together (work)
 *   3  helix    — a double helix for the career timeline (experience)
 *   4  knot     — a (2,3) torus knot: one connected stack (skills)
 *   5  galaxy   — a three-arm spiral, everything converging (contact)
 */

export type V3 = [number, number, number];
type Rng = () => number;
type Gen = (r: Rng) => V3;

const TAU = Math.PI * 2;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gauss = (r: Rng) => (r() + r() + r() + r() - 2) * 0.85;

const rotX = ([x, y, z]: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [x, y * c - z * s, y * s + z * c];
};
const rotY = ([x, y, z]: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [x * c + z * s, y, -x * s + z * c];
};
const rotZ = ([x, y, z]: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [x * c - y * s, x * s + y * c, z];
};

function onSphere(r: Rng, radius: number): V3 {
  const u = r() * 2 - 1;
  const th = r() * TAU;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(th) * radius, u * radius, s * Math.sin(th) * radius];
}

/* -------------------------------------------------------------- 0 core */

const RINGS: { R: number; tilt: [number, number] }[] = [
  { R: 2.75, tilt: [1.18, 0.32] },
  { R: 3.25, tilt: [-0.92, 0.88] },
  { R: 3.85, tilt: [0.22, -1.22] },
];

const core: Gen = (r) => {
  const k = r();
  const R = 2.0;

  if (k < 0.2) {
    // Latitude lines
    const i = Math.floor(r() * 9);
    const lat = (i / 8 - 0.5) * Math.PI * 0.82;
    const lon = r() * TAU;
    return [Math.cos(lat) * Math.cos(lon) * R, Math.sin(lat) * R, Math.cos(lat) * Math.sin(lon) * R];
  }
  if (k < 0.36) {
    // Longitude lines
    const lon = (Math.floor(r() * 14) / 14) * TAU;
    const lat = (r() - 0.5) * Math.PI;
    return [Math.cos(lat) * Math.cos(lon) * R, Math.sin(lat) * R, Math.cos(lat) * Math.sin(lon) * R];
  }
  if (k < 0.56) {
    // Dust on the shell
    return onSphere(r, R + gauss(r) * 0.06);
  }
  if (k < 0.63) {
    // Nucleus, dense toward the centre
    return onSphere(r, 0.15 + Math.pow(r(), 1.6) * 0.85);
  }
  // Orbital rings
  const ring = RINGS[Math.floor(r() * RINGS.length)];
  const a = r() * TAU;
  let p: V3 = [
    Math.cos(a) * ring.R + gauss(r) * 0.035,
    gauss(r) * 0.025,
    Math.sin(a) * ring.R + gauss(r) * 0.035,
  ];
  p = rotX(p, ring.tilt[0]);
  return rotZ(p, ring.tilt[1]);
};

/* ------------------------------------------------------------ 1 stream */

const stream: Gen = (r) => {
  const rows = 34;
  const row = Math.floor(r() * rows);
  const z = (row / (rows - 1) - 0.5) * 6.4;
  const x = (r() - 0.5) * 12;
  return [x, -0.6 + gauss(r) * 0.02, z];
};

/* ---------------------------------------------------------- 2 services */

const CUBES: { c: V3; s: number; rx: number; ry: number }[] = [
  { c: [0, 0, 0], s: 1.2, rx: 0.5, ry: 0.6 },
  { c: [-2.2, 1.0, -0.4], s: 0.82, rx: 0.2, ry: 0.9 },
  { c: [2.1, 1.05, 0.3], s: 0.88, rx: 0.7, ry: 0.2 },
  { c: [-1.9, -1.25, 0.5], s: 0.78, rx: 0.4, ry: 0.3 },
  { c: [2.0, -1.15, -0.5], s: 0.92, rx: 0.1, ry: 0.7 },
  { c: [0.15, 2.25, -0.8], s: 0.66, rx: 0.9, ry: 0.4 },
  { c: [0.1, -2.3, 0.4], s: 0.72, rx: 0.3, ry: 1.1 },
  { c: [-3.6, -0.1, -1.0], s: 0.56, rx: 0.6, ry: 0.5 },
  { c: [3.6, 0.0, -1.0], s: 0.6, rx: 0.2, ry: 0.8 },
];
const LINKS: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 7], [2, 8], [1, 5], [4, 6], [3, 7], [2, 4],
];

const services: Gen = (r) => {
  if (r() < 0.12) {
    // Calls between services
    const [a, b] = LINKS[Math.floor(r() * LINKS.length)];
    const t = r();
    const A = CUBES[a].c, B = CUBES[b].c;
    return [
      A[0] + (B[0] - A[0]) * t + gauss(r) * 0.012,
      A[1] + (B[1] - A[1]) * t + gauss(r) * 0.012,
      A[2] + (B[2] - A[2]) * t + gauss(r) * 0.012,
    ];
  }
  const cube = CUBES[Math.floor(r() * CUBES.length)];
  const h = cube.s / 2;
  let p: V3;
  if (r() < 0.74) {
    // Edges read as crisp container outlines
    const e = Math.floor(r() * 12);
    const t = (r() * 2 - 1) * h;
    const axis = Math.floor(e / 4);
    const s1 = e & 1 ? h : -h;
    const s2 = e & 2 ? h : -h;
    p = axis === 0 ? [t, s1, s2] : axis === 1 ? [s1, t, s2] : [s1, s2, t];
  } else {
    const face = Math.floor(r() * 6);
    const a = (r() * 2 - 1) * h, b = (r() * 2 - 1) * h;
    const sg = face % 2 ? h : -h;
    const ax = Math.floor(face / 2);
    p = ax === 0 ? [sg, a, b] : ax === 1 ? [a, sg, b] : [a, b, sg];
  }
  p = rotY(rotX(p, cube.rx), cube.ry);
  return [p[0] + cube.c[0], p[1] + cube.c[1], p[2] + cube.c[2]];
};

/* -------------------------------------------------------------- 3 helix */

const helix: Gen = (r) => {
  const H = 7.6, R = 1.35, turns = 3.1;
  const t = r();
  const k = r();
  if (k < 0.78) {
    const y = (t - 0.5) * H;
    const a = t * turns * TAU + (k < 0.39 ? 0 : Math.PI);
    return [Math.cos(a) * R + gauss(r) * 0.03, y + gauss(r) * 0.03, Math.sin(a) * R + gauss(r) * 0.03];
  }
  // Rungs
  const steps = 28;
  const st = Math.floor(t * steps) / (steps - 1);
  const y = (st - 0.5) * H;
  const a = st * turns * TAU;
  const u = r() * 2 - 1;
  return [Math.cos(a) * R * u, y, Math.sin(a) * R * u];
};

/* --------------------------------------------------------------- 4 knot */

function knotCurve(t: number): V3 {
  const p = 2, q = 3, R = 1.6, rr = 0.62;
  const rad = R + rr * Math.cos(q * t);
  return [rad * Math.cos(p * t), rad * Math.sin(p * t), rr * Math.sin(q * t)];
}

const knot: Gen = (r) => {
  const t = r() * TAU;
  const c = knotCurve(t);
  const n = knotCurve(t + 0.002);
  let T: V3 = [n[0] - c[0], n[1] - c[1], n[2] - c[2]];
  const tl = Math.hypot(...T);
  T = [T[0] / tl, T[1] / tl, T[2] / tl];
  // B = T × c, N = B × T
  let B: V3 = [T[1] * c[2] - T[2] * c[1], T[2] * c[0] - T[0] * c[2], T[0] * c[1] - T[1] * c[0]];
  const bl = Math.hypot(...B) || 1;
  B = [B[0] / bl, B[1] / bl, B[2] / bl];
  const N: V3 = [B[1] * T[2] - B[2] * T[1], B[2] * T[0] - B[0] * T[2], B[0] * T[1] - B[1] * T[0]];
  const phi = r() * TAU;
  const tube = 0.24 + gauss(r) * 0.025;
  const cp = Math.cos(phi) * tube, sp = Math.sin(phi) * tube;
  return [c[0] + N[0] * cp + B[0] * sp, c[1] + N[1] * cp + B[1] * sp, c[2] + N[2] * cp + B[2] * sp];
};

/* ------------------------------------------------------------- 5 galaxy */

/** Stored flat in XZ; the shader spins it differentially, then tilts it. */
const galaxy: Gen = (r) => {
  if (r() < 0.16) {
    const p = onSphere(r, Math.pow(r(), 1.6) * 0.75);
    return [p[0], p[1] * 0.55, p[2]];
  }
  const arms = 3;
  const arm = Math.floor(r() * arms);
  const d = Math.pow(r(), 1.35) * 4.6 + 0.35;
  const angle = (arm / arms) * TAU + d * 0.92;
  const spread = 0.22 + d * 0.075;
  return [
    Math.cos(angle) * d + gauss(r) * spread,
    gauss(r) * 0.09 * (1.4 - d / 5),
    Math.sin(angle) * d + gauss(r) * spread,
  ];
};

export const FORMATIONS: Gen[] = [core, stream, services, helix, knot, galaxy];

/* --------------------------------------------- hero service-mesh overlay */

export const MESH_NODES: { name: string; p: V3 }[] = [
  { name: "api-gateway", p: [-3.0, 0.9, 0.9] },
  { name: "auth", p: [-1.7, 2.65, 0.3] },
  { name: "orders", p: [0.7, 3.0, -0.4] },
  { name: "payments", p: [2.75, 1.55, 0.9] },
  { name: "webhooks", p: [3.25, -0.45, 0.3] },
  { name: "kafka", p: [2.05, -2.45, 0.7] },
  { name: "postgres", p: [-0.35, -3.1, 0.5] },
  { name: "ai-agent", p: [-2.55, -1.95, -0.2] },
];

export const MESH_EDGES: [number, number][] = [
  [0, 1], [0, 2], [2, 3], [3, 4], [3, 5], [2, 5], [5, 6], [0, 7], [7, 6], [1, 2], [4, 5],
];
