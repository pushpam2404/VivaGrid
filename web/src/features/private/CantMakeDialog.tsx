'use client';

import { useState } from 'react';
import { Button, Dialog, ErrorNote, TextareaField } from '@/components/ui';
import type { ErrorLike } from '@/components/ui';
import type { MyBooking } from '@/lib/api/types';
import { formatIstDay, formatIstTime } from '@/lib/time';
import styles from './private.module.css';

export interface CantMakeDialogProps {
  booking: MyBooking | null;
  busy: boolean;
  error: ErrorLike | null;
  onClose: () => void;
  onSubmit: (slotId: number, reason: string) => Promise<void>;
}

export function CantMakeDialog({
  booking,
  busy,
  error,
  onClose,
  onSubmit,
}: CantMakeDialogProps) {
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  function handleClose() {
    setReason('');
    setLocalError(null);
    onClose();
  }

  async function handleSubmit() {
    if (!booking) {
      return;
    }
    const trimmed = reason.trim();
    if (!trimmed) {
      setLocalError('Write a short reason so the coordinator can repair the timetable.');
      return;
    }
    setLocalError(null);
    await onSubmit(booking.slot_id, trimmed);
    setReason('');
  }

  return (
    <Dialog
      open={booking !== null}
      onClose={handleClose}
      title="I can’t make this"
      footer={
        <>
          <Button variant="quiet" onClick={handleClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            busy={busy}
            onClick={() => {
              void handleSubmit();
            }}
          >
            {busy ? 'Sending request' : 'Send request'}
          </Button>
        </>
      }
    >
      {booking ? (
        <>
          <p className={styles.dialogSlot}>
            {`${formatIstDay(booking.start_at)}, ${formatIstTime(booking.start_at)} to ${formatIstTime(booking.end_at)} IST, ${booking.room_name}`}
          </p>
          <p className={styles.dialogCopy}>
            This marks you unavailable for this slot and sends a message to the coordinator.
            Your viva stays as it is until the coordinator repairs the timetable.
          </p>
          <TextareaField
            label="Reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (localError) {
                setLocalError(null);
              }
            }}
            rows={3}
            maxLength={500}
            required
            error={localError}
            placeholder="For example: travelling out of town or another obligation"
          />
          {error ? (
            <div className={styles.errorSpacer}>
              <ErrorNote error={error} />
            </div>
          ) : null}
        </>
      ) : null}
    </Dialog>
  );
}
