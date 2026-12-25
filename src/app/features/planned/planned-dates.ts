// features/planned/planned-dates.ts
/** The same day next month, or the last day of next month when it does not exist (31 -> 28). */
export function nextMonth(date: Date): Date {
  const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(date.getDate(), lastDay));
  return next;
}

/** A planned expense is late once its due day is over (due today is not late). */
export function isOverdue(dueDate: Date, today = new Date()): boolean {
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return dueDate < startOfToday;
}
