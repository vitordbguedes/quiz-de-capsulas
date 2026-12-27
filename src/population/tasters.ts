import population from "../../data/population.json" with { type: "json" };
import { attributeIndex, attributes, capsules, type Profile } from "../engine/catalog.ts";
import { type Question, questions } from "../engine/questions.ts";
import { createRandom, type Random } from "./random.ts";

/**
 * Pessoas simuladas.
 *
 * De propósito, elas não seguem a fórmula do motor: comparam cápsulas por diferença absoluta, cada
 * uma com pesos próprios, e têm uma parte do gosto que nenhum atributo explica. Se a simulação usasse
 * a mesma conta do motor, ele acertaria por construção e o teste não diria nada.
 */
export interface Taster {
  readonly segment: string;
  /** O perfil que a pessoa procura. */
  readonly ideal: Profile;
  readonly weights: readonly number[];
  /** Posição de cada cápsula na preferência da pessoa: 0 é a favorita. */
  readonly ranking: Uint8Array;
}

export interface Behaviour {
  /** Desvio na escala de 0 a 10 ao comparar as opções de uma pergunta. */
  readonly answerNoise: number;
  /** Fração de respostas marcadas ao acaso. */
  readonly lapse: number;
  /** Parte do gosto que os atributos não explicam. */
  readonly unexplained: number;
}

export const typicalBehaviour: Behaviour = { answerNoise: 1, lapse: 0.08, unexplained: 1.5 };

/** Uma cápsula agrada quando está entre as cinco preferidas da pessoa. */
export const LIKED = 5;

export const segments = population.segments;
export const mixes = population.mixes;

const PERSONAL_SPREAD = 1.3;
const WEIGHT_SPREAD = 0.35;
const notes = ["cocoa", "caramel", "nut", "vanilla", "spice"].map(attributeIndex);
const cold = attributeIndex("cold");
const clamp = (value: number) => Math.min(10, Math.max(0, value));

export function drawTasters(
  count: number,
  seed: number,
  mix = "market",
  behaviour: Behaviour = typicalBehaviour,
): Taster[] {
  const random = createRandom(seed);
  const shares = mixes.find((candidate) => candidate.id === mix)?.shares;
  if (!shares) throw new Error(`Público desconhecido: ${mix}`);
  return Array.from({ length: count }, () => drawTaster(random, shares, behaviour));
}

function drawTaster(random: Random, shares: readonly number[], behaviour: Behaviour): Taster {
  const segment = segments[pickByShare(random.next(), shares)];
  const ideal = segment.ideal.map((value) => clamp(value + PERSONAL_SPREAD * random.normal()));

  if (segment.id === "sweet") ideal[notes[random.integer(notes.length)]] = 7 + 3 * random.next();
  else if (random.next() < 0.25) ideal[notes[random.integer(notes.length)]] = 4 + 4 * random.next();
  if (random.next() < 0.1) ideal[cold] = 6 + 4 * random.next();

  const weights = attributes.map(({ weight }) => weight * Math.exp(WEIGHT_SPREAD * random.normal()));
  const pleasure = capsules.map((capsule) => {
    let loss = 0;
    for (let d = 0; d < weights.length; d++) loss += weights[d] * Math.abs(ideal[d] - capsule.profile[d]);
    return behaviour.unexplained * random.normal() - loss;
  });

  const ranking = new Uint8Array(capsules.length);
  [...pleasure.keys()]
    .sort((a, b) => pleasure[b] - pleasure[a])
    .forEach((capsule, position) => {
      ranking[capsule] = position;
    });
  return { segment: segment.id, ideal, weights, ranking };
}

function pickByShare(roll: number, shares: readonly number[]): number {
  let rest = roll;
  for (let index = 0; index < shares.length - 1; index++) {
    if (rest < shares[index]) return index;
    rest -= shares[index];
  }
  return shares.length - 1;
}

/** A opção que a pessoa marcaria: a mais próxima do que ela procura, com ruído e distração. */
export function answerQuestion(
  taster: Taster,
  question: Question,
  random: Random,
  behaviour: Behaviour = typicalBehaviour,
): number {
  if (random.next() < behaviour.lapse) return random.integer(question.options.length);
  let choice = 0;
  let smallest = Number.POSITIVE_INFINITY;
  question.options.forEach((option, index) => {
    let gap = 0;
    let weight = 0;
    for (const [id, target] of Object.entries(option.target)) {
      const d = attributeIndex(id);
      gap += taster.weights[d] * Math.abs(target - taster.ideal[d]);
      weight += taster.weights[d];
    }
    const perceived = gap / weight + behaviour.answerNoise * random.normal();
    if (perceived < smallest) {
      smallest = perceived;
      choice = index;
    }
  });
  return choice;
}

/** Respostas da pessoa a todas as perguntas do banco, na ordem do banco. */
export function answerAll(taster: Taster, random: Random, behaviour: Behaviour = typicalBehaviour): Uint8Array {
  return Uint8Array.from(questions, (question) => answerQuestion(taster, question, random, behaviour));
}

export function likes(taster: Taster, capsule: number): boolean {
  return taster.ranking[capsule] < LIKED;
}
