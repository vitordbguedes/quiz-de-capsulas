import catalog from "../../data/catalog.json" with { type: "json" };

/** Um valor de 0 a 10 por atributo, na ordem de `attributes`. */
export type Profile = readonly number[];

export interface Attribute {
  readonly id: string;
  /** Quanto o atributo pesa na distância entre dois perfis. */
  readonly weight: number;
}

export type Group = "black" | "milk" | "sweet" | "no-coffee";

export interface Capsule {
  readonly id: string;
  readonly group: Group;
  readonly ml: number;
  readonly profile: Profile;
}

export const attributes: readonly Attribute[] = catalog.attributes;
export const capsules = catalog.capsules as readonly Capsule[];

const attributePositions = new Map(attributes.map((attribute, index) => [attribute.id, index]));
const capsulePositions = new Map(capsules.map((capsule, index) => [capsule.id, index]));

export function attributeIndex(id: string): number {
  const index = attributePositions.get(id);
  if (index === undefined) throw new Error(`Atributo desconhecido: ${id}`);
  return index;
}

export function capsuleIndex(id: string): number {
  const index = capsulePositions.get(id);
  if (index === undefined) throw new Error(`Cápsula desconhecida: ${id}`);
  return index;
}

export function profileValue(capsule: Capsule, attribute: string): number {
  return capsule.profile[attributeIndex(attribute)];
}

/**
 * Distância euclidiana ponderada. É a única noção de parecido do projeto:
 * serve ao motor, ao mapa e à prateleira.
 */
export function distance(a: Profile, b: Profile): number {
  let sum = 0;
  for (let d = 0; d < attributes.length; d++) {
    const gap = a[d] - b[d];
    sum += attributes[d].weight * gap * gap;
  }
  return Math.sqrt(sum);
}
