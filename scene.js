// The glass behind the page: a chat bubble that turns as you scroll, closes
// into a glass cube for "Secured by design", a web of light above and a field
// of dots below. One full-screen WebGL canvas, drawn small and scaled up (the
// grain hides it). Each section says where the bubble goes in data-scene.
(() => {
  const canvas = document.getElementById('scene');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { document.documentElement.classList.add('no-gl'); return; }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const vert = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const frag = `
precision highp float;
uniform vec2 R;uniform float T;
uniform vec3 O;      // bubble offset x, y and scale
uniform float A;     // bubble opacity
uniform float M;     // 0 bubble, 1 inside a cube
uniform float G;     // dot field
uniform float W;     // web of light
uniform float S;     // scroll turn
uniform float F;     // fade in

float h11(float n){return fract(sin(n)*43758.5453);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}

// cell edges: bright veins like light through water
float web(vec2 p){
  vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y);vec2 o=h22(i+g);o=.5+.45*sin(T*.25+6.2831*o);
    float d=length(g+o-f);
    if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
  return d2-d1;
}

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sdRB(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}

vec3 tr(vec3 p){
  p.xy-=O.xy;p/=O.z*mix(1.,.56,M);
  float a=.55*sin(T*.21)+S*.55;
  p.xz*=rot(a);p.yz*=rot(.22*sin(T*.17+S*.7)+.12);p.xy*=rot(.1*sin(T*.13)+.08);
  return p;
}
float bub(vec3 p){
  float d=sdRB(p,vec3(1.0,.66,.30),.30);
  vec3 q=p-vec3(-.62,-.70,0.);q.xy*=rot(.65);
  d=smin(d,sdRB(q,vec3(.11,.24,.13),.11),.16);
  // three dots raised on the front
  vec3 c=p;c.x=c.x-clamp(floor(c.x/.5+.5),-1.,1.)*.5;
  d=smin(d,length(c-vec3(0.,.02,.27))-.15,.06);
  return d;
}
float map(vec3 p){return bub(tr(p))*O.z*mix(1.,.56,M);}
vec3 nrm(vec3 p){vec2 e=vec2(.002,-.002);
  return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}

// what the glass sees: a dark room with the web of light above
float env(vec3 d){
  float up=clamp(d.y*.5+.5,0.,1.);
  float w=smoothstep(.09,0.,web(d.xz/(abs(d.y)+.35)*2.6));
  return .02+.22*pow(up,3.)+w*.55*smoothstep(.0,.8,d.y);
}

vec2 box(vec3 ro,vec3 rd,vec3 b){
  vec3 m=1./rd,n=m*ro,k=abs(m)*b,t1=-n-k,t2=-n+k;
  float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);
  return (tn>tf||tf<0.)?vec2(-1):vec2(tn,tf);
}
float edge(vec3 p,float b){vec3 q=b-abs(p);
  float mid=q.x+q.y+q.z-min(q.x,min(q.y,q.z))-max(q.x,max(q.y,q.z));
  return smoothstep(.045*b,0.,mid)+.35*smoothstep(.16*b,0.,mid);}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
  vec3 ro=vec3(0,0,5.2),rd=normalize(vec3(uv,-1.75));
  float col=0.;

  // light from above
  float glow=exp(-pow(length(uv-vec2(0.,.62)),2.)*2.2);
  col+=.10*glow;

  // the web
  if(W>.01){
    vec2 wp=uv*vec2(5.5,7.)+vec2(0.,T*.05);
    float w=web(wp+vn(wp*.6+T*.06)*.9);
    float v=smoothstep(.045,.0,w)*.55+smoothstep(.22,.0,w)*.14;
    float m=exp(-pow(uv.x*1.9,2.)-pow((uv.y-.6)*2.6,2.));
    col+=W*v*m*.75*(.3+.7*vn(uv*3.+T*.15));
  }

  // the dot field: rows of dots on a rolling plain
  if(G>.01&&uv.y<.05){
    float f=0.;float cy=1.25;
    for(int i=0;i<44;i++){
      float z=1.6+float(i)*.22;
      float xw=uv.x*z*1.75;float sp=.13;
      float gx=floor(xw/sp+.5)*sp;
      float h=(vn(vec2(gx*1.1,z*1.3-T*.25))-.5)*.65+(vn(vec2(gx*3.,z*3.))-.5)*.12;
      float y=(h-cy)/(z*1.75);
      float dx=(xw-gx)/(z*1.75),dy=uv.y-y;
      float r=.0075/max(z*.45,1.);
      float fade=smoothstep(11.5,4.,z)*smoothstep(1.6,2.4,z);
      f+=smoothstep(r,r*.2,length(vec2(dx,dy)))*fade*(.55+h*1.4);
    }
    col+=G*min(f,1.)*.95;
    col+=G*.05*smoothstep(-.25,.02,uv.y)*smoothstep(.05,-.02,uv.y);
  }

  // the bubble (and the cube round it)
  if(A>.01){
    float sc=O.z;
    float hit=-1.;float t=0.;
    vec2 bs=box(ro-vec3(O.xy,0.),rd,vec3(1.7*sc));
    if(bs.y>0.){
      t=max(bs.x,0.);
      for(int i=0;i<80;i++){vec3 p=ro+rd*t;float d=map(p);if(d<.0015){hit=t;break;}t+=d;if(t>bs.y)break;}
    }
    float inner=-1.;
    if(hit>0.){
      vec3 p=ro+rd*hit,n=nrm(p);
      float fr=pow(1.-max(dot(-rd,n),0.),2.6);
      vec3 rf=reflect(rd,n),rr=refract(rd,n,.72);
      float spec=pow(max(dot(rf,normalize(vec3(-.2,1.,.35))),0.),22.);
      float body=env(rr)*.55+.03;
      // lit from above, falling to near black underneath
      float top=smoothstep(-.6,1.,n.y);
      body*=.35+.9*top;
      float sheen=pow(max(dot(n,normalize(vec3(-.25,.9,.5))),0.),3.)*.32;
      float tex=.8+.4*h21(floor(gl_FragCoord.xy)+floor(T*12.));
      inner=(body+sheen*.8)*tex+fr*(.5+1.1*env(rf))*(.45+.7*top)*tex+spec*1.2;
      col=mix(col,inner,A);
    }
    if(M>.01){
      vec3 bo=ro-vec3(O.xy,0.);
      vec3 rdc=rd;float a=T*.11+S*.6+.6;
      bo.xz*=rot(a);rdc.xz*=rot(a);bo.yz*=rot(.5);rdc.yz*=rot(.5);
      float b=.98*sc;
      vec2 c=box(bo,rdc,vec3(b));
      if(c.y>0.){
        vec3 pn=bo+rdc*c.x,pf=bo+rdc*c.y;
        float e=edge(pn,b)*.75+edge(pf,b)*.3;
        float face=.05+.12*(1.-abs(dot(normalize(pn),rdc)));
        float th=clamp((c.y-c.x)/(b*2.),0.,1.);
        float grainy=.75+.5*h21(gl_FragCoord.xy+T);
        float cube=face*grainy+e+th*.05;
        col=mix(col,col*.8+cube,M*A);
      }
    }
  }

  // grain and vignette
  float g=h21(gl_FragCoord.xy*.37+fract(T*7.)*91.);
  col+=(g-.5)*.07;
  col*=1.-.55*pow(length(uv*vec2(.8,1.)),2.);
  col*=F;
  gl_FragColor=vec4(vec3(col*.96,col*.97,col*1.03),1.);
}`;

  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) {
    console.warn('scene', e);
    document.documentElement.classList.add('no-gl');
    return;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['R', 'T', 'O', 'A', 'M', 'G', 'W', 'S', 'F'].forEach((k) => (U[k] = gl.getUniformLocation(prog, k)));

  // drawn small: about a third of a megapixel, less on phones
  let quality = innerWidth < 700 ? 0.42 : 0.5;
  function size() {
    const w = innerWidth, h = innerHeight;
    const k = Math.min(quality * Math.min(devicePixelRatio || 1, 2), Math.sqrt(420000 / (w * h)));
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size();
  addEventListener('resize', size);

  // where the bubble should be: blend the scene of the section in view with
  // the next one by how far the page has scrolled between them
  const keys = ['x', 'y', 's', 'a', 'm', 'g', 'w'];
  const def = { x: 0, y: 0, s: 1, a: 1, m: 0, g: 0, w: 1 };
  const stops = [...document.querySelectorAll('[data-scene]')].map((el) => {
    const v = Object.assign({}, def);
    el.dataset.scene.split(/\s+/).forEach((kv) => { const [k, n] = kv.split(':'); if (k in v) v[k] = parseFloat(n); });
    return { el, v };
  });
  const narrow = () => innerWidth < 800;
  function target() {
    const mid = innerHeight * 0.5;
    const pts = stops.map((s) => {
      const r = s.el.getBoundingClientRect();
      return { c: r.top + r.height * 0.5, v: s.v };
    });
    let a = pts[0], b = pts[0];
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].c <= mid) a = pts[i];
      if (pts[i].c > mid) { b = pts[i]; break; }
      b = pts[i];
    }
    let k = a === b ? 0 : (mid - a.c) / (b.c - a.c);
    k = Math.min(Math.max(k, 0), 1);
    k = k * k * (3 - 2 * k);
    const o = {};
    keys.forEach((n) => (o[n] = a.v[n] + (b.v[n] - a.v[n]) * k));
    if (narrow()) { o.x *= 0.25; o.s *= Math.min(Math.max((innerWidth / innerHeight) * 0.85, 0.36), 0.78); }
    return o;
  }
  const cur = Object.assign({}, target());
  let turn = 0;

  let visible = true, last = performance.now(), t0 = last, fps = [], running = true;
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible) { last = performance.now(); requestAnimationFrame(frame); }
  });

  function frame(now) {
    if (!visible) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    // drop the resolution once if the device struggles
    fps.push(dt);
    if (fps.length === 60) {
      const avg = fps.reduce((x, y) => x + y) / 60;
      if (avg > 1 / 40 && quality > 0.3) { quality *= 0.75; size(); }
      fps = [];
    }
    const tg = target();
    const ease = reduce ? 1 : 1 - Math.pow(0.0015, dt);
    keys.forEach((n) => (cur[n] += (tg[n] - cur[n]) * ease));
    turn += (scrollY * 0.0016 - turn) * ease;
    const time = reduce ? 6 : (now - t0) / 1000;
    const fade = reduce ? 1 : Math.min((now - t0) / 1400, 1);
    gl.uniform2f(U.R, canvas.width, canvas.height);
    gl.uniform1f(U.T, time + 6);
    gl.uniform3f(U.O, cur.x, cur.y, cur.s);
    gl.uniform1f(U.A, cur.a);
    gl.uniform1f(U.M, cur.m);
    gl.uniform1f(U.G, cur.g);
    gl.uniform1f(U.W, cur.w);
    gl.uniform1f(U.S, turn);
    gl.uniform1f(U.F, fade * fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (reduce) { running = false; return; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // reduced motion: one still frame, redrawn only when you scroll
  if (reduce) addEventListener('scroll', () => { if (!running) { running = true; requestAnimationFrame(frame); } }, { passive: true });
})();
