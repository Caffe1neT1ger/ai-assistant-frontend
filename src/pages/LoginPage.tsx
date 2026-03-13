import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, message, Typography, Space, QRCode } from 'antd';
import { useAuthStore } from '@/stores/auth.store';
import { api } from '@/api/client';

type LoginStep = 'credentials' | 'mfa-verify' | 'mfa-setup';

interface MFASetupResponse {
  secret: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading, setAuthenticatedUser, user } = useAuthStore();
  const [step, setStep] = useState<LoginStep>('credentials');
  const [loginFlowStarted, setLoginFlowStarted] = useState(false);
  const [emailForMfa, setEmailForMfa] = useState<string>('');
  const [otpAuthUrl, setOtpAuthUrl] = useState<string | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mfaAttempts, setMfaAttempts] = useState(0);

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
    // Раньше здесь был редирект авторизованного пользователя с /login на главную.
    // Это позволяло при обновлении страницы на шаге TOTP попасть сразу в приложение,
    // минуя обязательное подключение и ввод кода. Теперь редирект убран, контроль
    // доступа реализован через ProtectedRoute с учётом обязательной MFA.
  }, [isAuthenticated, loginFlowStarted, navigate]);

  const onFinish = async (values: { email: string; password: string }) => {
    setSubmitting(true);
    try {
      setLoginFlowStarted(true);
      const { mfaRequired } = await login(values.email, values.password);
      setEmailForMfa(values.email);
      if (mfaRequired) {
        // MFA уже включена — сразу просим код для входа.
        setStep('mfa-verify');
        message.info('Введите код из Google Authenticator для завершения входа.');
        setSubmitting(false);
        return;
      }
      // MFA ещё не включена — сразу запускаем обязательную настройку без возможности пропуска.
      const { data } = await api.post<MFASetupResponse>('/api/v1/auth/mfa/setup', {});
      setMfaSecret(data.secret);
      setOtpAuthUrl(buildOtpAuthUrl(data.secret, values.email));
      setStep('mfa-setup');
      message.success('Учётная запись почти готова. Подключите Google Authenticator.');
      // Переходим на форму подключения TOTP с незаблокированной кнопкой.
      setSubmitting(false);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Ошибка входа или инициализации MFA');
      setSubmitting(false);
    }
  };

  const onVerifyMfa = async (values: { code: string }) => {
    setSubmitting(true);
    try {
      await api.post('/api/v1/auth/mfa/verify', { code: values.code });
      // После успешного подтверждения TOTP access‑токен уже в HttpOnly cookie.
      // Подтягиваем профиль и явно отмечаем пользователя как аутентифицированного,
      // чтобы ProtectedRoute не редиректил обратно на /login.
      const me = await api.get<{
        id: string;
        email: string;
        name?: string;
        role?: string;
        mfa_enabled?: boolean;
      }>('/api/v1/users/me');
      setAuthenticatedUser({
        id: me.data.id,
        email: me.data.email,
        name: me.data.name,
        role: me.data.role || 'user',
        mfaEnabled: me.data.mfa_enabled ?? true,
      });
      message.success('Вход выполнен.');
      navigate('/', { replace: true });
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      const invalidMessage = err.response?.data?.detail ?? 'Неверный код MFA.';
      const nextAttempts = mfaAttempts + 1;
      setMfaAttempts(nextAttempts);
      if (nextAttempts >= 3) {
        message.error(
          `${invalidMessage} Превышено количество попыток. Повторите вход с паролем.`
        );
        setLoginFlowStarted(false);
        setStep('credentials');
        navigate('/login', { replace: true });
      } else {
        const remaining = 3 - nextAttempts;
        message.info(`${invalidMessage} Осталось попыток: ${remaining}.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onEnableMfa = async (values: { code: string }) => {
    setSubmitting(true);
    try {
      await api.post('/api/v1/auth/mfa/enable', { code: values.code });
      // Пользователь уже был аутентифицирован до шага MFA‑настройки,
      // достаточно обновить локальное состояние, чтобы ProtectedRoute пропускал дальше.
      if (user) {
        setAuthenticatedUser({ ...user, mfaEnabled: true });
      }
      message.success('MFA успешно включена.');
      navigate('/', { replace: true });
    } catch (e: unknown) {
      const err = e as { response?: { data?: { detail?: string } } };
      message.error(err.response?.data?.detail ?? 'Не удалось включить MFA');
    } finally {
      setSubmitting(false);
    }
  };

  const renderContent = () => {
    if (step === 'mfa-verify') {
      return (
        <Form layout="vertical" onFinish={onVerifyMfa} requiredMark={false}>
          <Typography.Paragraph>
            Для этого аккаунта уже включена двухфакторная аутентификация. Введите код из
            приложения Google Authenticator.
          </Typography.Paragraph>
          <Form.Item
            name="code"
            label="Код из приложения"
            rules={[{ required: true, message: 'Введите код' }]}
          >
            <Input placeholder="123456" size="large" autoFocus />
          </Form.Item>
          <Form.Item>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={submitting}
                style={{ background: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
              >
                Подтвердить вход
              </Button>
              <Button
                block
                size="large"
                onClick={() => {
                  setStep('credentials');
                  setLoginFlowStarted(false);
                  setSubmitting(false);
                }}
              >
                Назад
              </Button>
            </Space>
          </Form.Item>
        </Form>
      );
    }

    if (step === 'mfa-setup') {
      return (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Typography.Paragraph>
            Добавьте аккаунт в приложение <strong>Google Authenticator</strong>:
            откройте приложение, нажмите «+» → «Сканировать QR‑код» и наведите камеру на код ниже
            либо выберите «Ввести ключ вручную» и вставьте секретный ключ, затем введите одноразовый
            код.
          </Typography.Paragraph>
          {otpAuthUrl && (
            <div style={{ textAlign: 'center' }}>
              <Typography.Paragraph>
                Отсканируйте QR‑код или используйте otpauth‑ссылку ниже для добавления токена:
              </Typography.Paragraph>
              <Space direction="vertical" style={{ width: '100%', alignItems: 'center' }}>
                <QRCode value={otpAuthUrl} size={176} />
                <Typography.Text
                  copyable
                  style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}
                >
                  {otpAuthUrl}
                </Typography.Text>
              </Space>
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
                Включить MFA и продолжить
              </Button>
            </Form.Item>
          </Form>
        </Space>
      );
    }

    // step === 'credentials'
    return (
      <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
        <Form.Item
          name="email"
          label="Email"
          rules={[{ required: true, type: 'email' }]}
        >
          <Input placeholder="email@example.com" size="large" />
        </Form.Item>
        <Form.Item name="password" label="Пароль" rules={[{ required: true }]}>
          <Input.Password placeholder="Пароль" size="large" />
        </Form.Item>
        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            block
            size="large"
            loading={isLoading}
            style={{ background: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
          >
            Войти
          </Button>
        </Form.Item>
        <div style={{ textAlign: 'center' }}>
          <Link to="/register">Зарегистрироваться</Link>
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
        title="Вход"
        style={{ width: 420, maxWidth: '100%', boxShadow: 'var(--shadow-base)' }}
      >
        {renderContent()}
      </Card>
    </div>
  );
}
