import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  { path: "/como-funciona", h1: /como funciona/i },
  { path: "/sobre", h1: /sobre o recruitind/i },
  { path: "/faq", h1: /perguntas frequentes/i },
  { path: "/contato", h1: /contato/i },
  { path: "/para-profissionais", h1: /sua experiência na indústria/i },
  { path: "/para-empresas", h1: /encontre profissionais da indústria/i },
  { path: "/planos", h1: /planos e preços/i },
];

test.beforeEach(async ({ context }, testInfo) => {
  const baseURL = testInfo.project.use.baseURL ?? "http://127.0.0.1:3000";
  await context.addCookies([
    { name: "ri-locale", value: "pt-BR", url: baseURL },
    { name: "ri_cookie_consent", value: "essential", url: baseURL },
  ]);
});

async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.length}`);
}

test.describe("páginas públicas", () => {
  for (const { path, h1 } of PAGES) {
    test(`${path} carrega, tem título e passa no axe`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1, name: h1 })).toBeVisible();
      await expect(page.getByRole("navigation", { name: /navegação principal/i })).toBeVisible();
      expect(await seriousViolations(page)).toEqual([]);
    });
  }

  test("landings têm um botão principal que leva ao cadastro/login do público certo", async ({ page }) => {
    await page.goto("/para-profissionais", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/gratuito para profissionais/i).first()).toBeVisible();
    const pro = page.getByRole("link", { name: /criar meu perfil gratuito/i });
    await expect(pro).toHaveCount(1);
    await expect(pro).toHaveAttribute("href", "/login?tipo=profissional");

    await page.goto("/para-empresas", { waitUntil: "domcontentloaded" });
    const company = page.getByRole("link", { name: /cadastrar minha empresa/i });
    await expect(company).toHaveCount(1);
    await expect(company).toHaveAttribute("href", "/login?tipo=empresa");
  });

  test("planos: preços mensais e anuais, botões para o cadastro de empresa", async ({ page }) => {
    await page.goto("/planos", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("price-FREE")).toHaveText("R$ 0");
    await expect(page.getByTestId("price-BASIC")).toContainText("R$ 249");
    await expect(page.getByTestId("price-PREMIUM")).toContainText("R$ 499");
    await expect(page.getByTestId("price-EMPRESARIAL")).toContainText("R$ 1.299");
    await expect(page.getByTestId("price-BASIC")).toContainText("/mês");

    await page.getByRole("radio", { name: /anual/i }).click();
    await expect(page.getByTestId("price-BASIC")).toContainText("R$ 2.490");
    await expect(page.getByTestId("price-PREMIUM")).toContainText("R$ 4.990");
    await expect(page.getByTestId("price-EMPRESARIAL")).toContainText("R$ 12.990");
    await expect(page.getByTestId("price-BASIC")).toContainText("/ano");
    await expect(page.getByText(/2 meses grátis/i).first()).toBeVisible();

    const ctas = page.locator('a[href="/login?tipo=empresa"]');
    await expect(ctas).toHaveCount(4);
    await expect(page.getByText(/gratuito para profissionais/i)).toBeVisible();
    await expect(page.getByText(/USD|Stripe/)).toHaveCount(0);
  });

  test("planos: menu da home e rodapé levam à página", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page
      .getByRole("navigation", { name: /navegação principal/i })
      .getByRole("link", { name: "Planos" })
      .click();
    await expect(page).toHaveURL(/\/planos$/);

    await page.goto("/termos/uso", { waitUntil: "domcontentloaded" });
    await expect(page.locator('a[href="/planos"]').first()).toBeVisible();
  });

  test("como funciona separa profissionais e empresas", async ({ page }) => {
    await page.goto("/como-funciona", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#profissionais").getByRole("heading", { level: 2 })).toBeVisible();
    await expect(page.locator("#empresas").getByRole("heading", { level: 2 })).toBeVisible();
  });

  test("faq abre e fecha respostas", async ({ page }) => {
    await page.goto("/faq", { waitUntil: "domcontentloaded" });
    const item = page.locator("details").first();
    await expect(item).not.toHaveAttribute("open", "");
    await item.locator("summary").click();
    await expect(item).toHaveAttribute("open", "");
  });
});

test.describe("menu da home", () => {
  test("desktop: links visíveis e levam às páginas", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const nav = page.getByRole("navigation", { name: /navegação principal/i });
    await expect(nav.getByRole("link", { name: "Como funciona" })).toBeVisible();
    await expect(nav.getByRole("button", { name: /abrir menu/i })).toBeHidden();
    await nav.getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(/\/faq$/);
  });

  test("celular: menu abre, navega e fecha com Esc", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const nav = page.getByRole("navigation", { name: /navegação principal/i });
    const toggle = nav.getByRole("button", { name: /abrir menu/i });
    await expect(toggle).toBeVisible();
    await expect(nav.getByRole("link", { name: "Sobre" })).toBeHidden();

    await toggle.click();
    await expect(nav.getByRole("link", { name: "Sobre" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(nav.getByRole("link", { name: "Sobre" })).toBeHidden();

    await nav.getByRole("button", { name: /abrir menu/i }).click();
    await nav.getByRole("link", { name: "Contato" }).click();
    await expect(page).toHaveURL(/\/contato$/);
  });
});
