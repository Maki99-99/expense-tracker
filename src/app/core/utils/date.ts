// core/utils/date.ts
/** Date as expected by <input type="date"> (local time, not UTC). */
export function toDateInputValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The reverse: "2026-12-20" from an <input type="date"> becomes local midnight. */
export function fromDateInputValue(value: string): Date {
  return new Date(`${value}T00:00:00`);
}
