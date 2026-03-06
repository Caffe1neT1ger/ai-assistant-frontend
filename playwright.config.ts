import { defineConfig, devices } from '@playwright/test';

/**
 * E2E по плану: логин → чат → отправка сообщения;
 * логин под admin → админка → список агентов, пользователей, просмотр аудита.
 * Запуск: npm run test:e2e (перед этим: backend + frontend подняты, тестовые пользователи созданы).
 * Переменные: E2E_BASE_URL (default http://localhost:5173), E2E_USER_EMAIL, E2E_USER_PASSWORD, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { outputFolder: 'tests/report/playwright', open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  timeout: 15000,
  expect: { timeout: 5000 },
});
