/* NIGHT GLASS — the glass. A small WebGL2 renderer: instanced boxes and
   cylinders, sixteen lights, and hard shadows walked through the same height
   grid the guards look through. No library, no assets but the cast sheet. */
NG.makeGL = (canvas) => {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const MAXL = 16, STRIDE = 18;
  const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  const VS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 i0; layout(location=3) in vec4 i1; layout(location=4) in vec4 i2; layout(location=5) in vec4 iC; layout(location=6) in vec2 iM;
uniform mat4 uVP; out vec3 vW; out vec3 vN; out vec3 vL; flat out vec3 vLN; flat out vec4 vC; flat out vec2 vM;
void main(){ vec4 p=vec4(aP,1.); vW=vec3(dot(i0,p),dot(i1,p),dot(i2,p));
 vec3 c0=vec3(i0.x,i1.x,i2.x),c1=vec3(i0.y,i1.y,i2.y),c2=vec3(i0.z,i1.z,i2.z);
 vN=c0*(aN.x/dot(c0,c0))+c1*(aN.y/dot(c1,c1))+c2*(aN.z/dot(c2,c2));
 vL=aP; vLN=aN; vC=iC; vM=iM; gl_Position=uVP*vec4(vW,1.); }`;
  const FS = HEAD + `
in vec3 vW; in vec3 vN; in vec3 vL; flat in vec3 vLN; flat in vec4 vC; flat in vec2 vM; out vec4 o;
uniform vec4 uLp[${MAXL}], uLd[${MAXL}], uLc[${MAXL}], uRing[8]; uniform int uNL; uniform sampler2D uOcc, uCast;
uniform vec3 uAmb, uFog, uEye, uPl; uniform vec2 uSize, uRes, uPs; uniform float uT, uWet, uFlash, uFlat, uCut; uniform vec4 uFlatC;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vis(vec3 a, vec3 b){
 vec2 d=b.xz-a.xz; ivec2 c=ivec2(floor(a.xz)); vec2 s=sign(d), iv=1./max(abs(d),vec2(1e-5));
 vec2 t=(vec2(c)+max(s,vec2(0.))-a.xz)*s*iv; if(s.x==0.) t.x=9.; if(s.y==0.) t.y=9.; float t0=0.;
 for(int i=0;i<34;i++){ float t1=min(min(t.x,t.y),1.);
  if(c.x<0||c.y<0||c.x>=int(uSize.x)||c.y>=int(uSize.y)) return 1.;
  float h=texelFetch(uOcc,c,0).r*4.; if(min(mix(a.y,b.y,t0),mix(a.y,b.y,t1))<h-.02) return 0.;
  if(t1>=1.) return 1.; if(t.x<t.y){t.x+=iv.x;c.x+=int(s.x);} else {t.y+=iv.y;c.y+=int(s.y);} t0=t1; }
 return 1.; }
void main(){
 if(uFlat>.5){ float s=step(.45,fract((gl_FragCoord.x+gl_FragCoord.y)*.25)); o=vec4(uFlatC.rgb*(.45+.55*s),1.); return; }
 int m=int(vM.x+.5); vec3 n=normalize(vN), al=vC.rgb; float em=vC.a, wet=0.;
 /* cut away anything standing between the lens and the operative */
 if(uCut>.5 && (m==2||m==3||m==4||m==9||m==10) && vW.y>.35 && vW.z>uPl.z+.2){ float q=length((gl_FragCoord.xy-uPs)/uRes.y*vec2(1.,.9)); float dz=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)/4.; if(q<.15+dz*.07) discard; }
 vec2 g=fract(vW.xz), c=floor(vW.xz);
 if(m==1||m==6){ float e=min(min(g.x,1.-g.x),min(g.y,1.-g.y)); float r=h21(c); al*=.82+.3*r; al*=mix(.55,1.,smoothstep(.0,.045,e));
  float gr=step(.72,h21(c+7.)); al*=1.-gr*.28*step(.5,fract(vW.x*6.)); al*=.9+.2*ns(vW.xz*5.); float bolt=1.-smoothstep(.03,.05,length(abs(g-.5)-.4)); al+=bolt*.05;
  wet=uWet*smoothstep(.42,.62,ns(vW.xz*.55+3.)); if(m==6){ wet=1.; al*=.5; al.b+=.02; }
  if(wet>0.){ vec2 q=vW.xz*2.2; float a=0.; for(int k=0;k<2;k++){ vec2 ic=floor(q); float tt=uT*1.3+h21(ic+float(k)*9.)*6.; vec2 ct=vec2(h21(ic+floor(tt)),h21(ic+floor(tt)+3.)); float d=length(fract(q)-ct*.6-.2)-fract(tt)*.35; a+=smoothstep(.05,.0,abs(d))*(1.-fract(tt)); q=q*1.31+4.; } al+=a*wet*.12*max(uWet,.25); n=normalize(n+vec3(ns(vW.xz*7.+uT)-.5,0.,ns(vW.zx*7.-uT)-.5)*.22*wet); } }
 else if(m==2){ float y=vW.y; float u=abs(vLN.x)>.5?vW.z:vW.x; if(abs(vLN.y)<.5){ al*=mix(.6,1.,step(.04,fract(u*.5))); al*=mix(.62,1.,step(.05,abs(y-1.35))); al*=y<.22?.55:1.; al*=.85+.25*ns(vec2(u*1.5,y*3.)); al*=1.-.35*smoothstep(.55,.75,ns(vec2(u*3.,y*.6))); } else al*=.32; }
 else if(m==3){ vec2 uv=abs(vLN.x)>.5?vec2(vLN.x>0.?.5-vL.z:.5+vL.z,.5-vL.y):vec2(.5+vL.x*sign(vLN.z),.5-vL.y); if(abs(vLN.y)>.5){ al*=.2; } else {
   float gl=step(.93,h21(vec2(floor(uv.y*24.),floor(uT*9.)))); uv.x+=gl*.08*(h21(vec2(floor(uT*11.),2.))-.5); int q=int(vM.y); vec2 tuv=(clamp(uv,.02,.98)+vec2(q%2,q/2))*.5; float v=dot(texture(uCast,tuv).rgb,vec3(.5,.7,.3)); v=pow(v,1.05)*1.75+.03; v*=.7+.3*sin(uv.y*150.+uT*8.); v+=.08*h21(uv*90.+uT); o=vec4(al*v*em,1.); return; } }
 else if(m==4){ if(abs(vLN.y)<.5){ float u=abs(vLN.x)>.5?vW.z:vW.x; vec2 q=vec2(u*9.,vW.y*8.); vec2 iq=floor(q),f=fract(q); al*=.7+.3*step(.12,f.y); float bl=step(.6,h21(iq+floor(uT*(1.+3.*h21(iq)))*.13)); float d=step(.3,f.x)*step(f.x,.62)*step(.35,f.y)*step(f.y,.62)*step(.55,h21(iq+2.)); vec3 lc=h21(iq+5.)>.86?vec3(1.,.35,.15):vec3(.25,.95,.8); o.rgb=lc*d*bl*.95; em=0.; al+=o.rgb*2.; if(d*bl>.5){ o=vec4(lc*.9,1.); return; } } else al*=.45; }
 else if(m==5){ if(vLN.z>.5||vLN.y>.5){ float v=h21(floor(vW.xy*22.)+floor(uT*14.)); float ln=step(.5,fract(vW.y*14.-uT*2.)); o=vec4(al*(.35+.4*v+.3*ln),1.); return; } }
 else if(m==7){ al*=step(.5,fract((vW.x+vW.y+vW.z)*2.2))*.85+.15; }
 else if(m==8){ o=vec4(al*em,1.); return; }
 else if(m==9){ float s=step(.5,fract((vL.y*2.1+vL.x+vL.z)*2.)); if(abs(vL.y)<.12) al=mix(al*.35,vec3(.8,.55,.12),s); else al*=.8+.3*step(.08,abs(fract(vL.y*4.)-.5)); }
 else if(m==11){ vec2 w=vW.xz; float a=ns(w*.55+uT*.35)+ns(w*1.3-uT*.5)*.5; n=normalize(vec3(a-ns((w+.3)*.55+uT*.35)-.35,1.,a-.75)); al=mix(vec3(.008,.02,.03),vec3(.03,.06,.075),smoothstep(.75,1.25,a)); wet=.8; }
 vec3 col=al*(uAmb*(.65+.45*n.y)+uFlash*vec3(.55,.68,.85)*(.35+.65*max(0.,dot(n,normalize(vec3(-.4,.8,.45))))));
 vec3 V=normalize(uEye-vW), P=vW+n*.03;
 for(int i=0;i<uNL;i++){ vec3 L=uLp[i].xyz-P; float d=length(L); if(d>uLp[i].w) continue; L/=d; float sp=1.;
  if(uLd[i].w>-1.5){ float k=dot(-L,uLd[i].xyz); sp=smoothstep(uLd[i].w,uLd[i].w+.07,k); if(sp<=0.) continue; sp*=.75+.5*smoothstep(uLd[i].w,1.,k); }
  float nl=max(dot(n,L),0.); if(nl<=0.) continue; float at=1.-d/uLp[i].w; at*=at; if(uLc[i].w>.5) at*=vis(uLp[i].xyz,P); if(at<=0.) continue;
  col+=al*uLc[i].rgb*nl*at*sp*2.6; if(wet>0.) col+=uLc[i].rgb*pow(max(dot(n,normalize(L+V)),0.),46.)*wet*at*sp*1.3; }
 if(m==1||m==6) for(int i=0;i<8;i++){ if(uRing[i].w<=0.) continue; float d=abs(length(vW.xz-uRing[i].xy)-uRing[i].z); col+=vec3(.5,.95,.9)*uRing[i].w*(smoothstep(.09,.0,d)+.18*smoothstep(uRing[i].z,uRing[i].z*.4,abs(length(vW.xz-uRing[i].xy)))*.0); }
 if(m==12){ float rm=pow(1.-max(dot(n,V),0.),2.5); col+=al*(.26+.3*max(n.y,0.))+rm*vec3(.1,.22,.26); }
 col+=al*em; float f=smoothstep(9.,24.,length(vW.xz-uPl.xz)); col=mix(col,uFog,f*.85);
 o=vec4(col,1.); }`;
  const LVS = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; out vec4 v; void main(){ v=aC; gl_Position=uVP*vec4(aP,1.); }`;
  const LFS = HEAD + `in vec4 v; out vec4 o; void main(){ o=vec4(v.rgb*v.a,1.); }`;
  const RVS = HEAD + `layout(location=0) in vec4 aR; uniform mat4 uVP; uniform vec3 uC; uniform float uT; out float v; void main(){ float e=float(gl_VertexID%2); vec3 b=aR.xyz*vec3(30.,13.,24.); b.y=mod(b.y-uT*(15.+6.*aR.w),13.); b.xz=mod(b.xz-uC.xz,vec2(30.,24.))+uC.xz-vec2(15.,12.); b+=vec3(.09,.62,.02)*e; v=(.10+.13*aR.w)*(1.-e*.7); gl_Position=uVP*vec4(b,1.); }`;
  const RFS = HEAD + `in float v; out vec4 o; void main(){ o=vec4(vec3(.62,.78,.86)*v,1.); }`;
  const QVS = HEAD + `out vec2 u; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.; u=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const BFS = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uS; uniform vec2 uD; uniform float uTh; void main(){ vec3 c=vec3(0.); float w[5]=float[5](.227,.194,.121,.054,.016); for(int i=-4;i<=4;i++) c+=texture(uS,u+uD*float(i)).rgb*w[abs(i)]; if(uTh>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uTh,uTh+.4,l); } o=vec4(c,1.); }`;
  const PFS = HEAD + `in vec2 u; out vec4 o; uniform sampler2D uS,uB; uniform vec2 uR; uniform float uT,uAl,uGl,uCalm,uDes; 
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 q=u, c=u-.5; q=.5+c*(1.+dot(c,c)*.035*uCalm); float gl=uGl*step(.72,h(vec2(floor(q.y*26.),floor(uT*17.)))); q.x+=gl*.06*(h(vec2(floor(uT*23.),floor(q.y*26.)))-.5);
 float ca=(.0008+.006*uGl+.0012*uAl)*uCalm; vec3 s=vec3(texture(uS,q+vec2(ca,0)).r,texture(uS,q).g,texture(uS,q-vec2(ca,0)).b); s+=texture(uB,q).rgb*.95;
 s=s*1.35; s=(s*(2.51*s+.03))/(s*(2.43*s+.59)+.14);
 float l=dot(s,vec3(.3,.59,.11)); s=mix(s,vec3(l),uDes); s+=vec3(.0,.012,.016)*(1.-l); s=mix(s,s*vec3(1.18,.78,.72)+vec3(.05,.0,.0)*(.6+.4*sin(uT*7.*uCalm)),uAl);
 vec2 px=floor(q*uR); s+=(mod(px.x+px.y*2.,4.)/4.-.375)*.018; s*=1.-.10*uCalm*step(.5,fract(q.y*uR.y*.5)); s+=(h(px+floor(uT*24.))-.5)*.03*uCalm;
 s*=1.-smoothstep(.35,.95,length(c*vec2(1.05,1.)))*.75; o=vec4(s,1.); }`;

  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return { p, u };
  }
  const main = prog(VS, FS), line = prog(LVS, LFS), rain = prog(RVS, RFS), blur = prog(QVS, BFS), post = prog(QVS, PFS);

  /* ---- meshes ---- */
  const box = [], cyl = [];
  for (const [n, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]])
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) box.push(...[0, 1, 2].map(i => (n[i] + a[i] * s + b[i] * t) / 2), ...n);
  for (let i = 0; i < 10; i++) { const a = i / 10 * NG.TAU, b = (i + 1) / 10 * NG.TAU, m = (a + b) / 2, A = [Math.cos(a) / 2, Math.sin(a) / 2], B = [Math.cos(b) / 2, Math.sin(b) / 2], n = [Math.cos(m), 0, Math.sin(m)];
    for (const v of [[A[0], -.5, A[1]], [A[0], .5, A[1]], [B[0], .5, B[1]], [A[0], -.5, A[1]], [B[0], .5, B[1]], [B[0], -.5, B[1]]]) cyl.push(...v, ...n);
    for (const v of [[0, .5, 0], [B[0], .5, B[1]], [A[0], .5, A[1]]]) cyl.push(...v, 0, 1, 0); }
  function mesh(data) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b, n: data.length / 6 }; }
  const M = { box: mesh(box), cyl: mesh(cyl) };
  function batch(kind, usage) {
    const vao = gl.createVertexArray(), ib = gl.createBuffer(); let arr = new Float32Array(STRIDE * 256), n = 0;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, M[kind].b);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    [[2, 4, 0], [3, 4, 4], [4, 4, 8], [5, 4, 12], [6, 2, 16]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, STRIDE * 4, o * 4); gl.vertexAttribDivisor(l, 1); });
    gl.bindVertexArray(null);
    return {
      clear() { n = 0; }, get n() { return n; },
      push(x, y, z, c0, c1, c2, r, g, b, e, m, q) {
        if ((n + 1) * STRIDE > arr.length) { const t = new Float32Array(arr.length * 2); t.set(arr); arr = t; }
        arr.set([c0[0], c1[0], c2[0], x, c0[1], c1[1], c2[1], y, c0[2], c1[2], c2[2], z, r, g, b, e, m, q], n++ * STRIDE);
      },
      upload() { gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, arr.subarray(0, n * STRIDE), usage); },
      draw() { if (!n) return; gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, M[kind].n, n); },
    };
  }
  const set = (u) => ({ box: batch('box', u), cyl: batch('cyl', u) });
  const stat = set(gl.STATIC_DRAW), dyn = set(gl.DYNAMIC_DRAW), xray = set(gl.DYNAMIC_DRAW);
  /* axis-aligned or yawed prism */
  const add = (S, k, x, y, z, sx, sy, sz, col, { yaw = 0, e = 0, m = 0, q = 0 } = {}) => {
    const c = Math.cos(yaw), s = Math.sin(yaw); S[k].push(x, y, z, [c * sx, 0, s * sx], [0, sy, 0], [-s * sz, 0, c * sz], col[0], col[1], col[2], e, m, q);
  };
  /* a jointed part: pivot in the actor's local frame (forward, up, right), pitched, box hanging off it */
  const limb = (S, k, A, f, u, r, sf, su, sr, col, { pitch = 0, oy = 0, of = 0, e = 0, m = 0, q = 0 } = {}) => {
    const c = Math.cos(A.a), s = Math.sin(A.a), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const F = f + of * cp - oy * sp, U = u + of * sp + oy * cp;
    S[k].push(A.x + c * F - s * r, (A.y || 0) + U, A.z + s * F + c * r, [c * cp * sf, sp * sf, s * cp * sf], [-c * sp * su, cp * su, -s * sp * su], [-s * sr, 0, c * sr], col[0], col[1], col[2], e, m, q);
  };

  const lb = gl.createBuffer(), lvao = gl.createVertexArray(); gl.bindVertexArray(lvao); gl.bindBuffer(gl.ARRAY_BUFFER, lb);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  const RN = 900, rb = gl.createBuffer(), rvao = gl.createVertexArray(); { const d = []; for (let i = 0; i < RN; i++) { const v = [Math.random(), Math.random(), Math.random(), Math.random()]; d.push(...v, ...v); } gl.bindVertexArray(rvao); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); }
  const qvao = gl.createVertexArray();
  gl.bindVertexArray(null);

  const tex = (w, h, data, filt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const cast = tex(1, 1, new Uint8Array([20, 40, 30, 255]), gl.LINEAR);
  if (NG.CAST) { const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, cast); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }; im.src = NG.CAST; }
  let occ = null, size = [1, 1], RT = null;
  function targets() {
    const lines = (NG.settings?.crisp ? 900 : 432) * (NG.res || 1), k = Math.min(1, lines / Math.max(1, canvas.height)), w = Math.max(2, Math.round(canvas.width * k)), h = Math.max(2, Math.round(canvas.height * k));
    if (RT && RT.w === w && RT.h === h) return RT;
    if (RT) { for (const f of [RT.a, RT.b, RT.c]) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); } gl.deleteRenderbuffer(RT.z); }
    const fb = (W, H2, z) => { const t = tex(W, H2, null, gl.LINEAR), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (z) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); return { t, f, w: W, h: H2 }; };
    const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2);
    return RT = { w, h, z, a: fb(w, h, z), b: fb(bw, bh), c: fb(bw, bh) };
  }
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  function camera(eye, at, fov, asp) {
    const n = (v) => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const f = n([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]), s = n(x3(f, [0, 1, 0])), u = x3(s, f), t = 1 / Math.tan(fov / 2), N = .3, F = 90;
    return mul(new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (F + N) / (N - F), -1, 0, 0, 2 * F * N / (N - F), 0]), new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dt(s, eye), -dt(u, eye), dt(f, eye), 1]));
  }
  const api = {
    gl, stat, dyn, xray, add, limb, lines: [], tris: [], vp: null,
    clearStatic() { stat.box.clear(); stat.cyl.clear(); }, uploadStatic() { stat.box.upload(); stat.cyl.upload(); },
    setOcc(W, H, hgt) { size = [W, H]; if (occ) gl.deleteTexture(occ); const d = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) d[i * 4] = Math.round(hgt[i] / 4 * 255); occ = tex(W, H, d, gl.NEAREST); },
    project(x, y, z) { const m = api.vp; if (!m) return null; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < .1) return null; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * canvas.clientWidth, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * canvas.clientHeight]; },
    render(F) {
      const rt = targets(), asp = canvas.width / canvas.height; api.vp = camera(F.eye, F.at, F.fov, asp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.a.f); gl.viewport(0, 0, rt.w, rt.h); gl.clearColor(...F.fog, 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      for (const s of [dyn, xray]) { s.box.upload(); s.cyl.upload(); }
      const u = main.u; gl.useProgram(main.p); gl.uniformMatrix4fv(u.uVP, false, api.vp);
      const ls = F.lights.sort((a, b) => b.pri - a.pri || a.d - b.d).slice(0, MAXL), P = new Float32Array(MAXL * 4), D = new Float32Array(MAXL * 4), C = new Float32Array(MAXL * 4);
      ls.forEach((l, i) => { P.set([l.x, l.y, l.z, l.r], i * 4); D.set(l.dir ? [...l.dir, l.cos] : [0, -1, 0, -2], i * 4); C.set([...l.c, l.noShadow ? 0 : 1], i * 4); });
      gl.uniform4fv(u.uLp, P); gl.uniform4fv(u.uLd, D); gl.uniform4fv(u.uLc, C); gl.uniform1i(u.uNL, ls.length);
      const R = new Float32Array(32); F.rings.slice(-8).forEach((r, i) => R.set([r.x, r.z, r.r, r.a], i * 4)); gl.uniform4fv(u.uRing, R);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, occ); gl.uniform1i(u.uOcc, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cast); gl.uniform1i(u.uCast, 1);
      gl.uniform3fv(u.uAmb, F.amb); gl.uniform3fv(u.uFog, F.fog); gl.uniform3fv(u.uEye, F.eye); gl.uniform3fv(u.uPl, F.focus); gl.uniform2fv(u.uSize, size); gl.uniform2f(u.uRes, rt.w, rt.h);
      const ps = api.project(F.focus[0], .8, F.focus[2]) || [0, 0]; gl.uniform2f(u.uPs, ps[0] / canvas.clientWidth * rt.w, (1 - ps[1] / canvas.clientHeight) * rt.h);
      gl.uniform1f(u.uT, F.t % 600); gl.uniform1f(u.uWet, F.wet); gl.uniform1f(u.uFlash, F.flash); gl.uniform1f(u.uCut, F.cut ? 1 : 0); gl.uniform1f(u.uFlat, 0);
      stat.box.draw(); stat.cyl.draw();
      /* silhouettes test against the building only, then the living are drawn over them */
      if (xray.box.n) { gl.uniform1f(u.uFlat, 1); gl.uniform4f(u.uFlatC, .1, .5, .47, 1); gl.depthFunc(gl.GREATER); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); xray.box.draw(); xray.cyl.draw(); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); gl.uniform1f(u.uFlat, 0); }
      dyn.box.draw(); dyn.cyl.draw();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      gl.useProgram(line.p); gl.uniformMatrix4fv(line.u.uVP, false, api.vp); gl.bindVertexArray(lvao); gl.bindBuffer(gl.ARRAY_BUFFER, lb);
      if (api.tris.length) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(api.tris), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, api.tris.length / 7); }
      if (api.lines.length) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(api.lines), gl.DYNAMIC_DRAW); gl.drawArrays(gl.LINES, 0, api.lines.length / 7); }
      if (F.rain) { gl.useProgram(rain.p); gl.uniformMatrix4fv(rain.u.uVP, false, api.vp); gl.uniform3fv(rain.u.uC, F.at); gl.uniform1f(rain.u.uT, F.t % 600); gl.bindVertexArray(rvao); gl.drawArrays(gl.LINES, 0, RN * 2); }
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(qvao); gl.activeTexture(gl.TEXTURE0);
      gl.useProgram(blur.p); gl.uniform1i(blur.u.uS, 0); gl.viewport(0, 0, rt.b.w, rt.b.h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.b.f); gl.bindTexture(gl.TEXTURE_2D, rt.a.t); gl.uniform2f(blur.u.uD, 1.2 / rt.b.w, 0); gl.uniform1f(blur.u.uTh, .5); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.c.f); gl.bindTexture(gl.TEXTURE_2D, rt.b.t); gl.uniform2f(blur.u.uD, 0, 1.2 / rt.b.h); gl.uniform1f(blur.u.uTh, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(post.p);
      gl.bindTexture(gl.TEXTURE_2D, rt.a.t); gl.uniform1i(post.u.uS, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rt.c.t); gl.uniform1i(post.u.uB, 1);
      gl.uniform2f(post.u.uR, rt.w, rt.h); gl.uniform1f(post.u.uT, F.t % 600); gl.uniform1f(post.u.uAl, F.alert); gl.uniform1f(post.u.uGl, F.glitch); gl.uniform1f(post.u.uCalm, F.still ? 0 : 1); gl.uniform1f(post.u.uDes, F.desat || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); api.lines.length = 0; api.tris.length = 0;
    },
  };
  return api;
};
