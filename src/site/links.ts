export const repositoryUrl = "https://github.com/vitordbguedes/quiz-de-capsulas";
export const siteUrl = "https://vitordbguedes.github.io/quiz-de-capsulas/";
const portfolio = "https://vitordbguedes.github.io/vitor-guedes-portfolio/";

/** O português fica na raiz; os outros idiomas, numa pasta com o código. */
const folder = (language: string) => (language === "pt" ? "" : `${language}/`);

export const portfolioUrl = (language: string) => `${portfolio}${folder(language)}`;
export const pathOf = (language: string) => `${import.meta.env.BASE_URL}${folder(language)}`;
export const pageUrl = (language: string) => `${siteUrl}${folder(language)}`;
export const documentUrl = (path: string) => `${repositoryUrl}/blob/main/${path}`;
