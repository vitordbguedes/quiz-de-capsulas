/** A mesma chave do portfólio, que mora na mesma origem: quem escolhe um idioma lá o encontra aqui. */
const KEY = "vg-lang";

export function rememberLanguage(language: string): void {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // Navegador com armazenamento bloqueado: a troca vale só para esta página.
  }
}

/**
 * Script da página em português, que é a raiz do site. O idioma pedido em ?lang=xx vale mais que o
 * guardado, e as respostas no fragmento vão junto.
 */
export const chooseLanguageScript = (others: readonly string[]) => `<script>
      {
        let language = new URLSearchParams(location.search).get("lang");
        try {
          language ??= localStorage.getItem("${KEY}");
        } catch {}
        if (${JSON.stringify(others)}.includes(language)) location.replace(language + "/" + location.hash);
      }
    </script>`;
