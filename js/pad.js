// 手机上的摇杆和按键。没有图片素材：每一粒都按“高低图 + 颜色图”算出来再打光，
// 所以布纹、滚边、缝线和绣花都是真的凸起来的，和游戏里的布料是同一种东西。
const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const CREAM = '#f3e6cb';

/** 把图案画成蒙版。坐标以按钮半径为 1 */
function mask(S, cx, cy, R, draw) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.translate(cx, cy); g.scale(R, R); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; draw(g);
  const d = g.getImageData(0, 0, S, S).data, m = new Float32Array(S * S); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255; return m;
}
function blur(src, S, r) {
  r = Math.max(1, Math.round(r)); let a = src, b = new Float32Array(S * S); const w = r * 2 + 1;
  for (let pass = 0; pass < 2; pass++) for (const [p, q] of [[1, S], [S, 1]]) { const o = new Float32Array(S * S); for (let j = 0; j < S; j++) { let s = 0; const at = i => a[clamp(i, 0, S - 1) * p + j * q]; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < S; i++) { o[i * p + j * q] = s / w; s += at(i + r + 1) - at(i - r); } } a = o; }
  return a || b;
}

/** 打光并输出成画布 */
function light(S, R, H, C, A, sh, gloss) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data, lx = -0.42, ly = -0.62, lz = 0.663, hz = Math.sqrt((1 + lz) / 2);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i, a = A[k], s = sh ? sh[k] : 0; if (a <= 0 && s <= 0) continue;
    const gx = (H[j * S + Math.min(S - 1, i + 1)] - H[j * S + Math.max(0, i - 1)]) * R / 2, gy = (H[Math.min(S - 1, j + 1) * S + i] - H[Math.max(0, j - 1) * S + i]) * R / 2, n = 1 / Math.hypot(gx, gy, 1), nx = -gx * n, ny = -gy * n;
    const df = Math.max(0, nx * lx + ny * ly + n * lz), sp = Math.pow(Math.max(0, (nx * lx + ny * ly + n * (1 + lz)) / (2 * hz)), 26) * gloss[k], up = Math.max(0, ny) * 0.1, o = a + s * (1 - a);
    for (let q = 0; q < 3; q++) { const v = C[k * 3 + q] * (0.4 + df * [0.9, 0.86, 0.8][q] + up * [1, 0.72, 0.5][q]) + sp * [0.5, 0.46, 0.38][q]; d[k * 4 + q] = 255 * clamp((v * a + [0.14, 0.08, 0.13][q] * s * (1 - a)) / o); } d[k * 4 + 3] = 255 * o;
  }
  g.putImageData(im, 0, 0); return c;
}

/** 包布扣：鼓起来的布面，一圈缝线，中间绣图案 */
function patch(px, o) {
  const S = Math.round(px), R = S * 0.43, cx = S / 2, cy = S * 0.478, css = R / (o.css || 46), n = S * S, H = new Float32Array(n), C = new Float32Array(n * 3), A = new Float32Array(n), B = new Float32Array(n), Z = new Float32Array(n), base = rgb(o.c), th = rgb(o.t || CREAM), seam = rgb(o.s || o.t || CREAM), N = o.n || 26, sr = 0.8;
  const m = o.icon ? mask(S, cx, cy, R, o.icon) : null, puff = m && blur(m, S, R * 0.05), ao = m && blur(m, S, R * 0.075), ang = o.dir ?? 0.5, ca = Math.cos(ang), sa = Math.sin(ang), T = 0.05;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i, x = (i + 0.5 - cx) / R, y = (j + 0.5 - cy) / R, r = Math.hypot(x, y), a = Math.atan2(y, x); B[k] = 0.42 * ss(1.15, 0.84, Math.hypot(x, y - 0.075)); if (r > 1.03) continue; A[k] = clamp((1 - r) * R + 0.5);
    const t = clamp((r - 0.8) / 0.2); let h = 0.26 - 0.07 * r * r - (1 - Math.sqrt(Math.max(0, 1 - t * t))) * 0.2, sh = 1;
    // 布面：细密的经纬，加一点羊毛的不匀
    const u = x * R / css, v = y * R / css, w = Math.sin(u * 2.5 + Math.sin(v * 0.35) * 0.5) * Math.sin(v * 2.5 + Math.sin(u * 0.31) * 0.5), f = noise(u * 0.55 + 7, v * 0.55), f2 = noise(u * 1.9, v * 1.9 + 3); h += w * 0.0045 + (f - 0.5) * 0.016 + (f2 - 0.5) * 0.007; sh *= 0.93 + f * 0.1 + w * 0.045 + (f2 - 0.5) * 0.07;
    // 缝线把布压出一道沟，边上的布跟着起褶
    h -= 0.036 * Math.exp(-(((r - sr) / 0.036) ** 2)); const sa1 = (a / TAU + 1) * N, si = Math.floor(sa1), sf = sa1 - si - 0.5; h += Math.cos(sf * TAU) * 0.007 * ss(0.12, 0.02, Math.abs(r - sr - 0.05)); let c0 = base[0] * sh, c1 = base[1] * sh, c2 = base[2] * sh, gl = 0.05;
    if (o.tuft) { const e = Math.exp(-((r / 0.27) ** 2)); h -= e * 0.13; h += Math.cos(a * 7 + 0.6) * 0.018 * Math.exp(-(((r - 0.3) / 0.16) ** 2)); const q = r / 0.15; if (q < 1) { h += Math.sqrt(1 - q * q) * 0.07 + 0.05; const g2 = 0.94 + f2 * 0.12; [c0, c1, c2] = rgb(o.tuft).map(z => z * g2); gl = 0.2; } }
    // 一针一针
    { const L = 0.31, q = sf / L, dd = (r - sr - (hash(si, 5) - 0.5) * 0.012 - sf * (hash(si, 9) - 0.5) * 0.03) / 0.024, e = 1 - dd * dd - q * q * q * q; if (e > 0 && Math.abs(q) < 1) { const p = Math.sqrt(e), tw = Math.sin((sf * 26 + dd * 1.6)); h += p * 0.034 + tw * 0.003; const z = 0.95 + tw * 0.06 + (hash(si, 2) - 0.5) * 0.08; c0 = seam[0] * z; c1 = seam[1] * z; c2 = seam[2] * z; gl = 0.16; } else { const e2 = 1 - (dd / 1.9) ** 2 - (q * 0.86) ** 4; if (e2 > 0) { const z = 1 - e2 * 0.22; c0 *= z; c1 *= z; c2 *= z; } } }
    // 绣花：斜着一根一根的线，边上略有参差
    if (m) { const al = x * ca + y * sa, ac = -x * sa + y * ca, ti = Math.floor(ac / T), tf = ac / T - ti - 0.5, jt = (hash(ti, 3) - 0.5) * 0.022, ii = clamp(Math.round(i + jt * ca * R), 0, S - 1), jj = clamp(Math.round(j + jt * sa * R), 0, S - 1), q = m[jj * S + ii]; if (q > 0.02) { const rd = Math.sqrt(Math.max(0, 1 - tf * tf * 3.6)), pf = Math.sqrt(clamp(puff[k])); h += q * (pf * 0.062 + rd * 0.017); const z = 0.93 + (hash(ti, 1) - 0.5) * 0.1 + rd * 0.05 + Math.sin(al * 40 + ti) * 0.012; c0 = mix(c0, th[0] * z, q); c1 = mix(c1, th[1] * z, q); c2 = mix(c2, th[2] * z, q); gl = mix(gl, 0.22, q); } const z = 1 - clamp(ao[k] * 1.25) * (1 - q) * 0.4; c0 *= z; c1 *= z; c2 *= z; }
    H[k] = h; C[k * 3] = c0; C[k * 3 + 1] = c1; C[k * 3 + 2] = c2; Z[k] = gl;
  }
  return light(S, R, H, C, A, B, Z);
}

/** 摇杆底座：一只木头绣绷，绷着一层很薄的布，看得见后面的画面 */
function hoop(px) {
  const S = Math.round(px), R = S * 0.45, cx = S / 2, cy = S * 0.49, css = R / 68, n = S * S, H = new Float32Array(n), C = new Float32Array(n * 3), A = new Float32Array(n), B = new Float32Array(n), Z = new Float32Array(n), W1 = rgb('#c99a66'), W2 = rgb('#b07c4e'), LN = rgb('#f6ecd6'), BR = rgb('#d9b25e');
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = j * S + i, x = (i + 0.5 - cx) / R, y = (j + 0.5 - cy) / R, r = Math.hypot(x, y), a = Math.atan2(y, x), aa = 1 / R; B[k] = 0.34 * ss(0.07, 0, Math.abs(Math.hypot(x, y - 0.03) - 0.925) - 0.045); if (r > 1.12) continue; let c = LN, h = 0, al = 0, z = 1, gl = 0;
    const u = x * R / css, v = y * R / css; if (r < 0.88) { const w = Math.sin(u * 2.1) * Math.sin(v * 2.1); al = 0.17 + w * 0.045 + 0.13 * ss(0.55, 0.88, r); h = w * 0.004 - 0.02 * r * r; z = 1.02; }
    const gr = noise(a * 9 + r * 3, r * 60) * 0.6 + noise(a * 34, r * 130) * 0.4;
    for (const [m, w, col] of [[0.868, 0.03, W2], [0.945, 0.05, W1]]) { const q = (r - m) / w, cv = clamp((1 - Math.abs(q)) * w / aa + 0.5); if (cv > 0) { al = Math.max(al, cv); if (Math.abs(q) < 1) { h = Math.sqrt(1 - q * q) * w * 0.95; c = col; z = 0.86 + gr * 0.26; gl = 0.16; } } }
    // 顶上的铜螺丝
    { const sx = Math.abs(x), sy = y + 0.985; const bx = Math.max(sx - 0.075, 0), by = Math.max(Math.abs(sy) - 0.028, 0), d = Math.hypot(bx, by) - 0.03, cv = clamp(-d / aa + 0.5); if (cv > 0) { al = Math.max(al, cv); h = 0.07 + Math.sqrt(Math.max(0, 1 - (sy / 0.058) ** 2)) * 0.055 - (sx < 0.012 ? 0.03 : 0); c = BR; z = 0.95 + Math.sin(x * 190) * 0.05; gl = 0.55; } }
    H[k] = h; A[k] = al; C[k * 3] = c[0] * z; C[k * 3 + 1] = c[1] * z; C[k * 3 + 2] = c[2] * z; Z[k] = gl;
  }
  return light(S, R, H, C, A, B, Z);
}

// ---------- 绣花图案 ----------
const line = (g, w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, dot = (g, x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
const cut = (g, f) => { g.globalCompositeOperation = 'destination-out'; f(); g.globalCompositeOperation = 'source-over'; };
/** 小熊：身子、手脚，再把头叠上去，脖子那里留一道缝 */
const bear = (g, arm, leg) => { dot(g, 0, 0.14, 0.16, 0.2); for (const s of [-1, 1]) { line(g, 0.115, [s * 0.1, 0.05], [s * arm[0], arm[1]]); line(g, 0.135, [s * 0.075, 0.27], [s * leg[0], leg[1]]); } cut(g, () => { dot(g, 0, -0.17, 0.265, 0.245); for (const s of [-1, 1]) dot(g, s * 0.18, -0.35, 0.115); }); dot(g, 0, -0.17, 0.23, 0.205); for (const s of [-1, 1]) dot(g, s * 0.18, -0.35, 0.085); };
const ICONS = {
  jump: g => { g.translate(0, -0.03); bear(g, [0.36, -0.12], [0.21, 0.42]); line(g, 0.055, [-0.13, 0.6], [0.13, 0.6]); },
  dash: g => { g.save(); g.translate(0.1, 0.02); g.rotate(1.12); bear(g, [0.2, -0.42], [0.12, 0.47]); g.restore(); for (const [x, y, l] of [[-0.42, -0.24, 0.2], [-0.56, -0.05, 0.17]]) line(g, 0.06, [x, y], [x + l, y - l * 0.1]); },
  crouch: g => { g.translate(0, 0.04); dot(g, 0, 0.2, 0.2, 0.19); for (const s of [-1, 1]) { dot(g, s * 0.16, 0.42, 0.115, 0.075); line(g, 0.1, [s * 0.18, 0.1], [s * 0.29, 0.3]); } cut(g, () => { dot(g, 0, -0.08, 0.3, 0.245); for (const s of [-1, 1]) dot(g, s * 0.2, -0.27, 0.12); }); dot(g, 0, -0.08, 0.262, 0.205); for (const s of [-1, 1]) { dot(g, s * 0.2, -0.27, 0.09); line(g, 0.06, [s * 0.42, 0.04], [s * 0.52, 0.16], [s * 0.62, 0.04]); } },
  glide: g => { g.translate(0, 0.04); line(g, 0.075, [0, 0.5], [0.02, 0.2], [0, -0.04]); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 - i * 1.16 / 6), x = Math.cos(a) * 0.44, y = -0.04 - Math.sin(a) * 0.44; line(g, 0.048, [0, -0.04], [x, y]); dot(g, x, y, 0.082); } dot(g, 0, -0.04, 0.085); },
  hook: g => { dot(g, -0.1, 0.1, 0.34); line(g, 0.085, [0.16, -0.08], [0.36, -0.12], [0.3, -0.36], [0.48, -0.46]); cut(g, () => { g.lineWidth = 0.045; for (const [x, y, r, a, b] of [[-0.42, 0.42, 0.42, -1.45, -0.1], [-0.42, 0.42, 0.6, -1.4, -0.16], [0.26, 0.42, 0.42, -3.0, -1.9]]) { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); } }); },
  flip: g => { g.lineWidth = 0.075; g.beginPath(); g.arc(0, 0, 0.42, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 0.42, -Math.PI / 2, Math.PI / 2); g.fill(); dot(g, -0.19, 0, 0.075); cut(g, () => dot(g, 0.19, 0, 0.075)); },
  pause: g => { for (const s of [-1, 1]) line(g, 0.17, [s * 0.17, -0.24], [s * 0.17, 0.24]); },
};
const LOOK = { jump: { c: '#b4513f', dir: 0.5 }, glide: { c: '#b4513f', dir: 0.9 }, dash: { c: '#3f7686', dir: -0.45, css: 34, n: 22 }, crouch: { c: '#7f8a4e', dir: 0.3, css: 31, n: 20 }, hook: { c: '#6d5580', css: 34, n: 22 }, flip: { c: '#6d5580', css: 34, n: 22, dir: 0.8 }, pause: { c: '#e6d6b4', t: '#6b4a3a', s: '#b98d5a', css: 24, n: 16, dir: 0 } };
const made = {}, art = (k, px) => made[k + px] ??= k === 'hoop' ? hoop(px) : k === 'knob' ? patch(px, { c: '#ead9b6', t: '#b98d5a', css: 30, n: 18, tuft: '#b4513f' }) : patch(px, { ...LOOK[k], icon: ICONS[k] });

/** 穿上：把画布塞进按钮里。返回换技能图案、提示里用的小图标 */
export function dress() {
  const $ = i => document.getElementById(i), d = Math.min(3, Math.max(2, devicePixelRatio || 1)), put = (el, k, css) => { const c = art(k, Math.round(css * d)); el.append(c); return c; };
  put($('stick'), 'hoop', 152); put($('stick').querySelector('i'), 'knob', 72); put($('tJump'), 'jump', 108); put($('tJump'), 'glide', 108).className = 'g'; put($('tDash'), 'dash', 82); put($('tCrouch'), 'crouch', 72); put($('pauseB'), 'pause', 58); let cur = null; const mini = {}, sk = $('tSkill');
  return {
    skill(k) { if (k === cur || !ICONS[k]) return; cur = k; sk.replaceChildren(); if (k !== 'glide') put(sk, k, 82); },
    icon(k) { if (k === 'skill') k = cur || 'hook'; if (!mini[k]) { const c = document.createElement('canvas'), s = c.width = c.height = 96; c.getContext('2d').drawImage(art(k, Math.round((k === 'jump' || k === 'glide' ? 108 : 82) * d)), 0, 0, s, s); mini[k] = `<img class="ic" alt="" src="${c.toDataURL()}">`; } return mini[k]; },
  };
}
