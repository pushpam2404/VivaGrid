'use client';

import { useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Button, Dialog, ErrorNote, Field, Select } from '@/components/ui';
import { api } from '@/lib/api/client';
import type {
  Examiner,
  ExaminerIn,
  Room,
  RoomIn,
  Student,
  StudentIn,
} from '@/lib/api/types';
import { formatCsvSubjects, getFieldErrors, parseSubjects, toErrorLike } from './helpers';
import type { RosterKind } from './helpers';
import styles from './people.module.css';

interface RosterDialogProps {
  roundId: string;
  onClose: () => void;
  onSaved: (message: string) => void;
  onRemove: () => void;
}

const NOUN: Record<RosterKind, string> = { students: 'student', examiners: 'examiner', rooms: 'room' };

/** The add or edit dialog every roster shares: saving, errors, "add another" and removal. */
function RosterDialog({
  roundId,
  kind,
  item,
  name,
  body,
  onReset,
  onClose,
  onSaved,
  onRemove,
  children,
}: RosterDialogProps & {
  kind: RosterKind;
  item: { id: number; name: string; active: boolean } | null;
  name: string;
  body: () => StudentIn | ExaminerIn | RoomIn;
  onReset: () => void;
  children: (fields: Record<string, string>) => ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const addAnother = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const noun = NOUN[kind];
  const formId = `${noun}-form`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const another = addAnother.current;
    addAnother.current = false;
    setBusy(true);
    setError(null);
    const base = `/rounds/${roundId}/${kind}`;
    try {
      await api(item ? `${base}/${item.id}` : base, {
        method: item ? 'PATCH' : 'POST',
        body: body(),
      });
      onSaved(`${item ? 'Saved' : 'Added'} ${name.trim()}.`);
      if (another) {
        onReset();
        formRef.current?.querySelector('input')?.focus();
      } else {
        onClose();
      }
    } catch (error_) {
      setError(error_);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={item ? `Edit ${item.name}` : `Add ${noun === 'examiner' ? 'an' : 'a'} ${noun}`}
      footer={
        <div className={styles.footer}>
          {item?.active ? (
            <Button variant="quiet" className={styles.footerStart} onClick={onRemove} disabled={busy}>
              Remove from round
            </Button>
          ) : null}
          {item ? null : (
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => {
                addAnother.current = true;
                formRef.current?.requestSubmit();
                // An invalid form never reaches the submit handler.
                if (!formRef.current?.checkValidity()) {
                  addAnother.current = false;
                }
              }}
            >
              Save and add another
            </Button>
          )}
          <Button variant="primary" type="submit" form={formId} busy={busy}>
            {item ? 'Save changes' : `Add ${noun}`}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        ref={formRef}
        className={styles.formGrid}
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <ErrorNote error={toErrorLike(error)} />
        {children(getFieldErrors(error))}
      </form>
    </Dialog>
  );
}

function ContactFields({
  email,
  phone,
  setEmail,
  setPhone,
  fields,
}: {
  email: string;
  phone: string;
  setEmail: (value: string) => void;
  setPhone: (value: string) => void;
  fields: Record<string, string>;
}) {
  return (
    <div className={styles.formRow}>
      <Field
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fields.email}
        hint="Optional. Used to send messages."
      />
      <Field
        label="Phone"
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={fields.phone}
        hint="Optional. 10 digits or +country code."
      />
    </div>
  );
}

export function StudentDialog({
  student,
  activeExaminers,
  ...shared
}: RosterDialogProps & { student: Student | null; activeExaminers: Array<Examiner> }) {
  const [code, setCode] = useState(student?.code ?? '');
  const [name, setName] = useState(student?.name ?? '');
  const [subject, setSubject] = useState(student?.subject ?? '');
  const [guideId, setGuideId] = useState(() =>
    student && activeExaminers.some((item) => item.id === student.guide_id)
      ? String(student.guide_id)
      : '',
  );
  const [email, setEmail] = useState(student?.email ?? '');
  const [phone, setPhone] = useState(student?.phone ?? '');

  return (
    <RosterDialog
      {...shared}
      kind="students"
      item={student}
      name={name}
      body={() => ({
        code: code.trim(),
        name: name.trim(),
        subject: subject.trim(),
        guide_id: Number(guideId),
        email: email.trim() || null,
        phone: phone.trim() || null,
      })}
      onReset={() => {
        setCode('');
        setName('');
        setEmail('');
        setPhone('');
      }}
    >
      {(fields) => (
        <>
          <div className={styles.formRow}>
            <Field label="Code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={40} error={fields.code} placeholder="23CS001" />
            <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} error={fields.name} />
          </div>
          <div className={styles.formRow}>
            <Field label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required maxLength={80} error={fields.subject} placeholder="Databases" />
            <Select label="Guide" value={guideId} onChange={(e) => setGuideId(e.target.value)} required error={fields.guide_id} hint="Supervised the project, so never examines it.">
              <option value="" disabled>
                Choose a guide
              </option>
              {activeExaminers.map((examiner) => (
                <option key={examiner.id} value={examiner.id}>
                  {examiner.name} ({examiner.code})
                </option>
              ))}
            </Select>
          </div>
          <ContactFields email={email} phone={phone} setEmail={setEmail} setPhone={setPhone} fields={fields} />
        </>
      )}
    </RosterDialog>
  );
}

export function ExaminerDialog({
  examiner,
  defaultDailyLimit,
  ...shared
}: RosterDialogProps & { examiner: Examiner | null; defaultDailyLimit: number }) {
  const [code, setCode] = useState(examiner?.code ?? '');
  const [name, setName] = useState(examiner?.name ?? '');
  const [subjects, setSubjects] = useState(examiner ? formatCsvSubjects(examiner.subjects) : '');
  const [dailyLimit, setDailyLimit] = useState(examiner?.daily_limit?.toString() ?? '');
  const [email, setEmail] = useState(examiner?.email ?? '');
  const [phone, setPhone] = useState(examiner?.phone ?? '');

  return (
    <RosterDialog
      {...shared}
      kind="examiners"
      item={examiner}
      name={name}
      body={() => ({
        code: code.trim(),
        name: name.trim(),
        subjects: parseSubjects(subjects),
        daily_limit: dailyLimit.trim() === '' ? null : Number(dailyLimit),
        email: email.trim() || null,
        phone: phone.trim() || null,
      })}
      onReset={() => {
        setCode('');
        setName('');
        setSubjects('');
        setDailyLimit('');
        setEmail('');
        setPhone('');
      }}
    >
      {(fields) => (
        <>
          <div className={styles.formRow}>
            <Field label="Code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={40} error={fields.code} placeholder="EX01" />
            <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} error={fields.name} />
          </div>
          <Field label="Subjects" value={subjects} onChange={(e) => setSubjects(e.target.value)} required error={fields.subjects} hint="Separate subjects with commas or |." placeholder="Databases, Machine Learning" />
          <Field label="Most vivas in a day" type="number" min={0} max={20} value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} error={fields.daily_limit} hint={`Leave blank to use this round’s ${defaultDailyLimit}.`} />
          <ContactFields email={email} phone={phone} setEmail={setEmail} setPhone={setPhone} fields={fields} />
        </>
      )}
    </RosterDialog>
  );
}

export function RoomDialog({ room, ...shared }: RosterDialogProps & { room: Room | null }) {
  const [code, setCode] = useState(room?.code ?? '');
  const [name, setName] = useState(room?.name ?? '');

  return (
    <RosterDialog
      {...shared}
      kind="rooms"
      item={room}
      name={name}
      body={() => ({ code: code.trim(), name: name.trim() })}
      onReset={() => {
        setCode('');
        setName('');
      }}
    >
      {(fields) => (
        <div className={styles.formRow}>
          <Field label="Code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={40} error={fields.code} placeholder="R01" />
          <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} error={fields.name} placeholder="Seminar Hall" />
        </div>
      )}
    </RosterDialog>
  );
}
