import { Button, Card, Typography } from 'antd';
import { ThunderboltOutlined, SettingOutlined, MessageOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useChatStore } from '@/stores/chat.store';
import styles from './HomePage.module.css';

export function HomePage() {
  const navigate = useNavigate();
  const createSession = useChatStore((s) => s.createSession);

  const handleNewChat = async () => {
    await createSession();
    navigate('/chat');
  };

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroText}>
          <Typography.Title level={3} className={styles.title}>
            Добро пожаловать в корпоративный AI‑ассистент
          </Typography.Title>
          <Typography.Paragraph className={styles.subtitle}>
            Задавайте вопросы, ищите по документам, подключайте внешние источники — всё в одном
            рабочем интерфейсе.
          </Typography.Paragraph>
          <div className={styles.heroActions}>
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              size="large"
              onClick={handleNewChat}
            >
              Начать новый диалог
            </Button>
            <Button
              icon={<SettingOutlined />}
              size="large"
              onClick={() => navigate('/settings')}
            >
              Настроить ассистента
            </Button>
          </div>
        </div>
        <div className={styles.heroHint}>
          <Card size="small" className={styles.heroCard}>
            <Typography.Text type="secondary">
              Подсказка: выберите стартовую страницу и размер шрифта в настройках, чтобы интерфейс
              был удобным именно вам.
            </Typography.Text>
          </Card>
        </div>
      </div>

      <div className={styles.grid}>
        <Card className={styles.card} title="Быстрый вопрос">
          <Typography.Paragraph>
            Задавайте одноразовые вопросы: справочная информация, формулировка писем, генерация
            текста и кода.
          </Typography.Paragraph>
          <Button type="link" icon={<MessageOutlined />} onClick={handleNewChat}>
            Открыть чат
          </Button>
        </Card>

        <Card className={styles.card} title="Поиск по знаниям">
          <Typography.Paragraph>
            Подключите RAG‑агента, чтобы искать ответы в корпоративных документах и базах знаний.
          </Typography.Paragraph>
        </Card>

        <Card className={styles.card} title="Агенты и интеграции">
          <Typography.Paragraph>
            Используйте специализированных агентов для Confluence/Jira, веб‑поиска и LLM‑моделей
            Cloud.ru.
          </Typography.Paragraph>
        </Card>
      </div>
    </div>
  );
}

