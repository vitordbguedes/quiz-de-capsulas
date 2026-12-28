import {
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShadowMaterial,
  Vector3,
} from "three";
import type { Color } from "../map/roast.ts";
import { capsuleGeometry, createLights, createRenderer, frame, toColor } from "./props.ts";

export interface CrowdScene {
  /**
   * `progress` de 0 a 1: as cápsulas de quem gostou se levantam, fileira por fileira. `caption` é a
   * faixa, no pé de cada quadro, que fica livre para o texto.
   */
  draw(progress: number, across: number, caption: number, width: number, height: number): void;
  dispose(): void;
}

const SIDE = 10;
const CELL = 4;
const SPAN = SIDE * CELL;
const POSE = { turn: (18 * Math.PI) / 180, elevation: (40 * Math.PI) / 180 };
const ease = (share: number) => 1 - (1 - share) ** 3;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Quantas cápsulas de cada cem estão em pé, e de que cor. */
export interface Hundred {
  readonly liked: number;
  readonly color: Color;
}

/**
 * Uma centena de cápsulas por método, lado a lado: em pé, as de quem gostou da indicação; rente ao
 * chão, só a tampa clara, as de quem não gostou.
 */
export function createCrowdScene(canvas: HTMLCanvasElement, groups: readonly Hundred[], empty: Color): CrowdScene {
  const renderer = createRenderer(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(20, 1, 1, 1000);
  scene.add(...createLights(SPAN * 0.9));

  const floor = new Mesh(new PlaneGeometry(SPAN * 3, SPAN * 3), new ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const capsules = new InstancedMesh(
    capsuleGeometry(20),
    new MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 }),
    SIDE * SIDE,
  );
  capsules.instanceMatrix.setUsage(DynamicDrawUsage);
  capsules.castShadow = true;
  capsules.receiveShadow = true;
  capsules.frustumCulled = false;
  scene.add(capsules);

  const light = toColor(empty);
  const full = groups.map(({ color }) => toColor(color));
  const matrix = new Matrix4();
  const spot = new Vector3();
  const scale = new Vector3();
  const upright = new Quaternion();

  /** Põe em cena a centena de um método. */
  function seat(group: number, progress: number) {
    for (let index = 0; index < SIDE * SIDE; index++) {
      const row = Math.floor(index / SIDE);
      const column = index % SIDE;
      const share = index < groups[group].liked ? ease(clamp(progress * 1.5 - (index / (SIDE * SIDE)) * 0.5)) : 0;
      // A contagem começa na fileira da frente.
      spot.set((column - (SIDE - 1) / 2) * CELL, 0, ((SIDE - 1) / 2 - row) * CELL);
      scale.set(CELL * 0.82, 0.5 + share * 4, CELL * 0.82);
      capsules.setMatrixAt(index, matrix.compose(spot, upright, scale));
      capsules.setColorAt(index, light.clone().lerp(full[group], share));
    }
    capsules.instanceMatrix.needsUpdate = true;
    if (capsules.instanceColor) capsules.instanceColor.needsUpdate = true;
  }

  return {
    draw(progress, across, caption, width, height) {
      const cell = { width: width / across, height: height / Math.ceil(groups.length / across) };
      renderer.setSize(width, height, false);
      renderer.setScissorTest(true);
      const tall = Math.max(1, cell.height - caption);
      frame(camera, { width: SPAN * 1.04, depth: SPAN * 1.04, height: 4 }, POSE, cell.width / tall);
      groups.forEach((_, group) => {
        seat(group, progress);
        const left = (group % across) * cell.width;
        const bottom = height - (Math.floor(group / across) + 1) * cell.height + caption;
        renderer.setViewport(left, bottom, cell.width, tall);
        renderer.setScissor(left, bottom, cell.width, tall);
        renderer.shadowMap.needsUpdate = true;
        renderer.render(scene, camera);
      });
    },
    dispose() {
      for (const mesh of [floor, capsules]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
    },
  };
}
