/**
 * Lê os links de um piloto e diz se o motor passou na regra de docs/piloto.md.
 *
 * Cada link do site guarda as respostas e as provas de uma pessoa, sem nome nem contato. O roteiro
 * do piloto pede duas provas às cegas: a cápsula indicada e a mais vendida da loja.
 *
 * Uso: npm run pilot -- links.txt --controle lungo
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { capsuleIndex, capsules } from "../src/engine/catalog.ts";
import { runSurvey } from "../src/engine/engine.ts";
import { decodeAddress } from "../src/site/session-url.ts";

export interface Participant {
  readonly recommended: string;
  /** A chance que o site mostrou para a indicada. */
  readonly shown: number;
  readonly likedRecommended: boolean;
  readonly likedControl: boolean;
}

export interface PilotReport {
  readonly read: number;
  /** Links sem as duas provas, ou em que a indicada é a própria cápsula de controle. */
  readonly discarded: number;
  readonly people: number;
  readonly recommended: number;
  readonly control: number;
  readonly difference: number;
  readonly interval: readonly [low: number, high: number];
  readonly shown: number;
  readonly passed: boolean;
}

const Z = 1.959964;

export function readParticipant(link: string, control: string): Participant | null {
  const { session } = decodeAddress(link.slice(link.indexOf("#")));
  const answers = session.evidence.filter((item) => item.kind === "answer");
  const { current } = runSurvey({ ...session, evidence: answers });
  const recommended = capsules[current.best].id;
  const verdict = (capsule: string) =>
    session.evidence.find((item) => item.kind === "tasting" && item.capsule === capsule);
  const first = verdict(recommended);
  const second = verdict(control);
  if (first?.kind !== "tasting" || second?.kind !== "tasting" || recommended === control) return null;
  return {
    recommended,
    shown: current.approval[current.best],
    likedRecommended: first.liked,
    likedControl: second.liked,
  };
}

export function summarize(links: readonly string[], control: string): PilotReport {
  capsuleIndex(control);
  const participants = links.map((link) => readParticipant(link, control)).filter((item) => item !== null);
  return { read: links.length, discarded: links.length - participants.length, ...compare(participants) };
}

/**
 * Compara as duas taxas nas mesmas pessoas. O intervalo é o de Wald para diferença pareada: só quem
 * gostou de uma e não da outra carrega informação sobre a diferença.
 */
export function compare(participants: readonly Participant[]): Omit<PilotReport, "read" | "discarded"> {
  const people = participants.length;
  const count = (test: (participant: Participant) => boolean) => participants.filter(test).length;
  const onlyRecommended = count((p) => p.likedRecommended && !p.likedControl);
  const onlyControl = count((p) => !p.likedRecommended && p.likedControl);
  const difference = people ? (onlyRecommended - onlyControl) / people : 0;
  const spread = people
    ? Math.sqrt(onlyRecommended + onlyControl - (onlyRecommended - onlyControl) ** 2 / people) / people
    : 0;
  const interval = [difference - Z * spread, difference + Z * spread] as const;
  return {
    people,
    recommended: people ? count((p) => p.likedRecommended) / people : 0,
    control: people ? count((p) => p.likedControl) / people : 0,
    difference,
    interval,
    shown: people ? participants.reduce((sum, p) => sum + p.shown, 0) / people : 0,
    passed: people > 0 && interval[0] > 0,
  };
}

if (import.meta.main ?? process.argv[1]?.endsWith("pilot.ts")) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { controle: { type: "string" } },
  });
  const [file] = positionals;
  if (!file || !values.controle) {
    console.error("Uso: npm run pilot -- links.txt --controle <id da cápsula mais vendida>");
    process.exit(1);
  }
  const links = readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.includes("#"));
  const report = summarize(links, values.controle);
  const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
  console.log(`Links lidos: ${report.read}. Descartados: ${report.discarded}. Pessoas na conta: ${report.people}.`);
  console.log(
    `Gostaram da indicada: ${percent(report.recommended)}. O site mostrou, em média, ${percent(report.shown)}.`,
  );
  console.log(`Gostaram da mais vendida (${values.controle}): ${percent(report.control)}.`);
  console.log(
    `Diferença: ${percent(report.difference)}, intervalo de 95% de ${percent(report.interval[0])} a ${percent(report.interval[1])}.`,
  );
  console.log(report.passed ? "Passou na regra: o intervalo fica acima de zero." : "Não passou na regra.");
}
