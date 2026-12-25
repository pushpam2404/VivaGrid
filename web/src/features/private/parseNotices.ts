export interface ParsedBookingDetails {
  raw: string;
  when: string;
  room: string | null;
  people: string | null;
}

export type ParsedNoticeLine =
  | {
      type: 'changed';
      subject: string | null;
      now: ParsedBookingDetails;
      was: ParsedBookingDetails;
    }
  | {
      type: 'added';
      subject: string | null;
      now: ParsedBookingDetails;
    }
  | {
      type: 'removed';
      subject: string | null;
      was: string;
    }
  | {
      type: 'text';
      text: string;
    };

function parseBookingDetails(phrase: string): ParsedBookingDetails {
  const trimmed = phrase.trim().replace(/\.$/, '');
  const withIndex = trimmed.lastIndexOf(' with ');
  const beforeWith = withIndex >= 0 ? trimmed.slice(0, withIndex) : trimmed;
  const people = withIndex >= 0 ? trimmed.slice(withIndex + 6).trim() : null;

  const inIndex = beforeWith.lastIndexOf(' in ');
  if (inIndex >= 0) {
    return {
      raw: trimmed,
      when: beforeWith.slice(0, inIndex).trim(),
      room: beforeWith.slice(inIndex + 4).trim(),
      people,
    };
  }

  return {
    raw: trimmed,
    when: beforeWith.trim(),
    room: null,
    people,
  };
}

export function parseNoticeLine(line: string): ParsedNoticeLine {
  const trimmed = line.trim();

  const studentChanged = /^Your viva has changed\. It is now on (.+?)\. Before, it was on (.+?)\.?$/.exec(
    trimmed,
  );
  if (studentChanged?.[1] && studentChanged[2]) {
    return {
      type: 'changed',
      subject: null,
      now: parseBookingDetails(studentChanged[1]),
      was: parseBookingDetails(studentChanged[2]),
    };
  }

  const examinerChanged = /^(.+?)'s viva has changed\. It is now on (.+?)\. Before, it was on (.+?)\.?$/.exec(
    trimmed,
  );
  if (examinerChanged?.[1] && examinerChanged[2] && examinerChanged[3]) {
    return {
      type: 'changed',
      subject: examinerChanged[1],
      now: parseBookingDetails(examinerChanged[2]),
      was: parseBookingDetails(examinerChanged[3]),
    };
  }

  const studentAdded = /^Your viva is on (.+?)\.?$/.exec(trimmed);
  if (studentAdded?.[1]) {
    return {
      type: 'added',
      subject: null,
      now: parseBookingDetails(studentAdded[1]),
    };
  }

  const examinerAdded = /^You're examining (.+?) on (.+?)\.?$/.exec(trimmed);
  if (examinerAdded?.[1] && examinerAdded[2]) {
    return {
      type: 'added',
      subject: examinerAdded[1],
      now: parseBookingDetails(examinerAdded[2]),
    };
  }

  const studentRemoved = /^Your viva on (.+?) is off the timetable\.?$/.exec(trimmed);
  if (studentRemoved?.[1]) {
    return {
      type: 'removed',
      subject: null,
      was: studentRemoved[1].trim(),
    };
  }

  const examinerRemoved = /^You're no longer examining (.+?) on (.+?)\.?$/.exec(trimmed);
  if (examinerRemoved?.[1] && examinerRemoved[2]) {
    return {
      type: 'removed',
      subject: examinerRemoved[1],
      was: examinerRemoved[2].trim(),
    };
  }

  return { type: 'text', text: trimmed };
}

export function parseNoticeBody(body: string): Array<ParsedNoticeLine> {
  return body
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseNoticeLine);
}

export type ChangedNoticeLine = Extract<ParsedNoticeLine, { type: 'changed' }>;
export type RemovedNoticeLine = Extract<ParsedNoticeLine, { type: 'removed' }>;

export function latestChangedLines(
  notices: Array<{ kind: string; body: string }>,
): Array<ChangedNoticeLine> {
  const latestPublished = notices.find((notice) => notice.kind === 'published');
  if (!latestPublished) {
    return [];
  }
  return parseNoticeBody(latestPublished.body).filter(
    (item): item is ChangedNoticeLine => item.type === 'changed',
  );
}

export function latestRemovedLines(
  notices: Array<{ kind: string; body: string }>,
): Array<RemovedNoticeLine> {
  const latestPublished = notices.find((notice) => notice.kind === 'published');
  if (!latestPublished) {
    return [];
  }
  return parseNoticeBody(latestPublished.body).filter(
    (item): item is RemovedNoticeLine => item.type === 'removed',
  );
}
