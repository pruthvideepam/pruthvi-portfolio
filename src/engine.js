import * as T from 'three';

// Shared by every scene: seconds since start, and the canvas size in CSS pixels
export const view = { clock: 0, w: 0, h: 0 };

export const $ = (i) => document.getElementById(i),
  calm = matchMedia('(prefers-reduced-motion:reduce)');
export const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const mat = (c, r = 0.6, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: r, ...o });

await document.fonts.load('600 40px Host', 'Pruthvi').catch(() => {});
export let R;
try {
  R = new T.WebGLRenderer({
    canvas: $('gl'),
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
} catch (e) {
  // no WebGL: show the still pictures instead
  document.body.classList.add('flat');
  for (const p of document.querySelectorAll('.pn')) {
    const im = new Image();
    im.src = `${import.meta.env.BASE_URL}still/${p.dataset.s}.webp`;
    im.alt = '';
    p.prepend(im);
  }
  throw e;
}
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFShadowMap;
R.toneMapping = T.NeutralToneMapping;

// One stage = its own scene and group. Light is identical in all, so moving between them is seamless
export const BET = { cam: V(0, 15, 15), at: V(0, 0, -1), fov: 30 };
export function stage(id, { ground, cam, at, fov, title, ink, tz = 0, tw = 0.9, th = 5, az = 0 }) {
  const el = document.querySelector(`[data-s=${id}]`),
    sc = new T.Scene(),
    g = new T.Group();
  sc.add(g);
  const col = new T.Color(ground);
  sc.background = col.clone();
  const fl = new T.Mesh(
    new T.PlaneGeometry(240, 240),
    new T.MeshStandardMaterial({ color: ground, roughness: 0.9 }),
  );
  fl.rotation.x = -Math.PI / 2;
  fl.receiveShadow = true;
  sc.add(fl);
  sc.add(new T.HemisphereLight('#ffffff', '#e9dcd4', 1.55));
  const l = new T.DirectionalLight('#fff1de', 2.9);
  l.position.set(-11, 14, -3.5);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  Object.assign(l.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  l.shadow.radius = 5;
  l.shadow.normalBias = 0.03;
  l.shadow.bias = -0.0004;
  sc.add(l);
  const gl = new T.PointLight('#fff0dc', 85, 0, 1.9);
  gl.position.set(-9, 8, -5);
  sc.add(gl);
  const cv = document.createElement('canvas'),
    x = cv.getContext('2d'),
    F = '600 400px Host, Arial, sans-serif';
  x.font = F;
  x.letterSpacing = '-22px';
  const w = x.measureText(title).width,
    A = (w + 30) / 440;
  cv.width = Math.min(4096, w + 30);
  cv.height = cv.width / A;
  const k = cv.width / (w + 30);
  x.scale(k, k);
  x.font = F;
  x.letterSpacing = '-22px';
  x.fillStyle = ink;
  x.textBaseline = 'alphabetic';
  x.fillText(title, 4, 325);
  const tx = new T.CanvasTexture(cv);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = R.capabilities.getMaxAnisotropy();
  const tt = new T.Mesh(
    new T.PlaneGeometry(A, 1),
    new T.MeshStandardMaterial({
      map: tx,
      transparent: true,
      roughness: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  tt.rotation.x = -Math.PI / 2;
  tt.position.set(0, 0.012, tz);
  tt.receiveShadow = true;
  sc.add(tt);
  const c = new T.PerspectiveCamera(fov, 1, 0.5, 200);
  return {
    id,
    el,
    sc,
    g,
    c,
    col,
    fl,
    tt,
    A,
    tw,
    th,
    home: V(...cam),
    at: V(...at),
    fov,
    az,
    turn: 0,
    mx: 0,
    my: 0,
    tx: 0,
    ty: 0,
    p: 0,
    lim: 1.1,
    tick() {},
    hits: [],
    pick() {},
    label() {
      return '';
    },
  };
}
export const put = (s, geo, m, x = 0, y = 0, z = 0, par = s.g) => {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  par.add(o);
  return o;
};
export const lathe = (p, n = 48) =>
  new T.LatheGeometry(
    p.map(([r, y]) => new T.Vector2(Math.max(r, 0.0001), y)),
    n,
  );
