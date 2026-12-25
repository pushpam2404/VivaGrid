import type { Examiner, Room, Student } from '@/lib/api/types';
import { blockRows } from '@/components/board/blockRows';
import type { RosterKind } from './helpers';

/** A viva takes two examiners and neither may be the student's guide. */
export const EXAMINERS_NEEDED = 3;

export interface PersonRef {
  kind: RosterKind;
  id: number;
  code: string;
  name: string;
}

export type NextStep =
  | { kind: 'examiners'; more: number; have: number }
  | { kind: 'students' }
  | { kind: 'rooms' }
  | { kind: 'subjects'; students: Array<Student> }
  | { kind: 'times'; people: Array<PersonRef> }
  | { kind: 'ready' };

export function toRef(kind: RosterKind, item: Student | Examiner | Room): PersonRef {
  return { kind, id: item.id, code: item.code, name: item.name };
}

function silent(kind: RosterKind, list: Array<Student> | Array<Examiner>): Array<PersonRef> {
  return list.flatMap((item) => (item.active && !item.submitted_at ? [toRef(kind, item)] : []));
}

/** Active people who have never said when they are free, examiners first. */
export function withoutTimes(students: Array<Student>, examiners: Array<Examiner>): Array<PersonRef> {
  return [...silent('examiners', examiners), ...silent('students', students)];
}

/** The one thing to do next on the way to a timetable, in the order it can be done. */
export function nextStep(
  students: Array<Student>,
  examiners: Array<Examiner>,
  rooms: Array<Room>,
  subjectsMatter: boolean,
): NextStep {
  const activeStudents = students.filter((item) => item.active);
  const activeExaminers = examiners.filter((item) => item.active);

  if (activeExaminers.length < EXAMINERS_NEEDED) {
    return {
      kind: 'examiners',
      have: activeExaminers.length,
      more: EXAMINERS_NEEDED - activeExaminers.length,
    };
  }
  if (activeStudents.length === 0) {
    return { kind: 'students' };
  }
  if (!rooms.some((item) => item.active)) {
    return { kind: 'rooms' };
  }
  const uncovered = subjectsMatter ? activeStudents.filter((item) => !item.subject_covered) : [];
  if (uncovered.length > 0) {
    return { kind: 'subjects', students: uncovered };
  }
  const silent = withoutTimes(students, examiners);
  if (silent.length > 0) {
    return { kind: 'times', people: silent };
  }
  return { kind: 'ready' };
}

/** One block per examiner, student and room; the ones who haven’t said when they’re free stand out. */
export function peoplePicture(examiners: Array<Examiner>, students: Array<Student>, rooms: Array<Room>) {
  const mark = (item: Examiner | Student) => (item.submitted_at ? '#' : '*');
  const groups = [examiners.map(mark), students.map(mark), rooms.map(() => '#')]
    .filter((marks) => marks.length > 0)
    .map((marks) => blockRows(marks));
  return {
    rows: [0, 1, 2, 3].map((row) => groups.map((rows) => rows[row].padEnd(rows[0].length)).join(' ')),
    caption: 'Examiners, students, rooms',
  };
}
