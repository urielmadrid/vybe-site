import * as THREE from 'three';
import { FLOOR_Y, type Theme } from '../config';

export interface Water {
  mesh: THREE.Mesh;
  update(time: number): void;
  /** Dispara uma onda circular no ponto (x, z) do chão. */
  ripple(x: number, z: number, time: number, strength?: number): void;
  clear(): void;
  /** Troca as cores da água (usada na transição entre sabores). */
  setTheme(theme: Theme): void;
  dispose(): void;
}

const MAX_RIPPLES = 4;

const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uNear;
  uniform vec3 uFar;
  uniform vec3 uShade; // tom mais escuro da água (sombras das ondas)
  uniform vec4 uRipples[${MAX_RIPPLES}]; // x, z, instante de início, força
  varying vec3 vWorld;

  void main() {
    float dist = distance(cameraPosition, vWorld);
    float far = smoothstep(3.0, 18.0, dist);
    vec3 col = mix(uNear, uFar, far);

    // ondulação suave: linhas de luz e sombra bem discretas (fundo limpo)
    float w = sin(vWorld.x * 1.6 + uTime * 0.9) * sin(vWorld.z * 1.3 - uTime * 0.7);
    col = mix(col, uShade, max(w, 0.0) * 0.10 * (1.0 - far));

    // brilhos finos na água
    float glint = pow(max(0.0, sin(vWorld.x * 14.0 + uTime * 1.6) * sin(vWorld.z * 17.0 - uTime * 1.3)), 14.0);
    col += vec3(1.0) * glint * 0.30 * (1.0 - far * 0.7);

    // ondas do impacto: sombra logo atrás da crista + brilho na crista
    float hi = 0.0;
    float sh = 0.0;
    for (int i = 0; i < ${MAX_RIPPLES}; i++) {
      vec4 r = uRipples[i];
      float age = uTime - r.z;
      if (age > 0.0 && age < 4.0) {
        float d = distance(vWorld.xz, r.xy);
        float front = age * 2.6;
        float k = r.w * exp(-age * 1.1);
        hi += (exp(-pow((d - front) * 3.2, 2.0)) + 0.6 * exp(-pow((d - front * 0.62) * 4.0, 2.0))) * k;
        sh += (exp(-pow((d - front + 0.22) * 3.2, 2.0)) + 0.6 * exp(-pow((d - front * 0.62 + 0.18) * 4.0, 2.0))) * k;
      }
    }
    col = mix(col, uShade, clamp(sh * 0.45, 0.0, 0.6));
    col += vec3(1.0) * hi * 0.55;

    // um pouco de transparência sob a lata deixa o reflexo dela aparecer
    float mirrorWin = exp(-(vWorld.x * vWorld.x) / 0.22 - pow(vWorld.z - 0.9, 2.0) / 1.7);
    float alpha = (1.0 - 0.32 * mirrorWin) * (1.0 - smoothstep(10.0, 28.0, dist));
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

export function createWater(theme: Theme): Water {
  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -1000, 0));
  const uniforms = {
    uTime: { value: 0 },
    uNear: { value: new THREE.Color(theme.floorNear) },
    uFar: { value: new THREE.Color(theme.floorFar) },
    uShade: { value: new THREE.Color(theme.floorNear).multiplyScalar(0.82) },
    uRipples: { value: ripples },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
  });
  const geometry = new THREE.PlaneGeometry(60, 60);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = FLOOR_Y;
  mesh.renderOrder = -2;

  let next = 0;
  return {
    mesh,
    update(time: number): void {
      uniforms.uTime.value = time;
    },
    ripple(x: number, z: number, time: number, strength = 1): void {
      ripples[next].set(x, z, time, strength);
      next = (next + 1) % MAX_RIPPLES;
    },
    clear(): void {
      for (const r of ripples) r.set(0, 0, -1000, 0);
    },
    setTheme(t: Theme): void {
      uniforms.uNear.value.set(t.floorNear);
      uniforms.uFar.value.set(t.floorFar);
      uniforms.uShade.value.set(t.floorNear).multiplyScalar(0.82);
    },
    dispose(): void {
      geometry.dispose();
      material.dispose();
    },
  };
}
