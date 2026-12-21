import { TestBed } from '@angular/core/testing';
import { Category, CategoryInput } from '../../../../core/models/category.model';
import { CategoryForm } from './category-form';

describe('CategoryForm', () => {
  function setup(category: Category | null = null) {
    TestBed.configureTestingModule({ imports: [CategoryForm] });
    const fixture = TestBed.createComponent(CategoryForm);
    fixture.componentRef.setInput('category', category);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const saved: CategoryInput[] = [];
    fixture.componentInstance.saved.subscribe((value) => saved.push(value));

    const set = (selector: string, value: string, eventName = 'input') => {
      const field = element.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(eventName));
    };
    const submit = () => element.querySelector('form')!.dispatchEvent(new Event('submit'));

    return { fixture, element, saved, set, submit };
  }

  it('emits the name (trimmed), the icon and the color', () => {
    const { saved, set, submit } = setup();

    set('#name', '  Café  ');
    set('#icon', '☕', 'change');
    set('#color', '#92400e');
    submit();

    expect(saved).toEqual([{ name: 'Café', icon: '☕', color: '#92400e' }]);
  });

  it('refuses an empty name', () => {
    const { fixture, element, saved, set, submit } = setup();

    set('#name', '   ');
    submit();
    fixture.detectChanges();

    expect(saved).toEqual([]);
    expect(element.textContent).toContain('Veuillez saisir un nom');
  });

  it('fills the fields when editing a category', () => {
    const { element } = setup({
      id: 'c1',
      name: 'Santé',
      color: '#dc2626',
      icon: '💊',
      isDefault: false,
    });

    expect(element.querySelector<HTMLInputElement>('#name')!.value).toBe('Santé');
    expect(element.querySelector<HTMLSelectElement>('#icon')!.value).toBe('💊');
    expect(element.querySelector<HTMLInputElement>('#color')!.value).toBe('#dc2626');
    expect(element.textContent).toContain('Modifier la catégorie');
  });

  it('emits cancelled when the user cancels an edit', () => {
    const { fixture, element } = setup({
      id: 'c1',
      name: 'Santé',
      color: '#dc2626',
      icon: '💊',
      isDefault: false,
    });
    let cancelled = 0;
    fixture.componentInstance.cancelled.subscribe(() => cancelled++);

    element.querySelector<HTMLButtonElement>('button.secondary')!.click();

    expect(cancelled).toBe(1);
  });
});
