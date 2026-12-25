"""The message preview must read exactly like the emails that go out."""

from collections.abc import Callable

from conftest import make_round
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from vivagrid import access, mailer, tables


def test_preview_matches_the_email_without_the_private_link(
    db: Session, new_client: Callable[[], TestClient]
) -> None:
    client = new_client()
    round_id = client.post("/api/demo").json()["round_id"]
    preview = client.get(f"/api/rounds/{round_id}/messages").json()

    round = db.get_one(tables.Round, round_id)
    sent = {
        n.id: n for n in db.scalars(select(tables.Notice).where(tables.Notice.round_id == round.id))
    }
    assert {m["notice_id"] for m in preview["published"]} == set(sent)
    kinds = [m["kind"] for m in preview["published"]]
    assert kinds == ["student"] * 38 + ["examiner"] * (len(kinds) - 38)

    for shown in preview["published"]:
        notice = sent[shown["notice_id"]]
        row = (
            db.get_one(tables.Student, notice.student_id)
            if notice.student_id
            else db.get_one(tables.Examiner, notice.examiner_id)
        )
        person = access.Person.of(row, round)
        email = mailer._build_message("a@b.c", "d@e.f", shown["name"], round, notice, person)
        page = access.page_url(person)
        assert email["Subject"] == shown["subject"]
        assert email.get_content().strip() == shown["text"].replace("(their own link)", page)
        assert "/p#" not in shown["text"]

    invitation = preview["invitation"]
    assert invitation["subject"] == f"Your private page for {round.name}"
    assert f"You're part of {round.name}." in invitation["text"]


def test_preview_needs_access_and_is_empty_before_a_publish(
    db: Session, coordinator: TestClient, client: TestClient
) -> None:
    round = make_round(db)
    db.commit()
    url = f"/api/rounds/{round.id}/messages"
    assert client.get(url).status_code == 401
    assert coordinator.get(url).json()["published"] == []
