'use client';

import { useEffect, useState } from 'react';
import { Button, Dialog, ErrorNote, Waiting } from '@/components/ui';
import { api } from '@/lib/api/client';
import type { Availability, AvailabilityIn, Slot } from '@/lib/api/types';
import { AvailabilityGrid } from './AvailabilityGrid';
import { toErrorLike } from './helpers';
import type { PersonRef } from './status';
import styles from './availability.module.css';

interface AvailabilityDialogProps {
  roundId: string;
  target: PersonRef;
  slots: Array<Slot>;
  /** Who else still has no times, so they can be filled in one after another. */
  next: PersonRef | null;
  onNext: (person: PersonRef) => void;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function AvailabilityDialog({
  roundId,
  target,
  slots,
  next,
  onNext,
  onClose,
  onSaved,
}: AvailabilityDialogProps) {
  const [saved, setSaved] = useState<Set<number> | null>(null);
  const [free, setFree] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const url = `/rounds/${roundId}/${target.kind}/${target.id}/availability`;
  const isDirty = saved !== null && saved.symmetricDifference(free).size > 0;

  useEffect(() => {
    let active = true;
    api<Availability>(url)
      .then((data) => {
        if (active) {
          setSaved(new Set(data.slot_ids));
          setFree(new Set(data.slot_ids));
        }
      })
      .catch((error_: unknown) => {
        if (active) {
          setError(error_);
        }
      });
    return () => {
      active = false;
    };
  }, [url]);

  function setSlots(ids: Array<number>, isFree: boolean) {
    setFree((current) => {
      const result = new Set(current);
      for (const id of ids) {
        if (isFree) {
          result.add(id);
        } else {
          result.delete(id);
        }
      }
      return result;
    });
  }

  async function save(then: () => void) {
    setSaving(true);
    setError(null);
    const body: AvailabilityIn = { slot_ids: [...free].sort((a, b) => a - b) };
    try {
      await api<Availability>(url, { method: 'PUT', body });
      onSaved(`Saved free times for ${target.name}.`);
      then();
    } catch (error_) {
      setError(error_);
    } finally {
      setSaving(false);
    }
  }

  const all = slots.map((slot) => slot.id);

  return (
    <Dialog
      open
      onClose={onClose}
      title={`When is ${target.name} free?`}
      footer={
        <div className={styles.footer}>
          {isDirty ? (
            <Button variant="quiet" onClick={() => setFree(new Set(saved))} disabled={saving}>
              Undo changes
            </Button>
          ) : null}
          <Button
            variant={next ? 'secondary' : 'primary'}
            busy={saving}
            disabled={!isDirty}
            onClick={() => void save(onClose)}
          >
            Save
          </Button>
          {next ? (
            <Button
              variant="primary"
              busy={saving}
              disabled={saved === null || (!isDirty && saved.size === 0)}
              onClick={() => void save(() => onNext(next))}
            >
              Save and do the next person
            </Button>
          ) : null}
        </div>
      }
    >
      <ErrorNote error={toErrorLike(error)} />
      {saved === null ? (
        error ? null : <Waiting label="Loading their times." />
      ) : slots.length === 0 ? (
        <p>This round has no viva times yet.</p>
      ) : (
        <>
          <p className={styles.hint}>
            Tap or click a time. With a mouse you can drag across several. A day or time heading
            flips its whole line.
          </p>
          <div className={styles.bar}>
            <p role="status">
              {free.size} of {slots.length} times free{isDirty ? ', not saved yet' : ''}
            </p>
            <div>
              <Button size="compact" onClick={() => setSlots(all, true)}>
                Free at every time
              </Button>{' '}
              <Button variant="quiet" size="compact" onClick={() => setSlots(all, false)}>
                Clear
              </Button>
            </div>
          </div>
          <AvailabilityGrid slots={slots} free={free} onSet={setSlots} />
        </>
      )}
    </Dialog>
  );
}
