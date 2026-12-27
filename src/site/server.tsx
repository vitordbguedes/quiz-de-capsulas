import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./App.tsx";
import { type Copy, type Language, languages } from "./copy.ts";
import { en } from "./i18n/en.ts";
import { es } from "./i18n/es.ts";
import { fr } from "./i18n/fr.ts";
import { it } from "./i18n/it.ts";
import { pt } from "./i18n/pt.ts";
import { pageUrl, siteUrl } from "./links.ts";

const copies: Record<Language, Copy> = { pt, en, es, it, fr };

export interface Page {
  /** Pasta do idioma dentro do site. O português fica na raiz. */
  readonly folder: string;
  readonly locale: string;
  readonly head: string;
  readonly body: string;
}

/** As cinco páginas em HTML pronto: o texto existe antes do JavaScript, para gente e para buscador. */
export function renderPages(): Page[] {
  return languages.map((language) => {
    const copy = copies[language];
    return {
      folder: language === "pt" ? "" : language,
      locale: copy.locale,
      head: renderHead(copy),
      body: renderToString(
        <StrictMode>
          <App copy={copy} />
        </StrictMode>,
      ),
    };
  });
}

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

function renderHead({ lang, locale, meta, header }: Copy): string {
  const title = escape(meta.title);
  const description = escape(meta.description);
  const alternates = languages.map(
    (language) => `<link rel="alternate" hreflang="${language}" href="${pageUrl(language)}" />`,
  );
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${pageUrl(lang)}" />`,
    ...alternates,
    `<link rel="alternate" hreflang="x-default" href="${siteUrl}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escape(header.project)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${pageUrl(lang)}" />`,
    `<meta property="og:locale" content="${locale.replace("-", "_")}" />`,
    `<meta property="og:image" content="${siteUrl}capa.jpg" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...(lang === "pt" ? [redirectByQuery] : []),
  ].join("\n    ");
}

/** O portfólio abre o site com ?lang=xx. As respostas no fragmento vão junto. */
const redirectByQuery = `<script>
      {
        const asked = new URLSearchParams(location.search).get("lang");
        if (${JSON.stringify(languages.slice(1))}.includes(asked)) location.replace(asked + "/" + location.hash);
      }
    </script>`;
