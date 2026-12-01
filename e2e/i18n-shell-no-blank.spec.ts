import { expect, test, type Page } from "@playwright/test";

/** Espelho de SUPPORTED_LOCALES — evita alias @/ no Playwright. */
const LOCALES = [
  "pt-BR",
  "en",
  "es",
  "fr",
  "de",
  "it",
  "pt-PT",
  "zh-CN",
  "ja",
  "ko",
  "ar",
  "hi",
] as const;

function dirFor(locale: (typeof LOCALES)[number]): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Conteúdo visível (ignora o `<div hidden>` de streaming do Next). */
async function expectShellVisible(page: Page) {
  await expect(page.locator("body")).toBeVisible();
  // Seletor de idioma = prova de que o shell do Providers renderizou (não fallback null).
  await expect(page.locator("[data-locale-switch]")).toBeVisible({ timeout: 15_000 });
  const bodyText = (await page.locator("body").innerText()).trim();
  expect(bodyText.length).toBeGreaterThan(40);
}

/**
 * Reproduz o bug do Suspense fallback={null}: em locale ≠ pt-BR o shell
 * (barra/seletor de idioma + conteúdo) não pode sumir durante o carregamento.
 */
test.describe("i18n shell sem tela vazia", () => {
  for (const locale of LOCALES) {
    test(`carga inicial ${locale}: shell visível (lang/dir corretos)`, async ({
      page,
      context,
    }) => {
      await context.clearCookies();
      const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3000";
      await context.addCookies([{ name: "ri-locale", value: locale, url: baseURL }]);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
      await expectShellVisible(page);
      await expect(page.locator("[data-locale-switch]")).toHaveValue(locale);
    });
  }

  test("troca de idioma en→es→ar mantém shell (sem flash vazio)", async ({ page, context }) => {
    const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3000";
    await context.clearCookies();
    await context.addCookies([{ name: "ri-locale", value: "en", url: baseURL }]);
    await page.goto("/login?tipo=profissional", { waitUntil: "domcontentloaded" });

    await expectShellVisible(page);
    await expect(page.locator("#login-email").first()).toBeVisible();

    for (const next of ["es", "ar", "pt-BR"] as const) {
      await page.locator("[data-locale-switch]").selectOption(next);
      await expect(page.locator("html")).toHaveAttribute("lang", next, { timeout: 20_000 });
      await expect(page.locator("html")).toHaveAttribute("dir", dirFor(next));
      await expectShellVisible(page);
      await expect(page.locator("#login-email").first()).toBeVisible({ timeout: 15_000 });
    }
  });

  test("páginas públicas em en: login, cadastro, vagas", async ({ page, context }) => {
    const baseURL = test.info().project.use.baseURL ?? "http://127.0.0.1:3000";
    await context.clearCookies();
    await context.addCookies([{ name: "ri-locale", value: "en", url: baseURL }]);

    for (const path of [
      "/login?tipo=profissional",
      "/professional/cadastro",
      "/vagas",
      "/company/cadastro",
    ]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expectShellVisible(page);
    }
  });
});
