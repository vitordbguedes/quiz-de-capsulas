import { useCopy } from "./copy.ts";
import { linkedinUrl, portfolioUrl } from "./links.ts";

/** Lettering da assinatura, igual ao do portfólio: V em itálico, "itor" reto e a estrela azul. */
export function SigMark({ full = false }: { readonly full?: boolean }) {
  return (
    <span className="sig-mark">
      <i>V</i>itor{full && " Guedes"}
      <sup aria-hidden="true">✦</sup>
    </span>
  );
}

export function ByLine() {
  const { header } = useCopy();
  return (
    <a className="byline" href={portfolioUrl} target="_blank" rel="noopener">
      {header.by} <SigMark />
    </a>
  );
}

/** Faixa de autoria no fim da página: selo, copyright e os links do autor. */
export function Seal() {
  const { footer } = useCopy();
  return (
    <div className="selo">
      <a className="selo-sig" href={portfolioUrl} target="_blank" rel="noopener">
        <SigMark full />
      </a>
      <p className="selo-copy">{footer.copyright}</p>
      <p className="selo-links">
        <a href={portfolioUrl} target="_blank" rel="noopener">
          {footer.portfolio} <span aria-hidden="true">↗</span>
        </a>
        <a href={linkedinUrl} target="_blank" rel="noopener">
          LinkedIn <span aria-hidden="true">↗</span>
        </a>
      </p>
    </div>
  );
}
