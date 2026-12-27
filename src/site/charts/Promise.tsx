import { formatPercent, useCopy } from "../copy.ts";

interface Band {
  readonly shown: number;
  readonly observed: number;
}

interface Props {
  readonly bands: readonly Band[];
  readonly shownName: string;
  readonly observedName: string;
}

/** Para cada faixa de chance mostrada, o que aconteceu. O traço liga a promessa ao resultado. */
export function PromiseChart({ bands, shownName, observedName }: Props) {
  const copy = useCopy();
  return (
    <table className="promise">
      <thead>
        <tr>
          <th scope="col">{shownName}</th>
          <td aria-hidden="true" />
          <th scope="col">{observedName}</th>
        </tr>
      </thead>
      <tbody>
        {bands.map(({ shown, observed }) => {
          const from = Math.min(shown, observed);
          const to = Math.max(shown, observed);
          const place = (value: number) => `${((value - 0.4) / 0.6) * 100}%`;
          return (
            <tr key={shown}>
              <th scope="row">{formatPercent(copy, shown)}</th>
              <td aria-hidden="true">
                <span>
                  <i style={{ left: place(from), width: `calc(${place(to)} - ${place(from)})` }} />
                  <b className="promise-shown" style={{ left: place(shown) }} />
                  <b className="promise-observed" style={{ left: place(observed) }} />
                </span>
              </td>
              <td>{formatPercent(copy, observed)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
