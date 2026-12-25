'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button, Dialog, ErrorNote, Waiting } from '@/components/ui';
import { api } from '@/lib/api/client';
import type { ImportResult } from '@/lib/api/types';
import { plural, toErrorLike } from './helpers';
import type { ImportKind } from './helpers';
import styles from './import.module.css';

interface ImportDialogProps {
  roundId: string;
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
    note: 'guide_code is their guide’s examiner code.',
  },
  rooms: { label: 'Rooms', columns: 'code, name', note: 'One room on each line.' },
  availability: {
    label: 'Free times',
    columns: 'kind, code, date, start, end',
    note: 'kind is student, examiner or room. Dates look like 2027-01-12, times like 09:30. Adds to what is already free.',
  },
};

/** Each kind needs the ones before it: students name a guide, free times name everyone. */
const ORDER: ReadonlyArray<ImportKind> = ['examiners', 'students', 'rooms', 'availability'];
const NEEDS: Record<ImportKind, ReadonlyArray<ImportKind>> = {
  examiners: [],
  students: ['examiners'],
  rooms: [],
  availability: ['examiners', 'students', 'rooms'],
};

/** One chosen file. No kind means its first line names none of ours. */
interface Chosen {
  file: File;
  kind: ImportKind | null;
  /** Null while it can only be checked once the files before it are in. */
  result: ImportResult | null;
}

async function kindOf(file: File): Promise<ImportKind | null> {
  // text() drops a byte order mark.
  const [firstLine] = (await file.text()).split(/\r?\n/, 1);
  const columns = new Set(firstLine.split(',').map((name) => name.replaceAll('"', '').trim().toLowerCase()));
  if (columns.has('kind') && columns.has('date')) {return 'availability';}
  if (columns.has('guide_code')) {return 'students';}
  if (columns.has('subjects')) {return 'examiners';}
  return columns.has('code') && columns.has('name') ? 'rooms' : null;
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

function verdict({ kind, result }: Chosen): string {
  if (!kind) {
    return 'The first line doesn’t match any of the four files.';
  }
  if (!result) {
    return 'Checked as it goes in, after the files it needs.';
  }
  if (result.errors.length > 0) {
    return `Not saved. ${result.errors.length} ${plural(result.errors.length, 'problem')} to fix.`;
  }
  return result.saved ? `Saved: ${summary(kind, result)}.` : `${summary(kind, result)}. Not saved yet.`;
}

export function ImportDialog({ roundId, hasExaminers, onClose, onImported }: ImportDialogProps) {
  const [chosen, setChosen] = useState<ReadonlyArray<Chosen>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const left = chosen.filter((item) => !item.result?.saved);
  const blocked = chosen.some((item) => !item.kind || (item.result && item.result.errors.length > 0));
  const guideMissing =
    !hasExaminers &&
    chosen.some((item) => item.kind === 'students') &&
    !chosen.some((item) => item.kind === 'examiners');

  function upload({ file, kind }: Chosen, dryRun: boolean) {
    const body = new FormData();
    body.append('file', file);
    return api<ImportResult>(`/rounds/${roundId}/imports/${kind}?dry_run=${dryRun}`, { method: 'POST', body });
  }

  async function choose(files: ReadonlyArray<File>) {
    if (files.length === 0) {return;}
    setBusy(true);
    setError(null);
    try {
      const kinds = await Promise.all(files.map(kindOf));
      const items = files
        .map((file, index): Chosen => ({ file, kind: kinds[index], result: null }))
        .toSorted((a, b) => (a.kind ? ORDER.indexOf(a.kind) : -1) - (b.kind ? ORDER.indexOf(b.kind) : -1));
      const checked = await Promise.all(
        items.map(async (item) => {
          const waits = !item.kind || NEEDS[item.kind].some((need) => kinds.includes(need));
          return waits ? item : { ...item, result: await upload(item, true) };
        }),
      );
      setChosen(checked);
    } catch (error_) {
      setError(error_);
    } finally {
      setBusy(false);
    }
  }

  async function importAll() {
    setBusy(true);
    setError(null);
    const saved: Array<string> = [];
    try {
      for (const item of left) {
        const result = await upload(item, false);
        setChosen((now) => now.map((other) => (other.file === item.file ? { ...other, result } : other)));
        if (!result.saved || !item.kind) {break;}
        saved.push(`${FILES[item.kind].label.toLowerCase()}: ${summary(item.kind, result)}`);
      }
    } catch (error_) {
      setError(error_);
    } finally {
      setBusy(false);
      if (saved.length > 0) {
        onImported(`Imported ${saved.join(', ')}.`);
      }
    }
  }

  const finished = chosen.length > 0 && left.length === 0;
  return (
    <Dialog
      open
      onClose={onClose}
      title="Import your CSV files"
      footer={
        finished ? (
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
              disabled={left.length === 0 || blocked || guideMissing}
              onClick={() => void importAll()}
            >
              Import {left.length > 1 ? `${left.length} files` : 'the file'}
            </Button>
          </>
        )
      }
    >
      <div className={styles.body}>
        <label
          className={styles.file}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            if (!busy) {
              void choose([...event.dataTransfer.files]);
            }
          }}
        >
          <span>Drop all your files here at once, or choose them.</span>
          <input
            type="file"
            accept=".csv,text/csv"
            multiple
            disabled={busy}
            // Cleared so that picking the same file again after fixing it checks it again.
            onClick={(event) => {
              event.currentTarget.value = '';
            }}
            onChange={(event) => void choose([...(event.target.files ?? [])])}
          />
          <span className={styles.limit}>UTF-8, up to 1 MB and 1,000 rows each. Nothing is saved until you press Import.</span>
        </label>

        <ErrorNote error={toErrorLike(error)} />
        {guideMissing ? (
          <p className={styles.problem}>Add the examiners file too. Every student needs one as their guide.</p>
        ) : null}
        {busy && chosen.length === 0 ? <Waiting label="Reading the files." /> : null}

        {chosen.length > 0 ? (
          <ul className={styles.chosen} aria-live="polite">
            {chosen.map((item) => (
              <li key={`${item.file.name}-${item.file.size}`}>
                <strong>{item.kind ? FILES[item.kind].label : 'Not recognised'}</strong>
                <span className={styles.limit}>{item.file.name}</span>
                <p className={!item.kind || item.result?.errors.length ? styles.problem : undefined}>{verdict(item)}</p>
                <Issues title="Problems" issues={item.result?.errors ?? []} />
                <Issues title="Worth knowing" issues={item.result?.warnings ?? []} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className={styles.chosen}>
            {ORDER.map((kind) => (
              <li key={kind} className={styles.need}>
                <strong>{FILES[kind].label}</strong>
                <p>
                  First line: <code>{FILES[kind].columns}</code>
                  {FILES[kind].optional ? (
                    <>
                      . You can add <code>{FILES[kind].optional}</code>
                    </>
                  ) : null}
                </p>
                <p>{FILES[kind].note}</p>
                <a href={`/api/imports/${kind}/template`} download={`${kind}.csv`} className={styles.template}>
                  <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                  Download an example
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
