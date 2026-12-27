/**
 * Motor da versão anterior, com as sete perguntas do modo rápido, mantido só para comparação.
 *
 * Soma pontos por diferença absoluta e aplica bônus presos ao nome da cápsula. O piso de 62% que
 * a tela mostrava não muda a ordem e ficou de fora.
 */
import type { Question } from "../src/engine/questions.ts";

interface CapsuleV1 {
  readonly id: string;
  readonly base: "coffee" | "mix" | "choc";
  readonly strength: number;
  readonly sweetness: number;
  readonly milk: number;
  readonly notes: readonly string[];
  readonly decaf?: boolean;
  readonly noCaffeine?: boolean;
}

/** Os 12 sabores da versão anterior, com o nome que têm no catálogo atual. */
export const capsulesV1: readonly CapsuleV1[] = [
  { id: "espresso", base: "coffee", strength: 9, sweetness: 1, milk: 0, notes: ["roast"] },
  { id: "house", base: "coffee", strength: 6, sweetness: 2, milk: 1, notes: ["roast", "caramel"] },
  { id: "decaf", base: "coffee", strength: 5, sweetness: 2, milk: 1, notes: [], decaf: true },
  { id: "cappuccino", base: "coffee", strength: 5, sweetness: 4, milk: 7, notes: ["foam"] },
  { id: "latte", base: "coffee", strength: 3, sweetness: 4, milk: 9, notes: [] },
  { id: "mocha", base: "mix", strength: 4, sweetness: 7, milk: 6, notes: ["chocolate"] },
  { id: "hot-chocolate", base: "choc", strength: 1, sweetness: 8, milk: 8, notes: ["chocolate"], noCaffeine: true },
  { id: "dulce-de-leche", base: "mix", strength: 3, sweetness: 9, milk: 8, notes: ["caramel"] },
  { id: "caramel", base: "coffee", strength: 4, sweetness: 8, milk: 6, notes: ["caramel"] },
  { id: "hazelnut", base: "coffee", strength: 5, sweetness: 6, milk: 5, notes: ["nutty"] },
  { id: "pistachio", base: "mix", strength: 3, sweetness: 7, milk: 7, notes: ["nutty"] },
  { id: "vanilla", base: "coffee", strength: 4, sweetness: 7, milk: 6, notes: ["vanilla"] },
];

/** As sete perguntas, descritas na escala atual para que as pessoas simuladas possam responder. */
export const questionsV1: readonly Question[] = [
  {
    id: "base",
    options: [
      { id: "black", target: { milk: 0, cocoa: 1 } },
      { id: "milk", target: { milk: 7, cocoa: 1 } },
      { id: "chocolate", target: { milk: 7, cocoa: 9, sweetness: 8 } },
      { id: "all", target: { milk: 5, cocoa: 4, sweetness: 4 } },
    ],
  },
  { id: "strength", options: [2, 5, 7, 9].map((intensity) => ({ id: `${intensity}`, target: { intensity } })) },
  { id: "sweetness", options: [0, 3, 6, 9].map((sweetness) => ({ id: `${sweetness}`, target: { sweetness } })) },
  {
    id: "moment",
    options: [
      { id: "morning", target: { caffeine: 8.5, intensity: 7 } },
      { id: "afternoon", target: { caffeine: 6, sweetness: 4 } },
      { id: "night", target: { caffeine: 1 } },
      { id: "all", target: { caffeine: 7.5, size: 7 } },
    ],
  },
  {
    id: "dessert",
    options: ["cocoa", "caramel", "nut", "vanilla"].map((note) => ({ id: note, target: { [note]: 9 } })),
  },
  { id: "size", options: [1.5, 5, 8].map((size) => ({ id: `${size}`, target: { size } })) },
  {
    id: "caffeine",
    options: [
      { id: "energy", target: { caffeine: 8.5 } },
      { id: "any", target: { caffeine: 5 } },
      { id: "decaf", target: { caffeine: 0 } },
    ],
  },
];

/** Posição, em `capsulesV1`, da cápsula que a versão anterior indicaria. */
export function recommendV1(answers: ArrayLike<number>): number {
  const base = (["coffee", "coffee", "choc", "mix"] as const)[answers[0]];
  const milk = [0, 7, 7, 5][answers[0]];
  const strength = [2, 5, 7, 9][answers[1]];
  const sweetness = [0, 3, 6, 9][answers[2]];
  const moment = ["morning", "afternoon", "night", "all"][answers[3]];
  const note = ["chocolate", "caramel", "nutty", "vanilla"][answers[4]];
  const size = ["short", "medium", "long"][answers[5]];
  const caffeine = ["energy", "any", "decaf"][answers[6]];

  const scores = capsulesV1.map((capsule) => {
    let score =
      100 -
      3.2 * Math.abs(capsule.strength - strength) -
      2.9 * Math.abs(capsule.sweetness - sweetness) -
      2.7 * Math.abs(capsule.milk - milk);
    if (base === "choc") {
      if (capsule.id === "hot-chocolate") score += 24;
      else if (capsule.id === "mocha" || capsule.id === "dulce-de-leche") score += 10;
      else if (capsule.base === "coffee" && capsule.milk <= 2) score -= 24;
    }
    if (base === "coffee" && milk <= 1) {
      if (capsule.id === "hot-chocolate") score -= 24;
      else if (capsule.base !== "coffee") score -= 8;
    }
    if (base === "mix" && capsule.base === "mix") score += 8;
    if (capsule.notes.includes(note)) score += 12;
    if (moment === "night") {
      if (!capsule.decaf && !capsule.noCaffeine && capsule.strength >= 6) score -= 14;
      if (capsule.decaf) score += 10;
      if (capsule.noCaffeine) score += 6;
    }
    if (moment === "morning" && capsule.strength >= 6) score += 4;
    if (caffeine === "decaf") score += capsule.decaf ? 22 : capsule.noCaffeine ? 8 : -8;
    if (caffeine === "energy") {
      if (capsule.decaf) score -= 15;
      if (capsule.noCaffeine) score -= 10;
    }
    if (size === "short") score += capsule.id === "espresso" ? 6 : capsule.milk >= 8 ? -3 : 0;
    if (size === "long" && ["house", "latte", "decaf"].includes(capsule.id)) score += 5;
    return score;
  });
  return scores.indexOf(Math.max(...scores));
}
