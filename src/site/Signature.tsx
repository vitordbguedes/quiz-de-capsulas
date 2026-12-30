import { useCopy } from "./copy.ts";
import { linkedinUrl, portfolioUrl } from "./links.ts";

/** O símbolo de autoria: as iniciais V e G abertas em um disco. Sempre na cor do texto. */
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
      <path d="M23.07 10.26L50 86L66 48H97.96A48 48 0 1 1 23.07 10.26ZM38.52 3.39A48 48 0 0 1 66.32 4.86L51 50Z" />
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
