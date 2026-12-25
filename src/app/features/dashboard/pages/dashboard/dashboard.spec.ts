import { signal } from '@angular/core';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { Budget } from '../../../../core/models/budget.model';
import { Transaction } from '../../../../core/models/transaction.model';
import { formatMillimes } from '../../../../core/utils/money';
import { BudgetService } from '../../../budgets/services/budget.service';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../../transactions/services/transaction.service';
import { Dashboard } from './dashboard';

function expense(id: string, amount: number, date: Date, categoryId: string): Transaction {
  return {
    id,
    amount,
    date,
    categoryId,
    description: '',
    tags: [],
    source: 'manual',
    createdAt: date,
  };
}

describe('Dashboard page', () => {
  const month = signal('2026-12');
  const budgets = signal<readonly Budget[]>([]);
  const transactions = signal<readonly Transaction[]>([]);

  beforeEach(() => {
    month.set('2026-12');
    budgets.set([]);
    transactions.set([
      expense('1', 10000, new Date(2026, 11, 1), 'food'),
      expense('2', 30000, new Date(2026, 11, 31, 23, 0), 'home'),
      expense('3', 5000, new Date(2026, 10, 30), 'food'),
    ]);
  });

  async function setup() {
    TestBed.configureTestingModule({
      // Charts need a real canvas: they stay in their placeholder here.
      imports: [Dashboard],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        { provide: TransactionService, useValue: { transactions } },
        { provide: CategoryService, useValue: { categories: signal([]) } },
        {
          provide: BudgetService,
          useValue: { month, budgets, setMonth: (value: string) => month.set(value) },
        },
      ],
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = (selector: string) => element.querySelector(selector)!.textContent;
    return { fixture, element, text };
  }

  it('shows the total of the selected month', async () => {
    const { fixture, element, text } = await setup();
    expect(text('.total')).toContain(formatMillimes(40000));

    const input = element.querySelector('input')!;
    input.value = '2026-11';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(text('.total')).toContain(formatMillimes(5000));
  });

  it('says when there is no budget', async () => {
    const { text } = await setup();
    expect(text('.budget')).toContain('Aucun budget défini');
  });

  it('subtracts only the spending of categories that have a budget', async () => {
    budgets.set([{ id: '2026-12_food', month: '2026-12', categoryId: 'food', limit: 25000 }]);
    const { text } = await setup();

    expect(text('.budget strong')).toContain(formatMillimes(15000));
  });

  it('marks an exceeded budget', async () => {
    budgets.set([{ id: '2026-12_home', month: '2026-12', categoryId: 'home', limit: 20000 }]);
    const { element } = await setup();

    expect(element.querySelector('.budget .over')).not.toBeNull();
  });

  it('loads the charts later', async () => {
    const { element } = await setup();
    expect(element.querySelector('.placeholder')).not.toBeNull();
    expect(element.querySelector('canvas')).toBeNull();
  });
});