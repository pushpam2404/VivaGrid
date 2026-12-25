'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSWRConfig } from 'swr';
import { ArrowLeft, Upload } from 'lucide-react';
import { StatusBand } from '@/components/app/StatusBand';
import { Button, Dialog, Empty, ErrorNote, Tabs, Waiting, useToast } from '@/components/ui';
import { api } from '@/lib/api/client';
import {
  apiKeys,
  useExaminers,
  useRooms,
  useRound,
  useStudents,
  useTimetables,
} from '@/lib/api/hooks';
import type { Examiner, Student } from '@/lib/api/types';
import { AvailabilityDialog } from './AvailabilityDialog';
import { toErrorLike } from './helpers';
import type { RosterKind } from './helpers';
import { ImportDialog } from './ImportDialog';
import { LinksPanel } from './LinksPanel';
import { OpenAllDialog } from './OpenAllDialog';
import { PeopleBand } from './PeopleBand';
import { Roster } from './Roster';
import type { RosterEntry } from './Roster';
import { ExaminerDialog, RoomDialog, StudentDialog } from './RosterForms';
import { nextStep, peoplePicture, toRef, withoutTimes } from './status';
import type { PersonRef } from './status';
import styles from './people.module.css';

const ADD: Record<RosterKind, string> = {
  examiners: 'Add examiner',
  students: 'Add student',
  rooms: 'Add room',
};

/** Module level, so React calls it once, when the panel appears. */
function focusOnMount(node: HTMLElement | null) {
  node?.focus();
}

interface Editing {
  kind: RosterKind;
  id: number | null;
}

export function PeoplePage({ roundId }: { roundId: string }) {
  const { mutate: globalMutate } = useSWRConfig();
  const { push } = useToast();

  const round = useRound(roundId);
  const students = useStudents(roundId);
  const examiners = useExaminers(roundId);
  const rooms = useRooms(roundId);
  const timetables = useTimetables(roundId);

  const router = useRouter();
  const pathname = usePathname();
  // In the address, so that other screens can link straight to the panel.
  const searchParams = useSearchParams();
  const showLinks = searchParams.get('links') === '1';
  const pageRef = useRef<HTMLDivElement>(null);
  const wasLinks = useRef(showLinks);
  // Leaving the links panel removes the button that had focus, so the new heading takes it.
  useEffect(() => {
    if (wasLinks.current && !showLinks) {
      pageRef.current?.querySelector('h1')?.focus();
    }
    wasLinks.current = showLinks;
  }, [showLinks]);
  const [chosenTab, setTab] = useState<RosterKind | null>(null);
  const [search, setSearch] = useState('');
  const [showRemoved, setShowRemoved] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [timesFor, setTimesFor] = useState<PersonRef | null>(null);
  const [importOpen, setImportOpen] = useState(searchParams.get('import') === '1');
  const [openAllOpen, setOpenAllOpen] = useState(false);
  const [removing, setRemoving] = useState<PersonRef | null>(null);
  const [removingBusy, setRemovingBusy] = useState(false);

  const loadError: unknown = round.error ?? students.error ?? examiners.error ?? rooms.error;

  async function refreshAll() {
    await Promise.all([
      students.mutate(),
      examiners.mutate(),
      rooms.mutate(),
      globalMutate(apiKeys.conflicts(roundId)),
      globalMutate(apiKeys.links(roundId)),
    ]);
  }

  if (!round.data || !students.data || !examiners.data || !rooms.data) {
    return (
      <div className={styles.page}>
        {loadError ? (
          <StatusBand
            tone="broken"
            title="People and rooms didn’t load."
            detail="Nothing has changed."
            actions={
              <Button
                variant="primary"
                onClick={() => {
                  void round.mutate();
                  void refreshAll();
                }}
              >
                Try again
              </Button>
            }
          />
        ) : (
          <StatusBand title="People and rooms" />
        )}
        {loadError ? (
          <ErrorNote error={toErrorLike(loadError)} />
        ) : (
          <Waiting label="Loading people and rooms." />
        )}
      </div>
    );
  }

  const activeExaminers = examiners.data.filter((item) => item.active);
  const activeStudents = students.data.filter((item) => item.active);
  const activeRooms = rooms.data.filter((item) => item.active);
  const step = nextStep(students.data, examiners.data, rooms.data, round.data.require_subject);
  const tab: RosterKind =
    chosenTab ??
    (step.kind === 'examiners' || step.kind === 'rooms'
      ? step.kind
      : step.kind === 'times'
        ? step.people[0].kind
        : 'students');
  const silent = withoutTimes(students.data, examiners.data);
  const nextSilent =
    silent.find((person) => person.kind !== timesFor?.kind || person.id !== timesFor.id) ?? null;

  function open(kind: RosterKind, id: number | null) {
    setTab(kind);
    setActionError(null);
    setEditing({ kind, id });
  }

  function openTimes(person: PersonRef) {
    setTab(person.kind);
    setTimesFor(person);
  }

  async function handleSaved(message: string) {
    setActionError(null);
    push({ message });
    await refreshAll();
  }

  async function restore(kind: RosterKind, id: number, name: string) {
    setActionError(null);
    try {
      await api(`/rounds/${roundId}/${kind}/${id}`, { method: 'PATCH', body: { active: true } });
      push({ message: `Restored ${name}.` });
      await refreshAll();
    } catch (error_) {
      setActionError(error_);
    }
  }

  async function confirmRemove(person: PersonRef) {
    setRemovingBusy(true);
    setActionError(null);
    try {
      await api(`/rounds/${roundId}/${person.kind}/${person.id}`, { method: 'DELETE' });
      push({ message: `Removed ${person.name}.` });
      setRemoving(null);
      await refreshAll();
    } catch (error_) {
      setActionError(error_);
    } finally {
      setRemovingBusy(false);
    }
  }

  const rosters = { students: students.data, examiners: examiners.data, rooms: rooms.data };

  function askToRemove({ kind, id }: Editing) {
    const item = rosters[kind].find((entry) => entry.id === id);
    if (item) {
      setEditing(null);
      setRemoving(toRef(kind, item));
    }
  }

  function noTimes(kind: RosterKind, item: Student | Examiner) {
    return item.active && !item.submitted_at
      ? { says: 'No free times yet', fix: 'Add free times', onFix: () => openTimes(toRef(kind, item)) }
      : undefined;
  }

  function studentEntry(student: Student): RosterEntry {
    const guide = activeExaminers.find((item) => item.id === student.guide_id);
    const edit = () => open('students', student.id);
    let missing = noTimes('students', student);
    if (student.active && !guide) {
      missing = { says: 'Their guide was removed', fix: 'Choose a guide', onFix: edit };
    } else if (student.active && round.data?.require_subject && !student.subject_covered) {
      missing = { says: `No examiner covers ${student.subject}`, fix: 'Change subject', onFix: edit };
    }
    return {
      item: student,
      facts: [student.code, student.subject, guide ? `guide ${guide.name}` : ''],
      missing,
    };
  }

  const entries: Record<RosterKind, Array<RosterEntry>> = {
    students: students.data.map(studentEntry),
    examiners: examiners.data.map((examiner) => ({
      item: examiner,
      facts: [
        examiner.code,
        examiner.subjects.join(' and '),
        `up to ${examiner.daily_limit ?? round.data?.daily_limit} a day`,
      ],
      missing: noTimes('examiners', examiner),
    })),
    rooms: rooms.data.map((room) => ({ item: room, facts: [room.code] })),
  };

  const hasTimetable = Boolean(timetables.data?.length);
  // One "add" button per screen: hidden here when the band already carries it.
  const bandAdds = step.kind === tab || (step.kind === 'ready' && hasTimetable);
  const query = search.trim().toLowerCase();
  const inTab = entries[tab].filter((entry) => showRemoved || entry.item.active);
  const visible = inTab.filter((entry) =>
    `${entry.item.name} ${entry.facts.join(' ')}`.toLowerCase().includes(query),
  );
  const hasRemoved = entries[tab].some((entry) => !entry.item.active);
  const counts = [
    `${activeStudents.length} ${activeStudents.length === 1 ? 'student' : 'students'}`,
    `${activeExaminers.length} examiners`,
    `${activeRooms.length} ${activeRooms.length === 1 ? 'room' : 'rooms'}`,
  ].join(', ');

  const searchBox = (
    <input
      type="search"
      className={styles.search}
      placeholder="Find by name or code"
      aria-label="Find by name or code"
      value={search}
      onChange={(event) => setSearch(event.target.value)}
    />
  );

  return (
    <div className={styles.page} ref={pageRef}>
      {showLinks ? (
        <StatusBand
          title="Private links"
          detail="One for each student and examiner."
          actions={
            <Button onClick={() => {
                setSearch('');
                router.replace(pathname, { scroll: false });
              }}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to people
            </Button>
          }
        />
      ) : (
        <PeopleBand
          roundId={roundId}
          step={step}
          counts={counts}
          hasTimetable={hasTimetable}
          picture={peoplePicture(activeExaminers, activeStudents, activeRooms)}
          addLabel={ADD[tab]}
          onAdd={() => open(tab, null)}
          onStep={(kind) => open(kind, null)}
          onTimes={openTimes}
          onSubject={(id) => open('students', id)}
          onLinks={() => {
            setSearch('');
            router.push(`${pathname}?links=1`, { scroll: false });
          }}
        />
      )}

      <ErrorNote error={toErrorLike(loadError ?? (removing ? null : actionError))} />

      {showLinks ? (
        <section ref={focusOnMount} tabIndex={-1} aria-label="Private links" className={styles.body}>
          {searchBox}
          <LinksPanel roundId={roundId} search={search} />
        </section>
      ) : (
        <div className={styles.body}>
          <div className={styles.toolbar}>
            <Tabs
              ariaLabel="People and rooms"
              value={tab}
              onChange={(next) => {
                if (next === 'students' || next === 'examiners' || next === 'rooms') {
                  setTab(next);
                  setSearch('');
                }
              }}
              items={[
                { id: 'examiners', label: 'Examiners', count: activeExaminers.length },
                { id: 'students', label: 'Students', count: activeStudents.length },
                { id: 'rooms', label: 'Rooms', count: activeRooms.length },
              ]}
            />
            <div className={styles.toolbarRight}>
              {inTab.length > 8 || query ? searchBox : null}
              {hasRemoved ? (
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={showRemoved}
                    onChange={(event) => setShowRemoved(event.target.checked)}
                  />
                  Show removed
                </label>
              ) : null}
              <Button onClick={() => setImportOpen(true)}>
                <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
                Import CSV files
              </Button>
              {inTab.length > 0 && !bandAdds ? (
                <Button onClick={() => open(tab, null)}>{ADD[tab]}</Button>
              ) : null}
            </div>
          </div>

          {visible.length > 0 ? (
            <Roster
              kind={tab}
              entries={visible}
              onEdit={(id) => open(tab, id)}
              onTimes={(entry) => openTimes(toRef(tab, entry.item))}
              onRestore={(entry) => void restore(tab, entry.item.id, entry.item.name)}
              bulkAction={
                silent.length > 1 && !query ? (
                  <Button size="compact" onClick={() => setOpenAllOpen(true)}>
                    Mark all {silent.length} free at every time
                  </Button>
                ) : null
              }
            />
          ) : query ? (
            <Empty title={`No ${tab} match "${search.trim()}".`} description="Try another name or code." />
          ) : (
            <Empty
              title={`No ${tab} yet.`}
              description={
                tab === 'students' && activeExaminers.length === 0
                  ? 'Add examiners first. Every student needs one as their guide.'
                  : 'Add them one at a time, or import a CSV file of them all.'
              }
              actions={
                tab === 'students' && activeExaminers.length === 0 ? (
                  <Button onClick={() => setTab('examiners')}>Go to examiners</Button>
                ) : bandAdds ? null : (
                  <Button onClick={() => open(tab, null)}>{ADD[tab]}</Button>
                )
              }
            />
          )}
        </div>
      )}

      {editing?.kind === 'students' ? (
        <StudentDialog
          roundId={roundId}
          student={students.data.find((item) => item.id === editing.id) ?? null}
          activeExaminers={activeExaminers}
          onClose={() => setEditing(null)}
          onSaved={(message) => void handleSaved(message)}
          onRemove={() => askToRemove(editing)}
        />
      ) : null}
      {editing?.kind === 'examiners' ? (
        <ExaminerDialog
          roundId={roundId}
          examiner={examiners.data.find((item) => item.id === editing.id) ?? null}
          defaultDailyLimit={round.data.daily_limit}
          onClose={() => setEditing(null)}
          onSaved={(message) => void handleSaved(message)}
          onRemove={() => askToRemove(editing)}
        />
      ) : null}
      {editing?.kind === 'rooms' ? (
        <RoomDialog
          roundId={roundId}
          room={rooms.data.find((item) => item.id === editing.id) ?? null}
          onClose={() => setEditing(null)}
          onSaved={(message) => void handleSaved(message)}
          onRemove={() => askToRemove(editing)}
        />
      ) : null}

      {timesFor ? (
        <AvailabilityDialog
          key={`${timesFor.kind}-${timesFor.id}`}
          roundId={roundId}
          target={timesFor}
          slots={round.data.slots}
          next={nextSilent}
          onNext={openTimes}
          onClose={() => setTimesFor(null)}
          onSaved={(message) => void handleSaved(message)}
        />
      ) : null}

      {importOpen ? (
        <ImportDialog
          roundId={roundId}
          hasExaminers={activeExaminers.length > 0}
          onClose={() => setImportOpen(false)}
          onImported={(message) => void handleSaved(message)}
        />
      ) : null}

      {openAllOpen ? (
        <OpenAllDialog
          roundId={roundId}
          people={silent}
          onClose={() => setOpenAllOpen(false)}
          onSaved={(message) => void handleSaved(message)}
        />
      ) : null}

      {removing ? (
        <Dialog
          open
          onClose={() => setRemoving(null)}
          title="Remove from round"
          footer={
            <>
              <Button variant="quiet" onClick={() => setRemoving(null)} disabled={removingBusy}>
                Cancel
              </Button>
              <Button variant="danger" busy={removingBusy} onClick={() => void confirmRemove(removing)}>
                Remove
              </Button>
            </>
          }
        >
          <ErrorNote error={toErrorLike(actionError)} />
          <p className={styles.text}>
            Remove <strong>{removing.name}</strong> from this round? You can restore them later by
            turning on Show removed.
          </p>
        </Dialog>
      ) : null}
    </div>
  );

}
