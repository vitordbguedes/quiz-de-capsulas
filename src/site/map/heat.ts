import { columns, rows } from "../../map/terrain.ts";

/**
 * O fundo da bancada é o mesmo relevo visto como calor. A escala é a da torra: grão verde, palha,
 * caramelo e, no ponto mais provável, café quase preto. Quanto mais certeza, mais o fundo torra.
 */
const roast: readonly (readonly [height: number, red: number, green: number, blue: number])[] = [
  [0, 18, 20, 15],
  [0.06, 27, 33, 22],
  [0.13, 78, 88, 54],
  [0.19, 158, 142, 84],
  [0.25, 186, 122, 56],
  [0.32, 150, 72, 28],
  [0.45, 82, 34, 14],
  [0.75, 26, 12, 7],
];

const STEP = 3;
const width = Math.floor(columns / STEP);
const height = Math.floor(rows / STEP);

export function drawHeat(canvas: HTMLCanvasElement, ground: Float32Array): void {
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext("2d");
  if (!context) return;
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [red, green, blue] = heatOf(ground[y * STEP * columns + x * STEP]);
      image.data.set([red, green, blue, 255], (y * width + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
}

function heatOf(value: number): readonly [number, number, number] {
  const above = Math.max(
    1,
    roast.findIndex(([level]) => level > value),
  );
  const next = value >= roast[roast.length - 1][0] ? roast.length - 1 : above;
  const [low, r1, g1, b1] = roast[next - 1];
  const [high, r2, g2, b2] = roast[next];
  const share = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return [r1 + (r2 - r1) * share, g1 + (g2 - g1) * share, b1 + (b2 - b1) * share];
}
