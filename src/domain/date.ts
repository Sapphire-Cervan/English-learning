export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const date = parseDate(iso);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

export function weekday(iso: string): number {
  return parseDate(iso).getDay();
}

export function isSunday(iso: string): boolean {
  return weekday(iso) === 0;
}

export function mondayOf(iso: string): string {
  const day = weekday(iso);
  const delta = day === 0 ? -6 : 1 - day;
  return addDays(iso, delta);
}

export function sundayOf(iso: string): string {
  return addDays(mondayOf(iso), 6);
}

export function mostRecentSunday(iso: string): string {
  return isSunday(iso) ? iso : addDays(iso, -weekday(iso));
}

export function formatChineseDate(iso: string): string {
  const date = parseDate(iso);
  const weeks = ["日", "一", "二", "三", "四", "五", "六"];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weeks[date.getDay()]}）`;
}

export function readToday(now = new Date()): string {
  try {
    const override = localStorage.getItem("cervan-today");
    if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) return override;
  } catch {
    /* localStorage can throw in locked-down webviews */
  }
  return formatDate(now);
}

export function greeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 11) return "早安";
  if (hour < 17) return "午安";
  return "晚安";
}
