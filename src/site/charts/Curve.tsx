import { type PointerEvent, useState } from "react";
import { formatPercent, useCopy } from "../copy.ts";
import { useWidth } from "./useWidth.ts";

export interface Series {
  readonly name: string;
  readonly values: readonly number[];
  readonly strong?: boolean;
  /** Onde escrever o nome da série. Dispensável quando a referência já nomeia cada cruzamento. */
  readonly labelAt?: number;
  readonly labelSide?: "above" | "below";
}

interface Props {
  readonly label: string;
  readonly series: readonly Series[];
  /** Valor de x do primeiro ponto. */
  readonly start: number;
  readonly axis: string;
  readonly low: number;
  readonly reference?: { readonly value: number; readonly name: string };
  /** Posição marcada por fora do gráfico, como a de um controle. */
  readonly marked?: number;
  readonly height?: number;
}

const margin = { top: 14, right: 16, bottom: 46, left: 44 };

export function Curve({ label, series, start, axis, low, reference, marked, height = 320 }: Props) {
  const copy = useCopy();
  const [box, width] = useWidth<HTMLDivElement>(640);
  const [hovered, setHovered] = useState<number | null>(null);
  const last = series[0].values.length - 1;
  const x = (index: number) => margin.left + (index / last) * (width - margin.left - margin.right);
  const y = (value: number) => margin.top + ((1 - value) / (1 - low)) * (height - margin.top - margin.bottom);
  const ticks = [low, low + (1 - low) / 2, 1];
  const active = hovered ?? marked ?? null;

  function follow(event: PointerEvent<SVGSVGElement>) {
    const left = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const share = (left - margin.left) / (width - margin.left - margin.right);
    setHovered(Math.min(last, Math.max(0, Math.round(share * last))));
  }

  return (
    <div ref={box} className="curve">
      <svg
        role="img"
        aria-label={label}
        width={width}
        height={height}
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={() => setHovered(null)}
      >
        {ticks.map((tick) => (
          <g key={tick} className="curve-grid">
            <line x1={margin.left} x2={width - margin.right} y1={y(tick)} y2={y(tick)} />
            <text x={margin.left - 8} y={y(tick)} dy="0.35em" textAnchor="end">
              {formatPercent(copy, tick)}
            </text>
          </g>
        ))}
        {series[0].values.map((_, index) => (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: o índice é o próprio valor do eixo
            key={index}
            className="curve-tick"
            x={x(index)}
            y={height - margin.bottom + 20}
            textAnchor="middle"
          >
            {index + start}
          </text>
        ))}
        <text className="curve-axis" x={width - margin.right} y={height - 6} textAnchor="end">
          {axis}
        </text>
        {reference && (
          <g className="curve-reference">
            <line x1={margin.left} x2={width - margin.right} y1={y(reference.value)} y2={y(reference.value)} />
            <text x={margin.left + 4} y={y(reference.value) - 7}>
              {reference.name}
            </text>
          </g>
        )}
        {reference &&
          hovered === null &&
          series.map(({ name, values, strong }, order) => {
            const index = values.findIndex((value) => value >= reference.value);
            if (index < 0) return null;
            const right = index > last / 2;
            const floor = height - margin.bottom;
            const line = floor - 12 - (series.length - 1 - order) * 27;
            return (
              <g key={name} className="curve-crossing" data-strong={strong}>
                <line x1={x(index)} x2={x(index)} y1={y(values[index])} y2={floor} />
                <text x={x(index) + (right ? -9 : 9)} y={line} textAnchor={right ? "end" : "start"}>
                  {name}: <tspan>{index + start}</tspan>
                </text>
              </g>
            );
          })}
        {active !== null && (
          <line className="curve-cursor" x1={x(active)} x2={x(active)} y1={margin.top} y2={height - margin.bottom} />
        )}
        {[...series].reverse().map(({ name, values, strong }) => (
          <g key={name} className="curve-line" data-strong={strong}>
            <path d={values.map((value, index) => `${index === 0 ? "M" : "L"}${x(index)},${y(value)}`).join("")} />
            {active !== null && <circle cx={x(active)} cy={y(values[active])} r="5" />}
            {reference && <Crossing values={values} level={reference.value} x={x} y={y} />}
          </g>
        ))}
        {hovered === null &&
          series.map(
            ({ name, values, strong, labelAt, labelSide }) =>
              labelAt !== undefined && (
                <text
                  key={name}
                  className="curve-name"
                  data-strong={strong}
                  x={x(labelAt)}
                  y={y(values[labelAt]) + (labelSide === "above" ? -14 : 24)}
                  textAnchor={labelSide === "above" ? "end" : "start"}
                >
                  {name}
                </text>
              ),
          )}
      </svg>
      {hovered !== null && (
        <div className="curve-tip" data-flip={x(hovered) > width / 2} style={{ left: x(hovered) }}>
          <b>
            {hovered + start} {axis}
          </b>
          {series.map(({ name, values, strong }) => (
            <span key={name} data-strong={strong}>
              {name} <b>{formatPercent(copy, values[hovered])}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

interface CrossingProps {
  readonly values: readonly number[];
  readonly level: number;
  readonly x: (index: number) => number;
  readonly y: (value: number) => number;
}

/** Marca o primeiro ponto em que a série passa da linha de referência. */
function Crossing({ values, level, x, y }: CrossingProps) {
  const index = values.findIndex((value) => value >= level);
  if (index < 0) return null;
  return <circle cx={x(index)} cy={y(values[index])} r="4.5" />;
}
