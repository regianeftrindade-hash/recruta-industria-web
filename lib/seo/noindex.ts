import type { Metadata } from "next";

/**
 * Cadastro público: o Google precisa abrir a página para ler a diretiva,
 * mas não deve colocá-la no índice. Não usar no robots.txt.
 */
export const noindexFollow: Metadata["robots"] = {
  index: false,
  follow: true,
  googleBot: {
    index: false,
    follow: true,
  },
};
