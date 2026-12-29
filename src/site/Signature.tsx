import { useCopy } from "./copy.ts";
import { linkedinUrl, portfolioUrl } from "./links.ts";

/** O símbolo de autoria: as iniciais V e G abertas em um disco. Sempre na cor do texto. */
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d="M25.89 8.50A48 48 0 0 1 74.11 8.50L50.00 63.18ZM81.11 13.45A48 48 0 0 1 95.91 36.00H71.17ZM18.89 13.45L50.00 84.00A34 34 0 0 0 82.65 59.50H60.80L66.76 46.00H97.83A48 48 0 1 1 18.89 13.45Z" />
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
