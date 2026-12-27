import { useCopy } from "../copy.ts";

const research = "https://insight.kellogg.northwestern.edu/article/what-predicts-consumer-choice-overload";

export function Problem() {
  const { problem } = useCopy();
  return (
    <section className="section problem">
      <h2>{problem.title}</h2>
      <div>
        {problem.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p className="aside">
          {problem.research} <a href={research}>{problem.source}</a>
        </p>
      </div>
    </section>
  );
}
