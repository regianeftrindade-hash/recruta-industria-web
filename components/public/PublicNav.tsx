"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./public-nav.module.css";

export type PublicNavLink = {
  href: string;
  label: string;
  cta?: boolean;
};

type Props = {
  items: PublicNavLink[];
  ariaLabel: string;
  menuLabel: string;
  openLabel: string;
  closeLabel: string;
  /** `home` fica no topo da home; `bar` fica no cabeçalho das páginas públicas. */
  variant?: "home" | "bar";
};

export default function PublicNav({
  items,
  ariaLabel,
  menuLabel,
  openLabel,
  closeLabel,
  variant = "bar",
}: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = `public-nav-${variant}`;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav
      aria-label={ariaLabel}
      className={`${styles.nav} ${variant === "home" ? styles.navHome : ""}`}
      data-open={open ? "true" : "false"}
    >
      <button
        ref={buttonRef}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.toggleIcon} aria-hidden>
          <span />
          <span />
          <span />
        </span>
        <span className={styles.toggleText}>{menuLabel}</span>
      </button>

      <ul id={panelId} className={styles.list}>
        {items.map((item) => {
          const active =
            item.href !== "/login" && (pathname === item.href || pathname?.startsWith(`${item.href}/`));
          return (
            <li key={item.href} className={styles.item}>
              <Link
                href={item.href}
                prefetch={false}
                className={`${styles.link} ${item.cta ? styles.linkCta : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
