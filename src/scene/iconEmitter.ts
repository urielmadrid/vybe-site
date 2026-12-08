import * as THREE from 'three';
import { ParticleSim } from './particles';

/**
 * Chafariz de ícones de fruta (hover na fileira final). Um por sabor, com poucas partículas e sprites reaproveitados.
 * Os ícones sobem em leque, giram, desaceleram e somem.
 */
export class IconEmitter {
  readonly group = new THREE.Group();
  private readonly sim: ParticleSim;
  private readonly sprites: THREE.Sprite[] = [];

  constructor(iconTexture: THREE.Texture, max = 14) {
    this.sim = new ParticleSim(max);
    iconTexture.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < max; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture, transparent: true, depthWrite: false }));
      sprite.visible = false;
      sprite.renderOrder = 6;
      this.sprites.push(sprite);
      this.group.add(sprite);
    }
  }

  /** Solta `n` ícones a partir do ponto (x, y, z). */
  emit(x: number, y: number, z: number, n = 1): void {
    for (let i = 0; i < n; i++) {
      this.sim.spawn({
        x: x + (Math.random() - 0.5) * 0.18,
        y,
        z,
        vx: (Math.random() - 0.5) * 2.6,
        vy: 2.6 + Math.random() * 2.2,
        vz: Math.random() * 0.8,
        life: 1.5 + Math.random() * 0.6,
        size: 0.26 + Math.random() * 0.2,
        spin: (Math.random() - 0.5) * 5,
      });
    }
  }

  update(dt: number): void {
    const s = this.sim;
    s.update(dt, -3.4, 0.5, null);
    for (let i = 0; i < this.sprites.length; i++) {
      const sprite = this.sprites[i];
      if (s.life[i] > 0) {
        const p = s.progress(i);
        const pop = p < 0.12 ? 1 - Math.pow(1 - p / 0.12, 3) : 1;
        const size = s.size[i] * (0.2 + 0.8 * pop);
        sprite.visible = true;
        sprite.position.set(s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]);
        sprite.scale.set(size, size, 1);
        sprite.material.rotation = s.rot[i];
        sprite.material.opacity = p > 0.6 ? Math.max(0, 1 - (p - 0.6) / 0.4) : 1;
      } else if (sprite.visible) {
        sprite.visible = false;
      }
    }
  }

  dispose(): void {
    for (const sp of this.sprites) sp.material.dispose();
  }
}
