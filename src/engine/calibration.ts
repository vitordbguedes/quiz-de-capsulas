import calibration from "../../data/calibration.json" with { type: "json" };

/** Os quatro números do motor. evaluation/calibrate.ts mostra como foram escolhidos. */
export interface Calibration {
  /** Desvio típico, na escala de 0 a 10, entre o que a pessoa prefere e o que ela marca. */
  readonly answerNoise: number;
  /** Fração de respostas dadas sem ligação com o gosto: distração, toque errado. */
  readonly lapse: number;
  /** Distância até a favorita em que a chance de agradar cai a 37%. */
  readonly tolerance: number;
  /** Quão brusca é essa queda. Acima de 2, há um platô perto da favorita e depois um degrau. */
  readonly toleranceShape: number;
}

export const defaultCalibration: Calibration = calibration;
