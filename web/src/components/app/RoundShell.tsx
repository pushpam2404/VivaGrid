'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useSWR from 'swr';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { DemoButton } from '@/components/site/DemoButton';
import { Empty } from '@/components/ui/Empty';
import { ErrorNote } from '@/components/ui/ErrorNote';
import { Popover } from '@/components/ui/Popover';
import { api } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';
import { RoundSteps } from './RoundSteps';
import styles from './app.module.css';

type RoundDetail = components['schemas']['RoundDetail'];
type RoundOut = components['schemas']['RoundOut'];
type RoundRequest = components['schemas']['RoundRequest'];
type EmailStatusOut = components['schemas']['EmailStatusOut'];

function formatCountdown(expiresAt: string, nowMs: number): string {
  const diffMs = Math.max(0, new Date(expiresAt).getTime() - nowMs);
  const totalMinutes = Math.floor(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} h ${minutes} min`;
}

export function RoundShell({ roundId, children }: { roundId: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  const { data: round, error: roundError } = useSWR<RoundDetail, ApiError>(
    `/rounds/${roundId}`,
    () => api<RoundDetail>(`/rounds/${roundId}`),
  );
  const { data: rounds } = useSWR<Array<RoundOut>>(
    round ? '/rounds' : null,
    () => api<Array<RoundOut>>('/rounds'),
  );
  const { data: requests } = useSWR<Array<RoundRequest>>(
    round ? `/rounds/${roundId}/requests` : null,
    () => api<Array<RoundRequest>>(`/rounds/${roundId}/requests`),
  );
  const { data: emailStatus } = useSWR<EmailStatusOut>(
    round ? `/rounds/${roundId}/emails` : null,
    () => api<EmailStatusOut>(`/rounds/${roundId}/emails`),
  );

  useEffect(() => {
    if (!round?.is_demo || !round.expires_at) {
      return;
    }
    const immediate = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      window.clearTimeout(immediate);
      window.clearInterval(interval);
    };
  }, [round?.is_demo, round?.expires_at]);

  useEffect(() => {
    if (!switcherOpen) {
      return;
    }
    function onDocClick(event: MouseEvent) {
      if (switcherRef.current && !event.composedPath().includes(switcherRef.current)) {
        setSwitcherOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSwitcherOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [switcherOpen]);

  const openRequests = requests?.filter((req) => req.status === 'open').length ?? 0;
  const sendable = round?.is_demo ? undefined : emailStatus;
  const waitingEmails = sendable?.waiting ?? 0;
  const failedEmails = sendable?.failed.length ?? 0;
  const messagesCount = openRequests + waitingEmails + failedEmails;
  const messagesMeaning = [
    waitingEmails > 0 ? `${waitingEmails} ${waitingEmails === 1 ? 'email' : 'emails'} not sent yet` : '',
    failedEmails > 0 ? `${failedEmails} ${failedEmails === 1 ? 'email' : 'emails'} failed to send` : '',
    openRequests > 0 ? `${openRequests} ${openRequests === 1 ? 'request' : 'requests'} to answer` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const base = `/rounds/${roundId}`;
  const views = [
    { href: `${base}/load`, label: "Each examiner’s share" },
    { href: `${base}/compare`, label: 'Compare two timetables' },
    { href: `${base}/history`, label: 'Earlier timetables' },
  ];
  const here = views.find((view) => pathname === view.href);
  const navItems = [
    { href: base, label: 'Timetable', active: pathname === base || here !== undefined },
    { href: `${base}/people`, label: 'People', active: pathname === `${base}/people` },
    {
      href: `${base}/notices`,
      label: 'Messages',
      active: pathname === `${base}/notices`,
      count: messagesCount > 0 ? messagesCount : undefined,
      meaning: messagesMeaning,
    },
  ];

  async function handleSignOut() {
    await api('/logout', { method: 'POST' }).catch(() => null);
    router.push('/');
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.left}>
            <Link href={round?.is_demo ? '/' : '/rounds'} className={styles.brand}>
              VivaGrid
            </Link>

            <div className={styles.roundSwitchWrap} ref={switcherRef}>
              <button
                type="button"
                className={styles.roundButton}
                aria-expanded={switcherOpen}
                aria-haspopup="menu"
                onClick={() => setSwitcherOpen((open) => !open)}
              >
                <span className={styles.roundName}>{round?.name ?? 'Round'}</span>
                <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
              </button>
              {switcherOpen ? (
                <div className={styles.roundPopover} role="menu">
                  {(rounds ?? []).map((item) => (
                    <Link
                      key={item.id}
                      href={`/rounds/${item.id}`}
                      role="menuitem"
                      className={[
                        styles.roundOption,
                        item.id === roundId ? styles.roundOptionActive : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => setSwitcherOpen(false)}
                    >
                      <span className={styles.roundName}>{item.name}</span>
                    </Link>
                  ))}
                  {!round?.is_demo ? (
                    <>
                      <div className={styles.roundOptionDivider} />
                      <Link
                        href="/rounds"
                        role="menuitem"
                        className={styles.roundOption}
                        onClick={() => setSwitcherOpen(false)}
                      >
                        All rounds
                      </Link>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <nav className={styles.nav} aria-label="Round navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={`${styles.navItem} ${item.active ? styles.navItemActive : ''}`}
                title={item.meaning || undefined}
              >
                {item.label}
                {item.count !== undefined ? (
                  <>
                    <span className={styles.navCount} aria-hidden="true">{item.count}</span>
                    <span className="sr-only">: {item.meaning}</span>
                  </>
                ) : null}
              </Link>
            ))}
          </nav>

          <div className={styles.right}>
            <button
              type="button"
              className={styles.signOut}
              onClick={() => {
                void handleSignOut();
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {round?.is_demo && round.expires_at ? (
        <div className={styles.demoStrip} role="region" aria-label="Demo round information">
          {nowMs !== null
            ? `This is a demo round with fictional data. It is deleted in ${formatCountdown(round.expires_at, nowMs)}.`
            : 'This is a demo round with fictional data. Demos last 24 hours.'}
        </div>
      ) : null}

      {round ? (
        <div className={styles.subHeader}>
          {here ? (
            <nav className={styles.views} aria-label="Timetable views">
              <Link href={base} className={styles.view}>
                <ArrowLeft size={16} aria-hidden="true" />
                <span>
                  Back<span className={styles.backTo}> to the timetable</span>
                </span>
              </Link>
              <div className={styles.viewLinks}>
                {views.map((view) => (
                  <Link
                    key={view.href}
                    href={view.href}
                    aria-current={pathname === view.href ? 'page' : undefined}
                    className={`${styles.view} ${pathname === view.href ? styles.viewActive : ''}`}
                  >
                    {view.label}
                  </Link>
                ))}
              </div>
              <div className={styles.viewMenu}>
                <Popover
                  label={
                    <>
                      {here.label}
                      <ChevronDown size={16} aria-hidden="true" />
                    </>
                  }
                >
                  {views.map((view) => (
                    <Link
                      key={view.href}
                      href={view.href}
                      aria-current={pathname === view.href ? 'page' : undefined}
                    >
                      {view.label}
                    </Link>
                  ))}
                </Popover>
              </div>
            </nav>
          ) : null}
          {round.live_timetable_id === null ? <RoundSteps roundId={roundId} /> : null}
        </div>
      ) : null}

      <main className={styles.main}>
        <div className={styles.sheet}>
          {roundError ? (
            <div className={styles.sheetError}>
              {roundError.status === 404 || roundError.status === 401 ? (
                <Empty
                  title={
                    roundError.status === 404
                      ? 'This demo has ended. Demos last 24 hours.'
                      : 'Sign in or start a demo to open this round.'
                  }
                  description={roundError.message}
                  actions={
                    <>
                      <DemoButton label="Start a new demo" />
                      <Link href="/sign-in">Coordinator sign in</Link>
                    </>
                  }
                />
              ) : (
                <ErrorNote error={roundError} />
              )}
            </div>
          ) : (
            children
          )}
        </div>
      </main>

      <footer className={styles.footer}>
        <span>VivaGrid. All times IST.</span>
        <div className={styles.footerLinks}>
          <a href="/api/docs" className={styles.footerLink}>
            API docs
          </a>
          <a
            href="https://github.com/pushpam2404/VivaGrid"
            target="_blank"
            rel="noreferrer"
            className={styles.footerLink}
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
