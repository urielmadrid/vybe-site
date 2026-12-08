import * as THREE from 'three';
import { BRAND, CAN, CAN_BOTTOM_Y, CAN_TOP_Y, EFFECTS, FLOOR_Y } from '../config';
import type { CondensationTextures } from './condensation';

export interface CanModel {
  group: THREE.Group;
  /** Brilho da lata (0 a 1): usado no hover da fileira final. Atualiza também o reflexo. */
  setGlow(k: number): void;
  /** Reflexo na água: cópia espelhada (só aparece abaixo da superfície). Quem usa posiciona e espelha a transformação. */
  mirror: THREE.Group;
  /** Limpa a condensação no ponto (u, v) da parede (0 a 1); com (pu, pv) liga o ponto anterior por um traço. */
  paintWipe(u: number, v: number, pu?: number, pv?: number): void;
  /** Quanto do "limpo" vale: 1 = tudo como foi limpo, 0 = a condensação voltou inteira (usado para voltar devagar). */
  setWipeFade(k: number): void;
  /** Apaga todo o limpo (a névoa volta). */
  clearWipe(): void;
  /** Abre a argola da tampa: 0 = fechada, 1 = levantada (estalada). Move também o reflexo. */
  setTab(open: number): void;
  dispose(): void;
}

/**
 * Lata de 473 ml montada com geometria própria:
 *  - parede: cilindro com o rótulo planificado (frente centrada em u = 0,5), verniz brilhante e gotas de condensação
 *  - ombro pintado em creme; borda, tampa (painel rebaixado, rebite, argola) e fundo em alumínio
 * `cond` = texturas das gotas (compartilhadas entre as latas; quem cria é que descarta).
 * A lata é cortada na superfície da água (planos de corte), por isso pode "sair de dentro" dela.
 */
export function createCan(label: THREE.Texture, maxAnisotropy: number, cond: CondensationTextures): CanModel {
  const R = CAN.radius;
  const wallTop = CAN.wallHeight / 2;
  const wallBottom = -wallTop;
  const V = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);

  label.colorSpace = THREE.SRGBColorSpace;
  label.anisotropy = Math.min(8, maxAnisotropy);

  // Tinta metalizada sob verniz: o metal tinge o reflexo com a cor do rótulo (aquele brilho acetinado da foto)
  const paint = { metalness: 0.55, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.1 } as const;
  const labelMat = new THREE.MeshPhysicalMaterial({
    ...paint,
    map: label,
    normalMap: cond.normal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    clearcoatNormalMap: cond.normal, // as gotas aparecem também no verniz, que é onde a luz "escorrega"
    clearcoatNormalScale: new THREE.Vector2(1.1, 1.1),
    emissive: 0xffffff, // brilho próprio do rótulo (hover): usa o próprio desenho como máscara
    emissiveMap: label,
    emissiveIntensity: 0,
  });
  const paintMat = new THREE.MeshPhysicalMaterial({
    ...paint,
    color: BRAND.cream,
    emissive: BRAND.cream,
    emissiveIntensity: 0,
    side: THREE.DoubleSide,
  });
  const aluMat = new THREE.MeshStandardMaterial({
    color: 0xdfe3e8,
    metalness: 1,
    roughness: 0.27,
    side: THREE.DoubleSide,
  });
  // tampa com leve escovado (anisotropia)
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6e9ee,
    metalness: 1,
    roughness: 0.3,
    anisotropy: 0.35,
    side: THREE.DoubleSide,
  });
  const scoreMat = new THREE.MeshStandardMaterial({ color: 0x6f757d, metalness: 1, roughness: 0.5 });
  const dropsMat = new THREE.MeshBasicMaterial({ map: cond.overlay, transparent: true, depthWrite: false });

  // Limpar a condensação (arrastar na lata): duas máscaras pequenas, uma por efeito.
  //  - maskRelief: preto = condensação, branco = limpo; o shader do rótulo achata o relevo das gotas onde está branco
  //  - maskSparkle: branco = brilhinho visível, preto = limpo; vira o alphaMap da camada de brilhinhos
  const MW = 512;
  const MH = Math.round((MW * 1300) / 2070); // mesma proporção do rótulo
  const makeMask = (base: string): { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } => {
    const c = document.createElement('canvas');
    c.width = MW;
    c.height = MH;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, MW, MH);
    return { ctx, tex: new THREE.CanvasTexture(c) };
  };
  const maskRelief = makeMask('#000');
  const maskSparkle = makeMask('#fff');
  dropsMat.alphaMap = maskSparkle.tex;
  const wipeUniforms = { uWipe: { value: maskRelief.tex }, uWipeK: { value: 1 } };
  if (EFFECTS.wipe.enabled) {
    // Troca só duas linhas do shader do verniz: a força do relevo vira "força × (1 − limpo)". Se o three mudar
    // essas linhas, nada é trocado (a lata fica como antes, só sem o efeito de limpar o relevo).
    labelMat.onBeforeCompile = (shader: { uniforms: Record<string, unknown>; fragmentShader: string }): void => {
      const chunks = THREE.ShaderChunk as Record<string, string>;
      const n = chunks.normal_fragment_maps;
      const cc = chunks.clearcoat_normal_fragment_maps;
      const keepN = 'mapN.xy *= normalScale;';
      const keepC = 'clearcoatMapN.xy *= clearcoatNormalScale;';
      if (!n?.includes(keepN) || !cc?.includes(keepC)) return;
      const k = '(1.0 - uWipeK * texture2D( uWipe, vNormalMapUv ).g)';
      shader.uniforms.uWipe = wipeUniforms.uWipe;
      shader.uniforms.uWipeK = wipeUniforms.uWipeK;
      shader.fragmentShader =
        'uniform sampler2D uWipe;\nuniform float uWipeK;\n' +
        shader.fragmentShader
          .replace('#include <normal_fragment_maps>', n.replace(keepN, `mapN.xy *= normalScale * ${k};`))
          .replace('#include <clearcoat_normal_fragment_maps>', cc.replace(keepC, `clearcoatMapN.xy *= clearcoatNormalScale * ${k};`));
    };
  }

  // Parede. thetaStart = PI põe o centro da imagem (u = 0,5) virado para a câmera (+z).
  const wallGeo = new THREE.CylinderGeometry(R, R, CAN.wallHeight, 96, 1, true, Math.PI);
  const wall = new THREE.Mesh(wallGeo, labelMat);
  // brilhinhos das gotas numa casca um pouco maior que a parede
  const dropsGeo = new THREE.CylinderGeometry(R + 0.0012, R + 0.0012, CAN.wallHeight, 96, 1, true, Math.PI);
  const drops = new THREE.Mesh(dropsGeo, dropsMat);
  drops.renderOrder = 1;

  // Ombro (parede -> pescoço)
  const shoulderPts = new THREE.CubicBezierCurve(
    V(R, wallTop),
    V(R, wallTop + 0.09),
    V(CAN.neckRadius + 0.02, CAN_TOP_Y - 0.05),
    V(CAN.neckRadius, CAN_TOP_Y),
  ).getPoints(28);
  const shoulder = new THREE.Mesh(new THREE.LatheGeometry(shoulderPts, 96), paintMat);

  // Borda (costura dupla) + painel da tampa rebaixado
  const nr = CAN.neckRadius;
  const yt = CAN_TOP_Y;
  const panelY = yt - 0.03;
  const rimPts = [
    V(nr, yt),
    V(nr + 0.01, yt + 0.003),
    V(nr + 0.015, yt + 0.014),
    V(nr + 0.008, yt + 0.024),
    V(nr - 0.008, yt + 0.025),
    V(nr - 0.018, yt + 0.016),
    V(nr - 0.024, yt - 0.012),
    V(nr - 0.034, yt - 0.03),
    V(nr - 0.058, yt - 0.034),
    V(nr - 0.082, panelY),
    V(0.12, panelY),
    V(0, panelY),
  ];
  const rim = new THREE.Mesh(new THREE.LatheGeometry(rimPts, 96), lidMat);

  // Linha de vinco da abertura e rebite
  const score = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.0018, 6, 72), scoreMat);
  score.rotation.x = -Math.PI / 2;
  score.position.y = panelY + 0.001;
  const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.014, 20), aluMat);
  rivet.position.y = panelY + 0.007;

  // Argola de abrir (placa com furo, extrudada)
  const tabShape = new THREE.Shape();
  tabShape.moveTo(-0.03, 0.05);
  tabShape.quadraticCurveTo(0, 0.062, 0.03, 0.05);
  tabShape.lineTo(0.04, -0.02);
  tabShape.bezierCurveTo(0.062, -0.03, 0.058, -0.095, 0, -0.1);
  tabShape.bezierCurveTo(-0.058, -0.095, -0.062, -0.03, -0.04, -0.02);
  tabShape.lineTo(-0.03, 0.05);
  const hole = new THREE.Path();
  hole.absellipse(0, -0.062, 0.03, 0.024, 0, Math.PI * 2, false, 0);
  tabShape.holes.push(hole);
  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
    curveSegments: 24,
  });
  const tab = new THREE.Mesh(tabGeo, aluMat);
  tab.rotation.x = -Math.PI / 2; // a argola fica do lado da câmera (+z)
  // a argola gira em volta de um pivô perto do rebite (para "estalar" a lata); fechada = rotação 0
  const tabPivot = new THREE.Group();
  tabPivot.name = 'tabPivot';
  tabPivot.position.set(0, panelY + 0.014, -0.05);
  tab.position.set(0, 0, 0.05);
  tabPivot.add(tab);

  // Fundo
  const yb = CAN_BOTTOM_Y;
  const baseCurve = new THREE.CubicBezierCurve(
    V(0.255, yb + 0.004),
    V(0.3, yb + 0.012),
    V(R, wallBottom - 0.06),
    V(R, wallBottom),
  ).getPoints(20);
  const bottomPts = [V(0, yb + 0.075), V(0.1, yb + 0.068), V(0.17, yb + 0.042), V(0.225, yb), ...baseCurve];
  const bottom = new THREE.Mesh(new THREE.LatheGeometry(bottomPts, 64), aluMat);

  const group = new THREE.Group();
  group.rotation.order = 'YXZ'; // gira no eixo vertical primeiro, depois inclina
  group.add(wall, drops, shoulder, rim, score, rivet, tabPivot, bottom);

  // Corte na superfície da água: a lata real só existe acima dela; o reflexo só abaixo.
  const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR_Y);
  const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), FLOOR_Y);
  const own = new Set<THREE.Material>();
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) own.add(o.material as THREE.Material);
  });
  own.forEach((m) => {
    m.clippingPlanes = [above];
  });

  const mirror = group.clone();
  const mirrorMats: THREE.Material[] = [];
  const glowing: THREE.MeshPhysicalMaterial[] = [labelMat, paintMat];
  mirror.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const orig = o.material as THREE.Material;
      const m = orig.clone(); // texturas continuam compartilhadas
      m.clippingPlanes = [below];
      mirrorMats.push(m);
      o.material = m;
      if (orig === labelMat || orig === paintMat) glowing.push(m as THREE.MeshPhysicalMaterial);
    }
  });

  const tabPivots = [group, mirror].map((g) => g.getObjectByName('tabPivot'));

  return {
    group,
    mirror,
    paintWipe(u: number, v: number, pu?: number, pv?: number): void {
      if (!EFFECTS.wipe.enabled) return;
      const r = EFFECTS.wipe.brush;
      const x = u * MW;
      const y = (1 - v) * MH;
      const stroke = (m: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture }, color: string): void => {
        const g = m.ctx;
        g.fillStyle = color;
        g.strokeStyle = color;
        g.shadowColor = color;
        g.shadowBlur = 8;
        g.lineWidth = r * 2;
        g.lineCap = 'round';
        g.beginPath();
        if (pu !== undefined && pv !== undefined && Math.abs(u - pu) < 0.3) {
          g.moveTo(pu * MW, (1 - pv) * MH);
          g.lineTo(x, y);
          g.stroke();
        } else {
          g.arc(x, y, r, 0, Math.PI * 2);
          g.fill();
        }
        m.tex.needsUpdate = true;
      };
      stroke(maskRelief, '#fff');
      stroke(maskSparkle, '#000');
    },
    setWipeFade(k: number): void {
      wipeUniforms.uWipeK.value = k;
    },
    clearWipe(): void {
      for (const [m, base] of [[maskRelief, '#000'], [maskSparkle, '#fff']] as const) {
        m.ctx.shadowBlur = 0;
        m.ctx.fillStyle = base;
        m.ctx.fillRect(0, 0, MW, MH);
        m.tex.needsUpdate = true;
      }
      wipeUniforms.uWipeK.value = 1;
    },
    setTab(open: number): void {
      for (const p of tabPivots) if (p) p.rotation.x = -open * 1.0;
    },
    setGlow(k: number): void {
      for (const m of glowing) m.emissiveIntensity = k * 0.55;
    },
    dispose(): void {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      labelMat.dispose();
      paintMat.dispose();
      aluMat.dispose();
      lidMat.dispose();
      scoreMat.dispose();
      dropsMat.dispose();
      mirrorMats.forEach((m) => m.dispose());
      maskRelief.tex.dispose();
      maskSparkle.tex.dispose();
    },
  };
}