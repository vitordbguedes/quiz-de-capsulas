export const repositoryUrl = "https://github.com/vitordbguedes/quiz-de-capsulas";
/** Endereço público, para quem lê a página de fora: buscador e imagem de compartilhamento. */
export const siteUrl: string = import.meta.env.VITE_SITE_URL ?? "https://vitordbguedes.github.io/quiz-de-capsulas/";
const portfolio = "https://vitordbguedes.github.io/vitor-guedes-portfolio/";
export const linkedinUrl = "https://www.linkedin.com/in/vitormbguedes";

/** O português fica na raiz; os outros idiomas, numa pasta com o código. */
const folder = (language: string) => (language === "pt" ? "" : `${language}/`);

export const portfolioUrl = (language: string) => `${portfolio}${folder(language)}`;
export const pathBetween = (from: string, to: string) => `${from === "pt" ? "./" : "../"}${folder(to)}`;
export const pageUrl = (language: string) => `${siteUrl}${folder(language)}`;
export const documentUrl = (path: string) => `${repositoryUrl}/blob/main/${path}`;
