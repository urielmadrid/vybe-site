import * as THREE from 'three';

export interface StudioEnvironment {
  texture: THREE.Texture;
  dispose(): void;
}

/**
 * Estúdio de luz gerado em código (sem arquivo HDR) para os reflexos do alumínio e do verniz.
 * Painéis de luz (softboxes) claros dão aquelas faixas brilhantes que correm pela lata, como numa foto de produto.
 * `bounce` é a cor do chão: a lata reflete um pouco dela embaixo (tom quente no Laranja, verde no Verde...).
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer, bounce: string): StudioEnvironment {
  const scene = new THREE.Scene();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const add = (geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, k: number, side: THREE.Side = THREE.DoubleSide): THREE.Mesh => {
    const m = new THREE.MeshBasicMaterial({ side });
    m.color.set(color).multiplyScalar(k); // k > 1 = luz mais forte que o branco (HDR)
    geos.push(geo);
    mats.push(m);
    const mesh = new THREE.Mesh(geo, m);
    scene.add(mesh);
    return mesh;
  };
  const panel = (w: number, h: number, x: number, y: number, z: number, color: THREE.ColorRepresentation, k: number): void => {
    const mesh = add(new THREE.PlaneGeometry(w, h), color, k);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
  };

  add(new THREE.BoxGeometry(40, 40, 40), 0xd9d1c7, 0.5, THREE.BackSide); // paredes do estúdio (neutro, discreto)
  panel(5, 9, -8, 2, 5, 0xfff4e8, 7.5); // luz principal: faixa larga à esquerda
  panel(0.7, 9, 7, 1, 4, 0xffffff, 5.5); // faixa fina à direita (linha brilhante na borda)
  panel(10, 10, 0, 9, 0, 0xffffff, 3.5); // topo
  panel(8, 6, 0, 2, -9, 0xffffff, 3); // contraluz
  panel(8, 2, 0, -1, 9, 0xffffff, 1.3); // preenchimento baixo
  const floor = add(new THREE.PlaneGeometry(40, 40), bounce, 1.1);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.5;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.03);
  pmrem.dispose();

  return {
    texture: target.texture,
    dispose(): void {
      target.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
