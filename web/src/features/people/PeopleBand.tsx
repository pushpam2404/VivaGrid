import { StatusBand } from '@/components/app/StatusBand';
import type { StatusBandProps } from '@/components/app/StatusBand';
import { Button, ButtonLink } from '@/components/ui';
import { plural } from './helpers';
import type { NextStep, PersonRef } from './status';

interface PeopleBandProps {
  roundId: string;
  step: NextStep;
  counts: string;
  hasTimetable: boolean;
  picture: StatusBandProps['picture'];
  addLabel: string;
  onAdd: () => void;
  onStep: (kind: 'examiners' | 'students' | 'rooms') => void;
  onTimes: (person: PersonRef) => void;
  onSubject: (studentId: number) => void;
  onLinks: () => void;
}

export function PeopleBand({
  roundId,
  step,
  counts,
  hasTimetable,
  picture,
  addLabel,
  onAdd,
  onStep,
  onTimes,
  onSubject,
  onLinks,
}: PeopleBandProps) {
  const links = (
    <Button variant="quiet" onClick={onLinks}>
      Private links
    </Button>
  );
  const withLinks = (primary: React.ReactNode) => (
    <>
      {primary}
      {links}
    </>
  );
  const primary = (label: string, onClick: () => void) =>
    withLinks(
      <Button variant="primary" onClick={onClick}>
        {label}
      </Button>,
    );

  switch (step.kind) {
    case 'examiners':
      return (
        <StatusBand
          picture={picture}
          title={
            step.have === 0
              ? 'Start with your examiners.'
              : `Add ${step.more} more ${plural(step.more, 'examiner')}.`
          }
          detail="Each viva needs two, and a student’s guide can’t be one of them."
          actions={primary('Add an examiner', () => onStep('examiners'))}
        />
      );
    case 'students':
      return (
        <StatusBand
          picture={picture}
          title="Now add your students."
          detail="Each one needs a subject and a guide."
          actions={primary('Add a student', () => onStep('students'))}
        />
      );
    case 'rooms':
      return (
        <StatusBand
          picture={picture}
          title="Now add a room."
          detail="Every viva is held in one."
          actions={primary('Add a room', () => onStep('rooms'))}
        />
      );
    case 'subjects': {
      const [first] = step.students;
      const many = step.students.length;
      return (
        <StatusBand
          picture={picture}
          title={`${many} ${plural(many, 'student has', 'students have')} a subject no examiner covers.`}
          detail="Change the student’s subject, or add it to an examiner."
          actions={primary('Change a subject', () => onSubject(first.id))}
        />
      );
    }
    case 'times': {
      const many = step.people.length;
      return (
        <StatusBand
          picture={picture}
          title={`${many} ${plural(many, "person hasn’t", "people haven’t")} said when they’re free.`}
          detail="They’ll be left out of the timetable until they do."
          actions={primary('Add their free times', () => onTimes(step.people[0]))}
        />
      );
    }
    case 'ready':
      return (
        <StatusBand
          picture={picture}
          title={hasTimetable ? 'Nothing is missing.' : 'Everyone is ready.'}
          detail={`${counts}.`}
          actions={
            hasTimetable
              ? primary(addLabel, onAdd)
              : withLinks(<ButtonLink href={`/rounds/${roundId}`}>Make a timetable</ButtonLink>)
          }
        />
      );
  }
}
