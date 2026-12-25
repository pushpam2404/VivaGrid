import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './appFrame.module.css';

export interface AppFrameProps {
  brandHref?: string;
  context?: ReactNode;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function AppFrame({
  brandHref = '/',
  context,
  headerAction,
  children,
}: AppFrameProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.left}>
            <Link href={brandHref} className={styles.brand}>
              VivaGrid
            </Link>
            {context ? <span className={styles.context}>{context}</span> : null}
          </div>
          {headerAction ? <div className={styles.right}>{headerAction}</div> : null}
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <span>VivaGrid. All times IST.</span>
        <div className={styles.footerLinks}>
          <a href="/api/docs" className={styles.footerLink}>
            API docs
          </a>
          <a
            href="https://github.com/pushpam2404/VivaGrid"
            target="_blank"
            rel="noreferrer"
            className={styles.footerLink}
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
