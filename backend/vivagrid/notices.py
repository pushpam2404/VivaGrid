"""The wording of published notices, and writing one per affected person."""

import uuid
from collections import defaultdict
from collections.abc import Iterable

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import distinct_on
from sqlalchemy.orm import Session

from vivagrid import tables
from vivagrid.scheduling import Booking, BookingChange, Slot, ist_day


class _Names:
    """Names of everything a notice can mention, withdrawn people included."""

    def __init__(self, db: Session, round_id: uuid.UUID) -> None:
        def names(model: type[tables.Student | tables.Examiner | tables.Room]) -> dict[int, str]:
            rows = db.execute(select(model.id, model.name).where(model.round_id == round_id))
            return {row.id: row.name for row in rows}

        self.students = names(tables.Student)
        self.examiners = names(tables.Examiner)
        self.rooms = names(tables.Room)
        self.slots = {
            row.id: Slot(row.id, row.start_at, row.end_at, ist_day(row.start_at)).label
            for row in db.execute(
                select(tables.Slot.id, tables.Slot.start_at, tables.Slot.end_at).where(
                    tables.Slot.round_id == round_id
                )
            )
        }

    def where(self, booking: Booking) -> str:
        return f"{self.slots[booking.slot_id]} in {self.rooms[booking.room_id]}"

    def pair(self, booking: Booking) -> str:
        first, second = (self.examiners[eid] for eid in booking.examiner_ids)
        return f"{first} and {second}"

    def other(self, booking: Booking, examiner_id: int) -> str:
        others = [eid for eid in booking.examiner_ids if eid != examiner_id]
        return self.examiners[others[0]] if others else "another examiner"


def _student_line(names: _Names, change: BookingChange) -> str:
    before, after = change.before, change.after
    if after is None:
        assert before
        return f"Your viva on {names.slots[before.slot_id]} is off the timetable."
    now = f"{names.where(after)} with {names.pair(after)}"
    if before is None:
        return f"Your viva is on {now}."
    was = f"{names.where(before)} with {names.pair(before)}"
    return f"Your viva has changed. It is now on {now}. Before, it was on {was}."


def _examiner_line(names: _Names, change: BookingChange, examiner_id: int) -> str | None:
    before, after = change.before, change.after
    student = names.students[change.student_id]
    was_in = before is not None and examiner_id in before.examiner_ids
    now_in = after is not None and examiner_id in after.examiner_ids
    if after is not None and now_in:
        now = f"{names.where(after)} with {names.other(after, examiner_id)}"
        if not was_in or before is None:
            return f"You're examining {student} on {now}."
        was = f"{names.where(before)} with {names.other(before, examiner_id)}"
        return f"{student}'s viva has changed. It is now on {now}. Before, it was on {was}."
    if before is not None and was_in:
        return f"You're no longer examining {student} on {names.slots[before.slot_id]}."
    return None


def _unread_examiners(db: Session, round_id: uuid.UUID) -> set[int]:
    """Examiners whose latest published message was never emailed."""
    latest = db.execute(
        select(tables.Notice.examiner_id, tables.Notice.emailed_at)
        .ext(distinct_on(tables.Notice.examiner_id))
        .where(
            tables.Notice.round_id == round_id,
            tables.Notice.kind == "published",
            tables.Notice.examiner_id.is_not(None),
        )
        .order_by(tables.Notice.examiner_id, tables.Notice.id.desc())
    )
    return {row.examiner_id for row in latest if row.emailed_at is None}


def write_published_notices(
    db: Session,
    round_id: uuid.UUID,
    timetable_id: int,
    changes: Iterable[BookingChange],
    bookings: Iterable[Booking] = (),
) -> None:
    """One notice per person, for everyone in the before or after of a change.

    Only a person's newest notice is emailed. Pass the timetable's `bookings` so that an examiner
    who never got the previous one hears about their unchanged vivas too.
    """
    names = _Names(db, round_id)
    unread = _unread_examiners(db, round_id)
    lines: dict[int, list[str]] = defaultdict(list)
    changed: set[int] = set()
    for change in changes:
        changed.add(change.student_id)
        for examiner_id in sorted(
            {
                eid
                for booking in (change.before, change.after)
                if booking
                for eid in booking.examiner_ids
            }
        ):
            if line := _examiner_line(names, change, examiner_id):
                lines[examiner_id].append(line)
        db.add(
            tables.Notice(
                round_id=round_id,
                kind="published",
                timetable_id=timetable_id,
                student_id=change.student_id,
                body=_student_line(names, change),
            )
        )
    for booking in bookings:
        if booking.student_id in changed:
            continue
        same = BookingChange(booking.student_id, None, booking, frozenset())
        for examiner_id in unread.intersection(booking.examiner_ids, lines):
            if line := _examiner_line(names, same, examiner_id):
                lines[examiner_id].append(line)
    db.add_all(
        tables.Notice(
            round_id=round_id,
            kind="published",
            timetable_id=timetable_id,
            examiner_id=examiner_id,
            body="\n".join(body),
        )
        for examiner_id, body in lines.items()
    )
    db.flush()
