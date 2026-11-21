// Mouthguard mesh, ported 1:1 from the original three.js build (function "Bd"), engine-agnostic.
// The guard is a sweep: an arch curve (top view) with a cross-section profile whose height varies
// along the arch. Output is plain arrays that Babylon.js (or anything else) can consume.
import earcut from "earcut";

const ARCH = [
  [-2.45, -3.05], [-2.55, -1.85], [-2.4, -0.55], [-1.85, 0.75], [-0.95, 1.5], [0, 1.72],
  [0.95, 1.5], [1.85, 0.75], [2.4, -0.55], [2.55, -1.85], [2.45, -3.05],
];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Centripetal Catmull-Rom (same maths as THREE.CatmullRomCurve3) ---------- */
function cubic(x0, x1, x2, x3, dt0, dt1, dt2) {
  let t1 = (x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1;
  let t2 = (x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2;
  t1 *= dt1;
  t2 *= dt1;
  const c0 = x1, c1 = t1, c2 = -3 * x1 + 3 * x2 - 2 * t1 - t2, c3 = 2 * x1 - 2 * x2 + t1 + t2;
  return (t) => c0 + c1 * t + c2 * t * t + c3 * t * t * t;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function curvePoint(pts, t) {
  const l = pts.length;
  const p = (l - 1) * t;
  let i = Math.floor(p);
  let w = p - i;
  if (w === 0 && i === l - 1) {
    i = l - 2;
    w = 1;
  }
  const p0 = i > 0 ? pts[i - 1] : add(sub(pts[0], pts[1]), pts[0]);
  const p1 = pts[i], p2 = pts[i + 1];
  const p3 = i + 2 < l ? pts[i + 2] : add(sub(pts[l - 1], pts[l - 2]), pts[l - 1]);
  let dt0 = dist2(p0, p1) ** 0.25, dt1 = dist2(p1, p2) ** 0.25, dt2 = dist2(p2, p3) ** 0.25;
  if (dt1 < 1e-4) dt1 = 1;
  if (dt0 < 1e-4) dt0 = dt1;
  if (dt2 < 1e-4) dt2 = dt1;
  return [0, 1, 2].map((k) => cubic(p0[k], p1[k], p2[k], p3[k], dt0, dt1, dt2)(w));
}

function spacedPoints(pts, divisions, arcDiv = 200) {
  const lengths = [0];
  let prev = curvePoint(pts, 0), sum = 0;
  for (let p = 1; p <= arcDiv; p++) {
    const cur = curvePoint(pts, p / arcDiv);
    sum += Math.sqrt(dist2(cur, prev));
    lengths.push(sum);
    prev = cur;
  }
  const uToT = (u) => {
    const il = lengths.length, target = u * lengths[il - 1];
    let low = 0, high = il - 1, i = 0;
    while (low <= high) {
      i = Math.floor(low + (high - low) / 2);
      const c = lengths[i] - target;
      if (c < 0) low = i + 1;
      else if (c > 0) high = i - 1;
      else {
        high = i;
        break;
      }
    }
    i = high;
    if (lengths[i] === target) return i / (il - 1);
    const before = lengths[i], after = lengths[i + 1];
    return (i + (target - before) / (after - before)) / (il - 1);
  };
  const out = [];
  for (let d = 0; d <= divisions; d++) out.push(curvePoint(pts, uToT(d / divisions)));
  return out;
}

/* ---------- Cross-section profile (original "qx") ---------- */
function profile(w, t, H, L) {
  const s = w + t, r = -t, a = t / 2, P = [], K = 10;
  for (let d = 0; d < K; d++) {
    const u = lerp(r + 0.12, H - a, d / (K - 1));
    P.push([s + 0.05 * Math.sin((Math.PI * d) / (K - 1)), u]);
  }
  const c = w + a;
  for (const d of [0.25, 0.5, 0.75]) P.push([c + a * Math.cos(Math.PI * d), H - a + a * Math.sin(Math.PI * d)]);
  P.push([w, H - a], [w, 0.18], [w - 0.06, 0.04], [0, 0], [-w + 0.06, 0.04], [-w, 0.18], [-w, L - a]);
  const h = -w - a;
  for (const d of [0.25, 0.5, 0.75]) P.push([h + a * Math.cos(Math.PI * d), L - a + a * Math.sin(Math.PI * d)]);
  P.push([-w - t, L - a], [-w - t, r + 0.12], [-w - t + 0.07, r + 0.02], [0, r], [s - 0.07, r + 0.02]);
  return { P, K };
}

function vertexNormals(pos, idx) {
  const n = new Float32Array(pos.length);
  for (let f = 0; f < idx.length; f += 3) {
    const a = idx[f] * 3, b = idx[f + 1] * 3, c = idx[f + 2] * 3;
    const cb = [pos[c] - pos[b], pos[c + 1] - pos[b + 1], pos[c + 2] - pos[b + 2]];
    const ab = [pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]];
    const x = cb[1] * ab[2] - cb[2] * ab[1], y = cb[2] * ab[0] - cb[0] * ab[2], z = cb[0] * ab[1] - cb[1] * ab[0];
    for (const v of [a, b, c]) {
      n[v] += x;
      n[v + 1] += y;
      n[v + 2] += z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
  return n;
}

/**
 * Builds the guard for a model's shape parameters.
 * Returns the base mesh, a thin outer "decal" shell for the printed artwork, and helpers that map
 * the guard surface to the 2D artwork canvas (used by lib/paint.js).
 */
export function buildGuard(m) {
  const N = 260;
  const pts = spacedPoints(ARCH.map(([x, z]) => [x, 0, z]), N - 1);
  const tangents = [], sides = [];
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)];
    let t = sub(b, a);
    const tl = Math.hypot(...t);
    t = t.map((v) => v / tl);
    tangents.push(t);
    // t x up(0,1,0) = (-tz, 0, tx)
    let s = [-t[2], 0, t[0]];
    const sl = Math.hypot(...s);
    sides.push(s.map((v) => v / sl));
  }
  const at = (i, off) => [pts[i][0] + sides[i][0] * off, pts[i][1] + sides[i][1] * off, pts[i][2] + sides[i][2] * off];

  const cum = [0];
  const outer = (i) => at(i, m.wf + m.t);
  for (let i = 1; i < N; i++) cum.push(cum[i - 1] + Math.sqrt(dist2(outer(i), outer(i - 1))));
  const arcLen = cum[N - 1];
  const U = cum.map((v) => v / arcLen);
  const Hof = (u) => {
    const B = Math.abs(2 * u - 1);
    let h = lerp(m.Hf, m.Hb, smooth(0.28, 1, B));
    h -= m.notch * Math.exp(-((u - 0.5) ** 2) / (2 * 0.011 ** 2));
    h += 0.035 * Math.abs(Math.sin(B * Math.PI * 9));
    return h;
  };
  const Hs = U.map(Hof);
  const bottom = -m.t;
  const Hmax = Math.max(...Hs) + 0.02;
  const yToV = (y) => (y - bottom) / (Hmax - bottom);
  const profs = U.map((u, i) => profile(lerp(m.wf, m.wb, smooth(0.3, 1, Math.abs(2 * u - 1))), m.t, Hs[i], m.L));
  const M = profs[0].P.length, K = profs[0].K;

  const pos = [], uv = [], dpos = [], duv = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const [o, y] = profs[i].P[j];
      const p = at(i, o);
      pos.push(p[0], y, p[2]);
      uv.push(U[i], yToV(y));
      if (j < K) {
        const q = at(i, o + 0.007);
        dpos.push(q[0], y, q[2]);
        duv.push(U[i], yToV(y));
      }
    }
  }
  const idx = [], didx = [];
  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < M; j++) {
      const j2 = (j + 1) % M;
      const a = i * M + j, b = (i + 1) * M + j, c = i * M + j2, d = (i + 1) * M + j2;
      idx.push(a, b, c, b, d, c);
    }
    for (let j = 0; j < K - 1; j++) {
      const a = i * K + j, b = (i + 1) * K + j, c = i * K + j + 1, d = (i + 1) * K + j + 1;
      didx.push(a, b, c, b, d, c);
    }
  }
  // End caps
  for (const [i, first] of [[0, true], [N - 1, false]]) {
    const P = profs[i].P.slice();
    const flat = [];
    for (const [x, y] of P) flat.push(x, y);
    const tri = earcut(flat);
    const base = pos.length / 3;
    for (const [o, y] of P) {
      const p = at(i, o);
      pos.push(p[0], y, p[2]);
      uv.push(U[i], yToV(y));
    }
    for (let k = 0; k < tri.length; k += 3) {
      if (first) idx.push(base + tri[k], base + tri[k + 2], base + tri[k + 1]);
      else idx.push(base + tri[k], base + tri[k + 1], base + tri[k + 2]);
    }
  }

  const nearest = (x, dir) => {
    let best = 0, bd = 1e9;
    for (let i = 0; i < N; i++) {
      if ((dir < 0 && U[i] > 0.5) || (dir > 0 && U[i] < 0.5) || pts[i][2] < -0.6) continue;
      const d = Math.abs(pts[i][0] - x);
      if (d < bd) {
        bd = d;
        best = U[i];
      }
    }
    return best;
  };

  return {
    base: { positions: new Float32Array(pos), uvs: new Float32Array(uv), indices: new Uint32Array(idx), normals: vertexNormals(pos, idx) },
    decal: { positions: new Float32Array(dpos), uvs: new Float32Array(duv), indices: new Uint32Array(didx), normals: vertexNormals(dpos, didx) },
    arcLen,
    Hmax,
    b: bottom,
    H: Hof,
    yToV,
    landmarks: { frontL: nearest(-1.55, -1), frontR: nearest(1.55, 1), sideL: nearest(-2.38, -1), sideR: nearest(2.38, 1) },
  };
}
