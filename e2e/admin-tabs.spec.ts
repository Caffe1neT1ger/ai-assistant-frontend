import { test, expect } from '@playwright/test';

const adminEmail = process.env.E2E_ADMIN_EMAIL ?? 'admin@test.local';
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? 'adminpass123';

test.describe('Админ-панель', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Вход')).toBeVisible({ timeout: 10000 });
    await page.getByLabel('Email').fill(adminEmail);
    await page.getByLabel('Пароль').fill(adminPassword);
    await page.getByRole('button', { name: 'Войти' }).click();
    await page.waitForURL((url) => !url.toString().includes('/login'), { timeout: 15000 });
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
  });

  test('отображается заголовок и вкладка Агенты', async ({ page }) => {
    await expect(page.getByText('Админ-панель')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Агенты' })).toBeVisible();
  });

  test('вкладки: Пользователи, Правила маршрутизации, Аудит', async ({ page }) => {
    await expect(page.getByRole('tab', { name: 'Пользователи' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Правила маршрутизации' })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Аудит' })).toBeVisible();
  });

  test('переключение на Пользователи и Аудит', async ({ page }) => {
    await page.getByRole('tab', { name: 'Пользователи' }).click();
    await expect(page.getByRole('tab', { name: 'Пользователи' })).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('tab', { name: 'Аудит' }).click();
    await expect(page.getByRole('tab', { name: 'Аудит' })).toHaveAttribute('aria-selected', 'true');
  });
});
