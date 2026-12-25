'use client';

import { Button, Chip } from '@/components/ui';
import type { MyBooking } from '@/lib/api/types';
import { formatIstDay, formatIstTime } from '@/lib/time';
import type { ChangedNoticeLine } from './parseNotices';
import styles from './private.module.css';

function calendarPath(calendarUrl: string): string {
  const url = new URL(calendarUrl, 'http://calendar.local');
  return `${url.pathname}${url.search}`;
}

export interface CalendarActionsProps {
  calendarUrl: string;
  hasBookings: boolean;
  copied: boolean;
  primary: boolean;
  onCopy: () => void;
}

export function CalendarActions({
  calendarUrl,
  hasBookings,
  copied,
  primary,
  onCopy,
}: CalendarActionsProps) {
  return (
    <div className={styles.actionsGroup}>
      <div className={styles.primaryActions}>
        <Button
          variant={primary ? 'primary' : 'secondary'}
          size="large"
          className={primary ? styles.calendarButtonPrimary : undefined}
          onClick={onCopy}
        >
          {copied ? 'Calendar link copied' : 'Copy calendar link'}
        </Button>
        {hasBookings ? (
          <a
            className={styles.secondaryLink}
            href={calendarPath(calendarUrl)}
            download="my-vivas.ics"
          >
            Download .ics
          </a>
        ) : null}
      </div>
      <p className={styles.calendarNote}>
        Paste the link into your calendar app so changes follow automatically. The
        downloaded file stays as it is today.
      </p>
    </div>
  );
}

export interface ChangeComparisonProps {
  change: ChangedNoticeLine;
  heading?: string;
}

export function ChangeComparison({ change, heading }: ChangeComparisonProps) {
  return (
    <div className={styles.changeStrip} role="region" aria-label="What changed">
      {heading ? <p className={styles.changeStripTitle}>{heading}</p> : null}
      <div className={styles.diffGrid}>
        <span className={styles.diffLabel}>Before</span>
        <span className={styles.diffOld}>{change.was.raw}</span>
        <span className={styles.diffLabel}>Now</span>
        <span className={styles.diffNew}>{change.now.raw}</span>
      </div>
    </div>
  );
}

export interface PrivateBookingsProps {
  isStudent: boolean;
  personName: string;
  bookings: Array<MyBooking>;
  bookingsByDay: Array<[string, { label: string; items: Array<MyBooking> }]>;
  latestChanges: Array<ChangedNoticeLine>;
  openRequestSlotIds: Set<number>;
  calendarUrl: string;
  copiedCalendar: boolean;
  onCopyCalendar: () => void;
  onCantMake: (booking: MyBooking) => void;
}

export function PrivateBookings({
  isStudent,
  personName,
  bookings,
  bookingsByDay,
  latestChanges,
  openRequestSlotIds,
  calendarUrl,
  copiedCalendar,
  onCopyCalendar,
  onCantMake,
}: PrivateBookingsProps) {
  if (bookings.length === 0) {
    return (
      <section className={styles.heroSection} aria-labelledby="viva-heading">
        <h2 className={styles.sectionTitle} id="viva-heading">
          {isStudent ? 'Your viva' : 'Your vivas'}
        </h2>
        <p className={styles.stateText}>
          {isStudent
            ? 'Your viva has not been published yet. Make sure your availability below is saved.'
            : 'No vivas are assigned to you in the published timetable yet.'}
        </p>
      </section>
    );
  }

  const firstBooking = bookings[0];
  if (!firstBooking) {
    return null;
  }

  if (isStudent) {
    const studentChange = latestChanges[0] ?? null;

    return (
      <section className={styles.heroSection} aria-labelledby="viva-heading">
        <h2 className="sr-only" id="viva-heading">
          Your viva
        </h2>

        <div className={styles.bigBlock}>
          <div className={styles.bigDay}>{formatIstDay(firstBooking.start_at)}</div>
          <div className={styles.bigTime}>
            {`${formatIstTime(firstBooking.start_at)} to ${formatIstTime(firstBooking.end_at)} IST`}
          </div>

          <dl className={styles.bigMetaList}>
            <div className={styles.bigMetaRow}>
              <dt className={styles.metaLabel}>Where</dt>
              <dd className={styles.metaValueLarge}>{firstBooking.room_name}</dd>
            </div>
            <div className={styles.bigMetaRow}>
              <dt className={styles.metaLabel}>With</dt>
              <dd className={styles.metaValueLarge}>
                {firstBooking.examiner_names.join(', ') || 'Examiners to be listed'}
              </dd>
            </div>
          </dl>
        </div>

        {studentChange ? (
          <ChangeComparison change={studentChange} heading="What changed" />
        ) : null}

        <CalendarActions
          calendarUrl={calendarUrl}
          hasBookings={bookings.length > 0}
          copied={copiedCalendar}
          primary
          onCopy={onCopyCalendar}
        />

        <div className={styles.requestStatusRow}>
          {openRequestSlotIds.has(firstBooking.slot_id) ? (
            <Chip tone="marked">You told the coordinator you can&apos;t make this</Chip>
          ) : (
            <Button variant="secondary" onClick={() => onCantMake(firstBooking)}>
              I can&apos;t make this
            </Button>
          )}
        </div>
      </section>
    );
  }

  const firstOthers = firstBooking.examiner_names.filter((name) => name !== personName);

  return (
    <>
      <section className={styles.heroSection} aria-labelledby="next-viva-heading">
        <p className={styles.firstLookLabel} id="next-viva-heading">
          {bookings.length === 1 ? 'Your viva' : 'First viva'}
        </p>

        <div className={styles.bigBlock}>
          <div className={styles.bigDay}>{formatIstDay(firstBooking.start_at)}</div>
          <div className={styles.bigTime}>
            {`${formatIstTime(firstBooking.start_at)} to ${formatIstTime(firstBooking.end_at)} IST`}
          </div>

          <dl className={styles.bigMetaList}>
            <div className={styles.bigMetaRow}>
              <dt className={styles.metaLabel}>Where</dt>
              <dd className={styles.metaValueLarge}>{firstBooking.room_name}</dd>
            </div>
            <div className={styles.bigMetaRow}>
              <dt className={styles.metaLabel}>With</dt>
              <dd className={styles.metaValueLarge}>
                {firstOthers.length > 0
                  ? `${firstBooking.student_name} and ${firstOthers.join(', ')}`
                  : firstBooking.student_name}
              </dd>
            </div>
          </dl>
        </div>

        <CalendarActions
          calendarUrl={calendarUrl}
          hasBookings={bookings.length > 0}
          copied={copiedCalendar}
          primary
          onCopy={onCopyCalendar}
        />
      </section>

      {latestChanges.length > 0 ? (
        <section className={styles.section} aria-labelledby="changes-heading">
          <h2 className={styles.sectionTitle} id="changes-heading">
            What changed
          </h2>
          {latestChanges.map((change, index) => (
            <ChangeComparison
              key={`${change.subject ?? 'viva'}-${index}`}
              change={change}
              heading={change.subject ?? undefined}
            />
          ))}
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="all-vivas-heading">
        <h2 className={styles.sectionTitle} id="all-vivas-heading">
          {bookings.length === 1 ? 'Your schedule' : `All ${bookings.length} vivas`}
        </h2>

        {bookingsByDay.map(([dayKey, group]) => (
          <div key={dayKey} className={styles.dayGroup}>
            <h3 className={styles.dayHeading}>{group.label}</h3>
            <ul className={styles.bookingList}>
              {group.items.map((booking) => {
                const otherExaminers = booking.examiner_names.filter(
                  (name) => name !== personName,
                );
                return (
                  <li
                    key={`${booking.slot_id}-${booking.student_name}`}
                    className={styles.bookingRow}
                  >
                    <div className={styles.bookingRowMain}>
                      <div className={styles.bookingRowTop}>
                        <span className={styles.bookingTime}>
                          {`${formatIstTime(booking.start_at)} to ${formatIstTime(booking.end_at)}`}
                        </span>
                        <span className={styles.bookingRoom}>{booking.room_name}</span>
                      </div>
                      <span className={styles.bookingPerson}>{booking.student_name}</span>
                      {otherExaminers.length > 0 ? (
                        <span className={styles.bookingMeta}>
                          {`With ${otherExaminers.join(', ')}`}
                        </span>
                      ) : null}
                    </div>
                    <div className={styles.bookingAction}>
                      {openRequestSlotIds.has(booking.slot_id) ? (
                        <Chip tone="marked">Request sent</Chip>
                      ) : (
                        <Button
                          variant="secondary"
                          size="compact"
                          onClick={() => onCantMake(booking)}
                        >
                          I can&apos;t make this
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}
