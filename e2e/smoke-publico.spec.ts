import { expect, test, type Page } from "@playwright/test";

/** Login tem um único #login-email; .first() evita floco de strict mode na hidratação. */
function loginEmail(page: Page) {
  return page.locator("#login-email").first();
}

test.describe("smoke público", () => {
  // CI runners falam en_US; o cookie fixa pt-BR (público-alvo) e evita payload i18n EN.
  // O teste de idioma abaixo limpa cookies e valida Accept-Language / ri-locale.
  test.beforeEach(async ({ context }, testInfo) => {
    if (testInfo.title.startsWith("idioma:")) return;
    const baseURL = testInfo.project.use.baseURL ?? "http://127.0.0.1:3000";
    await context.addCookies([
      { name: "ri-locale", value: "pt-BR", url: baseURL },
    ]);
  });

  test("home carrega com marca", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/recruitind/i);
    await expect(page.locator("body")).toBeVisible();
  });

  test("home comercial: dois caminhos passam pela landing e levam ao login (profissional e empresa)", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    // Home sem formulários de login/cadastro
    await expect(page.locator("#acesso-profissional")).toHaveCount(0);
    await expect(page.locator("#pro-home-email")).toHaveCount(0);
    await expect(page.locator('a[href="/professional/cadastro"]')).toHaveCount(0);
    await expect(page.locator('a[href="/company/cadastro"]')).toHaveCount(0);

    // Home → landing intermediária → botão principal → login
    const proPath = page.locator('a[href="/para-profissionais"]').first();
    await expect(proPath).toBeVisible();
    await proPath.evaluate((el) => el.scrollIntoView({ block: "nearest", inline: "nearest" }));
    await proPath.click();
    await expect(page).toHaveURL(/\/para-profissionais/);
    const proCta = page.locator('a[href="/login?tipo=profissional"]').first();
    await expect(proCta).toBeVisible();
    await proCta.click();
    await expect(page).toHaveURL(/\/login\?tipo=profissional/);
    await expect(loginEmail(page)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#login-senha").first()).toBeVisible();
    // Cadastro rápido embutido: país, nome, e-mail, senha (sem CPF/telefone/nascimento)
    await expect(page.getByText(/cadastro rápido|registo rápido|quick signup/i).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("#login-cadastro-pais").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-nome").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-email").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-senha").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-confirma").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-cpf")).toHaveCount(0);
    await expect(page.locator("#login-cadastro-telefone")).toHaveCount(0);
    await expect(page.locator("#login-cadastro-nascimento")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /criar conta|create account/i }).first()).toBeVisible();

    await page.goto("/", { waitUntil: "domcontentloaded" });
    const companyPath = page.locator('a[href="/para-empresas"]').first();
    await expect(companyPath).toBeVisible();
    await companyPath.evaluate((el) => el.scrollIntoView({ block: "nearest", inline: "nearest" }));
    await companyPath.click();
    await expect(page).toHaveURL(/\/para-empresas/);
    const companyCta = page.locator('a[href="/login?tipo=empresa"]').first();
    await expect(companyCta).toBeVisible();
    await companyCta.click();
    await expect(page).toHaveURL(/\/login\?tipo=empresa/);
    await expect(loginEmail(page)).toBeVisible({ timeout: 15_000 });
    // Cadastro rápido empresa embutido: CNPJ, razão, responsável, e-mail, senha (sem país)
    await expect(page.getByText(/cadastro rápido|registo rápido|quick signup/i).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("#login-cadastro-pais")).toHaveCount(0);
    await expect(page.locator("#login-cadastro-cnpj").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-razao").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-responsavel").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-email").first()).toBeVisible();
    await expect(page.locator("#login-cadastro-senha").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /criar conta|create account/i }).first()).toBeVisible();
  });

  test("login?tipo=profissional e empresa abrem a página de login (não a home)", async ({ page }) => {
    await page.goto("/login?tipo=profissional", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?tipo=profissional/);
    await expect(loginEmail(page)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#login-senha").first()).toBeVisible();
    await expect(page.getByText(/cadastro rápido|registo rápido|quick signup/i).first()).toBeVisible();
    await expect(page.locator("#login-cadastro-nome").first()).toBeVisible();

    await page.goto("/login?tipo=empresa", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?tipo=empresa/);
    await expect(loginEmail(page)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#login-cadastro-razao").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /criar conta|create account/i }).first()).toBeVisible();
  });

  test("login sem tipo público permanece em /login; admin mantém /login", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\/?$/);
    await expect(loginEmail(page)).toBeVisible({ timeout: 15_000 });

    await page.goto("/login?redirect=/admin", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?redirect=%2Fadmin|\/login\?redirect=\/admin/);
    await expect(loginEmail(page)).toBeVisible();
  });

  test("esqueci senha: voltar ao login vai para /login?tipo=profissional", async ({ page }) => {
    await page.goto("/esqueci-senha?tipo=profissional", { waitUntil: "domcontentloaded" });
    const cookieDialog = page.getByRole("dialog");
    if (await cookieDialog.isVisible().catch(() => false)) {
      await cookieDialog.getByRole("button").first().click();
    }
    await page.locator('a[href="/login?tipo=profissional"]').click();
    await expect(page).toHaveURL(/\/login\?tipo=profissional/);
    await expect(loginEmail(page)).toBeVisible({ timeout: 15_000 });
  });

  test("cadastro rápido do profissional pede nome, CPF, e-mail, telefone e senha", async ({ page }) => {
    await page.goto("/professional/cadastro");
    await expect(page).toHaveURL(/\/professional\/cadastro$/);
    await expect(page.getByText(/cadastro rápido|registo rápido|quick signup/i).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByLabel(/nome completo|full name/i)).toBeVisible();
    await expect(page.getByLabel(/^cpf$/i)).toBeVisible();
    await expect(page.getByLabel(/e-mail|email/i)).toBeVisible();
    await expect(page.getByLabel(/telefone|phone/i)).toBeVisible();
    await expect(page.getByLabel(/^senha$|^password$|^palavra-passe$/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /criar conta|create account/i })).toBeVisible();
    // O pitch lateral menciona vídeo; o formulário rápido não tem campo de vídeo.
    await expect(page.locator("#cadastro-nome")).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
  });

  test("cadastro empresa abre formulário com país, documentos BR e senha", async ({ page }) => {
    await page.goto("/company/cadastro", { waitUntil: "domcontentloaded" });
    // visible=true evita strict mode na hidratação (Suspense deixa #S:0 oculto com o mesmo id).
    const pais = page.locator("#empresa-pais").locator("visible=true");
    await expect(pais).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/cadastro empresa|registo empresa|company registration/i).first()).toBeVisible();
    await expect(page.locator("#empresa-razao-social").locator("visible=true")).toBeVisible();
    await expect(page.locator("#empresa-cnpj").locator("visible=true")).toBeVisible();
    await expect(page.locator("#empresa-cpf").locator("visible=true")).toBeVisible();
    await expect(page.locator("#empresa-senha").locator("visible=true")).toBeVisible();
    await expect(page.getByRole("button", { name: /criar conta|create account/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /voltar.*página inicial|back to the home/i }).first()).toBeVisible();
  });

  test("lista pública de vagas expõe filtros de país e moeda quando disponíveis", async ({ page }) => {
    await page.goto("/vagas", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /vagas|jobs|vacantes|offres/i }).first()).toBeVisible({
      timeout: 20_000,
    });
    const pais = page.locator('select[name="pais"]');
    const moeda = page.locator('select[name="moeda"]');
    if ((await pais.count()) === 0 || (await moeda.count()) === 0) {
      test.info().annotations.push({
        type: "note",
        description: "Filtros país/moeda ainda ausentes no alvo (pré-deploy da Etapa B)",
      });
      return;
    }
    await expect(pais).toBeVisible();
    await expect(moeda).toBeVisible();
    await pais.selectOption("US");
    await moeda.selectOption("USD");
    await page.getByRole("button", { name: /buscar|search|rechercher|suchen/i }).click();
    await expect(page).toHaveURL(/pais=US/);
    await expect(page).toHaveURL(/moeda=USD/);
  });

  test("idioma: cookie ri-locale aplica lang/dir em home, login e cadastro (inclui RTL árabe)", async ({
    page,
    context,
  }) => {
    const api = context.request;

    // Accept-Language sem cookie
    await context.clearCookies();
    await page.setExtraHTTPHeaders({ "Accept-Language": "en-US,en;q=0.9" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await page.setExtraHTTPHeaders({});

    const samples: Array<{ locale: string; dir: "ltr" | "rtl"; path: string }> = [
      { locale: "en", dir: "ltr", path: "/" },
      { locale: "es", dir: "ltr", path: "/" },
      { locale: "ar", dir: "rtl", path: "/professional/cadastro" },
      { locale: "zh-CN", dir: "ltr", path: "/company/register" },
    ];

    for (const sample of samples) {
      const res = await api.post("/api/account/locale", {
        data: { locale: sample.locale },
      });
      expect(res.ok(), `locale ${sample.locale}`).toBeTruthy();
      const payload = await res.json();
      expect(payload.locale).toBe(sample.locale);

      await page.goto(sample.path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", sample.locale);
      await expect(page.locator("html")).toHaveAttribute("dir", sample.dir);
    }

    // Alias /api/locale (pode 404 em produção até o deploy desta etapa)
    await context.clearCookies();
    const alias = await api.post("/api/locale", { data: { locale: "ar" } });
    const aliasPayload = alias.ok() ? await alias.json().catch(() => null) : null;
    if (aliasPayload?.locale === "ar") {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    } else {
      test.info().annotations.push({
        type: "note",
        description: "Alias /api/locale ainda ausente no alvo; validado via /api/account/locale",
      });
      const fallback = await api.post("/api/account/locale", { data: { locale: "ar" } });
      expect(fallback.ok()).toBeTruthy();
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("html")).toHaveAttribute("lang", "ar");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    }
  });
});
