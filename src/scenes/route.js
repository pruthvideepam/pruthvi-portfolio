import * as T from 'three';
import { $, calm, lerp, clamp, ease, damp, V, mat, stage, put, lathe, view } from '../engine.js';

// The route: Dijkstra on real city positions, shown as cord round pegs
export default function route() {
  const s = stage('route', {
    ground: '#d5321d',
    cam: [0, 18.5, 16.5],
    at: [0, 0, 0.95],
    fov: 32.5,
    title: 'Pruthvi',
    ink: '#e9573f',
    tz: 0.2,
    tw: 0.93,
    th: 9,
    az: -0.06,
  });
  const C = [
    ['Mumbai', 19.08, 72.88],
    ['Pune', 18.52, 73.86],
    ['Solapur', 17.66, 75.91],
    ['Hyderabad', 17.39, 78.49],
    ['Visakhapatnam', 17.69, 83.22],
    ['Vijayawada', 16.51, 80.65],
    ['Kurnool', 15.83, 78.04],
    ['Panaji', 15.49, 73.83],
    ['Hubballi', 15.36, 75.12],
    ['Ballari', 15.14, 76.92],
    ['Nellore', 14.44, 79.99],
    ['Tirupati', 13.63, 79.42],
    ['Chennai', 13.08, 80.27],
    ['Bengaluru', 12.97, 77.59],
    ['Mangaluru', 12.91, 74.86],
    ['Mysuru', 12.3, 76.64],
    ['Salem', 11.66, 78.15],
    ['Kozhikode', 11.26, 75.78],
    ['Coimbatore', 11.02, 76.96],
    ['Tiruchirappalli', 10.79, 78.7],
    ['Kochi', 9.93, 76.27],
    ['Madurai', 9.93, 78.12],
    ['Thiruvananthapuram', 8.52, 76.94],
    ['Kanyakumari', 8.09, 77.54],
  ];
  const E =
    '0-1 0-7 1-2 1-8 2-3 2-9 2-8 3-5 3-6 5-4 5-10 6-9 6-11 6-5 7-8 7-14 8-9 8-14 9-13 10-11 10-12 11-12 11-13 13-12 13-15 13-16 13-8 14-15 14-17 15-17 15-18 16-18 16-19 16-12 17-20 17-18 18-20 18-21 19-21 19-12 20-22 21-23 21-22 22-23'
      .split(' ')
      .map((e) => e.split('-').map(Number));
  const Q = C.map((c) => V((c[2] - 77.6) * 1.22, 0, (13.6 - c[1]) * 1.25)),
    rad = Math.PI / 180;
  const km = (a, b) => {
    const p = C[a],
      q = C[b],
      h =
        Math.sin(((q[1] - p[1]) * rad) / 2) ** 2 +
        Math.cos(p[1] * rad) * Math.cos(q[1] * rad) * Math.sin(((q[2] - p[2]) * rad) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const N = C.map(() => []);
  E.forEach(([a, b]) => {
    const d = km(a, b);
    N[a].push([b, d]);
    N[b].push([a, d]);
  });
  const solve = (a, b) => {
    const D = C.map(() => 1 / 0),
      P = [],
      done = new Set();
    D[a] = 0;
    while (!done.has(b)) {
      let u = -1;
      D.forEach((d, i) => {
        if (!done.has(i) && (u < 0 || d < D[u])) u = i;
      });
      done.add(u);
      for (const [v, d] of N[u])
        if (D[u] + d < D[v]) {
          D[v] = D[u] + d;
          P[v] = u;
        }
    }
    const r = [b];
    while (r[0] !== a) r.unshift(P[r[0]]);
    return { r, d: D[b], seen: [...done] };
  };
  const geo = lathe([
    [0, 0],
    [0.21, 0],
    [0.23, 0.03],
    [0.21, 0.09],
    [0.165, 0.16],
    [0.155, 0.3],
    [0.155, 0.9],
    [0.14, 0.97],
    [0.09, 1.01],
    [0, 1.02],
  ]);
  const red = new T.Color('#cf2b17'),
    ivory = new T.Color('#fff4e6');
  const pegs = Q.map((q, i) => {
    const m = put(s, geo, mat('#cf2b17', 0.38, { clearcoat: 0.3, clearcoatRoughness: 0.4 }), q.x, 0, q.z);
    m.scale.y = 0.85;
    const h = new T.Mesh(
      new T.CylinderGeometry(0.5, 0.5, 2, 10),
      new T.MeshBasicMaterial({ visible: false }),
    );
    h.position.set(q.x, 0.9, q.z);
    h.userData.i = i;
    s.g.add(h);
    s.hits.push(h);
    return m;
  });
  const thm = mat('#a92010', 0.7);
  E.forEach(([a, b]) => {
    const A = Q[a],
      B = Q[b],
      L = A.distanceTo(B),
      o = put(s, new T.CylinderGeometry(0.03, 0.03, L, 6), thm);
    o.position.copy(A).lerp(B, 0.5).setY(0.5);
    o.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
  });
  const cm = mat('#fff6ea', 0.85);
  let cord,
    cur = [],
    t0 = 0,
    segs = 0;
  class Line extends T.Curve {
    constructor(p) {
      super();
      this.p = p;
      this.L = [0];
      for (let i = 1; i < p.length; i++) this.L.push(this.L[i - 1] + p[i].distanceTo(p[i - 1]));
    }
    getPoint(t, o = V(0, 0, 0)) {
      const L = this.L,
        d = t * L[L.length - 1];
      let i = 1;
      while (i < L.length - 1 && L[i] < d) i++;
      return o.copy(this.p[i - 1]).lerp(this.p[i], (d - L[i - 1]) / (L[i] - L[i - 1] || 1));
    }
    getPointAt(t, o) {
      return this.getPoint(t, o);
    }
    getTangentAt(t, o = V(0, 0, 0)) {
      const e = 0.0006;
      return o
        .copy(this.getPoint(Math.min(1, t + e)))
        .sub(this.getPoint(Math.max(0, t - e)))
        .normalize();
    }
    getTangent(t, o) {
      return this.getTangentAt(t, o);
    }
  }
  function wind(path) {
    const r = 0.235,
      p = [],
      y0 = 1.0;
    let n = 0;
    const add = (v, h) => p.push(V(v.x, h, v.z));
    const arc = (c, a, b, h) => {
      while (b <= a) b += Math.PI * 2;
      const k = Math.max(3, Math.ceil((b - a) / 0.3));
      for (let i = 0; i <= k; i++) {
        const t = lerp(a, b, i / k);
        p.push(V(c.x + r * Math.cos(t), h - 0.0 * i, c.z + r * Math.sin(t)));
      }
    };
    for (let lap = 0; lap < 2; lap++) {
      const seq = [...path, ...path.slice(1, -1).reverse()],
        h = y0 + 0.3 - lap * 0.17,
        M = seq.length;
      for (let i = 0; i < M; i++) {
        const P = Q[seq[(i - 1 + M) % M]],
          c = Q[seq[i]],
          X = Q[seq[(i + 1) % M]];
        const a0 = Math.atan2(c.z - P.z, c.x - P.x) - Math.PI / 2,
          a1 = Math.atan2(X.z - c.z, X.x - c.x) - Math.PI / 2;
        let d = (((a1 - a0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (M === 2) d = Math.PI;
        if (d < Math.PI + 0.01) arc(c, a0, a0 + Math.max(d, 0.02), h);
        else {
          const m = a0 - (Math.PI * 2 - d) / 2;
          p.push(V(c.x + r * Math.cos(m), h, c.z + r * Math.sin(m)));
        }
      }
    }
    if (cord) {
      s.g.remove(cord);
      cord.geometry.dispose();
    }
    const cv = new Line(p);
    segs = Math.min(1500, Math.ceil(cv.L.at(-1) * 26));
    cord = new T.Mesh(new T.TubeGeometry(cv, segs, 0.068, 8, false), cm);
    cord.castShadow = cord.receiveShadow = true;
    s.g.add(cord);
  }
  let from = 13,
    to = 3,
    mode = 0,
    mine = [],
    goal = 0,
    pc = null,
    order = [],
    ts = 0; // mode 0 look, 1 playing, 2 result
  const gold = mat('#ffc83a', 0.7),
    near = new T.Color('#ff7d62'),
    seen = new T.Color('#ffb3a2');
  const lay = () => {
    if (pc) {
      s.g.remove(pc);
      pc.geometry.dispose();
      pc = null;
    }
    if (mine.length < 2) return;
    const p = mine.map((i) => V(Q[i].x, 0.66, Q[i].z));
    pc = new T.Mesh(new T.TubeGeometry(new Line(p), mine.length * 40, 0.085, 8, false), gold);
    pc.castShadow = pc.receiveShadow = true;
    s.g.add(pc);
  };
  const len = (p) => p.slice(1).reduce((t, b, i) => t + km(p[i], b), 0),
    nm = (i) => C[i][0],
    btn = (a, b) => {
      $('race').textContent = a;
      $('next').textContent = b;
    };
  s.race = (a, b) => {
    if (a === undefined)
      do {
        a = Math.floor(Math.random() * 24);
        b = Math.floor(Math.random() * 24);
      } while (a === b || solve(a, b).r.length < 5 || solve(a, b).r.length > 7);
    mode = 1;
    goal = b;
    mine = [a];
    lay();
    if (cord) cord.visible = false;
    $('rt').textContent = `Get from ${nm(a)} to ${nm(b)}. Click connected pegs, one at a time.`;
    btn('Show the answer', 'Leave the race');
  };
  const finish = (done) => {
    const o = solve(mine[0], goal),
      me = Math.round(len(mine)),
      best = Math.round(o.d);
    mode = 2;
    cur = o.r;
    order = o.seen;
    ts = view.clock;
    wind(cur);
    t0 = calm.matches ? -9 : view.clock + order.length * 0.07 + 0.2;
    $('rt').textContent = !done
      ? `The shortest way is ${best} km, by way of ${cur.slice(1, -1).map(nm).join(', ')}.`
      : me <= best
        ? `You matched the algorithm. ${best} km is the shortest there is.`
        : `You: ${me} km. The algorithm: ${best} km. You were ${me - best} km over.`;
    btn('Race again', 'Just look around');
  };
  s.step = (i) => {
    const l = mine.at(-1);
    if (i === mine.at(-2)) {
      mine.pop();
      lay();
    } else if (N[l].some(([v]) => v === i) && !mine.includes(i)) {
      mine.push(i);
      lay();
    } else return;
    if (i === goal && mine.at(-1) === goal) finish(true);
    else
      $('rt').textContent =
        `${Math.round(len(mine))} km so far. Heading for ${nm(goal)}. Click the previous peg to step back.`;
  };
  $('race').onclick = () => (mode === 1 ? finish(false) : s.race());
  s.go = (a, b, quick) => {
    mode = 0;
    mine = [];
    lay();
    btn('Race the algorithm', 'Try another route');
    from = a;
    to = b;
    const o = solve(a, b);
    cur = o.r;
    wind(cur);
    t0 = quick || calm.matches ? -9 : view.clock;
    const via = cur.slice(1, -1).map((i) => C[i][0]);
    $('rt').textContent =
      `${C[a][0]} to ${C[b][0]}${via.length ? ' via ' + (via.length > 1 ? via.slice(0, -1).join(', ') + ' and ' + via.at(-1) : via[0]) : ', direct'}. ${Math.round(o.d)} km in straight lines.`;
  };
  s.pick = (h) => {
    const i = h.userData.i;
    if (mode === 1) s.step(i);
    else if (mode === 2) s.go(cur.at(-1), i === cur.at(-1) ? cur[0] : i);
    else if (i !== to) s.go(to, i);
  };
  s.label = (h) => {
    const i = h.userData.i;
    if (mode !== 1) return nm(i);
    const l = mine.at(-1),
      e = N[l].find(([v]) => v === i);
    return i === l
      ? nm(i)
      : i === mine.at(-2)
        ? 'Step back to ' + nm(i)
        : e && !mine.includes(i)
          ? `${nm(i)}, ${Math.round(e[1])} km`
          : nm(i) + ', not connected';
  };
  $('next').onclick = () => {
    if (mode === 1) return s.go(from, to);
    let i;
    do i = Math.floor(Math.random() * 24);
    while (cur.includes(i) || solve(to, i).r.length < 4);
    s.go(to, i);
  };
  s.tick = (dt) => {
    const k = clamp((view.clock - t0) / 2.2);
    if (cord) {
      cord.visible = mode !== 1;
      cord.geometry.setDrawRange(0, Math.floor(segs * ease(k)) * 48);
    }
    const pr = (e, i, on) => {
      e.style.opacity = on && s.k > 0.9 ? 1 : 0;
      if (on) {
        const v = V(Q[i].x, 2.1, Q[i].z);
        s.g.localToWorld(v);
        v.project(s.c);
        e.style.transform = `translate(${((v.x + 1) / 2) * view.w}px,${((1 - v.y) / 2) * view.h}px) translate(-50%,-100%)`;
      }
    };
    pr($('ca'), mine[0] ?? 0, mode === 1);
    pr($('cb'), goal, mode === 1);
    pegs.forEach((m, i) => {
      const play = mode === 1,
        on = play ? mine.includes(i) || i === goal : cur.includes(i),
        j = cur.indexOf(i),
        w = on && (play || view.clock - t0 > j * 0.13),
        nb = play && !on && N[mine.at(-1)].some(([v]) => v === i),
        se = mode === 2 && !w && order.includes(i) && view.clock - ts > order.indexOf(i) * 0.07;
      m.scale.y = damp(
        m.scale.y,
        w ? 1.5 : nb ? 1.08 + (calm.matches ? 0 : Math.sin(view.clock * 5) * 0.07) : 0.85,
        9,
        dt,
      );
      m.scale.x = m.scale.z = damp(m.scale.x, w ? 1.32 : 1, 9, dt);
      m.material.color.lerp(w ? ivory : nb ? near : se ? seen : red, 1 - Math.exp(-8 * dt));
    });
  };
  s.start = () => s.go(13, 3);
  return s;
}
