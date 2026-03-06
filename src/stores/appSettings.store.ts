import { create } from 'zustand';

const THEME_KEY = 'app_theme';
const LANG_KEY = 'app_lang';
const DEFAULTS_KEY = 'app_default_chat_settings';
const FONT_SIZE_KEY = 'app_font_size';
const START_PAGE_KEY = 'app_start_page';

export type ThemeId = 'light' | 'dark';
export type LangId = 'ru' | 'en';
export type StartPageId = 'home' | 'last_session';

export interface DefaultChatSettings {
  context_size: number;
  streaming: boolean;
}

function getStoredTheme(): ThemeId {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'dark' || v === 'light') return v;
  } catch {}
  return 'light';
}

function getStoredLang(): LangId {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'ru' || v === 'en') return v;
  } catch {}
  return 'ru';
}

function getStoredDefaults(): DefaultChatSettings {
  try {
    const v = localStorage.getItem(DEFAULTS_KEY);
    if (v) {
      const parsed = JSON.parse(v) as DefaultChatSettings;
      if (typeof parsed.context_size === 'number' && typeof parsed.streaming === 'boolean')
        return parsed;
    }
  } catch {}
  return { context_size: 5, streaming: false };
}

function getStoredFontSize(): number {
  try {
    const v = Number(localStorage.getItem(FONT_SIZE_KEY));
    if (Number.isFinite(v) && v >= 10 && v <= 24) return v;
  } catch {}
  return 14;
}

function getStoredStartPage(): StartPageId {
  try {
    const v = localStorage.getItem(START_PAGE_KEY);
    if (v === 'home' || v === 'last_session') return v;
  } catch {}
  return 'home';
}

function applyTheme(theme: ThemeId) {
  document.documentElement.setAttribute('data-theme', theme);
}

function applyFontSize(size: number) {
  const clamped = Math.min(24, Math.max(10, size));
  document.documentElement.style.setProperty('--font-size-base', `${clamped}px`);
}

interface AppSettingsState {
  theme: ThemeId;
  lang: LangId;
  defaultChatSettings: DefaultChatSettings;
  fontSize: number;
  startPage: StartPageId;
  setTheme: (theme: ThemeId) => void;
  setLang: (lang: LangId) => void;
  setDefaultChatSettings: (s: Partial<DefaultChatSettings>) => void;
  setFontSize: (size: number) => void;
  setStartPage: (page: StartPageId) => void;
  hydrate: () => void;
}

export const useAppSettingsStore = create<AppSettingsState>((set, get) => ({
  theme: getStoredTheme(),
  lang: getStoredLang(),
  defaultChatSettings: getStoredDefaults(),
  fontSize: getStoredFontSize(),
  startPage: getStoredStartPage(),

  setTheme: (theme) => {
    localStorage.setItem(THEME_KEY, theme);
    applyTheme(theme);
    set({ theme });
  },

  setLang: (lang) => {
    localStorage.setItem(LANG_KEY, lang);
    set({ lang });
  },

  setDefaultChatSettings: (s) => {
    const prev = get().defaultChatSettings;
    const next = { ...prev, ...s };
    localStorage.setItem(DEFAULTS_KEY, JSON.stringify(next));
    set({ defaultChatSettings: next });
  },

  setFontSize: (size) => {
    const clamped = Math.min(24, Math.max(10, size));
    localStorage.setItem(FONT_SIZE_KEY, String(clamped));
    applyFontSize(clamped);
    set({ fontSize: clamped });
  },

  setStartPage: (page) => {
    localStorage.setItem(START_PAGE_KEY, page);
    set({ startPage: page });
  },

  hydrate: () => {
    const theme = getStoredTheme();
    const fontSize = getStoredFontSize();
    applyTheme(theme);
    applyFontSize(fontSize);
    set({
      theme,
      lang: getStoredLang(),
      defaultChatSettings: getStoredDefaults(),
      fontSize,
      startPage: getStoredStartPage(),
    });
  },
}));
