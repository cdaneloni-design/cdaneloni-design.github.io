/* The globe behind the hero, the journey and the contact section.
   Land comes from Natural Earth (public domain), packed as bitmasks in globe-data.json.
   One canvas is shared: it moves between the .voyage stage and the #contact stage. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const D = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ll = (lat, lon, r = 1) => new THREE.Vector3(Math.cos(lat * D) * Math.sin(lon * D) * r, Math.sin(lat * D) * r, Math.cos(lat * D) * Math.cos(lon * D) * r);

const CITY = { arezzo: [43.46, 11.88], london: [51.51, -0.13], beijing: [39.9, 116.4], jinan: [36.65, 117.12] };

/* Camera poses. tz: what the camera looks at (0 = centre of the Earth, 1 = its surface); d: distance;
   pitch: how far it leans back towards the horizon; sx, sy: where the focus sits on screen (-1..1). */
const POSES = {
  hero:      { lat: 34, lon: 52,   tz: 0,    d: 5.0,  pitch: 0,  sx: 0.47,  sy: 0.0,  lift: 0 },
  arezzo:    { lat: 42.6, lon: 12.2, tz: 1,  d: 0.86, pitch: 34, sx: 0.42,  sy: -0.08 },
  farm:      { lat: 43.4, lon: 11.9, tz: 1,  d: 0.4,  pitch: 46, sx: 0.42,  sy: -0.16 },
  greenwich: { lat: 51.6, lon: -0.6, tz: 1,  d: 0.74, pitch: 40, sx: -0.44, sy: -0.1 },
  china:     { lat: 38.0, lon: 115.6, tz: 1, d: 0.98, pitch: 34, sx: 0.44,  sy: -0.06 },
  embassy:   { lat: 51.4, lon: 1.0,  tz: 1,  d: 1.0,  pitch: 48, sx: 0,     sy: 0.42 },
  imperial:  { lat: 51.5, lon: -0.2, tz: 1,  d: 0.5,  pitch: 50, sx: -0.44, sy: -0.12 },
  finale:    { lat: 40, lon: 56,   tz: 0,    d: 4.3,  pitch: 0,  sx: 0,     sy: 0 },
  contact:   { lat: 44, lon: 22,   tz: 0,    d: 5.4,  pitch: 0,  sx: 0.6,  sy: 0.02 }
};
const PHONE = {
  hero:      { d: 7.6, sx: 0.3, sy: -0.5 },
  arezzo:    { sx: 0, sy: 0.56, d: 1.15 }, farm: { sx: 0, sy: 0.5, d: 0.6 }, greenwich: { sx: 0, sy: 0.54, d: 1.05 },
  china:     { sx: 0, sy: 0.56, d: 1.5 },  embassy: { sx: 0, sy: 0.6, d: 1.3 }, imperial: { sx: 0, sy: 0.52, d: 0.8 },
  finale:    { d: 8.4 }
};

/* Which routes are drawn while travelling INTO each stop: [arc index, from, to] in travel progress. */
const LEGS = { greenwich: [[0, 0.1, 0.85]], china: [[1, 0.05, 0.8], [2, 0.8, 1]], embassy: [[3, 0.05, 0.9]] };

export async function createGlobe({ voyage, stage, contact, contactStage, reduced }) {
  const data = await fetch('globe-data.json').then((r) => { if (!r.ok) throw new Error('globe data'); return r.json(); });
  const phone = window.matchMedia('(max-width: 899px)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !phone, alpha: true, powerPreference: 'high-performance' });
  const DPR = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR);
  const canvas = renderer.domElement;
  stage.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 60);
  const globe = new THREE.Group(); scene.add(globe);

  /* ---------- shared uniforms ---------- */
  const U = {
    uTime: { value: 0 }, uReveal: { value: reduced ? 1 : 0 }, uPx: { value: 1 }, uNear: { value: 0 }, uClose: { value: 0 },
    uDim: { value: 1 }, uFocus: { value: new THREE.Vector3(0, 0, 1) }, uFocusOn: { value: 0 }, uSun: { value: new THREE.Vector3(-0.55, 0.6, 0.6).normalize() }
  };

  /* ---------- body and air ---------- */
  const NOISELESS = 'vec3 dither(vec2 p){ return vec3((fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0); }';
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.997, 160, 96), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISELESS + `varying vec3 vW; uniform vec3 uSun; uniform float uDim; uniform vec3 uFocus; uniform float uFocusOn;
      void main(){
        vec3 n = normalize(vW); vec3 v = normalize(cameraPosition - vW);
        float f = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        float sun = smoothstep(-0.35, 1.0, dot(n, uSun));
        float spec = pow(max(dot(reflect(-uSun, n), v), 0.0), 18.0);
        vec3 c = mix(vec3(0.006,0.010,0.020), vec3(0.018,0.036,0.074), sun);
        c += vec3(0.05,0.12,0.22) * spec * 0.55;
        c += vec3(0.08,0.25,0.56) * f * (0.12 + 0.88*sun);
        gl_FragColor = vec4(c*uDim + dither(gl_FragCoord.xy), 1.0);
      }`
  })));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.4, 96, 64), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, transparent: true, premultipliedAlpha: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: NOISELESS + `varying vec3 vW; uniform vec3 uSun; uniform float uDim;
      void main(){
        vec3 rd = normalize(vW - cameraPosition);
        vec3 p = cameraPosition + rd * max(0.0, -dot(cameraPosition, rd));
        float h = max(length(p) - 0.997, 0.0);
        float sun = 0.22 + 0.78*smoothstep(-0.5, 0.9, dot(normalize(p), uSun));
        float g = exp(-h*60.0)*0.62 + exp(-h*13.0)*0.2; g *= smoothstep(0.4, 0.05, h);
        vec3 c = mix(vec3(0.10,0.33,0.82), vec3(0.62,0.82,1.0), exp(-h*110.0));
        vec3 o = max(c*g*sun*uDim + dither(gl_FragCoord.xy), 0.0); gl_FragColor = vec4(o, max(o.r, max(o.g, o.b)));
      }`
  })));

  /* ---------- land as points of light ---------- */
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const GA = Math.PI * (3 - Math.sqrt(5));
  /* finer layers fade in towards their centre, so there is no visible edge: [centre, full within°, gone by°] */
  const zones = (l) => l.map(([la, lo, a, b]) => ({ c: ll(la, lo), a: Math.cos(a * D), b: Math.cos(b * D) }));
  const cover = (x, y, z, list) => list.reduce((m, q) => Math.max(m, smooth(q.b, q.a, x * q.c.x + y * q.c.y + z * q.c.z)), 0);
  const MID = zones([[48, 8, 9, 20], [36, 114, 9, 19]]), FINE = zones([[42.5, 12.5, 3, 7.5], [52.3, -1, 3, 7]]);
  function landPoints(layers, own, finer) {
    const total = layers.reduce((a, l) => a + l.c, 0), pos = new Float32Array(total * 3), rnd = new Float32Array(total), cov = new Float32Array(total), self = new Float32Array(total);
    let k = 0;
    for (const l of layers) {
      const b = bytes(l.b);
      for (let j = 0; j < l.m; j++) {
        if (!(b[j >> 3] & (1 << (j & 7)))) continue;
        const i = l.i + j, y = 1 - 2 * (i + 0.5) / l.n, r = Math.sqrt(1 - y * y), t = (GA * i) % (2 * Math.PI);
        pos[k * 3] = Math.sin(t) * r; pos[k * 3 + 1] = y; pos[k * 3 + 2] = Math.cos(t) * r;
        const x = Math.sin(t) * r, z = Math.cos(t) * r;
        cov[k] = finer ? cover(x, y, z, finer) : 0; self[k] = own ? cover(x, y, z, own) : 1; rnd[k++] = Math.random();
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(rnd, 1)); g.setAttribute('cov', new THREE.BufferAttribute(cov, 1)); g.setAttribute('self', new THREE.BufferAttribute(self, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
    return g;
  }
  const dotVert = `attribute float rnd,cov,self; uniform float uTime,uReveal,uPx,uNear,uClose,uFocusOn,uDim; uniform vec3 uFocus,uSun; uniform vec4 uL; varying float vA; varying vec3 vC;
    void main(){
      float rv = clamp(uReveal*1.7 - rnd*0.7, 0.0, 1.0); rv = 1.0 - pow(1.0-rv, 3.0);
      vec3 p = position * mix(1.0 + 0.55*rnd + 0.12, 1.0, rv);
      vec4 w = modelMatrix*vec4(p,1.0); vec3 n = normalize(w.xyz); vec4 mv = viewMatrix*w;
      float facing = dot(n, normalize(cameraPosition - w.xyz));
      float sun = smoothstep(-0.45, 0.95, dot(n, uSun));
      float level = mix(uNear, uClose, uL.y);
      float show = self * mix(1.0, level, uL.x) * (1.0 - cov*mix(uNear, uClose, uL.x)) * (1.0 - 0.45*uNear*(1.0-uL.x));
      float a = distance(position, uFocus);
      float spot = exp(-a*a*mix(14.0, 60.0, uNear)) * uFocusOn;
      float tw = 0.82 + 0.18*sin(uTime*(0.6+rnd*1.6) + rnd*40.0);
      vA = smoothstep(0.02, 0.42, facing) * show * tw * rv * uDim * (0.24 + 0.62*sun + 0.75*spot) * mix(1.0, 0.34 + 0.66*exp(-a*a*mix(5.0, 22.0, uClose)), uNear);
      vC = mix(mix(vec3(0.42,0.56,0.82), vec3(0.80,0.90,1.0), sun), vec3(1.0,0.95,0.86), clamp(spot*0.9,0.0,1.0));
      float s = uL.z * uPx / max(-mv.z, 0.05) * (1.0 + 0.35*spot);
      gl_PointSize = clamp(s, 1.0, 14.0*uPx/900.0); vA *= clamp(s, 0.35, 1.0);
      gl_Position = projectionMatrix*mv;
    }`;
  const dotFrag = 'varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.22,d); if(a*vA<0.004) discard; gl_FragColor = vec4(vC, a*vA); }';
  const land = (layers, uL, own, finer) => {
    const m = new THREE.Points(landPoints(layers, own, finer), new THREE.ShaderMaterial({ uniforms: { ...U, uL: { value: new THREE.Vector4(...uL) } }, vertexShader: dotVert, fragmentShader: dotFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.frustumCulled = false; globe.add(m); return m;
  };
  land([data.g], [0, 0, 0.0128, 0], null, MID);
  const mid = land(data.r, [1, 0, 0.0030, 0], MID, FINE);
  const fine = land(data.f, [1, 1, 0.0013, 0], FINE);

  /* ---------- coastlines ---------- */
  function coast(b64) {
    const v = new DataView(bytes(b64).buffer), out = []; let o = 0;
    while (o < v.byteLength) {
      const n = v.getUint16(o, true); o += 4; let prev = null;
      for (let i = 0; i < n; i++, o += 4) { const p = ll(v.getInt16(o + 2, true) / 360, v.getInt16(o, true) / 180, 1.0005); if (prev) out.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); prev = p; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return g;
  }
  const coastMat = (detail) => new THREE.ShaderMaterial({ uniforms: { ...U, uDetail: { value: detail } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec3 uSun,uFocus; uniform float uDim,uNear,uReveal,uDetail,uFocusOn; varying float vA; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vec3 n = normalize(w.xyz);
      float sun = smoothstep(-0.4,0.9,dot(n,uSun)); float a = distance(position,uFocus); float spot = exp(-a*a*22.0)*uFocusOn;
      vA = smoothstep(0.0,0.35,dot(n,normalize(cameraPosition-w.xyz))) * (0.10+0.22*sun+0.5*spot) * uDim * smoothstep(0.6,1.0,uReveal) * mix(1.0-uNear, uNear, uDetail); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(0.30,0.62,1.0,vA); }' });
  globe.add(new THREE.LineSegments(coast(data.c), coastMat(0)));
  const coastFine = new THREE.LineSegments(coast(data.d), coastMat(1)); globe.add(coastFine);

  /* ---------- stars ---------- */
  {
    const n = phone ? 500 : 1100, p = new Float32Array(n * 3), r = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(24); p.set([v.x, v.y, v.z], i * 3); r[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(r, 1));
    const s = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
      vertexShader: 'attribute float rnd; uniform float uTime,uPx; varying float vA; void main(){ vA = (0.12+0.5*rnd*rnd)*(0.75+0.25*sin(uTime*(0.4+rnd)+rnd*50.0)); gl_PointSize = (1.0+1.5*rnd*rnd)*uPx/900.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(0.78,0.86,1.0,vA*smoothstep(0.5,0.2,length(gl_PointCoord-0.5))); }' }));
    s.frustumCulled = false; globe.add(s);
  }

  /* ---------- cities: a cluster of warm lights, a glow and a pulse ---------- */
  const cities = Object.entries(CITY).map(([name, [la, lo]], ci) => {
    const c = ll(la, lo), east = new THREE.Vector3(0, 1, 0).cross(c).normalize(), north = c.clone().cross(east), n = 170, p = [], r = [];
    for (let i = 0; i < n; i++) {
      const arm = Math.floor(Math.random() * 7) / 7 * 6.283 + ci, spread = Math.pow(Math.random(), 2.1) * 0.03, a = Math.random() < 0.55 ? arm + (Math.random() - 0.5) * 0.16 : Math.random() * 6.283;
      p.push(...c.clone().addScaledVector(east, Math.cos(a) * spread).addScaledVector(north, Math.sin(a) * spread).normalize().multiplyScalar(1.0008).toArray()); r.push(Math.random());
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('rnd', new THREE.Float32BufferAttribute(r, 1));
    const on = { value: 0 };
    const lights = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, uOn: on }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float rnd; uniform float uTime,uPx,uNear,uOn,uDim; varying float vA; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vA = uNear*uDim*(0.25+0.75*uOn)*(0.45+0.55*rnd)*(0.8+0.2*sin(uTime*(1.0+rnd*3.0)+rnd*30.0)); gl_PointSize = clamp((0.0009+0.0016*rnd*rnd)*uPx/-mv.z, 1.2, 9.0*uPx/900.0); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-0.5); gl_FragColor = vec4(1.0,0.86,0.62, vA*smoothstep(0.5,0.08,d)); }' }));
    lights.frustumCulled = false; globe.add(lights);
    const flat = (size, frag, extra = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ uniforms: { ...U, uOn: on, uS: { value: 1 }, ...extra }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vU; uniform float uS; void main(){ vU = uv-0.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position*uS,1.0); }', fragmentShader: frag }));
      m.position.copy(c).multiplyScalar(1.002); m.lookAt(c.clone().multiplyScalar(2)); globe.add(m); return m; };
    const glow = flat(0.16, 'varying vec2 vU; uniform float uOn,uDim,uNear; void main(){ float d=length(vU)*2.0; float g=exp(-d*d*9.0)*0.55+exp(-d*d*120.0)*1.2; g*=smoothstep(1.0,0.6,d); gl_FragColor=vec4(mix(vec3(0.45,0.74,1.0),vec3(1.0,0.84,0.58),uNear), g*uDim*(0.35+0.65*uOn)); }');
    const pulse = flat(0.15, `varying vec2 vU; uniform float uOn,uDim,uTime; void main(){ float d=length(vU)*2.0; float t=fract(uTime*0.32+${(ci * 0.23).toFixed(2)}); float r=smoothstep(0.03,0.0,abs(d-t*0.9))*(1.0-t); gl_FragColor=vec4(0.55,0.8,1.0,r*uDim*(0.3+0.6*uOn)); }`);
    return { name, c, on, glow, pulse };
  });
  const cityOf = Object.fromEntries(cities.map((c) => [c.name, c]));

  /* ---------- routes: thin tubes with a bright travelling head ---------- */
  const routes = [['arezzo', 'london'], ['london', 'beijing'], ['beijing', 'jinan'], ['jinan', 'london']].map(([a, b], i) => {
    const A = ll(...CITY[a]), B = ll(...CITY[b]), om = A.angleTo(B), h = 0.018 + 0.34 * om / Math.PI * (i === 3 ? 1.35 : 1), pts = [];
    const side = A.clone().cross(B).normalize();
    for (let k = 0; k <= 80; k++) {
      const t = k / 80, v = A.clone().multiplyScalar(Math.sin((1 - t) * om)).addScaledVector(B, Math.sin(t * om)).divideScalar(Math.sin(om));
      if (i === 3) v.addScaledVector(side, Math.sin(Math.PI * t) * 0.09);
      pts.push(v.normalize().multiplyScalar(1.002 + h * Math.pow(Math.sin(Math.PI * t), 0.85)));
    }
    const curve = new THREE.CatmullRomCurve3(pts), long = om > 0.5;
    const u = { uP: { value: 0 }, uA: { value: 1 }, uR: { value: 1 } };
    const tube = (r) => new THREE.TubeGeometry(curve, long ? 220 : 90, r, 8);
    const mk = (r, soft) => { const f = r.toFixed(5), m = new THREE.Mesh(tube(r), new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uR; varying float vT; varying vec3 vN,vV; void main(){ vT=uv.x; vec4 mv=modelViewMatrix*vec4(position-normal*' + f + '*(1.0-uR),1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: `varying float vT; varying vec3 vN,vV; uniform float uP,uA,uDim,uTime; void main(){ if(vT>uP) discard; float head=exp(-(uP-vT)*26.0)*step(uP,0.999); float flow=pow(0.5+0.5*sin((vT*5.0-uTime*0.55)*6.283),12.0);
        float e=max(dot(vN,vV),0.0); vec3 c=mix(vec3(0.16,0.55,1.0),vec3(0.85,0.95,1.0),clamp(head+flow*0.45,0.0,1.0)); float a=${soft ? 'pow(e,3.0)*0.16*(1.0+2.0*head)' : '(0.62+0.38*head+0.3*flow)*smoothstep(0.0,0.6,e)'}; gl_FragColor=vec4(c,a*uA*uDim); }` })); globe.add(m); return m; };
    mk(long ? 0.0024 : 0.0011, false); mk(long ? 0.0095 : 0.004, true);
    return { u, a, b };
  });

  /* ---------- city names ---------- */
  const tags = document.createElement('div'); tags.className = 'globe-tags'; stage.appendChild(tags);
  const tagEls = cities.map((c) => { const s = document.createElement('span'); s.textContent = c.name[0].toUpperCase() + c.name.slice(1); tags.appendChild(s); return s; });

  /* ---------- where each stop is on the page ---------- */
  let W = 1, H = 1, keys = [], isPhone = phone;
  const pose = (n) => ({ lift: 1, ...POSES[n], ...(isPhone ? PHONE[n] : null), name: n });
  function measure() {
    isPhone = window.matchMedia('(max-width: 899px)').matches;
    const vh = window.innerHeight;
    keys = [{ y: 0, p: pose('hero') }];
    voyage.querySelectorAll('[data-pose]').forEach((el) => { const r = el.getBoundingClientRect(); keys.push({ y: r.top + window.scrollY + r.height / 2 - vh / 2, p: pose(el.dataset.pose) }); });
  }
  let host = stage;
  function resize() {
    W = host.clientWidth; H = host.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H, false); camera.aspect = W / H; U.uPx.value = H * DPR; measure();
  }
  resize();
  window.addEventListener('resize', resize);
  new ResizeObserver(measure).observe(document.body);

  /* ---------- pose → camera ---------- */
  const qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const cur = { v: null, lat: 0, lon: 0, tz: 0, d: 5, pitch: 0, sx: 0, sy: 0, y: 0 };
  let mx = 0, my = 0, cx = 0, cy = 0;
  if (window.matchMedia('(pointer: fine)').matches) window.addEventListener('pointermove', (e) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });

  function applyCamera(s, t) {
    const near = s.tz;
    const lon = s.lon - cx * lerp(14, 1.6 * s.d, near) - (near < 0.5 ? Math.sin(t * 0.09) * 9 * (1 - near) : 0), lat = clamp(s.lat + cy * lerp(8, 1.2 * s.d, near), -80, 80);
    qx.setFromAxisAngle(X, lat * D); qy.setFromAxisAngle(Y, -lon * D); globe.quaternion.copy(qx).multiply(qy);
    const p = s.pitch * D; camera.position.set(0, -Math.sin(p) * s.d, s.tz + Math.cos(p) * s.d); camera.up.set(0, Math.cos(p), Math.sin(p)); camera.lookAt(0, 0, s.tz);
    camera.near = Math.max(0.01, s.d * 0.08); camera.setViewOffset(W, H, -s.sx * W / 2, s.sy * H / 2, W, H); camera.updateProjectionMatrix();
  }

  /* Scroll position → pose, and how much of each route is drawn. */
  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  function sample(y, out) {
    let i = 0; while (i < keys.length - 2 && y >= keys[i + 1].y) i++;
    const a = keys[i], b = keys[i + 1] || a, raw = b === a ? 0 : clamp((y - a.y) / (b.y - a.y));
    const t = smooth(0.1, 0.9, raw), A = a.p, B = b.p;
    vA.copy(ll(A.lat, A.lon)); vB.copy(ll(B.lat, B.lon)); const om = vA.angleTo(vB);
    const f = om < 1e-3 ? vA : vA.multiplyScalar(Math.sin((1 - t) * om)).addScaledVector(vB, Math.sin(t * om)).normalize();
    out.lat = Math.asin(clamp(f.y, -1, 1)) / D; out.lon = Math.atan2(f.x, f.z) / D;
    for (const k of ['tz', 'pitch', 'sx', 'sy']) out[k] = lerp(A[k], B[k], t);
    const hop = Math.sin(Math.PI * t) * clamp(om * 1.15, 0, 1.6) * (A.tz && B.tz ? 1 : 0);
    out.d = Math.exp(lerp(Math.log(A.d), Math.log(B.d), t)) + hop; out.pitch *= 1 - 0.35 * clamp(hop);
    out.i = i; out.t = t; out.a = A.name; out.b = B.name;
    return out;
  }
  const ORDER = ['hero', 'arezzo', 'farm', 'greenwich', 'china', 'embassy', 'imperial', 'finale'];
  function drawn(s) {
    const p = [0, 0, 0, 0], at = ORDER.indexOf(s.b);
    for (const [stop, legs] of Object.entries(LEGS)) { const o = ORDER.indexOf(stop); for (const [arc, f, e] of legs) p[arc] = o < at ? 1 : o === at ? smooth(f, e, s.t) : 0; }
    return p;
  }
  const ACTIVE = { arezzo: ['arezzo'], farm: ['arezzo'], greenwich: ['london'], china: ['beijing', 'jinan'], embassy: ['london'], imperial: ['london'], contact: ['london'] };
  const focusV = new THREE.Vector3(), tmp = new THREE.Vector3();

  /* ---------- loop ---------- */
  let inVoyage = true, inContact = false, raf = 0, last = 0, born = 0, slow = 0, dprNow = DPR;
  function setHost(el) { if (host === el) return; host = el; el.appendChild(canvas); el.appendChild(tags); resize(); }
  const S = {};
  function frame(now) {
    raf = 0; if (document.hidden || !(inVoyage || inContact)) { last = 0; return; }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now; if (!born) born = now;
    const t = now / 1000, age = (now - born) / 1000;
    U.uTime.value = t; U.uReveal.value = 1 - Math.pow(1 - clamp(age / 2.6), 2);
    /* keep it fluid on slower machines: lower the resolution once if frames are consistently late */
    if (age > 3) { slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1); if (slow > 50 && dprNow > 1) { dprNow = 1; renderer.setPixelRatio(1); renderer.setSize(W, H, false); U.uPx.value = H; } }

    let progress, heroAmt = 0, dim = 1, active = [], target;
    if (inVoyage) {
      setHost(stage);
      cur.y = cur.v === 'voyage' ? lerp(cur.y, window.scrollY, 1 - Math.exp(-dt * 7)) : window.scrollY; cur.v = 'voyage';
      target = sample(cur.y, S); progress = drawn(S);
      heroAmt = S.a === 'hero' ? 1 - S.t : 0;
      if (S.b === 'finale') dim = lerp(1, 0.5, S.t);
      if (S.a === 'finale') dim = 0.5;
      active = ACTIVE[S.t > 0.5 ? S.b : S.a] || [];
    } else {
      setHost(contactStage); cur.v = 'contact';
      const fit = isPhone ? { sx: 0, sy: -(1 - 0.92 * W / H), d: Math.hypot(1, H / 2 / (0.2867 * 0.4 * W)) } : null; /* phone: sits under the text */
      target = Object.assign(S, pose('contact'), fit, { a: 'contact', b: 'contact', t: 1 }); progress = [1, 1, 1, 1]; active = ACTIVE.contact;
    }
    cx = lerp(cx, mx, 1 - Math.exp(-dt * 3)); cy = lerp(cy, my, 1 - Math.exp(-dt * 3));
    applyCamera(target, t);

    const near = smooth(2.4, 1.0, target.d) * target.tz, close = smooth(1.0, 0.62, target.d) * target.tz;
    U.uNear.value = near; U.uClose.value = close; U.uDim.value = dim; U.uFocusOn.value = smooth(0.2, 1, target.tz);
    mid.visible = coastFine.visible = near > 0.01; fine.visible = close > 0.01;
    focusV.copy(ll(target.lat, target.lon)); U.uFocus.value.lerp(focusV, 1 - Math.exp(-dt * 8));

    /* on the first screen the whole route plays on a loop; after that the visitor's scroll draws it */
    const loop = (age - 1.4) % 11;
    routes.forEach((r, i) => {
      const lp = smooth(0, 1, (loop - [0, 1.2, 3.9, 4.6][i]) / [1.1, 2.6, 0.6, 2.6][i]) * (age > 1.4 ? 1 : 0), fade = 1 - smooth(9.6, 10.8, loop);
      const showing = heroAmt > 0.55 && inVoyage;
      r.u.uR.value = clamp(target.d / 1.5, 0.3, 1.3);
      r.u.uP.value = showing ? lp : progress[i];
      r.u.uA.value = showing ? fade * smooth(0.55, 0.85, heroAmt) : 1;
    });
    const scale = target.tz > 0.5 ? lerp(1, 0.55, close) : lerp(1.5, 1, target.tz * 2);
    cities.forEach((c) => {
      const want = active.includes(c.name) ? 1 : heroAmt > 0.5 ? 0.6 : 0.12; c.on.value = lerp(c.on.value, want, 1 - Math.exp(-dt * 4));
      c.glow.material.uniforms.uS.value = c.pulse.material.uniforms.uS.value = scale * (c.name === 'jinan' && target.tz < 0.5 ? 0.7 : 1);
    });
    renderer.render(scene, camera);

    cities.forEach((c, i) => {
      const el = tagEls[i], w = tmp.copy(c.c).applyQuaternion(globe.quaternion), facing = w.dot(vA.copy(camera.position).sub(w).normalize());
      const p = vB.copy(w).project(camera), show = active.includes(c.name) && target.tz > 0.6 && facing > 0.1 && Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.95;
      el.classList.toggle('on', show);
      if (show || el.dataset.x) { el.style.transform = `translate(${((p.x + 1) / 2 * W).toFixed(1)}px, ${((1 - p.y) / 2 * H).toFixed(1)}px)`; el.dataset.x = 1; }
    });
    raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver((e) => { inVoyage = e[e.length - 1].isIntersecting; go(); }).observe(voyage);
  new IntersectionObserver((e) => { inContact = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '100px' }).observe(contact);
  document.addEventListener('visibilitychange', go);
  canvas.addEventListener('webglcontextlost', () => { voyage.classList.remove('globe-live'); contact.classList.remove('globe-live'); });
  go();
  voyage.classList.add('globe-live'); contact.classList.add('globe-live');
}
