import { useMemo } from 'react';
import { useExaminers, useRooms, useRound, useStudents, useTimetables } from '@/lib/api/hooks';
import { buildExaminerMap, buildRoomMap, buildSlotMap, buildStudentMap, groupSlotsByDay } from './helpers';

/** A round with everyone in it, looked up by id. */
export function useRoundData(roundId: string) {
  const round = useRound(roundId);
  const students = useStudents(roundId);
  const examiners = useExaminers(roundId);
  const rooms = useRooms(roundId);
  const timetables = useTimetables(roundId);
  const queries = [round, students, examiners, rooms, timetables];

  const people = useMemo(
    () => ({
      students: buildStudentMap(students.data ?? []),
      examiners: buildExaminerMap(examiners.data ?? []),
      rooms: buildRoomMap(rooms.data ?? []),
      slots: buildSlotMap(round.data?.slots ?? []),
    }),
    [students.data, examiners.data, rooms.data, round.data?.slots],
  );
  const days = useMemo(() => groupSlotsByDay(round.data?.slots ?? []), [round.data?.slots]);

  return {
    round: round.data,
    summaries: timetables.data ?? [],
    people,
    days,
    activeStudents: (students.data ?? []).filter((student) => student.active),
    activeExaminers: (examiners.data ?? []).filter((examiner) => examiner.active),
    activeRooms: (rooms.data ?? []).filter((room) => room.active),
    loading: queries.some((query) => query.isLoading),
    error: queries.find((query) => query.error)?.error as unknown,
  };
}
