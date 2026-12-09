import type { Team } from 'types';
import CscTabs, { MAPPING_MATRIX_TAB, type ActiveCscTab } from './CscTabs';
import {
  MATRIX_QUERY_VALUE,
  resolveCscSelection,
  type ExactControlSelection,
} from '@/lib/csc/source-selection';
import { useCallback } from 'react';
import { useRouter } from 'next/router';
import { ISO } from 'types';
import useISO from 'hooks/useISO';
import { Loading } from '@/components/shared';
import CscPanel from './CscPanel';
import MappingMatrixPanel from './MappingMatrixPanel';
import useTeamTasks from 'hooks/useTeamTasks';

const Dashboard = ({
  team,
  iso,
  selectedControl,
}: {
  team: Team;
  iso: ISO[];
  selectedControl: ExactControlSelection | null;
}) => {
  const router = useRouter();
  const { tasks, mutateTasks } = useTeamTasks(team.slug);

  // Active framework lives in the URL (?framework=) rather than local state so
  // the shell Header can read it too and size its record-count badge to match.
  const selection =
    resolveCscSelection(iso, router.query) ??
    resolveCscSelection(iso, { framework: router.query.framework });
  const framework = selection?.framework;
  const activeTab: ActiveCscTab =
    framework === MATRIX_QUERY_VALUE ? MAPPING_MATRIX_TAB : framework ?? iso[0];
  const focusedControl =
    selectedControl &&
    selection?.framework === selectedControl.framework &&
    selection.section === selectedControl.section &&
    selection.control === selectedControl.control
      ? selectedControl.control
      : undefined;

  const setActiveTab = useCallback(
    (tab: ActiveCscTab) => {
      if (tab === activeTab) return;
      const query = { ...router.query };
      delete query.section;
      delete query.control;
      const navigate = focusedControl ? router.push : router.replace;
      navigate(
        {
          pathname: router.pathname,
          query: {
            ...query,
            framework: tab === MAPPING_MATRIX_TAB ? MATRIX_QUERY_VALUE : tab,
          },
        },
        undefined,
        { shallow: !focusedControl }
      );
    },
    [router, activeTab, focusedControl]
  );

  if (!tasks) {
    return <Loading />;
  }

  return (
    <>
      <CscTabs
        frameworks={iso}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <div
        id="csc-tab-panel"
        role="tabpanel"
        aria-labelledby={
          activeTab === MAPPING_MATRIX_TAB
            ? 'csc-tab-matrix'
            : `csc-tab-${activeTab}`
        }
      >
        {activeTab === MAPPING_MATRIX_TAB ? (
          /* ── Mapping Matrix + Coverage Analysis tab ── */
          <MappingMatrixPanel enabledFrameworks={iso} />
        ) : (
          /* ── Standard framework control panel ── */
          <CscPanel
            key={activeTab}
            slug={team.slug}
            teamName={team.name}
            iso={activeTab as ISO}
            tasks={tasks}
            mutateTasks={mutateTasks}
            enabledFrameworks={iso}
            section={selection?.section}
            focusedControl={focusedControl}
          />
        )}
      </div>
    </>
  );
};

const WithISO = ({
  team,
  selectedControl,
}: {
  team: Team;
  selectedControl: ExactControlSelection | null;
}) => {
  const { ISO } = useISO(team);
  if (!ISO) return <Loading />;
  return <Dashboard team={team} iso={ISO} selectedControl={selectedControl} />;
};

export default WithISO;
