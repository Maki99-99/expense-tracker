import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CategoryService } from '../categories/services/category.service';
import { ImportPage } from './import-page';
import { ImportService } from './import.service';

const food = { id: 'c1', name: 'Alimentation', color: '#16a34a', icon: '🛒', isDefault: true };

describe('Import page', () => {
  const importAll = vi.fn();

  beforeEach(() => importAll.mockReset().mockResolvedValue(undefined));

  async function choose(content: string) {
    TestBed.configureTestingModule({
      imports: [ImportPage],
      providers: [
        { provide: ImportService, useValue: { importAll } },
        { provide: CategoryService, useValue: { categories: signal([food]) } },
      ],
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(ImportPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { value: [{ text: async () => content }] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    return { fixture, element };
  }

  it('reports the refused rows and imports only the valid ones', async () => {
    const { fixture, element } = await choose(
      'date;montant;categorie\n2026-12-20;5;Alimentation\n2026-12-21;0;Alimentation',
    );
    expect(element.textContent).toContain('Ligne 3 : montant invalide');

    element.querySelector<HTMLButtonElement>('.import')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(importAll.mock.calls[0][0]).toHaveLength(1);
    expect(element.textContent).toContain('1 dépense(s) importée(s).');
    expect(element.querySelector('.import')).toBeNull();
  });

  it('asks for the required columns before anything can be imported', async () => {
    const { element } = await choose('jour;montant\n2026-12-20;5');

    expect(element.textContent).toContain('Colonnes à choisir : Date, Catégorie.');
    expect(element.querySelector('.import')).toBeNull();
  });
});