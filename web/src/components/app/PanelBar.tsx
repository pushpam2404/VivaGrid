'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, X } from 'lucide-react';
import styles from './app.module.css';

const VIEWS = [
  { path: '/load', label: 'Examiners’ share' },
  { path: '/compare', label: 'Compare' },
  { path: '/history', label: 'Earlier timetables' },
];

/** The top edge of whatever is open beside the board: its neighbours, and the way out. */
export function PanelBar({ base, onBack }: { base: string; onBack?: () => void }) {
  const pathname = usePathname();
  const views = VIEWS.some((view) => pathname === base + view.path) ? VIEWS : [];
  return (
    <div className={styles.panelBar}>
      {onBack ? (
        <button type="button" className={styles.view} onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>
      ) : (
        <nav className={styles.views} aria-label="Timetable views">
          {views.map((view) => (
            <Link
              key={view.path}
              href={base + view.path}
              aria-current={pathname === base + view.path ? 'page' : undefined}
              className={styles.view}
            >
              {view.label}
            </Link>
          ))}
        </nav>
      )}
      <Link href={base} className={styles.view}>
        Close
        <X size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
