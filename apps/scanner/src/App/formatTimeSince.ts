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
  const secondsInWeek = 7 * secondsInDay;
  const secondsInMonth = 30 * secondsInDay; // approximate
  const secondsInYear = 365 * secondsInDay; // approximate

  if (secondsElapsed >= secondsInYear) {
    const years = Math.floor(secondsElapsed / secondsInYear);
    return `${years}y`;
  }

  if (secondsElapsed >= secondsInMonth) {
    const months = Math.floor(secondsElapsed / secondsInMonth);
    return `${months}mo`;
  }

  if (secondsElapsed >= secondsInWeek) {
    const weeks = Math.floor(secondsElapsed / secondsInWeek);
    return `${weeks}w`;
  }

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
