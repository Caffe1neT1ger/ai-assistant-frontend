# Frontend

React 18 + TypeScript + Vite + Ant Design (по плану и project-specs/6.1_Стек).

- Документация: [project-specs/6_ФРОНТЕНД/6.1_Стек](../ai-agent-docs/project-specs/6_ФРОНТЕНД/6.1_Стек.md)
- API backend: задаётся через `VITE_API_URL` (по умолчанию при proxy — `http://localhost:8005`)

## Тема и стили

Стиль в духе Сбербанка/Razor с зелёными акцентами. Все цвета и размеры вынесены в **глобальные CSS-переменные** в `src/styles/theme.css`. Чтобы изменить тему под себя:

1. Откройте `src/styles/theme.css`.
2. В блоке `:root` измените переменные:
   - `--color-primary`, `--color-primary-hover` — основной цвет и кнопки
   - `--color-bg-*` — фоны (layout, sidebar, header)
   - `--color-text`, `--color-text-secondary` — текст
   - `--radius-base`, `--shadow-*` — скругления и тени
   - `--font-family`, `--font-size-base` — шрифт

Опционально: тёмный сайдбар (как у Razor) включается атрибутом `data-theme-sidebar="dark"` на корне.

## Запуск

```bash
cp .env.example .env   # при необходимости задать VITE_API_URL
npm install
npm run dev            # http://localhost:5173
npm run build
```
