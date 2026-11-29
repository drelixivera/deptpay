import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'lautech-logo.png'],
      manifest: {
        name: 'DeptPay',
        short_name: 'DeptPay',
        description: 'Secure Payment & Receipt Verification Portal',
        theme_color: '#065f46',
        background_color: '#0f172a',
        display: 'standalone',
        icons: [
          {
            src: 'icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any' // Split from maskable
          },
          {
            src: 'icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any' // Split from maskable
          },
          {
            src: 'icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable' // Dedicated maskable icon
          }
        ],
        // Add the screenshots here
        screenshots: [
          {
            src: 'icon-512x512.png', // Using the icon as a placeholder
            sizes: '512x512',
            type: 'image/png',
            form_factor: 'wide',
            label: 'DeptPay Desktop Dashboard'
          },
          {
            src: 'icon-512x512.png', // Using the icon as a placeholder
            sizes: '512x512',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'DeptPay Mobile Portal'
          }
        ]
      },
      workbox: {
        // SAFETY: Never cache Supabase database requests
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkOnly', // Always fetch fresh data
          }
        ]
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('@supabase')) {
            return 'vendor-supabase';
          }
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
})