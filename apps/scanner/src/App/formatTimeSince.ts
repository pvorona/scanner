export function formatTimeSince(dateTimeString: string): string {
  const createdAtMs = new Date(dateTimeString).getTime();
  if (Number.isNaN(createdAtMs)) {
    return '';
  }

  const secondsElapsed = Math.max(
    0,
    Math.floor((Date.now() - createdAtMs) / 1000)
  );

  const secondsInMinute = 60;
  const secondsInHour = 60 * secondsInMinute;
  const secondsInDay = 24 * secondsInHour;

  if (secondsElapsed >= secondsInDay) {
    const days = Math.floor(secondsElapsed / secondsInDay);
    return `${days}d`;
  }

  if (secondsElapsed >= secondsInHour) {
    const hours = Math.floor(secondsElapsed / secondsInHour);
    return `${hours}h`;
  }

  if (secondsElapsed >= secondsInMinute) {
    const minutes = Math.floor(secondsElapsed / secondsInMinute);
    return `${minutes}m`;
  }

  return `${secondsElapsed}s`;
}
