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

  test('отправка сообщения в чат: ввод текста и отправка', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(userEmail);
    await page.getByLabel('Пароль').fill(userPassword);
    await page.getByRole('button', { name: 'Войти' }).click();
    await page.waitForURL((url) => !url.toString().includes('/login'), { timeout: 15000 });

    await page.goto('/chat');
    await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

    // Если нет сессий — создаём новую (кнопка «Новый чат» в сайдбаре или «Новая»)
    const newChatBtn = page.getByRole('button', { name: 'Новый чат' });
    const newBtn = page.getByRole('button', { name: 'Новая' });
    if (await newChatBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await newChatBtn.click();
    } else if (await newBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await newBtn.click();
    }

    const input = page.getByPlaceholder('Введите ваш вопрос здесь...').or(page.getByRole('textbox'));
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.fill('E2E тест сообщения');
    await input.press('Enter');

    // Сообщение пользователя должно отобразиться в чате
    await expect(page.getByText('E2E тест сообщения')).toBeVisible({ timeout: 10000 });
  });
});
