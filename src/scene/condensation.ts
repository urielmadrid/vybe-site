import * as THREE from 'three';

/**
 * Gotas de condensação (lata gelada), geradas em código:
 *  - normal: relevo das gotas, pega a luz do ambiente e do verniz
 *  - overlay: brilhinho nas gotas (ponto de luz + borda escura fina), em camada transparente
 * Os buffers são puros (sem canvas), então dá para testar em Node: ver `buildCondensation`.
 */
export interface CondensationData {
  width: number;
  height: number;
  normal: Uint8Array; // RGBA, linha 0 = parte de baixo (v = 0)
  overlay: Uint8Array; // RGBA
}

interface Drop {
  x: number;
  y: number;
  r: number;
}

/** Gerador pseudoaleatório previsível: as gotas ficam sempre no mesmo lugar. */
function makeRng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function buildCondensation(width: number, seed = 1337): CondensationData {
  const height = Math.round((width * 1300) / 2070); // mesma proporção do rótulo planificado
  const k = width / 2048; // escala das gotas conforme a resolução
  const rnd = makeRng(seed);
  const h = new Float32Array(width * height); // altura do relevo
  const ov = new Uint8Array(width * height * 4);

  const drops: Drop[] = [];
  for (let i = 0; i < 1000; i++) drops.push({ x: rnd() * width, y: rnd() * height, r: (3.2 + rnd() * rnd() * 8) * k });
  for (let i = 0; i < 60; i++) drops.push({ x: rnd() * width, y: rnd() * height, r: (11 + rnd() * 13) * k });
  // gotas que escorreram: rastro fino para baixo (v diminui)
  for (let i = 0; i < 26; i++) {
    const x = rnd() * width;
    const y = rnd() * height;
    const r = (4 + rnd() * 3) * k;
    const len = (50 + rnd() * 110) * k;
    for (let t = 0; t < len; t += 1.5 * k) {
      drops.push({ x: x + Math.sin(t * 0.07) * 0.8 * k, y: y - t, r: Math.max(0.9 * k, r * (1 - (t / len) * 0.8) * 0.45) });
    }
    drops.push({ x, y: y + 2 * k, r: r * 1.15 });
  }

  const put = (px: number, py: number, value: number): void => {
    const x = Math.round(px);
    const y = Math.round(py);
    if (x < 0 || y < 0 || x >= width || y >= height || value <= 0) return;
    const i = (y * width + x) * 4;
    ov[i] = 255;
    ov[i + 1] = 255;
    ov[i + 2] = 255;
    ov[i + 3] = Math.max(ov[i + 3], Math.round(value * 255));
  };

  for (const d of drops) {
    const r = d.r;
    const x0 = Math.max(0, Math.floor(d.x - r - 1));
    const x1 = Math.min(width - 1, Math.ceil(d.x + r + 1));
    const y0 = Math.max(0, Math.floor(d.y - r - 1));
    const y1 = Math.min(height - 1, Math.ceil(d.y + r + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dist = Math.hypot(x - d.x, y - d.y);
        if (dist >= r) continue;
        const q = dist / r;
        const dome = r * 0.6 * Math.sqrt(1 - q * q);
        const idx = y * width + x;
        if (dome > h[idx]) h[idx] = dome;
      }
    }
    // brilho: ponto de luz no alto-esquerda da gota
    if (r >= 2.4 * k) {
      const hx = d.x - r * 0.3;
      const hy = d.y + r * 0.34;
      const hr = Math.max(1, r * 0.3);
      for (let y = Math.floor(hy - hr); y <= Math.ceil(hy + hr); y++) {
        for (let x = Math.floor(hx - hr); x <= Math.ceil(hx + hr); x++) {
          const q = Math.hypot(x - hx, y - hy) / hr;
          if (q < 1) put(x, y, 0.85 * (1 - q * q));
        }
      }
      // borda escura fina embaixo-direita
      const steps = Math.max(10, Math.round(r * 5));
      for (let s = 0; s < steps; s++) {
        const a = -0.2 + (s / steps) * 1.7; // arco no lado inferior direito
        const x = Math.round(d.x + Math.cos(-a) * r * 0.92);
        const y = Math.round(d.y + Math.sin(-a) * r * 0.92);
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const i = (y * width + x) * 4;
        if (ov[i + 3] === 0) {
          ov[i] = 40;
          ov[i + 1] = 20;
          ov[i + 2] = 10;
          ov[i + 3] = 60;
        }
      }
    }
  }

  // mapa de normais por diferenças centrais (convenção OpenGL: v para cima)
  const normal = new Uint8Array(width * height * 4);
  const S = 0.55;
  for (let y = 0; y < height; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x++) {
      const xm = (x - 1 + width) % width; // a lata dá a volta: sem emenda
      const xp = (x + 1) % width;
      const dx = (h[y * width + xp] - h[y * width + xm]) * 0.5;
      const dy = (h[yp * width + x] - h[ym * width + x]) * 0.5;
      let nx = -dx * S;
      let ny = -dy * S;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= inv;
      ny *= inv;
      const nz = inv;
      const i = (y * width + x) * 4;
      normal[i] = Math.round((nx * 0.5 + 0.5) * 255);
      normal[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normal[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normal[i + 3] = 255;
    }
  }
  return { width, height, normal, overlay: ov };
}

export interface CondensationTextures {
  normal: THREE.DataTexture;
  overlay: THREE.DataTexture;
  dispose(): void;
}

export function createCondensationTextures(width: number, anisotropy: number): CondensationTextures {
  const data = buildCondensation(width);
  const make = (buf: Uint8Array, srgb: boolean): THREE.DataTexture => {
    const t = new THREE.DataTexture(buf, data.width, data.height, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = anisotropy;
    t.needsUpdate = true;
    return t;
  };
  const normal = make(data.normal, false);
  const overlay = make(data.overlay, true);
  return {
    normal,
    overlay,
    dispose(): void {
      normal.dispose();
      overlay.dispose();
    },
  };
}
