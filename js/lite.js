// 手机画质。只在触屏设备上启用，电脑完全不走这里。
// 三件事：1) 所有布料的贴图叠成一组，一整块地形一次画完；2) 光照换成算得快的版本，明暗和颜色对着电脑版调；3) 模型减面。
import * as THREE from './vendor/three.js';

// 有些安卓机会说自己能悬停，所以再看一眼浏览器自报的机型
export const LITE = typeof matchMedia === 'function' && (matchMedia('(pointer:coarse) and (hover:none)').matches || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)));

/**
 * 自动画质的档位，从好到省。mp 是画面多少百万像素，sh 是影子贴图边长（0 就只留脚下的落点影），
 * q 是花草的疏密，far 是碎小物件最远画到几米。
 */
export const LEVELS = [
  { mp: 1.0, sh: 1536, q: 1, far: 40 },
  { mp: 0.74, sh: 1024, q: 0.8, far: 34 },
  { mp: 0.52, sh: 1024, q: 0.6, far: 28 },
  { mp: 0.36, sh: 0, q: 0.42, far: 22 },
];
/** 玩家自己选的画质：高 / 中 / 低，选了就不再自动改 */
export const PICK = { high: { mp: 1.7, sh: 2048, q: 1.3, far: 55 }, mid: LEVELS[1], low: LEVELS[3] };

// ---------- 光照 ----------
const C = () => new THREE.Color(0, 0, 0), U = v => ({ value: v });
const SKY = { uA0: U(C()), uAM: U(new THREE.Matrix3()), uUp: U(new THREE.Vector3(0, 1, 0)), uG: U(C()), uH: U(C()), uT: U(C()), uBP: U(new THREE.Vector3()), uBC: U(C()) };
const DECL = 'uniform vec3 uA0,uUp,uG,uH,uT,uBP,uBC,uRim; uniform mat3 uAM; varying float vA;\n';
const HASH = 'float lh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);} float ln(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(lh(i),lh(i+vec3(1,0,0)),f.x),mix(lh(i+vec3(0,1,0)),lh(i+vec3(1,1,0)),f.x),f.y),mix(mix(lh(i+vec3(0,0,1)),lh(i+vec3(1,0,1)),f.x),mix(lh(i+vec3(0,1,1)),lh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
// 天空和地面的环境光合成“一个平均色 + 随朝向变化的一次项”，不用再查环境贴图；小熊身边那盏灯只在洞里亮
const AMBIENT = `irradiance+=max(uA0+uAM*normal,vec3(0.))*PI;
  if(uBC.r>0.){ vec3 L=uBP+vViewPosition; float d2=max(dot(L,L),.02),q=saturate(1.-d2*d2/28561.); irradiance+=uBC*saturate(dot(normal,L)*inversesqrt(d2))*q*q*pow(d2,-.8); }`;
/** P = (边缘绒毛, 高光, 金属, 自发光) */
const FINISH = P => `{ vec3 V=geometryViewDir; float nv=saturate(dot(V,normal)); vec3 base=diffuseColor.rgb;
  if(${P}.y>0.){ vec3 H=normalize(V+directLight.direction),R=reflect(-V,normal); float y=dot(R,uUp); vec3 e=y<0.?mix(uH,uG,smoothstep(0.,-.5,y)):mix(uH,uT,smoothstep(.12,.75,y)); float s=pow(saturate(dot(normal,H)),56.);
    outgoingLight=outgoingLight*(1.-${P}.z)+(e+directLight.color*s*2.4*saturate(dot(normal,directLight.direction)))*mix(vec3(.045*${P}.y),base,${P}.z); }
  outgoingLight+=uRim*base*pow(1.-nv,2.6)*${P}.x*(.35+.65*saturate(normal.y*.5+.6))+base*${P}.w; }
  #include <opaque_fragment>`;
/** 由 art.js 填：全局的边光颜色、时间、小熊位置、风力 */
export const LINK = {};
const share = s => { Object.assign(s.uniforms, SKY); s.uniforms.uRim = LINK.RIM; };
const vary = (s, more = '') => s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    q=instanceMatrix*q;
  #endif
  vA=ln(q.xyz*.33); ${more} }`);
const TINT = 'diffuseColor.rgb*=.925+.16*vA; diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,1.,.93),vA*.6);';

/** 单个物件用的材质：参数和 toon() 一样，接受同样的 extra 改写 */
export function liteToon(o, rim, extra) {
  const { roughness = 0.82, metalness = 0, roughnessMap, envMapIntensity, ...p } = o, metal = metalness > 0.3 ? metalness : 0, P = new THREE.Vector4(rim, metal || (roughness < 0.5 ? 0.6 : 0), metal, 0), m = new THREE.MeshLambertMaterial(p);
  m.onBeforeCompile = s => {
    share(s); s.uniforms.uP1 = { value: P }; s.uniforms.uTime = LINK.TIME; s.uniforms.uBear3 = LINK.BEAR; s.uniforms.uWind = LINK.WIND;
    s.vertexShader = 'varying float vA;\n' + HASH + vary(s);
    s.fragmentShader = 'uniform vec4 uP1;\n' + DECL + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + TINT).replace('#include <lights_fragment_maps>', AMBIENT).replace('#include <opaque_fragment>', FINISH('uP1'));
    extra?.(s);
  };
  m.customProgramCacheKey = () => 'lite' + (extra?.key || ''); return m;
}

/** 短绒：电脑上叠 12 层，这里只画一层，毛茬用明暗和朝向的碎点画出来。几块布上的拼色都写进同一个着色器 */
const MARKS = ['false'];
export function litePlush(color, mark, len) {
  let k = 0; if (mark) { k = MARKS.indexOf(mark.glsl); if (k < 0) k = MARKS.push(mark.glsl) - 1; }
  const u = { uC1: U(new THREE.Color(color)), uC2: U(new THREE.Color(mark ? mark.color : color)), uK: U(k), uP1: U(new THREE.Vector4(0.42, 0, 0, 0)) }, m = new THREE.MeshLambertMaterial({ color: '#fff' });
  m.onBeforeCompile = s => {
    share(s); Object.assign(s.uniforms, u);
    s.vertexShader = 'varying float vA; varying vec3 vP0;\n' + HASH + vary(s, 'vA=ln(position*5.); vP0=position;').replace('#include <begin_vertex>', `vec3 nn=normalize(normal),sw=vec3(0.,-1.,0.); sw-=nn*dot(sw,nn); vec3 transformed=position+(nn*.34+sw*.6)*${len.toFixed(4)};`);
    s.fragmentShader = 'uniform vec4 uP1; uniform vec3 uC1,uC2; uniform int uK; varying vec3 vP0;\n' + HASH + DECL + `bool mk(vec3 p){ ${MARKS.map((g, i) => `if(uK==${i}) return ${g};`).join(' ')} return false; }\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*(vP0+(vec3(ln(vP0*31.),ln(vP0*31.+31.),ln(vP0*31.+67.))-.5)*.02)*170.; float near=1.-smoothstep(.75,2.4,1.4*min(length(dFdx(q)),length(dFdy(q)))); vec3 id=floor(q); float rnd=lh(id),sh=mix(.9,mix(.8,1.04,rnd),near);
        vec3 fc=mk(vP0)?uC2:uC1; diffuseColor.rgb=mix(fc*vec3(.8,.72,.66),fc*vec3(1.05,1.,.93),clamp(sh,0.,1.))*sh*(.97+.06*vA); vec3 tilt=(vec3(lh(id+3.),lh(id+17.),lh(id+29.))-.5)*.42*near;`).replace('#include <normal_fragment_maps>', 'normal=normalize(normal+tilt);').replace('#include <lights_fragment_maps>', AMBIENT).replace('#include <opaque_fragment>', FINISH('uP1'));
  };
  m.customProgramCacheKey = () => 'liteplush' + MARKS.length; return m;
}

// ---------- 布料：一组贴图、一个材质 ----------
const S = 512, KIT = { uP: U(Array.from({ length: 40 }, () => new THREE.Vector4())), uL: U(new Float32Array(40)), tK: U(null), tN: U(null) }, ids = new Map(), layer = new Map(), raws = [], scale = [];
let kitMat = null, stale = false;
/** 给一种布料编号。raw 是烘好的颜色和法线；小贴图在一层里铺成 2×2 */
export function kitId(name, texName, make, P) {
  if (ids.has(name)) return ids.get(name); const id = ids.size; ids.set(name, id);
  if (!layer.has(texName)) { layer.set(texName, raws.length); raws.push(make().raw); stale = true; }
  const l = layer.get(texName); KIT.uL.value[id] = l; KIT.uP.value[id].set(...P); scale[id] = raws[l].n / S; return id;
}
/** 把用到的布料叠成一组。换关卡用到新布料时整组重传一次 */
export function flushKit() {
  if (!stale) return; stale = false; const L = raws.length, A = new Uint8Array(S * S * 4 * L), B = new Uint8Array(S * S * 2 * L);
  raws.forEach(({ n, C, N }, l) => { const c32 = new Uint32Array(C.buffer), a32 = new Uint32Array(A.buffer, l * S * S * 4, S * S), row = new Uint8Array(n * 2); for (let y = 0; y < n; y++) { const src = c32.subarray(y * n, y * n + n); for (let i = 0; i < n; i++) { row[i * 2] = N[(y * n + i) * 4]; row[i * 2 + 1] = N[(y * n + i) * 4 + 1]; } for (let Y = y; Y < S; Y += n) for (let X = 0; X < S; X += n) { a32.set(src, Y * S + X); B.set(row, (l * S * S + Y * S + X) * 2); } } });
  const T = (d, f, srgb) => { const t = new THREE.DataArrayTexture(d, S, S, L); t.format = f; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t; };
  KIT.tK.value?.dispose(); KIT.tN.value?.dispose(); KIT.tK.value = T(A, THREE.RGBAFormat, true); KIT.tN.value = T(B, THREE.RGFormat);
}
function kitMaterial() {
  if (kitMat) return kitMat; const m = kitMat = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    share(s); Object.assign(s.uniforms, KIT);
    s.vertexShader = 'attribute vec4 pk; uniform vec4 uP[40]; uniform float uL[40]; varying float vA; varying vec3 vK,vC; varying vec4 vP;\n' + HASH + vary(s, 'int id=int(pk.a*255.+.5); vP=uP[id]; vK=vec3(uv,uL[id]); vC=pk.rgb*pk.rgb;');
    s.fragmentShader = 'uniform highp sampler2DArray tK,tN; varying vec3 vK,vC; varying vec4 vP;\n' + DECL + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 kt=vec3(vK.xy,floor(vK.z+.5)); vec3 kc=texture(tK,kt).rgb; diffuseColor.rgb*=vC*(vP.w>1.5?vec3(1.):kc); ${TINT}`)
      .replace('#include <normal_fragment_maps>', `{ vec2 n2=texture(tN,kt).xy*2.-1.; vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vK.xy),s1=dFdy(vK.xy); vec3 a=cross(q1,normal),b=cross(normal,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); normal=normalize(normal*sqrt(max(.05,1.-dot(n2,n2)))+(T*n2.x+B*n2.y)*(d==0.?0.:inversesqrt(d))); }`)
      .replace('#include <lights_fragment_maps>', AMBIENT).replace('#include <opaque_fragment>', FINISH('vP').replace('#include <opaque_fragment>', 'if(vP.w>1.5) outgoingLight=diffuseColor.rgb*1.9;\n#include <opaque_fragment>'));
  };
  m.customProgramCacheKey = () => 'litekit'; return m;
}
/** 合并：位置用浮点，法线、颜色压成字节，颜色第四个分量记布料编号 */
function pack(list) {
  let n = 0, k = 0; for (const [, g] of list) { n += g.attributes.position.count; k += g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), col = new Uint8Array(n * 4), idx = n > 65535 ? new Uint32Array(k) : new Uint16Array(k); let o = 0, q = 0;
  for (const [id, g] of list) { const { position: P, normal: N, uv: T, color: K } = g.attributes, c = P.count, sc = scale[id] ?? 1; pos.set(P.array, o * 3); for (let i = 0; i < c; i++) { const a = (o + i) * 4; nor[a] = N.array[i * 3] * 127; nor[a + 1] = N.array[i * 3 + 1] * 127; nor[a + 2] = N.array[i * 3 + 2] * 127; uv[(o + i) * 2] = T.array[i * 2] * sc; uv[(o + i) * 2 + 1] = T.array[i * 2 + 1] * sc; for (let j = 0; j < 3; j++) col[a + j] = Math.sqrt(Math.min(1, Math.max(0, K.array[i * 3 + j]))) * 255 + 0.5; col[a + 3] = id; } const I = g.index.array; for (let i = 0; i < I.length; i++) idx[q + i] = I[i] + o; q += I.length; o += c; }
  const g = new THREE.BufferGeometry(), at = (name, a, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, size, norm)); at('position', pos, 3); at('normal', nor, 4, true); at('uv', uv, 2); at('pk', col, 4, true); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}
/** 碎小的零件单独成一块，走远了整块不画 */
export function litePack(G, list, shadow) {
  const fine = list.length > 60 ? list.filter(q => q[1].userData.fine) : [], big = fine.length ? list.filter(q => !q[1].userData.fine) : list;
  for (const [l, f] of [[big, 0], [fine, 1]]) if (l.length) { const m = new THREE.Mesh(pack(l), kitMaterial()); m.castShadow = shadow && !f; m.receiveShadow = true; m.userData.fine = !!f; G.add(m); }
}

// ---------- 天空的环境光 ----------
const v3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** 在一圈方向上取天空的颜色，算出平均色和朝向项。s 是关卡里的天空定义，v 是换成颜色对象之后的 */
export function skyLight(s, v) {
  const T = v.top.toArray(), M = v.mid.toArray(), L = v.low.toArray(), S = v.sunCol.toArray(), G = new THREE.Color(s.hemi[1]).lerp(v.fog, 0.35).toArray(), sun = v.sun, e = [0, 0, 0, 0].map(() => [0, 0, 0]), n = 900;
  const cloud = v3(v3(L, M, 0.35).map(q => q * 0.92), S.map(q => (q * 0.6 + 0.4) * 1.12), 0.4);
  for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r; let c; if (y < -0.125) c = G; else { c = v3(v3(L, M, sm(-0.06, 0.22, y)), T, sm(0.15, 0.75, y)); c = v3(c, cloud, 0.24 * sm(0, 0.2, y) * (1 - s.stars * 0.55)); const d = Math.max(0, x * sun.x + y * sun.y + z * sun.z), g = d ** 7 * 0.2 + d ** 40 * 0.4 + d ** 260 * 0.7; c = c.map((q, j) => q + S[j] * g); } for (let j = 0; j < 3; j++) { e[0][j] += c[j]; e[1][j] += c[j] * x; e[2][j] += c[j] * y; e[3][j] += c[j] * z; } }
  const K = (a, k) => new THREE.Color(...a.map(q => q / n * k)); return { e0: K(e[0], 1), e1: K(e[1], 2), e2: K(e[2], 2), e3: K(e[3], 2), eg: new THREE.Color(...G), eh: new THREE.Color(...v3(L, M, 0.5)), et: v.top.clone() };
}
const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(q => ({ w: new THREE.Vector3(...q), v: new THREE.Vector3() }));
/** 每帧把环境光转到镜头坐标里 */
export function aimLight(a, cam, hemi, env, lamp) {
  cam.updateMatrixWorld(); const W = cam.matrixWorldInverse, h = hemi.intensity / Math.PI / 2, A = SKY.uA0.value, S = hemi.color, G = hemi.groundColor, M = SKY.uAM.value.elements.fill(0); A.copy(a.e0).multiplyScalar(env); A.r += (S.r + G.r) * h; A.g += (S.g + G.g) * h; A.b += (S.b + G.b) * h;
  AX.forEach((x, i) => { const e = a['e' + (i + 1)], u = i === 1 ? h : 0; x.v.copy(x.w).transformDirection(W); const add = (r, c) => { M[r] += c * x.v.x; M[r + 3] += c * x.v.y; M[r + 6] += c * x.v.z; }; add(0, e.r * env + (S.r - G.r) * u); add(1, e.g * env + (S.g - G.g) * u); add(2, e.b * env + (S.b - G.b) * u); });
  SKY.uUp.value.copy(AX[1].v); SKY.uG.value.copy(a.eg).multiplyScalar(env); SKY.uH.value.copy(a.eh).multiplyScalar(env); SKY.uT.value.copy(a.et).multiplyScalar(env); SKY.uBP.value.copy(lamp.position).applyMatrix4(W); if (lamp.intensity < 0.05) SKY.uBC.value.setScalar(0); else SKY.uBC.value.copy(lamp.color).multiplyScalar(lamp.intensity);
}
