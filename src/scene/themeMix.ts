import * as THREE from 'three';
import type { Theme } from '../config';

const A = new THREE.Color();
const B = new THREE.Color();
const mixHex = (a: string, b: string, t: number): string => `#${A.set(a).lerp(B.set(b), t).getHexString()}`;
const mixRgb = (a: string, b: string, t: number): string => {
  const pa = a.split(',').map(Number);
  const pb = b.split(',').map(Number);
  return pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(', ');
};

/** Mistura dois temas (t = 0 → a, t = 1 → b). Usada na troca de sabor durante a rolagem. */
export function mixTheme(a: Theme, b: Theme, t: number): Theme {
  return {
    skyTop: mixHex(a.skyTop, b.skyTop, t),
    skyBottom: mixHex(a.skyBottom, b.skyBottom, t),
    floorFar: mixHex(a.floorFar, b.floorFar, t),
    floorNear: mixHex(a.floorNear, b.floorNear, t),
    ink: mixHex(a.ink, b.ink, t),
    drop: mixHex(a.drop, b.drop, t),
    shadow: mixRgb(a.shadow, b.shadow, t),
  };
}
