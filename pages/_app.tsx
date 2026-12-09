import app from '@/lib/app';
import { product } from '@/lib/amilcar/product';
import { SessionProvider } from 'next-auth/react';
import { appWithTranslation } from 'next-i18next';
import Head from 'next/head';
import { Toaster } from 'react-hot-toast';
import type { AppPropsWithLayout } from 'types';
import { init } from '@socialgouv/matomo-next';

import '../styles/globals.css';
import '@xyflow/react/dist/style.css';
import '../styles/amilcar.css';
import 'quill/dist/quill.snow.css';
import '@uiw/react-md-editor/markdown-editor.css';
import '@uiw/react-markdown-preview/markdown.css';
import { useEffect } from 'react';
import env from '@/lib/env';
import { Theme, applyTheme } from '@/lib/theme';
import { AccountLayout } from '@/components/layouts';

function MyApp({ Component, pageProps }: AppPropsWithLayout) {
  const { session, ...props } = pageProps;

  useEffect(() => {
    // Add Matomo
    if (env.matomo.enabled && env.matomo.url && env.matomo.siteId) {
      init({
        url: env.matomo.url,
        siteId: env.matomo.siteId,
        disableCookies: true, // cookieless tracking — no consent banner needed
      });
    }

    if (env.darkModeEnabled) {
      applyTheme(localStorage.getItem('theme') as Theme);
    }
  }, []);

  const getLayout =
    Component.getLayout || ((page) => <AccountLayout>{page}</AccountLayout>);

  return (
    <>
      <Head>
        <title>{app.name}</title>
        <link rel="icon" href={product.iconUrl} type="image/png" />
        <meta name="description" content={product.description} />
        <meta property="og:site_name" content={product.name} />
        <meta property="og:description" content={product.description} />
      </Head>
      <SessionProvider session={session}>
        <Toaster toastOptions={{ duration: 4000 }} />
        {getLayout(<Component {...props} />)}
      </SessionProvider>
    </>
  );
}

export default appWithTranslation<never>(MyApp);
