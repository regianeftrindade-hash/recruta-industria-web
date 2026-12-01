import type { MessageKey } from "@/lib/i18n/messages/pt-BR";
import type { SupportedLocale } from "@/lib/i18n/locales";

export type ForeignCatalog = Partial<Record<MessageKey, string>>;

type ForeignCatalogHooks = {
  /** Catálogo completo de um idioma ≠ pt-BR (só no servidor). */
  getCatalog(locale: SupportedLocale): ForeignCatalog | undefined;
};

type ClientForeignState = {
  locale: SupportedLocale | null;
  catalog: ForeignCatalog | null;
};

const SLOT = "__recrutaForeignCatalogs";

type RegistrySlot = {
  hooks?: ForeignCatalogHooks;
  client: ClientForeignState;
};

function slot(): RegistrySlot {
  const g = globalThis as typeof globalThis & { [SLOT]?: RegistrySlot };
  if (!g[SLOT]) {
    g[SLOT] = { client: { locale: null, catalog: null } };
  }
  return g[SLOT];
}

/** Registrado por `foreign-catalogs.server` no boot do pedido/servidor. */
export function registerForeignCatalogHooks(hooks: ForeignCatalogHooks): void {
  slot().hooks = hooks;
}

/**
 * Instala o catálogo do idioma ativo no store externo do cliente.
 * O layout servidor passa o catálogo já carregado (um idioma) via prop —
 * assim não há Suspense nem tela vazia, e os outros 10 JSON ficam fora do JS inicial.
 */
export function hydrateForeignCatalog(
  locale: SupportedLocale,
  catalog: ForeignCatalog | null | undefined,
): void {
  const client = slot().client;
  if (!catalog) {
    client.locale = locale;
    client.catalog = null;
    return;
  }
  client.locale = locale;
  client.catalog = catalog;
}

export function lookupForeignMessage(
  locale: SupportedLocale,
  key: MessageKey,
): string | undefined {
  if (typeof window !== "undefined") {
    const client = slot().client;
    if (client.locale === locale) return client.catalog?.[key];
    return undefined;
  }
  return slot().hooks?.getCatalog(locale)?.[key];
}

/** Snapshot do catálogo estrangeiro ativo no cliente (testes / debug). */
export function getHydratedForeignCatalog(): ClientForeignState {
  return slot().client;
}
