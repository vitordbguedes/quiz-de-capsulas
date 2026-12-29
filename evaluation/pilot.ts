/**
 * Lê os links de um piloto e diz se o motor passou na regra de docs/piloto.md.
 *
 * Cada link do site guarda as respostas e as provas de uma pessoa, sem nome nem contato. O roteiro
 * do piloto pede duas provas às cegas: a cápsula indicada e a de comparação, que já vem no link.
 *
 * Uso: npm run pilot -- links.txt
 */
import { readFileSync } from "node:fs";
import { summarize } from "../src/site/pilot.ts";

if (import.meta.main ?? process.argv[1]?.endsWith("pilot.ts")) {
  const file = process.argv[2];
  if (!file) {
    console.error("Uso: npm run pilot -- links.txt");
    process.exit(1);
  }
  const links = readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes("#"));
  const report = summarize(links);
  const percent = (value: number) =>
    value.toLocaleString("pt-BR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const [low, high] = report.interval;
  console.log(`Links lidos: ${report.read}. Descartados: ${report.discarded}. Pessoas na conta: ${report.people}.`);
  console.log(
    `Gostaram da indicada: ${percent(report.recommended)}. O site mostrou, em média, ${percent(report.shown)}.`,
  );
  console.log(`Gostaram da cápsula de comparação: ${percent(report.control)}.`);
  console.log(`Diferença: ${percent(report.difference)}, com intervalo de 95% de ${percent(low)} a ${percent(high)}.`);
  console.log(report.passed ? "Passou na regra: o intervalo fica acima de zero." : "Não passou na regra.");
}
