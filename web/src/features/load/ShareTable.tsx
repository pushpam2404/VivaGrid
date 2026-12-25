'use client';

import { useState } from 'react';
import { PointAt } from '@/features/timetable/PointAt';
import type { Day, ShareRow } from './share';
import styles from './load.module.css';

type SortKey = 'name' | 'total' | 'days';

export function ShareTable({ rows, days }: { rows: ReadonlyArray<ShareRow>; days: ReadonlyArray<Day> }) {
  const [sort, setSort] = useState<{ key: SortKey; up: boolean }>({ key: 'total', up: false });

  const value = (row: ShareRow) => (sort.key === 'days' ? row.perDay.size : row.total);
  const sorted = rows.toSorted((a, b) => {
    const byName = a.examiner.name.localeCompare(b.examiner.name);
    if (sort.key === 'name') {
      return sort.up ? byName : -byName;
    }
    return (sort.up ? value(a) - value(b) : value(b) - value(a)) || byName;
  });

  const most = Math.max(1, ...rows.map((row) => row.total));
  const even = rows.reduce((sum, row) => sum + row.total, 0) / rows.length;

  function heading(key: SortKey, label: string) {
    const active = sort.key === key;
    return (
      <button
        type="button"
        className={styles.sort}
        onClick={() => setSort({ key, up: active ? !sort.up : key === 'name' })}
      >
        {label}
        {active ? (sort.up ? ' ↑' : ' ↓') : ''}
      </button>
    );
  }

  const ariaSort = (key: SortKey) => {
    if (sort.key !== key) {
      return undefined;
    }
    return sort.up ? 'ascending' : 'descending';
  };

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col" className={styles.who} aria-sort={ariaSort('name')}>
            {heading('name', 'Examiner')}
          </th>
          <th scope="col" className={styles.picture} aria-sort={ariaSort('total')}>
            {heading('total', 'Vivas')}
            <div className={styles.bar}>
              <div className={styles.axis}>
                <span style={{ left: `${(even / most) * 100}%`, translate: `-${(even / most) * 100}%` }}>even share, {Number(even.toFixed(1))}</span>
              </div>
              <span className={styles.total} />
            </div>
          </th>
          {days.map((day) => (
            <th key={day.key} scope="col" className={styles.day}>
              {day.label}
            </th>
          ))}
          <th scope="col" className={styles.day} aria-sort={ariaSort('days')}>
            {heading('days', 'Days in')}
          </th>
        </tr>
      </thead>
      <tbody>
        {sorted.map((row) => (
          <tr key={row.examiner.id}>
            <th scope="row" className={styles.who}>
              <PointAt target={`examiner:${row.examiner.id}`} className={styles.name}>
                {row.examiner.name}
              </PointAt>
              <span className={styles.soft}>
                {row.examiner.code}, {row.examiner.subjects.join(', ') || 'no subjects'}
                {row.examiner.daily_limit === null ? '' : `, limit ${row.limit} a day`}
              </span>
            </th>
            <td className={styles.picture}>
              <div className={styles.bar}>
                <div className={styles.track}>
                  {days.flatMap((day) =>
                    Array.from({ length: row.perDay.get(day.key) ?? 0 }, (_, index) => (
                      <span
                        key={`${day.key}-${index}`}
                        className={index >= row.limit ? styles.over : styles.unit}
                        style={{ width: `${100 / most}%` }}
                        aria-hidden="true"
                      />
                    )),
                  )}
                  <span className={styles.even} style={{ left: `${(even / most) * 100}%` }} aria-hidden="true" />
                </div>
                <strong className={styles.total}>{row.total}</strong>
              </div>
            </td>
            {days.map((day) => {
              const count = row.perDay.get(day.key) ?? 0;
              return (
                <td key={day.key} data-day={day.label} className={count > row.limit ? styles.dayOver : styles.day}>
                  {count}
                  {count > row.limit ? ' (over)' : ''}
                </td>
              );
            })}
            <td data-day="Days in" className={styles.day}>
              {row.perDay.size}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
