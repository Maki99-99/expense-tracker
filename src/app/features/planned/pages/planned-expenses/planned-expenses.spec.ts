import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Category } from '../../../../core/models/category.model';
import { Planned } from '../../../../core/models/planned.model';
import { formatMillimes } from '../../../../core/utils/money';
import { CategoryService } from '../../../categories/services/category.service';
import { PlannedService } from '../../services/planned.service';
import { PlannedExpenses } from './planned-expenses';

const housing: Category = {
  id: 'c1',
  name: 'Logement',
  color: '#7c3aed',
  icon: '🏠',
  isDefault: true,
};

const now = new Date();
const thisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
const longAgo = new Date(2020, 0, 10);

const rent: Planned = {
  id: 'p1',
  label: 'Loyer',
  amount: 800000,
  dueDate: thisMonth,
  categoryId: 'c1',
  recurrence: 'monthly',
  status: 'planned',
};
const late: Planned = {
  id: 'p2',
  label: 'Assurance',
  amount: 50000,
  dueDate: longAgo,
  categoryId: 'deleted-category',
  recurrence: 'none',
  status: 'planned',
};
const settled: Planned = { ...rent, id: 'p3', label: 'Internet', status: 'paid' };

describe('PlannedExpenses page', () => {
  const list = signal<readonly Planned[]>([]);
  const service = {
    planned: list,
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    markAsPaid: vi.fn(),
  };

  function setup(overrides: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [PlannedExpenses],
      providers: [
        { provide: PlannedService, useValue: { ...service, ...overrides } },
        { provide: CategoryService, useValue: { categories: signal([housing]) } },
      ],
    });
    const fixture = TestBed.createComponent(PlannedExpenses);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const set = (selector: string, value: string, eventName = 'input') => {
      const field = element.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(eventName));
    };
    const fillValid = () => {
      set('#label', '  Loyer  ');
      set('#amount', '800');
      set('#dueDate', '2026-12-30');
      set('#categoryId', 'c1', 'change');
      set('#recurrence', 'monthly', 'change');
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

    return { fixture, element, set, fillValid, submit, click };
  }

  beforeEach(() => {
    list.set([]);
    service.add.mockReset().mockResolvedValue(undefined);
    service.update.mockReset().mockResolvedValue(undefined);
    service.remove.mockReset().mockResolvedValue(undefined);
    service.markAsPaid.mockReset().mockResolvedValue(undefined);
  });

  it('shows an empty message when nothing is planned', () => {
    const { element } = setup();
    expect(element.textContent).toContain('Aucune dépense prévue.');
  });

  it('lists upcoming expenses with category, recurrence and a late badge', () => {
    list.set([late, rent]);
    const { element } = setup();
    const rows = Array.from(element.querySelectorAll('.upcoming .row')).map((r) => r.textContent);

    expect(rows[0]).toContain('Assurance');
    expect(rows[0]).toContain('Catégorie inconnue');
    expect(rows[0]).toContain('En retard');
    expect(rows[1]).toContain('Loyer');
    expect(rows[1]).toContain('Logement');
    expect(rows[1]).toContain('Mensuelle');
    expect(rows[1]).not.toContain('En retard');
  });

  it('lists paid expenses apart, without a pay button', () => {
    list.set([settled]);
    const { element } = setup();

    expect(element.querySelector('.upcoming')!.textContent).not.toContain('Internet');
    expect(element.querySelector('.paid')!.textContent).toContain('Internet');
    expect(element.querySelector('.paid')!.textContent).not.toContain('Marquer comme payée');
  });

  it('shows what is left to pay this month', () => {
    list.set([rent, late, settled]);
    const { element } = setup();

    expect(element.querySelector('.forecast')!.textContent).toContain(formatMillimes(800000));
  });

  it('adds a planned expense in millimes with a trimmed label', async () => {
    const { fillValid, submit } = setup();

    fillValid();
    await submit();

    expect(service.add).toHaveBeenCalledWith({
      label: 'Loyer',
      amount: 800000,
      dueDate: new Date(2026, 11, 30),
      categoryId: 'c1',
      recurrence: 'monthly',
    });
  });

  it('refuses a missing category and a blank label', async () => {
    const { element, set, submit } = setup();

    set('#label', '   ');
    set('#amount', '5');
    await submit();

    expect(service.add).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Veuillez saisir un libellé');
    expect(element.textContent).toContain('Veuillez choisir une catégorie.');
  });

  it('edits a planned expense', async () => {
    list.set([rent]);
    const { element, set, submit, click } = setup();

    await click('Modifier');
    expect(element.textContent).toContain('Modifier la dépense prévue');
    expect(element.querySelector<HTMLInputElement>('#label')!.value).toBe('Loyer');
    expect(element.querySelector<HTMLInputElement>('#amount')!.value).toBe('800');

    set('#amount', '850');
    await submit();

    expect(service.update).toHaveBeenCalledWith('p1', expect.objectContaining({ amount: 850000 }));
  });

  it('marks an expense as paid', async () => {
    list.set([rent]);
    const { click } = setup();

    await click('Marquer comme payée');

    expect(service.markAsPaid).toHaveBeenCalledWith(rent);
  });

  it('shows an error when marking as paid fails', async () => {
    list.set([rent]);
    const { element, click } = setup({ markAsPaid: () => Promise.reject(new Error('x')) });

    await click('Marquer comme payée');

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('marquée comme payée');
  });

  it('deletes only after confirmation', async () => {
    list.set([rent]);
    const { click } = setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    confirmSpy.mockReturnValue(false);
    await click('Supprimer');
    expect(service.remove).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    await click('Supprimer');
    expect(service.remove).toHaveBeenCalledWith('p1');
  });

  it('shows an error when saving fails', async () => {
    const { element, fillValid, submit } = setup({ add: () => Promise.reject(new Error('x')) });

    fillValid();
    await submit();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      "n'a pas pu être enregistrée",
    );
  });
});
