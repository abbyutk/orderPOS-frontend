import { Head, Html, Main, NextScript } from 'next/document';
import { config } from '@/config/env';
import { DEFAULT_THEME, resolveThemeName, THEMES } from '@/themes/registry';

/**
 * Picks the festival theme on the device (local date) before first paint, so a
 * statically built page never flashes the wrong theme.
 */
const themeScript = `(function(){try{
var resolve=${resolveThemeName.toString()};
var d=new Date(),p=function(n){return String(n).padStart(2,'0')};
var today=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
document.documentElement.setAttribute('data-theme',resolve(${JSON.stringify(THEMES)},${JSON.stringify(config.theme)},today));
}catch(e){document.documentElement.setAttribute('data-theme',${JSON.stringify(DEFAULT_THEME)});}})();`;

export default function Document() {
  return (
    <Html lang="en" data-theme={DEFAULT_THEME}>
      <Head>
        <meta name="theme-color" content="#fcf6f5" />
        <link rel="icon" href="/icons/fork.svg" type="image/svg+xml" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
