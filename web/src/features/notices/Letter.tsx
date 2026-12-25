import styles from './notices.module.css';

export function Letter({ subject, name, lines }: { subject: string; name: string; lines: ReadonlyArray<string> }) {
  return (
    <div className={styles.letter}>
      <p className={styles.subject}>{subject}</p>
      <p>Hi {name},</p>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p className={styles.letterFoot}>
        Your private page: (their own link)
        <br />
        This link is only for you, so please don&apos;t forward it.
      </p>
    </div>
  );
}
