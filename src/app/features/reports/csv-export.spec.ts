import { Transaction } from '../../core/models/transaction.model';
import { buildCsv } from './csv-export';

const names = new Map([['c1', 'Alimentation']]);

function expense(description: string, tags: string[] = []): Transaction {
  return {
    id: 't1',
    amount: 12500,
    categoryId: 'c1',
    date: new Date(2026, 11, 5),
    description,
    tags,
    source: 'manual',
    createdAt: new Date(2026, 11, 5),
  };
}

describe('buildCsv', () => {
  it('writes the header and one line per transaction', () => {
    const lines = buildCsv([expense('Courses', ['semaine', 'famille'])], names).split('\r\n');
    expect(lines).toEqual([
      'Date,Montant,Catégorie,Description,Tags',
      '2026-12-05,12.500,Alimentation,Courses,semaine;famille',
    ]);
  });

  it('writes only the header when there is nothing to export', () => {
    expect(buildCsv([], names).trim()).toBe('Date,Montant,Catégorie,Description,Tags');
  });

  it.each(['=SUM(A1)', '+1', '-1', '@cmd'])('neutralizes the cell "%s"', (description) => {
    const csv = buildCsv([expense(description)], names);
    expect(csv).toContain(`'${description}`);
  });

  it('quotes a description that contains a comma', () => {
    expect(buildCsv([expense('Pain, lait')], names)).toContain('"Pain, lait"');
  });
});
