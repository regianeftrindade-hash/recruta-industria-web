import { describe, expect, it } from "vitest";
import { getAdminEmails, isAdminUser } from "@/lib/auth/admin-auth";

describe("admin accounts guards", () => {
  it("inclui admin@recruitind.com e mantém administradores atuais", () => {
    const emails = getAdminEmails();
    expect(emails).toContain("admin@recruitind.com");
    expect(emails).toContain("admin@recrutaindustria.com");
    expect(emails).toContain("recrutaindustria26@gmail.com");
    expect(isAdminUser("admin@recruitind.com")).toBe(true);
    expect(isAdminUser("admin@recrutaindustria.com")).toBe(true);
    expect(isAdminUser("usuario.comum@gmail.com")).toBe(false);
  });
});
