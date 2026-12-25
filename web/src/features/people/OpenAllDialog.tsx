'use client';

import { useState } from 'react';
import { Button, Dialog, ErrorNote } from '@/components/ui';
import { api } from '@/lib/api/client';
import type { OpenAllResult } from '@/lib/api/types';
import { plural, toErrorLike } from './helpers';
import type { PersonRef } from './status';
import styles from './people.module.css';

interface OpenAllDialogProps {
  roundId: string;
  people: Array<PersonRef>;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** Fills in free times on other people's behalf, so it says whose and asks first. */
export function OpenAllDialog({ roundId, people, onClose, onSaved }: OpenAllDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const examiners = people.filter((person) => person.kind === 'examiners').length;
  const students = people.length - examiners;
  const who = [
    students ? `${students} ${plural(students, 'student')}` : '',
    examiners ? `${examiners} ${plural(examiners, 'examiner')}` : '',
  ]
    .filter(Boolean)
    .join(' and ');

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      const { opened } = await api<OpenAllResult>(`/rounds/${roundId}/availability/open-all`, {
        method: 'POST',
      });
      onSaved(`Marked ${opened} ${plural(opened, 'person', 'people')} as free at every time.`);
      onClose();
    } catch (error_) {
      setError(error_);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Count them as free at every time?"
      footer={
        <>
          <Button variant="quiet" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" busy={busy} onClick={() => void confirm()}>
            Mark {people.length} as free
          </Button>
        </>
      }
    >
      <ErrorNote error={toErrorLike(error)} />
      <p className={styles.text}>
        {who} {people.length === 1 ? 'hasn’t' : 'haven’t'} said when they’re free. This fills in
        every time for all of them. You can change anyone’s afterwards.
      </p>
    </Dialog>
  );
}
