import large from '@dopaminita/mascots/assets/dopaminita/icon-512.png';
import type { APIRoute } from 'astro';
import { siteConfig } from '@/config/site';
import { wordsOf } from '@/i18n';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: siteConfig.name,
      short_name: siteConfig.name,
      description: wordsOf(siteConfig.defaultLocale).copy.meta.description,
      lang: siteConfig.defaultLocale,
      start_url: '/',
      scope: '/',
      display: 'browser',
      theme_color: siteConfig.themeColor.dark,
      background_color: siteConfig.themeColor.dark,
      icons: [
        { src: siteConfig.icon, sizes: '192x192', type: 'image/png' },
        { src: large.src, sizes: '512x512', type: 'image/png' },
      ],
    }),
    { headers: { 'content-type': 'application/manifest+json' } },
  );
