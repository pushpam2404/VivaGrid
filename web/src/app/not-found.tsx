import Link from 'next/link';
import { StatusBand } from '@/components/app/StatusBand';
import { ButtonLink } from '@/components/ui';
import { AppFrame } from '@/features/auth/AppFrame';
import { BesideBoard } from '@/components/board/BesideBoard';
import styles from '@/features/auth/signIn.module.css';

const NOT_FOUND = [
  '.............',
  '.#.#.***.#.#.',
  '.#.#.*.*.#.#.',
  '.###.*.*.###.',
  '...#.*.*...#.',
  '...#.***...#.',
  '.............',
];

export default function NotFound() {
  return (
    <AppFrame
      headerAction={
        <Link href="/" className={styles.headerLink}>
          Home
        </Link>
      }
    >
      <StatusBand
        title="This page isn’t here."
        detail="The address may be wrong, or the link may have ended."
        actions={
          <>
            <ButtonLink href="/rounds">Go to rounds</ButtonLink>
            <Link href="/" className={styles.bandLink}>
              Go home
            </Link>
          </>
        }
      />

      <BesideBoard rows={NOT_FOUND} bleed>
        <div className={styles.statusBody}>
          <p className={styles.note}>
            If you opened a private link for a viva, ask the coordinator for a new one. Demo
            rounds delete themselves after 24 hours.
          </p>
        </div>
      </BesideBoard>
    </AppFrame>
  );
}
