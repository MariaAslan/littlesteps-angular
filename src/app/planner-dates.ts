// Format a local calendar date without converting it to UTC.
export function localDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Reject invalid dates such as February 30.
export function validDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T12:00:00`);

  return (
    Number.isFinite(date.getTime()) &&
    localDay(date) === value &&
    date.getFullYear() >= 1000
  );
}

// Build calendar weeks with seven cells, starting on Sunday.
// Empty cells keep the first and last weeks aligned.
export function calendarDays(
  month: Date
): (string | null)[][] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1, 12);
  const daysInMonth = new Date(
    year,
    monthIndex + 1,
    0,
    12
  ).getDate();

  const cells: (string | null)[] = Array(
    firstDay.getDay()
  ).fill(null);

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(
      localDay(new Date(year, monthIndex, day, 12))
    );
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (string | null)[][] = [];

  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  return weeks;
}

// Use Toronto time consistently for reminder comparisons.
// Intl handles the winter and summer time offsets.
export function torontoMinute(
  date: Date = new Date()
): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const part = (name: string): string =>
    parts.find((item) => item.type === name)?.value ?? '';

  return (
    `${part('year')}-${part('month')}-${part('day')}` +
    `T${part('hour')}:${part('minute')}`
  );
}