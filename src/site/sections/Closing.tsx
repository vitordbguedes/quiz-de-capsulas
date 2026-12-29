import results from "../../../data/evaluation.json" with { type: "json" };
import { distortion } from "../../map/layout.ts";
import { formatPercent, useCopy } from "../copy.ts";
import { codeIsPublic, documentUrl, repositoryUrl } from "../links.ts";
import { Authorship } from "../Signature.tsx";

export function Limits() {
  const copy = useCopy();
  const extreme = results.exposure.find(({ capsule }) => capsule === "ristretto");
  const items = copy.limits.items(
    formatPercent(copy, extreme?.favorite ?? 0, 1),
    formatPercent(copy, extreme?.recommended ?? 0, 1),
    formatPercent(copy, distortion),
    formatPercent(copy, results.headline.liked),
  );
  return (
    <section className="section limits">
      <h2>{copy.limits.title}</h2>
      <dl>
        {items.map(({ title, text }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function NextStep() {
  const { next } = useCopy();
  return (
    <section className="section next">
      <h2>{next.title}</h2>
      <div className="next-text">
        {next.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p>{next.tool}</p>
        {codeIsPublic && (
          <a className="more" href={documentUrl("docs/piloto.md")}>
            {next.link}
          </a>
        )}
      </div>
      <dl className="protocol">
        {next.plan.map(([title, text]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ProjectSheet() {
  const { sheet } = useCopy();
  return (
    <section className="section sheet" id="ficha">
      <h2>{sheet.title}</h2>
      <dl>
        {sheet.rows.map(([title, text]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
        {codeIsPublic && (
          <div>
            <dt>{sheet.code}</dt>
            <dd>
              <a href={repositoryUrl}>{sheet.codeText}</a>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export function Footer() {
  const { footer } = useCopy();
  return (
    <footer className="bottom night">
      <button type="button" className="bottom-again" onClick={() => document.getElementById("teste")?.focus()}>
        {footer.top}
      </button>
      <p>{footer.signature}</p>
      <Authorship />
    </footer>
  );
}
