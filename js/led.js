// A lit LED board over one shop in some neighbourhoods. The name stays the same, now and then in Persian letters; the colours and the light dance are drawn by lot every time.
(function (G) {
const TEXT = ['AIDIN', 'آیدین'], FA = .25; // the second one a quarter of the time
// Always there on the giant's level, by lot on the others: half of all the levels.
// neighbourhood: [middle of the shop, front of its fascia, board width]
const AT = { 0: [-2.3, 11.88, 3.9], 1: [1.1, 12.08, 3.9], 2: [9.6, 12.22, 4.1], 4: [-3.1, 12.18, 3.9], 5: [10.4, 12.22, 4.1], 8: [4.4, 10.48, 4.0], 3: [9.7, 12.22, 4.1], 6: [-3.05, 12.1, 2.15], 7: [7.2, 12.55, 3.2], 9: [12.72, 12.65, 2.15] }, Z0 = 2.46, Z1 = 3.26, NY = 22, R = Math.random, MO = [0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 7], CO = [0, 0, 0, 0, 0, 1, 1, 2, 3], PAL = [[1, .05, .04], [1, .05, .04], [.08, 1, .16], [.08, 1, .16], [1, 1, 1], [1, 1, 1], [.12, .35, 1], [1, .75, .06], [.85, .12, 1], [.08, .9, 1], [1, .38, .03]], pick = a => a[R() * a.length | 0];
const VS = `#version 300 es
layout(location=0) in vec4 a;layout(location=1) in float d;uniform vec4 cam;out vec2 U,p;out float e;void main(){U=a.zw;p=a.xy;e=d;gl_Position=vec4((a.xy-cam.xy)*cam.zw,0,1);}`;
const FS = (def, occ) => `#version 300 es
precision highp float;in vec2 U,p;in float e;out vec4 o;${def}
uniform sampler2D tT;uniform vec4 m;uniform vec3 A,B,fC;uniform float fK;uniform float T,nx,tw,scr,amt;const float NY=${NY}.;
float hh(float n){return fract(sin(n*91.7)*4375.5);}vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
void main(){float oc=1.;${occ}
 vec2 g=U*vec2(nx,NY),c=floor(g)+.5,f=g-c;float fw=max(fwidth(g.x),fwidth(g.y)),near=1.-smoothstep(.30,.62,fw);vec2 q=mix(g,c,near);
 float dot_=mix(.62,smoothstep(.47,.30,length(f)),near);float bd=min(min(g.x,nx-g.x),min(g.y,NY-g.y));vec3 l=vec3(0);
 if(bd<1.){float k=(g.y<1.||g.y>NY-1.)?c.x*(g.y<1.?1.:-1.):c.y*(g.x<1.?-1.:1.);float r=m.w<.5?step(.5,fract((k-T*9.)/6.)):m.w<1.5?smoothstep(.0,1.,fract((k+T*16.)/22.)):step(.5,fract(k*.5+floor(T*3.)*.5+.25));l=mix(B,A,r)*(.12+.88*r)*.8;}
 else if(bd>2.){float x=q.x;if(scr>0.)x=mod(q.x+T*18.*m.z,tw+nx);else x=q.x+(tw-nx)*.5;float t=x<0.||x>tw?0.:textureGrad(tT,vec2(x/tw,1.-q.y/NY),vec2(max(fw,1.)/tw,0.),vec2(0.,max(fw,1.)/NY)).r;t=smoothstep(.28,.62,t);
  float u=m.z>0.?q.x/nx:1.-q.x/nx,v=q.y/NY,k=1.,M=m.x;vec3 C=A;                                       // u runs the way the words are read
  float bl=near>.5?1.:4.;if(m.y>2.5)C=hue(floor(u*5.)*.2+floor(T*1.2)*.2);else if(m.y>1.5)C=hue(u*.8-T*.28);else if(m.y>.5)C=hue(hh(floor(c.x/bl)*7.3+floor(c.y/bl)*131.+floor(T*.5)*17.));
  if(M<.5)k=1.;                                                                        // simply lit
  else if(M<1.5)k=step(.42,fract(T*1.1));                                              // on and off
  else if(M<2.5){float w=mod(T*.5,2.),r=floor(c.y/2.)*2./NY;k=w<1.?step(1.-r,w*1.3):1.-step(1.-r,(w-1.)*1.3);}   // row after row
  else if(M<3.5)k=step(.5,fract((floor(c.y/3.)+floor(T*2.6))*.5));                      // every other row, changing places
  else if(M<4.5){float w=mod(T*.55,2.);k=w<1.?step(u,w*1.15):1.-step(u,(w-1.)*1.15);}
  else if(M<5.5)k=.35+.9*step(.62,hh(c.x*7.+c.y*131.+floor(T*9.)));
  else if(M<6.5)k=.4+1.2*exp(-pow((fract(T*.6)*1.5-.25-u-v*.12)*9.,2.));
  else k=.3+.7*sin(T*2.)*sin(T*2.);
  k=max(k,.03);l=C*t*k*1.25;}
 l*=amt*(.96+.04*sin(T*63.));vec3 off=vec3(.010,.010,.012)*(1.+.8*near*smoothstep(.47,.38,length(f)));vec3 c3=off+pow(l,vec3(1.35))*dot_*4.6+l*.16;c3=c3*(1.-fK*.5)+fC*fK*.75;o=vec4(c3,1)*oc;}`;
class Led {
  constructor(g) { this.g = g; this.w = -1; this.Q = {}; this.v = new Float32Array(30); }
  init() {
    const g = this.g, gl = g.gl; if (this.P) return; const W = G.WDEF, C = G.CDEF;
    this.P = g.prog(VS, FS(W.def + `uniform sampler2D gT;` + W.fn, `vec2 u=p/VV+.5;if(abs(u.x-.5)>.5||abs(u.y-.5)>.5)discard;float h=hgt(u);oc=smoothstep(-.75,-.40,wy(p,h)-e);if(oc<=0.)discard;`));
    this.C = g.prog(VS, FS('uniform sampler2D gT;', `vec2 u=vec2(p.x/${C.PW}.+.5,(p.y+${C.PH / 2})/${C.PT});if(abs(u.x-.5)>.5||abs(u.y-.5)>.5)discard;float dz=texture(gT,vec2(u.x,clamp(1.-u.y,.002,.998)/3.)).r,d=1.5/max(1e-3,1.-dz);oc=smoothstep(-1.6,-1.,d-e);if(oc<=0.)discard;`));
    this.a = gl.createVertexArray(); this.b = gl.createBuffer(); gl.bindVertexArray(this.a); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.bindVertexArray(null);
    this.tx = TEXT.map((TEXT, i) => { const s = 4, H = NY * s, c = document.createElement('canvas'); let x = c.getContext('2d'); const F = `${NY * (i ? .88 : .92) * s}px Lalezar`; x.font = F; const tw = Math.ceil(x.measureText(TEXT).width / s) + 4; c.width = tw * s; c.height = H; x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, H); x.font = F; x.fillStyle = '#fff'; x.direction = i ? 'rtl' : 'ltr'; x.textAlign = 'center'; const m = x.measureText(TEXT); x.fillText(TEXT, c.width / 2, H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); 
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, tw }; });
  }
  // a new show: another dance, another colour
  roll() { this.n1 = R() < FA ? 1 : 0; const q = this.tx && this.tx[this.n1]; this.tw = q ? q.tw : 0; this.long = this.tw > this.nx - 4; let m; do m = pick(MO); while (m === this.m && m); this.m = m; this.co = pick(CO); this.A = pick(PAL); this.B = pick(PAL); this.f = R() * 3 | 0; this.sc = this.long || R() < .15 && (m < 2 || m === 7); this.left = 6 + R() * 6; this.t0 = R() * 50; }
  // L: the level, or nothing for the picture behind the menu
  set(w, L) { this.w = w; this.at = L % 5 === 0 || R() < (L ? .375 : .5) ? AT[w] : null; this.fit(); }
  fit() { if (this.at) { this.nx = Math.round(NY * this.at[2] / (Z1 - Z0)); this.roll(); } }
  tick(dt, fx) { const a = this.at; if (!a) return; if ((this.left -= dt) < 0) this.roll(); this.t0 += dt; const m = this.m, n = this.g.lampI[0] > .15 ? 3.2 : 1.1, t = this.t0, k = m === 1 ? (t * 1.1 % 1 > .42 ? .9 : .12) : m === 7 ? .25 + .65 * Math.sin(t * 2) ** 2 : m === 2 || m === 4 ? .5 : .8, c = this.co === 1 ? [.85, .85, .85] : this.co ? [0, 2 / 3, 1 / 3].map(o => .2 + .8 * Math.min(1, Math.max(0, Math.abs(((t * .28 + o) % 1) * 6 - 3) - 1))) : this.A; fx.light(a[0], a[1] - 1.3, 2.3, 6.5, n * k, c, .04); }
  draw(cine) {
    const a = this.at, g = this.g; if (!a) return; if (!this.P) { if (document.fonts && !document.fonts.check('30px Lalezar', TEXT.join('')) && (this.n = (this.n || 0) + 1) < 300) return; this.init(); this.fit(); } const gl = g.gl, P = cine ? this.C : this.P, w = a[2] / 2, pj = cine || G.proj, Q = this.Q, v = this.v, C = [[-w, Z0, 0, 0], [w, Z0, 1, 0], [w, Z1, 1, 1], [-w, Z1, 0, 1]].map(([x, z, U, V]) => { pj(a[0] + x, a[1], z, Q); return Q.k > 0 ? [Q.x, Q.y, U, V, cine ? Q.d : a[1] - G.Y0] : null; }); if (C.some(c => !c)) return;
    g.flush(); let i = 0; for (const k of [0, 1, 2, 0, 2, 3]) for (const q of C[k]) v[i++] = q; const c = g.cam, u = P.u; gl.useProgram(P.p); gl.uniform4f(u.cam, c.x, c.y, 2 / c.w, 2 / c.h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, cine ? g.cine.g : g.map.g); gl.uniform1i(u.gT, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tx[this.n1].t); gl.uniform1i(u.tT, 0); gl.uniform4f(u.m, this.m, this.co, this.n1 ? -1 : 1, this.f); gl.uniform3f(u.A, ...this.A); gl.uniform3f(u.B, ...this.B); gl.uniform1f(u.T, this.t0); gl.uniform3f(u.fC, ...g.fogC); gl.uniform1f(u.fK, Math.min(1, g.fogK * .8)); gl.uniform1f(u.nx, this.nx); gl.uniform1f(u.tw, this.tw); gl.uniform1f(u.scr, this.sc ? 1 : 0); gl.uniform1f(u.amt, g.lampI[0] > .15 ? 1 : 1.15);
    gl.bindVertexArray(this.a); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STREAM_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 6); g.cur = null; g.curTex = null;
  }
}
G.Led = Led;
})(globalThis);
