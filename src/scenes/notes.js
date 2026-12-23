import * as T from 'three';
import { $, calm, lerp, clamp, ease, damp, mat, stage, put, view } from '../engine.js';
import { word, setWord, block } from '../word.js';

// The notepad: sheets bend for real as you scroll and hover
export default function notes() {
  const s = stage('notes', {
    ground: '#f0b01c',
    cam: [0, 12.6, 14.6],
    at: [0, 0.2, -0.9],
    fov: 34,
    title: 'TempNotepad',
    ink: '#1b1510',
    tz: -6.2,
    tw: 0.84,
    th: 3.6,
    az: -0.56,
  });
  const W = 4.2,
    L = 5.6,
    n = 44,
    b = new T.InstancedMesh(new T.BoxGeometry(W, 0.03, L), mat('#fffaf0', 0.9), n),
    m4 = new T.Matrix4();
  for (let i = 0; i < n; i++) {
    m4.makeRotationY((Math.random() - 0.5) * 0.006);
    m4.setPosition((Math.random() - 0.5) * 0.04, 0.018 + i * 0.037, (Math.random() - 0.5) * 0.04);
    b.setMatrixAt(i, m4);
  }
  b.castShadow = b.receiveShadow = true;
  s.g.add(b);
  const top = n * 0.037,
    NX = 34,
    NY = 44,
    dx = -0.62,
    dz = 0.785,
    pm = mat('#fffdf7', 0.85, { side: T.DoubleSide });
  const sh = Array.from({ length: 7 }, () => {
    const g = new T.PlaneGeometry(W, L, NX, NY);
    g.rotateX(-Math.PI / 2);
    const o = put(s, g, pm);
    o.userData.b = g.attributes.position.array.slice();
    return o;
  });
  const bend = (o, curl, r, lift) => {
    const P = o.geometry.attributes.position,
      B = o.userData.b,
      mx = Math.PI * 0.93;
    for (let i = 0; i < P.count; i++) {
      let x = B[i * 3],
        z = B[i * 3 + 2],
        q = x * dx + z * dz - curl,
        y = 0;
      if (q > 0) {
        let a = q / r,
          d;
        if (a > mx) {
          const e = q - r * mx;
          d = r * Math.sin(mx) + e * Math.cos(mx);
          y = r * (1 - Math.cos(mx)) + e * Math.sin(mx);
        } else {
          d = r * Math.sin(a);
          y = r * (1 - Math.cos(a));
        }
        x += dx * (d - q);
        z += dz * (d - q);
      }
      P.setXYZ(i, x, top + lift + y, z);
    }
    P.needsUpdate = true;
    o.geometry.computeVertexNormals();
  };
  // the top sheet carries whatever the visitor writes
  const page = () => {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 1024;
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return { c, t, m: mat('#ffffff', 0.85, { side: T.DoubleSide, map: t }) };
  };
  const write = (p, txt, hint) => {
    const x = p.c.getContext('2d');
    x.fillStyle = '#fffdf7';
    x.fillRect(0, 0, 768, 1024);
    x.fillStyle = txt ? '#1b1510' : '#c9bfae';
    let z = 118,
      L;
    const s0 = txt || hint;
    for (;;) {
      x.font = `500 ${z}px Host, Arial, sans-serif`;
      x.letterSpacing = `${-z * 0.035}px`;
      L = [''];
      for (const para of s0.split('\n')) {
        if (L.at(-1) !== '') L.push('');
        for (let w of para.split(/\s+/)) {
          while (x.measureText(w).width > 640 && w.length > 1) {
            let n = w.length;
            while (x.measureText(w.slice(0, n)).width > 640) n--;
            if (L.at(-1)) L.push('');
            L[L.length - 1] = w.slice(0, n);
            L.push('');
            w = w.slice(n);
          }
          const q = L.at(-1) ? L.at(-1) + ' ' + w : w;
          if (x.measureText(q).width > 640 && L.at(-1)) L.push(w);
          else L[L.length - 1] = q;
        }
      }
      if (L.length * z * 1.08 < 850 || z < 34) break;
      z -= 8;
    }
    x.textBaseline = 'top';
    L.forEach((l, i) => x.fillText(l, 66, 74 + i * z * 1.08));
    p.t.needsUpdate = true;
  };
  const topP = page(),
    flyP = page(),
    inp = $('note'),
    out = $('noteout');
  write(topP, '', 'Write here');
  sh[6].material = topP.m;
  const fr = new T.Mesh(new T.PlaneGeometry(W, L, 14, 18), flyP.m);
  fr.castShadow = true;
  fr.visible = false;
  s.sc.add(fr);
  const fb = fr.geometry.attributes.position.array.slice();
  let open = 0.2,
    fly = -1,
    busy = false,
    blank = false;
  const q0 = new T.Quaternion(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    eu = new T.Euler();
  // The letters come off the paper as solid blocks and land in a row in front of the pad
  let row = [],
    ver = 0;
  const spell = () => {
    row.forEach((b) => s.sc.remove(b));
    const n = word.chars.length,
      size = Math.min(1.12, 8.6 / n);
    row = word.chars.map((ch, i) => {
      const b = block(ch, '#d5321d', '#fff4e6'),
        c = i - (n - 1) / 2;
      b.visible = false;
      b.userData = {
        size,
        from: [(c * 3.7) / n, 0.9, 0.12],
        x: c * size * 1.1,
        z: 2.75 + (Math.random() - 0.5) * 0.12,
        ry: (Math.random() - 0.5) * 0.16,
        wait: 1.15 + i * 0.09,
        vy: 0,
        t: 0,
        spin: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3),
      };
      s.sc.add(b);
      return b;
    });
    ver = word.ver;
  };
  const drop = (dt) => {
    // the pad slides back to make room for the word
    s.g.position.z = damp(s.g.position.z, row.length && (fly < 0 || fly > 0.9) ? -2.3 : 0, 4, dt);
    for (const b of row) {
      const u = b.userData;
      if (u.done) {
        // on the way to the next project they hop off the screen, over the visitor's head
        const h = s.p > 0 ? 1 - s.k : 0,
          rest = u.size / 2;
        b.visible = s.k > 0.02 && (s.p > 0 || s.k > 0.4);
        b.position.set(
          u.x * (1 + h * 0.5),
          rest + Math.sin(Math.min(1, h * 1.15) * Math.PI * 0.6) * 8,
          u.z + h * 13,
        );
        b.rotation.set(-h * u.spin * 0.8, u.ry, 0);
        b.scale.setScalar(u.size * (s.p > 0 ? 1 : clamp(s.k * 2 - 1)));
        continue;
      }
      if (calm.matches || s.k < 0.5) {
        u.done = b.visible = true;
        continue;
      }
      if (fly >= 0 && fly < u.wait) {
        // still on the paper: swell out of the sheet
        const e = clamp((fly - u.wait + 0.3) / 0.3);
        b.visible = e > 0;
        b.position.set(...u.from);
        b.position.z += e * 0.35;
        fr.updateMatrixWorld();
        b.position.applyMatrix4(fr.matrixWorld);
        b.quaternion.copy(fr.quaternion);
        b.scale.setScalar(Math.max(0.001, Math.min(u.size, 3.4 / row.length) * e));
        u.y0 = b.position.y;
        continue;
      }
      // fall, bounce, settle
      u.t += dt;
      u.vy -= 26 * dt;
      b.visible = true;
      const k = clamp(u.t / 0.62);
      b.position.x = damp(b.position.x, u.x, 6, dt);
      b.position.z = damp(b.position.z, u.z, 6, dt);
      b.position.y += u.vy * dt;
      b.scale.setScalar(damp(b.scale.x, u.size, 7, dt));
      const rest = b.scale.x / 2;
      if (b.position.y < rest) {
        b.position.y = rest;
        u.vy = u.vy < -1.2 ? -u.vy * 0.36 : 0;
      }
      b.rotation.set((1 - ease(k)) * (-0.72 + Math.sin(k * Math.PI) * u.spin * 0.3), u.ry * k, 0);
      if (u.t > 1.6) u.done = true;
    }
  };
  const tear = () => {
    if (fly >= 0) return;
    const t = inp.value.trim();
    write(flyP, t, ' ');
    write(topP, '', 'Write here');
    fly = 0;
    blank = false;
    fr.visible = true;
    inp.value = '';
    inp.blur();
    if (t && setWord(t)) {
      spell();
      out.textContent = `Keep scrolling. \u201c${word.text}\u201d is coming with you.`;
    } else if (t) out.textContent = 'Off it goes. Try one with a word in it.';
    else out.textContent = 'That one was blank. Write something first, then tear it off.';
  };
  inp.addEventListener('input', () => {
    write(topP, inp.value.slice(0, 120), 'Write here');
  });
  inp.addEventListener('focus', () => {
    busy = true;
    out.textContent = 'Write something, then tear it off and keep scrolling.';
  });
  inp.addEventListener('blur', () => (busy = false));
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      tear();
    }
  });
  $('tear').onclick = tear;
  s.pick = () => inp.focus({ preventScroll: true });
  s.label = () => 'Write on it';
  s.hits = [b, ...sh];
  s.tick = (dt) => {
    const flat = busy || inp.value;
    open = damp(
      open,
      flat || fly >= 0 ? -0.12 : clamp(0.3 + s.p * 0.75 + s.mx * 0.2, -0.1, 1.2),
      flat ? 6 : 3,
      dt,
    );
    sh.forEach((o, k) =>
      bend(
        o,
        lerp(3.3, 1.6 - k * 0.42, open),
        0.48 + k * 0.17,
        0.012 + k * 0.012 + (calm.matches ? 0 : Math.sin(view.clock * 1.1 + k * 0.5) * 0.004),
      ),
    );
    if (fly >= 0) {
      fly += dt;
      if (row.length && ver === word.ver && fly > 1.1 && !blank) {
        blank = true;
        write(flyP, '', ' ');
      }
      const a = ease(clamp(fly / 0.9)),
        b2 = clamp((fly - 2.3) / 1.1),
        c = b2 * b2,
        P = fr.geometry.attributes.position,
        wv = 0.05 + Math.sin(Math.min(1, fly) * Math.PI) * 0.3 + c * 0.4;
      for (let i = 0; i < P.count; i++) {
        const x = fb[i * 3],
          y = fb[i * 3 + 1];
        P.setZ(i, Math.sin(x * 0.9 + y * 0.7 + fly * 5) * wv * (calm.matches ? 0 : 1));
      }
      P.needsUpdate = true;
      fr.geometry.computeVertexNormals();
      q0.setFromEuler(eu.set(-Math.PI / 2, 0, s.g.rotation.y, 'XYZ'));
      q1.setFromEuler(eu.set(-0.72, 0, 0.04));
      q2.setFromEuler(eu.set(-1.6, 0.9, 1.2));
      fr.quaternion.copy(q0).slerp(q1, a).slerp(q2, c);
      fr.position.set(lerp(0, 0.1, a) + c * 13, lerp(top + 0.15, 5.2, a) + c * 5, lerp(0, 4.2, a) - c * 20);
      fr.scale.setScalar(lerp(1, 0.86, a) * (1 - c * 0.3));
      if (b2 >= 1 || s.k < 0.5) {
        fly = -1;
        fr.visible = false;
      }
    }
    drop(dt);
  };
  return s;
}
