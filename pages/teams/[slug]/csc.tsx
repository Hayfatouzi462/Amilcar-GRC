import { Error, Loading } from '@/components/shared';
import useTeam from 'hooks/useTeam';
import type { GetServerSidePropsContext } from 'next';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import { CscDashboard } from '@/components/interfaces/csc';
import { isAllowed } from 'models/user';
import {
  resolveCscSelection,
  type ExactControlSelection,
} from '@/lib/csc/source-selection';
import { getTeamAccess } from '@/lib/teams';
import { getTranslationNamespaces } from '@/lib/i18n/getCscTranslationNamespaces';

const Settings = ({
  selectedControl,
}: {
  selectedControl: ExactControlSelection | null;
}) => {
  const { t } = useTranslation('common');
  const { isLoading, isError, team } = useTeam();

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    return <Error message={isError.message} />;
  }

  if (!team) {
    return <Error message={t('errors.teamNotFound')} />;
  }

  return <CscDashboard team={team} selectedControl={selectedControl} />;
};

export async function getServerSideProps(context: GetServerSidePropsContext) {
  const { locale, req, res, query } = context;

  const access = await getTeamAccess(req, res, query);

  if (
    !access ||
    !isAllowed(access.teamMember.role, 'csc', 'read') ||
    !isAllowed(access.teamMember.role, 'team', 'read')
  ) {
    return {
      notFound: true,
    };
  }

  const frameworks = access.teamProperties.csc_iso ?? [];
  const selection = resolveCscSelection(frameworks, query);
  if (query.control !== undefined && !selection?.control)
    return { notFound: true };
  const cscTranslations = getTranslationNamespaces(frameworks);

  return {
    props: {
      selectedControl: selection?.control ? selection : null,
      ...(locale
        ? await serverSideTranslations(locale, ['common', ...cscTranslations])
        : {}),
    },
  };
}

export default Settings;
