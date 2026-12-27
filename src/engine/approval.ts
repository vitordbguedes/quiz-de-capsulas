import type { Belief } from "./belief.ts";
import { type Calibration, defaultCalibration } from "./calibration.ts";
import { capsules, distance } from "./catalog.ts";

/** `matrix[c][favorita]`: chance de a cápsula c agradar a quem tem outra como favorita. */
export type AffinityMatrix = readonly Float64Array[];

/** Chance de agradar a uma dada distância da favorita. */
export function tolerance(gap: number, calibration: Calibration = defaultCalibration): number {
  return Math.exp(-((gap / calibration.tolerance) ** calibration.toleranceShape));
}

export function buildAffinity(calibration: Calibration = defaultCalibration): AffinityMatrix {
  return capsules.map((capsule) =>
    Float64Array.from(capsules, (favorite) => tolerance(distance(capsule.profile, favorite.profile), calibration)),
  );
}

/**
 * Chance de cada cápsula agradar, somando todas as favoritas possíveis.
 *
 * Indicar pela chance de agradar, e não pela chance de ser a favorita, protege de um erro comum:
 * apostar numa cápsula isolada quando há três vizinhas quase tão prováveis.
 */
export function approval(belief: Belief, affinity: AffinityMatrix): Float64Array {
  return Float64Array.from(affinity, (row) => {
    let chance = 0;
    for (let f = 0; f < belief.length; f++) chance += belief[f] * row[f];
    return chance;
  });
}
