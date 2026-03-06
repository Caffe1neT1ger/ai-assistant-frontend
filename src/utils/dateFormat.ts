/**
 * Формат даты/времени для списка сессий: без секунд.
 */
export function formatSessionTime(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatMessageDate(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
