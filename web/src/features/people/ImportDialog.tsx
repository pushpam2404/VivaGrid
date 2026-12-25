'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button, Dialog, ErrorNote, Select, Waiting } from '@/components/ui';
import { api } from '@/lib/api/client';
import type { ImportResult } from '@/lib/api/types';
import { plural, toErrorLike } from './helpers';
import type { ImportKind } from './helpers';
import styles from './import.module.css';

interface ImportDialogProps {
  roundId: string;
  defaultKind: ImportKind;
  hasExaminers: boolean;
  onClose: () => void;
  onImported: (message: string) => void;
}

const FILES: Record<ImportKind, { label: string; columns: string; optional?: string; note: string }> = {
  examiners: {
    label: 'Examiners',
    columns: 'code, name, subjects',
    optional: 'daily_limit, email, phone',
    note: 'Put | between subjects, as in Databases|Networks.',
  },
  students: {
    label: 'Students',
    columns: 'code, name, subject, guide_code',
    optional: 'email, phone',
    note: "guide_code is their guide's examiner code, so import examiners first.",
  },
  rooms: { label: 'Rooms', columns: 'code, name', note: 'One room on each line.' },
  availability: {
    label: 'Free times',
    columns: 'kind, code, date, start, end',
    note: 'kind is student, examiner or room. Dates look like 2027-01-12, times like 09:30. Adds to what is already free.',
  },
};

function isKind(value: string): value is ImportKind {
  return value in FILES;
}

function summary(kind: ImportKind, result: ImportResult): string {
  if (kind === 'availability') {
    return `${result.created} free ${plural(result.created, 'time')}`;
  }
  return [
    result.created > 0 ? `${result.created} new` : '',
    result.updated > 0 ? `${result.updated} updated` : '',
  ]
    .filter(Boolean)
    .join(' and ') || 'nothing new';
}

/** A closed file picker fires "cancel", which would bubble up and close the dialog. */
function keepDialogOpen(input: HTMLInputElement | null) {
  input?.addEventListener('cancel', (event) => event.stopPropagation());
}

function Issues({ title, issues }: { title: string; issues: ImportResult['errors'] }) {
  if (issues.length === 0) {
    return null;
  }
  return (
    <section>
      <h3 className={styles.issueTitle}>{title}</h3>
      <ul className={styles.issues}>
        {issues.map((issue, index) => (
          <li key={`${issue.line}-${issue.column ?? ''}-${index}`}>
            <strong>
              Line {issue.line}
              {issue.column ? `, ${issue.column}` : ''}
            </strong>
            <span>{issue.message}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ImportDialog({
  roundId,
  defaultKind,
  hasExaminers,
  onClose,
  onImported,
}: ImportDialogProps) {
  const [kind, setKind] = useState<ImportKind>(defaultKind);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<unknown>(null);
  const spec = FILES[kind];
  const blocked = kind === 'students' && !hasExaminers;
  const ready = result && !result.saved && result.errors.length === 0;

  async function upload(chosen: File, dryRun: boolean) {
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.append('file', chosen);
    try {
      const response = await api<ImportResult>(
        `/rounds/${roundId}/imports/${kind}?dry_run=${dryRun}`,
        { method: 'POST', body },
      );
      setResult(response);
      if (response.saved) {
        onImported(`Imported ${summary(kind, response)}.`);
      }
    } catch (error_) {
      setError(error_);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setFile(null);
    setResult(null);
    setError(null);
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Import a CSV file"
      footer={
        result?.saved ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button variant="quiet" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="primary"
              busy={busy}
              disabled={!ready || !file}
              onClick={() => {
                if (file) {
                  void upload(file, false);
                }
              }}
            >
              Import {ready ? summary(kind, result) : 'file'}
            </Button>
          </>
        )
      }
    >
      <div className={styles.body}>
        <Select
          label="What is in the file?"
          value={kind}
          disabled={busy}
          onChange={(event) => {
            if (isKind(event.target.value)) {
              setKind(event.target.value);
              reset();
            }
          }}
        >
          {Object.entries(FILES).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>

        <div className={styles.need}>
          <p>
            The first line must name these columns: <code>{spec.columns}</code>
          </p>
          {spec.optional ? (
            <p>
              You can also add: <code>{spec.optional}</code>
            </p>
          ) : null}
          <p>{spec.note}</p>
          <a href={`/api/imports/${kind}/template`} download={`${kind}.csv`} className={styles.template}>
            <Download size={15} strokeWidth={1.75} aria-hidden="true" />
            Download an example file
          </a>
        </div>

        {blocked ? (
          <p className={styles.problem}>Add examiners first. Every student needs one as their guide.</p>
        ) : (
          <label className={styles.file}>
            <span>Choose your file. It is checked before anything is saved.</span>
            <input
              key={kind}
              type="file"
              accept=".csv,text/csv"
              disabled={busy}
              ref={keepDialogOpen}
              // Cleared so that picking the same file again after fixing it checks it again.
              onClick={(event) => {
                event.currentTarget.value = '';
              }}
              onChange={(event) => {
                const chosen = event.target.files?.[0];
                if (chosen) {
                  setFile(chosen);
                  setResult(null);
                  void upload(chosen, true);
                }
              }}
            />
            <span className={styles.limit}>UTF-8, up to 1 MB and 1,000 rows.</span>
          </label>
        )}

        <ErrorNote error={toErrorLike(error)} />
        {busy ? <Waiting label="Reading the file." /> : null}
        {result ? (
          <>
            <p role="status" className={result.errors.length > 0 ? styles.problem : styles.verdict}>
              {result.saved
                ? `Saved: ${summary(kind, result)}.`
                : result.errors.length > 0
                  ? `Nothing was saved. Fix ${plural(result.errors.length, 'this problem', `these ${result.errors.length} problems`)} in ${file?.name}, then choose it again.`
                  : `Read ${file?.name}: ${summary(kind, result)}. Nothing is saved yet.`}
            </p>
            <Issues title="Problems" issues={result.errors} />
            <Issues title="Worth knowing" issues={result.warnings} />
          </>
        ) : null}
      </div>
    </Dialog>
  );
}
