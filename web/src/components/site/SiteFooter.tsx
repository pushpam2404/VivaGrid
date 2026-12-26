import { WordmarkCells } from './WordmarkCells';
import styles from './site.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <p>A student project, built with Next.js, FastAPI, PostgreSQL and OR-Tools CP-SAT. All times are in IST.</p>
        <div className={styles.footerLinks}>
          <a href="https://github.com/pushpam2404/VivaGrid" target="_blank" rel="noreferrer">
            Source on GitHub
          </a>
          <a href="/api/docs">API docs</a>
        </div>
      </div>
      <WordmarkCells />
    </footer>
  );
}
