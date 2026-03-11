/**
 * Логотип приложения (плейсхолдер SVG).
 * По плану 1.3: кликабельный, переход на домашнюю/чат-страницу.
 */
interface LogoProps {
  /** Компактный режим (только иконка, для свёрнутого сайдбара) */
  collapsed?: boolean;
  /** Дополнительный className */
  className?: string;
  /** Обработчик клика (навигация задаётся снаружи) */
  onClick?: () => void;
}

const PROJECT_NAME = 'AI Agent';

export function Logo({ collapsed, className, onClick }: LogoProps) {
  const content = collapsed ? (
    <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.5px' }}>AI</span>
  ) : (
    <>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <rect width="28" height="28" rx="6" fill="var(--color-primary)" opacity="0.9" />
        <text
          x="14"
          y="18"
          textAnchor="middle"
          fill="white"
          fontSize="12"
          fontWeight="bold"
          fontFamily="var(--font-family)"
        >
          AI
        </text>
      </svg>
      <span style={{ marginLeft: 8, fontWeight: 600, fontSize: 17 }}>{PROJECT_NAME}</span>
    </>
  );

  const wrapper = (
    <span
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
      }}
      className={className}
    >
      {content}
    </span>
  );

  return wrapper;
}
