import { expect, type Page, test } from "@playwright/test";
import { watch } from "./watch.ts";

const finished = "#milk.half_dessert.none_foam.thin_sugar.touch_size.cup_spice.sometimes_fim";

/** Telas de iPhone e Android, em pé e deitadas, e um tablet nas duas posições. */
const screens = [
  [320, 568],
  [360, 800],
  [393, 852],
  [430, 932],
  [568, 320],
  [667, 375],
  [800, 360],
  [932, 430],
  [820, 1180],
  [1180, 820],
] as const;

/** O que sai da tela para os lados. A barra de trechos corre de lado de propósito. */
const outside = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("body *")]
      .filter((element) => !element.closest(".top-sections, .top-skip, .visually-hidden, .bench-heat, svg"))
      .filter((element) => {
        const { left, right, width } = element.getBoundingClientRect();
        return width > 0 && (left < -1 || right > document.documentElement.clientWidth + 1);
      })
      .map((element) => `${element.tagName}.${element.className}`),
  );

test("cabe em pé e deitado, e girar o aparelho não perde nada", async ({ page }) => {
  test.slow();
  const problems = watch(page);
  await page.goto(`./${finished}`);
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".result h2")).toHaveText("Flat White");
    // A maquete se monta em 2,6 s. Sem placa de vídeo, o motor do Safari leva mais que isso.
    const start = Date.now();
    await expect(page.locator('.bench-map .tag[data-decided="true"]')).toHaveAttribute("data-visible", "true", {
      timeout: 25_000,
    });
    console.log("DIAG", test.info().project.name, width, height, Date.now() - start, await page.evaluate(() => {
      const map = document.querySelector<HTMLElement>(".bench-map .map");
      const tag = map?.querySelector<HTMLElement>('.tag[data-decided="true"]');
      return `${map?.dataset.scene} ${map?.clientWidth}x${map?.clientHeight} ${tag?.style.transform} ${tag?.offsetHeight}`;
    }));
    expect(await outside(page), `${width} x ${height}`).toEqual([]);
    const boxes = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect() ?? new DOMRect();
      const [name, tools, top, map, work] = [".top-name", ".top-tools", ".top", ".bench-map", ".bench-work"].map(box);
      return {
        nameEnds: name.right <= tools.left || name.bottom <= tools.top,
        toolsInside: tools.top >= top.top && tools.bottom <= top.bottom + 1,
        sideBySide: work.right <= map.left + 1,
        mapFits: map.height <= window.innerHeight,
      };
    });
    expect(boxes, `${width} x ${height}`).toEqual({
      nameEnds: true,
      toolsInside: true,
      sideBySide: width > height && width > 560,
      mapFits: true,
    });
  }
  expect(problems).toEqual([]);
});

test("com o dedo: alvos grandes, barra que corre de lado e teste inteiro", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "Só em tela de toque");
  await page.goto("./");
  const coarse = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  for (let i = 0; i < 9 && !(await page.locator(".result h2").isVisible()); i++) {
    await page.locator(".question li button").first().tap();
    await page.waitForTimeout(100);
  }
  await expect(page.locator(".result h2")).toBeVisible();
  await page.locator(".tasting li button").first().tap();
  await expect(page.locator(".tasting li button").first()).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Ficha", exact: true }).tap();
  await expect(page.locator("#ficha h2")).toBeInViewport();
  await page.locator(".own").getByLabel("Espresso", { exact: true }).check();
  if (!coarse) return;

  const small = await page.evaluate(() =>
    [...document.querySelectorAll("button, input, textarea, .top a, .authorship a")]
      .map((element) => element.closest("label") ?? element)
      .filter((element) => !element.matches(".top-skip"))
      .filter((element) => {
        const { width, height } = element.getBoundingClientRect();
        return width > 0 && height < 40;
      })
      .map((element) => `${element.className} ${element.textContent}`),
  );
  expect(small).toEqual([]);
  // Com letra menor que 16 pixels, o Safari amplia a página quando a pessoa toca no campo.
  const fields = page.locator('.own input[type="text"], .own input[type="number"], .own textarea');
  for (const field of await fields.all()) {
    expect(await field.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThan(
      15.9,
    );
  }
});
