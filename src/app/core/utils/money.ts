// core/utils/money.ts
// Amounts are stored in millimes (1 dinar = 1000 millimes) to avoid decimal rounding errors.
const MILLIMES_PER_DINAR = 1000;

const dinarFormat = new Intl.NumberFormat('fr-TN', {
  style: 'currency',
  currency: 'TND',
  minimumFractionDigits: 3,
});

export function toMillimes(dinars: number): number {
  return Math.round(dinars * MILLIMES_PER_DINAR);
}

export function toDinars(millimes: number): number {
  return millimes / MILLIMES_PER_DINAR;
}

export function formatMillimes(millimes: number): string {
  return dinarFormat.format(toDinars(millimes));
}