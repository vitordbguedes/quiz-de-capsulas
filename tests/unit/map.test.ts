import { describe, expect, it } from "vitest";
import { emptySession, runSurvey } from "../../src/engine/engine.ts";
import { positions, sheet } from "../../src/map/layout.ts";
import { heightColor, labToRgb, milestones, roastColor } from "../../src/map/roast.ts";
import { heightAt, terrain } from "../../src/map/terrain.ts";

const luminance = ([red, green, blue]: readonly number[]) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;

describe("o relevo", () => {
  it("mostra em cada cápsula uma altura próxima da calculada pelo motor", () => {
    const evidence = [
      { kind: "answer", question: "milk", option: "none" },
      { kind: "answer", question: "caffeine", option: "need" },
    ] as const;
    for (const session of [emptySession, { ...emptySession, evidence }]) {
      const { belief, approval } = runSurvey(session).current;
      const heights = terrain(belief);
      const gaps = positions.map((point, c) => Math.abs(heightAt(heights, point) - approval[c]));
      expect(Math.max(...gaps)).toBeLessThan(0.1);
      expect(gaps.reduce((a, b) => a + b, 0) / gaps.length).toBeLessThan(0.03);
    }
  });

  it("deixa todas as cápsulas dentro da folha", () => {
    for (const { x, y } of positions) {
      expect(x).toBeGreaterThan(sheet.left);
      expect(x).toBeLessThan(sheet.right);
      expect(y).toBeGreaterThan(sheet.bottom);
      expect(y).toBeLessThan(sheet.top);
    }
  });
});

describe("as cores", () => {
  it("escurecem a cada degrau, como a torra", () => {
    const steps = Array.from({ length: 19 }, (_, index) => luminance(heightColor(index / 18)));
    steps.slice(1).forEach((value, index) => {
      expect(value).toBeLessThan(steps[index]);
    });
  });

  it("passam perto das medidas publicadas", () => {
    // Médias da Tabela 1 de Anokye-Bempah et al. (2025), em L*, a*, b*.
    const measured = [
      [milestones.colorChange, 9.62, 30.85],
      [milestones.firstCrack, 12.56, 18.92],
      [milestones.secondCrack, 6.41, 6.45],
    ] as const;
    for (const [l, a, b] of measured) {
      const drawn = roastColor(l);
      labToRgb(l, a, b).forEach((channel, index) => {
        expect(Math.abs(channel - drawn[index])).toBeLessThan(16);
      });
    }
  });
});
