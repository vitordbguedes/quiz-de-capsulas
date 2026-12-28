import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  HemisphereLight,
  LatheGeometry,
  type Object3D,
  PCFShadowMap,
  type PerspectiveCamera,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Color as Rgb } from "../map/roast.ts";

/** Adereços comuns às cenas: luz, grão de café moído, cápsula e enquadramento. */

export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  return renderer;
}

/** A luz vem do alto e da esquerda, e deixa a frente das peças clara. `reach` é a metade do que ela ilumina. */
export function createLights(reach: number): readonly Object3D[] {
  const sky = new HemisphereLight(0xfff6e4, 0x8a8468, 1.75);
  const sun = new DirectionalLight(0xfff1d8, 2.3);
  sun.position.set(-0.95, 1.2, 0.3).multiplyScalar(reach * 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = reach * 0.004;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: reach * 0.2,
    far: reach * 5,
  });
  return [sky, sun];
}

/** Ruído com semente: a textura é igual em toda visita. */
function noise(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** Café moído visto de perto: base clara com partículas mais escuras e mais claras. */
export function groundsTexture(seed = 7, strength = 1): CanvasTexture {
  const SIZE = 256;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (context) {
    const random = noise(seed);
    context.fillStyle = "rgb(236 236 236)";
    context.fillRect(0, 0, SIZE, SIZE);
    for (let grain = 0; grain < 5200; grain++) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const size = 0.5 + random() ** 3 * 2.6;
      const dark = random() < 0.62;
      context.fillStyle = dark
        ? `rgb(120 120 120 / ${(0.1 + random() * 0.34) * strength})`
        : `rgb(255 255 255 / ${(0.12 + random() * 0.4) * strength})`;
      // Repetido nas bordas para a textura emendar.
      for (const dx of x < 4 ? [0, SIZE] : [0]) {
        for (const dy of y < 4 ? [0, SIZE] : [0]) {
          context.beginPath();
          context.ellipse(x + dx, y + dy, size, size * (0.5 + random() * 0.5), random() * Math.PI, 0, 2 * Math.PI);
          context.fill();
        }
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export function paint(context: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(context);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export const toColor = ([red, green, blue]: Rgb) =>
  new Color().setRGB(red / 255, green / 255, blue / 255, SRGBColorSpace);

/** Uma cápsula genérica apoiada na tampa: aba larga, corpo em cone e fundo rebaixado. Altura 1. */
export function capsuleGeometry(segments = 28): LatheGeometry {
  const profile = [
    [0, 0],
    [0.56, 0],
    [0.58, 0.03],
    [0.58, 0.09],
    [0.55, 0.11],
    [0.47, 0.12],
    [0.45, 0.17],
    [0.35, 0.86],
    [0.32, 0.94],
    [0.26, 0.98],
    [0.24, 0.93],
    [0, 0.91],
  ];
  return new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    segments,
  );
}

export interface Box3d {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
}

export interface Pose {
  /** Giro em torno do eixo vertical, em radianos. */
  readonly turn: number;
  /** Elevação do olhar: 0 no horizonte, π/2 de cima. */
  readonly elevation: number;
  /** Parte do giro que não conta no enquadramento: girar a peça não a faz crescer nem encolher. */
  readonly spin?: number;
}

const UP = new Vector3(0, 1, 0);
const corner = new Vector3();

/** Afasta a câmera até a caixa caber na área, sem sobra. A caixa fica com a base no chão, no centro. */
export function frame(camera: PerspectiveCamera, box: Box3d, pose: Pose, aspect: number): void {
  camera.aspect = aspect;
  const direction = new Vector3(
    Math.sin(pose.turn) * Math.cos(pose.elevation),
    Math.sin(pose.elevation),
    Math.cos(pose.turn) * Math.cos(pose.elevation),
  );
  // Olhando de cima não existe "para cima" vertical: a câmera usa o norte da folha.
  camera.up.set(
    -Math.sin(pose.turn) * Math.sin(pose.elevation),
    Math.cos(pose.elevation),
    -Math.cos(pose.turn) * Math.sin(pose.elevation),
  );
  const target = new Vector3(0, box.height / 2, 0);
  let near = 0;
  let far = Math.max(box.width, box.depth, box.height) * 14;
  const bounds = { left: 0, right: 0, bottom: 0, top: 0 };
  for (let round = 0; round < 22; round++) {
    const distance = (near + far) / 2;
    place(camera, target, direction, distance);
    measure(camera, box, pose.spin ?? 0, bounds);
    const fits = distance > box.height && bounds.right - bounds.left <= 2 && bounds.top - bounds.bottom <= 2;
    if (fits) far = distance;
    else near = distance;
  }
  place(camera, target, direction, far);
  measure(camera, box, pose.spin ?? 0, bounds);
  // A perspectiva deixa a caixa fora do centro: desloca a lente para compensar.
  camera.projectionMatrix.elements[8] += (bounds.left + bounds.right) / 2;
  camera.projectionMatrix.elements[9] += (bounds.bottom + bounds.top) / 2;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function place(camera: PerspectiveCamera, target: Vector3, direction: Vector3, distance: number): void {
  camera.position.copy(target).addScaledVector(direction, distance);
  camera.near = Math.max(1, distance / 20);
  camera.far = distance * 4;
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function measure(
  camera: PerspectiveCamera,
  { width, depth, height }: Box3d,
  spin: number,
  bounds: { left: number; right: number; bottom: number; top: number },
): void {
  Object.assign(bounds, { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity });
  for (const x of [-width / 2, width / 2]) {
    for (const z of [-depth / 2, depth / 2]) {
      for (const y of [0, height]) {
        corner.set(x, y, z).applyAxisAngle(UP, spin).project(camera);
        bounds.left = Math.min(bounds.left, corner.x);
        bounds.right = Math.max(bounds.right, corner.x);
        bounds.bottom = Math.min(bounds.bottom, corner.y);
        bounds.top = Math.max(bounds.top, corner.y);
      }
    }
  }
}

/** Geometria que muda a cada quadro: reaproveita a memória e só cresce quando falta. */
export class LiveGeometry {
  readonly geometry = new BufferGeometry();
  readonly #sizes: Readonly<Record<string, number>>;
  #capacity = 0;

  constructor(sizes: Readonly<Record<string, number>>) {
    this.#sizes = sizes;
  }

  write(values: Readonly<Record<string, readonly number[]>>, count: number): void {
    this.geometry.setDrawRange(0, count);
    if (count === 0) return;
    if (count > this.#capacity) {
      this.#capacity = Math.ceil(count * 1.4);
      this.geometry.dispose();
      for (const [name, size] of Object.entries(this.#sizes)) {
        this.geometry.setAttribute(name, new Float32BufferAttribute(new Float32Array(this.#capacity * size), size));
      }
    }
    for (const [name, list] of Object.entries(values)) {
      const attribute = this.geometry.getAttribute(name);
      (attribute.array as Float32Array).set(list);
      attribute.needsUpdate = true;
    }
  }
}
