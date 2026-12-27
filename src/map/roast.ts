/**
 * As cores do relevo são cores de café.
 *
 * Anokye-Bempah e colegas mediram grãos moídos de várias origens e curvas de torra e viram que,
 * no espaço CIELAB, todos passam pela mesma trajetória: conhecida a luminosidade L*, a* e b* vêm
 * de duas parábolas. "A universal color curve for roasted arabica coffee", Scientific Reports,
 * 2025, doi.org/10.1038/s41598-025-06601-w. Os interceptos foram ajustados às médias da Tabela 1.
 */
export type Color = readonly [red: number, green: number, blue: number];

/** Luminosidade medida em cada marco da torra. */
export const milestones = {
  green: 59.33,
  colorChange: 62.38,
  firstCrack: 29.74,
  secondCrack: 19.96,
  end: 17.19,
} as const;

export function roastColor(lightness: number): Color {
  const a = -14.87 + 1.341 * lightness - 0.015 * lightness ** 2;
  const b = -30.4 + 2.244 * lightness - 0.02 * lightness ** 2;
  return labToRgb(lightness, a, b);
}

/** Da mudança de cor (altura 0) ao fim da torra (altura 1). */
export function heightColor(height: number): Color {
  const share = Math.min(1, Math.max(0, height));
  return roastColor(milestones.colorChange + (milestones.end - milestones.colorChange) * share);
}

export function labToRgb(l: number, a: number, b: number): Color {
  const fy = (l + 16) / 116;
  const expand = (t: number) => (t > 6 / 29 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29));
  const x = 0.95047 * expand(fy + a / 500);
  const y = expand(fy);
  const z = 1.08883 * expand(fy - b / 200);
  const encode = (linear: number) => {
    const value = linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055;
    return Math.round(255 * Math.min(1, Math.max(0, value)));
  };
  return [
    encode(3.2404542 * x - 1.5371385 * y - 0.4985314 * z),
    encode(-0.969266 * x + 1.8760108 * y + 0.041556 * z),
    encode(0.0556434 * x - 0.2040259 * y + 1.0572252 * z),
  ];
}

export function css([red, green, blue]: Color, alpha = 1): string {
  return alpha === 1 ? `rgb(${red} ${green} ${blue})` : `rgb(${red} ${green} ${blue} / ${alpha})`;
}

/** Clareia (positivo) ou escurece (negativo) uma cor, para as laterais dos degraus. */
export function shade([red, green, blue]: Color, amount: number): Color {
  const toward = amount > 0 ? 255 : 0;
  const mix = (channel: number) => Math.round(channel + (toward - channel) * Math.abs(amount));
  return [mix(red), mix(green), mix(blue)];
}
