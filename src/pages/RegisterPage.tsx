import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, message, Typography, Space, QRCode } from 'antd';
import { useAuthStore } from '@/stores/auth.store';
import { api } from '@/api/client';

type RegisterStep = 'form' | 'mfa-setup';

interface MFASetupResponse {
  secret: string;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { register, isAuthenticated, isLoading, checkAuth } = useAuthStore();
  const [step, setStep] = useState<RegisterStep>('form');
  const [registerFlowStarted, setRegisterFlowStarted] = useState(false);
  const [emailForMfa, setEmailForMfa] = useState<string>('');
  const [otpAuthUrl, setOtpAuthUrl] = useState<string | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const issuer = useMemo(() => 'Cloud Agent System', []);

  const buildOtpAuthUrl = (secret: string, email: string) => {
    const label = `${issuer}:${email}`;
    const params = new URLSearchParams({
      secret,
      issuer,
      digits: '6',
      period: '30',
    });
    return `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`;
  };

  useEffect(() => {
    // Раньше здесь был автоматический редирект авторизованного пользователя с /register на главную.
    // Это приводило к тому, что при обновлении страницы на шаге подключения TOTP
    // пользователь попадал сразу в главное меню, минуя обязательную настройку MFA.
    // Теперь мы не выполняем здесь навигацию, чтобы не ломать TOTP-флоу регистрации.
  }, [isAuthenticated, registerFlowStarted, navigate]);

  const onFinish = async (values: { email: string; password: string; name?: string }) => {
    try {
      setSubmitting(true);
      setRegisterFlowStarted(true);
      setEmailForMfa(values.email);
      // 1. Регистрируем пользователя
      await register(values.email, values.password, values.name);
      // 2. Выполняем вход для создания сессии
      await api.post('/api/v1/auth/login', {
        email: values.email,
        password: values.password,
      });
      // 3. Инициализируем MFA и получаем секрет
      const { data } = await api.post<MFASetupResponse>('/api/v1/auth/mfa/setup', {});
      setMfaSecret(data.secret);
      setOtpAuthUrl(buildOtpAuthUrl(data.secret, values.email));
      setStep('mfa-setup');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Ошибка регистрации');
      setSubmitting(false);
    }
  };

  const onEnableMfa = async (values: { code: string }) => {
    setSubmitting(true);
    try {
      await api.post('/api/v1/auth/mfa/enable', { code: values.code });
      await checkAuth();
      message.success('MFA успешно включена. Регистрация завершена, вы вошли в систему.');
      navigate('/', { replace: true });
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось включить MFA');
      setSubmitting(false);
    }
  };

  const renderContent = () => {
    if (step === 'mfa-setup') {
      return (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Typography.Paragraph>
            Добавьте аккаунт в приложение <strong>Google Authenticator</strong>:
            откройте приложение, нажмите «+» → «Сканировать QR‑код» и наведите камеру на код ниже
            либо выберите «Ввести ключ вручную» и вставьте секретный ключ, затем введите одноразовый
            код для завершения регистрации.
          </Typography.Paragraph>
          {otpAuthUrl && (
            <div style={{ textAlign: 'center' }}>
              <Typography.Paragraph>
                Отсканируйте QR‑код или используйте otpauth‑ссылку ниже для добавления токена:
              </Typography.Paragraph>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                <QRCode value={otpAuthUrl} size={176} />
              </div>
              <Typography.Text
                copyable
                style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}
              >
                {otpAuthUrl}
              </Typography.Text>
            </div>
          )}
          {mfaSecret && (
            <Typography.Paragraph>
              Секретный ключ:{' '}
              <Typography.Text copyable style={{ fontFamily: 'monospace' }}>
                {mfaSecret}
              </Typography.Text>
            </Typography.Paragraph>
          )}
          <Form layout="vertical" onFinish={onEnableMfa} requiredMark={false}>
            <Form.Item
              name="code"
              label="Код из приложения"
              rules={[{ required: true, message: 'Введите код' }]}
            >
              <Input placeholder="123456" size="large" autoFocus />
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={submitting}
                style={{ background: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
              >
                Подтвердить и завершить регистрацию
              </Button>
            </Form.Item>
          </Form>
        </Space>
      );
    }

    return (
      <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item
          name="email"
          label="Email"
          rules={[{ required: true, type: 'email' }]}
        >
          <Input placeholder="email@example.com" size="large" />
        </Form.Item>
        <Form.Item name="name" label="Имя">
          <Input placeholder="Имя" size="large" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Пароль"
          rules={[{ required: true }, { min: 6 }]}
        >
          <Input.Password placeholder="Пароль" size="large" />
        </Form.Item>
        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            block
            size="large"
            loading={isLoading || submitting}
            style={{ background: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
          >
            Зарегистрироваться
          </Button>
        </Form.Item>
        <div style={{ textAlign: 'center' }}>
          <Link to="/login">Войти</Link>
        </div>
      </Form>
    );
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        background: 'var(--color-bg-layout)',
        padding: 32,
        overflowY: 'auto',
      }}
    >
      <Card
        title="Регистрация"
        style={{
          width: 420,
          maxWidth: '100%',
          boxShadow: 'var(--shadow-base)',
        }}
      >
        {renderContent()}
      </Card>
    </div>
  );
}
