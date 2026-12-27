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
        <span className="top-language">
          <span aria-hidden="true">{copy.lang.toUpperCase()}</span>
          <select
            aria-label={copy.header.language}
            defaultValue={copy.lang}
            onChange={(event) => {
              rememberLanguage(event.target.value);
              // O fragmento guarda as respostas: trocar de idioma não reinicia o teste.
              location.assign(`${pathBetween(copy.lang, event.target.value)}${location.hash}`);
            }}
          >
            {languages.map((language) => (
              <option key={language} value={language}>
                {names[language]}
              </option>
            ))}
          </select>
        </span>
        <a href={repositoryUrl}>{copy.header.code}</a>
      </div>
    </header>
  );
}
