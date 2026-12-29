import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { watch } from "./watch.ts";

test("quem visita usa as próprias cápsulas, do teste à prateleira", async ({ page }) => {
  const problems = watch(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const own = page.locator(".own");
  const start = page.getByRole("button", { name: "Fazer o teste com elas" });
  await expect(start).toBeDisabled();
  for (const [type, sold] of [
    ["Espresso", "120"],
    ["Lungo", "80"],
    ["Latte", "30"],
    ["Chocolate", "10"],
  ]) {
    await own.getByLabel(type, { exact: true }).check();
    await own.getByLabel(`Vendas no mês: ${type}`, { exact: true }).fill(sold);
  }
  await own.getByLabel("Nome na embalagem: Latte", { exact: true }).fill("Latte_da.Casa");
  const { violations } = await new AxeBuilder({ page }).include(".own").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  // A prateleira sai das vendas digitadas.
  await page.getByRole("button", { name: "Montar a prateleira com estas vendas" }).click();
  await expect(page.getByRole("button", { name: "Suas vendas" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".shelf-lists dd").first()).toContainText("Latte_da.Casa");

  // O teste só indica o que está na lista, com o nome da embalagem.
  await start.click();
  await page.goto(`${page.url()}_milk.mostly_strength.light_sugar.none_fim`);
  await expect(page.locator(".result h2")).toHaveText("Latte_da.Casa");

  // Guardar a resposta junta mais uma e devolve o teste à próxima pessoa.
  await page.getByRole("button", { name: "Guardar a resposta e passar à próxima pessoa" }).click();
  await expect(page.locator(".question h2")).toBeVisible();
  await expect(page.locator(".own-reading")).toContainText("Respostas lidas: 1");
  await page.reload();
  await expect(page.locator(".own-reading")).toContainText("Respostas lidas: 1");
  expect(problems).toEqual([]);
});

test("avisa quando a lista não atende à restrição e volta ao catálogo", async ({ page }) => {
  await page.goto("./#tem.latte_tem.cappuccino_tem.mocha_milk.half_fim_sem-leite");
  await expect(page.locator(".bench-own")).toContainText("Nada na lista atende");
  await page.getByRole("button", { name: "Usar o catálogo inteiro" }).click();
  await expect(page).not.toHaveURL(/tem\./);
});
