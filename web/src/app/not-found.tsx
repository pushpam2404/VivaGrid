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
        title="Page not found."
        detail="Check the address."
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
            If it was your private viva link, ask the coordinator for a new one. Demo rounds are deleted after 24 hours.
          </p>
        </div>
      </BesideBoard>
    </AppFrame>
  );
}
