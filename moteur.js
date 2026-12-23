// Silicium : moteur de rendu. WebGL2 et mathématiques, aucune bibliothèque.
// Chaque objet est une instance d'une forme arrondie : position, rotation, taille, rayon des bords, matière.
const R3 = (() => {
  let gl, W = 1, H = 1, scale = 1, samples = 4, time = 0;
  // ------------------------------------------------------------ maths
  const M = { mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
    persp(f, a, n, z) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); },
    ortho(l, r, b, t, n, f) { return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]); },
    look(e, c, u) { let z = nrm(sub(e, c)), x = nrm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); } };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const quat = (ax, an) => { const s = Math.sin(an / 2), n = nrm(ax); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(an / 2)]; };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  // quaternion qui amène l'axe Y sur une direction
  const qdir = d => { d = nrm(d); const c = d[1]; if (c < -.9999) return [1, 0, 0, 0]; const v = [d[2], 0, -d[0]], w = 1 + c, l = Math.hypot(v[0], v[2], w); return [v[0] / l, 0, v[2] / l, w / l]; };

  // ------------------------------------------------------------ formes : p = a * taille + b * rayon
  const V = [], put = (a, b, n) => V.push(...a, ...b, ...n);
  const forms = {};
  function form(name, build) { const s = V.length / 9; build(); forms[name] = { first: s, count: V.length / 9 - s }; }
  function grid(nu, nv, f) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j), f(i + 1, j + 1), f(i, j + 1)]; for (const q of p) put(...q); } }
  function lathe(prof, seg) { grid(seg, prof.length - 1, (i, j) => { const t = -i / seg * 6.283185, [ar, ay, br, by, nr, ny] = prof[j], c = Math.cos(t), s = Math.sin(t); return [[c * ar, ay, s * ar], [c * br, by, s * br], [c * nr, ny, s * nr]]; }); }
  form('box', () => { const faces = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], K = 2, cut = [[-.5, -1], [-.5, 0], [.5, 0], [.5, 1]]; // 3 bandes par axe : bord, face, bord
    for (const [u, v, w] of faces) for (const s of [-1, 1]) grid(3, 3, (i0, j0) => { let i = i0, j = j0; if (s < 0) i = 3 - i; const [au, bu] = cut[i], [av, bv] = cut[j], a = [0, 0, 0], b = [0, 0, 0], n = [0, 0, 0]; a[u] = au; a[v] = av; a[w] = s * .5; const l = Math.hypot(bu, bv, 1); n[u] = bu / l; n[v] = bv / l; n[w] = s / l; b[u] = n[u] - Math.sign(au); b[v] = n[v] - Math.sign(av); b[w] = n[w] - s; if (!bu) b[u] = bu - Math.sign(au); if (!bv) b[v] = bv - Math.sign(av); return [a, b, n]; }); });
  const cylP = () => { const p = [[0, -.5, 0, 0, 0, -1], [.5, -.5, -1, 0, 0, -1]]; for (let k = 0; k <= 4; k++) { const t = k / 4 * Math.PI / 2; p.push([.5, -.5, Math.sin(t) - 1, 1 - Math.cos(t), Math.sin(t), -Math.cos(t)]); } for (let k = 4; k >= 0; k--) { const t = k / 4 * Math.PI / 2; p.push([.5, .5, Math.sin(t) - 1, Math.cos(t) - 1, Math.sin(t), Math.cos(t)]); } p.push([.5, .5, -1, 0, 0, 1], [0, .5, 0, 0, 0, 1]); return p; };
  form('cyl', () => lathe(cylP(), 36)); form('cyl8', () => lathe(cylP(), 10)); form('hex', () => lathe(cylP(), 6));
  form('ball', () => { const p = []; for (let k = 0; k <= 14; k++) { const t = -Math.PI / 2 + k / 14 * Math.PI; p.push([Math.cos(t) * .5, Math.sin(t) * .5, 0, 0, Math.cos(t), Math.sin(t)]); } lathe(p, 24); });
  form('dome', () => { const p = [[.5, -.5, 0, 0, 1, 0], [.5, 0, 0, 0, 1, 0]]; for (let k = 1; k <= 8; k++) { const t = k / 8 * Math.PI / 2; p.push([Math.cos(t) * .5, Math.sin(t) * .5, 0, 0, Math.cos(t), Math.sin(t)]); } lathe(p, 26); });
  form('ring', () => { const p = []; for (let k = 0; k <= 14; k++) { const t = k / 14 * 6.283185; p.push([.5, 0, Math.cos(t), Math.sin(t), Math.cos(t), Math.sin(t)]); } lathe(p, 44); });
  form('quad', () => { for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) put([x, y, 0], [0, 0, 0], [0, 0, 1]); });
  function tube(pts, r, seg = 10) { const s = V.length / 9, fr = pts.map((p, i) => { const d = nrm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])), u = nrm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); return [p, u, cross(d, u)]; });
    grid(seg, pts.length - 1, (i, j) => { const [p, u, v] = fr[j], t = i / seg * 6.283185, c = Math.cos(t), k = Math.sin(t), n = [u[0] * c + v[0] * k, u[1] * c + v[1] * k, u[2] * c + v[2] * k]; return [[p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], [0, 0, 0], n]; });
    const name = 'tube' + (++tube.n); forms[name] = { first: s, count: V.length / 9 - s }; return name; } tube.n = 0;

  // ------------------------------------------------------------ sculpture : un champ de distance devient un maillage (réseaux de surface)
  // maillages précalculés : sommets quantifiés et indices, versés tels quels en mémoire graphique
  const MV = [], MI = []; let nmv = 0, nmi = 0;
  function maille(name, F, I) { forms[name] = { base: nmv, first: nmi, count: I.length, F, I }; MV.push(F); MI.push(I); nmv += F.length / 9; nmi += I.length; }
  async function maillages(b64) { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), a = await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), d = new DataView(a), n = d.getUint32(0, true); for (const { n: name, v, q, lo, hi, o } of JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n)))) { const s = 4 + n + o, P = new Uint16Array(a, s, v * 3), C = new Int16Array(a, s + v * 6, v * 3), N = new Int8Array(a, s + v * 12, v * 3), F = new Float32Array(v * 9); for (const A of [P, C, N]) for (let k = 0; k < 3; k++) for (let i = 1; i < v; i++) A[v * k + i] += A[v * k + i - 1]; for (let k = 0; k < 3; k++) for (let i = 0; i < v; i++) { F[i * 9 + k] = lo[k] + (hi[k] - lo[k]) * P[i + v * k] / 65535; F[i * 9 + 3 + k] = C[i + v * k] / 8000; F[i * 9 + 6 + k] = N[i + v * k] / 127; } const I = new Uint16Array(a, s + ((v * 15 + 1) & ~1), q * 6); for (let i = 1; i < I.length; i++) I[i] += I[i - 1]; maille(name, F, I); } }
  function mirror(name, to) { const { F, I } = forms[name], G = F.slice(), J = I.slice(); for (let i = 2; i < G.length; i += 3) if (i % 9 !== 5) G[i] = -G[i]; for (let i = 0; i < J.length; i += 3) { J[i + 1] = I[i + 2]; J[i + 2] = I[i + 1]; } maille(to, G, J); }

  // ------------------------------------------------------------ programmes
  const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.1)*.25+ns(p*4.1+3.7)*.125;}`;
  const VS = `#version 300 es
  layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in vec3 n;layout(location=3) in vec4 iq;layout(location=4) in vec4 ip;layout(location=5) in vec4 is;layout(location=6) in vec4 ic;layout(location=7) in vec4 im;
  uniform mat4 VP;out vec3 w;out vec3 N;out vec3 lp;out vec3 vc;flat out vec4 sz;flat out vec4 col;flat out vec4 prm;flat out vec4 Q;
  vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
  void main(){vc=b;lp=a*is.xyz+b*ip.w;w=ip.xyz+rot(iq,lp);N=rot(iq,n);sz=is;col=ic;prm=im;Q=iq;gl_Position=VP*vec4(w,1.);}`;
  const INKVS = VS.replace('N=rot(iq,n);', 'N=rot(iq,n);w+=N*ep*clamp(length(w-oe)*.075,.55,1.7);').replace('uniform mat4 VP;', 'uniform mat4 VP;uniform vec3 oe;uniform float ep;'), INKFS = `#version 300 es
  precision mediump float;flat in vec4 sz;flat in vec4 prm;out vec4 o;void main(){if(sz.w>35.5&&sz.w<36.5)discard;o=vec4(.010,.008,.016,1.);}`;
  const DEPTHFS = `#version 300 es
  precision mediump float;void main(){}`;
  const LIT = `uniform vec3 eye;uniform vec3 sun;uniform vec3 sunC;uniform vec3 amb;uniform vec3 fogC;uniform vec3 acc1;uniform vec3 acc2;uniform mat4 SM;uniform highp sampler2DShadow sh;uniform vec4 lp4[12];uniform vec4 lc4[12];uniform float T;
  float shadow(vec3 p,float nl){vec4 q=SM*vec4(p,1.);vec3 c=q.xyz*.5+.5;if(c.x<.01||c.x>.99||c.y<.01||c.y>.99)return 1.;c.z-=.0012+.002*(1.-nl);float s=0.;float an=h1(gl_FragCoord.xy)*6.28;mat2 m=mat2(cos(an),-sin(an),sin(an),cos(an));for(int i=0;i<6;i++){float f=float(i)+.5;vec2 o=m*vec2(cos(f*2.4),sin(f*2.4))*sqrt(f/6.)*.0017;s+=texture(sh,vec3(c.xy+o,c.z));}return s/6.;}
  float box2(vec2 p,vec2 h,float s){vec2 d=smoothstep(h+s,h-s,abs(p));return d.x*d.y;}
  // reflet du boîtier : deux boîtes à lumière, bandeaux colorés, plafond sombre
  vec3 env(vec3 r,float g){float b=.05+g*.75;vec3 c=mix(amb*.35,amb*1.25,smoothstep(-.35-g,.75+g,r.y));
    if(r.y>-.2){vec2 p=r.xz/max(r.y,.12);c+=sunC*.55*box2(p-vec2(-.75,.25),vec2(.55,.28),b)/(1.+g*2.5);c+=sunC*.26*box2(p-vec2(1.3,-.5),vec2(.22,.9),b)/(1.+g*2.5);}
    {vec2 p=r.xy/max(r.z,.15);if(r.z>.0)c+=sunC*.17*box2(p-vec2(-.35,.75),vec2(.75,.45),b+.1)/(1.+g*1.5);}float z=smoothstep(.25,-.5,r.z);c+=acc1*z*exp(-pow((r.y-.24)/(.05+g*.35),2.))*smoothstep(.3+g,-.5,r.x)*.9/(1.+g*3.);c+=acc2*z*exp(-pow((r.y-.24)/(.05+g*.35),2.))*smoothstep(-.3-g,.5,r.x)*.9/(1.+g*3.);return c;}
  float ggx(float nh,float g){float a=g*g;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.1416*d*d+1e-5);}
  vec3 shade(vec3 p,vec3 N,vec3 alb,float g,float me,float sp,float occ){vec3 v=normalize(eye-p);float nv=max(dot(N,v),.02);vec3 f0=mix(vec3(.04)*sp,alb,me);vec3 dif=alb*(1.-me);
    float nl=max(dot(N,sun),0.);float s=nl>0.?shadow(p+N*.03,nl):0.;vec3 h=normalize(sun+v);float nh=max(dot(N,h),0.);vec3 F=f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.);float k=(g+1.)*(g+1.)*.125;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
    vec3 c=(dif*.318+F*min(ggx(nh,g)*G,40.))*nl*s*sunC;
    vec3 F2=f0+(max(vec3(1.-g),f0)-f0)*pow(1.-nv,5.);c+=env(reflect(-v,N),g)*F2*occ*mix(1.,.45+.55*s,.4)+dif*env(N,1.)*.75*occ;
    for(int i=0;i<12;i++){if(lc4[i].w<=0.)break;vec3 l=lp4[i].xyz-p;float d2=dot(l,l);float R=lp4[i].w;if(d2>R*R)continue;float at=pow(clamp(1.-d2/(R*R),0.,1.),2.)/(1.+d2*.55);l=normalize(l);float n2=max(dot(N,l),0.);vec3 hh=normalize(l+v);c+=lc4[i].rgb*at*(dif*(n2*.85+.1)*.6+f0*min(ggx(max(dot(N,hh),0.),max(g,.18)),12.)*n2*.5);}
    return c;}
  vec3 fog(vec3 c,vec3 p){float d=length(eye-p);float f=1.-exp(-pow(max(d-17.,0.)*.026,1.35));return mix(c,fogC*(1.+.4*smoothstep(0.,14.,p.y)),f*.82);}`;
  const FSB = `#version 300 es
  precision highp float;in vec3 w;in vec3 N;in vec3 lp;in vec3 vc;flat in vec4 sz;flat in vec4 col;flat in vec4 prm;flat in vec4 Q;out vec4 o;uniform sampler2D pcb;uniform sampler2D atl;
  ${NOISE}
  ${LIT}
  vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
  // personnages, style BD : aplats, ombre franche, visage dessiné
  float bnd(float nl){return smoothstep(.10,.16,nl);}
  void bande(int m,vec3 n){vec3 A=col.rgb,E=vec3(0.),v=normalize(eye-w);vec3 p=lp/max(sz.xyz,vec3(1e-4));float nv=dot(n,v);float gl=0.;
    if(m==19)A=prm.y>.5?vc:col.rgb*max(vc,0.);else if(m==20)A=vc.r<0.?col.rgb:prm.y>.5?vc:col.rgb*vc;else if(m==21){A=col.rgb*max(vc,0.);gl=.55;}else if(m==22){A=max(vc,0.)*2.1;gl=1.;if(vc.g<-.01){E=vec3(1.,.13,.85)*(-vc.g)*prm.y;}}else if(m==4){E=col.rgb*prm.y;A=vec3(0.);}else if(m==2){A=col.rgb*.75;gl=.8;}else if(m==5||m==17)gl=.35;
    if(m==23){vec3 d=normalize(p);float rr=length(vec2(d.y,d.z*.92)),aa=fwidth(rr)+.01;A=vec3(.93,.94,.92);float pu=prm.y;if(d.x>0.){A=mix(A,vec3(.006),smoothstep(pu+aa,pu-aa,rr));A=mix(A,vec3(1.),smoothstep(.13+aa,.13-aa,length(d.yz-vec2(.17,-.13))));}
      float li=d.y-prm.z-d.z*prm.w,la=fwidth(li)+.01;A=mix(A,col.rgb,smoothstep(-la,la,li));A=mix(A,vec3(.008),smoothstep(.055+la,.055,abs(li)));}
    if(m==19&&prm.y>.5&&p.x>.30){float s=abs(p.z),y=p.y,aa=max(fwidth(y),fwidth(p.z))*.9+.002;vec3 pe=A;
      A=mix(A,pe*vec3(1.08,.62,.56),.75*smoothstep(.150+aa*2.,.150-aa,length(vec2(y+.36,(s-.50)*.9))));
      if(prm.x>.5)for(int i=0;i<3;i++){vec2 c=i==0?vec2(-.30,.44):i==1?vec2(-.36,.53):vec2(-.40,.42);A=mix(A,pe*vec3(.55,.34,.26),smoothstep(.020+aa,.020-aa,length(vec2(y,s)-c)));}
      float ou=max(prm.z,0.),cu=prm.w,bw=.34+.06*ou,q=p.z/bw,yc=-.60+(prm.y>2.5?-.05:0.)+cu*.26*q*q+.03*q,yt=yc+.035*ou,hh=.40*ou*(1.-q*q),e1=y-yt,e2=yt-hh-y;
      if(p.x>.45&&abs(q)<1.12){float in1=smoothstep(aa,-aa,e1)*smoothstep(aa,-aa,e2)*step(abs(q),1.)*step(.03,ou);vec3 M=vec3(.16,.008,.014);M=mix(M,vec3(.80,.16,.17),smoothstep(aa*2.,-aa,length(vec2((y-(yt-.44*ou))*1.1,p.z*.9))-.24*ou-.02));
        float de=cu<-.05?1.:smoothstep(yt-.115*ou-.03-aa,yt-.115*ou-.03+aa,y);M=mix(M,vec3(.95,.94,.88),de);if(cu<-.05){float gr=min(abs(fract(p.z*9.)-.5)*.11,abs(y-yt+hh*.5));M=mix(M,vec3(.02),smoothstep(.010+aa,.010-aa,gr));}else M=mix(M,vec3(.02),de*smoothstep(.007+aa,.007-aa,abs(p.z))*.8);
        A=mix(A,M,in1);float tr=min(abs(e1),ou>.03?abs(e2):9.);A=mix(A,vec3(.012,.006,.006),smoothstep(.019+aa,.019-aa,tr)*step(abs(q),1.03));
        float co=length(vec2(y-yc-cu*.02,(s-bw*1.02)*1.));A=mix(A,vec3(.012,.006,.006),smoothstep(.030+aa,.030-aa,co)*step(.02,cu));}
    }
    float nl=dot(n,sun),sh1=nl>0.?shadow(w+n*.05,nl):0.,k=bnd(nl)*smoothstep(.35,.6,sh1);vec3 c=A*mix(vec3(.46,.40,.62),vec3(1.06,1.03,.97),k);
    vec3 hv=normalize(sun+v);c+=gl*smoothstep(.930,.945,dot(n,hv))*k*(A*.45+.13);c+=A*smoothstep(.70,.76,1.-nv)*(acc2*.08+acc1*.08+.08);
    for(int i=0;i<12;i++){if(lc4[i].w<=0.)break;vec3 l=lp4[i].xyz-w;float d2=dot(l,l),R=lp4[i].w;if(d2>R*R)continue;c+=A*lc4[i].rgb*pow(1.-d2/(R*R),2.)/(1.+d2*.7)*(.05+.07*smoothstep(.2,.3,dot(n,normalize(l))));}
    c=min(c,vec3(.86));o=vec4(fog(c+E,w),1.);}
  void main(){bande(int(sz.w+.5)-32,normalize(N));}`;
  const FS = `#version 300 es
  precision highp float;in vec3 w;in vec3 N;in vec3 lp;in vec3 vc;flat in vec4 sz;flat in vec4 col;flat in vec4 prm;flat in vec4 Q;out vec4 o;uniform sampler2D pcb;uniform sampler2D atl;
  ${NOISE}
  ${LIT}
  vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
  float lab(vec2 u,float k){if(k<.5||u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;k-=1.;vec2 c=vec2(mod(k,8.),floor(k/8.));vec2 q=(c+vec2(u.x*.94+.03,(1.-u.y)*.94+.03))/vec2(8.,16.);return textureGrad(atl,q,dFdx(u)*vec2(.1175,0.)+dFdy(u)*0.,vec2(0.,fwidth(u.y)*.0587)).r;}
  vec2 fit(vec2 u,vec2 s){float r=s.x/s.y*.5;if(r>1.)u.x=(u.x-.5)*r+.5;else u.y=(u.y-.5)/r+.5;return u;}
  vec3 bump(vec3 n,float h,float k){vec3 dx=dFdx(w),dy=dFdy(w);vec3 a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=(a*dFdx(h)+b*dFdy(h))*sign(d)/max(abs(d),1e-6);float l=length(g)*k;return normalize(n-g*k/(1.+l*.6));}
  void main(){int m=int(sz.w+.5);vec3 n=normalize(N);vec3 L=rot(vec4(-Q.xyz,Q.w),n);vec3 alb=col.rgb;float g=prm.x;float me=0.,sp=1.,occ=1.;vec3 emi=vec3(0.);vec2 tu=lp.xz/sz.xz+.5;tu.y=1.-tu.y;vec2 fu=lp.xy/sz.xy+.5;
    float gr=smoothstep(0.,1.6,w.y);if(w.y>=-.02&&w.z<3.)occ=mix(.55,1.,gr);
    if(m==1){ // circuit imprimé : vernis, pistes, trous, sérigraphie ; tranche en couches de cuivre et de verre
      occ=1.;if(L.y>.5){vec4 t=texture(pcb,w.xz/32.);float tr=t.r,pad=t.g,sk=t.b;float fi=fb(w.xz*26.);alb=col.rgb*(.75+.35*fi)*(1.+tr*.75);g=.30+.16*fi;sp=1.4;me=0.;n=bump(n,(tr*.5+pad*.9)*.035,1.);
        vec3 go=vec3(1.,.70,.30);alb=mix(alb,go,pad);me=mix(me,1.,pad);g=mix(g,.26,pad);alb=mix(alb,vec3(.86,.87,.83),sk*.85*(1.-pad));g=mix(g,.7,sk);alb*=1.-t.a*.93;me*=1.-t.a;}
      else{float y=-lp.y+sz.y*.5;float f=fract(y*2.3);float cu=smoothstep(.02,.05,f)*smoothstep(.20,.17,f);float wv=ns(vec2((w.x+w.z)*30.,y*9.))*.5+ns(vec2((w.x+w.z)*7.,y*60.))*.5;alb=mix(vec3(.17,.155,.085)*(.6+.5*wv),vec3(.95,.48,.24),cu);me=cu*.95;g=mix(.62,.3,cu);occ*=mix(1.,.35,clamp(y*.6,0.,1.));float vm=smoothstep(.07,.05,y)+smoothstep(sz.y-.07,sz.y-.05,y);alb=mix(alb,col.rgb,vm);me*=1.-vm;n=bump(n,cu*.03+wv*.006,1.);}}
    else if(m==2){me=1.;float br=prm.y;if(br>0.){float s=ns(vec2(lp.x*3.,(lp.z+lp.y*.7)*160.))*.6+ns(vec2(lp.x*9.,(lp.z+lp.y)*60.))*.4;g+=(s-.5)*.16*br;n=normalize(n+vec3(0.,0.,(s-.5)*.09*br));}alb*=.9+.14*ns(w.xy*1.7+w.z);if(prm.z>0.&&L.y>.5){float t=lab(fit(tu,sz.xz),prm.z);alb=mix(alb,vec3(.05),t*.85);g=mix(g,.6,t);}}
    else if(m==3){ // boîtier époxy moulé, marquage laser
      float s=ns(lp.xz*52.+lp.y*40.)*.6+ns(lp.xy*90.+lp.z*50.)*.4;alb*=.8+.5*s;g=.56+.12*s;n=bump(n,s*.007,1.);float t=0.;if(prm.w<.5){if(L.y>.5){t=lab(fit(tu,sz.xz),prm.z);vec2 d=lp.xz-vec2(-sz.x*.5+.32,sz.z*.5-.32);float r=length(d);float dm=smoothstep(.15,.13,r)*step(.8,sz.x);alb*=1.-.45*dm;g=mix(g,.35,dm);}}else if(L.z>.5)t=lab(fit(fu,sz.xy),prm.z);alb=mix(alb,vec3(.68,.69,.66),t*.8);}
    else if(m==4){emi=col.rgb*prm.y;alb=col.rgb*.3;if(prm.z>0.){float t=lab(prm.w<.5?tu:fit(fu,sz.xy),prm.z);emi=mix(emi*.12,emi,t);}}
    else if(m==5){float s=ns(lp.xy*40.+lp.z*31.);alb*=.92+.12*s;g=max(g,.2);if(prm.z>0.){float t=prm.w<.5?(L.y>.5?lab(fit(tu,sz.xz),prm.z):0.):(L.z>.5?lab(fit(fu,sz.xy),prm.z):0.);float lum=dot(col.rgb,vec3(.4));alb=mix(alb,lum>.45?vec3(.03):vec3(.9),t*.92);}}
    else if(m==6){ // condensateur : manchon imprimé, tête en aluminium rainurée
      float r=length(lp.xz)/(sz.x*.5);if(L.y>.6&&r<.93){me=1.;alb=vec3(.86,.87,.89);float a=min(abs(lp.x),abs(lp.z));float cr=smoothstep(.03,.012,a)*step(r,.72);g=.24+.12*ns(vec2(atan(lp.x,lp.z)*2.,r*70.));alb*=1.-.75*cr;n=bump(n,-cr*.03,1.);}
      else{float an=atan(lp.x,lp.z);g=.27;sp=1.4;float ba=smoothstep(.52,.50,abs(an-1.05));float mi=step(.5,fract(lp.y*1.35))*step(abs(an-1.05),.16)*step(.42,fract(lp.y*1.35+.02));alb=mix(alb,vec3(.80,.82,.84),ba);alb=mix(alb,vec3(.06),ba*step(.62,fract(lp.y*.9))*step(fract(lp.y*.9),.74)*step(abs(an-1.05),.25));float t=lab(fit(vec2((an+1.02)/1.5,fu.y*1.15-.075),vec2(sz.x*.75,sz.y*.87)),prm.z);alb=mix(alb,vec3(.86,.88,.9),t*(1.-ba));float rg=smoothstep(.06,0.,abs(lp.y-(sz.y*.5-.34)));n=bump(n,-rg*.05,1.);}}
    else if(m==7){ // tissu : mailles fines et duvet (20 : sculpture peinte)
      vec2 q=(abs(L.z)>.55?lp.xy:abs(L.x)>.55?lp.zy:lp.xz)*150.;float fa=1.-smoothstep(.12,.7,max(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y)))));float we=sin(q.x)*sin(q.y)*fa;alb*=.93+.06*we+.09*ns(lp.xy*7.+lp.z*5.);g=.84;sp=.5;n=bump(n,we*.0004,1.);float fz=pow(1.-max(dot(n,normalize(eye-w)),0.),3.);emi=alb*fz*.35*env(n,1.)*3.;}
    else if(m==8){ // canal du transistor : flot d'électrons
      float on=prm.y;float x=w.x*1.6-T*7.;float f=fb(vec2(x*.8,w.z*2.2+lp.y*3.))+.5*ns(vec2(x*2.7,w.z*6.));float st=pow(f,2.2)*2.2;vec2 c=vec2(fract((w.x-T*5.)*.9),fract(w.z*.9+.5*floor((w.x-T*5.)*.9)));float bl=smoothstep(.26,.06,length((c-.5)*vec2(1.,1.)))*step(.5,L.y);
      float ed=max(smoothstep(sz.x*.5-.10,sz.x*.5-.02,abs(lp.x)),smoothstep(sz.z*.5-.10,sz.z*.5-.02,abs(lp.z)));vec3 hot=mix(col.rgb,vec3(1.),.55);emi=mix(col.rgb*ed*.35,(col.rgb*(.35+st)+hot*bl*3.2+col.rgb*ed*2.2)*1.1,on);alb=vec3(.02,.03,.05);g=.12;sp=2.;if(on<.5){float scr=step(.5,fract((w.x+w.z)*2.));if(ed<.5&&scr<.5)discard;emi*=.8;}}
    else if(m==9){ // cube mémoire en acrylique : chiffre lumineux au centre, bords polis
      vec3 v=normalize(w-eye);vec3 r=rot(vec4(-Q.xyz,Q.w),refract(v,n,.72));vec3 q=lp;float t=0.;if(abs(r.z)>.05){float k=-q.z/r.z;vec3 h=q+r*k;if(k>0.)t=lab(h.xy/(sz.xy*.86)+.5,prm.z);}float on=prm.y;alb=vec3(.02);g=.05;sp=2.2;vec3 e=abs(lp)/(sz.xyz*.5);float ed=smoothstep(.80,.97,max(min(e.x,e.y),max(min(e.y,e.z),min(e.x,e.z))));emi=col.rgb*(ed*(.5+on*.9)+t*(on>.5?5.:1.6)+.05+on*.10);}
    else if(m==11){float v=dot(n,normalize(eye-w));vec2 c=fract(w.xz*1.7);float li=step(.94,max(c.x,c.y));vec2 c2=floor(w.xz*6.8);float bk=h1(c2);vec3 ir=.5+.5*cos(6.28*(v*1.6+bk*.22+vec3(0.,.33,.67)));alb=mix(vec3(.12,.12,.15),ir,.55)*(.35+.5*bk)*(1.-li*.6);me=.9;g=.22;}
    else if(m==12){float x=lp.x*.08+lp.z*.1;emi=(.5+.5*cos(6.28*(x-T*.12+vec3(0.,.33,.67))+col.rgb))*prm.y;alb=vec3(.3);}
    else if(m==13){ // écran OLED d'un module
      if(L.z>.5){vec2 s=sz.xy;vec2 q=abs(lp.xy)/(s*.5);float in1=step(q.x,.93)*step(q.y,.84);float t=lab(fit(vec2(fu.x,fu.y),s),prm.z)*in1;alb=vec3(.01);g=.08;sp=2.;emi=col.rgb*t*2.6+col.rgb*in1*.025*(1.+step(.5,fract(lp.y*26.)));}else alb=vec3(.02);}
    else if(m==14){float s=fb(lp.xz*3.+w.xz);me=1.;alb=vec3(.80,.82,.85);g=.24+s*.2;n=bump(n,s*.05,1.);}
    else if(m==15){float r=length(lp.xy);float a=atan(lp.y,lp.x);float s=fb(vec2(a*2.+r*3.-T*2.,r*3.-T*1.5));float k=smoothstep(sz.x*.5,sz.x*.1,r);emi=col.rgb*(s*2.4+pow(k,3.)*3.)*k*prm.y;o=vec4(emi,clamp(k*1.4,0.,1.));return;}
    else if(m==16){float s=fb(vec2(w.y*3.-T*9.,w.x*5.+T*3.));float x=abs(lp.x+(s-.45)*.7);float k=smoothstep(.10,0.,x)*3.+exp(-x*5.)*.7;emi=col.rgb*k*prm.y+vec3(1.)*smoothstep(.05,0.,x)*2.*prm.y;o=vec4(emi,clamp(k*.7,0.,1.)*prm.y);return;}
    float ge=length(fwidth(n));g=clamp(sqrt(g*g+min(ge*ge*.35,.18)),.06,1.);
    vec3 c=shade(w,n,alb,g,me,sp,occ)+emi;o=vec4(fog(c,w),1.);}`;
  const PVS = `#version 300 es
  layout(location=0) in vec4 p;layout(location=1) in vec4 c;uniform mat4 VP;uniform float px;out vec4 k;void main(){gl_Position=VP*vec4(p.xyz,1.);gl_PointSize=clamp(p.w*px/gl_Position.w,1.,90.);k=c;}`;
  const PFS = `#version 300 es
  precision mediump float;in vec4 k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),1.8);o=vec4(k.rgb*a*k.a,0.);}`;
  const QVS = `#version 300 es
  layout(location=0) in vec2 a;out vec2 u;void main(){u=a;gl_Position=vec4(a*2.-1.,0.,1.);}`;
  const DOWN = `#version 300 es
  precision highp float;in vec2 u;out vec4 o;uniform sampler2D tx;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 s=min(texture(tx,u+d*px).rgb,vec3(24.));if(th>0.){float l=max(s.r,max(s.g,s.b));s*=max(l-th,0.)/max(l,.001);}c+=s/(1.+max(s.r,max(s.g,s.b))*(th>0.?.08:0.));}o=vec4(c*.25,1.);}`;
  const UP = `#version 300 es
  precision highp float;in vec2 u;out vec4 o;uniform sampler2D tx;uniform vec2 px;void main(){vec3 c=texture(tx,u).rgb*4.;c+=(texture(tx,u+vec2(px.x,0.)).rgb+texture(tx,u-vec2(px.x,0.)).rgb+texture(tx,u+vec2(0.,px.y)).rgb+texture(tx,u-vec2(0.,px.y)).rgb)*2.;c+=texture(tx,u+px).rgb+texture(tx,u-px).rgb+texture(tx,u+vec2(px.x,-px.y)).rgb+texture(tx,u+vec2(-px.x,px.y)).rgb;o=vec4(c/16.,1.);}`;
  const AO = `#version 300 es
  precision highp float;in vec2 u;out vec4 o;uniform highp sampler2D dp;uniform vec2 px;uniform vec4 pj;${NOISE}
  float lz(vec2 q){float d=texture(dp,q).r*2.-1.;return pj.w/(pj.z+d);}vec3 vp(vec2 q){float z=lz(q);return vec3((q*2.-1.)*z/pj.xy,z);}
  void main(){vec3 p=vp(u);if(p.z>60.){o=vec4(1.);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(n.z>0.)n=-n;float a=h1(gl_FragCoord.xy)*6.28;float R=1.15/p.z*pj.y*.5;float s=0.;for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;float t=a+f*15.;vec3 q=vp(u+vec2(cos(t)*px.x/px.y,sin(t))*R*f)-p;float d2=dot(q,q);s+=max(dot(q,n)-.03*p.z*.1,0.)/(d2+.06)*smoothstep(4.,0.,d2);}o=vec4(vec3(clamp(1.-s*.17,0.,1.)),1.);}`;
  const END = `#version 300 es
  precision highp float;in vec2 u;out vec4 o;uniform sampler2D tx;uniform sampler2D bl;uniform sampler2D hf;uniform sampler2D ao;uniform highp sampler2D dp;uniform vec2 px;uniform vec4 pj;uniform float T;uniform vec2 foc;uniform float flash;${NOISE}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){float d=texture(dp,u).r*2.-1.;float z=pj.w/(pj.z+d);float coc=clamp((z-foc.x)/foc.y,0.,1.)+clamp((foc.x-6.5-z)/3.,0.,1.);coc=smoothstep(.0,1.,coc);vec2 v=u-.5;vec3 c=texture(tx,u).rgb;vec3 b=texture(hf,u).rgb*.4;for(int i=0;i<6;i++){float a=float(i)*1.047;b+=texture(hf,u+vec2(cos(a),sin(a))*px*5.*coc).rgb*.1;}c=mix(c,b,coc*.95);
    float s=0.;for(int i=0;i<4;i++)s+=texture(ao,u+(vec2(float(i%2),float(i/2))-.5)*px*3.).r;c*=mix(1.,s*.25,1.-coc*.7);c+=texture(bl,u).rgb*.42;c*=1.-dot(v,v)*.85;c=aces(c*.98);c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),.22);c+=(h1(u*917.+fract(T))-.5)*.014;o=vec4(mix(c,vec3(1.),flash),1.);}`;

  const progs = {};
  function prog(k, v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(k + ' ' + gl.getShaderInfoLog(o)); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(k + ' ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, a.name); } progs[k] = { p, u }; }
  const use = k => { gl.useProgram(progs[k].p); return progs[k].u; };
  function tex(w, h, ifmt, fmt, type, filt, data = null) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  function imgTex(src, repeat, srcFmt) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }
  const fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f; };

  // ------------------------------------------------------------ étiquettes : 128 cases de texte par niveau
  const lc = document.createElement('canvas'); lc.width = lc.height = 2048; const lx = lc.getContext('2d', { willReadFrequently: false }); let labs = {}, nl = 0, dirty = true;
  function label(t, o = {}) { const k = t + '|' + (o.f || '') + (o.i || ''); if (labs[k]) return labs[k]; if (nl > 126) return 0; const x = nl % 8 * 256, y = Math.floor(nl / 8) * 128, L = String(t).split('\n'); lx.save(); lx.beginPath(); lx.rect(x, y, 256, 128); lx.clip(); lx.fillStyle = '#fff'; lx.textAlign = 'center'; lx.textBaseline = 'middle'; let s = o.s || Math.min(104, 116 / L.length); const F = q => `700 ${q}px "Saira Condensed","Arial Narrow",sans-serif`; lx.font = F(s); const m = Math.max(...L.map(l => lx.measureText(l).width)); if (m > 236) { s *= 236 / m; lx.font = F(s); } L.forEach((l, i) => lx.fillText(l, x + 128, y + 67 + (i - (L.length - 1) / 2) * s * 1.02)); lx.restore(); dirty = true; return labs[k] = ++nl; }
  function clearLabels() { labs = {}; nl = 0; lx.fillStyle = '#000'; lx.fillRect(0, 0, 2048, 2048); dirty = true; }

  // ------------------------------------------------------------ texture du circuit imprimé (pistes, pastilles, sérigraphie, trous)
  function pcbTex() { const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const chans = []; let sd = 77; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    const wrap = f => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); f(); g.restore(); } }; let g; const lay = fn => { const k = document.createElement('canvas'); k.width = k.height = S; g = k.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; fn(); chans.push(g.getImageData(0, 0, S, S).data); };
    const via = [], pads = []; const runs = []; for (let k = 0; k < 70; k++) { let x = Math.floor(R() * 128) * 16, y = Math.floor(R() * 128) * 16, d = Math.floor(R() * 4) * 2; const n = 1 + Math.floor(R() * 7), seg = [], w = R() < .15 ? 14 : 4.5; for (let i = 0; i < 3 + R() * 4; i++) { const l = 32 * (1 + Math.floor(R() * 7)); seg.push([d, l]); d = (d + (R() < .5 ? 1 : 7)) % 8; } for (let j = 0; j < (w > 9 ? 1 : n); j++) { const a = seg[0][0] * Math.PI / 4, px = [x - Math.sin(a) * j * 12, y + Math.cos(a) * j * 12], pts = [px]; for (const [q, l] of seg) { const b = q * Math.PI / 4, p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(b) * l, p[1] + Math.sin(b) * l]); } runs.push([pts, w]); via.push([...pts[0], w > 9 ? 13 : 7], [...pts[pts.length - 1], w > 9 ? 13 : 7]); } }
    for (let k = 0; k < 150; k++) via.push([R() * S, R() * S, 5.5]); for (let k = 0; k < 34; k++) { const x = R() * S, y = R() * S, n = 2 + Math.floor(R() * 5); for (let i = 0; i < n; i++) pads.push([x + i * 22, y, 13, 26]); }
    lay(() => wrap(() => { for (const [p, w] of runs) { g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } }));
    lay(() => wrap(() => { for (const [x, y, r] of via) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } for (const p of pads) g.fillRect(...p); }));
    lay(() => wrap(() => { sd = 991; g.lineWidth = 2.5; g.font = '600 26px "Saira Condensed",sans-serif'; for (let k = 0; k < 90; k++) { const x = R() * S, y = R() * S, q = R(); g.fillText(['R', 'C', 'U', 'Q', 'L', 'D', 'TP', 'JP'][Math.floor(R() * 8)] + Math.floor(R() * 400), x, y); if (q < .45) g.strokeRect(x - 8, y + 10, 70 + R() * 80, 40 + R() * 50); else if (q < .6) { g.beginPath(); g.arc(x + 30, y + 50, 34, 0, 7); g.stroke(); } } }));
    lay(() => wrap(() => { for (const [x, y, r] of via) { g.beginPath(); g.arc(x, y, r * .45, 0, 7); g.fill(); } }));
    const im = new ImageData(S, S); for (let i = 0; i < S * S * 4; i += 4) for (let q = 0; q < 4; q++) im.data[i + q] = chans[q][i]; return im; }

  // ------------------------------------------------------------ mise en place
  let vb, qv, T = {}, F = {}, aniso, floatOK, stat = [], dyn = {}, SMS = 2048, pvao, pbuf, pdat = new Float32Array(8 * 1400), pn = 0, lights = [], th = {}, cam = { e: [0, 4, 15], c: [0, 2, 0], f: .68 }, VP, proj, lastV = 0, res = 1;
  const STR = 80;
  function initGL(canvas) { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', depth: false }); if (!gl) return false; aniso = gl.getExtension('EXT_texture_filter_anisotropic'); floatOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    samples = Math.min(2, gl.getParameter(gl.MAX_SAMPLES)); prog('main', VS, FS); prog('ink', INKVS, INKFS); prog('bd', VS, FSB); prog('dep', VS, DEPTHFS); prog('pt', PVS, PFS); prog('down', QVS, DOWN); prog('up', QVS, UP); prog('ao', QVS, AO); prog('end', QVS, END);
    vb = gl.createBuffer(); qv = gl.createVertexArray(); gl.bindVertexArray(qv); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    pvao = gl.createVertexArray(); pbuf = gl.createBuffer(); gl.bindVertexArray(pvao); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, pdat.byteLength, gl.DYNAMIC_DRAW); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); }
    T.sm = tex(SMS, SMS, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); F.sm = fbo(null, T.sm); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); T.sf = tex(SMS, SMS, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); F.sf = fbo(null, T.sf); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    T.pcb = imgTex(pcbTex(), true); T.atl = imgTex(lc); return true; }
  const IFMT = () => floatOK ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  function size(w, h) { W = Math.max(2, Math.round(w * res)); H = Math.max(2, Math.round(h * res)); gl.canvas.width = W; gl.canvas.height = H; for (const k of Object.keys(T)) if (/^(c|d|b\d|h|ao)$/.test(k)) gl.deleteTexture(T[k]); for (const k of Object.keys(F)) if (k !== 'sm' && k !== 'sf') gl.deleteFramebuffer(F[k]); if (T.rc) { gl.deleteRenderbuffer(T.rc); gl.deleteRenderbuffer(T.rd); } const f = IFMT();
    T.c = tex(W, H, ...f, gl.LINEAR); T.d = tex(W, H, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); F.c = fbo(T.c, T.d); if (samples > 1) { T.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f[0], W, H); T.rd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, W, H); F.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rd); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { samples = 1; } }
    const s = k => [Math.max(2, W >> k), Math.max(2, H >> k)]; T.h = tex(...s(1), ...f, gl.LINEAR); F.h = fbo(T.h); T.ao = tex(...s(1), gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); F.ao = fbo(T.ao); for (let k = 1; k <= 6; k++) { T['b' + k] = tex(...s(k), ...f, gl.LINEAR); F['b' + k] = fbo(T['b' + k]); } }
  const DOWN1 = [[7, 'quality']];

  // ------------------------------------------------------------ instances
  // o : { f forme, p position, s taille, r rayon, q rotation, m matière, c couleur, a [rugosité, x, étiquette, y] }
  const enc = (A, o) => { const q = o.q || [0, 0, 0, 1], s = o.s, c = o.c || [1, 1, 1], a = o.a || [.5, 0, 0, 0], mi = Math.min(s[0], s[1], s[2]) * .499; A.push(q[0], q[1], q[2], q[3], o.p[0], o.p[1], o.p[2], /^(ring|tube)/.test(o.f) ? o.r || 0 : Math.min(o.r === undefined ? .04 : o.r, mi), s[0], s[1], s[2], o.m || 0, c[0], c[1], c[2], 0, a[0] || 0, a[1] || 0, a[2] || 0, a[3] || 0); };
  function vao(buf, f, off = 0) { const v = gl.createVertexArray(), m = forms[f].F; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, m ? mb : vb); if (m) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, k * 12 + (m ? forms[f].base * 36 : 0)); } gl.bindBuffer(gl.ARRAY_BUFFER, buf); for (let k = 0; k < 5; k++) { gl.enableVertexAttribArray(3 + k); gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, STR, off + k * 16); gl.vertexAttribDivisor(3 + k, 1); } return v; }
  function verse() { gl.bindVertexArray(null); mb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mb); gl.bufferData(gl.ARRAY_BUFFER, nmv * 36, gl.STATIC_DRAW); let o = 0; for (const f of MV) { gl.bufferSubData(gl.ARRAY_BUFFER, o, f); o += f.byteLength; } ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, nmi * 2, gl.STATIC_DRAW); o = 0; for (const i of MI) { gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, o, i); o += i.byteLength; } MV.length = MI.length = 0; for (const k in forms) if (forms[k].F) { forms[k].F = 1; forms[k].I = 0; } }
  let mb, ib, ox = 1e9;
  function build(list) { ox = 1e9; if (MV.length) verse(); for (const s of stat) { gl.deleteVertexArray(s.v); gl.deleteBuffer(s.b); } stat = []; for (const k in dyn) { gl.deleteVertexArray(dyn[k].v); gl.deleteBuffer(dyn[k].b); } dyn = {};
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); const g = {}; for (const o of list) { const k = o.f + '|' + Math.floor(o.p[0] / 18) + '|' + (o.far ? 1 : 0); (g[k] = g[k] || []).push(o); }
    for (const k in g) { const a = [], [f, , far] = k.split('|'); let x0 = 1e9, x1 = -1e9; for (const o of g[k]) { enc(a, o); const h = Math.hypot(...o.s) * .5 + (o.pad || 0); x0 = Math.min(x0, o.p[0] - h); x1 = Math.max(x1, o.p[0] + h); } const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); stat.push({ v: vao(b, f), b, f, n: g[k].length, x0, x1, far: +far }); } }
  const dl = {}, bd = {}, ch = {}; const add = o => { const t = o.bd ? ch : o.m === 15 || o.m === 16 ? bd : dl; enc(t[o.f] = t[o.f] || [], o); };
  function flushDyn(src, tag) { const out = []; for (const f in src) { const a = src[f]; if (!a.length) continue; const k = tag + f; let d = dyn[k]; if (!d) { const b = gl.createBuffer(); d = dyn[k] = { b, v: vao(b, f), cap: 0 }; } gl.bindBuffer(gl.ARRAY_BUFFER, d.b); const n = new Float32Array(a); if (n.length > d.cap) { gl.bufferData(gl.ARRAY_BUFFER, n, gl.DYNAMIC_DRAW); d.cap = n.length; } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, n); out.push({ v: d.v, f, n: a.length / 20 }); a.length = 0; } return out; }
  const particle = (x, y, z, s, r, g, b, a) => { if (pn < 1400) pdat.set([x, y, z, s, r, g, b, a], pn++ * 8); };
  const light = (x, y, z, R, r, g, b) => lights.push([x, y, z, R, r, g, b]);
  const bindT = (u, t, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); };
  function litU(u, SM) { gl.uniform3fv(u.eye, cam.e); gl.uniform3fv(u.sun, th.sun); gl.uniform3fv(u.sunC, th.sunC); gl.uniform3fv(u.amb, th.amb); gl.uniform3fv(u.fogC, th.fog); gl.uniform3fv(u.acc1, th.acc1); gl.uniform3fv(u.acc2, th.acc2); gl.uniformMatrix4fv(u.SM, false, SM); gl.uniform1f(u.T, time); const a = new Float32Array(48), b = new Float32Array(48); lights.sort((p, q) => Math.abs(p[0] - cam.c[0]) - Math.abs(q[0] - cam.c[0])).slice(0, 12).forEach((l, i) => { a.set(l.slice(0, 4), i * 4); b.set([l[4], l[5], l[6], 1], i * 4); }); gl.uniform4fv(u.lp4, a); gl.uniform4fv(u.lc4, b); bindT(u.sh, T.sm, 3); }
  const pass = (p, f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); return use(p); }, quad = () => { gl.bindVertexArray(qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const project = (x, y, z) => { if (!VP) return [.5, .5]; const v = VP, w = v[3] * x + v[7] * y + v[11] * z + v[15]; return [((v[0] * x + v[4] * y + v[8] * z + v[12]) / w * .5 + .5), .5 - (v[1] * x + v[5] * y + v[9] * z + v[13]) / w * .5]; };
  function setCam(e, c, f, roll = 0) { cam = { e, c, f }; proj = M.persp(f, W / H, .5, 130); VP = M.mul(proj, M.look(e, c, [Math.sin(roll), Math.cos(roll), 0])); }

  function render(t, opt = {}) {
    time = t; if (dirty) { gl.bindTexture(gl.TEXTURE_2D, T.atl); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, lc); gl.generateMipmap(gl.TEXTURE_2D); dirty = false; }
    const D = flushDyn(dl, 'd'), B = flushDyn(bd, 'b'), C = flushDyn(ch, 'c'), cx = cam.c[0], vis = stat.filter(s => s.x1 > cx - (s.far ? 46 : 27) && s.x0 < cx + (s.far ? 46 : 27)), draw = L => { for (const s of L) { const f = forms[s.f]; gl.bindVertexArray(s.v); if (f.F) gl.drawElementsInstanced(gl.TRIANGLES, f.count, gl.UNSIGNED_SHORT, f.first * 2, s.n); else gl.drawArraysInstanced(gl.TRIANGLES, f.first, f.count, s.n); } };
    // ombres
    const S = 22, snap = Math.round(cx), neuf = snap !== ox, c = [snap, 2, -5], e = [c[0] + th.sun[0] * 40, c[1] + th.sun[1] * 40, c[2] + th.sun[2] * 40], SM = M.mul(M.ortho(-S, S, -S * .8, S * .8, 5, 85), M.look(e, c, [0, 1, 0]));
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); let u; gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); if (neuf) { ox = snap; u = pass('dep', F.sf, SMS, SMS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.VP, false, SM); draw(stat.filter(s => !s.far && s.x1 > snap - 28 && s.x0 < snap + 28)); } gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.sf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.sm); gl.blitFramebuffer(0, 0, SMS, SMS, 0, 0, SMS, SMS, gl.DEPTH_BUFFER_BIT, gl.NEAREST); u = pass('dep', F.sm, SMS, SMS); gl.uniformMatrix4fv(u.VP, false, SM); draw(D); draw(C); gl.disable(gl.CULL_FACE); gl.disable(gl.POLYGON_OFFSET_FILL);
    // scène
    u = pass('main', samples > 1 ? F.ms : F.c, W, H); gl.clearColor(...th.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.uniformMatrix4fv(u.VP, false, VP); litU(u, SM); bindT(u.pcb, T.pcb, 1); bindT(u.atl, T.atl, 2); draw(D); draw(vis); if (C.length) { u = use('bd'); gl.uniformMatrix4fv(u.VP, false, VP); litU(u, SM); draw(C); u = use('ink'); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.oe, cam.e); gl.uniform1f(u.ep, .0155); gl.cullFace(gl.FRONT); draw(C); gl.cullFace(gl.BACK); } gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.depthMask(false); if (B.length) { gl.blendFunc(gl.ONE, gl.ONE); u = use('main'); draw(B); } if (pn) { gl.blendFunc(gl.ONE, gl.ONE); u = use('pt'); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform1f(u.px, H / Math.tan(cam.f / 2) * .5); gl.bindVertexArray(pvao); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pdat.subarray(0, pn * 8)); gl.drawArrays(gl.POINTS, 0, pn); } gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (samples > 1) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.c); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
    // demi-taille (flou de profondeur), halo, occlusion
    const s = k => [Math.max(2, W >> k), Math.max(2, H >> k)], pj = [proj[0], proj[5], proj[10], proj[14]]; u = pass('down', F.h, ...s(1)); bindT(u.tx, T.c, 0); gl.uniform2f(u.px, .5 / W, .5 / H); gl.uniform1f(u.th, 0); quad(); u = pass('down', F.b1, ...s(1)); gl.uniform1f(u.th, .95); quad(); gl.uniform1f(u.th, 0); for (let k = 2; k <= 6; k++) { pass('down', F['b' + k], ...s(k)); bindT(u.tx, T['b' + (k - 1)], 0); const q = s(k - 1); gl.uniform2f(u.px, 1 / q[0], 1 / q[1]); quad(); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); u = use('up'); for (let k = 5; k >= 1; k--) { pass('up', F['b' + k], ...s(k)); bindT(u.tx, T['b' + (k + 1)], 0); const q = s(k + 1); gl.uniform2f(u.px, 1 / q[0], 1 / q[1]); quad(); } gl.disable(gl.BLEND);
    u = pass('ao', F.ao, ...s(1)); bindT(u.dp, T.d, 0); gl.uniform2f(u.px, 1 / W, 1 / H); gl.uniform4fv(u.pj, pj.map((v, i) => i === 3 ? v : v)); quad();
    u = pass('end', null, W, H); bindT(u.tx, T.c, 0); bindT(u.bl, T.b1, 1); bindT(u.hf, T.h, 2); bindT(u.ao, T.ao, 4); bindT(u.dp, T.d, 5); gl.uniform2f(u.px, 1 / W, 1 / H); gl.uniform4fv(u.pj, pj); gl.uniform1f(u.T, t); gl.uniform2f(u.foc, opt.focus || 19.5, opt.range || 26); gl.uniform1f(u.flash, opt.flash || 0); quad();
    lights.length = 0; pn = 0;
  }
  return { mirror, maillages, init: initGL, size, build, add, tube, label, clearLabels, light, particle, render, setCam, project, quat, qmul, qdir, theme: t => { th = t; t.sun = nrm(t.sun); }, get res() { return res; }, set res(v) { res = v; }, get samples() { return samples; }, set samples(v) { samples = v; }, resetTubes() { for (const k in forms) if (/^tube/.test(k)) delete forms[k]; const e = Math.max(...Object.values(forms).map(f => f.F ? 0 : f.first + f.count)); V.length = e * 9; }, get gl() { return gl; } };
})();
