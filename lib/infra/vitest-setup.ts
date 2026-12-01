import { applyIsolatedTestDatabase } from "@/lib/infra/test-database";
import "@/lib/i18n/active-locale.server";

applyIsolatedTestDatabase();
