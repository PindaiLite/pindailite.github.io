import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'ScanLite Document Scanner',
        short_name: 'ScanLite',
        description: 'Pemindai dokumen sederhana dan offline',
        theme_color: '#111827',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: []
      },
      workbox: { navigateFallback: 'index.html' }
    })
  ]
});