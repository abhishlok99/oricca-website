/* Live 3D scene. One fixed canvas sits behind the page; scroll position drives it. */
(() => {
const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const T = window.THREE, canvas = $('#gl');
const spec = window.SPEC = { w: 60, l: 90, t: 60, color: '#008bd2', alpha: .85 };

/* ---------- page state from scroll ---------- */
const S = { hero: $('#top'), proc: $('#process'), show: $('#products'), tool: $('#size'), about: $('#about'), contact: $('#contact') };
const steps = $$('.step'), prods = $$('.prod'), tabs = $$('.tabs a'), words = [];
$$('[data-words]').forEach(el => { const t = el.textContent.trim().split(/\s+/); el.setAttribute('aria-label', t.join(' ')); el.innerHTML = t.map(w => `<span aria-hidden="true">${w}</span>`).join(' '); words.push([el, [...el.children]]); });
const PAL = { dark: ['#34477c', '#0d1226'], prod: [['#e6ecf1', '#b4c3d0'], ['#f0ebe3', '#cfc0ad'], ['#e6ebe4', '#b5c3b4'], ['#f1e8e0', '#d5bba7'], ['#e9e7ee', '#bfb9ce'], ['#3c4d80', '#131930']], tool: ['#f8f9fa', '#dfe4ea'] };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), RP = { dark: PAL.dark.map(rgb), prod: PAL.prod.map(p => p.map(rgb)), tool: PAL.tool.map(rgb) }, blend = (a, b, t) => a.map((c, i) => c.map((v, j) => mix(v, b[i][j], t)));
let bg = RP.dark;
let vw, vh, sy = scrollY, st = sy;
const st8 = {}; let nOn = -1, mOn = -1;
function read() {
  const prog = (el, full) => { const r = el._r; return clamp((sy - r.top) / Math.max(1, full ? r.height : r.height - vh)); };
  st8.hero = clamp(sy / vh, 0, 1.4); st8.proc = prog(S.proc); st8.show = prog(S.show) * (prods.length - 1);
  st8.near = k => { const r = S[k]._r; return sy + vh > r.top - vh * .2 && sy < r.top + r.height + vh * .2; };
  const si = clamp(Math.floor(st8.show), 0, prods.length - 1), sc = si >= prods.length - 1 ? RP.prod[si] : blend(RP.prod[si], RP.prod[si + 1], ss(.32, .68, st8.show - si));
  bg = blend(blend(RP.dark, sc, ss(.6, .2, (S.show._r.top - sy) / vh)), RP.tool, ss(.7, .3, (S.tool._r.top - sy) / vh));
  const n = clamp(Math.floor(st8.proc * steps.length), 0, steps.length - 1), m = Math.round(st8.show);
  if (n !== nOn) { nOn = n; steps.forEach((e, j) => e.classList.toggle('on', j === n)); }
  if (m !== mOn) { mOn = m; prods.forEach((e, j) => { e.classList.toggle('on', j === m); e.inert = j !== m && root.classList.contains('gl'); }); tabs.forEach((e, j) => e.toggleAttribute('aria-current', j === m)); S.show.classList.toggle('night', m === prods.length - 1); }
  if (!st8.near('about')) return;
  words.forEach(([el, w]) => { const r = el.getBoundingClientRect(), k = (vh * .86 - r.top) / (r.height + vh * .32) * w.length; w.forEach((s, j) => s.style.opacity = calm ? 1 : mix(.28, 1, clamp(k - j))); });
}
function measure() { vw = innerWidth; vh = innerHeight; for (const k in S) { const r = S[k].getBoundingClientRect(); S[k]._r = { top: r.top + scrollY, height: r.height }; } }
tabs.forEach((a, j) => a.addEventListener('click', e => { e.preventDefault(); const r = S.show._r; scrollTo({ top: r.top + (r.height - vh) * j / (prods.length - 1), behavior: calm ? 'auto' : 'smooth' }); }));

/* ---------- 3D ---------- */
let R3 = null;
function build() {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: false, powerPreference: 'high-performance' });
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 80); cam.position.z = 5 / Math.tan(14 * Math.PI / 180);
  // studio: softboxes baked into an environment map
  const E = new T.Scene(), box = (x, y, z, w, h, i, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); };
  E.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ color: new T.Color(.26, .29, .36), side: T.BackSide })));
  box(0, 14, 2, 16, 9, 6); box(-13, 3, 6, 5, 15, 6.5); box(14, 1, 3, 2.4, 16, 6); box(9, 0, 13, 3, 14, .02); box(-6, 0, 15, 2, 14, .04); box(5, -13, 5, 16, 6, .7, 0xdfe6f2); box(0, 2, 16, 8, 5, 1.1); box(-8, 4, -12, 8, 10, 3.2, 0xeaf0fa);
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(E, .02).texture;
  const key = new T.DirectionalLight(0xffffff, .9); key.position.set(-5, 8, 9); scene.add(key);

  const bgU = { a: { value: new T.Color() }, b: { value: new T.Color() }, r: { value: 1 }, c: { value: new T.Vector2(.66, .52) } }, bgM = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: bgU, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 a,b;uniform float r;uniform vec2 c;void main(){vec2 d=(v-c)*vec2(mix(1.,r,.55),1.);float t=smoothstep(0.,.95,length(d));float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)/255.;gl_FragColor=vec4(mix(a,b,t)+n,1.);}' })); bgM.frustumCulled = false; bgM.renderOrder = -10; scene.add(bgM);
  const N = new T.ImprovedNoise(), nz = (x, y, z) => N.noise(x + 50.3, y + 50.7, z + 50.1), PI2 = Math.PI * 2;
  const tex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const crinkle = tex(256, 256, (g, w) => { const d = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const a = x / w * PI2, b = y / w * PI2, p = [Math.cos(a) * 1.6, Math.sin(a) * 1.6, Math.cos(b) * 1.6 + Math.sin(b) * 2.9]; let v = 0, k = 1, s = 1; for (let o = 0; o < 4; o++) { v += (1 - Math.abs(nz(p[0] * s, p[1] * s, p[2] * s)) * 2) * k; k *= .5; s *= 2.1; } const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v * 130; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, false); crinkle.wrapS = crinkle.wrapT = T.RepeatWrapping;
  const plastic = (c, { clearcoat, clearcoatRoughness, ...o } = {}) => new T.MeshStandardMaterial({ color: c, roughness: .24, ...o });
  // see-through film: clear when seen face-on, brighter and denser at the edges
  const RIM = { value: new T.Color(.45, .62, 1) }, film = (c, a = .22, edge = .75, o = {}) => { const m = new T.MeshStandardMaterial({ color: c, roughness: .14, transparent: true, opacity: a, side: T.DoubleSide, depthWrite: false, ...o }); m.forceSinglePass = true; m.onBeforeCompile = s => { s.uniforms.uRim = RIM; s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float fr=1.-abs(dot(normalize(vViewPosition),normal));fr*=fr;float hi=clamp(max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))-.75,0.,1.);outgoingLight+=uRim*fr*.35;diffuseColor.a=clamp(diffuseColor.a+fr*${edge.toFixed(2)}+hi*.6,0.,1.);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'film' + edge; return m; };
  function surf(nu, nv, fn, loop) { // grid surface from a function of (u, v)
    const g = new T.BufferGeometry(), pos = new Float32Array(nu * nv * 3), uv = new Float32Array(nu * nv * 2), ix = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * nu + i; uv[k * 2] = i / (nu - 1); uv[k * 2 + 1] = j / (nv - 1); if (i < nu - 1 && j < nv - 1) ix.push(k, k + 1, k + nu + 1, k, k + nu + 1, k + nu); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix);
    g.update = f => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = f(i / (nu - 1), j / (nv - 1)), k = (j * nu + i) * 3; pos[k] = p[0]; pos[k + 1] = p[1]; pos[k + 2] = p[2]; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); if (loop) { const n = g.attributes.normal; for (let j = 0; j < nv; j++) { const a = j * nu, b = a + nu - 1, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } } };
    g.update(fn); return g;
  }
  const grp = (...o) => { const g = new T.Group(); g.add(...o); return g; }, M = (g, m) => new T.Mesh(g, m);
  const lathe = (p, m, n = 96) => M(new T.LatheGeometry(p.map(a => new T.Vector2(...a)), n), m);
  const rings = tex(512, 512, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 20; i < 256; i += 2.2) { g.strokeStyle = `rgba(30,30,70,${.05 + Math.random() * .16})`; g.lineWidth = 1; g.beginPath(); g.arc(256, 256, i, 0, 7); g.stroke(); } });
  const kraft = new T.MeshStandardMaterial({ color: 0xa98b6c, roughness: .8, side: T.DoubleSide });
  function roll(R, H, c, core = .3) {
    const h = H / 2, b = .05, p = []; for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 * i / 6; p.push([R - b + b * Math.sin(a), -h + b - b * Math.cos(a)]); } for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 * i / 6; p.push([R - b + b * Math.cos(a), h - b + b * Math.sin(a)]); }
    const end = new T.MeshStandardMaterial({ color: c, map: rings, roughness: .5 }), g = grp(lathe(p, plastic(c)));
    for (const s of [1, -1]) { const e = M(new T.RingGeometry(R * core, R - b + .002, 96), end); e.rotation.x = -s * Math.PI / 2; e.position.y = s * h; g.add(e); }
    const k = R * core; g.add(lathe([[k * .82, -h - .04], [k, -h - .04], [k, h + .04], [k * .82, h + .04], [k * .82, -h - .04]], kraft, 64)); return g;
  }
  function garbage(c, seed) {
    const g = surf(116, 74, (u, t) => {
      const a = u * PI2, q = [Math.cos(a), Math.sin(a)], z = t * 2.75; let r;
      if (t < .1) r = t ? 1.12 * (.8 + .2 * Math.sin(Math.PI / 2 * t / .1)) * Math.min(1, t * 60) : 0; else if (t < .7) { const k = (t - .1) / .6; r = 1.12 * (1 - .1 * k) - .885 * k ** 3.2; } else if (t < .76) r = .123; else r = .123 + .34 * ((t - .76) / .24) ** .8;
      const pl = clamp((t - .18) / .5), n = nz(q[0] * 1.5 + seed, q[1] * 1.5, z * 1.3) * .2 + nz(q[0] * 3.6, q[1] * 3.6 + seed, z * 2.4) * .1;
      let f = (Math.abs(Math.sin(a * 9 / 2 * 2 + 3 * n + seed)) - .6) * .13 * pl + (Math.abs(Math.sin(a * 17 + 6 * n)) - .6) * .05 * pl; if (t > .76) f *= 2.4;
      const R = Math.max(0, r * (1 + n * .9) + f * (t < .7 ? r : .45) * 1.2); return [R * q[0] + .12 * t * t, Math.max(0, z + (t > .05 ? .1 * n : 0) + (t > .95 ? .12 * Math.sin(a * 3 + seed) : 0)) - 1.3, -R * q[1] * .88];
    }, true);
    const m = plastic(c, { roughness: .3, bumpMap: crinkle, bumpScale: 1.8, side: T.DoubleSide }), tie = lathe([[.1, -.05], [.165, -.03], [.175, 0], [.165, .03], [.1, .05]], plastic(0x8b9099), 40); tie.position.set(.066, .71, 0); return grp(M(g, m), tie);
  }
  const drawLogo = (g, x, y, w) => { const [bx, by, bw] = LOGO.box, s = w / bw; g.save(); g.translate(x, y); g.scale(s, s); g.translate(-bx, -by); for (const [c, d] of LOGO.paths) { g.fillStyle = c; g.fill(new Path2D(d), 'evenodd'); } g.restore(); };
  const label = (bg, fg) => tex(512, 768, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (!fg) return drawLogo(g, w * .18, h * .6, w * .64); g.fillStyle = fg; g.textAlign = 'center'; g.font = '500 100px Poppins,Arial,sans-serif'; g.fillText('Your', w / 2, h * .66); g.fillText('logo', w / 2, h * .795); });
  const kept = {}; function carry(bg, fg, seed) { const id = bg + fg + seed; return (kept[id] ||= carryNew(bg, fg, seed)).clone(); }
  function carryNew(bg, fg, seed) {
    const grpo = new T.Group(), H = 3, vn = .64, map = label(bg, fg);
    const mt = m => new T.MeshStandardMaterial({ ...(m ? { map: m, emissiveMap: m } : { color: bg, emissive: bg }), ...(m ? { emissive: 0xffffff } : {}), emissiveIntensity: .13, roughness: .28, side: T.DoubleSide }), front = mt(map), back = mt(null);
    for (const face of [1, -1]) for (const side of [-1, 1]) {
      const g = surf(18, 54, (u0, t) => {
        const u = side > 0 ? u0 : 1 - u0, k = clamp((t - vn) / (1 - vn)), e = Math.min(1, k / .42), outer = 1 - .1 * k, inner = Math.min(t <= vn ? 0 : .56 * Math.sqrt(1 - (1 - e) ** 2), outer - .3), X = side * (inner + (outer - inner) * u), q = Math.abs(X), z = t * H;
        const dep = .3 * (1 - Math.min(1, q) ** 3) * Math.sin(Math.PI * Math.min(1, .1 + .9 * t)) ** .6, fold = .045 * Math.exp(-(((q - .62) / .05) ** 2)); let n = nz(X * 1.6 + seed * 3, face * 2, z) * .1 + nz(X * 4 + seed, face, z * 2.2) * .035; n += .05 * Math.sin(X * 9 + seed + n * 20) * k + .035 * Math.sin(X * 14 + seed) * Math.max(0, 1 - Math.abs(t - vn) * 5);
        return [X, z - 1.5, face * (dep + .012 - fold) + n];
      });
      const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + p.getX(i) / 2, (p.getY(i) + 1.5) / 3); grpo.add(M(g, face > 0 ? front : back));
    }
    return grpo;
  }
  function liner() {
    const d = plastic(0x333652, { roughness: .45, side: T.DoubleSide }), g = new T.Group(); g.add(lathe([[0, 0], [1.11, 0], [1.15, .04], [1.15, 2.26], [1.12, 2.3], [1.08, 2.28], [1.08, .1], [0, .1]], d)); for (const z of [.75, 1.45]) g.add(lathe([[1.14, z - .08], [1.21, z - .03], [1.21, z + .03], [1.14, z + .08]], d));
    g.add(M(surf(220, 40, (u, t) => { const a = u * PI2, w = (k, p) => Math.sin(k * a + p), n = nz(Math.cos(a) * 2.2, Math.sin(a) * 2.2, t * 2), rip = .028 * w(17, 0) + .02 * w(29, 1) + .06 * n; let r, z; if (t < .35) { const s = t / .35; r = 1.02 + rip * .5; z = .3 + s * 2.02; } else if (t < .45) { const s = (t - .35) / .1; r = 1.02 + .19 * (1 - Math.cos(Math.PI * s)) / 2 + rip * (.5 + s * .3); z = 2.32 + .09 * Math.sin(Math.PI * s); } else { const s = (t - .45) / .55; r = 1.24 + .12 * s + rip * (1 + 1.6 * s); z = 2.32 - s * (.72 + .1 * w(3, 2) + .05 * w(7, 0)); } return [r * Math.cos(a), z, -r * Math.sin(a)]; }, true), film(0xcdd6e0, .38, .45))); g.children.forEach(c => c.position.y -= 1.2); return g;
  }
  function pulled(R, H) { // upright roll with film pulled off it
    const g = grp(roll(R, H, 0xe9ebee, .28)); g.add(M(surf(70, 24, (u, t) => { const l = u * 2.7; return [.05 + l, (t - .5) * H * .97 * (1 - .28 * u ** 2.4) - .22 * u ** 2.2, R * (1 - u * .2) + .3 * Math.sin(l * 2.1) * u + .05 * Math.sin(t * 6 + l * 3) * u]; }), film(0xbcc8d5, .32, .5))); return g;
  }
  function unrolled() { const a = roll(.86, 2.3, 0xe9ebee); a.position.set(-.75, .25, -.5); const b = roll(.66, 1.5, 0xe9ebee); b.rotation.z = Math.PI / 2; b.position.set(.75, -.62, .55); const s = M(surf(16, 60, (u, t) => { const L = t * 2.6; return [.75 + (u - .5) * 1.46, -1.27 + .06 * Math.sin(L * 3) * t, .55 + L]; }), film(0xc8d1dc, .5, .4)); return grp(a, b, s); }

  /* hero: one roll with clear film drawn off it */
  const hero = new T.Group(), hR = 1.5, hH = 5, hRoll = roll(hR, hH, 0xe9ebee, .27), hFilm = surf(76, 9, () => [0, 0, 0]), hSheet = M(hFilm, film(0xcfdcf2, .13, .8)); hSheet.frustumCulled = false; hero.add(hRoll, hSheet); scene.add(hero);
  const heroFilm = time => hFilm.update((u, t) => { const a = Math.PI * .5 * (1 - Math.min(1, u / .1)), v = Math.max(0, u - .1) / .9, L = v * 15, y = (t - .5) * hH * .985; if (u < .1) return [hR * 1.004 * Math.sin(a) , y, hR * 1.004 * Math.cos(a)]; const w = ss(0, .5, v); return [-L, y + w * (.5 * Math.sin(L * .42 - time * .35) - .1 * L * .5) , hR + w * (.75 * Math.sin(L * .6 - time * .45 + t * .9))]; });

  /* pellets */
  const NP = 130, pel = new T.InstancedMesh(new T.SphereGeometry(.085, 9, 7), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .2, transparent: true, opacity: .93 }), NP), rnd = i => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, dm = new T.Object3D(); scene.add(pel); pel.frustumCulled = false;
  const pc = [0xf2f4f6, 0xe3e7ec, 0xffffff]; for (let i = 0; i < NP; i++) pel.setColorAt(i, new T.Color(pc[i % pc.length]));

  /* blown-film line */
  const line = new T.Group(); scene.add(line); const steel = new T.MeshStandardMaterial({ color: 0xc4c7cc, metalness: .85, roughness: .38 });
  const hot = new T.MeshBasicMaterial({ color: 0xff8a3a }), die = grp(lathe([[0, -.5], [.95, -.5], [.95, -.2], [.62, -.05], [.56, .1], [.42, .1]], steel), M(new T.TorusGeometry(.49, .035, 12, 80).rotateX(Math.PI / 2).translate(0, .11, 0), hot)); die.position.y = -3.6; line.add(die);
  const glow = new T.PointLight(0xffa868, 0, 5); glow.position.set(0, -3.2, 0); line.add(glow);
  const BY = -3.5, TY = 3.1, bubbleAt = (u, t, k, time) => { const a = u * PI2, y = t * k, e = ss(.04, .34, y), c = ss(.68, 1, y), r = mix(.47, 1.32, e) * (1 + .018 * Math.sin(y * 15 - time * 2.2) + .02 * Math.sin(a * 3 + y * 6 - time) * e); return [r * Math.cos(a) * mix(1, 1.18, c), mix(BY, TY, y), r * Math.sin(a) * mix(1, .03, c)]; };
  const bub = surf(48, 36, (u, t) => bubbleAt(u, t, .02, 0), true), bubM = M(bub, film(0xcfdcf6, .13, .85)); bubM.frustumCulled = false; line.add(bubM);
  const nips = [-1, 1].map(s => { const m = M(new T.CylinderGeometry(.17, .17, 3.5, 40), steel); m.rotation.z = Math.PI / 2; m.position.set(0, TY + .08, s * .19); line.add(m); return m; });
  const wind = roll(1, 2.9, 0xe9ebee, .22), windG = grp(wind); wind.rotation.z = Math.PI / 2; line.add(windG); const webG = surf(8, 24, () => [0, 0, 0]), web = M(webG, film(0xcfdcf6, .26, .6)); web.frustumCulled = false; line.add(web);
  const made = [['#d9c7ae', '#262941', 2], ['#f6f7f8', null, 4], ['#4f7fa6', '#ffffff', 5]].map(a => { const g = grp(carry(...a)); line.add(g); return g; });

  /* showroom */
  const pair = () => { const a = garbage(0x0f0f16, 3), b = garbage(0x55708c, 11); a.position.set(-.55, .15, -.2); a.scale.setScalar(1.06); b.position.set(1.05, -.42, .75); b.scale.setScalar(.7); return grp(a, b); }, trio = () => { const a = carry('#d9c7ae', '#262941', 2), b = carry('#4f7fa6', '#ffffff', 5), c = carry('#f6f7f8', '#262941', 4); a.position.set(-1.05, .1, -.7); a.rotation.y = .3; b.position.set(1.05, .1, -.7); b.rotation.y = -.3; c.position.z = .35; return grp(a, b, c); };
  const show = [[liner(), 1.12, .3], [unrolled(), 1.1, .34], [pair(), 1.12, .2], [(() => { const g = pulled(.66, 2.7); g.position.x = -.95; return grp(g); })(), 1.12, .14], [carry('#f6f7f8', null, 1), 1.2, .06], [trio(), .95, .1]].map(([o, s, tx], i) => { const g = grp(o); g.visible = false; scene.add(g); return { g, o, s, tx, spin: 0, vel: 0, ms: [1, .84, .86, 1, 1, 1][i], my: [0, .5, -.1, 0, 0, .1][i] }; });
  const shT = tex(256, 256, (g, w) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(40,46,66,.34)'); q.addColorStop(1, 'rgba(40,46,66,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }), shadow = M(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false })); shadow.renderOrder = -1; scene.add(shadow);

  /* size tool: a bag and an A4 sheet at the same scale */
  const pouch = grp(...[1, -1].map(f => M(surf(40, 60, (u, t) => { const x = u - .5, y = t - .5, e = (1 - (2 * x) ** 4) * (1 - Math.abs(2 * y) ** 5); return [x, y, f * .06 * e + .018 * nz(x * 5, y * 6, f)]; }), film(0xffffff, .8, .3, { bumpMap: crinkle, bumpScale: .25 })))), a4 = M(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ toneMapped: false, map: tex(420, 594, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#aab4d8'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); g.fillStyle = '#333652'; g.font = '500 110px Poppins,Arial,sans-serif'; g.textAlign = 'center'; g.fillText('A4', w / 2, h / 2 + 40); }), side: T.DoubleSide })), tool = grp(pouch, a4); scene.add(tool); const cur = { w: 60, l: 90 };

  let W = 10, small = false, q = 1, last = 0, slow = 0, seen = 0; const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  function size() { r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5 * q)); r.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); W = 10 * cam.aspect; small = vw < 820; }
  addEventListener('pointermove', e => { ptr.tx = e.clientX / vw - .5; ptr.ty = e.clientY / vh - .5; if (drag) { const s = show[Math.round(st8.show)]; s.vel = (e.clientX - drag) * .012; s.spin += s.vel; drag = e.clientX; } }, { passive: true });
  let drag = 0; $('#products .pin').addEventListener('pointerdown', e => { if (!e.target.closest('a')) drag = e.clientX || 1; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => drag = 0);
  const upy = st8, t0 = performance.now();
  function frame(now) {
    // lower the resolution if this device cannot keep up
    if (last && now - last < 200) { slow += (now - last - slow) * .08; if (++seen > 40 && slow > 21 && q > .5) { q *= .75; seen = 0; size(); } } last = now;
    if (sy > S.tool._r.top + S.tool._r.height) return; // nothing 3D on screen
    bgU.a.value.setRGB(...bg[0]); bgU.b.value.setRGB(...bg[1]); bgU.r.value = cam.aspect; bgU.c.value.set(small ? .5 : .66, small ? .46 : .5);
    const time = calm ? 4 : (now - t0) / 1000, intro = calm ? 1 : 1 - (1 - clamp(time / 1.6)) ** 4; ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
    const h = upy.hero, p = upy.proc, inProc = upy.near('proc'), inShow = upy.near('show');
    // hero
    hero.visible = h < 1.3; if (hero.visible) { heroFilm(time); const k = small ? .56 : clamp(W / 16, .75, 1.2); hRoll.rotation.y = time * .1 + h * 1.2; hero.scale.setScalar(k); hero.position.set((small ? .42 : .52) * W / 2 + ptr.x * -.25, (small ? -2.5 : -.25) + h * 9 - (1 - intro) * .8, 0); hero.rotation.set(.2 + ptr.y * .06, ptr.x * .12 - .1 + h * .3, .05); }
    // pellets: drift, then spiral into the die
    const inP = ss(vh, 0, S.proc._r.top - sy), fall = 1, gone = ss(.24, .34, p), cx = small ? 0 : W * .2, ks = small ? .74 : 1, cy = small ? 1.1 : 0; pel.visible = inProc && gone < 1 && p < .5;
    if (pel.visible) { for (let i = 0; i < NP; i++) { const a = rnd(i), b = rnd(i + 500), c = rnd(i + 900), x0 = small ? (a - .5) * W * 1.25 : (a * .92 - .2) * W, y0 = ((b * 13 + h * 5 * (.5 + c) + time * .12) % 13) - 6.5, z0 = -5 + c * 7; const q = (c + time * .06 * (1 + b)) % 1, rr = (1 - q) ** 1.5 * 2.3 + .12, an = a * PI2 + q * 9, k = clamp(fall * 1.6 - c * .6); dm.position.set(mix(x0, cx + rr * ks * Math.cos(an), k), mix(y0, cy + ks * mix(4.8, -3.5, q), k), mix(z0, rr * Math.sin(an), k)); const s = (small ? mix(ss(1.6, -.4, y0), 1, Math.max(k, clamp(h * 1.5))) : 1) * (.55 + b * .9) * mix(small ? .8 : 1, ks * 1.25 * (1 - q * .45), k) * (1 - gone) * ss(.35, 1, inP); dm.scale.set(s, s * .72, s); dm.rotation.set(a * 6 + time * .4, b * 6, c * 6 + time * .3); dm.updateMatrix(); pel.setMatrixAt(i, dm.matrix); } pel.instanceMatrix.needsUpdate = true; }
    // line
    const show0 = ss(.0, .16, p), blow = ss(.2, .42, p), wd = ss(.46, .64, p), cut = ss(.74, .87, p); line.visible = inProc; if (inProc) {
      const lift = (1 - inP) * -9, end = clamp((sy + vh - (S.proc._r.top + S.proc._r.height)) / vh);
      line.position.set(cx - (small ? .0 : 0), cy + lift + end * 9, 0); line.scale.setScalar(ks); line.rotation.set(.10 + ptr.y * .12, mix(.28, -.5, wd) * (1 - cut) + ptr.x * .35, 0);
      const back = cut * 11; die.position.y = -3.6 - (1 - show0) * 3 - back; glow.intensity = 9 * ss(.12, .3, p) * (1 - cut); hot.color.setRGB(mix(.6, 1.5, ss(.1, .3, p)), mix(.6, .95, ss(.1, .3, p)), .62); const tow = mix(0, small ? -.75 : -1.7, wd);
      die.position.x = tow; bubM.position.set(tow, -back, 0); bubM.visible = blow > .01 && cut < .98; if (bubM.visible) { const k = Math.max(.03, blow); bub.update((u, t) => bubbleAt(u, t, k, time)); }
      const nv = ss(.32, .43, p); nips.forEach((m, i) => { m.position.x = tow; m.position.y = TY + .08 + (1 - nv) * 5 + back; m.rotation.x = (i ? -1 : 1) * time * 1.6; m.visible = nv > .01; });
      const R = mix(.35, 1.15, ss(.5, .74, p)), wx = mix(small ? 1.05 : 2.2, 0, cut), wy = mix(-2.2 - (1 - ss(.42, .5, p)) * 6, small ? -2.6 : -2.55, cut), wz = mix(.6, -.2, cut); windG.position.set(wx, wy, wz); windG.visible = p > .42; wind.scale.set(R, small ? .72 : 1, R); windG.rotation.x = -time * 1.4 * (1 - cut);
      web.visible = wd > .02 && cut < .5; if (web.visible) { const hw = 1.45 * (small ? .85 : 1), e = ss(.46, .54, p); webG.update((u, t) => { const q = t * e, y = mix(TY + .1, wy + R * .7, q) + .35 * Math.sin(Math.PI * q), z = mix(0, wz + R * .8, q) + .8 * Math.sin(Math.PI * q); return [mix(tow, wx, ss(0, 1, q)) + (u - .5) * 2 * hw, y + .03 * Math.sin(u * 8 + time * 3) * q, z]; }); web.material.opacity = .3 * (1 - cut * 2); }
      made.forEach((g, i) => { const a = i - 1, k = ss(.76 + i * .03, .87 + i * .02, p); g.visible = k > .01; g.position.set(a * (small ? 1.35 : 2.25) * k, mix(-2.4, .95, k) , a ? -.4 : .5); g.scale.setScalar((small ? .92 : 1.2) * k); g.rotation.set(0, -a * .3 + (1 - k) * 3 + .12 * Math.sin(time * .7 + i), -a * .08); });
    }
    // showroom
    shadow.visible = false; show.forEach((s, i) => { const enter = clamp((S.show._r.top - sy) / vh), leave = clamp((sy + vh - S.show._r.top - S.show._r.height) / vh), t = upy.show - i - (i ? 0 : enter * 1) + (i === show.length - 1 ? leave : 0), a = Math.abs(t); s.g.visible = inShow && a < .72; if (!s.g.visible) return; const e = Math.sign(t) * ss(.22, .72, a), k = small ? Math.min(.98, W / 4.7) : clamp(W / 14, .85, 1.35); s.spin += s.vel; s.vel *= .93; s.g.position.set((small ? 0 : W * .2) + 0, (small ? .15 + s.my : -.1) + e * 9.5, 0); s.g.scale.setScalar(s.s * k * (small ? s.ms : 1) * 1.24); s.g.rotation.set(s.tx + ptr.y * .25, s.spin + ptr.x * .6 + e * .9 + (i === 4 || i === 5 ? .22 * Math.sin(time * .6) : .28 * Math.sin(time * .45)) - .18, 0); if (a < .5) { shadow.visible = true; shadow.position.set(s.g.position.x, -2.5 * k + (small ? .15 : 0), -1.5); shadow.scale.set(5.4 * k, .85 * k, 1); shadow.material.opacity = .75 * (1 - a * 2); } });
    // size tool follows its place on the page
    const box = $('#stage').getBoundingClientRect(); tool.visible = box.bottom > 0 && box.top < vh; if (tool.visible) { cur.w += (spec.w - cur.w) * (calm ? 1 : .14); cur.l += (spec.l - cur.l) * (calm ? 1 : .14); const bw = box.width / vw * W, bh = box.height / vh * 10, s = Math.min(bh * .82 / Math.max(cur.l, 34), bw * .84 / (cur.w + 27)), tot = (cur.w + 27) * s, fy = -cur.l * s / 2; tool.position.set(((box.left + box.width / 2) / vw - .5) * W, (.5 - (box.top + box.height / 2) / vh) * 10, 0); pouch.scale.set(cur.w * s, cur.l * s, Math.min(cur.w, cur.l) * s * 1.3); pouch.position.x = -tot / 2 + cur.w * s / 2; pouch.rotation.y = .22 * Math.sin(time * .6) + ptr.x * .5; a4.scale.set(21 * s, 29.7 * s, 1); a4.position.set(tot / 2 - 10.5 * s, fy + 14.85 * s, 0); a4.rotation.y = pouch.rotation.y * .8; pouch.children.forEach(m => { m.material.color.set(spec.color); m.material.opacity = Math.min(1, spec.alpha * (.62 + spec.t / 420)); }); }
    r.render(scene, cam);
  }
  // draw everything once, tiny, so nothing stutters the first time it appears
  const all = []; scene.traverse(o => { all.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); r.setSize(16, 16, false); r.render(scene, cam); all.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; });
  return { size, frame, r, scene, cam };
}

/* ---------- run ---------- */
measure();
const boot = () => { try { if (!T || !document.createElement('canvas').getContext('webgl2')) throw 0; R3 = build(); R3.size(); root.classList.add('gl'); } catch (e) { R3 = null; root.classList.add('no3d'); if (e) console.warn(e); } requestAnimationFrame(tick); };
let lw = vw; const fit = () => { const old = vh; measure(); if (vw !== lw || Math.abs(vh - old) > 1) { lw = vw; R3 && R3.size(); } };
addEventListener('resize', fit); new ResizeObserver(fit).observe(document.body); if (document.fonts) document.fonts.ready.then(fit);
let tp = 0; function tick(now) { st = scrollY; sy = calm || Math.abs(st - sy) > vh * 4 ? st : sy + (st - sy) * (1 - Math.exp(-(now - tp) / 45)); if (Math.abs(st - sy) < .3) sy = st; tp = now; read(); if (R3) R3.frame(now); if (!document.hidden) requestAnimationFrame(tick); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(tick); });
// the printed bags use Poppins, so wait briefly for it
Promise.race([document.fonts ? document.fonts.load('500 40px Poppins') : 0, new Promise(r => setTimeout(r, 1500))]).then(boot, boot);
})();
