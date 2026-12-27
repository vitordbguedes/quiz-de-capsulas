import { useMemo } from "react";
import { capsules } from "../engine/catalog.ts";
import { type Session, type Survey, whatWouldChange } from "../engine/engine.ts";
import { css, heightColor } from "../map/roast.ts";
import { formatPercent, formatPoints, nameOf, optionText, questionText, useCopy } from "./copy.ts";

interface PathProps {
  readonly session: Session;
  readonly survey: Survey;
}

/** O perfil da subida: a chance da cápsula indicada depois de cada resposta. */
export function PathList({ session, survey }: PathProps) {
  const copy = useCopy();
  const { best } = survey.current;
  const heights = survey.stages.map((stage) => stage.approval[best]);
  const answers = session.evidence.filter((item) => item.kind === "answer");
  if (answers.length === 0) return null;
  return (
    <section className="path">
      <h3>{copy.result.path}</h3>
      <p>{copy.result.pathText(nameOf(copy, capsules[best]), formatPercent(copy, heights[0]))}</p>
      <ol>
        {answers.map((item, index) => {
          const height = heights[index + 1];
          const change = height - heights[index];
          return (
            <li key={item.question}>
              <span className="path-answer">
                {questionText(copy, item.question)}{" "}
                <b>{item.option ? optionText(copy, item.question, item.option) : copy.quiz.skipped}</b>
              </span>
              <span className="path-bar" aria-hidden="true">
                <i style={{ width: `${height * 100}%`, background: css(heightColor(height)) }} />
              </span>
              <span className="path-value">
                {formatPercent(copy, height)}
                <small>{formatPoints(copy, change)}</small>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const SHOWN = 5;

/** Contrafactuais: a indicação só é confiável se der para ver o que a mudaria. */
export function ChangeList({ session }: { readonly session: Session }) {
  const copy = useCopy();
  const changes = useMemo(
    () => whatWouldChange({ ...session, evidence: session.evidence.filter((item) => item.kind === "answer") }),
    [session],
  );
  return (
    <section className="changes">
      <h3>{copy.result.changes}</h3>
      <p>{changes.length === 0 ? copy.result.stable : copy.result.changesText}</p>
      {changes.length > 0 && (
        <ul>
          {pickVaried(changes).map(({ question, option, best }) => {
            const [answer, outcome] = copy.result.change(
              optionText(copy, question, option),
              nameOf(copy, capsules[best]),
            );
            return (
              <li key={`${question}.${option}`}>
                <span>
                  {questionText(copy, question)} <b>{answer}</b>
                </span>{" "}
                <span>{outcome}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Mostra primeiro uma troca por pergunta e por cápsula, para a lista não se repetir. */
function pickVaried(changes: ReturnType<typeof whatWouldChange>) {
  const seen = new Set<string | number>();
  const varied = changes.filter(({ question, best }) => {
    const fresh = !seen.has(question) && !seen.has(best);
    if (fresh) seen.add(question).add(best);
    return fresh;
  });
  const rest = changes.filter((change) => !varied.includes(change));
  return [...varied, ...rest].slice(0, SHOWN);
}
