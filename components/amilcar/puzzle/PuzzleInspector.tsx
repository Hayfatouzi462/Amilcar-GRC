import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { CSC_FRAMEWORK_TO_NAME } from '@/lib/csc/csc-frameworks';
import { useTranslation } from 'next-i18next';
import { Button } from '@/components/shadcn/ui/button';
import type { ObjectView, PuzzleEdge, PuzzleObject } from './PuzzleWorkspace';
import { ContinueButton } from './PuzzleRecords';

type Edges = {
  items: PuzzleEdge[];
  more?: () => Promise<void>;
  busy: boolean;
  failed: boolean;
};

export default function PuzzleInspector({
  view,
  edge,
  nameOf,
  onEndpoint,
  onDeactivate,
  loading,
  failed,
  unavailable,
  retry,
  incoming,
  outgoing,
  onHistory,
}: {
  view?: ObjectView;
  edge?: PuzzleEdge;
  nameOf: (object: PuzzleObject) => string;
  onEndpoint: (object: PuzzleObject) => void;
  onDeactivate?: () => void;
  loading: boolean;
  failed: boolean;
  unavailable: boolean;
  retry: () => void;
  incoming: Edges;
  outgoing: Edges;
  onHistory: () => void;
}) {
  const { t, i18n } = useTranslation('puzzle');
  const date = (value: Date) =>
    new Intl.DateTimeFormat(i18n?.language, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  const provenance = (item: PuzzleEdge) =>
    t('provenance-' + item.provenance, { defaultValue: item.provenance });
  if (unavailable) return <p role="status">{t('source-unavailable')}</p>;
  if (failed)
    return (
      <div role="alert">
        <p>{t('load-error')}</p>
        <Button className="puzzle-outline" variant="outline" onClick={retry}>
          {t('retry')}
        </Button>
      </div>
    );
  if (loading) return <p role="status">{t('loading')}</p>;
  if (!view) return <p>{t('select-object')}</p>;

  const context = view.businessContext;
  const percent = new Intl.NumberFormat(i18n?.language, {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const asPercent = (value: number | undefined) =>
    value === undefined ? undefined : percent.format(value / 100);
  const fields: [string, ReactNode][] = [];
  if (context?.kind === 'RISK') {
    fields.push(
      ['task', '#' + view.object.reference],
      ['impact-description', context.impactDescription],
      ['asset-owner', context.assetOwner],
      ['likelihood', asPercent(context.likelihood)],
      ['impact', asPercent(context.impact)],
      ['treatment', context.treatment],
      ['treatment-status', asPercent(context.treatmentStatus)]
    );
  }
  if (context?.kind === 'CONTROL') {
    const namespace = 'csc/' + context.framework;
    const controlKey = namespace + ':controls.' + context.controlId;
    fields.push(
      [
        'control-identifier',
        t(controlKey + '.code', { defaultValue: context.controlId }),
      ],
      ['framework', CSC_FRAMEWORK_TO_NAME[context.framework]],
      [
        'section',
        t(namespace + ':sections.' + context.sectionId + '.label', {
          defaultValue: '',
        }),
      ],
      [
        'implementation-status',
        context.implementationStatus
          ? t('common:statuses.' + context.implementationStatus + '.label')
          : undefined,
      ],
      [
        'control-guidance',
        t(controlKey + '.requirements', { defaultValue: '' }),
      ]
    );
  }

  function relationshipList(title: string, page: Edges) {
    const entries = page.items;
    return (
      <section>
        <h3>{title}</h3>
        {entries.length ? (
          <ul>
            {entries.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onEndpoint(item.endpoint)}>
                  <small>
                    {t('mitigated-by')} · {provenance(item)}
                  </small>
                  {nameOf(item.endpoint)}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>{t('no-relationships')}</p>
        )}
        <ContinueButton {...page} />
      </section>
    );
  }

  return (
    <div className="puzzle-inspector-content">
      {edge ? (
        <>
          <p className="puzzle-tag">{t('relationship-type')}</p>
          <h3>{t('mitigated-by')}</h3>
          <p>
            {nameOf(view.object)} → {nameOf(edge.endpoint)}
          </p>
          <dl>
            <dt>{t('provenance')}</dt>
            <dd>{provenance(edge)}</dd>
            <dt>{t('status')}</dt>
            <dd>{t('active')}</dd>
          </dl>
          <details open>
            <summary>{t('audit')}</summary>
            <dl>
              <dt>{t('created')}</dt>
              <dd>{date(edge.createdAt)}</dd>
              <dt>{t('created-by')}</dt>
              <dd>{t('actor-unavailable')}</dd>
            </dl>
            <Button
              className="puzzle-outline"
              variant="outline"
              onClick={onHistory}
            >
              {t('history')}
            </Button>
          </details>
          <details>
            <summary>{t('technical')}</summary>
            <dl>
              <dt>{t('relationship-id')}</dt>
              <dd>{edge.id}</dd>
            </dl>
          </details>
          {onDeactivate && (
            <Button
              className="puzzle-outline"
              variant="outline"
              onClick={onDeactivate}
            >
              {t('deactivate')}
            </Button>
          )}
        </>
      ) : (
        <>
          <p
            className="puzzle-tag"
            data-kind={view.object.kind === 'RISK' ? 'risk' : 'control'}
          >
            {t(view.object.kind === 'RISK' ? 'risk' : 'control')}
          </p>
          <h3>{nameOf(view.object)}</h3>
          <dl>
            <dt>{t('status')}</dt>
            <dd>{t(view.object.active ? 'active' : 'inactive')}</dd>
          </dl>
          {fields.length > 0 && (
            <section>
              <h3>{t('business-context')}</h3>
              <dl>
                {fields.map(([label, value]) =>
                  value === undefined || value === '' ? null : (
                    <Fragment key={label}>
                      <dt>{t(label)}</dt>
                      <dd>{value}</dd>
                    </Fragment>
                  )
                )}
              </dl>
            </section>
          )}
          {context?.navigation && (
            <Button asChild className="puzzle-outline" variant="outline">
              <Link href={context.navigation.href} prefetch={false}>
                {t(context.navigation.labelKey)}
              </Link>
            </Button>
          )}
          {relationshipList(t('outgoing'), outgoing)}
          {relationshipList(t('incoming'), incoming)}
          <section>
            <h3>{t('provenance')}</h3>
            <p>{t('upstream')}</p>
          </section>
          <details>
            <summary>{t('audit')}</summary>
            <dl>
              <dt>{t('registered')}</dt>
              <dd>{date(view.object.registeredAt)}</dd>
            </dl>
            <Button
              className="puzzle-outline"
              variant="outline"
              onClick={onHistory}
            >
              {t('history')}
            </Button>
          </details>
          <details>
            <summary>{t('technical')}</summary>
            <dl>
              <dt>{t('object-id')}</dt>
              <dd>{view.object.id}</dd>
              <dt>{t('source-reference')}</dt>
              <dd>{view.object.reference}</dd>
              <dt>{t('generation')}</dt>
              <dd>{view.object.generation}</dd>
            </dl>
          </details>
        </>
      )}
    </div>
  );
}
