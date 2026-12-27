import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { capsules } from "../../src/engine/catalog.ts";
import { questions } from "../../src/engine/questions.ts";
import type { Copy } from "../../src/site/copy.ts";
import { en } from "../../src/site/i18n/en.ts";
import { es } from "../../src/site/i18n/es.ts";
import { fr } from "../../src/site/i18n/fr.ts";
import { it as italian } from "../../src/site/i18n/it.ts";
import { pt } from "../../src/site/i18n/pt.ts";

const copies: readonly Copy[] = [pt, en, es, italian, fr];

/** Todos os textos de um idioma, com o resultado das funções chamadas com valores de exemplo. */
function textsOf(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") return textsOf(value("X", "Y", "Z", "W"));
  if (typeof value === "object" && value !== null) return Object.values(value).flatMap(textsOf);
  return [];
}

describe.each(copies)("o texto em $lang", (copy) => {
  const texts = textsOf(copy);

  it("cobre todas as cápsulas, perguntas e opções", () => {
    for (const { id } of capsules) expect(copy.capsules[id], id).toHaveLength(2);
    for (const { id, options } of questions) {
      expect(copy.questions[id]?.[0], id).toBeTruthy();
      expect(Object.keys(copy.questions[id][1]).sort()).toEqual(options.map((option) => option.id).sort());
    }
  });

  it("não tem frase vazia, travessão nem espaço sobrando", () => {
    expect(texts.length).toBeGreaterThan(200);
    for (const text of texts) {
      expect(text.trim(), text).toBe(text);
      expect(text.length).toBeGreaterThan(0);
      expect(text).not.toMatch(/[—–]| {2}/);
    }
  });

  it("dá nomes diferentes a cápsulas diferentes", () => {
    const names = capsules.map(({ id }) => copy.capsules[id][0]);
    expect(new Set(names).size).toBe(names.length);
  });
});

it("nenhum idioma ficou com o texto em português", () => {
  const portuguese = new Set(textsOf(pt).filter((text) => / .+[.?]$/.test(text)));
  for (const copy of copies.slice(1)) {
    expect(textsOf(copy).filter((text) => portuguese.has(text))).toEqual([]);
  }
});

it("o repositório não guarda chave nem email", () => {
  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter((file) => file && file !== "package-lock.json" && !/\.(png|jpg|webp|woff2)$/.test(file));
  const secret =
    /(sk-[a-z0-9-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AIza[\w-]{30,}|BEGIN [A-Z ]*PRIVATE KEY|[\w.]+@(gmail|hotmail|outlook)\.)/;
  for (const file of files) expect(readFileSync(file, "utf8"), file).not.toMatch(secret);
});
