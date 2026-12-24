import { defineConfig } from '@playwright/test';
const externalBaseURL=process.env.BASE_URL;
export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  retries: 0,
  use: {
    baseURL: externalBaseURL || 'http://127.0.0.1:4173',
    headless: true,
    launchOptions: {
      channel: 'chrome',
      args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader']
    }
  },
  webServer: externalBaseURL ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  }
});
