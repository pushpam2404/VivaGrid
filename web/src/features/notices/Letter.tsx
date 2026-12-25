import styles from './notices.module.css';

export function Letter({ subject, text }: { subject: string; text: string }) {
  return (
    <div className={styles.letter}>
      <p className={styles.subject}>{subject}</p>
      <p className={styles.letterText}>{text}</p>
    </div>
  );
}
