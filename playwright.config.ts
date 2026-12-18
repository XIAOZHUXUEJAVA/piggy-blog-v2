import { defineConfig } from '@playwright/test';

const baseURL = 'http://localhost:3100';

export default defineConfig({
  testDir: './tests/browser',
  testIgnore: 'article-editor.spec.ts',
  use: { baseURL },
  webServer: {
    command: 'pnpm start --hostname localhost --port 3100',
    url: `${baseURL}/en/about`,
    timeout: 60_000,
  },
});
