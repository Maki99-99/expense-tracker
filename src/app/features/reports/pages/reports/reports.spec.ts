import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Category } from '../../../../core/models/category.model';
import { Transaction } from '../../../../core/models/transaction.model';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../../transactions/services/transaction.service';
import { Reports } from './reports';

const food: Category = {
  id: 'c1',
  name: 'Alimentation',
  color: '#16a34a',
  icon: '🛒',
  isDefault: true,
};

function expense(id: string, amount: number, date: Date): Transaction {
  return {
    id,
    amount,
    categoryId: 'c1',
    date,
    description: '',
    tags: [],
    source: 'manual',
    createdAt: date,
  };
}

function setup(transactions: Transaction[]) {
  TestBed.configureTestingModule({
    providers: [
      { provide: TransactionService, useValue: { transactions: signal(transactions) } },
      { provide: CategoryService, useValue: { categories: signal([food]) } },
    ],
  });
  const fixture = TestBed.createComponent(Reports);
  fixture.detectChanges();
  return fixture;
}

function setDate(fixture: ReturnType<typeof setup>, selector: string, value: string): void {
  const input: HTMLInputElement = fixture.nativeElement.querySelector(selector);
  input.value = value;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

describe('Reports', () => {
  it('shows an empty message when there is no spending in the period', () => {
    const fixture = setup([]);
    expect(fixture.nativeElement.textContent).toContain('Aucune dépense sur cette période.');
    const exportButton: HTMLButtonElement = fixture.nativeElement.querySelector('.actions button');
    expect(exportButton.disabled).toBe(true);
  });

  it('shows the breakdown for the chosen period', () => {
    const fixture = setup([
      expense('a', 10000, new Date(2026, 11, 5)),
      expense('b', 99000, new Date(2026, 10, 5)),
    ]);
    setDate(fixture, 'input[type="date"]:first-of-type', '2026-12-01');
    setDate(fixture, 'label:nth-of-type(2) input', '2026-12-31');
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Alimentation');
    expect(text).toContain('100 %');
    expect(text).toContain('1 transaction(s)');
  });

  it('shows an error when the period is reversed', () => {
    const fixture = setup([]);
    setDate(fixture, 'label:nth-of-type(2) input', '2000-01-01');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });
});
