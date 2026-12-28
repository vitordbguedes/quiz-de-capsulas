import { languages, useCopy } from "./copy.ts";
import { rememberLanguage } from "./language.ts";
import { pathBetween, portfolioUrl, repositoryUrl } from "./links.ts";

const names = { pt: "Português", en: "English", es: "Español", it: "Italiano", fr: "Français" };

export function Header() {
  const copy = useCopy();
  return (
    <header className="top">
      <button type="button" className="top-skip" onClick={() => document.getElementById("teste")?.focus()}>
        {copy.header.skip}
      </button>
      <div className="top-name">
        <a href={portfolioUrl(copy.lang)}>{copy.header.portfolio}</a>
        <span>{copy.header.project}</span>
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
