import Head from 'next/head';
import { useTranslation } from 'next-i18next';
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';
import type { GetStaticProps } from 'next';
import { product } from '@/lib/amilcar/product';

export default function About() {
  const { t } = useTranslation('common');
  const source = `${product.upstream.repository}/tree/${product.upstream.revision}`;
  const files = `${product.upstream.repository}/blob/${product.upstream.revision}`;
  const linkStyle = 'text-ub-blue underline underline-offset-4';

  return (
    <article className="mx-auto max-w-3xl space-y-6 py-4">
      <Head>
        <title>{`About | ${product.name}`}</title>
      </Head>
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('shell-about-title', {
            defaultValue: 'About {{name}}',
            name: product.name,
          })}
        </h1>
        <p className="text-muted-foreground">{product.company}</p>
      </header>
      <section className="space-y-3 rounded-lg border bg-card p-5 text-card-foreground">
        <h2 className="text-lg font-semibold">
          {t('shell-open-source', { defaultValue: 'Open source' })}
        </h2>
        <p>
          {t('shell-about-upstream', {
            defaultValue:
              '{{name}} is built on open-source components including {{upstream}}.',
            name: product.name,
            upstream: product.upstream.name,
          })}
        </p>
        <p>
          {t('shell-upstream-copyright', {
            defaultValue:
              'Copyright in upstream code belongs to the upstream copyright holders. Copyright and attribution notices in the source distribution apply.',
          })}
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <a className={linkStyle} href={source}>
              {t('shell-upstream-notices', {
                defaultValue: '{{upstream}} source and notices',
                upstream: product.upstream.name,
              })}
            </a>
          </li>
          <li>
            <a className={linkStyle} href={`${files}/LICENSE`}>
              Apache License 2.0
            </a>
          </li>
          <li>
            <a className={linkStyle} href={`${files}/package-lock.json`}>
              {t('shell-third-party-inventory', {
                defaultValue: 'Third-party dependency inventory',
              })}
            </a>
          </li>
        </ul>
        <p>
          {t('shell-third-party-notices', {
            defaultValue:
              'Third-party components retain their own licenses and notices.',
          })}
        </p>
      </section>
    </article>
  );
}

export const getStaticProps: GetStaticProps = async ({ locale }) => ({
  props: locale
    ? await serverSideTranslations(locale, ['common', 'fleet'])
    : {},
});
