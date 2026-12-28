import { useCopy } from "./copy.ts";
import { linkedinUrl, portfolioUrl } from "./links.ts";

/** O símbolo de autoria: as iniciais V e G abertas em um disco. Sempre na cor do texto. */
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d="M25.91 8.48A48 48 0 0 1 74.09 8.48L50.00 67.83ZM18.87 13.47L50.00 90.17L62.98 58.20L97.29 58.20A48 48 0 1 1 18.87 13.47ZM81.13 13.47A48 48 0 0 1 98.00 49.80L66.38 49.80Z" />
    </svg>
  );
}

/** Rodapé de autoria: a assinatura, o copyright e os endereços do autor. */
export function Authorship() {
  const { lang, footer } = useCopy();
  return (
    <div className="authorship">
      <a className="authorship-name" href={portfolioUrl(lang)}>
        <Mark />
        Vitor Guedes
      </a>
      <p>{footer.copyright}</p>
      <p className="authorship-links">
        <a href={portfolioUrl(lang)}>{footer.portfolio}</a>
        <a href={linkedinUrl}>LinkedIn</a>
      </p>
    </div>
  );
}
