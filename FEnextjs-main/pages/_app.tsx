import '../styles/globals.css';
import '../styles/mobile-responsive.css';
import type {AppProps} from 'next/app';
import {createTheme, NextUIProvider} from '@nextui-org/react';
import {ThemeProvider as NextThemesProvider} from 'next-themes';
import {Layout} from '../components/layout/layout';
import QueueIndicator from '../components/offline-queue/QueueIndicator';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { syncQueue } from '../utils/syncEngine';

const lightTheme = createTheme({
   type: 'light',
   theme: {
      colors: {},
   },
});

const darkTheme = createTheme({
   type: 'dark',
   theme: {
      colors: {},
   },
});

function MyApp({Component, pageProps}: AppProps) {
   const router = useRouter();
   
   // Pages that should NOT have the sidebar layout
   const publicPages = ['/', '/login', '/signup', '/forgot-password', '/reset-password'];
   const isPublicPage = publicPages.includes(router.pathname);

   useEffect(() => {
      syncQueue();
      window.addEventListener('online', syncQueue);
      return () => window.removeEventListener('online', syncQueue);
   }, [router.pathname]);

   return (
      <NextThemesProvider
         defaultTheme="system"
         attribute="class"
         value={{
            light: lightTheme.className,
            dark: darkTheme.className,
         }}
      >
         <NextUIProvider>
            {isPublicPage ? (
               <>
                  <Component {...pageProps} />
                  <QueueIndicator />
               </>
            ) : (
               <Layout>
                  <Component {...pageProps} />
                  <QueueIndicator />
               </Layout>
            )}
         </NextUIProvider>
      </NextThemesProvider>
   );
}

export default MyApp;
