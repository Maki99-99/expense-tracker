import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Budget } from '../../../../core/models/budget.model';
import { Category } from '../../../../core/models/category.model';
import { Transaction } from '../../../../core/models/transaction.model';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../../transactions/services/transaction.service';
import { BudgetService } from '../../services/budget.service';
import { Budgets } from './budgets';

const food: Category = {
  id: 'c1',
  name: 'Alimentation',
  color: '#16a34a',
  icon: '🛒',
  isDefault: true,
};
const leisure: Category = {
  id: 'c2',
  name: 'Loisirs',
  color: '#db2777',
  icon: '🎬',
  isDefault: true,
};

function expense(id: string, categoryId: string, amount: number): Transaction {
  return {
    id,
    amount,
    categoryId,
    date: new Date(2026, 11, 10),
    description: '',
    tags: [],
    source: 'manual',
    createdAt: new Date(2026, 11, 10),
  };
}

const foodBudget: Budget = { id: '2026-12_c1', month: '2026-12', categoryId: 'c1', limit: 100000 };
const leisureBudget: Budget = {
  id: '2026-12_c2',
  month: '2026-12',
  categoryId: 'c2',
  limit: 10000,
};

describe('Budgets page', () => {
  const budgets = signal<readonly Budget[]>([]);
  const service = {
    month: signal('2026-12'),
    budgets,
    setMonth: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  };

  function setup(spending: Transaction[] = [], overrides: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [Budgets],
      providers: [
        { provide: BudgetService, useValue: { ...service, ...overrides } },
        { provide: CategoryService, useValue: { categories: signal([food, leisure]) } },
        { provide: TransactionService, useValue: { transactions: signal(spending) } },
      ],
    });
    const fixture = TestBed.createComponent(Budgets);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const set = (selector: string, value: string, eventName = 'input') => {
      const field = element.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(eventName));
    };
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const click = async (label: string) => {
      const button = Array.from(element.querySelectorAll('.row button')).find(
        (b) => b.textContent?.trim() === label,
      ) as HTMLButtonElement;
      button.click();
      await fixture.whenStable();
      fixture.detectChanges();
    };

    return { fixture, element, set, submit, click };
  }

  beforeEach(() => {
    budgets.set([]);
    service.setMonth.mockReset();
    service.save.mockReset().mockResolvedValue(undefined);
    service.remove.mockReset().mockResolvedValue(undefined);
  });

  it('shows an empty message when there is no budget', () => {
    const { element } = setup();
    expect(element.textContent).toContain('Aucun budget pour ce mois.');
  });

  it('shows the percentage spent without any alert below the threshold', () => {
    budgets.set([foodBudget]);
    const { element } = setup([expense('t1', 'c1', 50000)]);

    expect(element.querySelector('.row')!.textContent).toContain('50 %');
    expect(element.querySelector('.alert')).toBeNull();
  });

  it('warns when the threshold is reached', () => {
    budgets.set([foodBudget]);
    const { element } = setup([expense('t1', 'c1', 85000)]);

    expect(element.querySelector('.alert.warning')?.textContent).toContain('Seuil de 80 %');
  });

  it('shows how much the budget is exceeded by', () => {
    budgets.set([leisureBudget]);
    const { element } = setup([expense('t1', 'c2', 12000)]);

    expect(element.querySelector('.alert.exceeded')?.textContent).toContain('Budget dépassé');
    expect(element.querySelector('.bar')!.getAttribute('style')).toContain('100%');
  });

  it('ignores the spending of other months', () => {
    budgets.set([foodBudget]);
    const lastMonth = { ...expense('t1', 'c1', 90000), date: new Date(2026, 10, 10) };
    const { element } = setup([lastMonth]);

    expect(element.querySelector('.row')!.textContent).toContain('0 %');
  });

  it('saves a budget for the month being viewed, in millimes', async () => {
    const { set, submit } = setup();

    set('#categoryId', 'c1', 'change');
    set('#limit', '250');
    await submit();

    expect(service.save).toHaveBeenCalledWith({
      month: '2026-12',
      categoryId: 'c1',
      limit: 250000,
    });
  });

  it('refuses a missing category', async () => {
    const { element, set, submit } = setup();

    set('#limit', '250');
    await submit();

    expect(service.save).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Veuillez choisir une catégorie.');
  });

  it('fills the form when editing a budget', async () => {
    budgets.set([foodBudget]);
    const { element, click } = setup();

    await click('Modifier');

    expect(element.querySelector<HTMLSelectElement>('#categoryId')!.value).toBe('c1');
    expect(element.querySelector<HTMLInputElement>('#limit')!.value).toBe('100');
  });

  it('deletes a budget only after confirmation', async () => {
    budgets.set([foodBudget]);
    const { click } = setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    confirmSpy.mockReturnValue(false);
    await click('Supprimer');
    expect(service.remove).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    await click('Supprimer');
    expect(service.remove).toHaveBeenCalledWith('2026-12_c1');
  });

  it('shows an error when saving fails', async () => {
    const { element, set, submit } = setup([], { save: () => Promise.reject(new Error('x')) });

    set('#categoryId', 'c1', 'change');
    set('#limit', '250');
    await submit();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      "n'a pas pu être enregistré",
    );
  });
});
