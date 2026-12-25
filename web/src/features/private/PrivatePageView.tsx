'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { StatusBand } from '@/components/app/StatusBand';
import { Button, ButtonLink, ErrorNote, Waiting, useToast } from '@/components/ui';
import { ApiError, api } from '@/lib/api/client';
import type { MyBooking, MyPage } from '@/lib/api/types';
import { formatIstDateTime, formatIstDay, formatIstDayKey } from '@/lib/time';
import { AvailabilityEditor } from './AvailabilityEditor';
import { CantMakeDialog } from './CantMakeDialog';
import { latestChangedLines, latestRemovedLines } from './parseNotices';
import { PrivateBookings } from './PrivateBookings';
import { PrivateMessages } from './PrivateMessages';
import { myWeek } from './myWeek';
import styles from './private.module.css';

function subscribeHash(callback: () => void): () => void {
  window.addEventListener('hashchange', callback);
  return () => {
    window.removeEventListener('hashchange', callback);
  };
}

function getHashToken(): string {
  const hash = window.location.hash;
  return hash.startsWith('#') ? hash.slice(1).trim() : '';
}

function getServerHashToken(): string | null {
  return null;
}

function PrivateShell({
  roundName,
  children,
}: {
  roundName?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand}>
            VivaGrid
          </Link>
          {roundName ? <span className={styles.roundName}>{roundName}</span> : null}
        </div>
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>All times are IST. Bookmark this private link.</footer>
    </div>
  );
}

export function PrivatePageView() {
  const toast = useToast();
  const token = useSyncExternalStore(subscribeHash, getHashToken, getServerHashToken);
  const [data, setData] = useState<MyPage | null>(null);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [resolvedToken, setResolvedToken] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [savingAvailability, setSavingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<ApiError | null>(null);
  const [availabilityVersion, setAvailabilityVersion] = useState(0);

  const [requestTarget, setRequestTarget] = useState<MyBooking | null>(null);
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestError, setRequestError] = useState<ApiError | null>(null);

  const [copiedCalendar, setCopiedCalendar] = useState(false);
  const markedReadRef = useRef(false);

  const loadPage = useCallback((activeToken: string) => {
    let active = true;

    api<MyPage>('/my', { token: activeToken })
      .then((page) => {
        if (!active) {
          return;
        }
        setData(page);
        setLoadError(null);
        setResolvedToken(activeToken);

        const hasUnread = page.notices.some((notice) => notice.read_at === null);
        if (hasUnread && !markedReadRef.current) {
          markedReadRef.current = true;
          void api<void>('/my/notices/read', { method: 'POST', token: activeToken }).catch(() => {
            markedReadRef.current = false;
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setData(null);
        if (error instanceof ApiError) {
          setLoadError(error);
        } else {
          setLoadError(
            new ApiError(0, 'LOAD_FAILED', 'This page could not be loaded. Try again.'),
          );
        }
        setResolvedToken(activeToken);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }
    return loadPage(token);
  }, [token, reloadNonce, loadPage]);

  const bookingsByDay = useMemo(() => {
    if (!data) {
      return [];
    }
    const map = new Map<string, { label: string; items: Array<MyBooking> }>();
    for (const booking of data.bookings) {
      const key = formatIstDayKey(booking.start_at);
      const group = map.get(key);
      if (group) {
        group.items.push(booking);
      } else {
        map.set(key, { label: formatIstDay(booking.start_at), items: [booking] });
      }
    }
    return Array.from(map.entries());
  }, [data]);

  const openRequestSlotIds = useMemo(() => {
    if (!data) {
      return new Set<number>();
    }
    return new Set(
      data.requests.filter((req) => req.status === 'open').map((req) => req.slot_id),
    );
  }, [data]);

  const slotLabelById = useMemo(() => {
    const map = new Map<number, string>();
    if (!data) {
      return map;
    }
    for (const slot of data.slots) {
      map.set(slot.id, formatIstDateTime(slot.start_at));
    }
    return map;
  }, [data]);

  const latestChanges = useMemo(
    () => (data ? latestChangedLines(data.notices) : []),
    [data],
  );
  const latestRemoved = useMemo(
    () => (data ? latestRemovedLines(data.notices) : []),
    [data],
  );

  async function handleCopyCalendar() {
    if (!data) {
      return;
    }
    try {
      await navigator.clipboard.writeText(data.calendar_url);
      setCopiedCalendar(true);
      toast.push({ message: 'Calendar link copied.' });
      window.setTimeout(() => setCopiedCalendar(false), 2500);
    } catch {
      toast.push({
        message: 'The link could not be copied. Copy it from your browser instead.',
        tone: 'correction',
      });
    }
  }

  async function handleSaveAvailability(slotIds: Array<number>) {
    if (!token) {
      return;
    }
    setSavingAvailability(true);
    setAvailabilityError(null);
    try {
      const updated = await api<MyPage>('/my/availability', {
        method: 'PUT',
        token,
        body: { slot_ids: slotIds },
      });
      setData(updated);
      setAvailabilityVersion((value) => value + 1);
      toast.push({ message: 'Availability saved.' });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setAvailabilityError(error);
      } else {
        setAvailabilityError(
          new ApiError(0, 'SAVE_FAILED', 'Your availability could not be saved. Try again.'),
        );
      }
    } finally {
      setSavingAvailability(false);
    }
  }

  async function handleSendRequest(slotId: number, reason: string) {
    if (!token) {
      return;
    }
    setSendingRequest(true);
    setRequestError(null);
    try {
      await api('/my/requests', {
        method: 'POST',
        token,
        body: { slot_id: slotId, reason },
      });
      const refreshed = await api<MyPage>('/my', { token });
      setData(refreshed);
      setAvailabilityVersion((value) => value + 1);
      setRequestTarget(null);
      toast.push({ message: 'Request sent to the coordinator.' });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setRequestError(error);
      } else {
        setRequestError(
          new ApiError(0, 'REQUEST_FAILED', 'Your request could not be sent. Try again.'),
        );
      }
    } finally {
      setSendingRequest(false);
    }
  }

  const loading = token === null || (token !== '' && resolvedToken !== token);

  if (loading) {
    return (
      <PrivateShell>
        <StatusBand title="Loading your page." detail="One moment." />
        <div className={styles.stateBlock}>
          <Waiting label="Loading your viva details." />
        </div>
      </PrivateShell>
    );
  }

  if (token === '' || loadError?.status === 401) {
    return (
      <PrivateShell>
        <StatusBand
          tone="broken"
          title="This link no longer works."
          detail="Ask the coordinator for a new private link."
          actions={<ButtonLink href="/">Go to VivaGrid</ButtonLink>}
        />
        <div className={styles.stateBlock}>
          <p className={styles.stateText}>
            Private links stop working if the coordinator replaces them or the round is
            removed. Ask them to send your current link.
          </p>
        </div>
      </PrivateShell>
    );
  }

  if (loadError?.status === 404) {
    return (
      <PrivateShell>
        <StatusBand
          title="This demo has ended."
          detail="Demos last 24 hours."
          actions={<ButtonLink href="/">Go to VivaGrid</ButtonLink>}
        />
        <div className={styles.stateBlock}>
          <p className={styles.stateText}>
            Start a new demo from the home page if you want to explore again.
          </p>
        </div>
      </PrivateShell>
    );
  }

  if (loadError || !data) {
    return (
      <PrivateShell>
        <StatusBand
          tone="broken"
          title="Couldn’t load your page."
          detail="Try again in a moment."
          actions={
            <Button
              variant="primary"
              onClick={() => {
                setResolvedToken(null);
                setReloadNonce((n) => n + 1);
              }}
            >
              Try again
            </Button>
          }
        />
        <div className={styles.stateBlock}>
          <ErrorNote error={loadError ?? { message: 'This page could not be loaded.' }} />
        </div>
      </PrivateShell>
    );
  }

  const isStudent = data.kind === 'student';
  const hasBookings = data.bookings.length > 0;
  const hasChanges = latestChanges.length > 0;
  const hasRemoved = !hasBookings && latestRemoved.length > 0;

  const bandTone: 'calm' | 'changes' = hasChanges || hasRemoved ? 'changes' : 'calm';
  const bandTitle = hasChanges
    ? isStudent
      ? 'Your viva changed.'
      : latestChanges.length === 1
        ? '1 viva changed.'
        : `${latestChanges.length} vivas changed.`
    : hasRemoved
      ? isStudent
        ? 'Your viva is off the timetable.'
        : 'A viva was removed.'
      : hasBookings
        ? isStudent
          ? 'Your viva is set.'
          : data.bookings.length === 1
            ? '1 viva scheduled.'
            : `${data.bookings.length} vivas scheduled.`
        : 'No viva scheduled yet.';
  const bandDetail = hasChanges
    ? 'Check the new time and room below.'
    : hasRemoved
      ? 'The coordinator will share a new time.'
      : !hasBookings && data.writable && !data.submitted_at
        ? 'Save when you are free below.'
        : data.name;

  return (
    <PrivateShell roundName={data.round_name}>
      <StatusBand picture={myWeek(data)} tone={bandTone} title={bandTitle} detail={bandDetail} />

      <div className={styles.stack}>
        <div className={styles.booking}>
          <PrivateBookings
            isStudent={isStudent}
            personName={data.name}
            bookings={data.bookings}
            bookingsByDay={bookingsByDay}
            latestChanges={latestChanges}
            latestRemoved={latestRemoved}
            openRequestSlotIds={openRequestSlotIds}
            calendarUrl={data.calendar_url}
            copiedCalendar={copiedCalendar}
            onCopyCalendar={() => {
              void handleCopyCalendar();
            }}
            onCantMake={(booking) => {
              setRequestError(null);
              setRequestTarget(booking);
            }}
          />
        </div>

        <div className={styles.aside}>
          <PrivateMessages
            notices={data.notices}
            requests={data.requests}
            slotLabelById={slotLabelById}
          />
        </div>

        <div className={styles.wide}>
          <AvailabilityEditor
            key={availabilityVersion}
            slots={data.slots}
            writable={data.writable}
            submittedAt={data.submitted_at}
            saving={savingAvailability}
            primarySave={!hasBookings}
            error={availabilityError}
            onSave={handleSaveAvailability}
          />
        </div>
      </div>

      <CantMakeDialog
        booking={requestTarget}
        busy={sendingRequest}
        error={requestError}
        onClose={() => {
          setRequestTarget(null);
          setRequestError(null);
        }}
        onSubmit={handleSendRequest}
      />
    </PrivateShell>
  );
}
