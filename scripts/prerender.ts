/**
 * Depois do build, grava uma página pronta por idioma: dist/index.html, dist/en/index.html e assim
 * por diante. Roda dentro de npm run build.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
import type { Page } from "../src/site/server.tsx";

const output = new URL("../dist/", import.meta.url);
const template = readFileSync(new URL("index.html", output), "utf8");

const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
try {
  const { renderPages } = (await vite.ssrLoadModule("/src/site/server.tsx")) as { renderPages: () => Page[] };
  for (const { folder, locale, head, body } of renderPages()) {
    const html = template
      .replace('<html lang="pt-BR">', () => `<html lang="${locale}">`)
      .replaceAll('"./', folder ? '"../' : '"./')
      .replace("<!--head-->", () => head)
      .replace("<!--app-->", () => body);
    const target = new URL(folder ? `${folder}/` : "", output);
    mkdirSync(target, { recursive: true });
    writeFileSync(new URL("index.html", target), html);
    console.log(`${folder || "raiz"}: ${(html.length / 1024).toFixed(0)} kB`);
  }
} finally {
  await vite.close();
}
