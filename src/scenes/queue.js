import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { $, calm, damp, V, mat, stage, put, lathe, view } from '../engine.js';
import { word, letter } from '../word.js';

// The queue: figures shuffle up when someone is called
export default function queue() {
  const s = stage('queue', {
    ground: '#1d3bdb',
    cam: [0, 14.4, 16.8],
    at: [0, 0.2, -2.6],
    fov: 33.5,
    title: 'Smart Queue',
    ink: '#ffffff',
    tz: -10.3,
    tw: 0.8,
    th: 3.8,
  });
  const pr = [
    [0, 0],
    [0.44, 0],
    [0.5, 0.04],
    [0.52, 0.12],
  ];
  for (let j = 1; j <= 10; j++) pr.push([0.52 - 0.01 * j, 0.12 + 0.1 * j]);
  for (let j = 1; j < 10; j++) {
    const t = ((Math.PI / 2) * j) / 10;
    pr.push([0.42 * Math.cos(t), 1.12 + 0.36 * Math.sin(t)]);
  }
  pr.push([0.13, 1.46]);
  for (let j = 0; j <= 20; j++) {
    const t = Math.PI * (0.13 + (0.87 * j) / 20);
    pr.push([0.36 * Math.sin(t), 1.78 - 0.36 * Math.cos(t)]);
  }
  const G = lathe(pr, 56),
    blue = new T.Color('#2246ea'),
    wh = new T.Color('#fff8ef'),
    path = [];
  let last = null;
  for (let i = 0; i < 900; i++) {
    const t = i / 899,
      x = 5.4 * Math.sin(t * Math.PI * 2.35 + 0.75) + 0.2,
      z = 1.3 - t * 7.6;
    if (!last || Math.hypot(x - last.x, z - last.z) >= 1.24) {
      last = V(x, 0, z);
      path.push(last);
    }
  }
  s.figure = G;
  s.blue = mat('#2246ea', 0.36, { clearcoat: 0.35, clearcoatRoughness: 0.35 });
  s.white = mat('#fff8ef', 0.36, { clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const front = V(-1.5, 0, 3.0),
    mk = (p, c) => {
      const m = put(s, G, mat(c, 0.36, { clearcoat: 0.35, clearcoatRoughness: 0.35 }), p.x, 0, p.z);
      m.userData = { to: p.clone(), c: new T.Color(c), d: 0, w: 0 };
      s.hits.push(m);
      return m;
    };
  let line = path.map((p) => mk(p, '#2246ea')),
    hero = mk(front, '#fff8ef');
  // The visitor's word, held up on cards. The line runs right to left there, so the word is dealt backwards.
  const board = new RoundedBoxGeometry(1.12, 1.12, 0.09, 4, 0.045),
    pole = new T.CylinderGeometry(0.045, 0.045, 1.5, 12),
    card = mat('#fff8ef', 0.55),
    SLOT = 11; // the last place in line that faces the visitor
  const sign = (m) => {
    const c = new T.Group(),
      p = new T.Mesh(pole, card),
      b = new T.Mesh(board, card);
    p.position.set(0, 1.6, 0.5);
    b.position.set(0, 2.72, 0.5);
    b.rotation.x = -0.42;
    p.castShadow = b.castShadow = b.receiveShadow = true;
    c.add(p, b);
    c.visible = false;
    m.add(c);
    Object.assign(m.userData, { sign: c, board: b, ch: '', up: 0 });
  };
  [...line, hero].forEach(sign);
  let shown = 0;
  const hold = (dt) => {
    shown = s.k > 0.85 ? shown + dt : 0;
    const n = word.chars.length,
      a = SLOT - n - Math.floor((SLOT - 1 - n) / 2);
    for (const m of [...line, hero]) {
      const u = m.userData,
        j = m === hero || u.gone ? -1 : line.indexOf(m) - a,
        ch = j >= 0 && j < n ? word.chars[n - 1 - j] : '';
      if (ch !== u.ch && u.up < 0.06) {
        u.ch = ch;
        u.board.clear();
        if (ch) {
          const l = letter(ch, '#1d3bdb');
          l.position.z = 0.047;
          u.board.add(l);
        }
      }
      const on = u.ch && u.ch === ch && shown > 0.12 + (n - 1 - j) * 0.09;
      u.up = calm.matches ? +!!on : damp(u.up, on ? 1 : 0, on ? 9 : 16, dt);
      u.sign.visible = u.up > 0.03;
      u.sign.scale.setScalar(Math.max(0.001, u.up));
      u.sign.position.y = (1 - u.up) * 1.2;
      u.sign.rotation.z = calm.matches ? 0 : Math.sin(view.clock * 1.7 + m.id) * 0.035;
    }
  };
  const send = (m, p, d = 0) => {
    m.userData.to.copy(p);
    m.userData.d = d;
  };
  const call = (m) => {
    const old = hero;
    let i = m ? line.indexOf(m) : Math.floor(Math.random() * Math.min(line.length, 14));
    if (i < 0) return;
    const nw = line.splice(i, 1)[0];
    nw.userData.c = wh;
    send(nw, front, 0.25);
    hero = nw;
    send(old, V(-13, 0, 5.5));
    old.userData.gone = true;
    line.forEach((d, j) => send(d, path[j], j >= i ? 0.05 * (j - i) + 0.2 : 0));
    line.push(old);
  };
  $('call').onclick = () => call();
  s.pick = (h) => {
    if (h !== hero) call(h);
  };
  s.label = (h) => (h === hero ? 'Being served' : 'Call this one');
  s.tick = (dt) => {
    hold(dt);
    for (const m of [...line, hero]) {
      const u = m.userData;
      if (u.d > 0) {
        u.d -= dt;
        continue;
      }
      const d = Math.hypot(u.to.x - m.position.x, u.to.z - m.position.z);
      if (u.gone && d < 1.2) {
        u.gone = false;
        u.c = blue;
        m.material.color.copy(blue);
        m.position.set(9, 0, -14);
        u.to.copy(path[line.indexOf(m)] || path.at(-1));
        continue;
      }
      m.position.x = damp(m.position.x, u.to.x, 3.6, dt);
      m.position.z = damp(m.position.z, u.to.z, 3.6, dt);
      m.position.y = calm.matches ? 0 : Math.abs(Math.sin(view.clock * 11)) * Math.min(0.16, d * 0.12);
      m.material.color.lerp(u.c, 1 - Math.exp(-4 * dt));
    }
  };
  return s;
}
