'use client';

import { useMemo, useState } from 'react';
import { Button, ErrorNote, Waiting } from '@/components/ui';
import {
  useEmails,
  useExaminers,
  useRooms,
  useRound,
  useStudents,
  useTimetable,
  useTimetables,
} from '@/lib/api/hooks';
import type { RepairChange, Unscheduled } from '@/lib/api/types';
import { formatIstDayKey } from '@/lib/time';
import { AwayForm } from './AwayForm';
import { BoardControls, ReviewFilter } from './BoardControls';
import { ChangesTable } from './ChangesTable';
import { InspectorPanel } from './InspectorPanel';
import { MakeDialog } from './MakeDialog';
import { FirstTimetable, MissingPeople } from './BeforeTimetable';
import { MobileDayList } from './MobileDayList';
import { OptionPickerDialog } from './OptionPickerDialog';
import { PublishDialog } from './PublishDialog';
import { TimetableGrid } from './TimetableGrid';
import { TimetableStatus } from './TimetableStatus';
import { WaitingRail } from './WaitingRail';
import boardStyles from './board.module.css';
import {
  buildExaminerMap,
  buildRoomMap,
  buildSlotMap,
  buildStudentMap,
  busiestExaminer,
  extractNearMissSlotIds,
  formatHighlightSummary,
  groupSlotsByDay,
  isSlotStarted,
  countByDay,
} from './helpers';
import type { PreviewFilter } from './helpers';
import styles from './timetable.module.css';
import { useBlockTravel } from './useBlockTravel';
import { isApiErrorLike, useTimetableActions } from './useTimetableActions';

export interface TimetableWorkspaceProps {
  roundId: string;
}

export function TimetableWorkspace({ roundId }: TimetableWorkspaceProps) {
  const roundQuery = useRound(roundId);
  const studentsQuery = useStudents(roundId);
  const examinersQuery = useExaminers(roundId);
  const roomsQuery = useRooms(roundId);
  const timetablesQuery = useTimetables(roundId);
  const emailsQuery = useEmails(roundId);

  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [selectedDayKey, setSelectedDayKey] = useState('');
  const [highlight, setHighlight] = useState('everyone');
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [railOpen, setRailOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [makeOpen, setMakeOpen] = useState(false);
  const [previewFilter, setPreviewFilter] = useState<PreviewFilter>('all');
  const [nearMissStudentId, setNearMissStudentId] = useState<number | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [nowMs] = useState(() => Date.now());

  const summaries = useMemo(() => timetablesQuery.data ?? [], [timetablesQuery.data]);
  const liveSummary = summaries.find((item) => item.is_live) ?? null;

  const resolvedNumber = useMemo(() => {
    if (selectedNumber !== null && summaries.some((item) => item.number === selectedNumber)) {
      return selectedNumber;
    }
    const latestDraft = summaries.find((item) => item.status === 'draft');
    if (latestDraft) {return latestDraft.number;}
    if (liveSummary) {return liveSummary.number;}
    return summaries[0]?.number ?? null;
  }, [selectedNumber, summaries, liveSummary]);

  const timetableQuery = useTimetable(roundId, resolvedNumber);
  const timetable = timetableQuery.data;

  const round = roundQuery.data;
  const studentsList = useMemo(() => studentsQuery.data ?? [], [studentsQuery.data]);
  const examinersList = useMemo(() => examinersQuery.data ?? [], [examinersQuery.data]);
  const roomsList = useMemo(() => roomsQuery.data ?? [], [roomsQuery.data]);

  const activeStudents = useMemo(() => studentsList.filter((s) => s.active), [studentsList]);
  const activeExaminers = useMemo(() => examinersList.filter((e) => e.active), [examinersList]);
  const activeRooms = useMemo(() => roomsList.filter((r) => r.active), [roomsList]);

  const studentsMap = useMemo(() => buildStudentMap(studentsList), [studentsList]);
  const examinersMap = useMemo(() => buildExaminerMap(examinersList), [examinersList]);
  const roomsMap = useMemo(() => buildRoomMap(roomsList), [roomsList]);
  const slotsMap = useMemo(() => buildSlotMap(round?.slots ?? []), [round?.slots]);
  const days = useMemo(() => groupSlotsByDay(round?.slots ?? []), [round?.slots]);

  const bookingsByDay = useMemo(
    () => countByDay(timetable?.bookings ?? [], slotsMap),
    [slotsMap, timetable?.bookings],
  );

  const people = useMemo(
    () => ({ students: studentsMap, examiners: examinersMap, rooms: roomsMap, slots: slotsMap }),
    [studentsMap, examinersMap, roomsMap, slotsMap],
  );
  const firstBusyDay = days.find((day) => (bookingsByDay.get(day.key) ?? 0) > 0);
  const currentDay = days.find((d) => d.key === selectedDayKey) ?? firstBusyDay ?? days[0];
  const dayKey = currentDay?.key ?? '';

  const { areaRef, layerRef, expectChange } = useBlockTravel(timetable, slotsMap);

  const actions = useTimetableActions({
    roundId,
    timetable,
    resolvedNumber,
    liveSummary,
    activeStudentsCount: activeStudents.length,
    studentsMap,
    onSelectNumber: (number) => {
      setSelectedNumber(number);
      setSelectedDayKey(dayKey);
      setPreviewFilter('all');
    },
    onBeforeChange: expectChange,
    onClearSelection: () => setSelectedStudentId(null),
    onAnnounce: setLiveAnnouncement,
  });

  function handleToggleNearMiss(item: Unscheduled) {
    setNearMissStudentId((prev) => (prev === item.student_id ? null : item.student_id));
  }

  const nearMissSlots = useMemo(() => {
    if (!timetable || nearMissStudentId === null) {return new Set<number>();}
    const item = timetable.unscheduled.find((u) => u.student_id === nearMissStudentId);
    return item ? extractNearMissSlotIds(item) : new Set<number>();
  }, [timetable, nearMissStudentId]);

  const initialLoading =
    roundQuery.isLoading ||
    studentsQuery.isLoading ||
    examinersQuery.isLoading ||
    roomsQuery.isLoading ||
    timetablesQuery.isLoading;

  const initialError: unknown =
    roundQuery.error ??
    studentsQuery.error ??
    examinersQuery.error ??
    roomsQuery.error ??
    timetablesQuery.error ??
    timetableQuery.error;

  // SWR calls a seeded key "loading" on first use, so the data decides.
  if (initialLoading || (!timetable && timetableQuery.isLoading)) {
    return <Waiting />;
  }

  if (initialError && !round) {
    return (
      <ErrorNote
        error={
          isApiErrorLike(initialError)
            ? initialError
            : { message: 'This round could not be loaded.' }
        }
      />
    );
  }

  if (!round) {return null;}

  const problems = (
    <>
      {actions.staleReloadNeeded ? (
        <div className={styles.notice} role="alert">
          <span>
            This draft changed in another tab, or another timetable was published. Reload to see
            the latest.
          </span>
          <Button onClick={() => void actions.reloadAll()}>Reload</Button>
        </div>
      ) : null}
      {actions.actionError ? (
        <div className={styles.notice}>
          <ErrorNote error={actions.actionError} />
        </div>
      ) : null}
    </>
  );

  if (activeStudents.length === 0 || activeExaminers.length === 0 || activeRooms.length === 0) {
    return (
      <MissingPeople
        roundId={roundId}
        students={activeStudents.length}
        examiners={activeExaminers.length}
        rooms={activeRooms.length}
      />
    );
  }

  if (!timetable) {
    return (
      <FirstTimetable
        goal={actions.activeGoal}
        solving={actions.solvingKind === 'generate'}
        onGoalChange={actions.setActiveGoal}
        onMake={() => void actions.handleGenerate(actions.activeGoal)}
      >
        {problems}
      </FirstTimetable>
    );
  }

  const isDraft = timetable.status === 'draft';
  const isReview = isDraft && timetable.copied_from !== null;
  const daySlots = currentDay?.slots ?? [];
  const selectedBooking =
    timetable.bookings.find((b) => b.student_id === selectedStudentId) ?? null;
  const publishBlocked = timetable.conflicts.some((conflict) =>
    timetable.bookings.some((b) => b.student_id === conflict.student_id && b.frozen),
  );
  const invite = round.is_demo && summaries.length === 1 && !isDraft;
  const noticeHours = Math.round(round.notice_minutes / 60);
  const highlightSummary = formatHighlightSummary(
    highlight,
    timetable,
    daySlots,
    examinersMap,
    roomsMap,
    studentsMap,
    round,
  );

  function closeAsk() {
    setAsking(false);
    requestAnimationFrame(() => document.querySelector('h1')?.focus());
  }

  function placeByHand(studentId: number) {
    setRailOpen(false);
    void actions.startPlaceByHand(studentId);
  }

  function showConflict() {
    const studentId = timetable?.conflicts[0]?.student_id;
    const booking = timetable?.bookings.find((item) => item.student_id === studentId);
    const slot = booking && slotsMap.get(booking.slot_id);
    if (!booking || !slot) {return;}
    setSelectedDayKey(formatIstDayKey(slot.start_at));
    setSelectedStudentId(booking.student_id);
    requestAnimationFrame(() => {
      const block = areaRef.current?.querySelector<HTMLElement>(
        `[data-block="${booking.student_id}"]`,
      );
      block?.focus({ preventScroll: true });
      block?.scrollIntoView({ block: 'center' });
    });
  }

  async function repair(change: RepairChange) {
    if (await actions.handleRepair([change])) {
      closeAsk();
    }
  }

  const dayTabs = days.map((day) => {
    const changed = isReview
      ? timetable.moves.filter(({ before, after }) =>
          day.slots.some((slot) => slot.id === (after ?? before)?.slot_id),
        ).length
      : 0;
    return {
      id: day.key,
      label: day.label,
      count: changed > 0 ? undefined : (bookingsByDay.get(day.key) ?? 0),
      note: changed > 0 ? `${changed} changed` : undefined,
    };
  });

  return (
    <>
      <TimetableStatus
        round={round}
        timetable={timetable}
        liveSummary={liveSummary}
        people={people}
        emailStatus={round.is_demo ? undefined : emailsQuery.data}
        invite={invite}
        solvingKind={actions.solvingKind}
        solvingElapsed={actions.solvingElapsed}
        actionBusy={actions.actionBusy}
        publishBlocked={publishBlocked}
        awayForm={
          asking ? (
            <AwayForm
              examiners={activeExaminers}
              students={activeStudents}
              rooms={activeRooms}
              days={days}
              dayKey={dayKey}
              suggested={invite ? busiestExaminer(timetable.bookings, daySlots) : ''}
              busy={actions.solvingKind === 'repair'}
              onDayChange={setSelectedDayKey}
              onSubmit={(change) => void repair(change)}
              onCancel={closeAsk}
            />
          ) : null
        }
        onAskWho={() => setAsking(true)}
        onShowConflict={showConflict}
        onCancelAsk={closeAsk}
        onMakeNew={() => setMakeOpen(true)}
        onDiscardDraft={() => void actions.handleDiscardDraft()}
        onOpenPublish={() => actions.setPublishOpen(true)}
      />
      {problems}

      <div className={`${styles.desktopOnly} ${boardStyles.area}`} ref={areaRef}>
        <BoardControls
          days={dayTabs}
          dayKey={dayKey}
          onDayChange={setSelectedDayKey}
          people={people}
          highlight={highlight}
          onHighlightChange={setHighlight}
          railLabel={
            selectedBooking ? 'Booking details' : `No slot yet (${timetable.unscheduled.length})`
          }
          railOpen={railOpen}
          onToggleRail={() => setRailOpen((prev) => !prev)}
        />

        <div className={boardStyles.hint}>
          {actions.placingStudentId !== null ? (
            <>
              <span className={boardStyles.hintStrong} role="status">
                Choose a dashed place for{' '}
                {studentsMap.get(actions.placingStudentId)?.name ?? 'this student'}.
              </span>
              <Button size="compact" onClick={actions.clearPlacing}>
                Cancel
              </Button>
            </>
          ) : highlightSummary ? (
            <>
              <span className={boardStyles.hintStrong}>{highlightSummary}</span>
              <Button size="compact" onClick={() => setHighlight('everyone')}>
                Show everyone
              </Button>
            </>
          ) : (
            <span>
              {isReview
                ? 'Yellow blocks changed. Blue blocks stayed exactly where they were. All times IST.'
                : timetable.moves.some((move) => move.before)
                  ? 'Yellow blocks changed in this version. Select a booking for its details. All times IST.'
                  : 'Select a booking for its details. All times IST.'}
            </span>
          )}
          {isReview ? <ReviewFilter filter={previewFilter} onChange={setPreviewFilter} /> : null}
        </div>

        <div className={boardStyles.body}>
          <TimetableGrid
            daySlots={daySlots}
            roomsList={activeRooms}
            bookings={timetable.bookings}
            moves={timetable.moves}
            conflicts={timetable.conflicts}
            students={studentsMap}
            examiners={examinersMap}
            slots={slotsMap}
            rooms={roomsMap}
            selectedStudentId={selectedStudentId}
            highlight={highlight}
            previewFilter={previewFilter}
            isPreview={isReview}
            noticeHours={noticeHours}
            nowMs={nowMs}
            nearMissSlots={nearMissSlots}
            placingStudentId={actions.placingStudentId}
            validOptions={actions.validOptions}
            onSelectBooking={(studentId) => {
              setSelectedStudentId(studentId);
              setRailOpen(true);
            }}
            onPickTargetCell={actions.handlePickTargetCell}
            onCancelPlace={actions.clearPlacing}
            onAnnounce={setLiveAnnouncement}
          />

          {selectedBooking ? (
            <InspectorPanel
              key={selectedBooking.student_id}
              booking={selectedBooking}
              student={studentsMap.get(selectedBooking.student_id)}
              examiners={examinersMap}
              slots={slotsMap}
              rooms={roomsMap}
              conflicts={timetable.conflicts}
              round={round}
              isDraft={isDraft}
              started={isSlotStarted(slotsMap.get(selectedBooking.slot_id), nowMs)}
              busy={actions.actionBusy || actions.solvingKind !== null}
              open={railOpen}
              onBack={() => {
                setSelectedStudentId(null);
                setRailOpen(false);
              }}
              onPlaceByHand={placeByHand}
              onChangeExaminer={(id) => void actions.handleChangeExaminer(id)}
              onTakeOff={(id) => void actions.handleTakeOff(id)}
              onRecordWithdraw={(id) => void repair({ type: 'withdrawn', student_id: id })}
            />
          ) : (
            <WaitingRail
              unscheduled={timetable.unscheduled}
              students={studentsMap}
              isDraft={isDraft}
              nearMissStudentId={nearMissStudentId}
              placingStudentId={actions.placingStudentId}
              placingLoading={actions.placingLoading}
              open={railOpen}
              onToggleNearMiss={handleToggleNearMiss}
              onPlaceByHand={placeByHand}
              onClose={() => setRailOpen(false)}
            />
          )}
        </div>

        {isReview ? (
          <ChangesTable
            moves={timetable.moves}
            students={studentsMap}
            slots={slotsMap}
            rooms={roomsMap}
            examiners={examinersMap}
          />
        ) : null}
        <div ref={layerRef} className={boardStyles.flights} aria-hidden="true" />
      </div>

      <div className={styles.mobileOnly}>
        <MobileDayList
          days={days}
          dayKey={dayKey}
          onDayChange={setSelectedDayKey}
          bookings={timetable.bookings}
          moves={timetable.moves}
          conflicts={timetable.conflicts}
          unscheduled={timetable.unscheduled}
          people={people}
          nowMs={nowMs}
        />
      </div>

      <MakeDialog
        open={makeOpen}
        goal={actions.activeGoal}
        onClose={() => setMakeOpen(false)}
        onMake={(goal) => {
          setMakeOpen(false);
          void actions.handleGenerate(goal);
        }}
      />
      <PublishDialog
        open={actions.publishOpen}
        timetable={timetable}
        liveNumber={liveSummary?.number ?? null}
        emailStatus={emailsQuery.data}
        busy={actions.actionBusy}
        onClose={() => actions.setPublishOpen(false)}
        onPublish={() => void actions.handlePublish()}
      />
      <OptionPickerDialog
        open={actions.pickerOpen}
        title={actions.pickerTitle}
        student={
          actions.pickerStudentId === null ? undefined : studentsMap.get(actions.pickerStudentId)
        }
        options={actions.pickerOptions}
        slots={slotsMap}
        rooms={roomsMap}
        examiners={examinersMap}
        busy={actions.actionBusy}
        onClose={() => actions.setPickerOpen(false)}
        onPick={(option) => void actions.commitPlacement(option)}
      />

      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>
    </>
  );
}
