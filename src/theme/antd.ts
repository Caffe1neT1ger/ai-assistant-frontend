import type { ThemeConfig } from 'antd';

/**
 * Тема Ant Design на основе глобальных CSS-переменных (theme.css).
 * Цвета можно менять через :root в src/styles/theme.css.
 */
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: 'var(--color-primary)',
    colorPrimaryHover: 'var(--color-primary-hover)',
    colorPrimaryActive: 'var(--color-primary-active)',
    borderRadius: 8,
    fontFamily: 'var(--font-family)',
    fontSize: 14,
  },
  components: {
    Button: {
      primaryShadow: 'none',
      defaultShadow: 'none',
    },
    Layout: {
      headerBg: 'var(--color-bg-header)',
      siderBg: 'var(--color-bg-sidebar)',
      bodyBg: 'var(--color-bg-base)',
    },
    Menu: {
      darkItemBg: 'transparent',
      darkSubMenuItemBg: 'transparent',
      itemActiveBg: 'var(--color-primary-light)',
      itemSelectedBg: 'var(--color-primary-light)',
      itemSelectedColor: 'var(--color-primary)',
      itemHoverColor: 'var(--color-primary)',
    },
  },
};
