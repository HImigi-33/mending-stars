// 美术基础：布料/木头贴图、卡通材质、会合并网格的 Kit、短绒毛。
import * as THREE from './vendor/three.js';
import { LITE, LINK, liteToon, litePlush, litePack, kitId } from './lite.js';

// ---------- 随机 ----------
export function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- 贴图：先算高度场，再导出 颜色 / 法线 / 粗糙度 ----------
const canvas = (n, f, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; f(c.getContext('2d', { willReadFrequently: true }), n, m); return c; };
const wrapTex = (t, srgb) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const texOf = (c, srgb = true) => wrapTex(new THREE.CanvasTexture(c), srgb);
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, fr = v => v - Math.floor(v);
const LAT = (() => { const r = rng(99), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
/** 可无缝平铺的噪声：u,v∈[0,1]，fx,fy 为整数频率 */
function noise(u, v, fx, fy = fx, seed = 0) { const x = u * fx, y = v * fy, xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), w = (n, m) => ((n % m) + m) % m, x0 = w(xi, fx), x1 = w(xi + 1, fx), y0 = w(yi, fy) * 251 + seed * 7919, y1 = w(yi + 1, fy) * 251 + seed * 7919; const A = LAT[(x0 + y0) & 65535], B = LAT[(x1 + y0) & 65535], C = LAT[(x0 + y1) & 65535], D = LAT[(x1 + y1) & 65535]; return A + (B - A) * p + (C - A) * q + (A - B - C + D) * p * q; }
const fbm = (u, v, f, o = 4, s = 0, fy = f) => { let r = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { r += noise(u, v, f << i, fy << i, s + i) * a; t += a; a *= 0.5; } return r / t; };
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
/** px(u,v,o)：写 o.h 高度(米级比例) o.r/g/b 颜色 o.q 粗糙度 */
function bake(n, strength, px) {
  const N0 = n; if (LITE) { n >>= 1; strength /= 2; } // 手机上烘一半边长：快四倍，也只占四分之一显存
  const H = new Float32Array(n * n), C = new Uint8ClampedArray(n * n * 4), N = new Uint8Array(n * n * 4), o = { h: 0, r: 255, g: 255, b: 255, q: 0.85, x: 0, y: 0 };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; o.r = o.g = o.b = 255; o.q = 0.85; o.h = 0; o.x = x * N0 / n; o.y = y * N0 / n; px(x / n, y / n, o); H[i] = o.h; C[i * 4] = o.r; C[i * 4 + 1] = o.g; C[i * 4 + 2] = o.b; C[i * 4 + 3] = 255; N[i * 4 + 3] = sat(o.q) * 255; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * strength, dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * strength, l = 1 / Math.sqrt(dx * dx + dy * dy + 1); N[i * 4] = (-dx * l * 0.5 + 0.5) * 255; N[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; N[i * 4 + 2] = (l * 0.5 + 0.5) * 255; }
  if (LITE) { const T = (d, s) => wrapTex(new THREE.DataTexture(new Uint8Array(d.buffer), n, n), s); let a, b; return Object.defineProperty({ get map() { return a ??= T(C, true); }, get normalMap() { return b ??= T(N); } }, 'raw', { value: { n, C, N } }); }
  const nr = new Uint8Array(N), rg = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { rg[i * 4 + 1] = N[i * 4 + 3]; rg[i * 4 + 3] = 255; nr[i * 4 + 3] = 255; }
  const T = (d, s) => { const t = new THREE.DataTexture(d, n, n); return wrapTex(t, s); }; return { map: T(new Uint8Array(C.buffer), true), normalMap: T(nr), roughnessMap: T(rg) };
}
let FIB; function fibre(u, v, k = 1) { // 羊毛毡纤维（画出来的卷曲短线）
  FIB ??= (() => { const n = 512, c = canvas(n, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); const r = rng(5); g.lineCap = 'round'; for (let i = 0; i < 9000; i++) { const x = r() * n, y = r() * n, a = r() * 6.28, l = 8 + r() * 26, b = a + (r() - 0.5) * 2.4, s = 60 + r() * 195 | 0; g.strokeStyle = `rgba(${s},${s},${s},.5)`; g.lineWidth = 0.7 + r() * 1.1; for (const ox of [0, x > n - 40 ? -n : x < 40 ? n : 0]) for (const oy of [0, y > n - 40 ? -n : y < 40 ? n : 0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(b) * l, y + oy + Math.sin(b) * l); g.stroke(); } } }); return c.getContext('2d').getImageData(0, 0, n, n).data; })();
  const x = (fr(u * k) * 512) | 0, y = (fr(v * k) * 512) | 0; return FIB[(y * 512 + x) * 4] / 255;
}
/** 平纹织布：返回高度 0..1 */
function weave(u, v, f) { const x = u * f, y = v * f, over = (Math.floor(x) + Math.floor(y)) & 1, a = fr(x), b = fr(y); const wx = Math.sin(a * Math.PI), wy = Math.sin(b * Math.PI); return over ? wx * (0.55 + 0.45 * wy) : wy * (0.55 + 0.45 * wx) * 0.86; }
const G = (o, k) => { o.r *= k; o.g *= k; o.b *= k; };
const cloth = (n, f, print) => bake(n, 5, (u, v, o) => { const z = fbm(u, v, 4, 5, 3); o.h = z * 0.62; o.q = 0.96; const j = 0.006; print?.(u + (noise(u, v, 64, 64, 11) - 0.5) * j, v + (noise(u, v, 64, 64, 12) - 0.5) * j, o); G(o, 0.93 + (z - 0.5) * 0.1); });
const TEX = {}; const def = (name, size, make, props = {}) => { TEX[name] = { size, make, props }; };
def('felt', 1.6, () => bake(512, 5, (u, v, o) => { const f = fibre(u, v), z = fbm(u, v, 6, 4, 1); o.h = f * 0.16 + z * 0.42; o.q = 1; G(o, 0.86 + f * 0.14 + (z - 0.5) * 0.12); }), { fuzz: 0.7, det: 'felt', spec: 0.1 });
def('plain', 1.2, () => bake(256, 3, (u, v, o) => { const z = fbm(u, v, 8, 4, 2); o.h = z * 0.35; o.q = 0.62 + z * 0.2; G(o, 0.92 + z * 0.1); }), { fuzz: 0.15, spec: 0.5 });
def('button', 1.5, () => bake(512, 2, (u, v, o) => { const z = fbm(u, v, 3, 5, 4), s = Math.sin((u * 3 + z * 3.2) * 6.283) * 0.5 + 0.5; o.h = fbm(u, v, 40, 2, 5) * 0.12; o.q = 0.34 + fbm(u, v, 12, 3, 6) * 0.22; G(o, 0.74 + s * 0.26); }), { fuzz: 0.1, env: 0.8, spec: 0.9 });
def('knit', 1.1, () => bake(512, 9, (u, v, o) => { const cx = u * 8, cy = v * 10, a = fr(cx) - 0.5, s = a < 0 ? -1 : 1, y = fr(cy + Math.abs(a) * 1.5), d = Math.abs(Math.abs(a) - 0.25) / 0.25, body = Math.sqrt(sat(1 - d * d)), t = Math.sin((y * 3 + a * s * 6) * 6.283) * 0.5 + 0.5; const e = Math.sin(y * Math.PI); o.h = body * (0.6 + e * 0.5) + t * 0.09 + fibre(u, v, 2) * 0.1; o.q = 0.95; G(o, 0.42 + body * 0.46 + e * 0.12 + t * 0.06); }), { fuzz: 1 });
def('dots', 1.8, () => cloth(512, 72, (u, v, o) => { const y = v * 8, x = u * 8 + (Math.floor(y) & 1) * 0.5, d = Math.hypot(fr(x) - 0.5, fr(y) - 0.5), k = ss(0.2, 0.165, d); o.r = 212 + 43 * k; o.g = 206 + 48 * k; o.b = 208 + 36 * k; }), { det: 'weave', spec: 0.1, fuzz: 0.5 });
def('stripe', 1.8, () => cloth(512, 72, (u, v, o) => { const s = fr(u * 7); if (s < 0.42) G(o, 0.8); else if (s > 0.68 && s < 0.74) { o.r = 246; o.g = 236; o.b = 214; } }), { fuzz: 0.45, det: 'weave', spec: 0.1 });
def('plaid', 1.8, () => cloth(512, 72, (u, v, o) => { const a = fr(u * 4), b = fr(v * 4); G(o, (a < 0.4 ? 0.8 : 1) * (b < 0.4 ? 0.8 : 1)); if ((a > 0.66 && a < 0.7) || (b > 0.66 && b < 0.7)) { o.r = 246; o.g = 236; o.b = 214; } }), { fuzz: 0.45, det: 'weave', spec: 0.1 });
def('burlap', 1.4, () => bake(512, 8, (u, v, o) => { const w = weave(u + (noise(u, v, 8) - 0.5) * 0.02, v + (noise(u, v, 8, 8, 4) - 0.5) * 0.02, 34), z = fbm(u, v, 5, 4, 8); o.h = w * 0.6 + z * 0.3; o.q = 0.98; G(o, 0.45 + w * 0.42 + z * 0.16); }), { fuzz: 0.6 });
const woodPx = (planks) => (u, v, o) => { let pl = 0, gap = 1; if (planks) { const x = u * planks; pl = Math.floor(x); const a = fr(x); gap = ss(0, 0.035, a) * ss(0, 0.035, 1 - a); } const off = LAT[pl * 31 + 7], vv = fr(v + off), wob = fbm(u, vv, 3, 3, pl + 2, 1), ring = fr((u * (planks || 1) * 2.2 + wob * 3.4 + off * 5)), g = Math.pow(Math.abs(ring - 0.5) * 2, 1.6), fine = noise(u, vv, 160, 6, 9), pore = ss(0.7, 0.95, noise(u, vv, 210, 9, 12)), scr = ss(0.8, 0.98, noise(u, vv, 5, 90, 22)) * 0.2; o.h = gap * 1.1 + g * 0.1 + fine * 0.12 - pore * 0.16 + fbm(u, v, 8, 3, 5) * 0.22; o.q = 0.52 + g * 0.16 + fine * 0.12 + pore * 0.1; const k = (0.68 + g * 0.17 + fine * 0.12 - pore * 0.13 + scr * 0.4) * (0.42 + gap * 0.58) * (0.9 + off * 0.2); o.r = 255 * Math.min(1, k * 1.05); o.g = 247 * k; o.b = 232 * k * 0.96; };
def('wood', 2.2, () => bake(512, 6, woodPx(0)), { fuzz: 0.12, spec: 0.55 }); def('plank', 4, () => bake(1024, 7, woodPx(5)), { fuzz: 0.12, spec: 0.4 });
def('bark', 1.4, () => bake(512, 12, (u, v, o) => { const r = Math.abs(fbm(u, v, 7, 4, 3, 2) - 0.5) * 2, c = ss(0.02, 0.28, r); o.h = c * 0.9 + fbm(u, v, 24, 3, 6) * 0.35; o.q = 0.95; G(o, 0.36 + c * 0.5 + fbm(u, v, 24, 2, 6) * 0.2); }), { fuzz: 0.25 });
def('card', 2, () => bake(512, 5, (u, v, o) => { const s = Math.sin(v * 44 * 6.283) * 0.5 + 0.5, z = fbm(u, v, 10, 4, 6); o.h = s * 0.3 + z * 0.3; o.q = 0.95; G(o, 0.78 + s * 0.1 + z * 0.14); }), { fuzz: 0.2 });
def('paper', 0.9, () => bake(256, 5, (u, v, o) => { const s = noise(0.5, v, 1, 90, 3); o.h = s * 0.8; o.q = 0.95; o.b = 236; G(o, 0.66 + s * 0.34); }), {});
def('leather', 1.5, () => bake(512, 6, (u, v, o) => { const a = noise(u, v, 48, 48, 2), b = noise(u, v, 70, 70, 7), c = Math.abs(a - b), z = fbm(u, v, 4, 4, 9); o.h = ss(0, 0.3, c) * 0.4 + z * 0.4; o.q = 0.46 + z * 0.22; G(o, 0.68 + ss(0, 0.3, c) * 0.16 + z * 0.24); }), { fuzz: 0.25 });
def('thread', 1, () => bake(512, 11, (u, v, o) => { const y = v * 14, a = fr(y), b = Math.sin(a * Math.PI), t = Math.sin((u * 26 + a * 1.6) * 6.283) * 0.5 + 0.5; o.h = Math.sqrt(b) * 0.95 + t * 0.13 * b + fibre(u, v, 2) * 0.1; o.q = 0.74; G(o, 0.32 + Math.sqrt(b) * 0.56 + t * 0.12); }), { fuzz: 0.8 });
def('ruler', 4, () => { const c = canvas(1024, (g, n) => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.fillStyle = 'rgba(50,28,30,.85)'; for (let i = 0; i < 40; i++) { const l = i % 10 === 0 ? 0.3 : i % 5 === 0 ? 0.22 : 0.13; g.fillRect(0, i * n / 40, n * l * 0.5, 4); g.fillRect(n - n * l * 0.32, i * n / 40, n * l * 0.32, 3); } g.font = '700 74px Georgia'; for (let i = 0; i < 4; i++) g.fillText(String(i + 1), n * 0.17, i * n / 4 + 60); }), d = c.getContext('2d').getImageData(0, 0, 1024, 1024).data, W = woodPx(0); return bake(1024, 5, (u, v, o) => { W(u, v, o); const k = d[(o.y * 1024 + o.x) * 4] / 255; G(o, 0.16 + k * 0.84); }); }, {});
def('metal', 1.6, () => bake(512, 3, (u, v, o) => { const s = noise(u, v, 4, 220, 3) * 0.5 + noise(u, v, 3, 90, 8) * 0.5, z = fbm(u, v, 6, 5, 4), sc = ss(0.9, 1, noise(u, v, 200, 3, 15)); o.h = s * 0.1 - sc * 0.2 + z * 0.15; o.q = 0.2 + z * 0.4 + s * 0.08; G(o, 0.8 + z * 0.28 - ss(0.55, 0.8, z) * 0.22); }), { metal: 0.92, env: 1.35 });
def('moss', 3.2, () => bake(1024, 7, (u, v, o) => { const f = fibre(u, v, 3), a = fbm(u, v, 12, 4, 1), z = fbm(u, v, 3, 4, 5); o.h = a * 1.1 + f * 0.35; o.q = 0.98; const k = 0.3 + a * 0.5 + f * 0.28; o.r = 255 * k * (0.86 + z * 0.4); o.g = 255 * k * (0.96 + z * 0.12); o.b = 255 * k * (0.98 - z * 0.3); }), { fuzz: 0.7 });
def('soil', 2.4, () => bake(512, 11, (u, v, o) => { const a = fbm(u, v, 8, 5, 2), r = ss(0.56, 0.66, noise(u, v, 11, 11, 6)); o.h = a * 1 + r * 0.7; o.q = 0.97; G(o, 0.34 + a * 0.6 + r * 0.16); }), { fuzz: 0.2 });
def('cotton', 6, () => bake(512, 5, (u, v, o) => { const a = fbm(u, v, 5, 5, 2), f = fibre(u, v, 2); o.h = a * 1.4 + f * 0.25; o.q = 1; G(o, 0.8 + a * 0.2 + f * 0.04); }), { fuzz: 1.3 });
def('shingle', 3, () => bake(512, 9, (u, v, o) => { const y = v * 5, r = Math.floor(y), b = fr(y), x = u * 6 + (r & 1) * 0.5, c = Math.floor(x), a = fr(x), id = LAT[(((c % 6) + 6) % 6) * 17 + r * 5], e = ss(0, 0.05, a) * ss(0, 0.05, 1 - a), round = Math.hypot((a - 0.5) * 1.7, Math.max(0, b - 0.55) * 1.6) < 0.86 ? 1 : 0.25; o.h = (1 - b * 0.4 + 0) * e * round + fibre(u, v, 2) * 0.12; o.q = 0.85; G(o, (0.5 + e * 0.3 * round) * (0.86 + id * 0.36) + fibre(u, v, 2) * 0.1); }), { fuzz: 0.5 });

const QUILTS = {
  meadow: ['#7f9a56', '#a9a860', '#5f8a68', '#d8b45c', '#6f9a80', '#c2b478', '#c47a5c', '#4f8078'],
  earth: ['#b8694a', '#d3994e', '#8f4a48', '#dcc08a', '#7d4456', '#c48a54', '#6f8a6a', '#cfae86', '#54707c'],
  toy: ['#8f2f42', '#b98134', '#1f6266', '#54356a', '#b0532f', '#2c4c7c', '#a88f46', '#6f2a4a'],
  dream: ['#e6a5b6', '#edc296', '#a5b2dc', '#b99ed6', '#ead4a8', '#92c4cc', '#de9296', '#c4b2e2'],
};
for (const [k, cols] of Object.entries(QUILTS)) def('quilt_' + k, 8, () => {
  const rgb = cols.map(hex), m = 5, r = rng(k.length * 7 + 1), P = Array.from({ length: m * m }, (_, i) => ({ c: rgb[(i * 3 + ((i / m) | 0) * 5 + ((r() * 3) | 0)) % rgb.length], p: (r() * 7) | 0, d: rgb[(r() * rgb.length) | 0], s: r() }));
  return bake(1024, 9, (u, v, o) => {
    const x = u * m, y = v * m, t = P[Math.floor(y) * m + Math.floor(x)], a = fr(x), b = fr(y), e = Math.min(a, 1 - a, b, 1 - b), w = weave(u, v, 200), z = fbm(u, v, 5, 4, 3), wr = noise(u, v, 60, 60, 4); let c = t.c, k = 1;
    if (t.p === 0) { const q = Math.hypot(fr(a * 5 + (Math.floor(b * 5) & 1) * 0.5) - 0.5, fr(b * 5) - 0.5); if (q < 0.2) k = 1.5; } else if (t.p === 1) k = fr(a * 7) < 0.3 ? 1.32 : 1; else if (t.p === 2) k = (fr(a * 4) < 0.4 ? 0.8 : 1) * (fr(b * 4) < 0.4 ? 0.8 : 1) * 1.12; else if (t.p === 3) { const q = Math.atan2(fr(a * 3) - 0.5, fr(b * 3) - 0.5), l = Math.hypot(fr(a * 3) - 0.5, fr(b * 3) - 0.5); if (l < 0.22 + 0.13 * Math.cos(q * 5)) k = l < 0.08 ? 0.7 : 1.42; } else if (t.p === 4) k = fr((a + b) * 5) < 0.24 ? 0.74 : 1.04;
    const st = Math.abs(e - 0.04) < 0.0062 && fr((Math.abs(a - 0.5) > Math.abs(b - 0.5) ? b : a) * 19) < 0.62; const seam = ss(0, 0.028, e), puff = Math.pow(Math.sin(a * Math.PI) * Math.sin(b * Math.PI), 0.42);
    o.h = puff * 4.2 + seam * 0.5 + w * 0.12 + z * 0.65 + (wr - 0.5) * 0.5 * (1 - ss(0.05, 0.3, e)) + (st ? 0.35 : 0); o.q = 0.93; k *= (0.72 + w * 0.2 + z * 0.22) * (0.38 + seam * 0.62) * (0.72 + puff * 0.34); if (st) { o.r = 240; o.g = 228; o.b = 204; } else { o.r = Math.min(255, c[0] * k * 1.12); o.g = Math.min(255, c[1] * k * 1.12); o.b = Math.min(255, c[2] * k * 1.12); }
  });
}, { fuzz: 0.45, det: 'weave', spec: 0.1 });
// 织纹 / 毡毛细节：离近了才看得见，远了自然融掉
const DET = { weave: () => bake(256, 3.2, (u, v, o) => { const w = weave(u, v, 16); o.h = w + noise(u, v, 60, 60, 2) * 0.35; G(o, 0.2 + w * 0.62 + noise(u, v, 90, 90, 4) * 0.18); }), felt: () => bake(512, 2.6, (u, v, o) => { const f = fibre(u, v), g = fibre(v + 0.37, u + 0.11); o.h = f * 0.6 + g * 0.4; G(o, 0.2 + (f * 0.6 + g * 0.4) * 0.7); }) }, dets = {};
function detTex(k) { return dets[k] ??= (() => { const t = DET[k](), a = t.normalMap.image.data, c = t.map.image.data; for (let i = 0; i < a.length; i += 4) a[i + 2] = c[i]; t.normalMap.needsUpdate = true; t.map.dispose(); t.roughnessMap.dispose(); return t.normalMap; })(); }
/** 布料：去掉边缘那层塑料反光，叠上细织纹 */
export function fabric(det, scale = 6, spec = 0.1) { const f = s => { if (det) { s.uniforms.tDet = { value: detTex(det) }; s.fragmentShader = 'uniform sampler2D tDet;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec3 dt=texture2D(tDet,vMapUv*${scale.toFixed(3)}).xyz; diffuseColor.rgb*=.76+.4*dt.z;`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+(tbn[0]*(dt.x-.5)+tbn[1]*(dt.y-.5))*1.5);'); } s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n material.specularColor*=${spec.toFixed(2)}; material.specularF90=${spec.toFixed(2)}; material.specularColorBlended=material.specularColor;`); }; f.key = 'fab' + det + scale.toFixed(2) + spec; return f; }

// ---------- 材质 ----------
export const RIM = { value: new THREE.Color('#fff2d8') }, TIME = { value: 0 }, BEAR = { value: new THREE.Vector3(0, -99, 0) }, WIND = { value: 1 };
const NOISE = 'float hs3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);} float ns3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs3(i),hs3(i+vec3(1,0,0)),f.x),mix(hs3(i+vec3(0,1,0)),hs3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs3(i+vec3(0,0,1)),hs3(i+vec3(1,0,1)),f.x),mix(hs3(i+vec3(0,1,1)),hs3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
/** 给所有材质加：大尺度色差（避免塑料感）+ 边缘绒毛受光 */
export function rimPatch(m, amount = 0.5, extra) {
  m.onBeforeCompile = s => {
    s.uniforms.uRim = RIM; s.uniforms.uTime = TIME; s.uniforms.uBear3 = BEAR; s.uniforms.uWind = WIND;
    s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vQ=q.xyz; }`);
    s.fragmentShader = 'uniform vec3 uRim; varying vec3 vQ;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float a=ns3(vQ*.33), b=ns3(vQ*1.7+9.); diffuseColor.rgb*=.9+.16*a+.05*b; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,1.,.93),a*.6); }`)
      .replace('#include <opaque_fragment>', `{ float f=1.-saturate(dot(normalize(vViewPosition),normal)); outgoingLight+=uRim*diffuseColor.rgb*pow(f,2.6)*${amount.toFixed(2)}*(.35+.65*saturate(normal.y*.5+.6)); }
      #include <opaque_fragment>`);
    extra?.(s);
  };
  m.customProgramCacheKey = () => 'pbr' + amount + (extra ? extra.key : ''); return m;
}
export const toon = (o = {}, rim = 0.5, extra = (LITE || o.metalness > 0.3 ? null : fabric(null, 1, 0.35))) => LITE ? liteToon(o, rim, extra) : rimPatch(new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, ...o }), rim, extra);

Object.assign(LINK, { RIM, TIME, BEAR, WIND });
const mats = {}, texs = {}; export const tex = name => texs[name] ??= TEX[name].make();
export function mat(name) {
  if (mats[name]) return mats[name];
  let m;
  if (name === 'glow') m = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.9, 1.9) });
  else if (name === 'lum') { const f = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.85;\n#include <opaque_fragment>'); }; f.key = 'lum'; m = toon({ ...tex('felt'), vertexColors: true, roughness: 1 }, 0.8, f); }
  else if (name.startsWith('ch:')) {
    const t = texOf(canvas(256, (g, n) => { g.clearRect(0, 0, n, n); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${name.length > 4 ? 120 : 184}px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif`; g.fillText(name.slice(3), n / 2, n / 2 + 10); }));
    m = toon({ map: t, transparent: true, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, roughness: 0.6 });
  } else { const d = TEX[name] || TEX.felt, t = tex(TEX[name] ? name : 'felt'), p = d.props; m = toon({ ...t, vertexColors: true, roughness: 1, metalness: p.metal || 0, envMapIntensity: p.env || 1 }, p.fuzz ?? 0.4, p.metal ? null : fabric(p.det, (d.size || 1) / (p.det === 'felt' ? 0.5 : 0.2), p.spec ?? 0.15)); if (name === 'leaf') m.side = THREE.DoubleSide; }
  return mats[name] = m;
}

/** 手机上每种布料的编号和手感：边缘绒毛、高光、金属、自发光（2 表示完全自己发光） */
function clothId(name) { const k = name === 'glow' || name === 'lum' || !TEX[name] ? 'felt' : name, p = TEX[k].props, sp = p.spec ?? 0; return kitId(name, k, () => tex(k), name === 'glow' ? [0, 0, 0, 2] : name === 'lum' ? [0.8, 0, 0, 0.85] : [p.fuzz ?? 0.4, p.metal ? 1 : sp > 0.6 ? sp : 0, p.metal || 0, 0]); }

// ---------- 网格工具 ----------
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(), hues = {};
export function M(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); }
function boxUV(g, size) { // 按法线方向投影，贴图密度在任何尺寸下都一致
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); let u, v;
    if (ny >= nx && ny >= nz) { u = p.getX(i); v = p.getZ(i); } else if (nx >= nz) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / size; uv[i * 2 + 1] = v / size;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
export class Kit {
  constructor() { this.b = new Map(); this.base = null; }
  add(geo, mt, color, m4, o = {}) {
    if (LITE && !o.pre) return this.quick(geo, mt, color, m4, o); const g = geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (o.pre) g.applyMatrix4(o.pre);
    if (!o.uv) boxUV(g, (TEX[mt]?.size || 3) * (o.size || 1));
    if (o.off) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) + o.off, u.getY(i) + o.off * 1.7); }
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const n = g.attributes.position.count, col = new Float32Array(n * 3); _c.set(color);
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yr = Math.max(0.001, g.boundingBox.max.y - y0), ao = o.ao || 0;
    for (let i = 0; i < n; i++) { const k = 1 - ao * (1 - (g.attributes.position.getY(i) - y0) / yr); col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * Math.min(1, k * 1.06); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (m4) g.applyMatrix4(m4); if (this.base) g.applyMatrix4(this.base);
    if (!this.b.has(mt)) this.b.set(mt, []); this.b.get(mt).push(g); return this;
  }
  /** 和 add 一样的结果，但只走一遍顶点、不来回复制。手机上进关要快不少 */
  quick(geo, mt, color, m4, o) {
    const P = geo.attributes.position.array, N = geo.attributes.normal.array, n = P.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = o.uv ? geo.attributes.uv.array.slice() : new Float32Array(n * 2), k = 1 / ((TEX[mt]?.size || 3) * (o.size || 1)), off = o.off || 0, ao = o.ao || 0;
    if (!geo.boundingBox) geo.computeBoundingBox(); if (!geo.boundingSphere) geo.computeBoundingSphere(); const y0 = geo.boundingBox.min.y, yr = Math.max(0.001, geo.boundingBox.max.y - y0), W = this.base ? (m4 ? _m.multiplyMatrices(this.base, m4) : _m.copy(this.base)) : m4 ? _m.copy(m4) : _m.identity(), e = W.elements, q = _n.getNormalMatrix(W).elements; if (typeof color === 'string') _c.copy(hues[color] ??= new THREE.Color(color)); else _c.set(color); const { r, g, b } = _c;
    for (let i = 0, a = 0, t = 0; i < n; i++, a += 3, t += 2) {
      const x = P[a], y = P[a + 1], z = P[a + 2], u = N[a], v = N[a + 1], w = N[a + 2], h = 1 - ao * (1 - (y - y0) / yr); pos[a] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const X = q[0] * u + q[3] * v + q[6] * w, Y = q[1] * u + q[4] * v + q[7] * w, Z = q[2] * u + q[5] * v + q[8] * w, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); nor[a] = X * l; nor[a + 1] = Y * l; nor[a + 2] = Z * l; col[a] = r * h; col[a + 1] = g * h; col[a + 2] = b * Math.min(1, h * 1.06);
      if (!o.uv) { const A = Math.abs(u), B = Math.abs(v), C = Math.abs(w), up = B >= A && B >= C, side = !up && A >= C; uv[t] = (side ? z : x) * k + off; uv[t + 1] = (up ? z : y) * k + off * 1.7; } else if (off) { uv[t] += off; uv[t + 1] += off * 1.7; }
    }
    const G = new THREE.BufferGeometry(); for (const [name, d, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) G.setAttribute(name, new THREE.BufferAttribute(d, size)); G.setIndex(geo.index ? geo.index : [...Array(n).keys()]); G.userData.fine = geo.boundingSphere.radius * W.getMaxScaleOnAxis() < 0.3; if (!this.b.has(mt)) this.b.set(mt, []); this.b.get(mt).push(G); return this;
  }
  build(shadow = true) {
    const G = new THREE.Group(); if (LITE) { const all = []; for (const [k, list] of this.b) if (!k.startsWith('ch:')) { const id = clothId(k); for (const g of list) all.push([id, g]); this.b.delete(k); } if (all.length) litePack(G, all, shadow); all.forEach(q => q[1].dispose()); }
    for (const [k, list] of this.b) { const g = THREE.mergeGeometries(list); const m = new THREE.Mesh(g, mat(k)); m.castShadow = shadow && k !== 'glow' && !k.startsWith('ch:'); m.receiveShadow = k !== 'glow'; G.add(m); list.forEach(q => q.dispose()); }
    this.b.clear(); return G;
  }
}

/** 手机上圆的东西少分几段 */
export const few = (n, min = 5) => LITE ? Math.min(n, Math.max(min, Math.round(n * 0.55))) : n;
// 常用几何体（复用）
const cache = {}; const once = (k, f) => cache[k] ??= f();
export const geo = {
  sphere: (d = 2) => once('sp' + d, () => LITE ? new THREE.SphereGeometry(1, d < 1 ? 6 : 2 + 6 * d, d < 1 ? 4 : 2 + 4 * d) : new THREE.SphereGeometry(1, 12 * d, 8 * d)),
  cyl: (n = 24) => once('cy' + n, () => new THREE.CylinderGeometry(1, 1, 1, few(n))),
  cone: (n = 16) => once('co' + n, () => new THREE.ConeGeometry(1, 1, few(n), LITE ? 1 : 3)),
  box: () => once('bx', () => new THREE.BoxGeometry(1, 1, 1)),
  stitch: () => once('st', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.115, -0.03, 0], [-0.075, 0.008, 0], [0, 0.02, 0], [0.075, 0.008, 0], [0.115, -0.03, 0]].map(p => new THREE.Vector3(...p))), LITE ? 3 : 6, 0.021, LITE ? 3 : 6)),
  plane: () => once('pl', () => new THREE.PlaneGeometry(1, 1)),
  rbox: (w, h, d, r = 0.2, s = 3) => new THREE.RoundedBoxGeometry(w, h, d, LITE ? 1 : s, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)),
  torus: (R, r, a = 28, b = 8) => once(`to${R}|${r}|${a}`, () => new THREE.TorusGeometry(R, r, few(b, 4), few(a, 10))),
};
export function rrect(hx, hz, r, step = 0.55) { // 圆角矩形轮廓，等距取点：[x,z,nx,nz]
  r = Math.min(r, hx, hz); const pts = [], corner = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]];
  const seg = (ax, az, bx, bz, nx, nz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / step)); for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n, nx, nz]); };
  for (const [sx, sz, q] of corner) {
    const cx = sx * (hx - r), cz = sz * (hz - r), n = Math.max(3, Math.round(r * 1.57 / step));
    for (let i = 0; i < n; i++) { const a = (q + i / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const a = (q + 1) * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a), nxt = corner[(q + 1) % 4];
    const x0 = cx + nx * r, z0 = cz + nz * r, x1 = nxt[0] * (hx - r) + nx * r, z1 = nxt[1] * (hz - r) + nz * r;
    if (Math.hypot(x1 - x0, z1 - z0) > 0.02) seg(x0, z0, x1, z1, nx, nz);
  }
  return pts;
}
export function loft(pts, prof, cap = true) { // 轮廓沿 y 放样；prof: [内缩距离或缩放, y]
  const N = pts.length, R = prof.length, pos = [], idx = [];
  for (const [k, y, off = 0] of prof) for (const [x, z, nx, nz] of pts) pos.push(x * k + nx * off, y, z * k + nz * off);
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  if (cap) { for (const top of [true, false]) { const o = pos.length / 3, y = prof[top ? 0 : R - 1][1], [k, , off = 0] = prof[top ? 0 : R - 1]; pos.push(0, y, 0); for (const [x, z, nx, nz] of pts) pos.push(x * k + nx * off, y, z * k + nz * off); for (let i = 0; i < N; i++) top ? idx.push(o, o + 1 + (i + 1) % N, o + 1 + i) : idx.push(o, o + 1 + i, o + 1 + (i + 1) % N); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function stitches(kit, pts, y, inset, color = '#fff', len = 1, every = 1) {
  const g = geo.stitch();
  for (let i = 0; i < pts.length; i += every) { const [x, z, nx, nz] = pts[i]; kit.add(g, 'plain', color, M(x - nx * inset, y, z - nz * inset, 0, Math.atan2(nx, nz), 0, len, 0.7, 1)); }
}

// ---------- 短绒毛（多层壳，带顺毛方向和发束） ----------
const furMats = {};
function furMat(color, len, den, N) {
  const key = [color, len, den, N].join(); if (furMats[key]) return furMats[key];
  if (LITE) { const f = s => { // 层数少、每根毛粗一点，算式也短
    s.vertexShader = 'uniform float uTime; varying float vH; varying vec3 vP0;\n' + s.vertexShader.replace('#include <begin_vertex>', `float h=(float(gl_InstanceID)+1.)/${N.toFixed(1)}; vH=h; vP0=position; vec3 nn=normalize(normal),sw=vec3(sin(position.y*9.+position.z*7.),-.85,cos(position.x*8.+position.y*6.))*vec3(.55,1.,.55); sw-=nn*dot(sw,nn); vec3 transformed=position+(nn*h*(1.-.18*h)+sw*h*h*.62)*${len.toFixed(4)};`);
    s.fragmentShader = 'varying float vH; varying vec3 vP0; float fh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n vec3 q=vP0*${den.toFixed(1)},id=floor(q); float rnd=fh(id),top=(.42+.58*rnd)*(.72+.42*vA); if(vH>top||length(fract(q)-.5-(vec3(fh(id+7.),rnd,fh(id+19.))-.5)*.4)>mix(.86,.22,saturate(vH/top))) discard; diffuseColor.rgb*=mix(.4,1.18,pow(vH,.75))*(.84+.3*rnd);`);
  }; f.key = 'fur' + key; return furMats[key] = toon({ color, roughness: 0.9 }, 0.8, f); }
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, envMapIntensity: 0.9 });
  m.onBeforeCompile = s => {
    s.uniforms.uRim = RIM; s.uniforms.uTime = TIME;
    s.vertexShader = 'uniform float uTime; varying float vH; varying vec3 vP0;\n' + s.vertexShader.replace('#include <begin_vertex>', `float h=(float(gl_InstanceID)+1.)/${N.toFixed(1)}; vH=h; vP0=position; vec3 nn=normalize(normal);
      vec3 sw=vec3(sin(position.y*9.+position.z*7.),0.,cos(position.x*8.+position.y*6.))*.55+vec3(0.,-.85,0.); sw-=nn*dot(sw,nn);
      vec3 transformed=position+(nn*h*(1.-.18*h)+sw*h*h*.62+vec3(sin(uTime*2.3+position.y*8.),0.,cos(uTime*1.9+position.x*7.))*h*h*.07)*${len.toFixed(4)};`);
    s.fragmentShader = 'varying float vH; varying vec3 vP0; uniform vec3 uRim;\n' + NOISE + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q=vP0*${den.toFixed(1)}; vec3 id=floor(q); float rnd=hs3(id); vec3 f=fract(q)-.5-(vec3(hs3(id+7.),hs3(id+13.),hs3(id+19.))-.5)*.5; float cl=ns3(vP0*${(den * 0.2).toFixed(1)});
        float top=(.42+.58*rnd)*(.72+.42*cl); float w=mix(.82,.16,saturate(vH/top)); float d=length(f); if(d>w||vH>top) discard;
        float big=ns3(vP0*5.); diffuseColor.rgb*=mix(.4,1.18,pow(vH,.75))*(.84+.3*rnd)*(.86+.26*cl); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.95,.8),big*.7);`)
      .replace('#include <opaque_fragment>', `{ float r=1.-saturate(dot(normalize(vViewPosition),normal)); outgoingLight+=uRim*diffuseColor.rgb*pow(r,2.2)*.95*vH; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fur' + key; return furMats[key] = m;
}
export function furry(g, color, { len = 0.05, den = 46, n = 9, under } = {}) {
  if (LITE) { n = Math.min(n, 5); if (g.type === 'SphereGeometry') { const p = g.parameters; g = new THREE.SphereGeometry(p.radius, few(p.widthSegments), few(p.heightSegments)); } }
  const G = new THREE.Group(), base = new THREE.Mesh(g, toon({ color: under || new THREE.Color(color).multiplyScalar(0.42), roughness: 1 }, 0.1)); base.castShadow = base.receiveShadow = true;
  const f = new THREE.InstancedMesh(g, furMat(color, len, den, n), n); const I = new THREE.Matrix4(); for (let i = 0; i < n; i++) f.setMatrixAt(i, I); f.frustumCulled = false; f.receiveShadow = true; f.userData.solo = true; if (LITE) { f.boundingSphere = new THREE.Sphere().copy((g.computeBoundingSphere(), g.boundingSphere)); f.boundingSphere.radius += len; f.frustumCulled = true; }
  G.add(base, f); return G;
}

/** 脚下的落点影：中间实、边缘软 */
export function dropTex() { return once('droptex', () => texOf(canvas(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.5, 'rgba(255,255,255,.8)'); q.addColorStop(0.78, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }))); }
export function glowTex() { return once('glowtex', () => texOf(canvas(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); }))); }
/** 四芒星光 */
export function glintTex() { return once('glint', () => texOf(canvas(256, (g, n) => { const d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = Math.abs(x - n / 2) / (n / 2), b = Math.abs(y - n / 2) / (n / 2), r = Math.hypot(a, b), f = Math.max(0, 1 - r), v = Math.min(1, (0.0035 / (a * b * 1.6 + 0.0028)) * f * f * 0.75 + Math.exp(-r * r * 90) + Math.exp(-r * r * 12) * 0.16 * f), i = (y * n + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = v * 255; } g.putImageData(d, 0, 0); }))); }
export function halo(color, size, op = 0.8) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op * 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.material.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n { float o=length(modelMatrix[0].xyz)*.42; vec4 e=projectionMatrix*vec4(mvPosition.xyz*(1.-min(.8,o/max(.1,-mvPosition.z))),1.); gl_Position.z=e.z/e.w*gl_Position.w; }'); }; s.material.customProgramCacheKey = () => 'softhalo'; s.scale.setScalar(size); return s; }
export function starGeo(R = 1, r = 0.55, depth = 0.3, puff = 0.14) { return once(`star${R}${r}${depth}`, () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: puff, bevelThickness: puff, bevelSegments: LITE ? 1 : 4 }); g.center(); return g; }); }

// ---------- 天空 ----------
export function makeSky() {
  const u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0.3, 0.5, -0.8).normalize() }, sunCol: { value: new THREE.Color('#fff') }, stars: { value: 0 }, uTime: TIME, moon: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.9999; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,low,sun,sunCol; uniform float stars,uTime,moon;
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+1.,vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);} float fb(vec2 p){float r=0.,a=.5;for(int i=0;i<${LITE ? 3 : 5};i++){r+=vn(p)*a;p=p*2.03+7.1;a*=.5;}return r;}
      float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      void main(){ vec3 n=normalize(d); float y=n.y;
        vec3 c=mix(low,mid,smoothstep(-.06,.22,y)); c=mix(c,top,smoothstep(.15,.75,y));
        float a=dot(n,sun); float disc=smoothstep(.9925,.9935,a);
        if(moon>.5){ vec3 off=normalize(sun+vec3(.075,.05,0.)); disc*=1.-smoothstep(.9925,.9935,dot(n,off))*.86; }
        { vec2 q=n.xz/(max(y,0.)+.22)*1.5+uTime*.006; float k=fb(q), k2=fb(q+sun.xz*.22); float m=smoothstep(.48,.8,k)*smoothstep(.0,.2,y)*(1.-stars*.55); vec3 lit=mix(mix(low,mid,.35)*.92, vec3(1.)*mix(sunCol,vec3(1.),.4)*1.12, smoothstep(-.12,.2,k-k2)+.25); c=mix(c,lit,m*.72); }
        c+=sunCol*(pow(max(a,0.),7.)*.2+pow(max(a,0.),40.)*.4+pow(max(a,0.),260.)*.7); c=mix(c,sunCol*(moon>.5?1.5:5.),disc);
        if(stars>.01){ vec3 q=n*46.; vec3 id=floor(q); float r=h(id); vec3 f=fract(q)-.5; vec3 o=(vec3(h(id+3.),h(id+5.),h(id+9.))-.5)*.5; f-=o;
          float tw=.6+.4*sin(uTime*1.7+r*60.); float s=smoothstep(.16*r,.0,length(f))*step(.8,r); float cr=max(smoothstep(.02,.0,abs(f.x))*smoothstep(.28,.0,abs(f.y)),smoothstep(.02,.0,abs(f.y))*smoothstep(.28,.0,abs(f.x)))*step(.95,r);
          c+=vec3(1.,.95,.8)*(s+cr)*tw*stars*smoothstep(-.05,.25,y); }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const k = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); k.frustumCulled = false; k.renderOrder = -10; k.u = u; return k;
}

// ---------- 玩偶短绒：贴身、细密，只有轮廓上能看出一点毛边 ----------
/** mark: { glsl: 以 p 为局部坐标的布尔表达式, color } 在同一块布上拼另一种颜色 */
const plushMats = {}, plushC = (color, mark) => ({ u: 'uniform vec3 uC1,uC2; bool mk(vec3 p){ return ' + (mark ? mark.glsl : 'false') + '; }\n', set: s => { s.uniforms.uC1 = { value: new THREE.Color(color) }; s.uniforms.uC2 = { value: new THREE.Color(mark ? mark.color : color) }; } });
function plushMat(color, mark, len, N) {
  const key = 'plush' + [color, mark?.glsl, mark?.color, len, N].join('|'); if (plushMats[key]) return plushMats[key]; const c = plushC(color, mark);
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.95, envMapIntensity: 0.85 });
  m.onBeforeCompile = s => {
    c.set(s); s.uniforms.uRim = RIM;
    s.vertexShader = 'varying float vH; varying vec3 vP0;\n' + s.vertexShader.replace('#include <begin_vertex>', `float h=float(gl_InstanceID)/${(N - 1).toFixed(1)}; vH=h; vP0=position; vec3 nn=normalize(normal); vec3 sw=vec3(0.,-1.,0.); sw-=nn*dot(sw,nn);
      vec3 cr=cross(nn,sw); float wv=sin(position.x*13.+position.y*9.)*.5+sin(position.z*17.-position.y*11.)*.4; vec3 transformed=position+(nn*(.62*h+.1*h*h)+(sw+cr*wv*.45)*h*1.25)*${len.toFixed(4)};`);
    s.fragmentShader = 'varying float vH; varying vec3 vP0; uniform vec3 uRim;\n' + c.u + NOISE + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wp=vP0+(vec3(ns3(vP0*31.),ns3(vP0*31.+31.),ns3(vP0*31.+67.))-.5)*.02; vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*wp*185.; float near=1.-smoothstep(.75,2.3,1.5*min(length(dFdx(q)),length(dFdy(q)))); vec3 id=floor(q); float rnd=hs3(id); float d=length(fract(q)-.5);
        if(vH>0.){ if(vH>mix(.5,.3+.7*rnd,near)||d>mix(1.,mix(.74,.24,vH),near)) discard; }
        float cl=ns3(vP0*5.); vec3 fc=mk(vP0)?uC2:uC1; float sh=mix(.9,mix(.66,1.2,vH)*(.84+.32*rnd),near); diffuseColor.rgb=mix(fc*vec3(.8,.72,.66),fc*vec3(1.05,1.,.93),clamp(sh,0.,1.))*sh*(.97+.06*cl); vec3 tilt=(vec3(hs3(id+3.),hs3(id+17.),hs3(id+29.))-.5)*.55*near;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+tilt);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor*=.12; material.specularF90=.1; material.specularColorBlended=material.specularColor;')
      .replace('#include <opaque_fragment>', `{ float r=1.-saturate(dot(normalize(vViewPosition),normal)); outgoingLight+=uRim*diffuseColor.rgb*pow(r,2.6)*.4; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key; return plushMats[key] = m;
}
export function plush(g, color, { mark, len = 0.021, n = 12 } = {}) {
  if (LITE) { const m = new THREE.Mesh(g, litePlush(color, mark, len)); m.castShadow = m.receiveShadow = true; return m; }
  const f = new THREE.InstancedMesh(g, plushMat(color, mark, len, n), n), I = new THREE.Matrix4(); for (let i = 0; i < n; i++) f.setMatrixAt(i, I); f.frustumCulled = false; f.receiveShadow = true; f.castShadow = true; f.onBeforeShadow = () => { f.count = 1; }; f.onAfterShadow = () => { f.count = n; }; /* 影子里看不出绒毛，画一层就够 */ return f;
}
