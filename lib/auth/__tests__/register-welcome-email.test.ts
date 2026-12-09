import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  const prisma = {
    user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    company: { create: vi.fn() },
    profile: { create: vi.fn(), upsert: vi.fn(), findFirst: vi.fn() },
    professional: { create: vi.fn(), upsert: vi.fn() },
    $transaction: vi.fn(),
  };
  return {
    prisma,
    sendEmailDetailed: vi.fn(),
    getServerSession: vi.fn(),
    locale: { value: "pt-BR" as string },
    verificationStatus: { value: "PENDING" as string },
  };
});

vi.mock("@/lib/db", () => ({ prisma: h.prisma }));
vi.mock("@/lib/infra/email", () => ({ sendEmailDetailed: h.sendEmailDetailed }));
vi.mock("next-auth", () => ({ getServerSession: h.getServerSession }));
vi.mock("@/lib/i18n/resolve-interface-locale", () => ({
  resolveInterfaceLocale: async () => h.locale.value,
}));
vi.mock("@/lib/security-audit", () => ({ logAudit: vi.fn(async () => undefined) }));
vi.mock("@/lib/profile-snapshot", () => ({
  saveProfileFormSnapshot: vi.fn(async () => undefined),
  getProfileFormSnapshot: vi.fn(async () => null),
}));
vi.mock("@/lib/company/corporate-email-confirmation", () => ({
  isCorporateEmailVerified: vi.fn(async () => false),
}));
vi.mock("@/lib/company/company-storage", () => ({
  saveCompanyExtraData: vi.fn(async () => undefined),
  findCompanyByResponsavelCpf: vi.fn(async () => null),
  findCompanyByCnpj: vi.fn(async () => null),
  getCompanyVerificationInfo: vi.fn(async () => ({ verificationStatus: h.verificationStatus.value })),
}));
vi.mock("@/lib/privacy/record-marketing-consent", async (orig) => ({
  ...(await orig<typeof import("@/lib/privacy/record-marketing-consent")>()),
  persistMarketingConsentForUser: vi.fn(async () => undefined),
}));

import { POST as registerFull } from "@/app/api/auth/register/route";
import { POST as registerSimple } from "@/app/api/auth/register-simple/route";
import { __resetWelcomeEmailGuardForTests } from "@/lib/auth/welcome-email";

const PASSWORD = "Senha#Forte2026x";
let ipSeq = 0;

function req(path: string, body: Record<string, unknown>) {
  ipSeq += 1;
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.9.0.${ipSeq}` },
    body: JSON.stringify(body),
  });
}

const proFull = (email = "pro.teste@example.invalid") => ({
  userType: "professional",
  email,
  password: PASSWORD,
  confirmPassword: PASSWORD,
  name: "Ana Teste",
  dataNascimento: "1990-05-10",
});
const companyFull = (email = "empresa.teste@example.invalid") => ({
  userType: "company",
  email,
  password: PASSWORD,
  confirmPassword: PASSWORD,
  name: "Metalúrgica Teste Ltda",
  responsavelNome: "Carlos Teste",
  cnpj: "11.222.333/0001-81",
  responsavelCpf: "529.982.247-25",
});
const proSimple = (email = "pro.simples@example.invalid") => ({
  userType: "professional",
  email,
  password: PASSWORD,
  confirmPassword: PASSWORD,
  name: "Bruno Teste",
});
const companySimple = (email = "empresa.simples@example.invalid") => ({
  userType: "company",
  email,
  password: PASSWORD,
  confirmPassword: PASSWORD,
  name: "Usinagem Teste Ltda",
  responsavelNome: "Dora Teste",
  cnpj: "11.222.333/0001-81",
});

function welcomeCalls() {
  return h.sendEmailDetailed.mock.calls.map((c) => c[0] as { to: string; subject: string; html: string; text: string });
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  __resetWelcomeEmailGuardForTests();
  h.locale.value = "pt-BR";
  h.verificationStatus.value = "PENDING";
  h.sendEmailDetailed.mockReset().mockResolvedValue({ ok: true });
  h.getServerSession.mockReset().mockResolvedValue(null);
  h.prisma.user.findUnique.mockReset().mockResolvedValue(null);
  h.prisma.user.update.mockReset().mockResolvedValue({});
  let n = 0;
  h.prisma.user.create.mockReset().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    id: `user_${++n}`,
    email: data.email,
    name: data.name,
    role: data.role,
    createdAt: new Date(),
  }));
  h.prisma.company.create.mockReset().mockResolvedValue({});
  h.prisma.profile.create.mockReset().mockResolvedValue({});
  h.prisma.profile.upsert.mockReset().mockResolvedValue({});
  h.prisma.profile.findFirst.mockReset().mockResolvedValue(null);
  h.prisma.professional.create.mockReset().mockResolvedValue({});
  h.prisma.professional.upsert.mockReset().mockResolvedValue({});
  h.prisma.$transaction.mockReset().mockImplementation(async (fn: (tx: typeof h.prisma) => unknown) => fn(h.prisma));
});

describe.each([
  ["/api/auth/register", registerFull, proFull, companyFull],
  ["/api/auth/register-simple", registerSimple, proSimple, companySimple],
] as const)("%s — boas-vindas", (path, POST, proBody, companyBody) => {
  it("profissional: cria a conta e envia uma boas-vindas no idioma do cadastro", async () => {
    h.locale.value = "en";
    const res = await POST(req(path, proBody()));
    expect(res.status).toBe(201);
    const calls = welcomeCalls();
    expect(calls).toHaveLength(1);
    expect(calls[0].to).toBe(proBody().email);
    expect(calls[0].subject).toBe("Welcome to RecruitInd");
    expect(calls[0].html).toContain('lang="en"');
  });

  it("profissional: falha no SMTP não cancela o cadastro", async () => {
    h.sendEmailDetailed.mockRejectedValue(new Error("SMTP indisponível"));
    const res = await POST(req(path, proBody()));
    expect(res.status).toBe(201);
    expect((await res.json()).success).toBe(true);
    expect(h.prisma.user.create).toHaveBeenCalledTimes(1);
    expect(h.sendEmailDetailed).toHaveBeenCalledTimes(1);
  });

  it("profissional: ok:false do SMTP também mantém 201", async () => {
    h.sendEmailDetailed.mockResolvedValue({ ok: false, error: "SMTP não configurado" });
    const res = await POST(req(path, proBody()));
    expect(res.status).toBe(201);
  });

  it("empresa pendente: texto de cadastro recebido/em análise, sem aprovação", async () => {
    const res = await POST(req(path, companyBody()));
    expect(res.status).toBe(201);
    const calls = welcomeCalls();
    expect(calls).toHaveLength(1);
    expect(calls[0].to).toBe(companyBody().email);
    expect(calls[0].subject).toBe("Recebemos o cadastro da sua empresa — RecruitInd");
    expect(calls[0].html).toContain("em análise");
    expect(`${calls[0].subject}${calls[0].html}${calls[0].text}`).not.toMatch(/aprovad|verificad|pronta para uso/i);
  });

  it("empresa: idioma do cadastro (de)", async () => {
    h.locale.value = "de";
    const res = await POST(req(path, companyBody()));
    expect(res.status).toBe(201);
    expect(welcomeCalls()[0].subject).toContain("Registrierung");
    expect(welcomeCalls()[0].html).toContain('lang="de"');
  });

  it("empresa: falha no SMTP não cancela o cadastro", async () => {
    h.sendEmailDetailed.mockRejectedValue(new Error("timeout"));
    const res = await POST(req(path, companyBody()));
    expect(res.status).toBe(201);
    expect(h.prisma.company.create).toHaveBeenCalledTimes(1);
  });

  it("e-mail já cadastrado (re-submit): 409 e nenhuma boas-vindas", async () => {
    h.prisma.user.findUnique.mockResolvedValue({
      id: "existente",
      email: proBody().email,
      role: "PROFESSIONAL",
      passwordHash: "hash",
      countryCode: "BR",
    });
    const res = await POST(req(path, proBody()));
    expect(res.status).toBe(409);
    expect(h.sendEmailDetailed).not.toHaveBeenCalled();
  });

  it("validação falha: nada é criado nem enviado", async () => {
    const res = await POST(req(path, { ...proBody(), confirmPassword: "Outra#Senha2026" }));
    expect(res.status).toBe(400);
    expect(h.sendEmailDetailed).not.toHaveBeenCalled();
  });
});

describe("/api/auth/register — complemento de perfil existente", () => {
  it("mesmo usuário logado completando o perfil (completedExisting) não recebe nova boas-vindas", async () => {
    const email = "pro.existente@example.invalid";
    h.prisma.user.findUnique.mockResolvedValue({
      id: "existente",
      email,
      role: "PROFESSIONAL",
      passwordHash: "hash",
      countryCode: "BR",
    });
    h.getServerSession.mockResolvedValue({ user: { email } });
    const res = await registerFull(req("/api/auth/register", proFull(email)));
    expect(res.status).toBe(200);
    expect((await res.json()).completedExisting).toBe(true);
    expect(h.sendEmailDetailed).not.toHaveBeenCalled();
  });

  it("falha ao criar o Profile no cadastro completo: conta criada, sem boas-vindas de perfil inexistente", async () => {
    h.prisma.profile.create.mockRejectedValue(new Error("db"));
    const res = await registerFull(req("/api/auth/register", proFull()));
    expect(res.status).toBe(201);
    expect(h.sendEmailDetailed).not.toHaveBeenCalled();
  });
});
