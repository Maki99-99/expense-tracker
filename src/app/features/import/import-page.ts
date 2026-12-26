import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { formatMillimes } from '../../core/utils/money';
import { CategoryService } from '../categories/services/category.service';
import {
  ColumnMapping,
  CsvTable,
  Field,
  guessMapping,
  missingColumns,
  readCsv,
  validateRows,
} from './csv-rows';
import { ImportError, ImportService } from './import.service';

const PREVIEW_ROWS = 5;

const FIELD_LABELS: Record<Field, string> = {
  amount: 'Montant',
  date: 'Date',
  category: 'Catégorie',
  description: 'Description',
  tags: 'Tags',
};

@Component({
  selector: 'app-import',
  imports: [DatePipe],
  templateUrl: './import-page.html',
  styleUrl: './import-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportPage {
  private readonly importService = inject(ImportService);
  private readonly categories = inject(CategoryService).categories;

  protected readonly fields = Object.keys(FIELD_LABELS) as Field[];
  protected readonly labels = FIELD_LABELS;
  protected readonly format = formatMillimes;

  protected readonly table = signal<CsvTable | null>(null);
  protected readonly mapping = signal<ColumnMapping>(guessMapping([]));
  protected readonly importing = signal(false);
  protected readonly message = signal('');
  protected readonly errorMessage = signal('');

  protected readonly preview = computed(() => this.table()?.rows.slice(0, PREVIEW_ROWS) ?? []);
  protected readonly missing = computed(() =>
    missingColumns(this.mapping())
      .map((field) => FIELD_LABELS[field])
      .join(', '),
  );
  protected readonly result = computed(() => {
    const table = this.table();
    return table && !this.missing() ? validateRows(table, this.mapping(), this.categories()) : null;
  });

  protected async open(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    this.table.set(null);
    this.message.set('');
    this.errorMessage.set('');

    const table = readCsv(await file.text());
    // Allows choosing the same file again once it has been corrected.
    input.value = '';
    if (!table.readable || table.rows.length === 0) {
      this.errorMessage.set('Ce fichier est vide ou abîmé.');
      return;
    }
    this.mapping.set(guessMapping(table.headers));
    this.table.set(table);
  }

  protected setColumn(field: Field, column: string): void {
    this.mapping.update((mapping) => ({ ...mapping, [field]: Number(column) }));
  }

  protected async confirmImport(): Promise<void> {
    const rows = this.result()?.valid ?? [];
    if (rows.length === 0 || this.importing()) {
      return;
    }
    this.importing.set(true);
    this.errorMessage.set('');
    try {
      await this.importService.importAll(rows);
      this.message.set(`${rows.length} dépense(s) importée(s).`);
    } catch (error) {
      const saved = error instanceof ImportError ? error.saved : 0;
      this.errorMessage.set(
        `L'import a échoué. ${saved} dépense(s) enregistrée(s) : retirez-les du fichier avant de réessayer.`,
      );
    } finally {
      // The file must be chosen again: a second click would create duplicates.
      this.table.set(null);
      this.importing.set(false);
    }
  }
}