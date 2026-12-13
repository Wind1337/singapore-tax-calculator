/// <reference types="vitest/config" />
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { contentSecurityPolicy } from './csp.ts'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), contentSecurityPolicy()],
  build: {
    // The policy only lets fonts load from the site itself, so never inline one as a data: URL
    // (Vite would do so for the tiny Cyrillic subset of the font). Everything else keeps the default.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
    // Vite's module-preload polyfill calls fetch(), which the page never needs: every browser that
    // can run it supports <link rel="modulepreload">. Left out, the bundle has no fetch() at all.
    modulePreload: { polyfill: false },
    // One chunk is all the first-paint code there is, so splitting it gains nothing; silence the size warning.
    chunkSizeWarningLimit: 600,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Vitest blanks every stylesheet it imports. The tests that read a stylesheet's source as text
    // (`./App.module.css?raw`) need the real text; stylesheets imported any other way stay blank.
    css: { include: [/\.css\?raw$/] },
  },
})
