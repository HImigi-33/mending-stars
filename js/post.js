// 后期：环境遮蔽、景深（微缩摄影感）、泛光、体积光、胶片调色。全部在线性 HDR 下完成。
import * as THREE from './vendor/three.js';
const V = 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.tier = 2; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const S = (frag, uni, o) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;\n' + frag, uniforms: uni, depthTest: false, depthWrite: false, ...o }), U = v => ({ value: v });
    const Z = 'uniform sampler2D tD; uniform float near,far; float lz(vec2 p){float d=texture2D(tD,p).x; return near*far/(far-d*(far-near));}';
    this.ao = S(`${Z} uniform vec2 px,pj; uniform float R; vec3 vp(vec2 p){float z=lz(p); return vec3((p*2.-1.)*pj*z,-z);} float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){ vec3 P=vp(u); if(-P.z>130.){gl_FragColor=vec4(1.,-P.z,0.,1.);return;}
        vec3 r=vp(u+vec2(px.x,0.))-P,l=P-vp(u-vec2(px.x,0.)),t=vp(u+vec2(0.,px.y))-P,b=P-vp(u-vec2(0.,px.y)); vec3 dx=abs(r.z)<abs(l.z)?r:l, dy=abs(t.z)<abs(b.z)?t:b; vec3 N=normalize(cross(dx,dy));
        float a=0.,ph=ig(gl_FragCoord.xy)*6.283; float rad=R/(-P.z)/pj.y*.5; rad=clamp(rad,px.y*3.,.16);
        for(int i=0;i<16;i++){ float k=(float(i)+.5)/16.; float an=ph+k*6.283*7.; vec2 o=vec2(cos(an)*pj.y/pj.x,sin(an))*rad*k; vec3 v=vp(u+o)-P; float d2=dot(v,v),vn=dot(v,N)-.012*(-P.z)*.12-.02; float f=max(R*R-d2,0.)/(R*R); a+=f*f*max(vn/sqrt(d2+.0004),0.); }
        gl_FragColor=vec4(clamp(1.-a*.26,0.,1.),-P.z,0.,1.); }`, { tD: U(null), near: U(0.1), far: U(700), px: U(new THREE.Vector2()), pj: U(new THREE.Vector2()), R: U(1.15) });
    this.aoB = S('uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,u).xy; float s=0.,w=0.; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 q=texture2D(t,u+(vec2(x,y)+.5)*px).xy; float k=1./(1.+abs(q.y-c.y)*8./(.2+c.y*.08)); s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,c.y,0.,1.); }', { t: U(null), px: U(new THREE.Vector2()) });
    this.dof = S(`${Z} uniform sampler2D t; uniform vec2 px; uniform float focus,amt; float coc(float z){ float f=smoothstep(focus*2.1+7.,focus*2.1+85.,z)*.9; float n=1.-smoothstep(focus*.2,focus*.52,z); return max(f,n)*amt; }
      void main(){ float z=lz(u),c=coc(z); vec3 s=min(texture2D(t,u).rgb,vec3(6.)); float w=1.,mc=c; for(int i=1;i<34;i++){ float k=sqrt(float(i)/34.); float a=float(i)*2.39996; vec2 p=u+vec2(cos(a),sin(a))*k*9.*px; float q=lz(p),d=coc(q); float m=q<z-1.?d:min(d,c)+.02; vec3 v=min(texture2D(t,p).rgb,vec3(6.)); m*=1.+dot(v,vec3(.33))*.5; m*=smoothstep(k-.35,k+.05,max(d,.02)*1.25); s+=v*m; w+=m; mc=max(mc,q<z-1.?d*.8:0.); } gl_FragColor=vec4(s/w,mc); }`, { tD: U(null), t: U(null), near: U(0.1), far: U(700), px: U(new THREE.Vector2()), focus: U(9), amt: U(1) });
    this.down = S('uniform sampler2D t; uniform vec2 px; uniform float th; vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(14.)); if(th>0.){float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th+1.1,l);} return c;} void main(){ gl_FragColor=vec4(s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625,1.); }', { t: U(null), px: U(new THREE.Vector2()), th: U(0) });
    this.up = S('uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,u).rgb*4.; for(int i=0;i<4;i++){ float a=float(i)*1.5708; c+=texture2D(t,u+vec2(cos(a),sin(a))*px*1.3).rgb*2.; c+=texture2D(t,u+vec2(cos(a+.785),sin(a+.785))*px*1.7).rgb; } gl_FragColor=vec4(c/16.*k,1.); }', { t: U(null), px: U(new THREE.Vector2()), k: U(1) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.ray = S(`${Z} uniform vec2 sun; uniform vec3 col; uniform float on; float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));} void main(){ if(on<.01){gl_FragColor=vec4(0.);return;} vec2 d=(sun-u)/28.; vec2 p=u+d*ig(gl_FragCoord.xy); float a=0.,w=1.,s=0.; for(int i=0;i<28;i++){ float sky=step(far*.9,lz(clamp(p,0.,1.))); a+=sky*w; s+=w; w*=.965; p+=d; } float g=1.-smoothstep(0.,1.15,length((sun-u)*vec2(1.5,1.))); gl_FragColor=vec4(col*(a/s)*g*g*on,1.); }`, { tD: U(null), near: U(0.1), far: U(700), sun: U(new THREE.Vector2()), col: U(new THREE.Color()), on: U(0) });
    this.out = S(`uniform sampler2D t,tA,tF,tB,tR; uniform vec2 px; uniform float time,exp_,sat_,hasAO,hasF,bloom,cave; uniform vec3 sh,hi;
      vec3 aces(vec3 x){ x*=.62; mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
      void main(){ vec3 c=texture2D(t,u).rgb; if(hasAO>.5){ float a=texture2D(tA,u).x; vec3 m=mix(vec3(a),pow(vec3(a),vec3(.72,.92,.86)),.8); c*=m; }
        if(hasF>.5){ vec4 f=texture2D(tF,u); c=mix(c,f.rgb,smoothstep(.04,.38,f.a)); }
        c+=texture2D(tB,u).rgb*bloom+texture2D(tR,u).rgb; c*=exp_; c=aces(c);
        float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat_); c+=sh*(1.-smoothstep(0.,.5,l))*.055; c*=mix(vec3(1.),hi,smoothstep(.35,1.,l)*.5); c=mix(c,c*c*(3.-2.*c),.22);
        vec2 q=(u-.5)*vec2(1.1,1.); c*=1.-smoothstep(.32,.95,length(q))*.3; c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5)-.5)*.008;
        gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.); }`, { t: U(null), tA: U(null), tF: U(null), tB: U(null), tR: U(null), px: U(new THREE.Vector2()), time: U(0), exp_: U(1), sat_: U(1.1), hasAO: U(1), hasF: U(1), bloom: U(0.5), cave: U(0), sh: U(new THREE.Color('#3a2a78')), hi: U(new THREE.Color('#fff0d4')) });
  }
  rt(w, h, o) { return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); }
  size(w, h) {
    this.all?.forEach(t => t.dispose()); this.w = w; this.h = h; const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
    this.main = this.rt(w, h, { depthBuffer: true, samples: this.tier > 0 ? 4 : 0, depthTexture: d }); this.a1 = this.rt(w / 2, h / 2); this.a2 = this.rt(w / 2, h / 2); this.f1 = this.rt(w / 2, h / 2); this.r1 = this.rt(w / 3, h / 3); this.b = []; for (let i = 0, q = 2; i < 6; i++, q *= 2) this.b.push(this.rt(w / q, h / q)); this.all = [this.main, this.a1, this.a2, this.f1, this.r1, ...this.b];
  }
  pass(m, to, clear = true) { this.quad.material = m; const r = this.r; r.setRenderTarget(to); r.autoClear = clear; r.render(this.scene, this.cam); r.autoClear = true; }
  render(scene, cam, o) {
    const r = this.r, sm = r.shadowMap.autoUpdate; r.setRenderTarget(this.main); r.render(scene, cam); this.calls = r.info.render.calls; this.tris = r.info.render.triangles; r.shadowMap.autoUpdate = false; const D = this.main.depthTexture, T = this.main.texture, ty = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, tx = ty * cam.aspect;
    for (const m of [this.ao, this.dof, this.ray]) { m.uniforms.tD.value = D; m.uniforms.near.value = cam.near; m.uniforms.far.value = cam.far; } const O = this.out.uniforms; O.hasAO.value = this.tier > 0 ? 1 : 0; O.hasF.value = this.tier > 1 ? 1 : 0;
    if (this.tier > 0) { const q = this.ao.uniforms; q.px.value.set(2 / this.w, 2 / this.h); q.pj.value.set(tx, ty); this.pass(this.ao, this.a1); this.aoB.uniforms.t.value = this.a1.texture; this.aoB.uniforms.px.value.set(2 / this.w, 2 / this.h); this.pass(this.aoB, this.a2); }
    if (this.tier > 1) { const q = this.dof.uniforms; q.t.value = T; q.px.value.set(1.35 / this.h * (this.h / this.w), 1.35 / this.h); q.focus.value = o.focus; q.amt.value = o.dof ?? 1; this.pass(this.dof, this.f1); }
    let src = T, w = this.w, h = this.h; this.b.forEach((b, i) => { const q = this.down.uniforms; q.t.value = src; q.px.value.set(1 / w, 1 / h); q.th.value = i ? 0 : 0.95; this.pass(this.down, b); src = b.texture; w = b.width; h = b.height; });
    for (let i = this.b.length - 1; i > 0; i--) { const q = this.up.uniforms; q.t.value = this.b[i].texture; q.px.value.set(1 / this.b[i].width, 1 / this.b[i].height); q.k.value = 0.85; this.pass(this.up, this.b[i - 1], false); }
    const s = this._s ??= new THREE.Vector3(); s.copy(o.sun).multiplyScalar(500).add(cam.position).project(cam); const vis = s.z < 1 ? Math.max(0, 1 - Math.max(Math.abs(s.x), Math.abs(s.y)) * 0.55) : 0; const q = this.ray.uniforms; q.sun.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); q.col.value.copy(o.sunCol); q.on.value = vis * o.rays; this.pass(this.ray, this.r1);
    O.t.value = T; O.tA.value = this.a2.texture; O.tF.value = this.f1.texture; O.tB.value = this.b[0].texture; O.tR.value = this.r1.texture; O.time.value = (o.time * 60) % 100; O.exp_.value = o.exposure; O.bloom.value = o.bloom; this.pass(this.out, null); r.shadowMap.autoUpdate = sm;
  }
}
