import { homePitchMessagesPt } from "@/lib/i18n/messages/home-pitch.pt";
import { publicPagesMessagesPt } from "@/lib/i18n/messages/public-pages.pt";
import { surfaceMessagesBase } from "@/lib/i18n/messages/surfaces-body";

/** Textos das telas que ainda estavam fora do catálogo. O português é o da interface atual. */
export const surfaceMessages = {
  ...surfaceMessagesBase,
  // Pitch comercial por último — não deixar o body sobrescrever títulos/diffs da home.
  ...homePitchMessagesPt,
  ...publicPagesMessagesPt,
} as const;
