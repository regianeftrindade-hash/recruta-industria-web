-- Localização estruturada da empresa (opcional).
-- Não altera `endereco` nem registros existentes; campos novos ficam NULL.
-- Tabela Prisma: "Company" (não "companies").
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "estado" TEXT;
ALTER TABLE "Company" ADD COLUMN IF NOT EXISTS "cidade" TEXT;
