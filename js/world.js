// Scene renderer on top of Gfx: pre-rendered street with relighting, normal-mapped sprites, persistent blood layer.
(function (G) {
const D = 62, CP = Math.cos(Math.PI / 5), SP = Math.sin(Math.PI / 5), Y0 = 1.2, VW = 30, VH = 16.875, NB = 12;
const proj = (x, y, z, o) => { const d = D + (y - Y0) * CP - z * SP, k = D / d; o.x = x * k; o.y = ((y - Y0) * SP + z * CP) * k; o.k = k; return o; };
const unproj = (sx, sy) => { const y = sy * D / (D * SP - sy * CP); return { x: sx * (D + y * CP) / D, y: y + Y0 }; };
const COMMON = `
uniform sampler2D gT;uniform vec3 fogC;uniform float fogK;
float hgt(vec2 u){float v=texture(gT,vec2(u.x,(3.-u.y)/3.-.00001)).r;return v*v*8.;}   // u.y up, planes stacked top-down
float wy(vec2 p,float h){return (p.y*(D-h*SP)-D*h*CP)/(D*SP-p.y*CP);}                       // world depth of a pixel (relative to Y0)
float fog(float y){return fogK*smoothstep(-14.,20.,y);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
const DEF = `const float D=${D}.,CP=${CP.toFixed(6)},SP=${SP.toFixed(6)};const vec2 VV=vec2(${VW}.,${VH});
const float WK=1.5;                                                                         // the wide picture covers this much more than the playing field
float dim(vec2 u){vec2 q=max(abs(u-.5)-.5,0.)*VV,e=abs(u-.5)*2./WK;return exp(-dot(q,q)*.012)*(1.-smoothstep(.86,.995,e.x))*(1.-smoothstep(.66,.98,e.y));}`;
const VS_BG = `#version 300 es
uniform vec4 cam;out vec2 p;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);p=(q-.5)*cam.zw+cam.xy;gl_Position=vec4(q*2.-1.,0,1);}`;
const FS_BG = `#version 300 es
precision highp float;in vec2 p;out vec4 o;${DEF}
uniform sampler2D aT,sT,lT,dT,wT;uniform vec3 amb,sun,lamp,sdir;uniform vec4 L[${NB}];uniform vec3 LC[${NB}];uniform float time,wet,cloud,snow,bolt,leaf;${COMMON}
void main(){vec2 u=p/VV+.5;float eg=dim(u);if(eg<.004){o=vec4(0,0,0,1);return;}vec2 iu=step(abs(u-.5),vec2(.5));float ins=iu.x*iu.y;vec2 uo=(u-.5)/WK+.5,ee=abs(u-.5)*2.;float wb=smoothstep(.93,1.,max(ee.x,ee.y));u=clamp(u,.002,.998);
 vec2 t=vec2(u.x,1.-u.y);vec3 A=texture(aT,t).rgb,S=texture(sT,t).rgb,E=texture(lT,t).rgb;if(wb>0.){float w=clamp(1.-uo.y,.002,.998)/3.;A=mix(A,texture(wT,vec2(uo.x,w)).rgb,wb);S=mix(S,texture(wT,vec2(uo.x,w+1./3.)).rgb,wb);E=mix(E,texture(wT,vec2(uo.x,w+2./3.)).rgb,wb);}A=pow(A,vec3(2.2));S=pow(S,vec3(2.2))*2.;E=pow(E,vec3(2.2))*3.;
 vec2 n2=vec2(texture(gT,vec2(t.x,t.y/3.)).r,texture(gT,vec2(t.x,(t.y+1.)/3.)).r)*2.-1.;float h=hgt(u)*ins;n2*=1.-wb;float y=wy(p,h),dd=D+y*CP-h*SP,x=p.x*dd/D;
 vec3 N=vec3(n2,sqrt(max(0.,1.-dot(n2,n2))));if(n2.y<-.55&&h>.05)N.z*=.4;vec3 P=vec3(x,y+${Y0},h);
 vec4 d=texture(dT,u);float g=1.-smoothstep(.12,.5,h);d*=g*ins;float keep=1.-d.a;vec3 alb=A*keep+d.rgb*d.rgb*1.2;
 float cl=1.-cloud*.30;
 if(leaf>0.){vec2 w=vec2(sin(time*.9+P.x*.3),cos(time*.7+P.y*.4))*.10+vec2(sin(time*2.3+P.y),0.)*.035;float m=smoothstep(.55,.72,ns(P.xy*.13+7.)),q=ns(P.xy*2.6+w*2.6)*.6+ns(P.xy*5.5+w*7.)*.4;cl*=1.-leaf*m*.34*(1.-smoothstep(.42,.58,q));}
 float up=smoothstep(.5,.9,N.z);if(snow>0.){float q=smoothstep(.35,.7,ns(P.xy*1.7)*.5+ns(P.xy*.5)*.5+snow*.45-.2)*up*snow*(1.-wb*.75);alb=mix(alb,vec3(.62,.66,.74),q*keep*.8);}
 float k=(dot(A,vec3(.33))+.012);vec3 rs=S/k;vec3 c=alb*amb+(d.a>.01?mix(S,alb*rs,d.a):S)*sun*cl+(d.a>.01?mix(E,alb*E/k,d.a):E)*lamp;
 float pud=wet*up*smoothstep(.50,.62,ns(P.xy*.55+3.)*.65+ns(P.xy*1.9)*.35)*g*(1.-wb*.75);float gl=max(d.a*smoothstep(.0,.10,d.r*.75-d.g-d.b)*.7,pud);alb*=1.-pud*.4;c*=1.-pud*.35;
 vec3 V=vec3(0,-CP,SP);vec2 rp=vec2(ns(P.xy*9.+time*2.)-.5,ns(P.yx*9.-time*2.)-.5)*(.05+.10*wet);vec3 Ng=normalize(vec3(rp,1.));
 if(gl>.02){vec3 R=reflect(-V,Ng);c+=gl*(sun*pow(max(0.,dot(R,sdir)),60.)*.4*cl+amb*mix(.03,.12,step(d.a,.1))+lamp*.02);}
 vec3 pl=vec3(0),ps=vec3(0);for(int i=0;i<${NB};i++){if(L[i].w<=0.)continue;vec3 v=L[i].xyz-P;float r2=dot(v,v);vec3 l=v*inversesqrt(r2+1e-4);float f=1./(1.+r2*.16)*smoothstep(L[i].w*L[i].w,0.,r2);float nl=max(0.,dot(N,l))*.85+.12;pl+=LC[i]*f*nl;if(gl>.02){vec3 H=normalize(l+V);ps+=gl*LC[i]*f*pow(max(0.,dot(Ng,H)),90.)*1.6;}}
 float pm=max(pl.r,max(pl.g,pl.b));c+=alb*2.1*pl/(1.+.30*pm)+ps/(1.+1.1*max(ps.r,max(ps.g,ps.b)));
 c+=alb*bolt*vec3(.75,.85,1.2)*(.35+.65*max(0.,dot(N,normalize(vec3(.3,-.3,.8)))));
 c=mix(c,fogC,fog(y)*(.95+.10*sin(x*.21+y*.13+sin(time*.21))*sin(y*.19-h*.3+cos(time*.17))));o=vec4(c*eg,1);}`;
const VS_ENT = `#version 300 es
layout(location=0) in vec2 a;layout(location=1) in vec2 uv;layout(location=2) in vec4 col;layout(location=3) in vec3 lc;layout(location=4) in vec3 ld;layout(location=5) in vec4 mi;
uniform vec4 cam;out vec2 p,vU;out vec4 vC;out vec3 vL,vD;out vec4 vM;void main(){p=a;vU=uv;vC=col;vL=lc;vD=ld;vM=mi;gl_Position=vec4((a-cam.xy)*cam.zw,0,1);}`;
const FS_ENT = `#version 300 es
precision highp float;in vec2 p,vU;in vec4 vC;in vec3 vL,vD;in vec4 vM;out vec4 o;${DEF}
uniform sampler2D cT,nT;uniform vec3 amb,sun,sdc;uniform float bolt;${COMMON}
void main(){vec4 t=texture(cT,vU);if(t.a<.01)discard;vec2 u=p/VV+.5;float eg=dim(u),h=(abs(u.x-.5)>.5||abs(u.y-.5)>.5)?0.:hgt(u);float oc=1.;if(h>.14){float y=wy(p,h);oc=smoothstep(-.45,-.15,y-vM.x);if(oc<=0.)discard;}
 if(vM.y==0.){o=vec4(0,0,0,t.a*vC.a*oc);return;}                                    // shadow
 vec3 n=texture(nT,vU).rgb;vec2 q=n.rg*2.-1.;q.x*=vM.y;vec3 N=vec3(q,sqrt(max(0.,1.-dot(q,q))));vec3 c=pow(t.rgb/1.,vec3(2.2))*vC.rgb;
 float s=max(0.,dot(N,sdc));vec3 l=amb*(.72+.35*N.y)+sun*(s*1.5+.06);float f=max(0.,dot(N,vD))*1.35+.22;l+=vL*f;l+=bolt*vec3(.75,.85,1.2)*(.4+.6*max(0.,N.y));
 vec3 H=normalize(sdc+vec3(0,0,1));l+=sun*pow(max(0.,dot(N,H)),26.)*.35;
 vec3 r=c*l+c*n.b*3.2+vM.z*vec3(1.,.35,.08)*(.35+pow(1.-N.z,2.));float lm=dot(t.rgb,vec3(.33));vec2 tp=vU*vec2(textureSize(cT,0))*1.;float nq=sin(tp.x*.21+sin(tp.y*.13)*2.1)*sin(tp.y*.19+sin(tp.x*.11+1.7)*2.3);if(vM.w<-1.){float ch=min(1.,-1.-vM.w),bl=smoothstep(-.5,.45,nq+ch*1.1-.55),em=smoothstep(.0,.10,nq+ch*1.1-.62)*smoothstep(.26,.12,nq+ch*1.1-.62);r=mix(r,r*vec3(.20,.17,.155)+vec3(.010,.009,.008)*l,ch*bl*.95)+em*ch*smoothstep(.25,.8,sin(tp.x*1.15+nq*4.)*sin(tp.y*.95+nq*3.))*vec3(1.9,.42,.05)*.8;}else if(vM.w<0.){float f=-vM.w,m=clamp(smoothstep(1.15-f*1.1,1.65-f*.95,N.y*.40+.55+lm*.35+nq*.28),0.,1.)*.80+f*.16;vec3 ic=vec3(.46,.62,.80)*(.35+1.5*lm+.18*nq);r=mix(r,ic*l,min(m,.86))+f*pow(max(0.,1.-N.z),2.)*vec3(.05,.10,.16)*l+f*step(.93,nq)*l*.35;}r=mix(r,vec3(1.,.95,.9)*(.3+dot(c,vec3(1))),max(0.,vM.w));r=mix(r,fogC,fog(vM.x))*eg;o=vec4(r*t.a,t.a)*vC.a*oc;}`;
const VS_SPL = `#version 300 es
layout(location=0) in vec2 a;layout(location=1) in vec2 uv;layout(location=2) in vec4 col;layout(location=3) in vec2 fx;out vec2 vU;out vec4 vC;out vec2 vF;void main(){vU=uv*2.-1.;vC=col;vF=fx;gl_Position=vec4(a/vec2(${VW / 2}.,${VH / 2}),0,1);}`;
const FS_SPL = `#version 300 es
precision highp float;in vec2 vU;in vec4 vC;in vec2 vF;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vU),a=atan(vU.y,vU.x);float s=vF.x;if(vF.y>.5){float k=smoothstep(1.,.15,r+(.35*n(vU*5.+s)-.15));float g=.55+.45*n(vU*14.+s);o=vec4(vC.rgb*g,1.)*k*vC.a;return;}
 float ray=n(vec2(a*2.4+s,s))*.5+n(vec2(a*7.+s*3.,s))*.5;float e=.28+.55*ray*ray*1.6+.12*n(vU*6.+s);float k=1.-smoothstep(e-.05,e+.02,r);
 vec2 c=vU*7.+s;vec2 ci=floor(c);float dr=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 q=ci+vec2(x,y);vec2 q2=q+vec2(h(q),h(q+7.));float z=.42*h(q+3.)*smoothstep(1.,.35,length((q2-s)/7.));dr=max(dr,1.-smoothstep(z*.75,z,length(c-q2)));}
 k=max(k,dr*step(r,.97));float tn=.55+.45*n(vU*9.+s);k*=vC.a;o=vec4(vC.rgb*tn*k,k);}`;
const VS_BAKE = `#version 300 es
layout(location=0) in vec2 a;layout(location=1) in vec2 uv;out vec2 vU;void main(){vU=uv;gl_Position=vec4(a/vec2(${VW / 2}.,${VH / 2}),0,1);}`;
const FS_BAKE = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D cT;uniform float k;uniform vec3 tc;void main(){vec4 t=texture(cT,vU);o=vec4(t.rgb*tc*t.a,t.a)*k;}`;
class World extends G.Gfx {
  constructor(cv) {
    super(cv); for (const [k, v, f] of [['bg', VS_BG, FS_BG], ['ent', VS_ENT, FS_ENT], ['spl', VS_SPL, FS_SPL], ['bake', VS_BAKE, FS_BAKE]]) this.P[k] = this.prog(v, f);
    this.eb = new Float32Array(18 * 6 * 700); this.en = 0; this.eva = this.vao([2, 2, 4, 3, 3, 4]); this.pb = new Float32Array(10 * 6 * 400); this.pn = 0; this.pva = this.vao([2, 2, 4, 2]); this.kb = this.vao([2, 2]);
    this.sh = {}; this.maxTex = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE); this.nightK = 0; this.bolt = 0; this.wet = 0; this.snow = 0; this.cloud = 0; this.fogC = [.5, .5, .5]; this.fogK = 0; this.sunI = [1, 1, 1]; this.ambI = [1, 1, 1]; this.lampI = [0, 0, 0]; this.pl = []; this.lamps = [];
    const s = [-.64, -.38, .60], l = Math.hypot(...s); this.sd = s.map(v => v / l); this.sdc = [this.sd[0], this.sd[1] * SP + this.sd[2] * CP, -this.sd[1] * CP + this.sd[2] * SP]; this.dec = null; this.map = null;
  }
  // the browser's own shrinking spoils transparency here and there, so the graphics chip does it
  img(im, mip, k = 1, w = 0) { if (!(k < 1)) return this.img1(im, mip); const gl = this.gl, W = im.width, H = im.height, t = this.img1(im), T = this.target(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k))), P = this.P.small; gl.viewport(0, 0, T.w, T.h); gl.disable(gl.BLEND); gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u.tex, 0); gl.uniform2f(P.u.px, 1 / (3 * T.w), 1 / (3 * T.h)); gl.uniform1f(P.u.w, w); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(T.b); gl.deleteTexture(t); gl.bindTexture(gl.TEXTURE_2D, T.t); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); } return T.t; }
  img1(im, mip) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); im.close && im.close(); return t; }
  setMap(m, lamps) { const gl = this.gl; if (this.map) for (const k in this.map) gl.deleteTexture(this.map[k]); this.map = {}; for (const k in m) this.map[k] = this.img(m[k]); this.lamps = lamps; this.clearDecals(); }
  addSheet(k, js, c, n) { this.sh[k] = { ...js, ct: this.img(c, 1, MEM.k, 1), nt: this.img(n, 1, /^[cv]_/.test(k) && MEM.t ? Math.min(.7, MEM.k * 1.4) : MEM.k) }; }
  dropSheet(k) { const s = this.sh[k]; if (s) { this.gl.deleteTexture(s.ct); this.gl.deleteTexture(s.nt); delete this.sh[k]; } }
  clearDecals() { const gl = this.gl; if (!this.dec) this.dec = this.target(this.decW || 1536, Math.round((this.decW || 1536) * 9 / 16)); gl.bindFramebuffer(gl.FRAMEBUFFER, this.dec.b); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.pn = 0; }
  fadeDecals(k) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.dec.b); gl.viewport(0, 0, this.dec.w, this.dec.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_ALPHA); const P = this.P.plane; gl.useProgram(P.p); gl.bindVertexArray(this.empty); gl.uniform4f(P.u.r, 0, 0, .5, .5); if (!this.one) { this.one = gl.createTexture(); } gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.one); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([k * 255, k * 255, k * 255, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.uniform1i(P.u.tex, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  // ground splat: world x,y, half size, colour, type 0 splash 1 soot; an/st stretch it along a heading
  splat(x, y, r, c, a = 1, ty = 0, an = 0, st = 1) {
    if (this.pn >= 2390) return; const C = Math.cos(an), S = Math.sin(an), b = this.pb; let o = this.pn * 10; const sd = Math.random() * 40, q = {}; const X = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [u, v] of X) { const lx = u * r * st, ly = v * r; proj(x + lx * C - ly * S, y + lx * S + ly * C, 0, q); b[o++] = q.x; b[o++] = q.y; b[o++] = u * .5 + .5; b[o++] = v * .5 + .5; b[o++] = c[0]; b[o++] = c[1]; b[o++] = c[2]; b[o++] = a; b[o++] = sd; b[o++] = ty; } this.pn += 6;
  }
  paint() { if (!this.pn) return; const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.dec.b); gl.viewport(0, 0, this.dec.w, this.dec.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(this.P.spl.p); gl.bindVertexArray(this.pva.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.pva.b); gl.bufferData(gl.ARRAY_BUFFER, this.pb.subarray(0, this.pn * 10), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, this.pn); this.pn = 0; }
  corners(S, F, x, y, z, sc, flip) { const q = (this.pj || proj)(x, y, z, {}), k = q.k * sc / S.ppm, l = (flip ? -(F[2] - F[4]) : -F[4]) * k, t = F[5] * k; return [q.x + l, q.y + t - F[3] * k, q.x + l + F[2] * k, q.y + t]; }
  // burn a sprite into the ground layer for good (corpses, gore)
  bake(sk, fk, x, y, z, sc, flip, k = 1, tc = null) { const S = this.sh[sk], F = S && S.f[fk]; if (!F) return; this.paint(); const gl = this.gl, [a, b, c, d] = this.corners(S, F, x, y, z, sc, flip); let u0 = F[0] / S.w, u1 = (F[0] + F[2]) / S.w; if (flip) [u0, u1] = [u1, u0]; const v0 = F[1] / S.h, v1 = (F[1] + F[3]) / S.h; gl.bindFramebuffer(gl.FRAMEBUFFER, this.dec.b); gl.viewport(0, 0, this.dec.w, this.dec.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(this.P.bake.p); gl.uniform1i(this.P.bake.u.cT, 0); gl.uniform1f(this.P.bake.u.k, k); tc = tc || [1, 1, 1]; gl.uniform3f(this.P.bake.u.tc, Math.sqrt(Math.min(1, tc[0])), Math.sqrt(Math.min(1, tc[1])), Math.sqrt(Math.min(1, tc[2]))); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.ct); gl.bindVertexArray(this.kb.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.kb.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([a, b, u0, v1, c, b, u1, v1, c, d, u1, v0, a, b, u0, v1, c, d, u1, v0, a, d, u0, v0]), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  drawBg(time) {
    const gl = this.gl, P = this.P.bg, c = this.cam, M = this.map; this.paint(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.b); gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND); gl.useProgram(P.p); [['aT', M.a], ['sT', M.s], ['lT', M.l], ['gT', M.g], ['dT', this.dec.t], ['wT', M.w]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[n], i); });
    const L = new Float32Array(NB * 4), C = new Float32Array(NB * 3); this.pl.sort((a, b) => b.i * b.r - a.i * a.r); this.pl.slice(0, NB).forEach((l, i) => { L.set([l.x, l.y, l.z, l.r], i * 4); C.set(l.c.map(v => v * l.i), i * 3); }); gl.uniform4fv(P.u.L, L); gl.uniform3fv(P.u.LC, C);
    gl.uniform4f(P.u.cam, c.x, c.y, c.w, c.h); gl.uniform3f(P.u.amb, ...this.ambI); gl.uniform3f(P.u.sun, ...this.sunI); gl.uniform3f(P.u.lamp, ...this.lampI); gl.uniform3f(P.u.sdir, ...this.sd); gl.uniform1f(P.u.time, time % 500); gl.uniform1f(P.u.wet, this.wet); gl.uniform1f(P.u.cloud, this.cloud); gl.uniform1f(P.u.snow, this.snow); gl.uniform1f(P.u.leaf, this.leaf || 0); gl.uniform1f(P.u.bolt, this.bolt); gl.uniform3f(P.u.fogC, ...this.fogC); gl.uniform1f(P.u.fogK, this.fogK);
    gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // summed light on something standing at x,y,z: colour + dominant direction in camera space
  light(x, y, z, o) {
    let r = 0, g = 0, b = 0, dx = 0, dy = 0, dz = 0; const X = this.cax, add = (l, i) => { const vx = l.x - x, vy = l.y - y, vz = l.z - z, d2 = vx * vx + vy * vy + vz * vz; if (d2 > l.r * l.r) return; const f = i / (1 + d2 * .16) * (1 - d2 / (l.r * l.r)), q = f / Math.sqrt(d2 + .05); r += l.c[0] * f; g += l.c[1] * f; b += l.c[2] * f; if (X) { dx += (vx * X.r[0] + vy * X.r[1]) * q; dy += (vx * X.u[0] + vy * X.u[1] + vz * X.u[2]) * q; dz -= (vx * X.f[0] + vy * X.f[1] + vz * X.f[2]) * q; return; } dx += vx * q; dy += (vy * SP + vz * CP) * q; dz += (-vy * CP + vz * SP) * q; };
    for (const l of this.pl) add(l, l.i); const li = this.lampI[0]; if (li > .02) for (const l of this.lamps) add(l, l.i * li); const n = Math.hypot(dx, dy, dz) || 1, m = 1 / (1 + .30 * Math.max(r, g, b)); o[0] = r * m; o[1] = g * m; o[2] = b * m; o[3] = dx / n; o[4] = dy / n; o[5] = dz / n; return o;
  }
  flushEnt() {
    if (!this.en) return; const gl = this.gl, C = this.cine, P = C ? this.P.cent : this.P.ent, c = this.cam, S = this.es; gl.useProgram(P.p); gl.uniform4f(P.u.cam, c.x, c.y, 2 / c.w, 2 / c.h); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, C ? C.g : this.map.g); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.nt); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.ct); gl.uniform1i(P.u.cT, 0); gl.uniform1i(P.u.nT, 1); gl.uniform1i(P.u.gT, 2); gl.uniform3f(P.u.amb, ...this.ambI); gl.uniform3f(P.u.sun, ...this.sunI); gl.uniform3f(P.u.sdc, ...(C ? C.sdc : this.sdc)); gl.uniform1f(P.u.bolt, this.bolt); gl.uniform3f(P.u.fogC, ...this.fogC); gl.uniform1f(P.u.fogK, this.fogK);
    gl.bindVertexArray(this.eva.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.eva.b); gl.bufferData(gl.ARRAY_BUFFER, this.eb.subarray(0, this.en * 18), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, this.en); this.en = 0; this.cur = null; this.curTex = null;
  }
  flush() { this.flushEnt(); super.flush(); }
  book(...a) { this.flushEnt(); super.book(...a); }
  bookq(...a) { this.flushEnt(); super.bookq(...a); }
  quad(...a) { this.flushEnt(); super.quad(...a); }
  ent(sk, fk, x, y, z, sc, flip, o) {
    const S = this.sh[sk], F = S && S.f[fk]; if (!F) return; if (this.sn || this.bn) super.flush(); if (this.es !== S || this.en > 4190) { this.flushEnt(); this.es = S; }
    const [a, b, c, d0] = this.corners(S, F, x, y, z, sc, flip), d = b + (d0 - b) * (o.sq || 1), L = o.L || this._L || (this._L = [0, 0, 0, 0, 0, 1]); if (!o.L) this.light(x, y, z + .8 * sc, L); let u0 = F[0] / S.w, u1 = (F[0] + F[2]) / S.w; if (flip) [u0, u1] = [u1, u0]; const v0 = F[1] / S.h, v1 = (F[1] + F[3]) / S.h, t = o.t || [1, 1, 1], al = o.a === undefined ? 1 : o.a, m = [(o.fy === undefined ? y : o.fy) - Y0, flip ? -1 : 1, o.glow || 0, o.fl || 0]; const le = (o.lean || 0) * (d - b), Z = [[a, b, u0, v1], [c, b, u1, v1], [c + le, d, u1, v0], [a + le, d, u0, v0]]; if (o.rot) { const k = (c - a) / F[2], X = a + (flip ? F[2] - F[4] : F[4]) * k, Y = d0 - F[5] * k, cs = Math.cos(o.rot), sn = Math.sin(o.rot); for (const p of Z) { const e = p[0] - X, f = p[1] - Y; p[0] = X + e * cs - f * sn; p[1] = Y + e * sn + f * cs; } } this.put(Z, t, al, L, m);
  }
  put(Q, t, al, L, m) { const B = this.eb; let q = this.en * 18; for (const i of [0, 1, 2, 0, 2, 3]) { const p = Q[i]; B[q++] = p[0]; B[q++] = p[1]; B[q++] = p[2]; B[q++] = p[3]; B[q++] = t[0]; B[q++] = t[1]; B[q++] = t[2]; B[q++] = al; for (let j = 0; j < 6; j++) B[q++] = L[j]; B[q++] = m[0]; B[q++] = m[1]; B[q++] = m[2]; B[q++] = m[3]; } this.en += 6; }
  // the same frame laid on the ground, sheared away from the sun
  shadow(sk, fk, x, y, z, sc, flip, a) {
    const S = this.sh[sk], F = S && S.f[fk]; if (!F || a < .02) return; if (this.sn || this.bn) super.flush(); if (this.es !== S || this.en > 4190) { this.flushEnt(); this.es = S; }
    const k = sc / S.ppm, l = (flip ? -(F[2] - F[4]) : -F[4]) * k, r = l + F[2] * k, top = F[5] * k / CP, bot = (F[5] - F[3]) * k, hx = -this.sd[0] / this.sd[2], hy = -this.sd[1] / this.sd[2], q = {}, zs = z * 1; const pt = (X, h) => { const H = Math.max(0, h) + zs; proj(x + X + hx * H, y + (h < 0 ? h / SP : 0) + hy * H, 0, q); return [q.x, q.y]; };
    let u0 = F[0] / S.w, u1 = (F[0] + F[2]) / S.w; if (flip) [u0, u1] = [u1, u0]; const v0 = F[1] / S.h, v1 = (F[1] + F[3]) / S.h, A = pt(l, bot), B = pt(r, bot), C = pt(r, top), E = pt(l, top); this.put([[...A, u0, v1], [...B, u1, v1], [...C, u1, v0], [...E, u0, v0]], [0, 0, 0], a, [0, 0, 0, 0, 0, 1], [y - Y0 + .3, 0, 0, 0]);
  }
}
G.WDEF = { def: DEF, fn: COMMON.slice(COMMON.indexOf('float hgt'), COMMON.indexOf('float fog(')) };
Object.assign(G, { World, VS_ENT, NB, SHN: COMMON.slice(COMMON.indexOf('float h1')), proj, unproj, VW, VH, Y0 });
})(globalThis);
