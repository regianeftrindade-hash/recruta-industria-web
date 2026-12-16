import Link from "next/link";
import type { ReactNode } from "react";
import LogoRecruta from "@/app/components/LogoRecruta";
import { t } from "@/lib/i18n/translate";
import { publicNavLabels, publicNavLinks } from "@/lib/site/public-nav-items";
import PublicNav from "./PublicNav";
import styles from "./public-pages.module.css";

export default function PublicPageShell({
  locale,
  children,
}: {
  locale: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.page}>
      <style>{`html, body { height: auto !important; min-height: 100%; }`}</style>
      <a className={styles.skip} href="#conteudo">
        {t("public.skipToContent", locale)}
      </a>
      <header className={styles.header}>
        <Link href="/" className={styles.logoLink} prefetch={false}>
          <LogoRecruta size="xs" as="div" />
        </Link>
        <PublicNav items={publicNavLinks(locale)} {...publicNavLabels(locale)} />
      </header>
      <main id="conteudo" className={styles.main}>
        {children}
      </main>
    </div>
  );
}
