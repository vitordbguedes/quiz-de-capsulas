import { encode } from "uqr";
import { capsules } from "../engine/catalog.ts";
import { recommend, type Session, type Survey } from "../engine/engine.ts";
import { positions } from "../map/layout.ts";
import { drawRelief, toScreen } from "../map/relief.ts";
import { heightAt, terrain } from "../map/terrain.ts";
import { type Copy, descriptionOf, formatPercent, nameOf, optionText } from "./copy.ts";
import { drawMarkers, drawSheetWords, readPalette } from "./map/drawing.ts";

/** A6 em 300 dpi: cabe numa impressora de balcão e numa tela de celular. */
const WIDTH = 1240;
const HEIGHT = 1748;
const EDGE = 84;
const FAMILY = "'Bitter Variable', Georgia, serif";

interface Contents {
  readonly copy: Copy;
  readonly survey: Survey;
  readonly session: Session;
  readonly link: string;
}

/** Desenha a carta de sabor: o mapa, a indicação, as três provas e o código que traz a pessoa de volta. */
export function drawCard(canvas: HTMLCanvasElement, { copy, survey, session, link }: Contents): void {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Este navegador não desenha em canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const colors = readPalette(document.documentElement);
  const { best, chance, trio } = recommend(survey);
  const soft = "rgb(29 18 12 / 0.72)";

  const write = (text: string, x: number, y: number, size: number, weight = 400, color = colors.ink) => {
    context.font = `${weight} ${size}px ${FAMILY}`;
    context.fillStyle = color;
    context.fillText(text, x, y);
    return context.measureText(text).width;
  };
  const rule = (y: number, thickness = 2) => {
    context.fillStyle = colors.ink;
    context.fillRect(EDGE, y, WIDTH - 2 * EDGE, thickness);
  };

  /** O número liga o ponto do mapa à linha da lista. */
  const badge = (x: number, y: number, number: number) => {
    context.beginPath();
    context.arc(x, y, 19, 0, 2 * Math.PI);
    context.fillStyle = colors.ripe;
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = colors.ink;
    context.stroke();
    context.textAlign = "center";
    write(`${number}`, x, y + 9, 25, 700);
    context.textAlign = "left";
  };

  context.fillStyle = colors.paper;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.textBaseline = "alphabetic";

  write(copy.card.title, EDGE, 118, 34, 600, soft);
  const name = nameOf(copy, capsules[best]);
  const size = Math.min(104, (104 * (WIDTH - 2 * EDGE - 40)) / measure(context, name, 104));
  const nameWidth = measure(context, name, size);
  context.fillStyle = colors.ripe;
  context.fillRect(EDGE - 18, 150, nameWidth + 36, 128);
  write(name, EDGE, 150 + 64 + size * 0.34, size, 700);
  write(descriptionOf(copy, capsules[best]), EDGE, 340, 36);
  const lead = write(formatPercent(copy, chance), EDGE, 420, 60, 700);
  write(copy.result.chance, EDGE + lead + 20, 418, 36, 400, soft);

  const area = { left: EDGE - 40, top: 392, width: WIDTH - 2 * EDGE + 80, height: 660 };
  context.save();
  context.translate(area.left, area.top);
  const ground = terrain(survey.current.belief);
  const projection = drawRelief(context, ground, { tilt: 1, width: area.width, height: area.height }, colors, (sheet) =>
    drawSheetWords(context, sheet, colors, copy.map),
  );
  const points = positions.map((point) => toScreen(point, heightAt(ground, point), projection));
  drawMarkers(context, {
    points,
    allowed: survey.allowed,
    decided: [],
    heights: survey.current.approval,
    colors,
  });
  for (const [index, c] of [...trio.chosen.entries()].reverse()) badge(points[c].x, points[c].y, index + 1);
  context.restore();

  let y = 1074;
  rule(y, 4);
  y += 54;
  write(trio.chosen.length === 3 ? copy.result.trio : copy.result.trioFew, EDGE, y, 38, 700);
  y += 24;
  for (const [index, c] of trio.chosen.entries()) {
    rule(y);
    badge(EDGE + 20, y + 41, index + 1);
    write(nameOf(copy, capsules[c]), EDGE + 58, y + 53, 36, 600);
    let x = EDGE + 560;
    for (const label of [copy.result.liked, copy.result.disliked]) {
      context.strokeStyle = colors.ink;
      context.lineWidth = 3;
      context.strokeRect(x, y + 24, 34, 34);
      x += 50 + write(label, x + 48, y + 52, 30) + 32;
    }
    y += 80;
  }
  rule(y);

  const code = encode(link, { ecc: "L", border: 0 });
  const side = 250;
  const cell = side / code.size;
  const left = WIDTH - EDGE - side;
  const top = HEIGHT - EDGE - side;
  context.fillStyle = colors.ink;
  code.data.forEach((row, rowIndex) => {
    row.forEach((dark, column) => {
      if (dark) context.fillRect(left + column * cell, top + rowIndex * cell, cell + 0.4, cell + 0.4);
    });
  });

  const answers = session.evidence.flatMap((item) =>
    item.kind === "answer" && item.option ? [optionText(copy, item.question, item.option)] : [],
  );
  const column = left - EDGE - 48;
  let line = top + 34;
  line = paragraph(context, copy.card.scan, EDGE, line, column, 34, 600, colors.ink);
  paragraph(context, `${copy.quiz.soFar}: ${answers.join("; ")}`, EDGE, line + 12, column, 27, 400, soft, 3);
}

function measure(context: CanvasRenderingContext2D, text: string, size: number): number {
  context.font = `700 ${size}px ${FAMILY}`;
  return context.measureText(text).width;
}

/** Escreve um parágrafo com quebra de linha e devolve a base da linha seguinte. */
function paragraph(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
  weight: number,
  color: string,
  limit = 4,
): number {
  context.font = `${weight} ${size}px ${FAMILY}`;
  context.fillStyle = color;
  const lines: string[] = [""];
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1];
    const candidate = last ? `${last} ${word}` : word;
    if (context.measureText(candidate).width <= width) lines[lines.length - 1] = candidate;
    else lines.push(word);
  }
  const visible = lines.slice(0, limit);
  if (lines.length > limit) visible[limit - 1] = `${visible[limit - 1]}…`;
  visible.forEach((line, index) => {
    context.fillText(line, x, y + index * size * 1.35);
  });
  return y + visible.length * size * 1.35;
}

export async function downloadCard(contents: Contents): Promise<void> {
  await document.fonts.load(`700 40px ${FAMILY}`);
  const canvas = document.createElement("canvas");
  drawCard(canvas, contents);
  const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!image) throw new Error("A imagem não foi gerada");
  const address = URL.createObjectURL(image);
  const anchor = document.createElement("a");
  anchor.href = address;
  anchor.download = `${contents.copy.card.file}.png`;
  anchor.click();
  URL.revokeObjectURL(address);
}
