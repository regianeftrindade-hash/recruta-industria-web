/**
 * E2E empresa: abre um perfil da vitrine.
 * Login inválido falha o job e deixa o CI vermelho.
 */
import { expect, test } from "@playwright/test";
import { companyE2eCredentials, loginCompanyViaApi } from "./helpers/auth";

const creds = companyE2eCredentials();

test.describe("empresa logada — perfil da vitrine", () => {
  test.skip(
    !creds,
    "Skip: defina E2E_COMPANY_EMAIL e E2E_COMPANY_PASSWORD. Ver docs/e2e-secrets.md",
  );

  test.beforeEach(async ({ page, request }) => {
    await loginCompanyViaApi(request, page, creds!.email, creds!.password);
  });

  test("abre um candidato da vitrine ou registra vitrine vazia", async ({ page }) => {
    await page.goto("/company/dashboard-empresa?tab=inicio");
    await expect(page).toHaveURL(/tab=inicio/);
    await expect(
      page.getByRole("heading", { name: /busca rápida|quick search/i }),
    ).toBeVisible({
      timeout: 20_000,
    });
    await expect(
      page.getByRole("heading", {
        name: /profissionais na vitrine|banco de talentos|professionals in the showcase|talent pool/i,
      }),
    ).toBeVisible();

    const profileLink = page
      .locator('a[href*="/company/professional/"]')
      .or(page.getByRole("link", { name: /ver perfil|abrir perfil|ver candidato|view profile|open profile/i }))
      .first();

    const hasProfile = await profileLink.isVisible().catch(() => false);
    if (!hasProfile) {
      test.info().annotations.push({
        type: "note",
        description: "Vitrine sem candidatos clicáveis nesta conta — soft ok",
      });
      await expect(page.locator("body")).toBeVisible();
      return;
    }

    await profileLink.click();
    await expect(page).toHaveURL(/\/company\/professional\//i, { timeout: 20_000 });
    await expect(page.locator("body")).toBeVisible();
  });
});
