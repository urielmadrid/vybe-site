import * as THREE from 'three';
import gsap from 'gsap';
import { FLOOR_Y } from '../config';
import { ParticleSim } from './particles';

export interface SplashOptions {
  droplets: number; // tamanho máximo do conjunto de gotas
  icons: number; // tamanho máximo do conjunto de ícones de fruta
  tint: string; // cor das gotas (tom do sabor), misturada com gotas claras
}

const rand = (a: number, b: number): number => a + Math.random() * (b - a);

/**
 * Splash de água + ícones de fruta soltos no impacto.
 * Gotas: um único InstancedMesh (1 draw call). Ícones: sprites reaproveitados.
 */
export class Splash {
  readonly group = new THREE.Group();
  private readonly drops: ParticleSim;
  private readonly icons: ParticleSim;
  private readonly dropMesh: THREE.InstancedMesh;
  private readonly sprites: THREE.Sprite[] = [];
  private readonly rings: THREE.Mesh[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly zero = new THREE.Matrix4().makeScale(0, 0, 0);
  private dropsDirty = false;
  private readonly isWhite: boolean[] = [];

  constructor(iconTexture: THREE.Texture, opts: SplashOptions) {
    this.drops = new ParticleSim(opts.droplets);
    this.icons = new ParticleSim(opts.icons);
    iconTexture.colorSpace = THREE.SRGBColorSpace;

    // Gotas
    // brilhantes e tingidas: aparecem sobre o fundo claro e pegam os reflexos do estúdio
    const geo = new THREE.SphereGeometry(1, 12, 8);
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.93,
      depthWrite: false,
    });
    this.dropMesh = new THREE.InstancedMesh(geo, mat, opts.droplets);
    this.dropMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dropMesh.frustumCulled = false;
    const white = new THREE.Color(0xffffff);
    const tint = new THREE.Color(opts.tint);
    for (let i = 0; i < opts.droplets; i++) {
      this.isWhite.push(Math.random() < 0.3);
      this.dropMesh.setColorAt(i, this.isWhite[i] ? white : tint);
      this.dropMesh.setMatrixAt(i, this.zero);
    }
    if (this.dropMesh.instanceColor) this.dropMesh.instanceColor.needsUpdate = true;
    this.group.add(this.dropMesh);

    // Ícones de fruta
    for (let i = 0; i < opts.icons; i++) {
      const sm = new THREE.SpriteMaterial({ map: iconTexture, transparent: true, depthWrite: false });
      const sprite = new THREE.Sprite(sm);
      sprite.visible = false;
      this.sprites.push(sprite);
      this.group.add(sprite);
    }

    // Anéis de onda no chão
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1, 72),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xffffff : opts.tint,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = FLOOR_Y + 0.012;
      ring.scale.setScalar(0.01);
      this.rings.push(ring);
      this.group.add(ring);
    }
  }

  /** Troca o ícone de fruta dos próximos splashes. */
  setIcon(tex: THREE.Texture): void {
    tex.colorSpace = THREE.SRGBColorSpace;
    for (const s of this.sprites) {
      s.material.map = tex;
      s.material.needsUpdate = true;
    }
  }

  /** Troca a cor das gotas tingidas (as brancas continuam brancas). */
  setTint(color: string): void {
    const tint = new THREE.Color(color);
    for (let i = 0; i < this.isWhite.length; i++) if (!this.isWhite[i]) this.dropMesh.setColorAt(i, tint);
    if (this.dropMesh.instanceColor) this.dropMesh.instanceColor.needsUpdate = true;
    (this.rings[1].material as THREE.MeshBasicMaterial).color.copy(tint);
  }

  /** Splash completo. `power` 1 = impacto principal; valores menores = quique. `ox` = posição X do impacto. */
  burst(power = 1, ox = 0): void {
    const y0 = FLOOR_Y + 0.03;

    // coroa de gotas (anel que sobe e abre)
    const crown = Math.round(110 * power);
    for (let i = 0; i < crown; i++) {
      const a = Math.random() * Math.PI * 2;
      const r0 = rand(0.28, 0.4);
      const hs = rand(1.8, 4.4) * (0.6 + 0.4 * power);
      this.drops.spawn({
        x: ox + Math.cos(a) * r0, y: y0, z: Math.sin(a) * r0,
        vx: Math.cos(a) * hs, vy: rand(3.2, 7.6) * (0.55 + 0.45 * power), vz: Math.sin(a) * hs,
        life: rand(0.9, 1.5), size: rand(0.018, 0.045),
      });
    }
    // jato central
    const jet = Math.round(40 * power);
    for (let i = 0; i < jet; i++) {
      const a = Math.random() * Math.PI * 2;
      const hs = rand(0, 0.7);
      this.drops.spawn({
        x: ox + Math.cos(a) * 0.1, y: y0, z: Math.sin(a) * 0.1,
        vx: Math.cos(a) * hs, vy: rand(6, 9.5) * (0.55 + 0.45 * power), vz: Math.sin(a) * hs,
        life: rand(1.0, 1.6), size: rand(0.02, 0.05),
      });
    }
    // névoa fina
    const mist = Math.round(60 * power);
    for (let i = 0; i < mist; i++) {
      const a = Math.random() * Math.PI * 2;
      const hs = rand(0.5, 4.8);
      this.drops.spawn({
        x: ox + Math.cos(a) * 0.3, y: y0, z: Math.sin(a) * 0.3,
        vx: Math.cos(a) * hs, vy: rand(1, 3.2), vz: Math.sin(a) * hs,
        life: rand(0.6, 1.1), size: rand(0.01, 0.02),
      });
    }

    // ícones de fruta (só no impacto principal e meio forte)
    const icons = Math.round(11 * power);
    for (let i = 0; i < icons; i++) {
      const fan = rand(-1.15, 1.15); // abre em leque para os lados
      this.icons.spawn({
        x: ox + Math.sin(fan) * 0.25, y: y0 + 0.1, z: rand(-0.15, 0.25),
        vx: Math.sin(fan) * rand(3.2, 6.2), vy: rand(4.4, 7.4) * (0.6 + 0.4 * power), vz: rand(-0.6, 1.4),
        life: rand(1.9, 2.7), size: rand(0.34, 0.62), spin: rand(-3.2, 3.2),
      });
    }

    // anéis de onda
    this.rings.forEach((ring, k) => {
      const mat = ring.material as THREE.MeshBasicMaterial;
      gsap.killTweensOf(ring.scale);
      gsap.killTweensOf(mat);
      ring.position.x = ox;
      const dur = 1.3 + k * 0.35;
      const target = (4.2 + k * 1.8) * (0.55 + 0.45 * power);
      gsap.fromTo(ring.scale, { x: 0.45, y: 0.45, z: 0.45 }, { x: target, y: target, z: target, duration: dur, delay: k * 0.08, ease: 'power2.out' });
      gsap.fromTo(mat, { opacity: 0.85 * power }, { opacity: 0, duration: dur, delay: k * 0.08, ease: 'power1.out' });
    });
  }

  update(dt: number): void {
    // gotas
    this.drops.update(dt, -9.5, 0.55, FLOOR_Y + 0.02);
    const d = this.drops;
    const wasDirty = this.dropsDirty;
    let any = false;
    for (let i = 0; i < d.count; i++) {
      if (d.life[i] > 0) {
        any = true;
        const k = i * 3;
        const px = d.pos[k], py = d.pos[k + 1], pz = d.pos[k + 2];
        const vx = d.vel[k], vy = d.vel[k + 1], vz = d.vel[k + 2];
        const speed = Math.hypot(vx, vy, vz);
        this.dummy.position.set(px, py, pz);
        if (speed > 1e-4) this.dummy.lookAt(px + vx, py + vy, pz + vz);
        const fade = Math.min(1, (d.life[i] / d.maxLife[i]) * 3);
        const s = d.size[i] * fade;
        this.dummy.scale.set(s, s, s * (1 + speed * 0.14)); // estica na direção do movimento
        this.dummy.updateMatrix();
        this.dropMesh.setMatrixAt(i, this.dummy.matrix);
      } else if (wasDirty) {
        this.dropMesh.setMatrixAt(i, this.zero);
      }
    }
    this.dropsDirty = any;
    if (any || wasDirty) this.dropMesh.instanceMatrix.needsUpdate = true;

    // ícones
    this.icons.update(dt, -7, 0.35, null);
    const ic = this.icons;
    for (let i = 0; i < this.sprites.length; i++) {
      const sprite = this.sprites[i];
      if (ic.life[i] > 0) {
        const p = ic.progress(i);
        const pop = p < 0.1 ? 1 - Math.pow(1 - p / 0.1, 3) : 1; // entra com um "pop"
        const s = ic.size[i] * (0.15 + 0.85 * pop);
        const m = sprite.material;
        sprite.visible = true;
        sprite.position.set(ic.pos[i * 3], ic.pos[i * 3 + 1], ic.pos[i * 3 + 2]);
        sprite.scale.set(s, s, 1);
        m.rotation = ic.rot[i];
        m.opacity = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;
      } else if (sprite.visible) {
        sprite.visible = false;
      }
    }
  }

  clear(): void {
    this.drops.clear();
    this.icons.clear();
    this.dropsDirty = true;
    for (const ring of this.rings) {
      gsap.killTweensOf(ring.scale);
      gsap.killTweensOf(ring.material);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0;
    }
    for (const s of this.sprites) s.visible = false;
  }

  dispose(): void {
    this.clear();
    this.dropMesh.geometry.dispose();
    (this.dropMesh.material as THREE.Material).dispose();
    this.dropMesh.dispose();
    for (const s of this.sprites) s.material.dispose();
    for (const r of this.rings) {
      r.geometry.dispose();
      (r.material as THREE.Material).dispose();
    }
  }
}
