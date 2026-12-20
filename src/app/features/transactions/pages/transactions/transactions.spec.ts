import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Transaction } from '../../../../core/models/transaction.model';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../services/transaction.service';
import { Transactions } from './transactions';

const bread: Transaction = {
  id: 't1',
  amount: 2500,
  type: 'expense',
  categoryId: 'c1',
  date: new Date(2026, 11, 20),
  note: 'pain',
};
const salary: Transaction = {
  id: 't2',
  amount: 1000000,
  type: 'income',
  categoryId: 'deleted-category',
  date: new Date(2026, 11, 19),
  note: '',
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
        {
          provide: CategoryService,
          useValue: { categories: signal([{ id: 'c1', name: 'Nourriture' }]) },
        },
      ],
    });
    const fixture = TestBed.createComponent(Transactions);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const fillAmount = (value: string) => {
      const input = element.querySelector<HTMLInputElement>('#amount')!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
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

    return { fixture, element, fillAmount, submit, click };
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

  it('lists transactions with category name, sign and a fallback for unknown categories', () => {
    list.set([bread, salary]);
    const { element } = setup();
    const rows = Array.from(element.querySelectorAll('.row')).map((r) => r.textContent);

    expect(rows[0]).toContain('Nourriture');
    expect(rows[0]).toContain('-');
    expect(rows[1]).toContain('Sans catégorie');
    expect(rows[1]).toContain('+');
  });

  it('adds a transaction', async () => {
    const { fillAmount, submit } = setup();

    fillAmount('5');
    await submit();

    expect(service.add).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'expense', amount: 5000, categoryId: '' }),
    );
  });

  it('edits a transaction', async () => {
    list.set([bread]);
    const { element, fillAmount, submit, click } = setup();

    await click('Modifier');
    expect(element.textContent).toContain("Modifier l'opération");

    fillAmount('3');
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
    const { element, fillAmount, submit } = setup({ add: () => Promise.reject(new Error('x')) });

    fillAmount('5');
    await submit();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      "n'a pas pu être enregistrée",
    );
  });
});