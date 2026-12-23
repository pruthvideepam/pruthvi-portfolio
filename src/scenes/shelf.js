import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { $, calm, clamp, damp, mat, stage, put, view } from '../engine.js';
import { word, letter } from '../word.js';

// The shelves: any box slides out when asked for
export default function shelf() {
  const s = stage('shelf', {
    ground: '#13805a',
    cam: [0, 10.4, 20.5],
    at: [0, 1.35, 0.6],
    fov: 36.5,
    title: 'NIF Inventory',
    ink: '#ffffff',
    tz: 3.5,
    tw: 0.6,
    th: 2.15,
    az: -0.2,
  });
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const W = 8.4,
    H = 6.3,
    D = 1.9,
    n = 4,
    k = 3,
    t = 0.13,
    fm = mat('#18946a', 0.5),
    bk = mat('#107350', 0.7);
  for (let i = 0; i <= n; i++)
    put(
      s,
      new RoundedBoxGeometry(t, H + t + 0.02, D + 0.06, 3, 0.03),
      fm,
      -W / 2 + (W * i) / n,
      H / 2 + 0.1,
      0.03,
    );
  for (let j = 0; j <= k; j++)
    put(s, new T.BoxGeometry(W + t - 0.02, t - 0.02, D), fm, 0, 0.1 + (H * j) / k, 0);
  put(s, new T.BoxGeometry(W, H, 0.06), bk, 0, H / 2 + 0.05, -D / 2);
  const cols = ['#1cab7c', '#168c65', '#127654', '#22b985'],
    items = [],
    cw = W / n,
    ch = H / k;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < k; j++) {
      const x0 = -W / 2 + cw * i + t / 2 + 0.1,
        y0 = 0.1 + ch * j + t / 2,
        end = x0 + cw - t - 0.2;
      if (i === 0 && j === 2) continue;
      if (i === 2 && j === 1) {
        items.push({ x: (x0 + end) / 2, y: y0, w: 1.2, h: 1.2, d: 1.1, z: 0.2, hero: 1 });
        continue;
      }
      let x = x0;
      while (x < end - 0.28) {
        const w = Math.min([0.38, 0.5, 0.72, 0.95][Math.floor(rnd() * 4)], end - x);
        items.push({
          x: x + w / 2,
          y: y0,
          w: w - 0.04,
          h: 0.6 + rnd() * 1.02,
          d: 1 + rnd() * 0.4,
          z: rnd() * 0.35 - 0.1,
        });
        x += w;
      }
    }
  const wh = new T.Color('#fff6ea');
  let on;
  let bx = items.map((b, i) => {
    const c = cols[i % 4],
      m = put(s, new RoundedBoxGeometry(b.w, b.h, b.d, 3, 0.035), mat(c, 0.5), b.x, b.y + b.h / 2, b.z);
    m.userData = { z: b.z, c: new T.Color(c), y: b.y + b.h / 2, mid: b.y > 2 && b.y < 4 };
    const tape = new T.Mesh(
      new T.BoxGeometry(Math.min(0.2, b.w * 0.22), b.h + 0.006, b.d + 0.006),
      mat('#ffb184', 0.6),
    );
    tape.visible = false;
    m.add(tape);
    m.userData.t = tape;
    if (b.hero) on = m;
    return m;
  });
  s.hits = bx;
  // The visitor's word takes over the middle shelf, one white box per letter
  const stock = bx;
  let ver = 0,
    shown = 0;
  const restock = () => {
    ver = word.ver;
    bx.filter((m) => m.userData.ch).forEach((m) => s.g.remove(m));
    const n = word.chars.length,
      per = n > 8 ? 3 : 2,
      sp = (cw - t) / per,
      a = Math.floor((4 * per - n) / 2);
    stock.forEach((m) => (m.visible = !n || !m.userData.mid));
    const w = sp - 0.14,
      h = per === 2 ? 1.16 : 0.98,
      geo = new RoundedBoxGeometry(w, h, 1.15, 4, 0.045);
    const letters = word.chars.map((L, i) => {
      const q = a + i,
        cell = Math.floor(q / per),
        x = -W / 2 + cell * cw + t / 2 + sp * ((q % per) + 0.5),
        y = 0.1 + ch + t / 2 + h / 2,
        m = put(s, geo, mat('#fff6ea', 0.5), x, y, 0.3),
        l = letter(L, '#0f6647');
      l.scale.setScalar(Math.min(w, h) * 0.92);
      l.position.z = 0.578;
      m.add(l);
      m.userData = { z: 0.3, c: wh.clone(), y, ch: L, i, t: { visible: false } };
      return m;
    });
    bx = [...stock.filter((m) => m.visible), ...letters];
    s.hits = bx;
    if (n) on = null;
  };
  // finished state, for the small copy at the ending
  s.settle = () => {
    if (ver !== word.ver) restock();
    bx.forEach((m) => m.scale.setScalar(1));
  };
  s.label = (m) => (m === on ? 'Put it back' : 'Find this one');
  s.pick = (m) => {
    on = on === m ? null : m;
  };
  $('find').onclick = () => {
    let m;
    do m = bx[Math.floor(Math.random() * bx.length)];
    while (m === on);
    on = m;
  };
  s.tick = (dt) => {
    if (ver !== word.ver) restock();
    shown = s.k > 0.8 ? shown + dt : 0;
    bx.forEach((m) => {
      const u = m.userData,
        o = m === on;
      if (u.ch) {
        const e = calm.matches ? 1 : clamp((shown - u.i * 0.09) / 0.45),
          b = e - 1;
        m.scale.setScalar(Math.max(0.001, 1 + 2.4 * b * b * b + 1.4 * b * b));
      }
      m.position.z = damp(m.position.z, o ? 2.7 : u.z, o ? 4 : 6, dt);
      m.position.y = damp(
        m.position.y,
        u.y + (o && m.position.z > 1.6 ? 0.18 + (calm.matches ? 0 : Math.sin(view.clock * 1.6) * 0.06) : 0),
        5,
        dt,
      );
      m.rotation.y = damp(
        m.rotation.y,
        o && m.position.z > 1.7 ? -0.5 + (calm.matches ? 0 : Math.sin(view.clock * 0.7) * 0.35) : 0,
        4,
        dt,
      );
      m.material.color.lerp(o ? wh : u.c, 1 - Math.exp(-7 * dt));
      u.t.visible = o;
    });
  };
  return s;
}
