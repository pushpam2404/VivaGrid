'use client';

import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Button, ErrorNote } from '@/components/ui';
import type { ErrorLike } from '@/components/ui';
import type { MySlot } from '@/lib/api/types';
import { formatIstDay, formatIstDayKey, formatIstTime } from '@/lib/time';
import styles from './private.module.css';

export interface AvailabilityEditorProps {
  slots: Array<MySlot>;
  writable: boolean;
  submittedAt: string | null;
  saving: boolean;
  primarySave?: boolean;
  error: ErrorLike | null;
  onSave: (slotIds: Array<number>) => Promise<void>;
}

function setsEqual(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const id of a) {
    if (!b.has(id)) {
      return false;
    }
  }
  return true;
}

export function AvailabilityEditor({
  slots,
  writable,
  submittedAt,
  saving,
  primarySave = false,
  error,
  onSave,
}: AvailabilityEditorProps) {
  const initialOpen = useMemo(
    () => new Set(slots.filter((slot) => slot.open).map((slot) => slot.id)),
    [slots],
  );
  const [selected, setSelected] = useState<Set<number>>(() => new Set(initialOpen));

  const dayGroups = useMemo(() => {
    const map = new Map<string, { label: string; items: Array<MySlot> }>();
    for (const slot of slots) {
      const key = formatIstDayKey(slot.start_at);
      const existing = map.get(key);
      if (existing) {
        existing.items.push(slot);
      } else {
        map.set(key, { label: formatIstDay(slot.start_at), items: [slot] });
      }
    }
    return Array.from(map.entries());
  }, [slots]);

  const isDirty = !setsEqual(selected, initialOpen);

  function toggleSlot(slotId: number) {
    if (!writable || saving) {
      return;
    }
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(slotId)) {
        next.delete(slotId);
      } else {
        next.add(slotId);
      }
      return next;
    });
  }

  return (
    <section className={styles.section} aria-labelledby="availability-heading">
      <h2 className={styles.sectionTitle} id="availability-heading">
        Your availability
      </h2>

      {!writable ? (
        <p className={styles.sectionSubtitle}>
          Availability is closed. Ask the coordinator if you need to change a time.
        </p>
      ) : !submittedAt ? (
        <p className={styles.sectionSubtitle}>
          Tap every time you can attend, then save.
        </p>
      ) : (
        <p className={styles.sectionSubtitle}>
          Tap any time to switch whether you can attend, then save.
        </p>
      )}

      {slots.length === 0 ? (
        <p className={styles.stateText}>This round does not have any slots yet.</p>
      ) : (
        <>
          <div className={styles.availabilityLegend} aria-label="Availability key">
            <span className={styles.legendItem}>
              <span className={styles.legendSwatchOpen} aria-hidden="true">
                <Check size={12} strokeWidth={2.4} />
              </span>
              <span>Available</span>
            </span>
            <span className={styles.legendItem}>
              <span className={styles.legendSwatchClosed} aria-hidden="true" />
              <span>Not available</span>
            </span>
          </div>

          <div className={styles.availabilityGroups}>
            {dayGroups.map(([dayKey, group]) => (
              <div key={dayKey} className={styles.availabilityDay}>
                <span className={styles.availabilityDayLabel}>{group.label}</span>
                <div className={styles.slotGrid}>
                  {group.items.map((slot) => {
                    const open = selected.has(slot.id);
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        className={[
                          styles.slotButton,
                          open ? styles.slotButtonOpen : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        aria-pressed={open}
                        aria-label={`${group.label}, ${formatIstTime(slot.start_at)}, ${open ? 'available' : 'not available'}`}
                        disabled={!writable || saving}
                        onClick={() => toggleSlot(slot.id)}
                      >
                        {open ? <Check size={14} strokeWidth={2.4} aria-hidden="true" /> : null}
                        <span>{formatIstTime(slot.start_at)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {error ? (
        <div className={styles.errorSpacer}>
          <ErrorNote error={error} />
        </div>
      ) : null}

      {writable && slots.length > 0 ? (
        <div className={styles.saveBar}>
          <Button
            variant={primarySave && (isDirty || submittedAt === null) ? 'primary' : 'secondary'}
            size="large"
            busy={saving}
            disabled={!isDirty && submittedAt !== null}
            onClick={() => {
              void onSave(Array.from(selected));
            }}
          >
            {saving ? 'Saving availability' : 'Save availability'}
          </Button>
          {isDirty ? (
            <Button
              variant="quiet"
              disabled={saving}
              onClick={() => setSelected(new Set(initialOpen))}
            >
              Discard changes
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
