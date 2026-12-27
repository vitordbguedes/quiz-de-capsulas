/**
 * Lê os links de um piloto e diz se o motor passou na regra de docs/piloto.md.
 *
 * Cada link do site guarda as respostas e as provas de uma pessoa, sem nome nem contato. O roteiro
 * do piloto pede duas provas às cegas: a cápsula indicada e a de comparação, que já vem no link.
 *
 * Uso: npm run pilot -- links.txt
 */
import { readFileSync } from "node:fs";
import { capsules } from "../src/engine/catalog.ts";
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
  /** Links sem as duas provas, ou em que a indicada é a própria cápsula de comparação. */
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

export function readParticipant(link: string): Participant | null {
  const { session, control } = decodeAddress(link.slice(link.indexOf("#")));
  const answers = session.evidence.filter((item) => item.kind === "answer");
  const { current } = runSurvey({ ...session, evidence: answers });
  const recommended = capsules[current.best].id;
  const verdicts = new Map(
    session.evidence.flatMap((item) => (item.kind === "tasting" ? [[item.capsule, item.liked] as const] : [])),
  );
  const likedRecommended = verdicts.get(recommended);
  const likedControl = control === null ? undefined : verdicts.get(control);
  if (likedRecommended === undefined || likedControl === undefined || recommended === control) return null;
  return { recommended, shown: current.approval[current.best], likedRecommended, likedControl };
}

export function summarize(links: readonly string[]): PilotReport {
  const participants = links.map(readParticipant).filter((item) => item !== null);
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
