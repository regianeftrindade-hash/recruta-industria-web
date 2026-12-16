import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./public-pages.module.css";

export function PageIntro({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  children?: ReactNode;
}) {
  return (
    <section className={styles.intro}>
      {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
      <h1 className={styles.h1}>{title}</h1>
      {lead ? <p className={styles.lead}>{lead}</p> : null}
      {children}
    </section>
  );
}

export function Section({
  id,
  title,
  intro,
  children,
}: {
  id?: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  const headingId = id ? `${id}-titulo` : undefined;
  return (
    <section id={id} className={styles.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.h2}>
        {title}
      </h2>
      {intro ? <p className={styles.sectionIntro}>{intro}</p> : null}
      {children}
    </section>
  );
}

export function Steps({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ol className={styles.steps}>
      {items.map((item) => (
        <li key={item.title} className={styles.step}>
          <h3 className={styles.h3}>{item.title}</h3>
          <p className={styles.text}>{item.body}</p>
        </li>
      ))}
    </ol>
  );
}

export function Cards({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ul className={styles.cards}>
      {items.map((item) => (
        <li key={item.title} className={styles.card}>
          <h3 className={styles.h3}>{item.title}</h3>
          <p className={styles.text}>{item.body}</p>
        </li>
      ))}
    </ul>
  );
}

export function Chips({ items }: { items: string[] }) {
  return (
    <ul className={styles.chips}>
      {items.map((item) => (
        <li key={item} className={styles.chip}>
          {item}
        </li>
      ))}
    </ul>
  );
}

export function PrimaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className={styles.primaryButton}>
      <span>{children}</span>
      <span aria-hidden>→</span>
    </Link>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className={styles.textLink}>
      {children}
    </Link>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return <p className={styles.badge}>{children}</p>;
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}

export function Note({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className={styles.bullets}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function LinkList({ children }: { children: ReactNode }) {
  return <ul className={styles.toc}>{children}</ul>;
}

export function FaqItem({
  question,
  children,
}: {
  question: string;
  children: ReactNode;
}) {
  return (
    <li>
      <details className={styles.faqItem}>
        <summary>{question}</summary>
        <div className={styles.faqAnswer}>{children}</div>
      </details>
    </li>
  );
}

export function FaqList({ children }: { children: ReactNode }) {
  return <ul className={styles.faqList}>{children}</ul>;
}

export function ContactCards({
  items,
}: {
  items: { title: string; body: string; email: string }[];
}) {
  return (
    <ul className={styles.cards}>
      {items.map((item) => (
        <li key={item.email} className={`${styles.card} ${styles.contactCard}`}>
          <h3 className={styles.h3}>{item.title}</h3>
          <p className={styles.text}>{item.body}</p>
          <p className={styles.text}>
            <a href={`mailto:${item.email}`}>{item.email}</a>
          </p>
        </li>
      ))}
    </ul>
  );
}
