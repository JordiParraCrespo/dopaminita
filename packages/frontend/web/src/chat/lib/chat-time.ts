const DAY = 24 * 60 * 60 * 1000;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** When something was said, as precisely as its age asks for: `18:42`, `Monday 18:42`, `9 January, 18:42`. */
export function chatTime(at: Date, now: Date, locale: string): string {
  const clock = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(at);
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);

  if (days <= 0) return clock;
  if (days === 1) {
    const yesterday = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-1, 'day');
    return `${yesterday.charAt(0).toLocaleUpperCase(locale)}${yesterday.slice(1)} ${clock}`;
  }
  if (days < 7) {
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(at);
    return `${weekday.charAt(0).toLocaleUpperCase(locale)}${weekday.slice(1)} ${clock}`;
  }
  const isThisYear = at.getFullYear() === now.getFullYear();
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: isThisYear ? undefined : 'numeric',
  }).format(at);
  return `${date}, ${clock}`;
}

const SAME_MOMENT = 15 * 60 * 1000;

/** Whether a line needs its own time above it, or still belongs to the one before. */
export function startsNewMoment(at: Date, before: Date | undefined): boolean {
  return !before || at.getTime() - before.getTime() > SAME_MOMENT;
}
