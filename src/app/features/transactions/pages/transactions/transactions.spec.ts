import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Category } from '../../../../core/models/category.model';
import { Transaction } from '../../../../core/models/transaction.model';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../services/transaction.service';
import { Transactions } from './transactions';

const food: Category = {
  id: 'c1',
  name: 'Nourriture',
  color: '#ff0000',
  icon: 'restaurant',
  isDefault: true,
};
const bread: Transaction = {
  id: 't1',
  amount: 2500,
  categoryId: 'c1',
  date: new Date(2026, 11, 20),
  description: 'pain',
  tags: ['matin'],
  source: 'manual',
  createdAt: new Date(2026, 11, 20),
};
const orphan: Transaction = {
  id: 't2',
  amount: 1000,
  categoryId: 'deleted-category',
  date: new Date(2026, 11, 19),
  description: '',
  tags: [],
  source: 'csv',
  createdAt: new Date(2026, 11, 19),
};

describe('Transactions page', () => {
  const list = signal<readonly Transaction[]>([]);
  const service = {
    transactions: list,
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  function setup(overrides: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [Transactions],
      providers: [
        { provide: TransactionService, useValue: { ...service, ...overrides } },
        { provide: CategoryService, useValue: { categories: signal([food]) } },
      ],
    });
    const fixture = TestBed.createComponent(Transactions);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const set = (selector: string, value: string, eventName = 'input') => {
      const field = element.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(eventName));
    };
    const fillValid = (amount: string) => {
      set('#amount', amount);
      set('#categoryId', 'c1', 'change');
      set('#date', '2026-12-20');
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

    return { fixture, element, fillValid, submit, click };
  }

  beforeEach(() => {
    list.set([]);
    service.add.mockReset().mockResolvedValue(undefined);
    service.update.mockReset().mockResolvedValue(undefined);
    service.remove.mockReset().mockResolvedValue(undefined);
  });

  it('shows an empty message when there is nothing yet', () => {
    const { element } = setup();
    expect(element.textContent).toContain('Aucune dépense pour le moment.');
  });

  it('lists transactions with category, description, tags and a fallback for unknown categories', () => {
    list.set([bread, orphan]);
    const { element } = setup();
    const rows = Array.from(element.querySelectorAll('.row')).map((r) => r.textContent);

    expect(rows[0]).toContain('Nourriture');
    expect(rows[0]).toContain('pain');
    expect(rows[0]).toContain('matin');
    expect(rows[1]).toContain('Catégorie inconnue');
  });

  it('adds a transaction', async () => {
    const { fillValid, submit } = setup();

    fillValid('5');
    await submit();

    expect(service.add).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 5000, categoryId: 'c1', tags: [] }),
    );
  });

  it('edits a transaction', async () => {
    list.set([bread]);
    const { element, fillValid, submit, click } = setup();

    await click('Modifier');
    expect(element.textContent).toContain('Modifier la dépense');

    fillValid('3');
    await submit();

    expect(service.update).toHaveBeenCalledWith('t1', expect.objectContaining({ amount: 3000 }));
  });

  it('deletes a transaction only after confirmation', async () => {
    list.set([bread]);
    const { click } = setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    confirmSpy.mockReturnValue(false);
    await click('Supprimer');
    expect(service.remove).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    await click('Supprimer');
    expect(service.remove).toHaveBeenCalledWith('t1');
  });

  it('shows an error when saving fails', async () => {
    const { element, fillValid, submit } = setup({ add: () => Promise.reject(new Error('x')) });

    fillValid('5');
    await submit();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      "n'a pas pu être enregistrée",
    );
  });
});
