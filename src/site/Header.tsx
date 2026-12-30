import { useEffect, useRef, useState } from "react";
import { languages, useCopy } from "./copy.ts";
import { rememberLanguage } from "./language.ts";
import { codeIsPublic, pathBetween, portfolioUrl, repositoryUrl } from "./links.ts";
import { Mark } from "./Signature.tsx";

const names = { pt: "Português", en: "English", es: "Español", it: "Italiano", fr: "Français" };

/** Os trechos da página, na ordem de leitura. */
const sections = [
  ["teste", "test"],
  ["uso", "use"],
  ["motor", "engine"],
  ["evidencia", "evidence"],
  ["prateleira", "shelf"],
  ["ficha", "sheet"],
] as const;

/** O trecho que está no meio da tela. */
function useReading(): string {
  const [reading, setReading] = useState<string>(sections[0][0]);
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setReading(entry.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const [id] of sections) {
      const section = document.getElementById(id);
      if (section) seen.observe(section);
    }
    return () => seen.disconnect();
  }, []);
  return reading;
}

export function Header() {
  const copy = useCopy();
  const reading = useReading();
  const strip = useRef<HTMLElement>(null);

  // Numa tela estreita a barra corre de lado: o trecho em leitura fica sempre à vista.
  useEffect(() => {
    const nav = strip.current;
    const button = nav?.querySelector<HTMLElement>(`[data-section="${reading}"]`);
    if (!nav || !button || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: button.offsetLeft - (nav.clientWidth - button.offsetWidth) / 2 });
  }, [reading]);

  return (
    <header className="top night">
      <button type="button" className="top-skip" onClick={() => document.getElementById("teste")?.focus()}>
        {copy.header.skip}
      </button>
      <a className="top-home" href={portfolioUrl(copy.lang)} aria-label={copy.footer.portfolio}>
        <Mark />
      </a>
      <div className="top-name">
        <span>{copy.header.project}</span>
      </div>
      <nav ref={strip} className="top-sections" aria-label={copy.header.sections.label}>
        {sections.map(([id, name]) => (
          <button
            key={id}
            type="button"
            data-section={id}
            aria-current={id === reading ? "true" : undefined}
            onClick={() => {
              // O endereço guarda as respostas, então a navegação interna não pode usar #.
              document.getElementById(id)?.scrollIntoView();
            }}
          >
            {copy.header.sections[name]}
          </button>
        ))}
      </nav>
      <div className="top-tools">
        <nav className="top-language" aria-label={copy.header.language}>
          {languages.map((language) => (
            <a
              key={language}
              href={pathBetween(copy.lang, language)}
              hrefLang={language}
              lang={language}
              title={names[language]}
              aria-current={language === copy.lang ? "true" : undefined}
              onClick={(event) => {
                rememberLanguage(language);
                // O fragmento guarda as respostas: trocar de idioma não reinicia o teste.
                if (location.hash) {
                  event.preventDefault();
                  location.assign(`${pathBetween(copy.lang, language)}${location.hash}`);
                }
              }}
            >
              {language.toUpperCase()}
            </a>
          ))}
        </nav>
        {codeIsPublic && <a href={repositoryUrl}>{copy.header.code}</a>}
      </div>
    </header>
  );
}
