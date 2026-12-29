import { expect, test } from "@playwright/test";
import { watch } from "./watch.ts";

const finished = "#milk.half_dessert.none_foam.thin_sugar.touch_size.cup_spice.sometimes";
const executablePath = process.env.CHROMIUM_PATH;
// Sem placa de vídeo, cada maquete pode levar mais que os 5 s padrão para montar.
const assembled = { timeout: 20_000 };

// O computador de teste não tem placa de vídeo: aqui o Chromium desenha o 3D por programa.
test.use({
  launchOptions: {
    ...(executablePath ? { executablePath } : {}),
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});

test("a cena 3D monta as quatro maquetes sem erro e marca a indicação", async ({ page }) => {
  test.slow();
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`./?3d${finished}`);
  await expect(page.locator('.bench-map .map[data-scene="true"]')).toBeVisible(assembled);
  await expect(page.locator('.bench-map .tag[data-decided="true"]')).toHaveAttribute("data-visible", "true");
  for (const [section, model] of [
    ["#motor", '.engine-model[data-scene="scene"]'],
    ["#evidencia", '.crowd[data-scene="true"]'],
    ["#prateleira", '.shelf-map .map[data-scene="true"]'],
  ]) {
    await page.locator(`${section} canvas`).first().scrollIntoViewIfNeeded();
    await expect(page.locator(model)).toBeVisible(assembled);
  }
  expect(problems).toEqual([]);
});
