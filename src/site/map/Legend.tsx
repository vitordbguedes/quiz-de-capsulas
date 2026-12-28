import { css, heightColor } from "../../map/roast.ts";
import { levels } from "../../map/terrain.ts";
import { formatPercent, useCopy } from "../copy.ts";

interface Props {
  /** Altura a apontar na escala. */
  readonly mark: number;
}

/** A escala de torra: a cor de cada degrau do relevo, do grão claro ao fim da torra. */
export function Legend({ mark }: Props) {
  const copy = useCopy();
  return (
    <div className="legend">
      <div className="legend-scale" aria-hidden="true">
        {levels.map((level) => (
          <i key={level} style={{ background: css(heightColor(level)) }} />
        ))}
        <b style={{ left: `${Math.min(1, Math.max(0, (mark - 0.05) / 0.9)) * 100}%` }} />
        <span>{formatPercent(copy, 0.1)}</span>
        <span>{formatPercent(copy, 0.95)}</span>
      </div>
      <p>
        {copy.map.legend} <span className="legend-turn">{copy.map.turn}</span>
      </p>
    </div>
  );
}
