// Simulação de partículas pura (sem Three.js): usada pelas gotas e pelos ícones de fruta do splash.

export interface SpawnOptions {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number; // segundos
  size: number;
  spin?: number; // rad/s (ícones)
}

export class ParticleSim {
  readonly count: number;
  readonly pos: Float32Array;
  readonly vel: Float32Array;
  readonly life: Float32Array;
  readonly maxLife: Float32Array;
  readonly size: Float32Array;
  readonly rot: Float32Array;
  readonly spin: Float32Array;
  private cursor = 0;

  constructor(count: number) {
    this.count = count;
    this.pos = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    this.maxLife = new Float32Array(count).fill(1);
    this.size = new Float32Array(count);
    this.rot = new Float32Array(count);
    this.spin = new Float32Array(count);
  }

  /** Cria uma partícula no primeiro espaço livre. Devolve o índice, ou -1 se o conjunto estiver cheio. */
  spawn(o: SpawnOptions): number {
    for (let n = 0; n < this.count; n++) {
      const i = (this.cursor + n) % this.count;
      if (this.life[i] <= 0) {
        this.cursor = (i + 1) % this.count;
        this.pos[i * 3] = o.x;
        this.pos[i * 3 + 1] = o.y;
        this.pos[i * 3 + 2] = o.z;
        this.vel[i * 3] = o.vx;
        this.vel[i * 3 + 1] = o.vy;
        this.vel[i * 3 + 2] = o.vz;
        this.life[i] = o.life;
        this.maxLife[i] = o.life;
        this.size[i] = o.size;
        this.rot[i] = 0;
        this.spin[i] = o.spin ?? 0;
        return i;
      }
    }
    return -1;
  }

  /** 0 no nascimento, 1 no fim da vida. */
  progress(i: number): number {
    return 1 - this.life[i] / this.maxLife[i];
  }

  alive(i: number): boolean {
    return this.life[i] > 0;
  }

  /** Quantas partículas estão vivas. */
  aliveCount(): number {
    let n = 0;
    for (let i = 0; i < this.count; i++) if (this.life[i] > 0) n++;
    return n;
  }

  clear(): void {
    this.life.fill(0);
  }

  /**
   * Avança a simulação.
   * @param floorY se informado, partículas que descem abaixo desse nível morrem (a gota "cai na água").
   */
  update(dt: number, gravity: number, drag: number, floorY: number | null = null): void {
    const damp = Math.max(0, 1 - drag * dt);
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.life[i] = 0;
        continue;
      }
      const k = i * 3;
      this.vel[k] *= damp;
      this.vel[k + 1] = this.vel[k + 1] * damp + gravity * dt;
      this.vel[k + 2] *= damp;
      this.pos[k] += this.vel[k] * dt;
      this.pos[k + 1] += this.vel[k + 1] * dt;
      this.pos[k + 2] += this.vel[k + 2] * dt;
      this.rot[i] += this.spin[i] * dt;
      if (floorY !== null && this.pos[k + 1] < floorY && this.vel[k + 1] < 0) {
        this.life[i] = 0;
      }
    }
  }
}
