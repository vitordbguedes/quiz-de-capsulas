import { languages, useCopy } from "./copy.ts";
import { rememberLanguage } from "./language.ts";
import { pathBetween, portfolioUrl, repositoryUrl } from "./links.ts";
import { Mark } from "./Signature.tsx";

const names = { pt: "Português", en: "English", es: "Español", it: "Italiano", fr: "Français" };

export function Header() {
  const copy = useCopy();
  return (
    <header className="top night">
      <button type="button" className="top-skip" onClick={() => document.getElementById("teste")?.focus()}>
        {copy.header.skip}
      </button>
      <Mark />
      <div className="top-name">
        <span>{copy.header.project}</span>
        <a className="byline" href={portfolioUrl(copy.lang)}>
          {copy.header.by}
        </a>
      </div>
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
        <a href={repositoryUrl}>{copy.header.code}</a>
      </div>
    </header>
  );
}
