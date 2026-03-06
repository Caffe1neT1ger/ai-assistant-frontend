import { test, expect } from '@playwright/test';

const userEmail = process.env.E2E_USER_EMAIL ?? 'e2euser@test.local';
const userPassword = process.env.E2E_USER_PASSWORD ?? 'password123';

test.describe('Логин и чат', () => {
  test('логин → переход на главную → чат', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Вход')).toBeVisible({ timeout: 10000 });

    await page.getByLabel('Email').fill(userEmail);
    await page.getByLabel('Пароль').fill(userPassword);
    await page.getByRole('button', { name: 'Войти' }).click();

    await expect(page).toHaveURL(/\/(home|chat)?$/);
    await page.goto('/chat');
    await expect(page).toHaveURL(/\/chat/);
  });

  test('на странице чата есть область ввода или список сессий', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(userEmail);
    await page.getByLabel('Пароль').fill(userPassword);
    await page.getByRole('button', { name: 'Войти' }).click();
    await page.waitForURL((url) => !url.toString().includes('/login'), { timeout: 15000 });

    await page.goto('/chat');
    await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
    await expect(
      page.getByPlaceholder('Введите ваш вопрос здесь...').or(page.getByRole('textbox'))
    ).toBeVisible({ timeout: 10000 });
  });
});
