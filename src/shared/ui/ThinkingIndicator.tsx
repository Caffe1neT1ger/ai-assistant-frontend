/**
 * Индикатор «Размышляю…» с анимацией точек (план 1.4).
 */
import { useEffect, useState } from 'react';
import styles from './ThinkingIndicator.module.css';

const DOTS = ['.', '..', '...'];
const LABEL = 'Размышляю';

export function ThinkingIndicator() {
  const [dotIndex, setDotIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setDotIndex((i) => (i + 1) % DOTS.length);
    }, 500);
    return () => clearInterval(t);
  }, []);

  return (
    <span className={styles.root} aria-live="polite">
      {LABEL}{DOTS[dotIndex]}
    </span>
  );
}
