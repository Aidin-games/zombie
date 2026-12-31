// WebGL2 renderer: HDR scene, lit cartoon sprites, simulated-explosion flipbooks, bloom, shock-wave refraction.
(function (G) {
const NL = 8, NW = 5;
// how much picture memory this device can be trusted with: 0 a computer, 1 a strong phone, 2 any other phone, 3 a weak phone or one that broke down even so, 4 the same again (no close-ups). A browser closes a page that takes too much
const MEM = G.MEM = { KEY: 'lavizan_m', d: {}, t: 0 }; try { MEM.d = JSON.parse(localStorage.getItem(MEM.KEY) || '{}') || {}; } catch (e) {}
MEM.save = () => { try { localStorage.setItem(MEM.KEY, JSON.stringify(MEM.d)); } catch (e) {} };
if (MEM.d.on) { MEM.d.on = 0; MEM.d.x = Math.min(4, (MEM.d.x || 0) + 1); MEM.save(); } // the page did not get to say goodbye: it was closed for taking too much
{ const dm = navigator.deviceMemory, ph = matchMedia('(pointer:coarse)').matches; MEM.t = Math.min(4, (ph ? dm >= 8 ? 1 : dm <= 2 || dm <= 4 && navigator.hardwareConcurrency <= 4 ? 3 : 2 : dm <= 4 ? 1 : 0) + (MEM.d.x || 0)); MEM.k = [1, .7, .5, .36, .36][MEM.t]; MEM.kf = [1, 1, 1, .75, .75][MEM.t]; /* flames, smoke, frost */ MEM.kb = [1, .75, .625, .5, .5][MEM.t]; /* the three big blasts */ }
// pictures are unpacked one after another on a phone: a big one is 50 MB while it is being read
let line = Promise.resolve(); MEM.pic = (b, r) => { const a = r || [], f = () => createImageBitmap(b, ...a, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => createImageBitmap(b, ...a)); /* an old browser may not know the options */ if (!MEM.t) return f(); const p = line.then(f); line = p.catch(() => {}); return p; };
const VS_SPR = `#version 300 es
layout(location=0) in vec2 p;layout(location=1) in vec2 uv;layout(location=2) in vec4 col;layout(location=3) in vec2 fx;
uniform vec4 cam;out vec2 vUv;out vec4 vC;out vec2 vF;out vec2 vP;
void main(){vUv=uv;vC=col;vF=fx;vP=p;gl_Position=vec4((p-cam.xy)*cam.zw,0,1);}`;
const FS_SPR = `#version 300 es
precision highp float;in vec2 vUv;in vec4 vC;in vec2 vF;in vec2 vP;out vec4 o;
uniform sampler2D tex;uniform vec4 L[${NL}];uniform vec3 LC[${NL}];uniform vec3 amb;
void main(){vec4 t=texture(tex,vUv);
 if(vF.x<0.){o=vec4(vC.rgb*t.a*t.a*vF.y,0.);return;}         // additive glow
 float a=t.a;vec3 c=pow(t.rgb/max(a,.001),vec3(2.2))*vC.rgb;
 float b=dot(t.rgb,vec3(.4,.5,.1));vec2 g=vec2(dFdx(b),dFdy(b))*5.;
 vec3 l=vec3(0);for(int i=0;i<${NL};i++){if(L[i].w<=0.)continue;vec2 d=L[i].xy-vP;float r2=dot(d,d)/(L[i].z*L[i].z);
  float f=L[i].w/(1.+r2*r2*3.+r2*2.);f*=clamp(1.-dot(g,normalize(d+1e-4))*2.2,.35,2.2);l+=LC[i]*f*vF.x;}
 l=amb+l/(1.+.22*max(l.r,l.g));
 o=vec4((c*l+vF.y*vC.rgb*c)*a*vC.a,a*vC.a);}`;
const VS_BOOK = `#version 300 es
layout(location=0) in vec2 p;layout(location=1) in vec2 uv;layout(location=2) in vec4 a;layout(location=3) in vec3 alb;layout(location=4) in vec3 li;
uniform vec4 cam;out vec2 vUv;out vec4 vA;out vec3 vAlb;out vec3 vL;
void main(){vUv=uv;vA=a;vAlb=alb;vL=li;gl_Position=vec4((p-cam.xy)*cam.zw,0,1);}`;
const FS_BOOK = `#version 300 es
precision highp float;in vec2 vUv;in vec4 vA;in vec3 vAlb;in vec3 vL;out vec4 o;   // vA: frame, heat gain, opacity, detail seed
uniform sampler2D tex,mv;uniform vec4 grid;uniform float cut;uniform float mvMax;uniform vec3 sun,amb;
vec2 cell(vec2 u,float f){u=clamp(u,.004,.996);return (vec2(mod(f,grid.x),floor(f/grid.x))+u)/grid.xy;}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 M(vec2 u,float f){vec2 m=texture(mv,cell(u,f)).rg*2.-1.02;m*=step(vec2(.03),abs(m));return m*abs(m)*mvMax;}
void main(){float F=grid.w>.5?mod(vA.x,grid.z):min(vA.x,grid.z-1.),f0=floor(F),f1=grid.w>.5?mod(f0+1.,grid.z):min(f0+1.,grid.z-1.),t=F-f0;
 vec2 u=vUv;float q=n(u*34.+vA.w)+.5*n(u*71.-vA.w);u+=(q-.75)*.006;                       // sub-grid turbulence
 vec4 s=mix(texture(tex,cell(u-M(u,f0)*t,f0)),texture(tex,cell(u+M(u,f1)*(1.-t),f1)),t);
 float a=clamp(s.a*(1.+(q-.75)*.25*(1.-s.a)),0.,1.);
 float e=pow(s.r,2.2)*1.6*(.9+.14*q);if(grid.w>.5){e=1.25*pow(e,1.1);a*=.5;}vec2 lt=s.gb*s.gb*(grid.w>.5?0.:1.);
 vec3 fire=vec3(2.3*pow(e,1.05),.78*pow(e,1.7),.25*pow(e,2.9))*2.9*vA.y;
 if(vAlb.r<0.)fire=(vAlb.g<1.5?vec3(.32*pow(e,2.6),.95*pow(e,1.55),2.7*pow(e,1.02)):vAlb.g<2.5?vec3(1.5*pow(e,1.5),.34*pow(e,2.4),2.7*pow(e,1.02)):vec3(3.*pow(e,1.05),.26*pow(e,2.2),.16*pow(e,2.6)))*2.9*vA.y; // blue, violet, crimson
 vec3 smoke=(vAlb.r<0.?vec3(.07):vAlb)*(lt.x*sun*1.5+lt.y*(amb*.95+vL)+a*vL*.25)*(.9+.14*q);
 float mk=1.;if(cut>0.){float e=(vUv.x*2.-1.);mk=smoothstep(0.,.13,1.-vUv.y-cut-.20*e*e+.05*(q-.75));}o=vec4((fire+smoke)*vA.z,a*vA.z)*mk;}`;
const VS_FULL = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const FS_PLANE = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D tex;uniform vec4 r;uniform vec2 px;void main(){vec2 u=uv*r.xy+r.zw;float v=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)v+=texture(tex,u+vec2(x,y)*px).r;o=vec4(v/9.);}`;
// a picture made smaller: the mean of nine places; w: colours weighted by how solid they are, so that nothing hidden bleeds in
const FS_SMALL = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D tex;uniform vec2 px;uniform float w;
void main(){vec4 s=vec4(0);vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec4 t=texture(tex,uv+vec2(x,y)*px);s+=t;c+=t.rgb*t.a;}o=vec4(w>.5&&s.a>.001?c/s.a:s.rgb/9.,s.a/9.);}`;
const FS_DOWN = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D tex;uniform vec2 px;uniform float th;
void main(){vec3 c=texture(tex,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(tex,uv+d*px).rgb*2.;c+=texture(tex,uv+vec2(i<2?d.x*2.:0.,i<2?0.:d.x*2.)*px).rgb;}c/=16.;
 if(th>0.){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+1.4,l);}o=vec4(c,1);}`;
const FS_UP = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D tex;uniform vec2 px;uniform float k;
void main(){vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(tex,uv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(c/16.*k,1);}`;
const FS_STREAK = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D tex;uniform vec2 px;
void main(){vec3 c=vec3(0);float w=0.;for(int i=-12;i<=12;i++){float k=exp(-abs(float(i))*.2);c+=texture(tex,uv+vec2(float(i)*px.x*2.6,0)).rgb*k;w+=k;}o=vec4(c/w,1);}`;
const FS_COMP = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D scene,bloom,streak;uniform vec4 W[${NW}],H[${NW}];uniform float asp,time,flash,bk,ex,sat,shp;uniform vec2 px;uniform vec3 beam;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 tone(vec3 c){c*=ex;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return clamp(c,0.,1.);}
void main(){vec2 of=vec2(0);float edge=0.;
 for(int i=0;i<${NW};i++){if(W[i].w>0.){vec2 d=(uv-W[i].xy)*vec2(asp,1);float l=length(d),x=(l-W[i].z)/(.018+W[i].z*.10);float g=exp(-x*x)*W[i].w;of+=normalize(d+1e-5)*g*x*.05+normalize(d+1e-5)*g*.018;edge+=g*max(0.,1.-abs(x-.4));}
  if(H[i].w>0.){vec2 d=(uv-H[i].xy)*vec2(asp,.8);float g=exp(-dot(d,d)/(H[i].z*H[i].z))*H[i].w;vec2 q=uv*vec2(asp,1)*42.;of+=(vec2(n(q+vec2(0,-time*7.)),n(q+vec2(9.,-time*6.)))-.5)*g*.013;}}
 of/=vec2(asp,1);vec2 u=clamp(uv-of,.001,.999);
 vec3 c;c.r=texture(scene,clamp(uv-of*1.16,.001,.999)).r;c.g=texture(scene,u).g;c.b=texture(scene,clamp(uv-of*.84,.001,.999)).b;
 if(shp>0.){vec3 a=(texture(scene,u+vec2(px.x,0)).rgb+texture(scene,u-vec2(px.x,0)).rgb+texture(scene,u+vec2(0,px.y)).rgb+texture(scene,u-vec2(0,px.y)).rgb)*.25;c=max(c+clamp(c-a,-.25*c-.02,.25*c+.02)*shp,0.);}
 c*=1.+edge*.35;c+=texture(bloom,u).rgb*bk+texture(streak,u).rgb*vec3(.55,.7,1.)*.16;
 c=c*(1.+flash*.9)+flash*vec3(.42,.32,.2);
 if(beam.r>.01){float a=(uv.x*asp+uv.y*.55),s=n(vec2(a*3.2,2.))*.6+n(vec2(a*8.,7.))*.4;c+=beam*smoothstep(.42,.85,s)*smoothstep(-.1,1.1,uv.y+.35-uv.x*.35);}
 vec2 v=uv-.5;c*=1.-dot(v,v)*.40;
 c=pow(tone(c),vec3(1./2.2));float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,sat*mix(.70,.86,smoothstep(.05,.35,c.r-max(c.g,c.b))));c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.86,1.,1.09),vec3(1.05,1.,.90),smoothstep(.10,.72,lu))*.96;c+=vec3(.004,.009,.014)*(1.-lu);c+=(h(uv*vec2(913.,717.)+fract(time))-.5)*(.034-.020*lu);o=vec4(c,1);}`;

class Gfx {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }) || cv.getContext('webgl2');
    if (!gl) throw new Error('webgl2');
    this.hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    this.P = {}; for (const [k, v, f] of [['spr', VS_SPR, FS_SPR], ['book', VS_BOOK, FS_BOOK], ['plane', VS_FULL, FS_PLANE], ['down', VS_FULL, FS_DOWN], ['up', VS_FULL, FS_UP], ['streak', VS_FULL, FS_STREAK], ['comp', VS_FULL, FS_COMP], ['small', VS_FULL, FS_SMALL]]) this.P[k] = this.prog(v, f);
    this.sb = new Float32Array(10 * 6 * 6000); this.sn = 0; this.bb = new Float32Array(14 * 6 * 500); this.bn = 0;
    this.sva = this.vao([2, 2, 4, 2]); this.bva = this.vao([2, 2, 4, 3, 3]); this.empty = gl.createVertexArray();
    this.books = {}; this.lights = []; this.waves = []; this.heats = []; this.flash = 0; this.amb = [1, 1, 1]; this.sun = [1, 1, 1]; this.sky = [.5, .6, .8]; this.scale = 1; this.bk = .5;
    this.atlasInit();
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s.replace('precision highp float;', 'precision highp float;precision highp sampler2D;')); /* some phones read pictures coarsely unless told not to */ gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(h)); }
    gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u };
  }
  vao(sz) { const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); const st = sz.reduce((a, c) => a + c) * 4; let o = 0; sz.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o); o += n * 4; }); return { v, b }; }
  tex(w, h, f, data, rep) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (data) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D); }
    else if (f === 'hdr' && this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, data ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  target(w, h, f) { const gl = this.gl, t = this.tex(w, h, f), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b, w, h }; }
  // ---- sprite atlas: drawn on demand with canvas 2D
  atlasInit() { this.ac = document.createElement('canvas'); this.ac.width = 2048; this.ac.height = 3072; this.ax = this.ac.getContext('2d'); this.atlasReset(); }
  atlasReset() { this.ax.setTransform(1, 0, 0, 1, 0, 0); this.ax.clearRect(0, 0, 2048, 3072); this.cx = 2; this.cy = 2; this.rh = 0; this.spr = {}; this.dirty = true; if (this.at) this.gl.deleteTexture(this.at); this.at = null; }
  // w,h in pixels; draw(ctx) draws around the centre
  sprite(key, w, h, draw) {
    let s = this.spr[key]; if (s) return s; w = Math.ceil(w); h = Math.ceil(h);
    if (this.cx + w + 4 > 2048) { this.cx = 2; this.cy += this.rh + 4; this.rh = 0; }
    if (this.cy + h > 3070) { console.warn('atlas full', key); return this.spr.glow || Object.values(this.spr)[0]; }
    const c = this.ax; c.save(); c.beginPath(); c.rect(this.cx, this.cy, w, h); c.clip(); c.translate(this.cx + w / 2, this.cy + h / 2); draw(c); c.restore();
    s = this.spr[key] = { u0: this.cx / 2048, v0: this.cy / 3072, u1: (this.cx + w) / 2048, v1: (this.cy + h) / 3072, w, h }; this.cx += w + 4; this.rh = Math.max(this.rh, h); this.dirty = true; return s;
  }
  // ---- explosion flipbooks
  async loadBook(name, meta, get) {
    // whole numbers of dots for every single picture, or the flame trembles from one to the next
    const gl = this.gl, k_ = meta.cw * meta.cols > 1950 ? MEM.kb : MEM.kf, W = Math.round(meta.cw * k_) * meta.cols, H = Math.round(meta.ch * k_) * meta.rows, T = this.target(W, H), P = this.P.plane;
    gl.disable(gl.BLEND);
    const put = (img, fb, w, h, mask, r) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.colorMask(...mask); gl.useProgram(P.p); gl.uniform1i(P.u.tex, 0); gl.uniform4f(P.u.r, ...r); { const sx = r[0] / w, sy = r[1] / h, z = sx * img.width > 1.05 ? 1 / 3 : 0; gl.uniform2f(P.u.px, sx * z, sy * z); } /* made smaller by the mean, never by skipping dots */ gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.colorMask(true, true, true, true); gl.deleteTexture(t); };
    if (meta.one) { // a burning fire that goes round: heat, cover and motion in a single picture
      const im = await get(name), h = im.height, k = meta.ch * meta.rows / h /* its share of the picture as it was drawn, however small it is kept */, mw = W / 4, mh = H / 4, M = this.target(mw, mh); put(im, T.b, W, H, [true, false, false, false], [1, k, 0, 0]); put(im, T.b, W, H, [false, false, false, true], [1, k, 0, k]); put(im, M.b, mw, mh, [true, false, false, true], [.25, k / 4, 0, 2 * k]); put(im, M.b, mw, mh, [false, true, false, true], [.25, k / 4, .25, 2 * k]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); im.close && im.close();
      this.books[name] = { ...meta, t: T.t, m: M.t }; return;
    }
    const K = ['e', 'l', 'b', 'a']; const one = async (k, i) => { const im = await get(name + '_' + k); put(im, T.b, W, H, K.map((_, j) => j === i), [1, 1, 0, 0]); im.close && im.close(); }; if (MEM.t) for (let i = 0; i < 4; i++) await one(K[i], i); else await Promise.all(K.map(one));
    gl.bindTexture(gl.TEXTURE_2D, T.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    const im = await get(name + '_m'), mw = im.width, mh = im.height / 2, M = this.target(mw, mh); put(im, M.b, mw, mh, [true, false, false, true], [1, .5, 0, 0]); put(im, M.b, mw, mh, [false, true, false, true], [1, .5, 0, .5]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.books[name] = { ...meta, flat: name === 'ground' || name === 'dust', t: T.t, m: M.t };
  }
  resize(w, h) {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (this.w === w && this.h === h) return; const gl = this.gl; this.w = w; this.h = h;
    for (const t of this.rt || []) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.b); }
    this.scene = this.target(w, h, 'hdr'); this.mips = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(this.target(a, b, 'hdr')); }
    const q = this.mips[2]; this.st = this.target(q.w, q.h, 'hdr'); this.rt = [this.scene, this.st, ...this.mips];
  }
  begin(cam) {
    const gl = this.gl; if (this.dirty) { if (this.at) gl.deleteTexture(this.at); gl.activeTexture(gl.TEXTURE0); this.at = this.tex(0, 0, 0, this.ac); this.dirty = false; }
    this.cam = cam; gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.b); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.cur = null; this.curTex = null;
    this.lights.sort((a, b) => b.i * b.r - a.i * a.r);
  }
  flush() {
    const gl = this.gl, c = this.cam;
    if (this.sn) {
      const P = this.P.spr; gl.useProgram(P.p); gl.uniform4f(P.u.cam, c.x, c.y, 2 / c.w, 2 / c.h); gl.uniform3f(P.u.amb, ...this.amb); gl.uniform1i(P.u.tex, 0); const a = new Float32Array(NL * 4), b = new Float32Array(NL * 3);
      this.lights.slice(0, NL).forEach((l, i) => { a.set([l.x, l.y, l.r, l.i], i * 4); b.set(l.c, i * 3); }); gl.uniform4fv(P.u.L, a); gl.uniform3fv(P.u.LC, b);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.curTex); gl.bindVertexArray(this.sva.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.sva.b); gl.bufferData(gl.ARRAY_BUFFER, this.sb.subarray(0, this.sn * 10), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, this.sn); this.sn = 0;
    }
    if (this.bn) {
      const P = this.P.book, B = this.cur; gl.useProgram(P.p); gl.uniform4f(P.u.cam, c.x, c.y, 2 / c.w, 2 / c.h); gl.uniform4f(P.u.grid, B.cols, B.rows, B.frames, B.one ? 1 : 0); gl.uniform1f(P.u.mvMax, B.mv); gl.uniform1f(P.u.cut, B.flat ? Math.max(.001, B.ay - .02) : 0); gl.uniform3f(P.u.sun, ...this.sun); gl.uniform3f(P.u.amb, ...this.sky); gl.uniform1i(P.u.tex, 0); gl.uniform1i(P.u.mv, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.m); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.bindVertexArray(this.bva.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.bva.b); gl.bufferData(gl.ARRAY_BUFFER, this.bb.subarray(0, this.bn * 14), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, this.bn); this.bn = 0;
    }
  }
  // free quad: 4 corners (x,y pairs), uv rect
  quad(tex, x0, y0, x1, y1, x2, y2, x3, y3, u0, v0, u1, v1, r = 1, g = 1, b = 1, a = 1, lit = 1, em = 0) {
    if (this.bn || this.curTex !== tex || this.sn > 35900) { this.flush(); this.curTex = tex; }
    const s = this.sb; let o = this.sn * 10; const X = [x0, x1, x2, x0, x2, x3], Y = [y0, y1, y2, y0, y2, y3], U = [u0, u1, u1, u0, u1, u0], W = [v1, v1, v0, v1, v0, v0];
    for (let i = 0; i < 6; i++) { s[o++] = X[i]; s[o++] = Y[i]; s[o++] = U[i]; s[o++] = W[i]; s[o++] = r; s[o++] = g; s[o++] = b; s[o++] = a; s[o++] = lit; s[o++] = em; } this.sn += 6;
  }
  // atlas sprite centred at x,y with world size w,h
  draw(s, x, y, w, h, an = 0, r = 1, g = 1, b = 1, a = 1, lit = 1, em = 0, flip) {
    const c = Math.cos(an), n = Math.sin(an), hw = w / 2, hh = h / 2, ax = c * hw, ay = n * hw, bx = -n * hh, by = c * hh;
    this.quad(this.at, x - ax - bx, y - ay - by, x + ax - bx, y + ay - by, x + ax + bx, y + ay + by, x - ax + bx, y - ay + by, flip ? s.u1 : s.u0, s.v0, flip ? s.u0 : s.u1, s.v1, r, g, b, a, lit, em);
  }
  line(s, x0, y0, x1, y1, w, r, g, b, a = 1, lit = 1, em = 0) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; this.quad(this.at, x0 - nx, y0 - ny, x1 - nx, y1 - ny, x1 + nx, y1 + ny, x0 + nx, y0 + ny, s.u0, s.v0, s.u1, s.v1, r, g, b, a, lit, em); }
  // flipbook particle, x,y = anchor (book.ax, book.ay in cell units)
  book(B, x, y, w, frame, o) {
    if (this.sn || this.cur !== B || this.bn > 2990) { this.flush(); this.cur = B; }
    const h = w * B.ch / B.cw, c = Math.cos(o.an || 0), n = Math.sin(o.an || 0), x0 = -w * B.ax, x1 = w + x0, y0 = -h * B.ay, y1 = h + y0, f = o.flip ? 1 : 0, s = this.bb; let q = this.bn * 14;
    for (const [px, py, u, v] of [[x0, y0, 0, 1], [x1, y0, 1, 1], [x1, y1, 1, 0], [x0, y0, 0, 1], [x1, y1, 1, 0], [x0, y1, 0, 0]]) { s[q++] = x + px * c - py * n; s[q++] = y + px * n + py * c; s[q++] = f ? 1 - u : u; s[q++] = v; s[q++] = frame; s[q++] = o.heat; s[q++] = o.a; s[q++] = o.seed; s[q++] = o.alb[0]; s[q++] = o.alb[1]; s[q++] = o.alb[2]; s[q++] = o.li[0]; s[q++] = o.li[1]; s[q++] = o.li[2]; } this.bn += 6;
  }
  // a piece of a flipbook on any four corners (below left, below right, above right, above left), each with its own strength
  bookq(B, X, u0, u1, frame, o, al, v0 = 0, v1 = 1) {
    if (this.sn || this.cur !== B || this.bn > 2990) { this.flush(); this.cur = B; }
    const s = this.bb; let q = this.bn * 14; for (const i of [0, 1, 2, 0, 2, 3]) { s[q++] = X[i * 2]; s[q++] = X[i * 2 + 1]; s[q++] = i === 1 || i === 2 ? u1 : u0; s[q++] = i < 2 ? v1 : v0; s[q++] = frame; s[q++] = o.heat; s[q++] = al[i]; s[q++] = o.seed; s[q++] = o.alb[0]; s[q++] = o.alb[1]; s[q++] = o.alb[2]; s[q++] = 0; s[q++] = 0; s[q++] = 0; } this.bn += 6;
  }
  pass(P, src, dst) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.b : null); gl.viewport(0, 0, dst ? dst.w : this.cv.width, dst ? dst.h : this.cv.height); gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(P.u.tex, 0); if (P.u.px) gl.uniform2f(P.u.px, 1 / src.w, 1 / src.h); }
  end(time) {
    const gl = this.gl, m = this.mips, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3); this.flush(); gl.disable(gl.BLEND); gl.bindVertexArray(this.empty);
    let src = this.scene; m.forEach((d, i) => { this.pass(this.P.down, src, d); gl.uniform1f(this.P.down.u.th, i ? 0 : 1.05); tri(); src = d; });
    this.pass(this.P.streak, m[2], this.st); tri();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = m.length - 1; i > 0; i--) { this.pass(this.P.up, m[i], m[i - 1]); gl.uniform1f(this.P.up.u.k, .85); tri(); } gl.disable(gl.BLEND);
    const P = this.P.comp, c = this.cam; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.useProgram(P.p);
    [['scene', this.scene], ['bloom', m[0]], ['streak', this.st]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(P.u[n], i); });
    const W = new Float32Array(NW * 4), H = new Float32Array(NW * 4), tx = x => (x - c.x) / c.w + .5, ty = y => (y - c.y) / c.h + .5;
    this.waves.slice(-NW).forEach((w, i) => W.set([tx(w.x), ty(w.y), w.r / c.h, w.k], i * 4)); this.heats.slice(-NW).forEach((w, i) => H.set([tx(w.x), ty(w.y), w.r / c.h, w.k], i * 4));
    gl.uniform4fv(P.u.W, W); gl.uniform4fv(P.u.H, H); gl.uniform1f(P.u.asp, c.w / c.h); gl.uniform1f(P.u.time, time % 100); gl.uniform1f(P.u.flash, this.flash); gl.uniform1f(P.u.bk, this.bk * .16); gl.uniform1f(P.u.ex, this.ex || 1); gl.uniform1f(P.u.sat, this.sat === undefined ? .95 : this.sat); gl.uniform1f(P.u.shp, this.shp || 0); gl.uniform2f(P.u.px, 1 / this.w, 1 / this.h); gl.uniform3f(P.u.beam, ...(this.beam || [0, 0, 0])); tri(); gl.activeTexture(gl.TEXTURE0);
  }
}
G.Gfx = Gfx;
})(globalThis);
