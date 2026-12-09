import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import useSWR from 'swr';
import { useTranslation } from 'next-i18next';
import PuzzleWorkspace from '@/components/amilcar/puzzle/PuzzleWorkspace';
import en from '@/locales/en/puzzle.json';
import fr from '@/locales/fr/puzzle.json';
import enCatalog from '@/locales/en/csc/iso-2022.json';
import frCatalog from '@/locales/fr/csc/iso-2022.json';

jest.mock('swr', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('next-i18next', () => ({ useTranslation: jest.fn() }));
jest.mock('../../../components/amilcar/puzzle/PuzzleGraph', () => ({
  __esModule: true,
  arrow: {},
  default: ({
    nodes,
    edges,
    selectNode,
    selectEdge,
  }: {
    nodes: { id: string; data: { name: string } }[];
    edges: { id: string; label: string }[];
    selectNode: (id: string) => void;
    selectEdge: (id: string) => void;
  }) => (
    <>
      {nodes.map((node) => (
        <button key={node.id} onClick={() => selectNode(node.id)}>
          {node.data.name}
        </button>
      ))}
      {edges.map((edge) => (
        <button key={edge.id} onClick={() => selectEdge(edge.id)}>
          {edge.label}
        </button>
      ))}
    </>
  ),
}));

const risk = {
  id: 'risk-id',
  kind: 'RISK',
  reference: 1,
  name: 'Portal access',
  active: true,
  registeredAt: '2026-12-07T12:00:00Z',
  generation: 1,
};
const control = {
  ...risk,
  id: 'control-id',
  kind: 'CONTROL',
  reference: '["iso-2022","iso-2022-a-8-5"]',
  name: 'Secure authentication',
};
const edge = {
  id: 'edge-id',
  type: 'MITIGATED_BY',
  provenance: 'AMILCAR_MANUAL',
  createdAt: risk.registeredAt,
};
const mockSWR = jest.mocked(useSWR);

function translate(locale: 'en' | 'fr') {
  const catalog = locale === 'fr' ? frCatalog : enCatalog;
  const controlLabels = catalog.controls['iso-2022-a-8-5'];
  const labels: Record<string, string> = {
    ...(locale === 'fr' ? fr : en),
    'csc/iso-2022:controls.iso-2022-a-8-5.code': controlLabels.code,
    'csc/iso-2022:controls.iso-2022-a-8-5.control': controlLabels.control,
    'csc/iso-2022:controls.iso-2022-a-8-5.requirements':
      controlLabels.requirements,
    'common:statuses.planned.label': locale === 'fr' ? 'Planifié' : 'Planned',
  };
  const translation = {
    t: (key: string, options?: { defaultValue?: string }) =>
      labels[key] ?? options?.defaultValue ?? key,
    i18n: { language: locale },
  };
  jest
    .mocked(useTranslation)
    .mockReturnValue(
      translation as unknown as ReturnType<typeof useTranslation>
    );
}

function mockViewer(canAuthor: boolean) {
  const row = {
    ...edge,
    source: risk,
    target: control,
    active: true,
    canDeactivate: canAuthor,
  };
  const explorer = { items: [row], nextCursor: 'demo-page' };
  const history = {
    items: [
      {
        ...row,
        kind: 'RELATIONSHIP_CREATED',
        occurredAt: edge.createdAt,
        actor: 'Demo Owner',
      },
      {
        ...row,
        id: 'deactivated-event',
        kind: 'RELATIONSHIP_DEACTIVATED',
        occurredAt: edge.createdAt,
        active: false,
        system: true,
      },
    ],
    nextCursor: null,
  };
  mockSWR.mockImplementation((key) => {
    const url = String(key);
    let data;
    if (url.includes('/relationships?')) data = explorer;
    if (url.endsWith('/history')) data = history;
    if (url.endsWith('/candidates'))
      data = { risks: [risk], controls: [control], canAuthor };
    if (url.endsWith('/risk-id'))
      data = {
        object: risk,
        businessContext: {
          kind: 'RISK',
          likelihood: 0,
          impact: 50,
          navigation: {
            href: '/teams/demo/tasks/1?tab=risk-management',
            labelKey: 'open-risk-management',
          },
        },
        outgoing: [{ ...edge, endpoint: control, canDeactivate: canAuthor }],
        incoming: [],
      };
    if (url.endsWith('/control-id'))
      data = {
        object: control,
        businessContext: {
          kind: 'CONTROL',
          framework: 'iso-2022',
          controlId: 'iso-2022-a-8-5',
          sectionId: 'technological',
          implementationStatus: 'planned',
          navigation: {
            href: '/teams/demo/csc?framework=iso-2022&section=technological&control=iso-2022-a-8-5',
            labelKey: 'open-cybersecurity-controls',
          },
        },
        incoming: [{ ...edge, endpoint: risk, canDeactivate: canAuthor }],
        outgoing: [],
      };
    return {
      data,
      error: undefined,
      mutate: jest.fn(),
      isLoading: false,
      isValidating: false,
    };
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  translate('en');
});

it('renders the authorized graph and inspects the risk, control and relationship', () => {
  mockViewer(true);
  render(<PuzzleWorkspace slug="demo" />);
  const canvas = within(screen.getByRole('region', { name: en.graph }));
  const inspector = within(
    screen.getByRole('complementary', { name: en.inspector })
  );
  expect(canvas.getByRole('button', { name: risk.name })).toBeVisible();
  fireEvent.click(
    canvas.getByRole('button', { name: /Secure authentication/ })
  );
  expect(
    inspector.getByRole('heading', { name: /Secure authentication/ })
  ).toBeVisible();
  expect(inspector.getByRole('heading', { name: en.incoming })).toBeVisible();
  fireEvent.click(canvas.getByRole('button', { name: risk.name }));
  expect(inspector.getByRole('heading', { name: risk.name })).toBeVisible();
  fireEvent.click(canvas.getByRole('button', { name: en['mitigated-by'] }));
  expect(inspector.getByText(en['provenance-AMILCAR_MANUAL'])).toBeVisible();
  expect(inspector.getByRole('button', { name: en.deactivate })).toBeVisible();
});

it.each([
  ['OWNER', true],
  ['ADMIN', true],
  ['MEMBER', false],
  ['AUDITOR', false],
])('honors the server authoring capability for %s', (_, canAuthor) => {
  mockViewer(canAuthor);
  render(<PuzzleWorkspace slug="demo" />);
  expect(Boolean(screen.queryByRole('button', { name: en.add }))).toBe(
    canAuthor
  );
});

it('renders loading and empty states', () => {
  mockSWR.mockReturnValue({
    data: undefined,
    error: undefined,
    mutate: jest.fn(),
    isLoading: true,
    isValidating: true,
  });
  const { rerender } = render(<PuzzleWorkspace slug="demo" />);
  expect(screen.getByRole('status')).toHaveTextContent(en.loading);
  mockSWR.mockImplementation((key) => ({
    data: key ? { risks: [], controls: [], canAuthor: false } : undefined,
    error: undefined,
    mutate: jest.fn(),
    isLoading: false,
    isValidating: false,
  }));
  rerender(<PuzzleWorkspace slug="demo" />);
  expect(screen.getByRole('status')).toHaveTextContent(en['no-risks']);
});

it('uses a localized safe error and supports retry', () => {
  const mutate = jest.fn();
  mockSWR.mockReturnValue({
    data: undefined,
    error: new Error('Sensitive detail'),
    mutate,
    isLoading: false,
    isValidating: false,
  });
  render(<PuzzleWorkspace slug="demo" />);
  expect(screen.getByRole('alert')).toHaveTextContent(en['load-error']);
  expect(screen.queryByText('Sensitive detail')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: en.retry }));
  expect(mutate).toHaveBeenCalled();
});

it.each(['en', 'fr'] as const)(
  'renders workspace and edge labels in %s',
  (locale) => {
    translate(locale);
    mockViewer(true);
    render(<PuzzleWorkspace slug="demo" />);
    const labels = locale === 'fr' ? fr : en;
    expect(screen.getByText(labels.subtitle)).toBeVisible();
    expect(
      screen.getByRole('button', { name: labels['mitigated-by'] })
    ).toBeVisible();
    expect(screen.getByRole('button', { name: labels.add })).toBeVisible();
  }
);

it('opens the Explorer, loads another page and selects the target in Graph and Object 360', async () => {
  mockViewer(true);
  const oldFetch = global.fetch;
  const fetchPage = jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      items: [
        {
          ...edge,
          id: 'second',
          source: { ...risk, name: 'Second risk' },
          target: control,
          active: false,
        },
      ],
      nextCursor: null,
    }),
  });
  global.fetch = fetchPage;
  try {
    render(<PuzzleWorkspace slug="demo" />);
    expect(
      screen.getByRole('button', { name: en['graph-tab'] })
    ).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(
      screen.getByRole('button', { name: en['relationships-tab'] })
    );
    expect(screen.getByRole('table')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: en['load-more'] }));
    expect(await screen.findByText('Second risk')).toBeVisible();
    expect(fetchPage.mock.calls[0][0]).toContain(
      'active=true&cursor=demo-page'
    );
    fireEvent.click(
      screen.getAllByRole('button', { name: /Secure authentication/ })[0]
    );
    expect(
      screen.getByRole('button', { name: en['graph-tab'] })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(
        screen.getByRole('complementary', { name: en.inspector })
      ).getByRole('heading', { name: /Secure authentication/ })
    ).toBeVisible();
  } finally {
    global.fetch = oldFetch;
  }
});

it.each(['en', 'fr'] as const)(
  'renders the activity timeline and read-only explorer in %s',
  (locale) => {
    translate(locale);
    mockViewer(false);
    const labels = locale === 'fr' ? fr : en;
    render(<PuzzleWorkspace slug="demo" />);
    fireEvent.click(
      screen.getByRole('button', { name: labels['relationships-tab'] })
    );
    expect(
      screen.getByRole('heading', { name: labels.explorer })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: labels.deactivate })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: labels.history }));
    expect(
      screen.getByRole('heading', {
        name: labels['event-RELATIONSHIP_CREATED'],
      })
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        name: labels['event-RELATIONSHIP_DEACTIVATED'],
      })
    ).toBeVisible();
    expect(screen.getByText('Demo Owner')).toBeVisible();
    expect(screen.getByText(labels['system-actor'])).toBeVisible();
  }
);

it.each(['relationships-tab', 'history'] as const)(
  'renders loading, empty and safe failure for %s',
  (tab) => {
    const read = {
      data: undefined,
      error: undefined,
      mutate: jest.fn(),
      isLoading: true,
      isValidating: false,
    };
    mockSWR.mockReturnValue(read);
    const { rerender } = render(<PuzzleWorkspace slug="demo" />);
    fireEvent.click(screen.getByRole('button', { name: en[tab] }));
    expect(screen.getByRole('status')).toHaveTextContent(en.loading);
    mockSWR.mockImplementation((key) => ({
      ...read,
      data: !key
        ? undefined
        : String(key).includes('/candidates')
          ? { risks: [], controls: [] }
          : { items: [], nextCursor: null },
    }));
    rerender(<PuzzleWorkspace slug="demo" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      en[tab === 'history' ? 'history-empty' : 'explorer-empty']
    );
    mockSWR.mockReturnValue({ ...read, error: new Error('internal trace') });
    rerender(<PuzzleWorkspace slug="demo" />);
    expect(screen.getByRole('alert')).toHaveTextContent(en['load-error']);
    expect(screen.queryByText('internal trace')).not.toBeInTheDocument();
  }
);

it('renders French business fields and the localized Control catalog entry', () => {
  translate('fr');
  mockViewer(true);
  render(<PuzzleWorkspace slug="demo" />);
  const canvas = within(screen.getByRole('region', { name: fr.graph }));
  const inspector = within(
    screen.getByRole('complementary', { name: fr.inspector })
  );
  expect(
    inspector.getByRole('heading', { name: fr['business-context'] })
  ).toBeVisible();
  expect(inspector.getByText(fr.likelihood)).toBeVisible();
  expect(inspector.getByText(/^0\s*%$/)).toBeVisible();
  expect(inspector.queryByText(fr.treatment)).toBeNull();
  const controlLabel = frCatalog.controls['iso-2022-a-8-5'];
  fireEvent.click(canvas.getByRole('button', { name: controlLabel.control }));
  expect(
    inspector.getByRole('heading', {
      name: controlLabel.code + ' · ' + controlLabel.control,
    })
  ).toBeVisible();
  expect(inspector.getByText('ISO/IEC 27001:2022')).toBeVisible();
  expect(inspector.getByText('Planifié')).toBeVisible();
});

it.each([
  ['en', en],
  ['fr', fr],
] as const)(
  'renders server-issued source actions in %s with canonical routes',
  (locale, labels) => {
    translate(locale);
    mockViewer(true);
    render(<PuzzleWorkspace slug="demo" />);
    const inspector = within(
      screen.getByRole('complementary', { name: labels.inspector })
    );
    expect(
      inspector.getByRole('link', { name: labels['open-risk-management'] })
    ).toHaveAttribute('href', '/teams/demo/tasks/1?tab=risk-management');
    const title = (locale === 'fr' ? frCatalog : enCatalog).controls[
      'iso-2022-a-8-5'
    ].control;
    fireEvent.click(screen.getByRole('button', { name: title }));
    expect(
      inspector.getByRole('link', {
        name: labels['open-cybersecurity-controls'],
      })
    ).toHaveAttribute(
      'href',
      '/teams/demo/csc?framework=iso-2022&section=technological&control=iso-2022-a-8-5'
    );
  }
);
