import type {MetadataRoute} from 'next';
import {SITE_ICON} from '../lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/app',
    name: 'MoveAMotor',
    short_name: 'MoveAMotor',
    description: 'Your vehicle transport, all in one place.',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    lang: 'en-GB',
    // A full-height transparent pin would be clipped by a maskable icon crop.
    icons: [
      {src: '/market/pin-192.png', sizes: '192x192', type: 'image/png', purpose: 'any'},
      {src: '/market/pin-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
      {src: SITE_ICON, sizes: '1200x1200', type: 'image/png', purpose: 'any'},
    ],
  };
}
