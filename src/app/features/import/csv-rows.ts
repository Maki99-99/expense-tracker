import { parse } from 'papaparse';
import { Category } from '../../core/models/category.model';
import { TransactionInput } from '../../core/models/transaction.model';
import { toMillimes } from '../../core/utils/money';

export type Field = 'amount' | 'date' | 'category' | 'description' | 'tags';

/** Index of the CSV column used for each field, -1 when there is none. */
export type ColumnMapping = Record<Field, number>;

export interface CsvTable {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
  /** false when the file is damaged (a quote never closed): it must not be imported. */
  readonly readable: boolean;
}

export interface RowError {
  /** Line number in the file (the header is line 1). */
  readonly line: number;
  readonly message: string;
}

export interface ImportResult {
  readonly valid: readonly TransactionInput[];
  readonly errors: readonly RowError[];
}

/** A file cannot be imported while one of these has no column. */
const REQUIRED_FIELDS: readonly Field[] = ['amount', 'date', 'category'];

const DATE_FORMATS = [
  /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/,
  /^(?<day>\d{1,2})\/(?<month>\d{1,2})\/(?<year>\d{4})$/,
];

const HEADER_NAMES: Record<Field, readonly string[]> = {
  amount: ['montant', 'amount', 'prix'],
  date: ['date'],
  category: ['categorie', 'category'],
  description: ['description', 'libelle', 'label'],
  tags: ['tags', 'tag', 'etiquettes'],
};

/** Lower case without accents, so that "Catégorie" equals "categorie". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
}

/** The separator (comma or semicolon) is detected by PapaParse. */
export function readCsv(text: string): CsvTable {
  const { data, errors } = parse<string[]>(text.replace(/^\uFEFF/, '').trimEnd());
  const [headers = [], ...rows] = data;
  return { headers, rows, readable: !errors.some((error) => error.type === 'Quotes') };
}

export function missingColumns(mapping: ColumnMapping): Field[] {
  return REQUIRED_FIELDS.filter((field) => mapping[field] < 0);
}

export function guessMapping(headers: readonly string[]): ColumnMapping {
  const names = headers.map(normalize);
  const find = (field: Field) => names.findIndex((name) => HEADER_NAMES[field].includes(name));
  return {
    amount: find('amount'),
    date: find('date'),
    category: find('category'),
    description: find('description'),
    tags: find('tags'),
  };
}

/** "12,500" or "1 200.5" in dinars, to millimes. null when it is not a positive amount. */
export function parseAmount(text: string): number | null {
  const value = text.replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,3})?$/.test(value)) {
    return null;
  }
  const millimes = toMillimes(Number(value));
  return millimes > 0 && Number.isSafeInteger(millimes) ? millimes : null;
}

/** AAAA-MM-JJ or JJ/MM/AAAA, as a local date. null when the day does not exist. */
export function parseDate(text: string): Date | null {
  const value = text.trim();
  const parts = DATE_FORMATS.map((format) => format.exec(value)?.groups).find(Boolean);
  if (!parts) {
    return null;
  }
  const [year, month, day] = [Number(parts['year']), Number(parts['month']), Number(parts['day'])];
  const date = new Date(year, month - 1, day);
  // new Date(2026, 1, 30) silently becomes 2 March: refuse it.
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** Checks every row: the valid ones can be imported, the others are reported. */
export function validateRows(
  table: CsvTable,
  mapping: ColumnMapping,
  categories: readonly Category[],
): ImportResult {
  const categoryIds = new Map(categories.map((c) => [normalize(c.name), c.id]));
  const valid: TransactionInput[] = [];
  const errors: RowError[] = [];

  table.rows.forEach((row, index) => {
    if (row.every((cell) => !cell.trim())) {
      return;
    }
    const cell = (field: Field) => (row[mapping[field]] ?? '').trim();
    const amount = parseAmount(cell('amount'));
    const date = parseDate(cell('date'));
    const categoryId = categoryIds.get(normalize(cell('category')));

    if (amount === null || date === null || !categoryId) {
      const problems = [
        amount === null && 'montant invalide',
        date === null && 'date invalide',
        !categoryId && `catégorie inconnue « ${cell('category')} »`,
      ].filter(Boolean);
      errors.push({ line: index + 2, message: problems.join(', ') });
      return;
    }

    const tags = cell('tags')
      .split(/[,;|]/)
      .map((tag) => tag.trim())
      .filter(Boolean);
    valid.push({
      amount,
      date,
      categoryId,
      description: cell('description'),
      tags: [...new Set(tags)],
    });
  });

  return { valid, errors };
}
