import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import PuzzleWorkspace from '@/components/amilcar/puzzle/PuzzleWorkspace';
import { getTeamAccess } from '@/lib/teams';
import { getTranslationNamespaces } from '@/lib/i18n/getCscTranslationNamespaces';
import { getTeamCscIso } from '@/lib/properties';
import { product } from '@/lib/amilcar/product';

export default function Puzzle({ slug }: { slug: string }) {
  return (
    <>
      <Head>
        <title>{`${product.puzzle.name} | ${product.name}`}</title>
      </Head>
      <PuzzleWorkspace key={slug} slug={slug} />
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async ({
  req,
  res,
  query,
  locale,
}) => {
  const access = await getTeamAccess(req, res, query);
  if (!access) return { notFound: true };

  return {
    props: {
      slug: access.team.slug,
      ...(locale
        ? await serverSideTranslations(locale, [
            'common',
            'fleet',
            'puzzle',
            ...getTranslationNamespaces(getTeamCscIso(access.team.properties)),
          ])
        : {}),
    },
  };
};
