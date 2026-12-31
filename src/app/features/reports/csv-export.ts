import { unparse } from 'papaparse';
import { Transaction } from '../../core/models/transaction.model';
import { toDateInputValue } from '../../core/utils/date';
import { toDinars } from '../../core/utils/money';

const HEADERS = ['Date', 'Montant', 'Catégorie', 'Description', 'Tags'];

/**
 * Builds the CSV text. Same columns as the import, so an export can be re-imported.
 * `escapeFormulae` prefixes any text starting with = + - @ so Excel never runs it as a formula.
 */
export function buildCsv(
  transactions: readonly Transaction[],
  categoryNames: ReadonlyMap<string, string>,
): string {
  const rows = transactions.map((transaction) => [
    toDateInputValue(transaction.date),
    toDinars(transaction.amount).toFixed(3),
    categoryNames.get(transaction.categoryId) ?? '',
    transaction.description,
    transaction.tags.join(';'),
  ]);
  return unparse({ fields: HEADERS, data: rows }, { escapeFormulae: true });
}
