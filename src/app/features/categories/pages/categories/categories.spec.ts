import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Category } from '../../../../core/models/category.model';
import { CategoryService } from '../../services/category.service';
import { Categories } from './categories';

const food: Category = {
  id: 'c1',
  name: 'Alimentation',
  color: '#16a34a',
  icon: '🛒',
  isDefault: false,
};
const other: Category = { id: 'c2', name: 'Autre', color: '#64748b', icon: '📦', isDefault: false };

describe('Categories page', () => {
  const list = signal<readonly Category[]>([]);
  const service = {
    categories: list,
    add: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    countTransactions: vi.fn(),
  };

  function setup(overrides: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [Categories],
      providers: [{ provide: CategoryService, useValue: { ...service, ...overrides } }],
    });
    const fixture = TestBed.createComponent(Categories);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    const button = (label: string) =>
      Array.from(element.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === label,
      ) as HTMLButtonElement;
    const fillName = (value: string) => {
      const input = element.querySelector<HTMLInputElement>('#name')!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const click = async (label: string) => {
      button(label).click();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    const chooseReplacement = (value: string) => {
      const select = element.querySelector<HTMLSelectElement>('#replacement')!;
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };

    return { element, button, fillName, submit, click, chooseReplacement };
  }

  beforeEach(() => {
    list.set([]);
    service.add.mockReset().mockResolvedValue(undefined);
    service.update.mockReset().mockResolvedValue(undefined);
    service.remove.mockReset().mockResolvedValue(undefined);
    service.countTransactions.mockReset().mockResolvedValue(0);
  });

  it('shows an empty message when there is nothing yet', () => {
    const { element } = setup();
    expect(element.textContent).toContain('Aucune catégorie pour le moment.');
  });

  it('lists the categories', () => {
    list.set([food, other]);
    const { element } = setup();
    const names = Array.from(element.querySelectorAll('.row .name')).map((n) => n.textContent);

    expect(names).toEqual(['Alimentation', 'Autre']);
  });

  it('adds a category', async () => {
    const { fillName, submit } = setup();

    fillName('Café');
    await submit();

    expect(service.add).toHaveBeenCalledWith({ name: 'Café', icon: '🛒', color: '#2563eb' });
  });

  it('edits a category', async () => {
    list.set([food]);
    const { element, fillName, submit, click } = setup();

    await click('Modifier');
    expect(element.textContent).toContain('Modifier la catégorie');

    fillName('Courses');
    await submit();

    expect(service.update).toHaveBeenCalledWith('c1', {
      name: 'Courses',
      icon: '🛒',
      color: '#16a34a',
    });
  });

  it('deletes an unused category only after confirmation', async () => {
    list.set([food]);
    const { click } = setup();
    const confirmSpy = vi.spyOn(window, 'confirm');

    confirmSpy.mockReturnValue(false);
    await click('Supprimer');
    expect(service.remove).not.toHaveBeenCalled();

    confirmSpy.mockReturnValue(true);
    await click('Supprimer');
    expect(service.remove).toHaveBeenCalledWith('c1', '');
  });

  it('asks where to move the transactions when the category is used', async () => {
    list.set([food, other]);
    service.countTransactions.mockResolvedValue(3);
    const { element, click, chooseReplacement } = setup();

    await click('Supprimer');
    expect(element.textContent).toContain('est utilisée par 3 opération(s)');
    expect(service.remove).not.toHaveBeenCalled();

    chooseReplacement('c2');
    await click('Déplacer et supprimer');

    expect(service.remove).toHaveBeenCalledWith('c1', 'c2');
  });

  it('does not delete a used category until a replacement is chosen', async () => {
    list.set([food, other]);
    service.countTransactions.mockResolvedValue(1);
    const { element, button, click } = setup();

    await click('Supprimer');

    expect(button('Déplacer et supprimer').disabled).toBe(true);
    expect(element.querySelector('#replacement')?.textContent).not.toContain('Sans catégorie');
    expect(service.remove).not.toHaveBeenCalled();
  });

  it('asks to create another category first when the used one is the only category', async () => {
    list.set([food]);
    service.countTransactions.mockResolvedValue(2);
    const { element, click } = setup();

    await click('Supprimer');

    expect(element.textContent).toContain("Créez d'abord une autre catégorie");
    expect(element.querySelector('#replacement')).toBeNull();
  });

  it('shows an error when saving fails', async () => {
    const { element, fillName, submit } = setup({ add: () => Promise.reject(new Error('x')) });

    fillName('Café');
    await submit();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      "n'a pas pu être enregistrée",
    );
  });

  it('shows an error when deleting fails', async () => {
    list.set([food, other]);
    service.countTransactions.mockResolvedValue(1);
    const { element, click, chooseReplacement } = setup({
      remove: () => Promise.reject(new Error('x')),
    });

    await click('Supprimer');
    chooseReplacement('c2');
    await click('Déplacer et supprimer');

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      "n'a pas pu être supprimée",
    );
  });
});
