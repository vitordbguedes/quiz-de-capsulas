import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShadowMaterial,
  ShapeUtils,
  Vector2,
  Vector3,
} from "three";
import { type Point, positions } from "../map/layout.ts";
import { type Color, heightColor, shade } from "../map/roast.ts";
import {
  CONTOUR_INTERVAL,
  columns,
  contourPlates,
  GROUND,
  heightAt,
  levels,
  type Plate,
  rows,
  toCells,
} from "../map/terrain.ts";
import {
  capsuleGeometry,
  createLights,
  createRenderer,
  frame,
  groundsTexture,
  LiveGeometry,
  paint,
  toColor,
} from "./props.ts";

/** Quantas células da folha sobe a altura 1. */
const RISE = 0.44 * columns;
const STEP = CONTOUR_INTERVAL * RISE;
const SLAB = 4;
const TURN = (24 * Math.PI) / 180;
const ELEVATION = (37 * Math.PI) / 180;
const OVERHEAD = Math.PI / 2 - 0.0001;
/** Espaço reservado acima da folha, em altura do relevo. A câmera recua conforme o cume sobe. */
const HEADROOM = { least: 0.3, above: 0.02 };
/** De onde caem as placas e as cápsulas na montagem. */
const DROP = 46;
const CAPSULE = { height: 5.2, width: 4.4 };

export interface ReliefState {
  readonly ground: Float32Array;
  /** 1 é a maquete vista de lado; 0 é a planta, vista de cima. */
  readonly tilt: number;
  /** Quanto a pessoa girou a maquete, em radianos. */
  readonly turn: number;
  /** Montagem: 0 é a folha vazia; 1, tudo no lugar. */
  readonly built: number;
  /** Chegada da cápsula indicada ao cume, de 0 a 1. */
  readonly landed: number;
  readonly allowed: readonly boolean[];
  readonly decided: readonly number[];
  readonly focused: number | null;
}

/** Onde um ponto do relevo aparece na tela. `above` sobe dali, em alturas de cápsula. */
export type Locate = (point: Point, above?: number) => Point;

export interface ReliefScene {
  draw(state: ReliefState, width: number, height: number): Locate;
  dispose(): void;
}

export interface ReliefColors {
  readonly ground: string;
  readonly groundSide: string;
  readonly ripe: string;
}

const easeOut = (share: number) => 1 - (1 - share) ** 3;
const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** Trecho de uma animação que é de um item só, quando os itens entram um depois do outro. */
const turnOf = (progress: number, index: number, count: number, overlap = 0.55) => {
  const length = 1 / (1 + (count - 1) * (1 - overlap));
  return easeOut(clamp((progress - index * length * (1 - overlap)) / length));
};
const lift = (height: number) => Math.max(0, height - GROUND) * RISE;

/**
 * A maquete do relevo: uma placa de café moído por degrau, empilhada sobre a folha, e as 25
 * cápsulas em pé no lugar delas. `print` desenha na folha a malha e o nome dos lados.
 */
export function createReliefScene(
  canvas: HTMLCanvasElement,
  colors: ReliefColors,
  print: (context: CanvasRenderingContext2D, pixelsPerCell: number) => void,
): ReliefScene {
  const renderer = createRenderer(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 1, 2000);
  scene.add(...createLights(columns * 0.78));

  const grounds = groundsTexture();
  const board = new Group();
  scene.add(board);
  board.add(...createSheet(colors, print, grounds));

  const plates = levels.map((level) => new PlateMesh(heightColor(level), level, grounds));
  for (const plate of plates) board.add(plate.group);

  const capsules = new InstancedMesh(
    capsuleGeometry(),
    new MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.08 }),
    positions.length,
  );
  capsules.instanceMatrix.setUsage(DynamicDrawUsage);
  capsules.castShadow = true;
  capsules.receiveShadow = true;
  capsules.frustumCulled = false;
  board.add(capsules);
  const tones = {
    open: toColor([233, 229, 214]),
    out: toColor([96, 92, 76]),
    ripe: toColor(parse(colors.ripe)),
  };

  let drawnGround: Float32Array | null = null;
  let summit = 0;
  const matrix = new Matrix4();
  const spot = new Vector3();
  const scale = new Vector3();
  const upright = new Quaternion();

  return {
    draw(state, width, height) {
      if (state.ground !== drawnGround) {
        contourPlates(state.ground).forEach((level, index) => {
          plates[index].shape(level);
        });
        drawnGround = state.ground;
        summit = state.ground.reduce((highest, height) => Math.max(highest, height), 0);
      }
      const inUse = Math.max(1, plates.filter((plate) => plate.filled).length);
      // As placas ocupam a primeira parte da montagem; as cápsulas chegam no fim.
      const stacking = clamp(state.built / 0.72);
      plates.forEach((plate, index) => {
        plate.arrive(turnOf(stacking, Math.min(index, inUse - 1), inUse), stacking);
      });

      const arriving = clamp((state.built - 0.55) / 0.45);
      positions.forEach((point, c) => {
        const cell = toCells(point);
        const chosen = state.decided.includes(c);
        const share = turnOf(arriving, c, positions.length, 0.85);
        const fall = (1 - share) * DROP + (chosen ? (1 - easeOut(state.landed)) * DROP * 0.7 : 0);
        const size = share === 0 ? 0 : state.allowed[c] ? (chosen ? 1.5 : c === state.focused ? 1.25 : 1) : 0.55;
        spot.set(cell.x - columns / 2, lift(heightAt(state.ground, point)) + fall, cell.y - rows / 2);
        scale.set(CAPSULE.width * size, CAPSULE.height * size, CAPSULE.width * size);
        capsules.setMatrixAt(c, matrix.compose(spot, upright, scale));
        capsules.setColorAt(c, chosen ? tones.ripe : state.allowed[c] ? tones.open : tones.out);
      });
      capsules.instanceMatrix.needsUpdate = true;
      if (capsules.instanceColor) capsules.instanceColor.needsUpdate = true;

      renderer.setSize(width, height, false);
      const elevation = OVERHEAD + (ELEVATION - OVERHEAD) * state.tilt;
      const spin = state.turn * state.tilt;
      const headroom = RISE * Math.max(HEADROOM.least, summit * 0.72 + HEADROOM.above);
      const box = { width: columns * 1.02, depth: rows * 1.02, height: headroom * state.tilt };
      frame(camera, box, { turn: TURN * state.tilt + spin, elevation, spin }, width / height);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);

      return (point, above = 0) => {
        const cell = toCells(point);
        const y = lift(heightAt(state.ground, point)) + above * CAPSULE.height;
        spot.set(cell.x - columns / 2, y, cell.y - rows / 2).project(camera);
        return { x: ((spot.x + 1) / 2) * width, y: ((1 - spot.y) / 2) * height };
      };
    },
    dispose() {
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof LineSegments) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      grounds.dispose();
      renderer.dispose();
    },
  };
}

function parse(hex: string): Color {
  const value = Number.parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

/** A folha de papelão, com o que vai impresso nela, e a sombra que ela faz no chão. */
function createSheet(
  colors: ReliefColors,
  print: (context: CanvasRenderingContext2D, pixelsPerCell: number) => void,
  grounds: ReturnType<typeof groundsTexture>,
): Mesh[] {
  const PIXELS = 12;
  const surface = document.createElement("canvas");
  surface.width = columns * PIXELS;
  surface.height = rows * PIXELS;
  const context = surface.getContext("2d");
  if (context) {
    context.fillStyle = colors.ground;
    context.fillRect(0, 0, surface.width, surface.height);
    print(context, PIXELS);
  }
  const top = new Mesh(
    new PlaneGeometry(columns, rows),
    new MeshStandardMaterial({ map: paint(surface), bumpMap: grounds, bumpScale: 0.25, roughness: 0.95 }),
  );
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;

  const w = columns / 2;
  const d = rows / 2;
  const corners = [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ];
  const vertices = corners.flatMap(([x, z], index) => {
    const [nextX, nextZ] = corners[(index + 1) % 4];
    return [x, 0, z, nextX, 0, nextZ, nextX, -SLAB, nextZ, x, 0, z, nextX, -SLAB, nextZ, x, -SLAB, z];
  });
  const rim = new BufferGeometry();
  rim.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  rim.computeVertexNormals();
  const side = new Mesh(
    rim,
    new MeshStandardMaterial({ color: toColor(parse(colors.groundSide)), roughness: 0.9, side: DoubleSide }),
  );

  const floor = new Mesh(new PlaneGeometry(columns * 2.4, rows * 2.4), new ShadowMaterial({ opacity: 0.32 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -SLAB - 5;
  floor.receiveShadow = true;
  top.castShadow = true;
  return [top, side, floor];
}

/** Um degrau do relevo: tampo, laterais e o fio de luz na borda. */
class PlateMesh {
  readonly group = new Group();
  readonly #solid = new LiveGeometry({ position: 3, normal: 3, uv: 2, color: 3 });
  readonly #edge = new LiveGeometry({ position: 3 });
  readonly #level: number;
  readonly #color: readonly [number, number, number];
  readonly #shadow: readonly [number, number, number];
  filled = false;

  constructor(color: Color, level: number, grounds: ReturnType<typeof groundsTexture>) {
    this.#level = level;
    this.#color = toColor(color).toArray() as [number, number, number];
    this.#shadow = toColor(shade(color, -0.45)).toArray() as [number, number, number];
    const solid = new Mesh(
      this.#solid.geometry,
      new MeshStandardMaterial({ vertexColors: true, map: grounds, bumpMap: grounds, bumpScale: 0.7, roughness: 0.86 }),
    );
    solid.castShadow = true;
    solid.receiveShadow = true;
    solid.frustumCulled = false;
    const index = Math.round(level * 100) % 25 === 0;
    const edge = new LineSegments(
      this.#edge.geometry,
      new LineBasicMaterial({
        color: toColor(shade(color, index ? 0.6 : 0.3)),
        transparent: true,
        opacity: index ? 0.9 : 0.55,
      }),
    );
    edge.frustumCulled = false;
    this.group.add(solid, edge);
  }

  arrive(share: number, progress: number): void {
    this.group.visible = this.filled && (share > 0 || progress === 1);
    this.group.position.y = (1 - share) * DROP;
  }

  shape(level: readonly Plate[]): void {
    const position: number[] = [];
    const normal: number[] = [];
    const uv: number[] = [];
    const color: number[] = [];
    const edge: number[] = [];
    const top = lift(this.#level);
    const base = top - STEP;
    const push = (
      x: number,
      y: number,
      z: number,
      n: readonly [number, number, number],
      u: number,
      v: number,
      dark: boolean,
    ) => {
      position.push(x, y, z);
      normal.push(...n);
      uv.push(u, v);
      color.push(...(dark ? this.#shadow : this.#color));
    };

    for (const plate of level) {
      // O d3 repete o primeiro ponto no fim do anel; o triangulador não quer a repetição.
      const loops = plate.map((ring) => ring.slice(0, -1).map(([x, y]) => new Vector2(x - columns / 2, y - rows / 2)));
      const [outline, ...holes] = loops;
      if (!outline || outline.length < 3) continue;
      const points = loops.flat();
      for (const [a, b, c] of ShapeUtils.triangulateShape(outline, holes)) {
        const corners = [points[a], points[b], points[c]];
        const area = ShapeUtils.area(corners);
        for (const p of area > 0 ? corners.reverse() : corners)
          push(p.x, top, p.y, [0, 1, 0], p.x / 40, p.y / 40, false);
      }
      for (const loop of loops) {
        const outward = outwardNormals(loop, loop === outline);
        let run = 0;
        loop.forEach((from, index) => {
          const next = (index + 1) % loop.length;
          const to = loop[next];
          const length = from.distanceTo(to);
          const [n1, n2] = [outward[index], outward[next]];
          const [u1, u2] = [run / 40, (run + length) / 40];
          run += length;
          const v = STEP / 40;
          push(from.x, top, from.y, n1, u1, v, false);
          push(from.x, base, from.y, n1, u1, 0, true);
          push(to.x, top, to.y, n2, u2, v, false);
          push(to.x, top, to.y, n2, u2, v, false);
          push(from.x, base, from.y, n1, u1, 0, true);
          push(to.x, base, to.y, n2, u2, 0, true);
          edge.push(from.x, top + 0.06, from.y, to.x, top + 0.06, to.y);
        });
      }
    }
    this.filled = position.length > 0;
    this.#solid.write({ position, normal, uv, color }, position.length / 3);
    this.#edge.write({ position: edge }, edge.length / 3);
  }
}

/** Direção de fora em cada ponto do anel, na média dos dois lados, para a parede parecer curva. */
function outwardNormals(loop: readonly Vector2[], outline: boolean): (readonly [number, number, number])[] {
  const sign = Math.sign(ShapeUtils.area(loop as Vector2[])) * (outline ? 1 : -1);
  return loop.map((_, index) => {
    const before = loop[(index + loop.length - 1) % loop.length];
    const after = loop[(index + 1) % loop.length];
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    const length = Math.hypot(dx, dy) || 1;
    return [(sign * dy) / length, 0, (-sign * dx) / length];
  });
}
