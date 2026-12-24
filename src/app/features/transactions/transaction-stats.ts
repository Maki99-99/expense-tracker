import { Transaction } from '../../core/models/transaction.model';

export interface TransactionFilters {
  readonly month: string; // 'YYYY-MM', vide = tous les mois
  readonly categoryId: string; // vide = toutes
  readonly search: string;
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function filterTransactions(
  transactions: readonly Transaction[],
  { month, categoryId, search }: TransactionFilters,
): Transaction[] {
  const text = search.trim().toLowerCase();
  return transactions.filter(
    (t) =>
      (!month || monthKey(t.date) === month) &&
      (!categoryId || t.categoryId === categoryId) &&
      (!text || [t.description, ...t.tags].some((v) => v.toLowerCase().includes(text))),
  );
}

export function sumAmounts(transactions: readonly Transaction[]): number {
  return transactions.reduce((total, t) => total + t.amount, 0);
}

export function totalsByCategory(transactions: readonly Transaction[]) {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
  }
  return [...totals]
    .map(([categoryId, total]) => ({ categoryId, total }))
    .sort((a, b) => b.total - a.total);
}

export function monthlyTotals(transactions: readonly Transaction[], lastMonth: string, count = 6) {
  const [year, month] = lastMonth.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const key = monthKey(new Date(year, month - count + i, 1));
    return { month: key, total: sumAmounts(transactions.filter((t) => monthKey(t.date) === key)) };
  });
}