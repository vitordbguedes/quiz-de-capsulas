import { formatPercent, useCopy } from "../copy.ts";

interface Row {
  readonly name: string;
  readonly value: number;
  /** A linha de que o gráfico fala. As outras são comparação. */
  readonly strong?: boolean;
}

/** Barras de 0 a 100%, com o valor na ponta. É uma tabela: o leitor de tela lê nome e número. */
export function BarRows({ caption, rows }: { readonly caption: string; readonly rows: readonly Row[] }) {
  const copy = useCopy();
  return (
    <table className="bars">
      <caption className="visually-hidden">{caption}</caption>
      <tbody>
        {rows.map(({ name, value, strong = false }) => (
          <tr key={name} data-strong={strong}>
            <th scope="row">{name}</th>
            <td>
              <i style={{ width: `${value * 100}%` }} aria-hidden="true" />
              <b>{formatPercent(copy, value)}</b>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
