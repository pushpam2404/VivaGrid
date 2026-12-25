'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { PanelBar } from '@/components/app/PanelBar';
import { Button, ErrorNote, Waiting } from '@/components/ui';
import { useComparison } from '@/features/compare/useComparison';
import { useEmails, useTimetable } from '@/lib/api/hooks';
import type { RepairChange, Unscheduled } from '@/lib/api/types';
import { formatIstDayKey } from '@/lib/time';
import { AwayForm } from './AwayForm';
import { BoardContext } from './boardContext';
import { BoardControls, ReviewFilter } from './BoardControls';
import { ChangesTable } from './ChangesTable';
import { InspectorPanel } from './InspectorPanel';
import { MakeDialog } from './MakeDialog';
import { FirstTimetable, MissingPeople } from './BeforeTimetable';
import { MobileDayList } from './MobileDayList';
import { OptionPickerDialog } from './OptionPickerDialog';
import { PublishDialog } from './PublishDialog';
import { TimetableStatus } from './TimetableStatus';
import { VersionStrip } from './VersionStrip';
import { WaitingRail } from './WaitingRail';
import { WeekBoard } from './WeekBoard';
import boardStyles from './board.module.css';
import {
  busiestDay,
  busiestExaminer,
  countByDay,
  extractNearMissSlotIds,
  formatHighlightSummary,
  isSlotStarted,
} from './helpers';
import type { PreviewFilter } from './helpers';
import styles from './timetable.module.css';
import { useBlockTravel } from './useBlockTravel';
import { useRoundData } from './useRoundData';
import { isApiErrorLike, useTimetableActions } from './useTimetableActions';

export interface TimetableWorkspaceProps {
  roundId: string;
  /** What is open beside the board, or null. */
  panel: ReactNode;
  comparing: boolean;
}

/** The board of one round. It stays put while People, Messages and the rest open beside it. */
export function TimetableWorkspace({ roundId, panel, comparing }: TimetableWorkspaceProps) {
  const router = useRouter();
  const base = `/rounds/${roundId}`;
  const {
    round,
    summaries,
    people,
    days,
    activeStudents,
    activeExaminers,
    activeRooms,
    loading,
    error: roundError,
  } = useRoundData(roundId);
  const emailsQuery = useEmails(roundId);
  const comparison = useComparison(roundId, comparing);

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

  const liveSummary = summaries.find((item) => item.is_live) ?? null;
  const chosen =
    summaries.find((item) => item.number === (comparison.pair ? comparison.b : selectedNumber)) ??
    summaries.find((item) => item.status === 'draft') ??
    liveSummary ??
    summaries.at(0);
  const resolvedNumber = chosen?.number ?? null;

  const timetableQuery = useTimetable(roundId, resolvedNumber);
  const timetable = timetableQuery.data;
  const { students, examiners, rooms, slots } = people;

  const { areaRef, layerRef, expectChange } = useBlockTravel(timetable);

  function showVersion(number: number | null) {
    setSelectedNumber(number);
    setSelectedStudentId(null);
    setPreviewFilter('all');
  }

  const actions = useTimetableActions({
    roundId,
    timetable,
    resolvedNumber,
    liveSummary,
    activeStudentsCount: activeStudents.length,
    studentsMap: students,
    onSelectNumber: showVersion,
    onBeforeChange: expectChange,
    onClearSelection: () => setSelectedStudentId(null),
    onAnnounce: setLiveAnnouncement,
  });

  function handleToggleNearMiss(item: Unscheduled) {
    setNearMissStudentId((prev) => (prev === item.student_id ? null : item.student_id));
  }

  const nearMissItem = timetable?.unscheduled.find((item) => item.student_id === nearMissStudentId);
  const nearMissSlots = nearMissItem ? extractNearMissSlotIds(nearMissItem) : new Set<number>();

  // SWR calls a seeded key "loading" on first use, so the data decides.
  if (loading || (!timetable && timetableQuery.isLoading)) {
    return <Waiting />;
  }

  const loadError: unknown = roundError ?? timetableQuery.error;
  if (loadError && !round) {
    return (
      <ErrorNote
        error={isApiErrorLike(loadError) ? loadError : { message: 'This round could not be loaded.' }}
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

  const anyoneMissing =
    activeStudents.length === 0 || activeExaminers.length === 0 || activeRooms.length === 0;
  if (panel && (anyoneMissing || !timetable)) {
    return (
      <div className={styles.page}>
        <PanelBar base={base} />
        {panel}
      </div>
    );
  }

  if (anyoneMissing) {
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
  const moves = comparison.pair ? (comparison.compare?.changes ?? []) : timetable.moves;
  const showsMoves = isReview || comparison.pair;
  const invite = round.is_demo && summaries.length === 1 && !isDraft;
  const bookingsByDay = countByDay(timetable.bookings, slots);
  const currentDay =
    days.find((day) => day.key === selectedDayKey) ??
    (invite ? busiestDay(days, bookingsByDay) : days.find((day) => bookingsByDay.has(day.key))) ??
    days[0];
  const dayKey = currentDay?.key ?? '';
  const selectedBooking =
    timetable.bookings.find((b) => b.student_id === selectedStudentId) ?? null;
  const publishBlocked = timetable.conflicts.some((conflict) =>
    timetable.bookings.some((b) => b.student_id === conflict.student_id && b.frozen),
  );
  const highlightSummary = formatHighlightSummary(highlight, timetable, people, round);
  const railLabel = selectedBooking ? 'Booking details' : `No slot yet (${timetable.unscheduled.length})`;
  const hasRail = !panel && (selectedBooking !== null || timetable.unscheduled.length > 0);

  let hint = 'Press a viva to see it, or to say who can’t make it. All times IST.';
  if (comparison.pair) {
    hint = `Yellow blocks differ from Timetable ${comparison.a}. Lines start where they were. All times IST.`;
  } else if (isReview) {
    hint = 'Yellow blocks changed. Blue blocks stayed exactly where they were. All times IST.';
  } else if (moves.some((move) => move.before)) {
    hint = 'Yellow blocks changed in this version. Press a viva to see it. All times IST.';
  }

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
    const slot = booking && slots.get(booking.slot_id);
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

  function awayForTheDay(kind: 'examiner' | 'student', id: number) {
    const slot = selectedBooking && slots.get(selectedBooking.slot_id);
    if (!slot) {return;}
    const key = formatIstDayKey(slot.start_at);
    const slotIds = days.find((day) => day.key === key)?.slots.map((item) => item.id) ?? [];
    void repair({ type: 'unavailable', kind, id, slot_ids: slotIds });
  }

  function clearBooking() {
    setSelectedStudentId(null);
    setRailOpen(false);
  }

  const inspector = selectedBooking ? (
    <InspectorPanel
      key={selectedBooking.student_id}
      booking={selectedBooking}
      student={students.get(selectedBooking.student_id)}
      examiners={examiners}
      slots={slots}
      rooms={rooms}
      conflicts={timetable.conflicts}
      round={round}
      isDraft={isDraft}
      current={isDraft || timetable.is_live}
      started={isSlotStarted(slots.get(selectedBooking.slot_id), nowMs)}
      busy={actions.actionBusy || actions.solvingKind !== null}
      open={railOpen}
      onBack={clearBooking}
      onPlaceByHand={placeByHand}
      onChangeExaminer={(id) => void actions.handleChangeExaminer(id)}
      onTakeOff={(id) => void actions.handleTakeOff(id)}
      onRecordWithdraw={(id) => void repair({ type: 'withdrawn', student_id: id })}
      onAway={awayForTheDay}
    />
  ) : null;

  return (
    <BoardContext.Provider value={{ number: timetable.number, highlight, onHighlight: setHighlight }}>
      <div className={styles.screen} data-panel={panel ? '' : undefined}>
        <div className={styles.boardSide}>
          <TimetableStatus
            round={round}
            timetable={timetable}
            liveSummary={liveSummary}
            people={people}
            toTell={round.is_demo || panel ? 0 : (emailsQuery.data?.waiting ?? 0)}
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
                  suggested={invite ? busiestExaminer(timetable.bookings, currentDay?.slots ?? []) : ''}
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
            onShowLive={() => showVersion(null)}
          />
          {problems}

          <div className={`${styles.desktopOnly} ${boardStyles.area}`} ref={areaRef}>
            <BoardControls
              people={people}
              highlight={highlight}
              onHighlightChange={setHighlight}
              railLabel={hasRail ? railLabel : null}
              railOpen={railOpen}
              onToggleRail={() => setRailOpen((prev) => !prev)}
            >
              <VersionStrip
                versions={summaries}
                shown={timetable.number}
                onShow={(number) => {
                  showVersion(number);
                  if (comparing) {
                    router.push(base);
                  }
                }}
              />
            </BoardControls>

            <div className={boardStyles.hint}>
              {actions.placingStudentId !== null ? (
                <>
                  <span className={boardStyles.hintStrong} role="status">
                    Choose a dashed place for{' '}
                    {students.get(actions.placingStudentId)?.name ?? 'this student'}.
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
                <span>{hint}</span>
              )}
              {showsMoves ? <ReviewFilter filter={previewFilter} onChange={setPreviewFilter} /> : null}
            </div>

            <div className={boardStyles.body} data-rail={hasRail ? '' : undefined}>
              <WeekBoard
                days={days}
                people={people}
                bookings={timetable.bookings}
                moves={moves}
                conflicts={timetable.conflicts}
                selectedStudentId={selectedStudentId}
                highlight={highlight}
                previewFilter={previewFilter}
                showsMoves={showsMoves}
                noticeHours={Math.round(round.notice_minutes / 60)}
                nowMs={nowMs}
                nearMissSlots={nearMissSlots}
                placing={actions.placingStudentId !== null}
                validOptions={actions.validOptions}
                onSelectBooking={(studentId) => {
                  setSelectedStudentId(studentId);
                  setRailOpen(true);
                }}
                onPickTargetCell={actions.handlePickTargetCell}
                onCancelPlace={actions.clearPlacing}
                onAnnounce={setLiveAnnouncement}
              />

              {hasRail ? (inspector ?? (
                <WaitingRail
                  unscheduled={timetable.unscheduled}
                  students={students}
                  isDraft={isDraft}
                  nearMissStudentId={nearMissStudentId}
                  placingStudentId={actions.placingStudentId}
                  placingLoading={actions.placingLoading}
                  open={railOpen}
                  onToggleNearMiss={handleToggleNearMiss}
                  onPlaceByHand={placeByHand}
                  onClose={() => setRailOpen(false)}
                />
              )) : null}
            </div>

            {isReview ? (
              <ChangesTable
                moves={timetable.moves}
                students={students}
                slots={slots}
                rooms={rooms}
                examiners={examiners}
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
        </div>

        {panel ? (
          <aside className={styles.beside} aria-label="Beside the timetable">
            <PanelBar base={base} onBack={inspector ? clearBooking : undefined} />
            {inspector}
            <div className={styles.page} hidden={inspector !== null}>
              {panel}
            </div>
          </aside>
        ) : null}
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
          actions.pickerStudentId === null ? undefined : students.get(actions.pickerStudentId)
        }
        options={actions.pickerOptions}
        slots={slots}
        rooms={rooms}
        examiners={examiners}
        busy={actions.actionBusy}
        onClose={() => actions.setPickerOpen(false)}
        onPick={(option) => void actions.commitPlacement(option)}
      />

      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>
    </BoardContext.Provider>
  );
}
