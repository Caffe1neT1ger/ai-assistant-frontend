import { useState, useEffect } from 'react';
import { Form, Input, InputNumber, Select, Switch, Typography, Button, message, Slider, Radio } from 'antd';
import { useAppSettingsStore } from '@/stores/appSettings.store';
import { useAuthStore } from '@/stores/auth.store';
import type { ThemeId, LangId, StartPageId } from '@/stores/appSettings.store';
import styles from './SettingsPage.module.css';

const labels = {
  ru: {
    title: 'Настройки',
    profile: 'Профиль',
    profileHint: 'Имя отображается в интерфейсе.',
    name: 'Имя',
    email: 'Email',
    saveProfile: 'Сохранить',
    saved: 'Профиль сохранён',
    theme: 'Тема',
    themeLight: 'Светлая',
    themeDark: 'Тёмная',
    language: 'Язык интерфейса',
    langRu: 'Русский',
    langEn: 'English',
    defaults: 'Настройки по умолчанию',
    defaultsHint: 'Применяются к новым чатам и при открытии настроек чата.',
    contextSize: 'Размер контекста (сообщений)',
    streaming: 'Потоковый вывод',
    fontSize: 'Размер шрифта',
    startPage: 'Страница запуска',
    startHome: 'Домашняя страница',
    startLastSession: 'Последняя сессия',
  },
  en: {
    title: 'Settings',
    profile: 'Profile',
    profileHint: 'Name is displayed in the interface.',
    name: 'Name',
    email: 'Email',
    saveProfile: 'Save',
    saved: 'Profile saved',
    theme: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    language: 'Interface language',
    langRu: 'Russian',
    langEn: 'English',
    defaults: 'Default settings',
    defaultsHint: 'Applied to new chats and when opening chat settings.',
    contextSize: 'Context size (messages)',
    streaming: 'Streaming output',
    fontSize: 'Font size',
    startPage: 'Startup page',
    startHome: 'Home page',
    startLastSession: 'Last session',
  },
};

export function SettingsPage() {
  const {
    theme,
    lang,
    defaultChatSettings,
    fontSize,
    startPage,
    setTheme,
    setLang,
    setDefaultChatSettings,
    setFontSize,
    setStartPage,
  } = useAppSettingsStore();
  const { user, updateProfile } = useAuthStore();
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileName, setProfileName] = useState(user?.name ?? '');
  useEffect(() => {
    setProfileName(user?.name ?? '');
  }, [user?.name]);
  const t = labels[lang];

  const handleSaveProfile = async () => {
    setProfileSaving(true);
    try {
      await updateProfile({ name: profileName.trim() || null });
      message.success(t.saved);
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <Typography.Title level={4} style={{ color: 'var(--color-text)', marginBottom: 24 }}>
        {t.title}
      </Typography.Title>

      <Form layout="vertical" className={styles.form}>
        <div className={styles.section}>
          <Typography.Text strong style={{ color: 'var(--color-text)', display: 'block', marginBottom: 4 }}>
            {t.profile}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 12 }}>
            {t.profileHint}
          </Typography.Text>
          <Form.Item label={t.name}>
            <Input
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder={t.name}
              style={{ maxWidth: 320 }}
            />
          </Form.Item>
          <Form.Item label={t.email}>
            <Input value={user?.email ?? ''} disabled style={{ maxWidth: 320 }} />
          </Form.Item>
          <Button
            type="primary"
            loading={profileSaving}
            onClick={handleSaveProfile}
            style={{ marginBottom: 8 }}
          >
            {t.saveProfile}
          </Button>
        </div>

        <Form.Item label={t.theme}>
          <Select<ThemeId>
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: t.themeLight },
              { value: 'dark', label: t.themeDark },
            ]}
            style={{ width: 200 }}
          />
        </Form.Item>

        <Form.Item label={t.language}>
          <Select<LangId>
            value={lang}
            onChange={setLang}
            options={[
              { value: 'ru', label: t.langRu },
              { value: 'en', label: t.langEn },
            ]}
            style={{ width: 200 }}
          />
        </Form.Item>

        <Form.Item label={t.fontSize}>
          <Slider
            min={12}
            max={20}
            step={1}
            value={fontSize}
            onChange={(v) => {
              const val = Array.isArray(v) ? v[0] : v;
              setFontSize(val);
            }}
            style={{ maxWidth: 260 }}
          />
        </Form.Item>

        <Form.Item label={t.startPage}>
          <Radio.Group
            value={startPage}
            onChange={(e) => setStartPage(e.target.value as StartPageId)}
          >
            <Radio value="home">{t.startHome}</Radio>
            <Radio value="last_session">{t.startLastSession}</Radio>
          </Radio.Group>
        </Form.Item>

        <div className={styles.section}>
          <Typography.Text strong style={{ color: 'var(--color-text)', display: 'block', marginBottom: 4 }}>
            {t.defaults}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 12 }}>
            {t.defaultsHint}
          </Typography.Text>
          <Form.Item label={t.contextSize}>
            <InputNumber
              min={1}
              max={100}
              value={defaultChatSettings.context_size}
              onChange={(v) => v != null && setDefaultChatSettings({ context_size: v })}
              style={{ width: 120 }}
            />
          </Form.Item>
          <Form.Item label={t.streaming}>
            <Switch
              checked={defaultChatSettings.streaming}
              onChange={(v) => setDefaultChatSettings({ streaming: v })}
            />
          </Form.Item>
        </div>
      </Form>
    </div>
  );
}
