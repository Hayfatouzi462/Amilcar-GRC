import { useState } from 'react';
import useSWR from 'swr';
import { useTranslation } from 'next-i18next';
import { Button } from '@/components/shadcn/ui/button';
import type {
  listHistory,
  listRelationships,
} from '@/lib/amilcar/puzzle/service';
import type { PuzzleObject } from './PuzzleWorkspace';
import { request, usePuzzleContinuation } from './usePuzzleContinuation';

type ExplorerPage = Awaited<ReturnType<typeof listRelationships>>;
type HistoryPage = Awaited<ReturnType<typeof listHistory>>;
export type Relationship = ExplorerPage['items'][number];
export type ObjectLabel = Pick<PuzzleObject, 'kind' | 'name'> & {
  reference?: string | number;
};

export function ContinueButton({
  more,
  busy,
  failed,
}: {
  more?: () => Promise<void>;
  busy: boolean;
  failed: boolean;
}) {
  const { t } = useTranslation('puzzle');
  return more ? (
    <div className="puzzle-continuation">
      {failed && <p role="alert">{t('load-error')}</p>}
      <Button
        className="puzzle-outline"
        variant="outline"
        disabled={busy}
        onClick={() => void more()}
      >
        {t(busy ? 'loading' : failed ? 'retry' : 'load-more')}
      </Button>
    </div>
  ) : null;
}

function useRecords<T>(url: string) {
  const read = useSWR<{ items: T[]; nextCursor: string | null }>(url, request);
  const base = read.error ? undefined : read.data;
  const page = usePuzzleContinuation(
    base,
    base?.items ?? [],
    base?.nextCursor,
    (cursor) =>
      request(
        url +
          (url.includes('?') ? '&' : '?') +
          'cursor=' +
          encodeURIComponent(cursor)
      )
  );
  return { read, page };
}

function ReadState({
  error,
  loading,
  empty,
  retry,
}: {
  error: unknown;
  loading: boolean;
  empty: string;
  retry: () => void;
}) {
  const { t } = useTranslation('puzzle');
  if (error)
    return (
      <div role="alert">
        <p>{t('load-error')}</p>
        <Button className="puzzle-outline" variant="outline" onClick={retry}>
          {t('retry')}
        </Button>
      </div>
    );
  return <p role="status">{loading ? t('loading') : empty}</p>;
}

export function RelationshipExplorer({
  api,
  nameOf,
  select,
  deactivate,
}: {
  api: string;
  nameOf: (item: ObjectLabel) => string;
  select: (row: Relationship, endpoint: 'source' | 'target') => void;
  deactivate: (row: Relationship) => void;
}) {
  const { t, i18n } = useTranslation('puzzle');
  const [filters, setFilters] = useState<Record<string, string>>({
    active: 'true',
  });
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value)
  );
  const { read, page } = useRecords<Relationship>(
    api + '/relationships?' + query
  );
  const columns = [
    'source',
    'source-kind',
    'relationship',
    'target',
    'target-kind',
    'provenance',
    'status',
    'created',
  ];
  const filterOptions = [
    { key: 'sourceKind', label: 'source-kind', options: [['RISK', 'risk']] },
    {
      key: 'targetKind',
      label: 'target-kind',
      options: [['CONTROL', 'control']],
    },
    {
      key: 'relationshipType',
      label: 'relationship-type',
      options: [['MITIGATED_BY', 'mitigated-by']],
    },
    {
      key: 'provenance',
      label: 'provenance',
      options: ['AMILCAR_MANUAL', 'UPSTREAM', 'IMPORT'].map((kind) => [
        kind,
        'provenance-' + kind,
      ]),
    },
    {
      key: 'active',
      label: 'status',
      options: [
        ['true', 'active'],
        ['false', 'inactive'],
      ],
    },
  ];
  return (
    <section className="puzzle-records" aria-label={t('explorer')}>
      <h2>{t('explorer')}</h2>
      <div className="puzzle-record-filters">
        {filterOptions.map(({ key, label, options }) => (
          <label key={key}>
            {t(label)}
            <select
              aria-label={t(label)}
              value={filters[key] ?? ''}
              onChange={(event) =>
                setFilters({ ...filters, [key]: event.target.value })
              }
            >
              <option value="">{t('any')}</option>
              {options.map(([value, label]) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {page.items.length ? (
        <div
          className="puzzle-table-scroll"
          tabIndex={0}
          role="region"
          aria-label={t('explorer')}
        >
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {t(column)}
                  </th>
                ))}
                <th scope="col">{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {page.items.map((row) => (
                <tr key={row.id}>
                  <td>
                    <button onClick={() => select(row, 'source')}>
                      {nameOf(row.source)}
                    </button>
                  </td>
                  <td>{t('risk')}</td>
                  <td>{t('mitigated-by')}</td>
                  <td>
                    <button onClick={() => select(row, 'target')}>
                      {nameOf(row.target)}
                    </button>
                  </td>
                  <td>{t('control')}</td>
                  <td>{t('provenance-' + row.provenance)}</td>
                  <td>{t(row.active ? 'active' : 'inactive')}</td>
                  <td>{formatDate(i18n?.language, row.createdAt)}</td>
                  <td>
                    {row.canDeactivate && (
                      <Button
                        className="puzzle-outline"
                        variant="outline"
                        size="sm"
                        onClick={() => deactivate(row)}
                      >
                        {t('deactivate')}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ReadState
          error={read.error}
          loading={!read.data}
          empty={t('explorer-empty')}
          retry={() => void read.mutate()}
        />
      )}
      <ContinueButton {...page} />
    </section>
  );
}

function formatDate(locale: string | undefined, value: Date) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function PuzzleHistory({
  api,
  nameOf,
}: {
  api: string;
  nameOf: (item: ObjectLabel) => string;
}) {
  const { t, i18n } = useTranslation('puzzle');
  const { read, page } = useRecords<HistoryPage['items'][number]>(
    api + '/history'
  );
  return (
    <section className="puzzle-records" aria-label={t('history')}>
      <h2>{t('history')}</h2>
      {page.items.length ? (
        <ol className="puzzle-timeline">
          {page.items.map((item) => (
            <li key={item.id}>
              <h3>{t('event-' + item.kind)}</h3>
              <p>
                {nameOf(item.source)}
                {item.target && (
                  <>
                    {' '}
                    · {t('mitigated-by')} → {nameOf(item.target)}
                  </>
                )}
              </p>
              <dl>
                <dt>{t('provenance')}</dt>
                <dd>{t('provenance-' + item.provenance)}</dd>
                <dt>{t('status')}</dt>
                <dd>{t(item.active ? 'active' : 'inactive')}</dd>
                <dt>{t('event-time')}</dt>
                <dd>{formatDate(i18n?.language, item.occurredAt)}</dd>
                <dt>{t('actor')}</dt>
                <dd>
                  {item.actor ??
                    t(item.system ? 'system-actor' : 'actor-unavailable')}
                </dd>
              </dl>
            </li>
          ))}
        </ol>
      ) : (
        <ReadState
          error={read.error}
          loading={!read.data}
          empty={t('history-empty')}
          retry={() => void read.mutate()}
        />
      )}
      <ContinueButton {...page} />
    </section>
  );
}
