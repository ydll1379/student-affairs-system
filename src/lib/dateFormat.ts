export function toDateSafe(ts: unknown): Date | null {
  if (!ts) return null;
  if (ts instanceof Date) return Number.isNaN(ts.getTime()) ? null : ts;
  if (typeof ts === 'number') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof ts === 'string') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof ts === 'object') {
    const maybe = ts as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === 'function') {
      const d = maybe.toDate();
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof maybe.seconds === 'number') {
      const d = new Date(maybe.seconds * 1000);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }
  return null;
}

export function formatMonthHeading(ts: unknown): string {
  const date = toDateSafe(ts);
  if (!date) return '刚刚提交';
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
}

export function formatShortDateTime(ts: unknown): string {
  const date = toDateSafe(ts);
  if (!date) return '刚刚';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${month}-${day} ${hours}:${minutes}`;
}

export function formatDayMonth(ts: unknown): string {
  const date = toDateSafe(ts);
  if (!date) return '今天';
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatTimeOnly(ts: unknown): string {
  const date = toDateSafe(ts);
  if (!date) return '刚刚';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
