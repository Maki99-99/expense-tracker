import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { formatMillimes } from '../../../../core/utils/money';
import { BudgetService } from '../../../budgets/services/budget.service';
import { CategoryService } from '../../../categories/services/category.service';
import { TransactionService } from '../../../transactions/services/transaction.service';
import {
  filterTransactions,
  monthKey,
  monthlyTotals,
  sumAmounts,
  totalsByCategory,
} from '../../../transactions/transaction-stats';
import { DashboardCharts } from '../../components/dashboard-charts/dashboard-charts';

@Component({
  selector: 'app-dashboard',
  imports: [DashboardCharts],
  template: `
    <h1>Tableau de bord</h1>
    <label>
      Mois
      <input #input type="month" [value]="month()" (input)="setMonth(input.value)" />
    </label>
    <p class="total">{{ format(total()) }}</p>
    <p>{{ expenses().length }} dépense(s) ce mois</p>

    <section class="budget" aria-label="Budget restant">
      @if (budget(); as summary) {
        <span>Budget restant</span>
        <strong [class.over]="summary.remaining < 0">{{ format(summary.remaining) }}</strong>
        <small>
          {{ format(summary.spent) }} dépensés sur {{ format(summary.limit) }} (catégories avec
          budget)
        </small>
      } @else {
        <span>Aucun budget défini pour ce mois.</span>
      }
    </section>

    @defer (on viewport) {
      <app-dashboard-charts [categories]="categoryChart()" [history]="history()" />
    } @placeholder {
      <div class="placeholder">Graphiques</div>
    } @loading {
      <div class="placeholder">Chargement des graphiques…</div>
    } @error {
      <p role="alert">Impossible de charger les graphiques.</p>
    }

    <h2>Par catégorie</h2>
    @for (row of byCategory(); track row.id) {
      <div class="row">
        <span>{{ row.icon }} {{ row.name }}</span>
        <span class="track">
          <span class="bar" [style.width.%]="row.percent" [style.background]="row.color"></span>
        </span>
        <strong>{{ format(row.total) }}</strong>
      </div>
    } @empty {
      <p>Aucune dépense pour ce mois.</p>
    }

    <details>
      <summary>Voir le détail des six derniers mois</summary>
      <table>
        <tbody>
          @for (row of history(); track row.month) {
            <tr>
              <th scope="row">{{ row.label }}</th>
              <td>{{ format(row.total) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </details>
  `,
  styles: `
    .total {
      margin: 1rem 0 0;
      font-size: 2rem;
      font-weight: 700;
    }
    .row {
      display: grid;
      grid-template-columns: minmax(6rem, 10rem) 1fr auto;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.5rem;
    }
    .track {
      height: 0.8rem;
      background: #e8ebf2;
    }
    .bar {
      display: block;
      height: 100%;
      background: #2563eb;
    }
    .budget {
      display: flex;
      flex-direction: column;
      margin: 0 0 1rem;
      padding: 1rem;
      border: 1px solid #dfe4ee;
      border-radius: 10px;
      background: #fff;
    }
    .budget strong {
      font-size: 1.5rem;
    }
    .budget .over {
      color: #b91c1c;
    }
    .placeholder {
      min-height: 17rem;
      display: grid;
      place-items: center;
      color: #5b6475;
    }
    details {
      margin-top: 1rem;
    }
    th {
      text-align: left;
      font-weight: 400;
      padding-right: 1rem;
    }
    td {
      text-align: right;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly transactions = inject(TransactionService).transactions;
  private readonly categories = inject(CategoryService).categories;
  private readonly budgetService = inject(BudgetService);

  protected readonly format = formatMillimes;
  /** Shared with the budgets page, so that both show the budgets of the same month. */
  protected readonly month = this.budgetService.month;
  protected readonly expenses = computed(() =>
    filterTransactions(this.transactions(), { month: this.month(), categoryId: '', search: '' }),
  );
  protected readonly total = computed(() => sumAmounts(this.expenses()));

  protected readonly byCategory = computed(() => {
    const rows = totalsByCategory(this.expenses());
    const max = rows[0]?.total || 1;
    return rows.map(({ categoryId, total }) => {
      const category = this.categories().find((c) => c.id === categoryId);
      return {
        id: categoryId,
        name: category?.name ?? 'Catégorie inconnue',
        icon: category?.icon ?? '📦',
        color: category?.color ?? '#64748b',
        total,
        percent: (total / max) * 100,
      };
    });
  });

  protected readonly categoryChart = computed(() =>
    this.byCategory().map(({ name, total, color }) => ({ label: name, total, color })),
  );

  /** Same rule as the budgets page: only the spending of categories that have a budget counts. */
  protected readonly budget = computed(() => {
    const budgets = this.budgetService.budgets().filter((b) => b.month === this.month());
    if (budgets.length === 0) {
      return null;
    }
    const ids = new Set(budgets.map((b) => b.categoryId));
    const limit = budgets.reduce((sum, b) => sum + b.limit, 0);
    const spent = sumAmounts(this.expenses().filter((t) => ids.has(t.categoryId)));
    return { limit, spent, remaining: limit - spent };
  });

  protected readonly history = computed(() => {
    const rows = monthlyTotals(this.transactions(), this.month());
    const max = Math.max(1, ...rows.map((r) => r.total));
    return rows.map((r) => ({
      ...r,
      label: new Date(`${r.month}-01T00:00`).toLocaleDateString('fr-FR', {
        month: 'short',
        year: 'numeric',
      }),
      percent: (r.total / max) * 100,
    }));
  });

  protected setMonth(value: string): void {
    this.budgetService.setMonth(value || monthKey(new Date()));
  }
}