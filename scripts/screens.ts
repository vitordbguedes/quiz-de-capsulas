/**
 * Tira do site publicado em `npm run preview` a imagem de compartilhamento e as telas do portfólio.
 *
 *   npm run screens                 atualiza public/capa.jpg e a imagem do README
 *   npm run screens -- <pasta>      também grava tela-desktop.webp e tela-celular.webp
 */
import { join } from "node:path";
import { chromium, devices, type Page } from "@playwright/test";
import sharp from "sharp";

const site = process.env.SITE ?? "http://127.0.0.1:4173/quiz-de-capsulas/";
const finished = "#milk.none_caffeine.need_size.sips_fruit.wrong_bitter.part";
const folder = process.argv[2];

const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : {});

async function open(options: Parameters<typeof browser.newPage>[0]): Promise<Page> {
  const page = await browser.newPage(options);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(site + finished, { waitUntil: "networkidle" });
  await page.locator(".result h2").waitFor();
  return page;
}

const cover = await open({ viewport: { width: 1200, height: 630 } });
// Só o relevo: título e descrição já aparecem ao lado da imagem em quem recebe o link.
await cover.addStyleTag({
  content: `
    body { visibility: hidden; overflow: hidden; }
    .bench-map .map { visibility: visible; position: fixed; inset: 0 70px; width: auto; height: 630px; }
  `,
});
await cover.waitForTimeout(400);
await sharp(await cover.screenshot())
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile("public/capa.jpg");

const desktop = await open({ viewport: { width: 1600, height: 1000 } });
const screen = await desktop.screenshot();
await sharp(screen).webp({ quality: 88 }).toFile("docs/imagens/resultado.webp");

if (folder) {
  await sharp(screen).webp({ quality: 88 }).toFile(join(folder, "tela-desktop.webp"));
  const phone = await open({ ...devices["iPhone 14"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await sharp(await phone.screenshot())
    .webp({ quality: 88 })
    .toFile(join(folder, "tela-celular.webp"));
}

await browser.close();
