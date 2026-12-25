'use client';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ExternalLink } from 'lucide-react';
import { Button, Dialog, Empty, ErrorNote, Waiting, useToast } from '@/components/ui';
import { api } from '@/lib/api/client';
import { apiKeys } from '@/lib/api/hooks';
import type { Link } from '@/lib/api/types';
import { toErrorLike } from './helpers';
import styles from './people.module.css';

interface LinksPanelProps {
  roundId: string;
  search: string;
}

type KindFilter = 'all' | 'student' | 'examiner';

const KIND_FILTERS: Array<{ value: KindFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'student', label: 'Students' },
  { value: 'examiner', label: 'Examiners' },
];

export function LinksPanel({ roundId, search }: LinksPanelProps) {
  const { push } = useToast();
  const { data, error, isLoading, mutate } = useSWR<Array<Link>, unknown>(
    apiKeys.links(roundId),
    (path: string) => api<Array<Link>>(path),
  );
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [revokingTarget, setRevokingTarget] = useState<Link | null>(null);
  const [revokingBusy, setRevokingBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (data ?? []).filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.code.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query)
      );
    });
  }, [data, kindFilter, search]);

  async function copyLink(item: Link) {
    try {
      await navigator.clipboard.writeText(item.url);
      push({ message: `Copied private link for ${item.name}.` });
    } catch {
      push({ message: 'Could not copy to clipboard.', tone: 'correction' });
    }
  }

  async function confirmRevoke() {
    if (!revokingTarget) {
      return;
    }
    setRevokingBusy(true);
    setActionError(null);
    const kindSegment = revokingTarget.kind === 'student' ? 'students' : 'examiners';
    try {
      const updated = await api<Link>(
        `/rounds/${roundId}/${kindSegment}/${revokingTarget.id}/link/revoke`,
        { method: 'POST' },
      );
      await mutate(
        (current) =>
          current
            ? current.map((row) =>
                row.kind === updated.kind && row.id === updated.id ? updated : row,
              )
            : [updated],
        { revalidate: false },
      );
      push({ message: `Replaced private link for ${revokingTarget.name}.` });
      setRevokingTarget(null);
    } catch (error_) {
      setActionError(error_);
    } finally {
      setRevokingBusy(false);
    }
  }

  return (
    <div className={styles.body}>
      <div className={styles.linkFilters} role="group" aria-label="Filter private links">
        {KIND_FILTERS.map((filter) => (
          <Button
            key={filter.value}
            variant={kindFilter === filter.value ? 'secondary' : 'quiet'}
            size="compact"
            aria-pressed={kindFilter === filter.value}
            onClick={() => setKindFilter(filter.value)}
          >
            {filter.label}
          </Button>
        ))}
      </div>
      <p className={styles.note}>
        Each link opens one person’s own page without a password. Send it only to them.
      </p>

      <ErrorNote error={toErrorLike(error ?? actionError)} />

      {isLoading ? (
        <Waiting label="Loading private links." />
      ) : filtered.length === 0 ? (
        error ? null : (
          <Empty
            title={data?.length ? 'No one matches.' : 'No private links yet.'}
            description={
              data?.length
                ? 'Try another name or code.'
                : 'Add a student or examiner and their link appears here.'
            }
          />
        )
      ) : (
        <ul className={styles.rows} data-kind="links">
          {filtered.map((item) => (
            <li key={`${item.kind}-${item.id}`} className={styles.row}>
              <div className={styles.who}>
                <span className={styles.name}>{item.name}</span>
                <span className={styles.facts}>
                  <span>{item.code}</span>
                  <span>{item.kind}</span>
                </span>
              </div>
              <span className={styles.url} title={item.url}>
                {item.url}
              </span>
              <div className={styles.rowActions}>
                <Button size="compact" onClick={() => void copyLink(item)}>
                  Copy link<span className={styles.srOnly}> for {item.name}</span>
                </Button>
                {item.whatsapp_url ? (
                  <a
                    href={item.whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.external}
                  >
                    <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
                    WhatsApp<span className={styles.srOnly}> {item.name}</span>
                  </a>
                ) : null}
                <Button
                  variant="quiet"
                  size="compact"
                  onClick={() => {
                    setActionError(null);
                    setRevokingTarget(item);
                  }}
                >
                  Replace<span className={styles.srOnly}> the link for {item.name}</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={Boolean(revokingTarget)}
        onClose={() => setRevokingTarget(null)}
        title="Replace private link"
        footer={
          <div className={styles.dialogFooterEnd}>
            <Button
              variant="quiet"
              onClick={() => setRevokingTarget(null)}
              disabled={revokingBusy}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              busy={revokingBusy}
              onClick={() => {
                void confirmRevoke();
              }}
            >
              Replace link
            </Button>
          </div>
        }
      >
        <ErrorNote error={toErrorLike(actionError)} />
        <p>
          Replace the private link for <strong>{revokingTarget?.name}</strong>? The old link will
          stop working immediately.
        </p>
      </Dialog>
    </div>
  );
}
