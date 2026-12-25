'use client';

import { Button, Dialog } from '@/components/ui';
import type { EmailStatus, Timetable } from '@/lib/api/types';
import styles from './timetable.module.css';

export interface PublishDialogProps {
  open: boolean;
  timetable: Timetable;
  liveNumber: number | null;
  emailStatus: EmailStatus | undefined;
  busy: boolean;
  onClose: () => void;
  onPublish: () => void;
}

export function PublishDialog({
  open,
  timetable,
  liveNumber,
  emailStatus,
  busy,
  onClose,
  onPublish,
}: PublishDialogProps) {
  const noEmailCount = emailStatus?.no_email.length ?? 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={timetable.copied_from === null ? 'Publish this timetable?' : 'Publish these changes?'}
      footer={
        <>
          <Button variant="quiet" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" busy={busy} onClick={onPublish}>
            {busy ? 'Publishing' : 'Publish'}
          </Button>
        </>
      }
    >
      <div className={styles.dialogBodyStack}>
        <p>
          {liveNumber !== null
            ? `Students and examiners will see it instead of Timetable ${liveNumber}.`
            : 'Students and examiners will see it on their own pages.'}
        </p>
        {timetable.copied_from !== null ? (
          <p className={styles.dialogMuted}>
            {timetable.moves.length}{' '}
            {timetable.moves.length === 1 ? 'booking changes' : 'bookings change'}{' '}
            compared with Timetable {timetable.copied_from}. Messages are written only for the people
            whose vivas changed. You send them afterwards.
          </p>
        ) : (
          <p className={styles.dialogMuted}>
            A message is written for every placed student and examiner. You send them afterwards.
          </p>
        )}
        {noEmailCount > 0 ? (
          <p className={styles.dialogMuted}>
            {noEmailCount}{' '}
            {noEmailCount === 1 ? 'person has' : 'people have'} no email address.
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
