import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const clientNodeModules = path.resolve(rootDir, './client/node_modules');
const serverNodeModules = path.resolve(rootDir, './server/node_modules');

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(rootDir, './client/src'),
      '@shared': path.resolve(rootDir, './shared'),
      '@testing-library/react': path.join(clientNodeModules, '@testing-library/react'),
      '@testing-library/jest-dom': path.resolve(rootDir, './node_modules/@testing-library/jest-dom'),
      'react/jsx-runtime': path.join(clientNodeModules, 'react/jsx-runtime.js'),
      'react/jsx-dev-runtime': path.join(clientNodeModules, 'react/jsx-dev-runtime.js'),
      'react-dom/client': path.join(clientNodeModules, 'react-dom/client.js'),
      'react-dom/test-utils': path.join(clientNodeModules, 'react-dom/test-utils.js'),
      react: path.join(clientNodeModules, 'react'),
      'react-dom': path.join(clientNodeModules, 'react-dom'),
      'react-router-dom': path.join(clientNodeModules, 'react-router-dom'),
      'react-redux': path.join(clientNodeModules, 'react-redux'),
      '@reduxjs/toolkit': path.join(clientNodeModules, '@reduxjs/toolkit'),
      i18next: path.join(clientNodeModules, 'i18next'),
      'react-i18next': path.join(clientNodeModules, 'react-i18next'),
      'lucide-react': path.join(clientNodeModules, 'lucide-react'),
      'framer-motion': path.join(clientNodeModules, 'framer-motion'),
      gsap: path.join(clientNodeModules, 'gsap'),
      'react-hot-toast': path.join(clientNodeModules, 'react-hot-toast'),
      firebase: path.join(clientNodeModules, 'firebase'),
      'firebase-admin': path.join(serverNodeModules, 'firebase-admin'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
