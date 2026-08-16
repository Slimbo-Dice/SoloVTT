import { defineConfig } from 'vitest/config';

// Standalone test config so unit tests run without loading the React/PWA
// build plugins — the tested logic is pure and needs no DOM.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
