import * as T from 'three';
import { calm, clamp, damp, V, mat, stage } from '../engine.js';
import { word, block } from '../word.js';
import { SCRIPT } from '../script.js';

// The ending: everything on one floor, tied together by the cord
export default function ending(S) {
  const E = stage('end', {
    ground: '#ece3d7',
    cam: [0, 14, 18.5],
    at: [0, 0, -0.1],
    fov: 33,
    title: 'Where to next?',
    ink: '#1b1510',
    tz: -8.2,
    tw: 0.74,
    th: 3.4,
  });
  const g = E.g,
    red = mat('#d5321d', 0.75);
  let made = -1,
    cord = [],
    shape = null;
  const mini = S.map((s, i) => {
    const m = new T.Group();
    m.userData = { go: i, lift: 0 };
    g.add(m);
    return m;
  });
  const make = () => {
    made = word.ver;
    mini.forEach((m) => m.clear());
    S[3].settle();
    const add = (i, src, k, rot) => {
      const c = src.clone();
      c.position.set(0, 0, 0);
      c.rotation.set(0, rot, 0);
      c.scale.setScalar(k);
      c.visible = true;
      mini[i].add(c);
      mini[i].updateMatrixWorld(true);
    };
    add(0, S[0].g, 0.5, -0.1);
    add(1, S[1].g, 0.7, -0.56);
    add(3, S[3].g, 0.5, -0.3);
    const f = S[2].figure;
    [
      [-1.5, -0.9],
      [-0.55, -1.15],
      [0.4, -1.05],
      [1.3, -0.6],
    ].forEach(([x, z]) => {
      const o = new T.Mesh(f, S[2].blue);
      o.position.set(x, 0, z);
      o.scale.setScalar(0.8);
      mini[2].add(o);
    });
    const h = new T.Mesh(f, S[2].white);
    h.position.set(-0.2, 0, 0.75);
    h.scale.setScalar(0.92);
    mini[2].add(h);
    g.traverse((o) => {
      if (o.isMesh && o.material.visible) o.castShadow = o.receiveShadow = true;
    });
    E.hits = mini;
  };
  // Writes the word on the floor in the title's place. Returns the strokes, last one ending at the far right
  const handwriting = (tall) => {
    const plain = word.text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    if (!plain || [...plain].some((c) => !SCRIPT[c])) return null;
    const lines = [],
      marks = [];
    let x = 0;
    for (const c of plain) {
      const [w, ...strokes] = SCRIPT[c],
        all = strokes.map((t) =>
          t
            .split(' ')
            .map((p) => p.split(',').map(Number))
            .map(([a, b]) => [a + x, b]),
        );
      // the stroke that leads on to the next letter goes last; dots and crossbars are added afterwards
      const out = all.reduce((m, t) => (t.at(-1)[0] > m.at(-1)[0] && t.length > 2 ? t : m));
      for (const t of all) {
        if (t === out) continue;
        (t.length < 6 ? marks : lines).push(t);
      }
      const prev = lines.at(-1),
        gap = prev ? Math.hypot(prev.at(-1)[0] - out[0][0], prev.at(-1)[1] - out[0][1]) : 99;
      if (gap < 2.5) prev.push(...out.slice(gap < 0.5 ? 1 : 0));
      else lines.push(out);
      x += w;
    }
    const k = Math.min(0.2, (tall ? 11.5 : 15.5) / x),
      base = tall ? -10.6 : -7.4,
      mid = tall ? 0 : -1.6,
      fit = (t) => t.map(([a, b]) => [(a - x / 2) * k + mid, base + (b - 9) * k * 1.25]);
    return { lines: [...marks, ...lines].map(fit), marks: marks.length };
  };
  let tiles = [];
  const ball = new T.SphereGeometry(1, 16, 12);
  const lay = (tall, weave) => {
    for (const c of cord) {
      g.remove(c.m, ...c.ends);
      c.m.geometry.dispose();
    }
    tiles.forEach((b) => g.remove(b));
    tiles = [];
    const hand = handwriting(tall),
      runs = hand ? hand.lines : [weave];
    if (hand) {
      // from the last letter, round the side and back past every project to the email address
      const back = tall
        ? [[6.1, -7.4], ...weave.slice(5)]
        : [
            [11.6, -5.2],
            [11.2, -1.5],
            [9.4, 0.9],
            [5.6, 1.8],
            [3.6, 1.9],
            [4.7, -0.4],
            [3.4, -2.4],
            [0.5, -1.9],
            [0.3, 0.9],
            [-1.2, 2.6],
            [-3.6, 1.9],
            [-4.9, 1.6],
            [-7.6, 3],
            [-7.6, 5.2],
            [-7.2, 7.6],
            [-7, 13],
          ];
      runs[runs.length - 1] = [...runs.at(-1), ...back];
    } else if (word.text) {
      // letters the script doesn't have (other alphabets, emoji) stand there as blocks instead
      const n = word.chars.length,
        size = Math.min(tall ? 2 : 2.3, (tall ? 11 : 18) / n / 1.1);
      tiles = word.chars.map((ch, i) => {
        const b = block(ch, '#d5321d', '#fff4e6');
        b.scale.setScalar(size);
        b.position.set((i - (n - 1) / 2) * size * 1.1, size / 2, tall ? -10.8 : -7);
        g.add(b);
        return b;
      });
    }
    E.tt.visible = !word.text;
    const r = tall ? 0.085 : 0.1;
    cord = runs.map((w) => {
      const curve = new T.CatmullRomCurve3(
        w.map(([x, z]) => V(x, r, z)),
        false,
        'centripetal',
      );
      curve.arcLengthDivisions = w.length * 24;
      const len = curve.getLength(),
        n = Math.max(12, Math.ceil(len * 11)),
        m = new T.Mesh(new T.TubeGeometry(curve, n, r, 10, false), red),
        ends = [w[0], w.at(-1)].map(([x, z]) => {
          const e = new T.Mesh(ball, red);
          e.position.set(x, r, z);
          e.scale.setScalar(r);
          e.castShadow = true;
          return e;
        });
      m.castShadow = m.receiveShadow = true;
      g.add(m, ...ends);
      return { m, ends, len, n };
    });
    // one after another, in the order a hand would write them: letters, then dots and crossbars with the last one
    const total = cord.reduce((a, c) => a + c.len, 0);
    let a = 0;
    const marks = hand ? hand.marks : 0;
    cord.slice(marks).forEach((c) => {
      c.a = a;
      a = c.b = a + c.len / total;
    });
    const end = cord.at(-1);
    end.b = 1;
    cord.slice(0, marks).forEach((c, i) => {
      c.a = Math.min(0.9, end.a + 0.03 + i * 0.03);
      c.b = c.a + 0.05;
    });
  };
  E.arrange = (tall) => {
    if (made !== word.ver) {
      make();
      shape = null;
    }
    if (shape === tall) return;
    shape = tall;
    const p = tall
      ? [
          [-2.5, -3.6],
          [2.5, 1.4],
          [-2.5, 2.2],
          [2.6, -4.2],
        ]
      : [
          [-7.3, -0.6],
          [-2.2, -0.9],
          [2.5, -0.1],
          [7.2, -0.9],
        ];
    mini.forEach((m, i) => {
      m.position.set(p[i][0], 0, p[i][1]);
      m.scale.setScalar(tall && i === 3 ? 0.72 : 1);
    });
    E.tt.position.z = tall ? -12.6 : -9;
    E.tw = tall ? 0.92 : 0.66;
    const w = tall
      ? [
          [-6, -8],
          [-5, -1.6],
          [-2, -0.6],
          [0.1, -2.4],
          [1, -3.3],
          [4.9, -3],
          [4.9, -1.6],
          [1, -1.2],
          [-4.4, 0.1],
          [-4.8, 3.4],
          [-2.4, 4],
          [-0.2, 3],
          [0.2, 4.4],
          [4.6, 4.2],
          [4.7, 5.6],
          [0, 5.6],
          [-3.4, 7.2],
          [-3.8, 13],
        ]
      : [
          [-14, -6],
          [-10.8, 1],
          [-7.6, 3],
          [-4.9, 1.6],
          [-3.6, 1.9],
          [-1.2, 2.6],
          [0.3, 0.9],
          [0.5, -1.9],
          [3.4, -2.4],
          [4.7, -0.4],
          [3.6, 1.9],
          [5.6, 1.7],
          [9.4, 0.7],
          [10.2, 2.8],
          [6, 4.1],
          [-1, 3.9],
          [-6.6, 5],
          [-7.2, 7.6],
          [-7, 13],
        ];
    lay(tall, w);
  };
  let q = 0,
    seen = 0;
  E.over = -1;
  E.tick = (dt, p) => {
    if (seen !== word.ver) {
      seen = word.ver;
      q = 0;
    }
    q = damp(q, p, calm.matches ? 99 : word.text ? 1.5 : 2.6, dt);
    if (q > 0.997) q = 1;
    for (const c of cord) {
      const f = clamp((q - c.a) / (c.b - c.a));
      c.m.geometry.setDrawRange(0, Math.floor(c.n * f) * 60);
      c.ends[0].visible = f > 0;
      c.ends[1].visible = f >= 1;
    }
    tiles.forEach((b, i) => {
      const f = calm.matches ? 1 : clamp((q - 0.05 - i * 0.05) / 0.16);
      b.visible = f > 0;
      b.position.y = b.scale.y / 2 + (1 - f) ** 2 * 6;
    });
    mini.forEach((m, i) => {
      const on = clamp((q - 0.12 - i * 0.13) / 0.2),
        e = 1 - (1 - on) ** 3;
      m.userData.lift = damp(m.userData.lift, E.over === i ? 1 : 0, 8, dt);
      m.position.y = -(1 - e) * 4.5 + m.userData.lift * 0.45;
      m.visible = on > 0;
      m.rotation.y = (1 - e) * -1.4 + m.userData.lift * 0.22;
    });
  };
  E.names = ['Back to Shortest Path', 'Back to TempNotepad', 'Back to Smart Queue', 'Back to NIF Inventory'];
  return E;
}
