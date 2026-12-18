import { defineConfig } from '@playwright/test';
const baseURL = 'http://localhost:3101';

export default defineConfig({
  testDir: './tests/browser',
  testMatch: 'article-editor.spec.ts',
  use: { baseURL },
  webServer: {
    command: 'pnpm start --hostname localhost --port 3101',
    url: `${baseURL}/en/about`,
    timeout: 60_000,
    env: {
      AUTH_SECRET: 'local-admin-browser-regression-test-secret',
      AUTH_GITHUB_ID: 'local-browser-test',
      AUTH_GITHUB_SECRET: 'local-browser-test',
      AUTH_URL: baseURL,
    },
  },
});
