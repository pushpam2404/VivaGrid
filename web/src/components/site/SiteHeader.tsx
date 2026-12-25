import Link from 'next/link';
import { DemoButton } from './DemoButton';
import styles from './site.module.css';

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.wordmark}>
        VivaGrid
      </Link>
      <div className={styles.actions}>
        <Link href="/sign-in" className={styles.signInLink}>
          Coordinator sign in
        </Link>
        <div className={styles.demo}>
          <DemoButton variant="secondary" inlineStatus />
        </div>
      </div>
    </header>
  );
}
