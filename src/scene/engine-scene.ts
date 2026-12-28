import {
  BoxGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
} from "three";
import type { Color } from "../map/roast.ts";
import { createLights, createRenderer, frame, groundsTexture, LiveGeometry, toColor } from "./props.ts";

/** Uma bandeja: uma coluna por valor, na ordem da grade. */
export interface Tray {
  readonly across: number;
  /** Altura de cada coluna, de 0 a 1. */
  readonly values: readonly number[];
  readonly colors: readonly Color[];
  /** A coluna de onde sai o fio para a bandeja seguinte. */
  readonly source: number;
}

export interface EngineScene {
  /**
   * Desenha e devolve a altura, em pixels, do canto direito de cada bandeja, onde a legenda encosta.
   * `progress` vai de 0 (as contas da resposta anterior) a 1 (as da atual), bandeja por bandeja.
   */
  draw(from: readonly Tray[], to: readonly Tray[], progress: number, width: number, height: number): readonly number[];
  dispose(): void;
}

const CELL = 6;
/** Distância entre as bandejas. Numa coluna estreita elas se afastam, para as legendas caberem. */
const GAP = { least: 29, most: 42 };
const SLAB = 1.4;
const TALLEST = 12;
const SIDE = 5 * CELL + 5;
const POSE = { turn: (32 * Math.PI) / 180, elevation: (27 * Math.PI) / 180 };

const ease = (share: number) => 1 - (1 - share) ** 3;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * O motor aberto em camadas. Cada bandeja é uma etapa da conta, e a de cima alimenta a de baixo: o
 * plano de leitura desce e as colunas de cada bandeja mudam quando ele passa.
 */
export function createEngineScene(canvas: HTMLCanvasElement, count: number, paper: Color, thread: Color): EngineScene {
  const renderer = createRenderer(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(20, 1, 1, 2000);
  scene.add(...createLights((count - 1) * GAP.most * 0.75));

  const grounds = groundsTexture(11);
  const boards = Array.from({ length: count }, () => {
    const board = new Mesh(
      new BoxGeometry(SIDE, SLAB, SIDE),
      new MeshStandardMaterial({
        color: toColor(paper),
        map: grounds,
        bumpMap: grounds,
        bumpScale: 0.3,
        roughness: 0.92,
      }),
    );
    board.castShadow = true;
    board.receiveShadow = true;
    scene.add(board);
    return board;
  });
  const bars = Array.from({ length: count }, () => {
    const mesh = new InstancedMesh(
      new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      new MeshStandardMaterial({ map: grounds, roughness: 0.75 }),
      25,
    );
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });

  const threads = new LiveGeometry({ position: 3 });
  const lines = new LineSegments(threads.geometry, new LineBasicMaterial({ color: toColor(thread) }));
  lines.frustumCulled = false;
  scene.add(lines);

  const reader = new Mesh(
    new PlaneGeometry(SIDE + 3, SIDE + 3),
    new MeshBasicMaterial({ color: toColor(thread), transparent: true, opacity: 0.16, side: 2, depthWrite: false }),
  );
  reader.rotation.x = -Math.PI / 2;
  scene.add(reader);

  const matrix = new Matrix4();
  const spot = new Vector3();
  const scale = new Vector3();
  const upright = new Quaternion();
  const seat = ({ across, values }: Tray, index: number) => {
    const deep = Math.ceil(values.length / across);
    return {
      x: ((index % across) - (across - 1) / 2) * CELL,
      z: (Math.floor(index / across) - (deep - 1) / 2) * CELL,
    };
  };

  return {
    draw(from, to, progress, width, height) {
      const across = SIDE * (Math.cos(POSE.turn) + Math.sin(POSE.turn));
      const upward = SIDE * (Math.cos(POSE.turn) + Math.sin(POSE.turn)) * Math.sin(POSE.elevation) + TALLEST;
      const room = ((across * height) / width - upward) / Math.cos(POSE.elevation) / (count - 1);
      const gap = Math.min(GAP.most, Math.max(GAP.least, room));
      const total = (count - 1) * gap;
      boards.forEach((board, index) => {
        board.position.y = total - index * gap - SLAB / 2;
      });
      // O plano sai um pouco acima da primeira bandeja e para na última.
      const y = total + TALLEST - clamp(progress) * (total + TALLEST);
      reader.position.y = y;
      reader.visible = progress > 0 && progress < 1;

      const points: number[] = [];
      to.forEach((tray, t) => {
        const floor = total - t * gap;
        const share = ease(clamp((floor + TALLEST - y) / gap));
        const before = from[t] ?? tray;
        tray.values.forEach((value, index) => {
          const { x, z } = seat(tray, index);
          const now = (before.values[index] ?? 0) + (value - (before.values[index] ?? 0)) * share;
          spot.set(x, floor, z);
          scale.set(CELL * 0.74, Math.max(0.25, now * TALLEST), CELL * 0.74);
          bars[t].setMatrixAt(index, matrix.compose(spot, upright, scale));
          bars[t].setColorAt(
            index,
            toColor(share > 0.5 ? tray.colors[index] : (before.colors[index] ?? tray.colors[index])),
          );
        });
        bars[t].count = tray.values.length;
        bars[t].instanceMatrix.needsUpdate = true;
        if (bars[t].instanceColor) bars[t].instanceColor.needsUpdate = true;

        const following = to[t + 1];
        if (following && share === 1) {
          const start = seat(tray, tray.source);
          const end = seat(following, following.source);
          const reach = ease(clamp((floor - y) / (gap - TALLEST)));
          const foot = floor - gap + (following.values[following.source] ?? 0) * TALLEST;
          points.push(start.x, floor - SLAB, start.z);
          points.push(
            start.x + (end.x - start.x) * reach,
            floor - SLAB + (foot - floor + SLAB) * reach,
            start.z + (end.z - start.z) * reach,
          );
        }
      });
      threads.write({ position: points }, points.length / 3);
      lines.visible = points.length > 0;

      renderer.setSize(width, height, false);
      frame(camera, { width: SIDE, depth: SIDE, height: total + TALLEST }, POSE, width / height);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      return boards.map((board) => {
        spot.set(SIDE / 2, board.position.y, -SIDE / 2).project(camera);
        return ((1 - spot.y) / 2) * height;
      });
    },
    dispose() {
      for (const mesh of [...boards, ...bars, lines, reader]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      grounds.dispose();
      renderer.dispose();
    },
  };
}
