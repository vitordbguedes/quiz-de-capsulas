import bank from "../../data/questions.json" with { type: "json" };
import { type Calibration, defaultCalibration } from "./calibration.ts";
import { attributeIndex, attributes, capsules, type Profile } from "./catalog.ts";

export interface Option {
  readonly id: string;
  /** O perfil que a opção descreve. Só entram os atributos de que ela fala. */
  readonly target: Readonly<Record<string, number>>;
}

export interface Question {
  readonly id: string;
  readonly options: readonly Option[];
}

export const questions = bank.questions as readonly Question[];

const positions = new Map(questions.map((question, index) => [question.id, index]));

export function questionIndex(id: string): number {
  const index = positions.get(id);
  if (index === undefined) throw new Error(`Pergunta desconhecida: ${id}`);
  return index;
}

/**
 * Chance de cada opção ser marcada por quem tem o perfil dado.
 *
 * Quanto menor a distância ponderada entre a opção e o perfil, maior a chance. A média pelos
 * pesos impede que uma opção que fala de cinco atributos valha cinco vezes a que fala de um.
 */
export function optionChances(question: Question, profile: Profile, calibration: Calibration): number[] {
  const spread = 2 * calibration.answerNoise ** 2;
  const affinities = question.options.map((option) => {
    let sum = 0;
    let weight = 0;
    for (const [id, target] of Object.entries(option.target)) {
      const d = attributeIndex(id);
      sum += attributes[d].weight * (target - profile[d]) ** 2;
      weight += attributes[d].weight;
    }
    return Math.exp(-sum / weight / spread);
  });
  const total = affinities.reduce((a, b) => a + b, 0);
  const floor = calibration.lapse / question.options.length;
  return affinities.map((affinity) => (1 - calibration.lapse) * (affinity / total) + floor);
}

/** `table[pergunta][opção][cápsula]`: chance de quem prefere a cápsula marcar a opção. */
export type LikelihoodTable = readonly (readonly Float64Array[])[];

export function buildLikelihoods(calibration: Calibration = defaultCalibration): LikelihoodTable {
  return questions.map((question) => {
    const rows = question.options.map(() => new Float64Array(capsules.length));
    capsules.forEach((capsule, c) => {
      optionChances(question, capsule.profile, calibration).forEach((chance, o) => {
        rows[o][c] = chance;
      });
    });
    return rows;
  });
}

export function optionIndex(question: number, option: string): number {
  const index = questions[question].options.findIndex((candidate) => candidate.id === option);
  if (index < 0) throw new Error(`Opção desconhecida em ${questions[question].id}: ${option}`);
  return index;
}
