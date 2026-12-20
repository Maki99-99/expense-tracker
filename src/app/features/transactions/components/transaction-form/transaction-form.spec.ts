import { TestBed } from '@angular/core/testing';
import { Transaction, TransactionInput } from '../../../../core/models/transaction.model';
import { TransactionForm } from './transaction-form';

describe('TransactionForm', () => {
  function setup(transaction: Transaction | null = null) {
    TestBed.configureTestingModule({ imports: [TransactionForm] });
    const fixture = TestBed.createComponent(TransactionForm);
    fixture.componentRef.setInput('categories', [{ id: 'c1', name: 'Nourriture' }]);
    fixture.componentRef.setInput('transaction', transaction);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const saved: TransactionInput[] = [];
    fixture.componentInstance.saved.subscribe((value) => saved.push(value));

    const set = (selector: string, value: string, eventName = 'input') => {
      const field = element.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(eventName));
    };
    const submit = () => element.querySelector('form')!.dispatchEvent(new Event('submit'));

    return { fixture, element, saved, set, submit };
  }

  it('emits the amount in millimes and trims the note', () => {
    const { saved, set, submit } = setup();

    set('#amount', '12.5');
    set('#categoryId', 'c1', 'change');
    set('#date', '2026-12-20');
    set('#note', '  pain  ');
    submit();

    expect(saved).toEqual([
      {
        type: 'expense',
        amount: 12500,
        categoryId: 'c1',
        date: new Date('2026-12-20T00:00:00'),
        note: 'pain',
      },
    ]);
  });

  it('refuses an amount of 0', () => {
    const { fixture, element, saved, set, submit } = setup();

    set('#amount', '0');
    submit();
    fixture.detectChanges();

    expect(saved).toEqual([]);
    expect(element.textContent).toContain('Veuillez saisir un montant supérieur à 0.');
  });

  it('fills the fields when editing a transaction', () => {
    const { element } = setup({
      id: 't1',
      amount: 12500,
      type: 'income',
      categoryId: 'c1',
      date: new Date(2026, 11, 20),
      note: 'salaire',
    });

    expect(element.querySelector<HTMLInputElement>('#amount')!.value).toBe('12.5');
    expect(element.querySelector<HTMLSelectElement>('#type')!.value).toBe('income');
    expect(element.querySelector<HTMLInputElement>('#date')!.value).toBe('2026-12-20');
    expect(element.textContent).toContain("Modifier l'opération");
  });
});