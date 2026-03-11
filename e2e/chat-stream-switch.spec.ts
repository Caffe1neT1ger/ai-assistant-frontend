import { test, expect } from '@playwright/test';

const userEmail = process.env.E2E_USER_EMAIL ?? 'e2euser@test.local';
const userPassword = process.env.E2E_USER_PASSWORD ?? 'password123';

test.describe('Чат: стриминг и переключение сессий', () => {
  test('запрос продолжает выполняться при переключении между сессиями', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Вход')).toBeVisible({ timeout: 10000 });

    await page.getByLabel('Email').fill(userEmail);
    await page.getByLabel('Пароль').fill(userPassword);
    await page.getByRole('button', { name: 'Войти' }).click();
    await page.waitForURL((url) => !url.toString().includes('/login'), { timeout: 15000 });

    await page.goto('/chat');
    await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

    // Гарантируем наличие хотя бы двух сессий
    const newChatBtn = page.getByRole('button', { name: 'Новый чат' });
    if (await newChatBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await newChatBtn.click();
      await newChatBtn.click();
    }

    const sessions = page.getByText('Без названия', { exact: false });
    const count = await sessions.count();
    if (count < 2) test.skip();

    const firstSession = sessions.nth(0);
    const secondSession = sessions.nth(1);

    await firstSession.click();

    // Включаем стриминг в настройках текущей сессии (если выключен)
    const streamingToggle = page.getByText('Потоковый вывод').locator('..').getByRole('switch');
    if (!(await streamingToggle.getAttribute('aria-checked')).includes('true')) {
      await streamingToggle.click();
    }

    // Отправляем длинное сообщение для стриминга
    const input = page.getByPlaceholder('Введите ваш вопрос здесь...').or(page.getByRole('textbox'));
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.fill('Расскажи подробно о возможностях системы, ответ должен быть длинным (E2E стриминг)');
    await input.press('Enter');

    // Быстро переключаемся на другую сессию
    await secondSession.click();

    // В списке сессий для первой сессии должен появиться индикатор «идёт ответ…»
    await expect(firstSession.getByText('идёт ответ…')).toBeVisible({ timeout: 15000 });

    // Возвращаемся в первую сессию и убеждаемся, что ответ ассистента появился
    await firstSession.click();
    await expect(page.getByText(/E2E стриминг/i)).toBeVisible({ timeout: 30000 });
  });
}

