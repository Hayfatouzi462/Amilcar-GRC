import { useTranslation } from 'next-i18next';
import { useState, type FormEvent } from 'react';
import {
  ArrowsPointingOutIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import useSWR, { mutate as refreshRecords } from 'swr';
import { Button } from '@/components/shadcn/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/shadcn/ui/dialog';
import type { listCandidates, object360 } from '@/lib/amilcar/puzzle/service';
import PuzzleGraph, { arrow, type GraphNode } from './PuzzleGraph';
import PuzzleInspector from './PuzzleInspector';
import {
  ContinueButton,
  PuzzleHistory,
  RelationshipExplorer,
  type ObjectLabel,
  type Relationship,
} from './PuzzleRecords';
import { request, usePuzzleContinuation } from './usePuzzleContinuation';

type Candidates = Awaited<ReturnType<typeof listCandidates>>;
export type ObjectView = Awaited<ReturnType<typeof object360>>;
export type PuzzleObject = ObjectView['object'];
export type PuzzleEdge = ObjectView['outgoing'][number];

type View = 'graph-tab' | 'relationships-tab' | 'history';
const byTaskNumber = (left: PuzzleObject, right: PuzzleObject) =>
  Number(left.reference) - Number(right.reference);

function useObjectEdges(
  api: string,
  base: ObjectView | undefined,
  direction: 'incoming' | 'outgoing'
) {
  const cursorName =
    direction === 'incoming' ? 'incomingCursor' : 'outgoingCursor';
  return usePuzzleContinuation(
    base,
    base?.[direction] ?? [],
    base?.[cursorName],
    async (cursor) => {
      const page: ObjectView = await request(
        api +
          '/objects/' +
          encodeURIComponent(base!.object.id) +
          '/relationships?' +
          cursorName +
          '=' +
          encodeURIComponent(cursor)
      );
      return { items: page[direction], nextCursor: page[cursorName] };
    }
  );
}

export default function PuzzleWorkspace({ slug }: { slug: string }) {
  const { t, i18n } = useTranslation('puzzle');
  const api = '/api/teams/' + encodeURIComponent(slug) + '/amilcar/puzzle';
  const [view, setView] = useState<View>('graph-tab');
  const [removing, setRemoving] = useState<{ id: string; name: string }>();
  const [root, setRoot] = useState('');
  const [node, setNode] = useState('');
  const [edgeId, setEdgeId] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [showEdges, setShowEdges] = useState(true);
  const [fit, setFit] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState<'add' | 'remove' | null>(null);
  const [source, setSource] = useState('');
  const [control, setControl] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const candidates = useSWR<Candidates>(api + '/candidates', request);
  const choices = candidates.error ? undefined : candidates.data;
  const available = usePuzzleContinuation(
    choices,
    choices?.risks ?? [],
    choices?.nextCursor,
    async (cursor) => {
      const page: Candidates = await request(
        api + '/candidates?cursor=' + encodeURIComponent(cursor)
      );
      return { items: page.risks, nextCursor: page.nextCursor };
    }
  );
  const risks = [...available.items].sort(byTaskNumber);
  const riskId = choices
    ? root || [...choices.risks].sort(byTaskNumber)[0]?.id
    : undefined;
  const graph = useSWR<ObjectView>(
    riskId ? api + '/objects/' + encodeURIComponent(riskId) : null,
    request
  );
  const data =
    !graph.error && graph.data?.object.id === riskId ? graph.data : undefined;
  const risk = data?.object ?? risks.find((item) => item.id === riskId);

  const graphOutgoing = useObjectEdges(api, data, 'outgoing');
  const graphIncoming = useObjectEdges(api, data, 'incoming');
  const relationships = graphOutgoing.items.filter(
    (edge) => edge.type === 'MITIGATED_BY' && edge.endpoint.kind === 'CONTROL'
  );
  const edge = relationships.find((item) => item.id === edgeId);
  const selected = riskId && node && node !== riskId ? node : undefined;
  const detail = useSWR<ObjectView>(
    selected && !edge ? api + '/objects/' + encodeURIComponent(selected) : null,
    request
  );
  const inspected =
    selected && !edge
      ? !detail.error && detail.data?.object.id === selected
        ? detail.data
        : undefined
      : data;
  const detailBase = selected && !edge ? inspected : undefined;
  const detailIncoming = useObjectEdges(api, detailBase, 'incoming');
  const detailOutgoing = useObjectEdges(api, detailBase, 'outgoing');

  function catalogLabel(reference: string, fallback: string) {
    const [framework, id] = JSON.parse(reference) as [string, string];
    const code = t('csc/' + framework + ':controls.' + id + '.code', {
      defaultValue: id,
    });
    const title = t('csc/' + framework + ':controls.' + id + '.control', {
      defaultValue: fallback,
    });
    return { code, title };
  }

  function catalogName(reference: string | number, fallback: string) {
    if (typeof reference !== 'string') return fallback;
    const { code, title } = catalogLabel(reference, fallback);
    return title === code ? title : code + ' · ' + title;
  }

  const nameOf = (item: ObjectLabel) =>
    item.kind === 'CONTROL' && item.reference !== undefined
      ? catalogName(item.reference, item.name)
      : item.name;
  const matches = (value: string) =>
    value
      .toLocaleLowerCase(i18n?.language)
      .includes(query.trim().toLocaleLowerCase(i18n?.language));
  const visibleRisks =
    kind === 'CONTROL'
      ? []
      : risks.filter((item) => matches(item.name + ' ' + item.reference));
  const visibleEdges =
    kind === 'RISK' || !showEdges
      ? []
      : relationships.filter(
          (item) =>
            !query.trim() ||
            matches(nameOf(item.endpoint)) ||
            (risk && matches(risk.name + ' ' + risk.reference))
        );
  const visibleControls = [
    ...new Map(
      visibleEdges.map(({ endpoint }) => [endpoint.id, endpoint])
    ).values(),
  ];
  const nodes: GraphNode[] = data
    ? [
        {
          id: data.object.id,
          type: 'puzzle',
          position: { x: 0, y: (Math.max(1, visibleControls.length) - 1) * 56 },
          data: {
            risk: true,
            name: data.object.name,
            caption:
              t('risk-caption', { reference: data.object.reference }) +
              ' · ' +
              t('active'),
          },
          selected: !edge && !selected,
        },
        ...visibleControls.map((endpoint, index): GraphNode => {
          const { code, title } = catalogLabel(
            String(endpoint.reference),
            endpoint.name
          );
          return {
            id: endpoint.id,
            type: 'puzzle',
            position: { x: 460, y: index * 112 },
            data: {
              risk: false,
              name: title,
              caption: code,
            },
            selected: !edge && endpoint.id === selected,
          };
        }),
      ]
    : [];

  function selectNode(id: string, openInspector = true) {
    setNode(id);
    setEdgeId('');
    if (openInspector && window.matchMedia?.('(max-width: 1199px)').matches)
      setDrawer(true);
  }

  function selectEdge(id: string) {
    setEdgeId(id);
    if (window.matchMedia?.('(max-width: 1199px)').matches) setDrawer(true);
  }

  function selectRelationship(
    row: Relationship,
    endpoint: 'source' | 'target'
  ) {
    setRoot(row.source.id);
    setQuery('');
    setKind('all');
    setShowEdges(true);
    setView('graph-tab');
    selectNode(row[endpoint].id);
  }

  function confirmRemove(id: string, name: string) {
    setRemoving({ id, name });
    setFailure(false);
    setDrawer(false);
    setModal('remove');
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !choices?.canAuthor || !modal) return;
    if (modal === 'add' && (!source || !control)) return;
    if (modal === 'remove' && !removing) return;
    setBusy(true);
    setFailure(false);
    setConfirmation('');
    try {
      if (modal === 'add') {
        await request(api + '/relationships', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ riskId: source, control }),
        });
        setRoot(source);
        selectNode(source, false);
        setKind('all');
        setShowEdges(true);
        setQuery('');
      } else {
        await request(api + '/relationships/' + removing?.id, {
          method: 'DELETE',
        });
        setEdgeId('');
      }
      setConfirmation(modal === 'add' ? 'saved' : 'removed');
      setModal(null);
      void graph.mutate();
      void detail.mutate();
      void refreshRecords(
        (key) =>
          typeof key === 'string' &&
          (key.startsWith(api + '/relationships?') || key === api + '/history')
      );
    } catch {
      setFailure(true);
    } finally {
      setBusy(false);
    }
  }

  const inspectorError = selected && !edge ? detail.error : graph.error;
  const inspector = (
    <PuzzleInspector
      view={inspected}
      edge={edge}
      nameOf={nameOf}
      loading={Boolean(riskId && !inspected && !inspectorError)}
      failed={Boolean(selected && !edge && inspectorError)}
      unavailable={inspectorError?.status === 404}
      retry={() => void (selected && !edge ? detail.mutate() : graph.mutate())}
      onEndpoint={(item) => {
        if (item.kind === 'RISK') setRoot(item.id);
        selectNode(item.id);
      }}
      incoming={detailBase ? detailIncoming : graphIncoming}
      outgoing={detailBase ? detailOutgoing : graphOutgoing}
      onHistory={() => {
        setDrawer(false);
        setView('history');
      }}
      onDeactivate={
        edge?.canDeactivate
          ? () => confirmRemove(edge.id, nameOf(edge.endpoint))
          : undefined
      }
    />
  );

  return (
    <section className="puzzle-workspace" aria-labelledby="puzzle-title">
      <header className="puzzle-toolbar">
        <div>
          <h1 id="puzzle-title">{t('title', { defaultValue: 'Puzzle' })}</h1>
          <p>{t('subtitle')}</p>
        </div>
        {view === 'graph-tab' && (
          <>
            <label className="puzzle-search">
              <MagnifyingGlassIcon aria-hidden="true" />
              <span className="sr-only">{t('search')}</span>
              <input
                type="search"
                placeholder={t('search')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <Button
              className="puzzle-outline"
              variant="outline"
              disabled={!data}
              onClick={() => setFit((value) => value + 1)}
            >
              <ArrowsPointingOutIcon />
              {t('fit')}
            </Button>
          </>
        )}
        {choices?.canAuthor && (
          <Button
            className="puzzle-primary"
            disabled={!risk || !choices.controls.length}
            onClick={() => {
              setSource(
                risks.find((item) => item.id === riskId)?.id ??
                  risks[0]?.id ??
                  ''
              );
              setControl('');
              setFailure(false);
              setModal('add');
            }}
          >
            <PlusIcon />
            {t('add')}
          </Button>
        )}
        {view === 'graph-tab' && (
          <Button
            className="puzzle-inspector-toggle puzzle-outline"
            variant="outline"
            onClick={() => setDrawer(true)}
          >
            {t('inspector')}
          </Button>
        )}
      </header>
      <nav className="puzzle-views" aria-label={t('views')}>
        {(['graph-tab', 'relationships-tab', 'history'] as const).map(
          (item) => (
            <Button
              key={item}
              variant="ghost"
              aria-pressed={view === item}
              onClick={() => setView(item)}
            >
              {t(item)}
            </Button>
          )
        )}
      </nav>
      {view === 'relationships-tab' && (
        <RelationshipExplorer
          api={api}
          nameOf={nameOf}
          select={selectRelationship}
          deactivate={(row) => confirmRemove(row.id, nameOf(row.target))}
        />
      )}
      {view === 'history' && <PuzzleHistory api={api} nameOf={nameOf} />}
      {view === 'graph-tab' && (
        <div className="puzzle-grid">
          <details className="puzzle-panel puzzle-filters" open>
            <summary>{t('filters')}</summary>
            <label>
              {t('object-type')}
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                <option value="all">{t('all')}</option>
                <option value="RISK">
                  {t('risk', { defaultValue: 'Risk' })}
                </option>
                <option value="CONTROL">{t('control')}</option>
              </select>
            </label>
            <label>
              {t('relationship-type')}
              <select
                value={showEdges ? 'mitigation' : 'none'}
                onChange={(event) =>
                  setShowEdges(event.target.value === 'mitigation')
                }
              >
                <option value="mitigation">{t('mitigated-by')}</option>
                <option value="none">{t('hide-relationships')}</option>
              </select>
            </label>
            <h2>{t('nearby')}</h2>
            {!visibleRisks.length && !visibleEdges.length && choices && (
              <p>{t('no-matches')}</p>
            )}
            <ul>
              {visibleRisks.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={risk?.id === item.id && !selected && !edge}
                    onClick={() => {
                      setRoot(item.id);
                      selectNode(item.id, false);
                    }}
                  >
                    <small>
                      {t('risk-caption', { reference: item.reference })}
                    </small>
                    {item.name}
                  </button>
                </li>
              ))}
              {visibleControls.map((endpoint) => (
                <li key={endpoint.id}>
                  <button
                    type="button"
                    aria-pressed={selected === endpoint.id && !edge}
                    onClick={() => selectNode(endpoint.id)}
                  >
                    <small>{t('control')}</small>
                    {nameOf(endpoint)}
                  </button>
                </li>
              ))}
            </ul>
            <ContinueButton {...available} />
          </details>
          <div className="puzzle-canvas" role="region" aria-label={t('graph')}>
            {candidates.error || graph.error ? (
              <div className="puzzle-message" role="alert">
                <p>{t('load-error')}</p>
                <Button
                  className="puzzle-outline"
                  variant="outline"
                  onClick={() =>
                    void (candidates.error
                      ? candidates.mutate()
                      : graph.mutate())
                  }
                >
                  {t('retry')}
                </Button>
              </div>
            ) : data ? (
              <>
                <PuzzleGraph
                  key={data.object.id}
                  nodes={nodes}
                  revision={
                    data.object.id +
                    ':' +
                    visibleEdges.map((item) => item.id).join(',') +
                    ':' +
                    fit
                  }
                  edges={visibleEdges.map((item) => ({
                    id: item.id,
                    source: data.object.id,
                    target: item.endpoint.id,
                    label: t('mitigated-by'),
                    markerEnd: arrow,
                    selected: edge?.id === item.id,
                    ariaLabel: t('edge-label', {
                      source: data.object.name,
                      target: nameOf(item.endpoint),
                    }),
                  }))}
                  selectNode={selectNode}
                  selectEdge={selectEdge}
                />
                {!visibleEdges.length && (
                  <p className="puzzle-canvas-note">
                    {t(
                      relationships.length ? 'no-matches' : 'no-relationships'
                    )}
                  </p>
                )}
              </>
            ) : (
              <div className="puzzle-message" role="status">
                {t(choices && !riskId ? 'no-risks' : 'loading')}
                {(!choices || riskId) && (
                  <span className="puzzle-skeleton" aria-hidden="true" />
                )}
              </div>
            )}
          </div>
          <aside
            className="puzzle-panel puzzle-inspector"
            aria-label={t('inspector')}
          >
            <h2>{t('inspector')}</h2>
            {inspector}
          </aside>
        </div>
      )}
      {confirmation && (
        <p className="puzzle-confirmation" role="status">
          {t(confirmation)}
        </p>
      )}
      <Dialog open={drawer && !modal} onOpenChange={setDrawer}>
        <DialogContent
          className="puzzle-dialog puzzle-drawer"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <DialogTitle>{t('inspector')}</DialogTitle>
          <DialogDescription className="sr-only">
            {t('inspector-description')}
          </DialogDescription>
          {inspector}
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(modal)}
        onOpenChange={(open) => {
          if (!open && !busy) setModal(null);
        }}
      >
        <DialogContent className="puzzle-dialog">
          <DialogTitle>
            {t(modal === 'remove' ? 'deactivate' : 'add')}
          </DialogTitle>
          <DialogDescription>
            {t(modal === 'remove' ? 'remove-description' : 'add-description')}
          </DialogDescription>
          <form onSubmit={(event) => void save(event)}>
            {modal === 'add' && (
              <>
                <label>
                  {t('source')}
                  <select
                    value={source}
                    aria-label={t('source')}
                    onChange={(event) => setSource(event.target.value)}
                    required
                  >
                    {risks.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('relationship-type')}
                  <input value={t('mitigated-by')} readOnly />
                </label>
                <label>
                  {t('target-type')}
                  <input value={t('control')} readOnly />
                </label>
                <label>
                  {t('target')}
                  <select
                    value={control}
                    aria-label={t('target')}
                    onChange={(event) => setControl(event.target.value)}
                    required
                  >
                    <option value="">{t('select-control')}</option>
                    {choices?.controls.map((item) => (
                      <option key={item.reference} value={item.reference}>
                        {catalogName(item.reference, item.name)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {modal === 'remove' && removing && <p>{removing.name}</p>}
            {failure && <p role="alert">{t('save-error')}</p>}
            <div className="puzzle-actions">
              <Button
                type="button"
                className="puzzle-outline"
                variant="outline"
                disabled={busy}
                onClick={() => setModal(null)}
              >
                {t('cancel')}
              </Button>
              <Button
                type="submit"
                className={modal === 'add' ? 'puzzle-primary' : undefined}
                variant={modal === 'remove' ? 'destructive' : 'default'}
                disabled={busy || (modal === 'add' && !control)}
              >
                {t(
                  busy ? 'saving' : modal === 'remove' ? 'deactivate' : 'save'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
