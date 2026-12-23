import './style.css';
import './visits.js';
import * as T from 'three';
import { $, calm, lerp, clamp, damp, V, stage, view, BET, R } from './engine.js';
import route from './scenes/route.js';
import notes from './scenes/notes.js';
import queue from './scenes/queue.js';
import shelf from './scenes/shelf.js';
import finale from './scenes/ending.js';

const S = [route(), notes(), queue(), shelf()],
  E = finale(S);

/* Sizing, input and the loop */
let prev = performance.now(),
  sharp = 1,
  slow = 0;
const size = () => {
  view.w = document.documentElement.clientWidth;
  view.h = $('gl').clientHeight;
  R.setPixelRatio(Math.min(devicePixelRatio, view.w < 820 ? 1.75 : 2) * sharp);
  R.setSize(view.w, view.h, false);
};
const ray = new T.Raycaster(),
  pt = new T.Vector2();
const cast = (s, e) => {
  const r = $('pin').getBoundingClientRect();
  pt.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(pt, s.c);
  return ray.intersectObjects(s.hits, false)[0];
};
const show = $('show'),
  pin = $('pin'),
  tip = $('tip'),
  list = [...document.querySelectorAll('#idx a')];
let act = 0,
  down = null,
  moved = 0;
const cur = () => S[act],
  U = 1.7; // each stage lasts 1.7 screens of scrolling
const at = (i) => show.offsetTop + (i + 0.5) * U * view.h * (i ? 1 : 0) - (i ? view.h * 0.1 : 0);
const say = (e, h, s) => {
  const t = h ? s.label(h.object) : '';
  tip.style.opacity = t ? 1 : 0;
  if (t) tip.textContent = t;
  tip.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-170%)`;
  pin.classList.toggle('hot', !!t);
};
pin.addEventListener('pointerdown', (e) => {
  if (e.target.closest('a,button,input')) return;
  down = { x: e.clientX, y: e.clientY, t: cur().turn };
  moved = 0;
});
pin.addEventListener('pointermove', (e) => {
  const s = cur(),
    r = pin.getBoundingClientRect();
  s.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
  s.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  if (down && e.buttons) {
    const d = e.clientX - down.x;
    moved = Math.max(moved, Math.abs(d), Math.abs(e.clientY - down.y));
    if (moved > 5) {
      pin.classList.add('drag');
      tip.style.opacity = 0;
      s.turn = clamp(down.t + d * 0.006, -s.lim, s.lim);
    }
    return;
  }
  if (e.pointerType === 'mouse')
    say(e, e.target.closest('a,button,input') || s.k < 0.9 ? null : cast(s, e), s);
});
// picking waits for click, so that focusing the note opens the keyboard on phones
pin.addEventListener('click', (e) => {
  const s = cur();
  if (e.target.closest('a,button,input') || moved >= 6 || s.k <= 0.6) return;
  const h = cast(s, e);
  if (h) s.pick(h.object);
});
const up = () => {
  down = null;
  pin.classList.remove('drag');
};
pin.addEventListener('pointerup', up);
pin.addEventListener('pointercancel', up);
pin.addEventListener('pointerleave', () => {
  down = null;
  pin.classList.remove('drag', 'hot');
  tip.style.opacity = 0;
  cur().tx = cur().ty = 0;
});
for (const a of document.querySelectorAll('[data-go]'))
  a.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: at(+a.dataset.go), behavior: calm.matches ? 'auto' : 'smooth' });
  });
let still0 = false;
const mix = new T.Color(),
  cp = V(0, 0, 0),
  ca = V(0, 0, 0),
  Y = V(0, 1, 0);
const fin = $('fin'),
  cv = $('gl');
let home = true;
const hitE = (e) => {
  const r = fin.getBoundingClientRect();
  pt.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(pt, E.c);
  let o = ray.intersectObjects(E.hits, true)[0]?.object;
  while (o && o.userData.go === undefined) o = o.parent;
  return o;
};
const jump = (i) => scrollTo({ top: at(i), behavior: calm.matches ? 'auto' : 'smooth' }),
  ft = $('fintip');
fin.addEventListener('pointermove', (e) => {
  const r = fin.getBoundingClientRect();
  E.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
  E.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  const o = e.target.closest('a') || !E.live ? null : hitE(e);
  E.over = o ? o.userData.go : -1;
  fin.style.cursor = o ? 'pointer' : '';
  ft.style.opacity = o ? 1 : 0;
  if (o) {
    ft.textContent = E.names[o.userData.go];
    ft.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px) translate(-50%,-170%)`;
  }
});
fin.addEventListener('pointerleave', () => {
  E.over = -1;
  ft.style.opacity = 0;
  E.tx = E.ty = 0;
});
fin.addEventListener('click', (e) => {
  if (e.target.closest('a') || !E.live) return;
  const o = hitE(e);
  if (o) jump(o.userData.go);
});
const ending = (dt) => {
  const r = fin.getBoundingClientRect();
  if (r.top >= view.h || r.bottom <= 0) return false;
  if (home) {
    fin.prepend(cv);
    home = false;
  }
  E.live = true;
  const p = clamp(((view.h - r.top) / view.h) * 1.25 - 0.25),
    a = view.w / view.h,
    tall = a < 0.95,
    c = E.c,
    still = calm.matches ? 0 : 1;
  E.arrange(tall);
  E.mx = damp(E.mx, E.tx, 4, dt);
  E.my = damp(E.my, E.ty, 4, dt);
  E.tick(dt, p);
  c.position.copy(E.home).applyAxisAngle(Y, -E.mx * 0.06 * still);
  c.position.y += (1 - p) * 5 * still - E.my * 0.5 * still;
  c.lookAt(E.at);
  const eh = tall ? $('contact').offsetHeight + 22 : 0,
    fe = view.h - eh - 12;
  c.fov =
    (2 *
      Math.atan(
        Math.tan((E.fov * Math.PI) / 360) *
          Math.max(1, (tall ? 0.86 : 1.78) / a, tall ? (view.h / fe) * 1.12 : 0),
      ) *
      180) /
    Math.PI;
  c.aspect = a;
  c.setViewOffset(
    view.w,
    view.h,
    0,
    tall ? view.h / 2 - (12 + fe / 2) + view.h * 0.03 : view.h * 0.06,
    view.w,
    view.h,
  );
  const d = E.tt.position.clone().sub(E.home).dot(E.at.clone().sub(E.home).normalize()),
    z = Math.min((2 * d * Math.tan((c.fov * Math.PI) / 360) * a * E.tw) / E.A, E.th);
  E.tt.scale.set(z, z * 1.5, 1);
  R.setViewport(0, 0, view.w, view.h);
  R.render(E.sc, c);
  return true;
};
// if a device can't keep up (under about 28 frames a second), draw fewer pixels
const pace = (dt) => {
  slow = dt > 0.036 ? slow + 1 : Math.max(0, slow - 2);
  if (slow > 45 && sharp > 0.5) {
    sharp = Math.max(0.5, sharp - 0.2);
    slow = 0;
    size();
  }
};
const frame = (now) => {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  view.clock += dt;
  pace(dt);
  if (ending(dt)) return;
  E.live = false;
  if (!home) {
    pin.prepend(cv);
    home = true;
  }
  const y = (scrollY - show.offsetTop) / view.h;
  const past = y > S.length * U + 0.05;
  if (past && still0) return;
  still0 = past;
  const u = clamp(y / U, 0, S.length - 0.0001),
    i = Math.floor(u),
    f = u - i,
    s = S[i];
  if (i !== act) {
    act = i;
    down = null;
    tip.style.opacity = 0;
    $('ca').style.opacity = $('cb').style.opacity = 0;
  }
  // k: 0 while the object is under the floor, 1 once it stands
  const up0 = i ? clamp(f / 0.24) : 1,
    dn = i < S.length - 1 ? clamp((1 - f) / 0.24) : 1,
    k = (s.k = 1 - (1 - Math.min(up0, dn)) ** 2.4),
    still = calm.matches ? 0 : 1;
  s.p = (f - 0.5) * 2;
  s.mx = damp(s.mx, s.tx, 4, dt);
  s.my = damp(s.my, s.ty, 4, dt);
  const o = f < 0.5 ? S[i - 1] : S[i + 1];
  mix.copy(s.col);
  if (o) mix.lerp(o.col, (1 - k) * 0.5);
  s.fl.material.color.copy(mix);
  s.sc.background.copy(mix);
  s.g.position.y = still ? -(1 - k) * 8.5 : 0;
  s.g.visible = k > 0.002;
  s.g.rotation.y = s.az + s.turn + (s.p * 0.22 + (f < 0.5 ? -1 : 1) * (1 - k) * 1.5 + s.mx * 0.1) * still;
  s.tt.material.opacity = clamp(k * 1.6 - 0.6);
  s.tick(dt);
  const a = view.w / view.h,
    tall = a < 0.95 || view.h < 520 || view.w <= 820,
    c = s.c;
  cp.copy(BET.cam)
    .lerp(s.home, k)
    .applyAxisAngle(Y, -s.mx * 0.05 * still);
  cp.y -= s.my * 0.5 * still;
  ca.copy(BET.at).lerp(s.at, k);
  c.position.copy(cp);
  c.lookAt(ca);
  const fv = lerp(BET.fov, s.fov, k);
  // on phones, fit the object into the free space between the menu and the text
  const T0 = 58,
    free = tall ? Math.max(170, view.h - T0 - (s.ph || view.h * 0.35)) : view.h,
    mid = tall ? T0 + free / 2 : view.h / 2;
  const wide =
    (2 *
      Math.atan(
        Math.tan((fv * Math.PI) / 360) *
          Math.max(1, (tall ? 1.06 : 1.5) / a, tall ? (view.h / free) * 0.93 : 0),
      ) *
      180) /
    Math.PI;
  c.fov = wide;
  c.aspect = a;
  c.setViewOffset(view.w, view.h, 0, tall ? view.h / 2 - mid : view.h * 0.035, view.w, view.h);
  // fit the floor title to the screen
  const fw = ca.clone().sub(cp).normalize(),
    dp = s.tt.position.clone().sub(s.home).dot(s.at.clone().sub(s.home).normalize()),
    vw = 2 * dp * Math.tan(((tall ? wide : Math.max(wide, 1)) * Math.PI) / 360) * a;
  const z = Math.min((vw * s.tw) / s.A, s.th);
  s.tt.scale.set(z, z * (s.id === 'shelf' ? 1.75 : 1.5), 1);
  S.forEach((q, n) => {
    const v = n === i ? clamp(k * 2.2 - 1.2) : 0;
    if (q.v !== v) {
      q.v = v;
      q.el.style.opacity = v;
      q.el.style.transform = `translateY(${(1 - v) * 22 * still}px)`;
      q.el.inert = v < 0.5;
      q.el.style.visibility = v ? 'visible' : 'hidden';
    }
  });
  list.forEach((e, n) => e.toggleAttribute('data-on', n === i));
  pin.style.setProperty('--t', s.el.dataset.t);
  R.setViewport(0, 0, view.w, view.h);
  R.render(s.sc, c);
};
size();
new ResizeObserver(size).observe(pin);
const po = new ResizeObserver((L) =>
  L.forEach((e) => {
    const q = S.find((q) => q.el === e.target);
    if (q) q.ph = e.target.offsetHeight;
  }),
);
S.forEach((q) => {
  q.ph = q.el.offsetHeight;
  po.observe(q.el);
});
document.fonts.ready.then(() => {
  S[0].start();
  pin.classList.add('ready');
  requestAnimationFrame(frame);
});
if (import.meta.env.MODE !== 'production') Object.assign(window, { __S: S, __E: E }); // for tests
