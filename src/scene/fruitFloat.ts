import * as THREE from 'three';
import { FLOOR_Y, type FlavorId } from '../config';

/**
 * Frutas boiando na água em volta da lata escolhida: rodelas de laranja, fatias de maçã e framboesas.
 * Cada sabor tem um grupo próprio (desenhado em canvas, sem arquivos de imagem). Elas "pipocam" uma depois da outra
 * quando a lata é escolhida, balançam com as ondas e se movem devagar.
 */

interface Item {
  mesh: THREE.Mesh;
  dx: number; // lugar em volta da lata (unidades de cena; +z = para a câmera)
  dz: number;
  size: number;
  phase: number;
  spin: number;
  tilt: number;
}

/** Posições em volta da lata (a frente da lata, dz > 0, aparece mais; as de trás ficam escondidas por ela). */
const SPOTS: readonly { dx: number; dz: number; size: number }[] = [
  { dx: -1.05, dz: 0.55, size: 0.62 },
  { dx: 1.15, dz: 0.4, size: 0.54 },
  { dx: -0.6, dz: 1.15, size: 0.46 },
  { dx: 0.7, dz: 1.2, size: 0.66 },
  { dx: -1.7, dz: 0.05, size: 0.48 },
  { dx: 1.75, dz: -0.05, size: 0.44 },
  { dx: 0.05, dz: 1.7, size: 0.5 },
];

const easeOutBack = (t: number): number => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/** Desenha a fruta de cima, num quadrado de 256 px com fundo transparente. */
export function drawFruitSlice(id: FlavorId): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  if (!g) throw new Error('Canvas 2D indisponível');
  g.translate(128, 128);
  if (id === 'laranja') {
    g.fillStyle = '#FF8F1F';
    g.beginPath();
    g.arc(0, 0, 118, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#FFE2B0';
    g.beginPath();
    g.arc(0, 0, 104, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#FFB23F';
    g.beginPath();
    g.arc(0, 0, 94, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#FFE9C7';
    g.lineWidth = 6;
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      g.beginPath();
      g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      g.lineTo(Math.cos(a) * 92, Math.sin(a) * 92);
      g.stroke();
    }
    g.fillStyle = '#FFE9C7';
    g.beginPath();
    g.arc(0, 0, 13, 0, Math.PI * 2);
    g.fill();
  } else if (id === 'verde') {
    // fatia de maçã (meia-lua): casca verde, polpa clara, miolo com sementes
    g.fillStyle = '#5FBF35';
    g.beginPath();
    g.arc(0, 18, 116, Math.PI, 0);
    g.closePath();
    g.fill();
    g.fillStyle = '#F4F7C9';
    g.beginPath();
    g.arc(0, 18, 102, Math.PI, 0);
    g.closePath();
    g.fill();
    g.fillStyle = '#E3EBA6';
    g.beginPath();
    g.ellipse(0, 18, 36, 24, 0, Math.PI, 0);
    g.closePath();
    g.fill();
    g.fillStyle = '#6B3F1E';
    for (const x of [-14, 14]) {
      g.beginPath();
      g.ellipse(x, 6, 5, 9, 0, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // framboesa vista de cima: um monte de bolinhas
    g.fillStyle = '#C21E34';
    g.beginPath();
    g.arc(0, 0, 100, 0, Math.PI * 2);
    g.fill();
    const rings = [
      { r: 0, n: 1 },
      { r: 34, n: 6 },
      { r: 66, n: 11 },
      { r: 88, n: 15 },
    ];
    for (const ring of rings) {
      for (let i = 0; i < ring.n; i++) {
        const a = (i / ring.n) * Math.PI * 2 + ring.r * 0.02;
        const x = Math.cos(a) * ring.r;
        const y = Math.sin(a) * ring.r;
        g.fillStyle = '#F2485A';
        g.beginPath();
        g.arc(x, y, 21, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#FF7C89';
        g.beginPath();
        g.arc(x - 6, y - 7, 7, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = '#3AA655';
    g.beginPath();
    g.ellipse(0, 0, 26, 12, 0.6, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

export class FruitFloat {
  readonly group = new THREE.Group();
  private readonly items: Item[] = [];
  private readonly tex: THREE.CanvasTexture;
  private readonly geo = new THREE.PlaneGeometry(1, 1);
  private readonly mats: THREE.MeshBasicMaterial[] = [];

  constructor(id: FlavorId) {
    this.tex = new THREE.CanvasTexture(drawFruitSlice(id));
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    SPOTS.forEach((s, i) => {
      const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.renderOrder = -1;
      mesh.visible = false;
      this.group.add(mesh);
      this.mats.push(mat);
      this.items.push({ mesh, dx: s.dx, dz: s.dz, size: s.size, phase: i * 1.9, spin: (i % 2 ? 1 : -1) * (0.12 + (i % 3) * 0.05), tilt: 0.5 + (i % 3) * 0.12 });
    });
    this.group.visible = false;
  }

  /** `amount` 0..1 (quanto a lata dona está escolhida); (cx, cz) = lugar da lata; `k` = escala da lata. */
  update(time: number, cx: number, cz: number, amount: number, k: number): void {
    const show = amount > 0.003;
    this.group.visible = show;
    if (!show) return;
    this.items.forEach((it, i) => {
      const t = Math.min(1, Math.max(0, amount * 1.6 - i * 0.1)); // uma depois da outra
      const m = it.mesh;
      m.visible = t > 0.001;
      if (!m.visible) return;
      const grow = easeOutBack(t);
      const bob = Math.sin(time * 1.3 + it.phase);
      const drift = Math.sin(time * 0.5 + it.phase * 1.3) * 0.06;
      const size = it.size * k * Math.max(0.0001, grow);
      const tilt = it.tilt + bob * 0.1;
      m.scale.set(size, size, 1);
      m.rotation.set(-Math.PI / 2 + tilt, 0, time * it.spin + it.phase);
      m.position.set(cx + (it.dx + drift) * k, FLOOR_Y + 0.012 + (size / 2) * Math.sin(tilt) + bob * 0.008, cz + it.dz * k);
      this.mats[i].opacity = Math.min(1, t * 1.6);
    });
  }

  dispose(): void {
    this.geo.dispose();
    this.tex.dispose();
    this.mats.forEach((m) => m.dispose());
  }
}