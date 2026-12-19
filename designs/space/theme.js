// Space: the board as a place you can fly through. Plain WebGL2, no libraries, nothing is downloaded.
// The scene fills the Space tab and stays alive behind every other view.
// page = star, branch = planet, sub-branch = moon, item = light in orbit, notes = ring around the planet.
(() => {
  'use strict';
  const A = window.Arktrak, TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* small vector kit */
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const dirOf = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; };
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* shaders */
  const NOISE = `
  float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
   return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
  const H = '#version 300 es\nprecision highp float;\n';
  const SH = {
    // nebula, painted once into a cube map
    bake: [H + 'const vec2 V[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 p;void main(){p=V[gl_VertexID];gl_Position=vec4(p,0,1);}',
      H + NOISE + `in vec2 p;uniform mat3 m;out vec4 o;void main(){vec3 d=normalize(m*vec3(p,1.));
      float a=fbm(d*2.2+fbm(d*3.1)*1.6),b=fbm(d*3.+11.),c=fbm(d*1.5+31.);
      float band=exp(-pow(d.y*1.7+.45*(c-.5),2.)*3.2);
      vec3 col=vec3(.012,.016,.04);
      col+=band*smoothstep(.42,.85,a)*mix(vec3(.12,.2,.55),vec3(.55,.16,.5),smoothstep(.35,.7,b))*.75;
      col+=smoothstep(.58,.9,b)*band*vec3(.1,.38,.5)*.55;
      col*=1.-.65*smoothstep(.5,.72,fbm(d*5.+3.))*band;
      float s=h3(floor(d*210.));col+=step(.9975,s)*vec3(.65,.75,1.)*(.25+.75*h3(floor(d*210.)+5.));
      o=vec4(col,1.);}`],
    sky: [H + 'const vec2 V[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));uniform mat3 m;uniform vec2 f;out vec3 d;void main(){vec2 p=V[gl_VertexID];d=m*vec3(p*f,1.);gl_Position=vec4(p,.9999,1);}',
      H + 'in vec3 d;uniform samplerCube s;out vec4 o;void main(){o=vec4(texture(s,d).rgb,1.);}'],
    // near stars: wrapped around the camera, so there is always depth; they stretch with speed
    dust: [H + `in vec4 a;uniform mat4 vp;uniform vec3 cam,vel;uniform float box;out float k;void main(){vec3 q=mod(a.xyz-cam+box*.5,box)-box*.5;
      float l=length(q);k=smoothstep(box*.5,box*.2,l)*smoothstep(1.,6.,l);vec3 w=cam+q-vel*a.w;gl_Position=vp*vec4(w,1.);k*=1.-a.w*.8;}`,
      H + 'in float k;out vec4 o;void main(){o=vec4(vec3(.75,.86,1.)*k*.9,0.);}'],
    ball: [H + 'uniform mat4 vp;uniform vec3 c,R,U;uniform float r,pad;out vec2 p;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;p*=pad;gl_Position=vp*vec4(c+(R*p.x+U*p.y)*r,1.);}',
      H + NOISE + `in vec2 p;uniform vec3 R,U,B,L,c1,c2;uniform float t,sd,hot;uniform int mode;out vec4 o;void main(){
      float q=length(p);
      if(mode==0){if(q>1.)discard;float z=sqrt(1.-q*q);vec3 n=R*p.x+U*p.y+B*z;float a=t*.12+sd*6.;vec3 s=vec3(n.x*cos(a)-n.z*sin(a),n.y,n.x*sin(a)+n.z*cos(a));
       if(hot>.5){float f=fbm(s*3.5+vec3(0.,t*.12,sd*9.)),g=fbm(s*8.-t*.1);vec3 col=mix(c1,c2,smoothstep(.3,.75,f+g*.3));col=mix(col,vec3(1.,.97,.9),pow(z,1.4)*.55);o=vec4(col*(1.05+.35*g),1.);return;}
       float w=fbm(s*2.4+sd*20.),b=sd>.5?fbm(vec3(s.y*5.+w*1.5,sd*7.,w)):fbm(s*3.6+w*1.8+sd*13.);
       vec3 col=mix(c1,c2,smoothstep(.28,.72,b));col=mix(col,vec3(.93,.96,1.),smoothstep(.72,.86,abs(s.y)+w*.22-.06)*step(sd,.5));
       float e=.02;float bump=sd>.5?0.:(fbm((s+L*e)*3.6+w*1.8+sd*13.)-b)*9.;
       float d=dot(n,L),lit=smoothstep(-.12,.65,d-bump*.22);
       col*=.075+lit*1.12;col+=mix(c2,vec3(.5,.75,1.),.6)*pow(1.-z,3.)*(.12+smoothstep(-.3,.6,d))*.95;
       o=vec4(col,1.);return;}
      // halo, added on top
      float d=dot(normalize(R*p.x+U*p.y+B*.2),L);
      float g=hot>.5?(exp(-(q-1.)*1.5)*.5+.16/(q*q))*smoothstep(1.,.25,(q-1.)/4.8):exp(-(q-1.)*9.)*(.1+.65*smoothstep(-.35,.8,d));
      if(q<.985)discard;o=vec4(mix(c2,hot>.5?c1:vec3(.45,.7,1.),.5)*g,0.);}`],
    ring: [H + 'uniform mat4 vp;uniform vec3 c,X,Z;uniform float r;out vec2 p;void main(){p=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*2.4;gl_Position=vp*vec4(c+(X*p.x+Z*p.y)*r,1.);}',
      H + NOISE + 'in vec2 p;uniform vec3 c2;uniform float sd;out vec4 o;void main(){float q=length(p);float a=smoothstep(1.45,1.5,q)*smoothstep(2.3,2.2,q)*(.25+.75*ns(vec3(q*22.,sd*40.,0.)))*(1.-.8*smoothstep(.03,.0,abs(q-1.92)));if(a<.02)discard;o=vec4(mix(c2,vec3(.85,.9,1.),.45)*a*.55,a*.6);}'],
    line: [H + 'in vec4 a;uniform mat4 vp;uniform vec3 c,X,Z;uniform float r;uniform int kind;out float u;void main(){vec3 w=kind==0?c+(X*a.x+Z*a.y)*r:mix(c,X,a.z);u=a.z;gl_Position=vp*vec4(w,1.);}',
      H + 'in float u;uniform vec4 col;uniform float t;uniform int kind;out vec4 o;void main(){float k=kind==0?1.:.22+1.6*pow(1.-fract(t*.22-u+1.),14.);o=vec4(col.rgb*col.a*k,0.);}'],
    dot: [H + 'in vec4 a;in vec4 b;uniform mat4 vp;uniform float h;out vec4 v;void main(){gl_Position=vp*vec4(a.xyz,1.);gl_PointSize=clamp(a.w*h/gl_Position.w,1.5,64.);v=b;}',
      H + 'in vec4 v;out vec4 o;void main(){float q=length(gl_PointCoord-.5)*2.;if(v.a>.5){if(q>.8)discard;o=vec4(v.rgb*(1.1-q),1.);return;}float g=exp(-q*q*9.)*1.3+exp(-q*q*2.5)*.3;g*=smoothstep(1.,.6,q);o=vec4(mix(v.rgb,vec3(1.),smoothstep(.35,0.,q)*.8)*g,0.);}'],
    ship: [H + 'in vec3 a;in vec3 n;in vec3 cl;uniform mat4 vp;uniform vec3 c,R,U,F;out vec3 N,C;void main(){N=R*n.x+U*n.y+F*n.z;C=cl;gl_Position=vp*vec4(c+R*a.x+U*a.y+F*a.z,1.);}',
      H + 'in vec3 N,C;uniform vec3 L;out vec4 o;void main(){o=vec4(C*(.22+.95*max(dot(normalize(N),L),0.))+C*.12,1.);}']
  };
  const PAL = [[[.06, .2, .42], [.3, .62, .6]], [[.45, .17, .1], [.9, .55, .3]], [[.2, .13, .4], [.62, .42, .85]], [[.1, .3, .22], [.65, .74, .42]], [[.5, .38, .24], [.93, .83, .62]], [[.08, .28, .5], [.6, .85, .97]], [[.42, .1, .24], [.93, .5, .52]], [[.2, .22, .28], [.62, .64, .7]]];
  const SUN = [[[1, .5, .14], [1, .86, .45]], [[.35, .6, 1], [.78, .9, 1]], [[1, .32, .16], [1, .68, .4]], [[.95, .75, .5], [1, .95, .84]]];

  const root = document.createElement('div'), cv = document.createElement('canvas'), layer = document.createElement('div');
  const hud = document.createElement('div'), spd = document.createElement('div');
  root.className = 'uz'; hud.className = 'hud'; spd.className = 'spd';
  hud.innerHTML = '<button data-u="home">Overview</button><button data-u="fly" aria-pressed="false">Fly the ship</button><span></span>';
  root.append(cv, layer, hud, spd);
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) { A.addView('space', 'Space', (el) => { el.innerHTML = '<h2>Space could not open</h2><p class="lead">WebGL2 is off on this computer. The other views still work.</p>'; }); return; }

  const P = {};
  for (const [k, [vs, fs]] of Object.entries(SH)) {
    const p = gl.createProgram();
    for (const [ty, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Space ' + k + ': ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    P[k] = { p, u };
  }
  const f3 = (l, v) => gl.uniform3f(l, v[0], v[1], v[2]);
  function mesh(prog, data, parts, usage = gl.STATIC_DRAW) {
    const vao = gl.createVertexArray(), buf = gl.createBuffer(), st = parts.reduce((a, p) => a + p[1], 0) * 4; let o = 0;
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    for (const [n, c] of parts) { const l = gl.getAttribLocation(prog.p, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, st, o); } o += c * 4; }
    gl.bindVertexArray(null); return { vao, buf, n: data.length * 4 / st };
  }
  const none = gl.createVertexArray();
  const BOX = 120, dust = [];
  for (let i = 0; i < 2600; i++) { const q = [rnd() * BOX, rnd() * BOX, rnd() * BOX]; dust.push(...q, 0, ...q, 1); }
  const mDust = mesh(P.dust, new Float32Array(dust), [['a', 4]]);
  const circ = []; for (let i = 0; i <= 160; i++) circ.push(Math.cos(i / 160 * TAU), Math.sin(i / 160 * TAU), i / 160, 0);
  const mCirc = mesh(P.line, new Float32Array(circ), [['a', 4]]);
  const mDots = mesh(P.dot, new Float32Array(8), [['a', 4], ['b', 4]], gl.DYNAMIC_DRAW);
  const mShip = (() => {
    const out = [], tri = (a, b, c, col) => { let n = nrm(crs(sub(b, a), sub(c, a))); const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, 0]; if (dot(n, m) < 0) n = n.map((v) => -v); for (const p of [a, b, c]) out.push(...p, ...n, ...col); };
    const W = [.86, .89, .95], D = [.3, .36, .48], G = [.3, .7, 1], nose = [0, 0, 1.7], T = [0, .3, -.5], Bt = [0, -.2, -.6];
    for (const s of [-1, 1]) {
      const e = [.34 * s, 0, -.75], tip = [1.5 * s, -.1, -1.05], mid = [.3 * s, 0, .35];
      tri(nose, T, mid, W); tri(mid, T, e, W); tri(nose, Bt, mid, D); tri(mid, Bt, e, D); tri(mid, tip, e, [.66, .72, .84]); tri(e, tip, [1.1 * s, -.08, -1.35], D);
      tri(e, [.55 * s, .55, -1.2], [.36 * s, .02, -1.1], G); tri(T, Bt, e, D);
    }
    tri([0, .3, -.1], [-.12, .18, .55], [.12, .18, .55], G);
    return mesh(P.ship, new Float32Array(out), [['a', 3], ['n', 3], ['cl', 3]]);
  })();
  const sky = gl.createTexture();
  (() => {
    const N = 1024; gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
    for (let i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, gl.LINEAR);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N, N); gl.useProgram(P.bake.p); gl.bindVertexArray(none);
    // columns: direction of +u, of +v, and of the face itself
    [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]].forEach((m, i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, sky, 0); gl.uniformMatrix3fv(P.bake.u.m, false, m); gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
  })();

  /* world */
  let bodies = [], byId = new Map(), belts = [], pageId = null, sel = null, hover = null;
  const day = (s) => { const [y, m, d] = s.split('-').map(Number), n = new Date(); return Math.round((new Date(y, m - 1, d) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
  function build(board) {
    bodies = []; byId = new Map(); belts = [];
    board.pages.forEach((p, i) => {
      const a = i * 2.4, R = i ? 190 * Math.sqrt(i) + 60 : 0, s = hash(p.id);
      const sun = { key: 'p:' + p.id, id: p.id, pg: p.id, name: p.title, kind: 's', c0: [Math.cos(a) * R, (s - .5) * 60 * (i ? 1 : 0), Math.sin(a) * R], r: 6, col: SUN[i % SUN.length], sd: s, items: [], kids: p.br.length };
      bodies.push(sun);
      let far = 0;
      const put = (list, par, depth) => list.forEach((b, j) => {
        const h = hash(b.id), open = b.items.filter((x) => x.t === 'todo' && !x.done), items = b.items.filter((x) => board.done || !x.done), up = open.filter((x) => x.d).sort((x, y) => (x.d < y.d ? -1 : 1))[0];
        const r = depth ? clamp(.75 + open.length * .12, .75, 1.5) : clamp(1.9 + open.length * .28, 1.9, 4);
        const o = depth ? par.r * 2.7 + 2.6 + j * 3 : 18 + j * 13;
        if (!depth) far = o;
        const inc = depth ? .5 : .16, ya = h * TAU, X = [Math.cos(ya), 0, Math.sin(ya)], Z = nrm([-Math.sin(ya) * Math.cos((h - .5) * inc * 2), Math.sin((h - .5) * inc * 2), Math.cos(ya) * Math.cos((h - .5) * inc * 2)]);
        const body = { key: 'b:' + b.id, id: b.id, pg: p.id, name: b.title, note: open.length ? A.t('{n} open', { n: open.length }) + (up ? ' · ' + left(up.d) : '') : '', kind: depth ? 'm' : 'p', par, o, X, Z, ph: j * 2.2 + h * 1.5, w: (depth ? .14 : .035) / (1 + j * .35), r, col: PAL[(Math.floor(hash(par.id) * PAL.length) + j * 3) % PAL.length], sd: h, ring: b.items.some((x) => x.t === 'note'), due: !!up && day(up.d) <= 2,
          items: items.map((x, k) => { const y = 1 - (k + .5) * 2 / items.length, q = Math.sqrt(1 - y * y), g = k * 2.39996; return { id: x.id, x: x.x, d: x.d, done: x.done, note: x.t === 'note', due: !!x.d && !x.done && day(x.d) <= 2, v: [Math.cos(g) * q, y * .75, Math.sin(g) * q] }; }) };
        bodies.push(body); put(b.kids || [], body, depth + 1);
      });
      put(p.br, sun, 0);
      sun.far = far || 14;
      const rocks = []; for (let k = 0; k < 260; k++) { const q = rnd() * TAU, d = sun.far + 11 + rnd() * 7; rocks.push([q, d, (rnd() - .5) * 3.4, .25 + rnd() * .55, .28 + rnd() * .3]); }
      belts.push({ sun, rocks });
    });
    bodies.forEach((b) => byId.set(b.key, b));
    if (sel) sel = byId.get(sel.key) || null;
    labels();
  }
  const left = (d) => A.due(d);
  function place(t) { for (const b of bodies) { if (!b.par) { b.c = b.c0; continue; } const a = b.ph + t * b.w; b.c = add(add(b.par.c, b.X, Math.cos(a) * b.o), b.Z, Math.sin(a) * b.o); } }

  /* camera: circles a body, or flies freely */
  const cam = { p: [0, 40, 80], yaw: .5, pitch: -.35, d: 70, f: [0, 0, -1], vel: [0, 0, 0], bank: 0 };
  let mode = 'orbit', trip = null, warp = 0, behind = false, offX = 0, offY = 0; // behind: other views stand in front
  const far = () => (behind && sel ? Math.max(cam.d, sel.far ? (sel.far + 16) * 1.15 : 60) : cam.d);
  const keys = new Set();
  const view = (b) => (b.kind === 's' ? (b.far + 16) * 1.6 : b.r * 5.2 + 5 + (b.items.length > 6 ? 3 : 0));
  function go(b, now) {
    if (!b) return;
    sel = b; mode = 'orbit'; root.classList.remove('fly'); press(false); keys.clear(); cam.d = view(b);
    cam.pitch = b.kind === 's' ? -.5 : -.2;
    if (b.par && b.c) { let s = b; while (s.par) s = s.par; const q = sub(b.c, s.c); cam.yaw = Math.atan2(q[0], -q[2]) + .75; } // arrive on the sunny side
    trip = now || calm ? null : { t: 0, p: cam.p.slice(), f: cam.f.slice(), k: clamp(len(sub(cam.p, b.c || [0, 0, 0])) / 160, .9, 2.2) };
    if (now) trip = null;
  }
  function fly() { if (mode === 'fly') return; mode = 'fly'; trip = null; cam.yaw = Math.atan2(cam.f[0], -cam.f[2]); cam.pitch = Math.asin(clamp(cam.f[1], -1, 1)); cam.vel = [0, 0, 0]; cam.aside = .7; root.classList.add('fly'); press(true); }
  function press(on) { hud.querySelector('[data-u=fly]').setAttribute('aria-pressed', on); hud.querySelector('span').textContent = on ? 'W faster · S slower · A D turn · Space up · C down · Shift boost · drag to look' : 'Drag to turn · wheel to zoom · click to go · W to fly'; }
  press(false);
  function move(dt, t) {
    if (mode === 'fly') {
      const k = (c) => keys.has(c), turn = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0), boost = k('ShiftLeft') || k('ShiftRight') ? 4 : 1;
      const as = cam.aside * Math.min(1, dt * 2.2); cam.aside -= as; // start past the body in front, not into it
      cam.yaw += turn * dt * 1.15 + as; cam.pitch = clamp(cam.pitch + ((k('ArrowUp') ? 1 : 0) - (k('ArrowDown') ? 1 : 0)) * dt * .9, -1.45, 1.45);
      cam.bank += (turn * .6 - cam.bank) * Math.min(1, dt * 4);
      cam.f = dirOf(cam.yaw, cam.pitch);
      const thr = (k('KeyW') ? 1 : 0) - (k('KeyS') ? .7 : 0), up = (k('Space') ? 1 : 0) - (k('KeyC') ? 1 : 0);
      cam.vel = add(add(cam.vel, cam.f, thr * 42 * boost * dt), [0, 1, 0], up * 26 * dt).map((v) => v * Math.exp(-dt * 1.1));
      cam.p = add(cam.p, cam.vel, dt);
      for (const b of bodies) { const q = sub(cam.p, b.c), l = len(q), m = b.r + 2.5; if (l < m) { cam.p = add(b.c, nrm(q), m); const n = nrm(q), into = dot(cam.vel, n); if (into < 0) cam.vel = add(cam.vel, n, -into); } }
      warp += (clamp(len(cam.vel) / 120, 0, 1) - warp) * Math.min(1, dt * 5); return;
    }
    cam.bank *= .9;
    if (!sel || !sel.c) return;
    if (!drag && !calm) cam.yaw += dt * .035;
    const f = dirOf(cam.yaw, cam.pitch), p = add(sel.c, f, -far()), was = cam.p;
    if (trip) {
      trip.t = Math.min(1, trip.t + dt / trip.k); const x = trip.t, e = x * x * x * (x * (x * 6 - 15) + 10);
      cam.p = mix(trip.p, p, e); cam.f = nrm(mix(trip.f, f, Math.min(1, e * 1.4)));
      if (x >= 1) trip = null;
    } else { cam.p = p; cam.f = f; }
    cam.vel = sub(cam.p, was).map((v) => v / Math.max(dt, .001));
    const oe = Math.min(1, dt * 2.5); offX += ((behind ? -.74 : 0) - offX) * oe; offY += ((behind ? -.58 : 0) - offY) * oe; // the star moves aside, up and to the edge
    warp += ((trip ? clamp(len(cam.vel) / 160, 0, 1) : 0) - warp) * Math.min(1, dt * 6);
  }

  /* labels */
  let els = new Map();
  function labels() {
    const want = new Map();
    const mk = (key, cls, text, note, act) => { let e = els.get(key); if (!e) { e = document.createElement('button'); e.style.display = 'none'; layer.append(e); } e.className = 'lb ' + cls; e.textContent = text; if (note) { const s = document.createElement('small'); s.textContent = note; e.append(s); } e.onclick = act; want.set(key, e); };
    for (const b of bodies) {
      mk(b.key, b.kind, b.name, b.kind === 's' ? '' : b.note, () => pick(b));
      for (const i of b.items) mk('i:' + i.id, 'it' + (i.due ? ' due' : '') + (i.done ? ' done' : ''), i.x, i.d && !i.done ? left(i.d) : '', () => A.openItem(i.id));
    }
    for (const [k, e] of els) if (!want.has(k)) e.remove();
    els = want;
  }
  function pick(b) { if (b === sel && mode === 'orbit') A.info(b.key); else { go(b); if (b.kind !== 's') A.info(b.key); } }

  /* drawing */
  let VP = new Float32Array(16), W = 1, HH = 1, basis;
  function matrices() {
    const roll = -cam.bank * .5, f = cam.f, r0 = nrm(crs(f, [0, 1, 0])), u0 = crs(r0, f), c = Math.cos(roll), s = Math.sin(roll);
    const r = add(r0.map((v) => v * c), u0, s), u = add(u0.map((v) => v * c), r0, -s);
    const fov = 1.05 + warp * .35, g = 1 / Math.tan(fov / 2), as = W / HH, n = .1, F = 4000, A0 = (F + n) / (n - F), B0 = 2 * F * n / (n - F), p = cam.p;
    const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, p), -dot(u, p), dot(f, p), 1], M = [g / as, 0, 0, 0, 0, g, 0, 0, offX, offY, A0, -1, 0, 0, B0, 0];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let q = 0; for (let k = 0; k < 4; k++) q += M[k * 4 + j] * V[i * 4 + k]; VP[i * 4 + j] = q; }
    basis = { r, u, f, g, as };
  }
  const scr = (w) => { const q = sub(w, cam.p), z = dot(q, basis.f); return [(dot(q, basis.r) * basis.g / basis.as / z - offX + 1) / 2 * W, (1 - dot(q, basis.u) * basis.g / z + offY) / 2 * HH, z]; };
  const use = (k) => { const q = P[k]; gl.useProgram(q.p); if (q.u.vp) gl.uniformMatrix4fv(q.u.vp, false, VP); return q.u; };
  const orbOf = (b, t) => b.items.map((i, k) => { const a = t * (.16 + b.sd * .1), c = Math.cos(a), s = Math.sin(a), R = b.r * (b.ring ? 2.75 : 1.75) + .55; return add(b.c, [i.v[0] * c - i.v[2] * s, i.v[1], i.v[0] * s + i.v[2] * c], R); });
  function frame(t) {
    const { r, u: up, f, g, as } = basis, sunOf = (b) => { while (b.par) b = b.par; return b; };
    gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    let u = use('sky'); gl.depthMask(false); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky); gl.uniformMatrix3fv(u.m, false, [...r, ...up, ...f]); gl.uniform2f(u.f, as / g, 1 / g); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    const vis = bodies.filter((b) => { const q = sub(b.c, cam.p), z = dot(q, f); return z > -b.r * 6 && len(q) < (b.kind === 's' ? 3000 : 420); });
    const ball = (b, m, pad) => { const s = sunOf(b), B = nrm(sub(cam.p, b.c)), R = nrm(crs([0, 1, 0], B)), U = crs(B, R); f3(u.c, b.c); f3(u.R, R); f3(u.U, U); f3(u.B, B); gl.uniform1f(u.r, b.r); gl.uniform1f(u.pad, pad); f3(u.L, b.par ? nrm(sub(s.c, b.c)) : B); f3(u.c1, b.col[0]); f3(u.c2, b.col[1]); gl.uniform1f(u.t, t); gl.uniform1f(u.sd, b.sd); gl.uniform1f(u.hot, b.par ? 0 : 1); gl.uniform1i(u.mode, m); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    u = use('ball'); for (const b of vis) ball(b, 0, 1.02);

    // solid rocks, then everything that glows
    const near = belts.filter((q) => len(sub(q.sun.c, cam.p)) < 320), pts = [];
    for (const q of near) for (const [a, d, y, s, c] of q.rocks) { const an = a + t * .012; pts.push(q.sun.c[0] + Math.cos(an) * d, q.sun.c[1] + y, q.sun.c[2] + Math.sin(an) * d, s, c, c * .94, c * .86, 1); }
    const solid = pts.length / 8;
    for (const b of vis) { if (!b.items.length || len(sub(b.c, cam.p)) > 170) continue; orbOf(b, t).forEach((w, k) => { const i = b.items[k], c = i.done ? [.2, .28, .42] : i.due ? [1, .5, .22] : i.note ? [.75, .7, 1] : [.45, .8, 1]; pts.push(...w, i.due ? 1.5 + .35 * Math.sin(t * 4) : 1.15, ...c, 0); }); }
    if (mode === 'fly') { const tail = len(cam.vel) / 40 + .5; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const w = add(add(add(ship.p, ship.R, .36 * s), ship.F, -1.15 - k * .28 * tail), ship.U, .02); pts.push(...w, (.95 - k * .14) * Math.min(1.4, tail), .3, .65, 1, 0); } }
    gl.bindBuffer(gl.ARRAY_BUFFER, mDots.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.DYNAMIC_DRAW);
    if (mode === 'fly') { u = use('ship'); const s = near[0] ? near[0].sun.c : [0, 0, 0]; f3(u.c, ship.p); f3(u.R, ship.R); f3(u.U, ship.U); f3(u.F, ship.F); f3(u.L, nrm(add(nrm(sub(s, ship.p)), ship.U, .6))); gl.bindVertexArray(mShip.vao); gl.drawArrays(gl.TRIANGLES, 0, mShip.n); }
    u = use('dot'); gl.uniform1f(u.h, cv.height * g * .5); gl.bindVertexArray(mDots.vao); gl.drawArrays(gl.POINTS, 0, solid);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    u = use('line'); gl.bindVertexArray(mCirc.vao); gl.uniform1f(u.t, t);
    for (const b of vis) {
      if (!b.par) continue; const on = b === sel || b === hover, dist = len(sub(b.par.c, cam.p)); if (dist > (b.kind === 'm' ? 90 : 330)) continue;
      gl.uniform1i(u.kind, 0); f3(u.c, b.par.c); f3(u.X, b.X); f3(u.Z, b.Z); gl.uniform1f(u.r, b.o); gl.uniform4f(u.col, .4, .6, 1, on ? .75 : .26); gl.drawArrays(gl.LINE_STRIP, 0, 161);
      gl.uniform1i(u.kind, 1); f3(u.c, b.par.c); f3(u.X, b.c); gl.uniform4f(u.col, .45, .75, 1, on ? .8 : .4); gl.drawArrays(gl.LINE_STRIP, 0, 161);
      if (b.due || on) { gl.uniform1i(u.kind, 0); f3(u.c, b.c); f3(u.X, r); f3(u.Z, up); gl.uniform1f(u.r, b.r * (b.due ? 1.42 + .07 * Math.sin(t * 3) : 1.35)); if (b.due) gl.uniform4f(u.col, 1, .5, .22, .9); else gl.uniform4f(u.col, .56, .82, 1, .8); gl.drawArrays(gl.LINE_STRIP, 0, 161); }
    }
    u = use('ring'); gl.bindVertexArray(none); for (const b of vis) if (b.ring) { const X = nrm([1, .25 + b.sd * .3, 0]), Z = nrm(crs(X, [0, 1, .15])); f3(u.c, b.c); f3(u.X, X); f3(u.Z, Z); gl.uniform1f(u.r, b.r); f3(u.c2, b.col[1]); gl.uniform1f(u.sd, b.sd); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    u = use('ball'); for (const b of vis) ball(b, 1, b.par ? 1.7 : 5.8);
    u = use('dot'); gl.uniform1f(u.h, cv.height * g * .5); gl.bindVertexArray(mDots.vao); gl.drawArrays(gl.POINTS, solid, pts.length / 8 - solid);
    u = use('dust'); f3(u.cam, cam.p); const sv = Math.min(1, 26 / (len(cam.vel) || 1)); f3(u.vel, cam.vel.map((v) => v * .055 * sv + 1e-3)); gl.uniform1f(u.box, BOX); gl.bindVertexArray(mDust.vao); gl.drawArrays(gl.LINES, 0, mDust.n);
    gl.bindVertexArray(null);
    if (!behind) tags(t);
  }
  // Near labels win; one that would cover another stays hidden.
  function tags(t) {
    const list = [], used = [];
    for (const b of bodies) {
      const [x, y, z] = scr(b.c), R = b.r * basis.g * HH / 2 / z, on = b === sel || b === hover;
      if (z > 0 && z < (b.kind === 's' ? 1600 : b.kind === 'm' ? 75 : b.pg === pageId ? 320 : 150)) list.push({ k: b.key, x, y: y + R + 6, z: on ? -2 : b.kind === 's' ? z * .3 : z, w: b.name.length * (b.kind === 's' ? 10 : 8) + 18, h: b.note ? 38 : 24, c: 1 });
      if (z > 0 && z < b.r * 5 + 34 && (b === sel || b === hover || mode === 'fly')) orbOf(b, t).forEach((w, i) => { const s = scr(w); if (s[2] > 0) { const hid = Math.hypot(s[0] - x, s[1] - y) < R && s[2] > z; if (!hid) list.push({ k: 'i:' + b.items[i].id, x: s[0] + 10, y: s[1] - 12, z: s[2], w: Math.min(240, b.items[i].x.length * 7 + 22), h: b.items[i].d ? 40 : 26, c: 0 }); } });
    }
    list.sort((a, b) => a.z - b.z); const shown = new Set();
    for (const q of list) {
      const l = q.c ? q.x - q.w / 2 : q.x, box = [l, q.y, l + q.w, q.y + q.h];
      if (box[2] < 0 || box[0] > W || box[3] < 0 || box[1] > HH || used.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])) continue;
      used.push(box); shown.add(q.k); const e = els.get(q.k); if (!e) continue;
      e.style.display = ''; e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)${q.c ? ' translateX(-50%)' : ''}`;
    }
    for (const [k, e] of els) if (!shown.has(k)) e.style.display = 'none';
  }

  let ship = { p: [0, 0, 0], R: [1, 0, 0], U: [0, 1, 0], F: [0, 0, 1] }, last = 0, clock = 0, running = false;
  function tick(now) {
    if (!cv.isConnected) { running = false; keys.clear(); return; }
    requestAnimationFrame(tick);
    if (behind && now - last < (calm ? 900 : 30)) return; // half the frames are enough for a background
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!calm) clock += dt;
    const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return;
    const dpr = behind ? 1 : Math.min(1.5, devicePixelRatio || 1); W = w; HH = h;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    place(clock); move(dt, clock); matrices();
    if (mode === 'fly') {
      const b = basis, k = -cam.bank * 1.1, c = Math.cos(k), s = Math.sin(k);
      ship = { p: add(add(cam.p, b.f, 7 + warp * 1.5), b.u, -1.7), F: b.f, R: add(b.r.map((v) => v * c), b.u, s), U: add(b.u.map((v) => v * c), b.r, -s) };
      spd.textContent = Math.round(len(cam.vel) * 10) + ' km/s';
    }
    frame(clock);
  }

  /* input */
  let drag = null;
  const hit = (x, y) => { let best = null, bz = 1e9; for (const b of bodies) { const s = scr(b.c); if (s[2] <= 0 || s[2] > 900) continue; const R = Math.max(12, b.r * basis.g * HH / 2 / s[2]); if (Math.hypot(s[0] - x, s[1] - y) < R && s[2] < bz) { bz = s[2]; best = b; } } return best; };
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, m: 0 }; root.classList.add('look'); });
  cv.addEventListener('pointermove', (e) => {
    if (!basis) return;
    if (!drag) { hover = hit(...at(e)); cv.style.cursor = hover ? 'pointer' : ''; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy);
    const k = mode === 'fly' ? .0032 : .005, s = mode === 'fly' ? 1 : -1;
    cam.yaw += dx * k * -s; cam.pitch = clamp(cam.pitch + dy * k * s, -1.45, 1.45);
    if (mode === 'fly') cam.yaw += dx * k * 2;
  });
  const up = (e) => { if (drag && drag.m < 5 && basis) { const b = hit(...at(e)); if (b) pick(b); } drag = null; root.classList.remove('look'); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { drag = null; root.classList.remove('look'); });
  root.addEventListener('wheel', (e) => { e.preventDefault(); const k = Math.exp(clamp(e.deltaY, -240, 240) * .0012); if (mode === 'fly') cam.vel = add(cam.vel, cam.f, -e.deltaY * .12); else if (sel) cam.d = clamp(cam.d * k, sel.r * 1.6 + .6, 900); }, { passive: false });
  hud.addEventListener('click', (e) => { const b = e.target.closest('[data-u]'); if (!b) return; if (b.dataset.u === 'home') go(byId.get('p:' + pageId)); else if (mode === 'fly') go(sel || byId.get('p:' + pageId)); else fly(); b.blur(); });
  const live = (e) => cv.isConnected && !behind && !e.ctrlKey && !e.altKey && !e.metaKey && !(e.target.closest && e.target.closest('input,select,textarea,[contenteditable=true],#scrim,#ask,#tour'));
  addEventListener('keydown', (e) => {
    if (!live(e)) return;
    if (e.code === 'KeyW') fly();
    if (e.code === 'Escape' && mode === 'fly') go(sel || byId.get('p:' + pageId));
    if (mode !== 'fly') return;
    if (/^(Key[WASDC]|Arrow\w+|Space|Shift\w+)$/.test(e.code)) { keys.add(e.code); if (e.code === 'Space' || /^Arrow/.test(e.code)) e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  // In this view the sidebar flies to a branch instead of opening the tree.
  addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#side [data-focus]'); if (!b || behind) return; const q = byId.get('b:' + b.dataset.focus); if (q) { e.stopPropagation(); e.preventDefault(); pick(q); } }, true);

  function enter(host, back, board, page) {
    const first = pageId === null, moved = pageId !== page.id, was = behind; behind = back; pageId = page.id;
    root.classList.toggle('back', back); if (root.parentNode !== host) host.append(root);
    build(board); place(clock);
    if (moved || (back && sel && sel.kind !== 's')) { go(byId.get('p:' + page.id), first); if (first) cam.yaw = .6; }
    else if (!sel && mode === 'orbit') go(byId.get('p:' + page.id));
    if (back && mode === 'fly') go(byId.get('p:' + page.id));
    if (first && back) { offX = -.74; offY = -.58; }
    if (was && !back && sel) cam.d = view(sel);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }
  let drawn = false;
  A.on('render', () => { const p = A.page; if (p && !drawn) enter(document.getElementById('amb'), true, A.board, p); else if (!p) root.remove(); drawn = false; });
  A.addView('space', 'Space', (el, board, page) => { el.className = 'uz-host'; el.style.cssText = 'position:absolute;inset:0'; drawn = true; enter(el, false, board, page); });
})();
