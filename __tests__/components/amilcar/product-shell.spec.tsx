import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import ProductIdentity from '../../../components/amilcar/ProductIdentity';
import TeamNavigation from '../../../components/shared/shell/TeamNavigation';
import Puzzle, {
  getServerSideProps,
} from '../../../pages/teams/[slug]/amilcar/puzzle';
import { getTeamAccess } from 'lib/teams';
import useCanAccess from 'hooks/useCanAccess';
import { createMockReq, createMockRes } from '../../helpers/mockReqRes';

jest.mock('lib/teams', () => ({ getTeamAccess: jest.fn() }));
jest.mock('../../../components/amilcar/puzzle/PuzzleGraph', () => () => null);
jest.mock('swr', () => (key: string | null) => ({
  data: key ? { risks: [], controls: [], canAuthor: false } : undefined,
}));
jest.mock('hooks/useCanAccess');
jest.mock('hooks/useTeamTasks', () => () => ({ tasks: [] }));
jest.mock('hooks/useTeam', () => () => ({ team: null }));
jest.mock('hooks/useIAP', () => () => ({ teamCourses: [] }));
jest.mock('hooks/fleets/useAssetModuleAccess', () => ({
  useAssetModuleAccess: () => ({ isReady: false }),
}));
jest.mock('hooks/fleets/distributors/useAuditorStats', () => ({
  useAuditorStats: () => ({}),
}));
jest.mock('next-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) =>
      options?.defaultValue ?? key,
  }),
}));
jest.mock('next-i18next/serverSideTranslations', () => ({
  serverSideTranslations: jest.fn().mockResolvedValue({}),
}));

it('renders product identity and the Puzzle object filter', () => {
  render(
    <>
      <ProductIdentity />
      <Puzzle slug="demo" />
    </>
  );

  expect(screen.getByText('Amilcar GRC')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Puzzle' })).toBeInTheDocument();
  expect(screen.getByLabelText('object-type')).toBeInTheDocument();
});

it('keeps primary destinations and respects existing module permissions', () => {
  jest.mocked(useCanAccess).mockReturnValue({
    canAccess: (resource) => ['team', 'rm', 'csc'].includes(resource),
    isLoading: false,
    isError: false,
  });
  const prefix = '/teams/demo';
  render(
    <TeamNavigation slug="demo" activePathname={prefix + '/amilcar/puzzle'} />
  );

  expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
    'href',
    prefix + '/dashboard'
  );
  expect(screen.getByRole('link', { name: 'all-tasks' })).toHaveAttribute(
    'href',
    prefix + '/tasks'
  );
  expect(screen.getByRole('link', { name: 'rm' })).toHaveAttribute(
    'href',
    prefix + '/risk-management'
  );
  expect(screen.getByRole('link', { name: 'csc' })).toHaveAttribute(
    'href',
    prefix + '/csc'
  );
  expect(screen.getByRole('link', { name: 'Puzzle' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  expect(screen.queryByRole('link', { name: 'iap' })).not.toBeInTheDocument();
  expect(
    screen.queryByRole('link', { name: 'Asset Management' })
  ).not.toBeInTheDocument();
});

it('uses the existing server-side team access result for Puzzle', async () => {
  const context = {
    req: createMockReq(),
    res: createMockRes(),
    query: { slug: 'demo' },
    resolvedUrl: '/teams/demo/amilcar/puzzle',
  };
  jest.mocked(getTeamAccess).mockResolvedValueOnce(null);

  await expect(getServerSideProps(context)).resolves.toEqual({
    notFound: true,
  });
  expect(getTeamAccess).toHaveBeenCalledWith(
    context.req,
    context.res,
    context.query
  );

  jest
    .mocked(getTeamAccess)
    .mockResolvedValueOnce({ team: { slug: 'demo' } } as NonNullable<
      Awaited<ReturnType<typeof getTeamAccess>>
    >);
  await expect(getServerSideProps(context)).resolves.toEqual({
    props: { slug: 'demo' },
  });
});
