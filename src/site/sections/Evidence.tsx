import results from "../../../data/evaluation.json" with { type: "json" };
import { stopping } from "../../engine/engine.ts";
import { Crowd } from "../charts/Crowd.tsx";
import { Curve } from "../charts/Curve.tsx";
import { PromiseChart } from "../charts/Promise.tsx";
import { formatNumber, formatPercent, useCopy } from "../copy.ts";
import { codeIsPublic, documentUrl } from "../links.ts";

const TARGET = 0.8;
/** Até onde o gráfico vai: duas perguntas além do limite do teste, para a ordem ao acaso chegar lá. */
const SHOWN = stopping.maximum + 3;

export function EvidenceSection() {
  const copy = useCopy();
  const { evidence } = copy;
  const { headline, curve, previous, reliability, secondTry, distraction } = results;
  const percent = (value: number) => formatPercent(copy, value);
  const common = reliability.reduce((a, b) => (b.people > a.people ? b : a));
  const inattentive = distraction[3];

  return (
    <section className="section evidence" id="evidencia">
      <header>
        <h2>{evidence.title}</h2>
        <p>{evidence.intro}</p>
      </header>

      <figure className="evidence-compare">
        <figcaption>
          <h3>{evidence.compare}</h3>
          <p>{evidence.crowd}</p>
        </figcaption>
        <Crowd
          methods={[
            { name: evidence.random, value: headline.randomLiked },
            { name: evidence.same, value: headline.crowdPleaser.liked },
            { name: evidence.quiz, value: headline.liked, strong: true },
            { name: evidence.trio, value: headline.trioLiked, strong: true },
          ]}
        />
      </figure>

      <figure className="evidence-curve">
        <figcaption>
          <h3>{evidence.curve}</h3>
          <p>{evidence.curveText}</p>
        </figcaption>
        <Curve
          label={`${evidence.curve}. ${evidence.curveText}`}
          axis={evidence.axis}
          start={0}
          low={0.3}
          reference={{ value: TARGET, name: evidence.reference(percent(TARGET)) }}
          series={[
            {
              name: evidence.adaptive,
              values: curve.adaptive.slice(0, SHOWN),
              strong: true,
            },
            { name: evidence.fixed, values: curve.fixed.slice(0, SHOWN) },
            { name: evidence.shuffled, values: curve.random.slice(0, SHOWN) },
          ]}
        />
      </figure>

      <figure className="evidence-promise">
        <figcaption>
          <h3>{evidence.promise}</h3>
          <p>{evidence.promiseText(percent(common.shown), percent(common.observed))}</p>
        </figcaption>
        <PromiseChart bands={reliability} shownName={evidence.shown} observedName={evidence.observed} />
      </figure>

      <div className="evidence-notes">
        <div>
          <h3>{evidence.before}</h3>
          <p>
            {evidence.beforeText(
              percent(previous.before.liked),
              percent(previous.after.liked),
              formatNumber(copy, previous.after.questions, 1),
            )}
          </p>
        </div>
        <div>
          <h3>{evidence.second}</h3>
          <p>{evidence.secondText(percent(secondTry.listening), percent(secondTry.ignoring))}</p>
        </div>
        <div>
          <h3>{evidence.attention}</h3>
          <p>
            {evidence.attentionText(percent(inattentive.lapse), percent(headline.liked), percent(inattentive.liked))}
          </p>
        </div>
      </div>
      <div className="evidence-method">
        <p className="aside">{evidence.reproduce}</p>
        {codeIsPublic && (
          <a className="more" href={documentUrl("docs/avaliacao.md")}>
            {evidence.link}
          </a>
        )}
      </div>
    </section>
  );
}
