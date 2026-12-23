import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { R, mat } from './engine.js';

// The visitor's word. The notepad sets it; the queue, the shelves and the ending pick it up.
export const word = { text: '', chars: [], ver: 0 };
const MAX = 10;

export const setWord = (note) => {
  // first word that has a letter, number or emoji in it, without the punctuation around it
  const clean = (w) => w.replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f&+]/gu, '');
  const w = note.normalize('NFC').split(/\s+/).map(clean).find(Boolean) || '';
  const all = Intl.Segmenter
    ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(w.toUpperCase())].map(
        (g) => g.segment,
      )
    : [...w.toUpperCase()];
  word.chars = all.slice(0, MAX);
  word.text = word.chars.join('');
  word.ver++;
  return word.text;
};

// One letter as a flat decal, centred by eye rather than by its box
const cache = new Map();
const plane = new T.PlaneGeometry(1, 1);
export const letter = (ch, ink) => {
  const key = ch + ink;
  if (!cache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    let z = 236,
      m;
    do {
      z -= 6;
      x.font = `600 ${z}px Host, Arial, sans-serif`;
      m = x.measureText(ch);
    } while (
      z > 60 &&
      (m.actualBoundingBoxLeft + m.actualBoundingBoxRight > 204 ||
        m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > 204)
    );
    x.fillStyle = ink;
    x.fillText(
      ch,
      128 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
      128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    );
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = R.capabilities.getMaxAnisotropy();
    cache.set(
      key,
      new T.MeshStandardMaterial({
        map: t,
        transparent: true,
        roughness: 0.7,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
  }
  const o = new T.Mesh(plane, cache.get(key));
  o.receiveShadow = true;
  return o;
};

// A solid block with the letter on its front
const cube = new RoundedBoxGeometry(1, 1, 1, 5, 0.13);
const paint = new Map();
export const block = (ch, color, ink) => {
  if (!paint.has(color)) paint.set(color, mat(color, 0.42, { clearcoat: 0.3, clearcoatRoughness: 0.4 }));
  const b = new T.Mesh(cube, paint.get(color));
  b.castShadow = b.receiveShadow = true;
  const l = letter(ch, ink);
  l.scale.setScalar(0.86);
  l.position.z = 0.503;
  b.add(l);
  return b;
};
