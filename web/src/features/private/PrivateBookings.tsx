'use client';

import { Button, Chip } from '@/components/ui';
import { VivaBlockFace } from '@/components/ui/VivaBlock';
import type { MyBooking } from '@/lib/api/types';
import { formatIstDay, formatIstTime } from '@/lib/time';
import type { ChangedNoticeLine, RemovedNoticeLine } from './parseNotices';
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

interface HeroBookingBlockProps {
  booking: MyBooking;
  withText: string;
  changed?: ChangedNoticeLine | null;
}

function HeroBookingBlock({ booking, withText, changed = null }: HeroBookingBlockProps) {
  const nowSummary = `${formatIstDay(booking.start_at)}, ${formatIstTime(booking.start_at)} to ${formatIstTime(booking.end_at)}, ${booking.room_name}`;

  return (
    <div className={styles.heroBlockGroup}>
      <div className={`${styles.heroBlock} ${changed ? styles.heroBlockMoved : ''}`}>
        <span className={styles.heroBlockShadow} aria-hidden="true" />
        <div className={styles.heroBlockBody}>
          <div className={styles.heroBlockFace}>
            <div className={styles.bigDay}>{formatIstDay(booking.start_at)}</div>
            <div className={styles.bigTime}>
              {`${formatIstTime(booking.start_at)} to ${formatIstTime(booking.end_at)} IST`}
            </div>
            <dl className={styles.bigMetaList}>
              <div className={styles.bigMetaRow}>
                <dt className={styles.metaLabel}>Where</dt>
                <dd className={styles.metaValueLarge}>{booking.room_name}</dd>
              </div>
              <div className={styles.bigMetaRow}>
                <dt className={styles.metaLabel}>With</dt>
                <dd className={styles.metaValueLarge}>{withText}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {changed ? (
        <div className={styles.traceWrap} role="region" aria-label="Previous booking">
          <div className={styles.traceConnector} aria-hidden="true" />
          <div className={styles.ghostPlace}>
            <span className={styles.ghostLabel}>Before</span>
            <span className={styles.ghostOld}>{changed.was.raw}</span>
            <span className={styles.ghostNow}>{`Now ${nowSummary}`}</span>
          </div>
        </div>
      ) : null}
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
  latestRemoved: Array<RemovedNoticeLine>;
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
  latestRemoved,
  openRequestSlotIds,
  calendarUrl,
  copiedCalendar,
  onCopyCalendar,
  onCantMake,
}: PrivateBookingsProps) {
  if (bookings.length === 0) {
    const removed = latestRemoved[0] ?? null;

    if (removed) {
      return (
        <section className={styles.heroSection} aria-labelledby="viva-heading">
          <h2 className="sr-only" id="viva-heading">
            {isStudent ? 'Your viva' : 'Your vivas'}
          </h2>
          <div className={styles.ghostPlace}>
            <span className={styles.ghostLabel}>Off the timetable</span>
            <span className={styles.ghostOld}>
              {removed.subject ? `${removed.subject} on ${removed.was}` : removed.was}
            </span>
            <span className={styles.emptySocketText}>
              The coordinator will send a message when a new time is published.
            </span>
          </div>
        </section>
      );
    }

    return (
      <section className={styles.heroSection} aria-labelledby="viva-heading">
        <h2 className="sr-only" id="viva-heading">
          {isStudent ? 'Your viva' : 'Your vivas'}
        </h2>
        <div className={styles.emptySocket}>
          <p className={styles.emptySocketTitle}>
            {isStudent ? 'No slot yet' : 'No vivas scheduled yet'}
          </p>
          <p className={styles.emptySocketText}>
            {isStudent
              ? 'Your viva has not been published yet. Make sure your availability below is saved.'
              : 'No vivas are assigned to you in the published timetable yet.'}
          </p>
        </div>
      </section>
    );
  }

  const firstBooking = bookings[0];
  if (!firstBooking) {
    return null;
  }

  if (isStudent) {
    const studentChange = latestChanges[0] ?? null;
    const examinersText = firstBooking.examiner_names.join(', ') || 'Examiners to be listed';

    return (
      <section className={styles.heroSection} aria-labelledby="viva-heading">
        <h2 className="sr-only" id="viva-heading">
          Your viva
        </h2>

        <HeroBookingBlock
          booking={firstBooking}
          withText={examinersText}
          changed={studentChange}
        />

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

  const changedByStudent = new Map<string, ChangedNoticeLine>();
  for (const change of latestChanges) {
    if (change.subject) {
      changedByStudent.set(change.subject, change);
    }
  }

  const firstOthers = firstBooking.examiner_names.filter((name) => name !== personName);
  const firstWithText =
    firstOthers.length > 0
      ? `${firstBooking.student_name} and ${firstOthers.join(', ')}`
      : firstBooking.student_name;
  const firstChange = changedByStudent.get(firstBooking.student_name) ?? null;
  const otherChanges = latestChanges.filter(
    (change) => !firstChange || change !== firstChange,
  );

  return (
    <>
      <section className={styles.heroSection} aria-labelledby="next-viva-heading">
        <p className={styles.firstLookLabel} id="next-viva-heading">
          {bookings.length === 1 ? 'Your viva' : 'First viva'}
        </p>

        <HeroBookingBlock
          booking={firstBooking}
          withText={firstWithText}
          changed={firstChange}
        />

        <CalendarActions
          calendarUrl={calendarUrl}
          hasBookings={bookings.length > 0}
          copied={copiedCalendar}
          primary
          onCopy={onCopyCalendar}
        />
      </section>

      {otherChanges.length > 0 ? (
        <section className={styles.section} aria-labelledby="changes-heading">
          <h2 className={styles.sectionTitle} id="changes-heading">
            Other changes
          </h2>
          {otherChanges.map((change, index) => (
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
                const changed = changedByStudent.get(booking.student_name) ?? null;
                const slotDetail = `${formatIstTime(booking.start_at)} to ${formatIstTime(booking.end_at)} · ${booking.room_name}`;
                const note = changed
                  ? `was ${changed.was.when}`
                  : otherExaminers.length > 0
                    ? `With ${otherExaminers.join(', ')}`
                    : undefined;

                return (
                  <li
                    key={`${booking.slot_id}-${booking.student_name}`}
                    className={styles.bookingRow}
                  >
                    <div className={styles.bookingBlockSlot}>
                      <VivaBlockFace
                        state={changed ? 'moved' : 'still'}
                        name={booking.student_name}
                        detail={slotDetail}
                        note={note}
                      />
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
