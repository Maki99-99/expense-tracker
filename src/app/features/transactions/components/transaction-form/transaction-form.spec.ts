import { TestBed } from '@angular/core/testing';
import { Category } from '../../../../core/models/category.model';
import { Transaction, TransactionInput } from '../../../../core/models/transaction.model';
import { TransactionForm } from './transaction-form';

const food: Category = {
  id: 'c1',
  name: 'Nourriture',
  color: '#ff0000',
  icon: 'restaurant',
  isDefault: true,
};

describe('TransactionForm', () => {
  function setup(transaction: Transaction | null = null) {
    TestBed.configureTestingModule({ imports: [TransactionForm] });
    const fixture = TestBed.createComponent(TransactionForm);
    fixture.componentRef.setInput('categories', [food]);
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

  it('emits the amount in millimes, trims the description and parses the tags', () => {
    const { saved, set, submit } = setup();

    set('#amount', '12.5');
    set('#categoryId', 'c1', 'change');
    set('#date', '2026-12-20');
    set('#description', '  pain  ');
    set('#tags', 'boulangerie, matin, boulangerie, ');
    submit();

    expect(saved).toEqual([
      {
        amount: 12500,
        categoryId: 'c1',
        date: new Date('2026-12-20T00:00:00'),
        description: 'pain',
        tags: ['boulangerie', 'matin'],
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

  it('refuses a missing category', () => {
    const { fixture, element, saved, set, submit } = setup();

    set('#amount', '5');
    set('#date', '2026-12-20');
    submit();
    fixture.detectChanges();

    expect(saved).toEqual([]);
    expect(element.textContent).toContain('Veuillez choisir une catégorie.');
  });

  it('fills the fields when editing a transaction', () => {
    const { element } = setup({
      id: 't1',
      amount: 12500,
      categoryId: 'c1',
      date: new Date(2026, 11, 20),
      description: 'pain',
      tags: ['matin', 'boulangerie'],
      source: 'manual',
      createdAt: new Date(2026, 11, 20),
    });

    expect(element.querySelector<HTMLInputElement>('#amount')!.value).toBe('12.5');
    expect(element.querySelector<HTMLInputElement>('#date')!.value).toBe('2026-12-20');
    expect(element.querySelector<HTMLInputElement>('#description')!.value).toBe('pain');
    expect(element.querySelector<HTMLInputElement>('#tags')!.value).toBe('matin, boulangerie');
    expect(element.textContent).toContain('Modifier la dépense');
  });
});
