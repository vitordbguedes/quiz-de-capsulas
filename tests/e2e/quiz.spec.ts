import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { watch } from "./watch.ts";

const finished = "#milk.half_dessert.none_foam.thin_sugar.touch_size.cup_spice.sometimes";
const languages = [
  ["", "pt-BR", "Qual cápsula de café combina com você?"],
  ["en/", "en-US", "Which coffee capsule suits you?"],
  ["es/", "es", "¿Qué cápsula de café va contigo?"],
  ["it/", "it-IT", "Quale capsula di caffè fa per te?"],
  ["fr/", "fr-FR", "Quelle capsule de café vous correspond ?"],
] as const;

async function answerUntilResult(page: Page): Promise<number> {
  const result = page.locator(".result h2");
  for (let count = 0; count < 9; count++) {
    if (await result.isVisible()) return count;
    const heading = page.locator(".question h2");
    const before = await heading.textContent();
    await page.locator(".question ol button").first().click();
    await expect(async () => {
      const done = await result.isVisible();
      expect(done || (await heading.textContent()) !== before).toBe(true);
    }).toPass();
  }
  throw new Error("O teste não terminou");
}

test("responde e chega a uma indicação, sem erro e sem falar com ninguém", async ({ page }) => {
  const problems = watch(page);
  await page.goto("./");
  const count = await answerUntilResult(page);
  expect(count).toBeGreaterThanOrEqual(3);
  expect(count).toBeLessThanOrEqual(8);
  await expect(page.locator(".result-chance b")).toHaveText(/\d+%/);
  await expect(page.locator(".tasting li")).toHaveCount(3);
  await expect(page.locator(".path li")).toHaveCount(count);
  expect(problems).toEqual([]);
});

test("o link reabre o mesmo resultado", async ({ page, context }) => {
  await page.goto("./");
  await answerUntilResult(page);
  const capsule = await page.locator(".result h2").textContent();
  const copy = await context.newPage();
  await copy.goto(page.url());
  await expect(copy.locator(".result h2")).toHaveText(capsule ?? "");
});

test("o botão Voltar do navegador desfaz a última resposta", async ({ page }) => {
  await page.goto("./");
  const heading = page.locator(".question h2");
  const first = await heading.textContent();
  await page.locator(".question ol button").first().click();
  await expect(heading).not.toHaveText(first ?? "");
  await page.goBack();
  await expect(heading).toHaveText(first ?? "");
});

test("dá para responder só com o teclado", async ({ page, isMobile }) => {
  test.skip(isMobile, "Celular não tem teclado físico");
  await page.goto("./");
  await expect(page.locator(".bench-map canvas").last()).toBeVisible();
  for (let i = 0; i < 9 && !(await page.locator(".result h2").isVisible()); i++) {
    await page.keyboard.press("1");
    await page.waitForTimeout(60);
  }
  await expect(page.locator(".result h2")).toBeVisible();
  await expect(page.locator(".result h2")).toBeFocused();
});

test("deixar o leite de fora muda a indicação", async ({ page }) => {
  await page.goto(`./${finished}`);
  await expect(page.locator(".result h2")).toHaveText("Flat White");
  await page.getByLabel("leite", { exact: true }).check();
  await expect(page.locator(".result h2")).not.toHaveText("Flat White");
  expect(page.url()).toContain("sem-leite");
});

test("contar que não gostou leva a outra cápsula e mantém o trio", async ({ page }) => {
  await page.goto(`./${finished}`);
  await expect(page.locator(".tasting li")).toHaveCount(3);
  const trio = await page.locator(".tasting li b").allTextContents();
  await page.getByRole("button", { name: "Flat White: Não gostei" }).click();
  await expect(page.locator(".result h2")).not.toHaveText("Flat White");
  await expect(page.locator(".tasting-note")).toContainText("Agora o ponto mais alto é");
  expect(await page.locator(".tasting li b").allTextContents()).toEqual(trio);
});

test("baixa a carta de sabor em PNG", async ({ page }) => {
  await page.goto(`./${finished}`);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar a carta de sabor" }).click();
  expect((await download).suggestedFilename()).toBe("carta-de-sabor.png");
});

test("a prateleira responde ao público e ao número de lugares", async ({ page }) => {
  await page.goto("./");
  const list = page.locator(".shelf-lists dd").first();
  const before = await list.textContent();
  await page.getByRole("button", { name: "Restaurante" }).click();
  await expect(list).not.toHaveText(before ?? "");
  await page.locator(".slots input").fill("4");
  await expect(page.locator(".slots b")).toHaveText("4");
});

for (const [folder, lang, title] of languages) {
  test(`a página em ${lang} abre completa e sem erro`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(`./${folder}${finished}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("h1")).toHaveText(title);
    await expect(page.locator(".result h2")).toHaveText("Flat White");
    expect(problems).toEqual([]);
  });
}

test("o texto existe sem JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4173/quiz-de-capsulas/en/");
  await expect(page.locator("h1")).toHaveText("Which coffee capsule suits you?");
  await expect(page.locator(".limits h2")).toBeVisible();
  await context.close();
});

test("o portfólio escolhe o idioma por ?lang", async ({ page }) => {
  await page.goto(`./?lang=en${finished}`);
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(page.locator(".result h2")).toHaveText("Flat White");
});

test("trocar de idioma mantém as respostas e vale para a próxima visita", async ({ page }) => {
  await page.goto(`./${finished}`);
  await page.getByRole("navigation", { name: "Idioma" }).getByRole("link", { name: "FR" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr-FR");
  await expect(page.locator(".result h2")).toHaveText("Flat White");
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr-FR");
  await page.goto("./?lang=pt");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
});

test("o link do piloto acrescenta a cápsula de comparação às provas", async ({ page }) => {
  await page.goto(`./${finished.replace("#", "#controle.lungo_")}`);
  await expect(page.locator(".tasting li")).toHaveCount(4);
  await page.getByRole("button", { name: "Flat White: Gostei", exact: true }).click();
  await page.getByRole("button", { name: "Lungo: Não gostei" }).click();
  await expect(page).toHaveURL(/controle\.lungo_.*prova\.flat-white\.sim_prova\.lungo\.nao/);
  await page.getByRole("button", { name: "Refazer", exact: true }).click();
  await expect(page).toHaveURL(/#controle\.lungo$/);
});

for (const [name, hash] of [
  ["no começo", ""],
  ["no resultado", finished],
] as const) {
  test(`passa na verificação de acessibilidade ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`./${hash}`);
    await expect(page.locator(hash ? ".result h2" : ".question h2")).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(", ")}`)).toEqual([]);
  });
}

test("cabe em telas de 320 a 1920 pixels sem rolar para o lado", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`./${finished}`);
    await expect(page.locator(".result h2")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${width} px`).toBeLessThanOrEqual(0);
  }
});

test("a tabela do motor comanda a conta e a barra leva a cada trecho", async ({ page, isMobile }) => {
  await page.goto(`./${finished}`);
  await page.getByRole("button", { name: "Refazer a conta da resposta 4" }).click();
  await expect(page.locator(".log tr[aria-current]")).toContainText("Só um toque");
  await expect(page.locator(".engine-model li").last()).toContainText("Flat White, 69%");
  if (isMobile) return;
  await page.getByRole("button", { name: "Prateleira", exact: true }).click();
  await expect(page.locator(".shelf h2")).toBeInViewport();
  expect(page.url()).toContain(finished);
});
