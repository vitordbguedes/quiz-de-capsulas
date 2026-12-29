/**
 * Tira do site publicado em `npm run preview` a imagem de compartilhamento e as telas do portfólio.
 *
 *   npm run screens                 atualiza public/capa.jpg e a imagem do README
 *   npm run screens -- <pasta>      também grava tela-desktop.webp e tela-celular.webp
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, devices, type Page } from "@playwright/test";
import sharp from "sharp";

const site = `${process.env.SITE ?? "http://127.0.0.1:4173/quiz-de-capsulas/"}?3d`;
const finished = "#milk.none_caffeine.need_size.sips_fruit.wrong_bitter.part";
const folder = process.argv[2];

const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : {}),
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function open(options: Parameters<typeof browser.newPage>[0]): Promise<Page> {
  const page = await browser.newPage(options);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(site + finished, { waitUntil: "networkidle" });
  await page.locator(".result h2").waitFor();
  await page.locator('.bench-map .tag[data-decided="true"][data-visible="true"]').waitFor();
  return page;
}

const cover = await open({ viewport: { width: 1200, height: 630 } });
// Só o relevo: título e descrição já aparecem ao lado da imagem em quem recebe o link.
await cover.addStyleTag({
  content: `
    .top, .bench-intro, .bench-work, .map-status, .switch, .legend { visibility: hidden; }
    .bench-heat > div { position: fixed; inset: 0; height: 630px; min-height: 0; max-height: none; mask-image: none; background: #12140f; }
    .bench-heat canvas { width: 80%; margin-left: 12%; }
    .bench-map { position: static; }
    .bench-map .map { position: fixed; inset: 24px 60px; width: auto; height: 582px; }
  `,
});
await cover.waitForTimeout(1500);
/** O símbolo do autor, no canto da imagem de compartilhamento. */
const mark = (await readFile("public/favicon.svg", "utf8"))
  .replace(/<style>.*?<\/style>/, "")
  .replace("<path", '<path fill="#ece8d8"');
await sharp(await cover.screenshot())
  .composite([
    { input: await sharp(Buffer.from(mark), { density: 200 }).resize(64).png().toBuffer(), left: 1088, top: 48 },
  ])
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
